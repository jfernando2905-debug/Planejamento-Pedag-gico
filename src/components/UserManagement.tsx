import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserCheck, UserX, Users, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { auth, db, collection, doc, getDoc, getDocs, query, where, onSnapshot, updateDoc, writeBatch, serverTimestamp } from '../lib/firebase';
import { ADMIN_EMAIL, type AccessProfile, type AccessStatus } from '../lib/access';

interface ManagedUser extends AccessProfile {
  uid: string;
}

interface TeacherData {
  settings: {
    schoolName?: string;
    teacherName?: string;
    defaultClass?: string;
    city?: string;
    state?: string;
  } | null;
  plannings: Array<{
    id: string;
    week?: string;
    startDate?: string;
    endDate?: string;
    className?: string;
    generalTheme?: string;
    updatedAt?: string;
    createdAt?: string;
  }>;
  counts: Record<string, number>;
}

/**
 * Gestão de Acessos — visível SÓ para o administrador.
 * O admin aprova ou recusa pedidos pendentes, vê a lista de usuários e tem
 * ACESSO TOTAL aos dados: em "Ver dados" vê os planejamentos, os bancos e
 * as configurações de cada professora, e pode excluir um planejamento.
 */
export const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actingUid, setActingUid] = useState<string | null>(null);
  // Painel "Ver dados" por professora (acesso total do admin).
  const [expandedUid, setExpandedUid] = useState<string | null>(null);
  const [teacherData, setTeacherData] = useState<Record<string, TeacherData>>({});
  const [loadingDataUid, setLoadingDataUid] = useState<string | null>(null);
  const [dataError, setDataError] = useState('');
  const [deletingPlanningId, setDeletingPlanningId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const list: ManagedUser[] = [];
        snapshot.forEach((d) => {
          const data = d.data() as AccessProfile;
          list.push({
            uid: d.id,
            email: data.email || '',
            displayName: data.displayName || 'Professor(a)',
            photoURL: data.photoURL,
            role: data.role === 'admin' ? 'admin' : 'teacher',
            status: data.status === 'approved' || data.status === 'denied' ? data.status : 'pending',
            createdAt: data.createdAt || '',
            updatedAt: data.updatedAt || '',
          });
        });
        list.sort((a, b) => {
          const rank = (s: AccessStatus) => (s === 'pending' ? 0 : s === 'approved' ? 1 : 2);
          const byStatus = rank(a.status) - rank(b.status);
          if (byStatus !== 0) return byStatus;
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        });
        setUsers(list);
        setLoading(false);
        setError('');
      },
      () => {
        setLoading(false);
        setError('Não foi possível carregar a lista de usuários. Verifique a conexão e tente novamente.');
      },
    );
    return () => unsub();
  }, []);

  const setStatus = async (target: ManagedUser, status: AccessStatus) => {
    setActingUid(target.uid);
    setError('');
    try {
      await updateDoc(doc(db, 'users', target.uid), { status, updatedAt: serverTimestamp() });
    } catch (e) {
      console.error('Erro ao atualizar acesso:', e);
      setError(`Não foi possível ${status === 'approved' ? 'aprovar' : 'recusar'} ${target.email}. Tente novamente.`);
    } finally {
      setActingUid(null);
    }
  };

  const BANK_COLLECTIONS = [
    { key: 'lessons', label: 'aulas' },
    { key: 'stories', label: 'histórias' },
    { key: 'songs', label: 'músicas' },
    { key: 'games', label: 'brincadeiras' },
    { key: 'bibleLessons', label: 'aulas bíblicas' },
  ] as const;

  const loadTeacherData = async (uid: string) => {
    if (teacherData[uid] || loadingDataUid === uid) return;
    setLoadingDataUid(uid);
    setDataError('');
    try {
      const [settingsSnap, planningsSnap, ...bankSnaps] = await Promise.all([
        getDoc(doc(db, 'settings', uid)),
        getDocs(query(collection(db, 'plannings'), where('userId', '==', uid))),
        ...BANK_COLLECTIONS.map(({ key }) =>
          getDocs(query(collection(db, key), where('userId', '==', uid)))),
      ]);
      const plannings = planningsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as TeacherData['plannings'][number])
        .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
      const counts: Record<string, number> = {};
      BANK_COLLECTIONS.forEach(({ key }, i) => {
        counts[key] = bankSnaps[i].size;
      });
      setTeacherData((prev) => ({
        ...prev,
        [uid]: {
          settings: settingsSnap.exists() ? (settingsSnap.data() as TeacherData['settings']) : null,
          plannings: plannings as TeacherData['plannings'],
          counts,
        },
      }));
    } catch (e) {
      console.error('Erro ao carregar dados da professora:', e);
      setDataError('Não foi possível carregar os dados desta professora. Tente novamente.');
    } finally {
      setLoadingDataUid(null);
    }
  };

  const toggleTeacherData = (uid: string) => {
    if (expandedUid === uid) {
      setExpandedUid(null);
      return;
    }
    setExpandedUid(uid);
    void loadTeacherData(uid);
  };

  const deleteTeacherPlanning = async (uid: string, planningId: string, label: string) => {
    if (!window.confirm(`Excluir o planejamento "${label}" desta professora? Não dá para desfazer.`)) return;
    setDeletingPlanningId(planningId);
    try {
      const docRef = doc(db, 'plannings', planningId);
      const batch = writeBatch(db);
      batch.delete(docRef);
      for (const dayId of ['segunda', 'terca', 'quarta', 'quinta', 'sexta']) {
        batch.delete(doc(docRef, 'days', dayId));
      }
      await batch.commit();
      // Remove o item do painel sem precisar recarregar a lista.
      setTeacherData((prev) => {
        const current = prev[uid];
        if (!current) return prev;
        return { ...prev, [uid]: { ...current, plannings: current.plannings.filter((pl) => pl.id !== planningId) } };
      });
    } catch (e) {
      console.error('Erro ao excluir planejamento:', e);
      setDataError('Não foi possível excluir o planejamento. Tente novamente.');
    } finally {
      setDeletingPlanningId(null);
    }
  };

  const pending = users.filter((u) => u.status === 'pending');
  const approved = users.filter((u) => u.status === 'approved');
  const denied = users.filter((u) => u.status === 'denied');
  const myUid = auth.currentUser?.uid;

  const renderUserRow = (u: ManagedUser) => {
    const isSelf = u.uid === myUid;
    const isAdminAccount = u.role === 'admin' || u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const busy = actingUid === u.uid;
    const data = teacherData[u.uid];
    const expanded = expandedUid === u.uid;
    return (
      <div key={u.uid}>
      <div
        className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {u.photoURL ? (
            <img src={u.photoURL} alt={u.displayName} className="w-10 h-10 rounded-full ring-2 ring-blue-500/30 shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
              {(u.displayName || u.email || 'P')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {u.displayName}
              {isAdminAccount && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                  <ShieldCheck className="w-3 h-3" /> Administrador
                </span>
              )}
              {isSelf && <span className="ml-2 text-[10px] font-bold text-slate-400">(você)</span>}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
            {u.createdAt && (
              <p className="text-[11px] text-slate-400">
                Pedido em {new Date(u.createdAt).toLocaleDateString('pt-BR')} às{' '}
                {new Date(u.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {u.status === 'approved' && (
            <button
              type="button"
              onClick={() => toggleTeacherData(u.uid)}
              className="min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
            >
              {expanded ? 'Ocultar dados' : 'Ver dados'}
            </button>
          )}
          {u.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => void setStatus(u, 'approved')}
                disabled={busy}
                className="min-h-11 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" /> Aprovar
              </button>
              <button
                type="button"
                onClick={() => void setStatus(u, 'denied')}
                disabled={busy}
                className="min-h-11 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <UserX className="w-4 h-4" /> Recusar
              </button>
            </>
          )}
          {u.status === 'approved' && !isAdminAccount && (
            <button
              type="button"
              onClick={() => void setStatus(u, 'denied')}
              disabled={busy}
              className="min-h-11 px-3 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold disabled:opacity-50"
            >
              Remover acesso
            </button>
          )}
          {u.status === 'denied' && (
            <button
              type="button"
              onClick={() => void setStatus(u, 'approved')}
              disabled={busy}
              className="min-h-11 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4" /> Aprovar
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-2 ml-1 sm:ml-4 rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/60 dark:bg-purple-950/20 p-4 text-sm">
          {loadingDataUid === u.uid ? (
            <p className="text-slate-500 dark:text-slate-400">Carregando dados de {u.displayName}…</p>
          ) : !data ? (
            <p className="text-slate-500 dark:text-slate-400">Não foi possível carregar os dados.</p>
          ) : (
            <>
              <p className="font-bold text-slate-900 dark:text-white">
                Dados de {u.displayName}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {data.settings
                  ? `${data.settings.schoolName || 'Escola não informada'}${data.settings.defaultClass ? ` · Turma ${data.settings.defaultClass}` : ''}${data.settings.teacherName ? ` · ${data.settings.teacherName}` : ''}${data.settings.city ? ` · ${data.settings.city}${data.settings.state ? `/${data.settings.state}` : ''}` : ''}`
                  : 'Sem configurações salvas.'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                Bancos: {BANK_COLLECTIONS.map(({ key, label }) => `${data.counts[key] ?? 0} ${label}`).join(' · ')}
              </p>
              <p className="font-bold text-slate-900 dark:text-white mt-3 mb-2">
                Planejamentos ({data.plannings.length})
              </p>
              {data.plannings.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum planejamento salvo.</p>
              ) : (
                <ul className="space-y-2">
                  {data.plannings.map((pl) => (
                    <li
                      key={pl.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {pl.week || 'Planejamento sem semana'}
                          {pl.className ? ` · ${pl.className}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {pl.startDate || ''}{pl.startDate && pl.endDate ? ` a ${pl.endDate}` : ''}
                          {pl.generalTheme ? ` · ${pl.generalTheme}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteTeacherPlanning(u.uid, pl.id, pl.week || 'Planejamento')}
                        disabled={deletingPlanningId === pl.id}
                        className="shrink-0 min-h-9 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold disabled:opacity-50"
                      >
                        Excluir
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {dataError && <p className="mt-2 text-xs text-red-700 dark:text-red-300">{dataError}</p>}
            </>
          )}
        </div>
      )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          Gestão de Acessos
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Aprove ou recuse os pedidos de acesso ao app. O cadastro é fechado: ninguém entra sem a sua aprovação.
          Como administrador, você também vê os dados de cada professora em “Ver dados” — planejamentos, bancos
          e configurações — e pode excluir um planejamento quando precisar.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:bg-red-950/40 dark:border-red-900/50 dark:text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Carregando usuários…</p>
      ) : (
        <>
          <section>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-amber-500" />
              Aguardando aprovação ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
                Nenhum pedido aguardando. Quando alguém solicitar acesso, aparece aqui.
              </p>
            ) : (
              <div className="space-y-2">{pending.map(renderUserRow)}</div>
            )}
          </section>

          <section>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Aprovados ({approved.length})
            </h2>
            {approved.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum usuário aprovado além de você.</p>
            ) : (
              <div className="space-y-2">{approved.map(renderUserRow)}</div>
            )}
          </section>

          {denied.length > 0 && (
            <section>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                <XCircle className="w-4 h-4 text-red-500" />
                Recusados ({denied.length})
              </h2>
              <div className="space-y-2">{denied.map(renderUserRow)}</div>
            </section>
          )}

          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {users.length} {users.length === 1 ? 'conta registrada' : 'contas registradas'} no app.
          </p>
        </>
      )}
    </div>
  );
};
