import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserCheck, UserX, Users, Clock, CheckCircle2, XCircle, Search, ArrowUp, ArrowDown, ArrowUpDown, Trash2 } from 'lucide-react';
import { auth, db, collection, doc, getDoc, getDocs, query, where, onSnapshot, updateDoc, deleteDoc, writeBatch, serverTimestamp } from '../lib/firebase';
import { ADMIN_EMAIL, type AccessProfile, type AccessStatus } from '../lib/access';
import { ConfirmModal } from './ConfirmModal';
import { normalizeText } from '../lib/storyUtils';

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
 * No desktop a lista é uma tabela com busca e ordenação; no mobile, cards.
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
  // Busca e ordenação — valem para a tabela (desktop) e para os cards (mobile).
  const [searchQuery, setSearchQuery] = useState('');
  type SortKey = 'name' | 'email' | 'status' | 'createdAt';
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  // Exclusão de planejamento aguardando confirmação no ConfirmModal.
  const [pendingDelete, setPendingDelete] = useState<{ uid: string; planningId: string; label: string } | null>(null);
  // Exclusão de solicitação recusada aguardando confirmação no ConfirmModal.
  const [pendingDeleteUser, setPendingDeleteUser] = useState<ManagedUser | null>(null);
  const [deletingUserUid, setDeletingUserUid] = useState<string | null>(null);
  // Aviso de sucesso (some sozinho depois de alguns segundos).
  const [notice, setNotice] = useState('');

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

  // O aviso de sucesso some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(t);
  }, [notice]);

  // Exclui o perfil da solicitação recusada (o documento em users/{uid}).
  // A conta de login (Firebase Auth) NÃO é apagada: a pessoa continua
  // podendo pedir acesso novamente — o pedido volta como pendente.
  // Os dados que ela já tinha (planejamentos, bancos) também não são
  // apagados; se for aprovada de novo, continuam lá. A lista some sozinha
  // via onSnapshot; pendente e aprovado nunca passam por aqui.
  const deleteDeniedRequest = async (target: ManagedUser) => {
    setDeletingUserUid(target.uid);
    setError('');
    setNotice('');
    try {
      await deleteDoc(doc(db, 'users', target.uid));
      setNotice(`Solicitação de ${target.displayName} (${target.email}) excluída.`);
    } catch (e) {
      console.error('Erro ao excluir solicitação recusada:', e);
      setError(`Não foi possível excluir a solicitação de ${target.email}. Tente novamente.`);
    } finally {
      setDeletingUserUid(null);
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

  const deleteTeacherPlanning = async (uid: string, planningId: string) => {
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

  const formatRequestDate = (createdAt: string) => {
    if (!createdAt) return '—';
    const d = new Date(createdAt);
    return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  };

  const statusRank = (s: AccessStatus) => (s === 'pending' ? 0 : s === 'approved' ? 1 : 2);
  const STATUS_LABEL: Record<AccessStatus, string> = {
    pending: 'Pendente',
    approved: 'Aprovado',
    denied: 'Recusado',
  };
  const STATUS_BADGE_CLASS: Record<AccessStatus, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    denied: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
  };

  const statusBadge = (status: AccessStatus) => (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${STATUS_BADGE_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'createdAt' ? 'desc' : 'asc');
    }
  };

  const sortUsers = (list: ManagedUser[]) =>
    [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.displayName.localeCompare(b.displayName, 'pt-BR');
      else if (sortKey === 'email') cmp = a.email.localeCompare(b.email, 'pt-BR');
      else if (sortKey === 'status') cmp = statusRank(a.status) - statusRank(b.status);
      else cmp = (a.createdAt || '').localeCompare(b.createdAt || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const normalizedQuery = normalizeText(searchQuery);
  const searching = normalizedQuery.length > 0;
  const visibleUsers = searching
    ? users.filter((u) => normalizeText(`${u.displayName} ${u.email}`).includes(normalizedQuery))
    : users;

  const pending = sortUsers(visibleUsers.filter((u) => u.status === 'pending'));
  const approved = sortUsers(visibleUsers.filter((u) => u.status === 'approved'));
  const denied = sortUsers(visibleUsers.filter((u) => u.status === 'denied'));
  const myUid = auth.currentUser?.uid;

  const isAdminAccount = (u: ManagedUser) =>
    u.role === 'admin' || u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const renderAvatar = (u: ManagedUser) =>
    u.photoURL ? (
      <img src={u.photoURL} alt={u.displayName} className="w-10 h-10 rounded-full ring-2 ring-blue-500/30 shrink-0" />
    ) : (
      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
        {(u.displayName || u.email || 'P')[0].toUpperCase()}
      </div>
    );

  // Ações de cada usuária — as mesmas na tabela (desktop) e no card (mobile).
  const renderActions = (u: ManagedUser) => {
    const busy = actingUid === u.uid;
    const expanded = expandedUid === u.uid;
    const adminAccount = isAdminAccount(u);
    return (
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
        {u.status === 'approved' && !adminAccount && (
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
          <>
            <button
              type="button"
              onClick={() => void setStatus(u, 'approved')}
              disabled={busy}
              className="min-h-11 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4" /> Aprovar
            </button>
            {!adminAccount && (
              <button
                type="button"
                onClick={() => setPendingDeleteUser(u)}
                disabled={busy || deletingUserUid === u.uid}
                className="min-h-11 px-3 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" /> Excluir
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  // Painel "Ver dados" — o mesmo na tabela (linha expandida) e no card (mobile).
  const renderTeacherDataPanel = (u: ManagedUser) => {
    const data = teacherData[u.uid];
    return (
      <div className="rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/60 dark:bg-purple-950/20 p-4 text-sm">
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
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {pl.startDate || ''}{pl.startDate && pl.endDate ? ` a ${pl.endDate}` : ''}
                        {pl.generalTheme ? ` · ${pl.generalTheme}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete({ uid: u.uid, planningId: pl.id, label: pl.week || 'Planejamento' })}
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
    );
  };

  const renderSortButton = (key: SortKey, label: string) => (
    <button
      type="button"
      onClick={() => toggleSort(key)}
      className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
    >
      {label}
      {sortKey === key ? (
        sortDir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />
      ) : (
        <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
      )}
    </button>
  );

  // Tabela — só no desktop (md+); no mobile os cards assumem.
  const renderUserTable = (list: ManagedUser[]) => (
    <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs">
            <th className="px-4 py-3">{renderSortButton('name', 'Nome')}</th>
            <th className="px-4 py-3">{renderSortButton('email', 'E-mail')}</th>
            <th className="px-4 py-3">{renderSortButton('status', 'Status')}</th>
            <th className="px-4 py-3">{renderSortButton('createdAt', 'Data do pedido')}</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          {list.map((u) => {
            const isSelf = u.uid === myUid;
            const expanded = expandedUid === u.uid;
            return (
              <React.Fragment key={u.uid}>
                <tr className="border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {renderAvatar(u)}
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {u.displayName}
                        {isAdminAccount(u) && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 text-xs font-bold text-purple-700 dark:text-purple-300">
                            <ShieldCheck className="w-3 h-3" /> Administrador
                          </span>
                        )}
                        {isSelf && <span className="ml-2 text-xs font-bold text-slate-500">(você)</span>}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">{u.email}</td>
                  <td className="px-4 py-3">{statusBadge(u.status)}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{formatRequestDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">{renderActions(u)}</div>
                  </td>
                </tr>
                {expanded && (
                  <tr className="border-b border-slate-100 dark:border-slate-800/70">
                    <td colSpan={5} className="px-4 py-3 bg-purple-50/40 dark:bg-purple-950/10">
                      {renderTeacherDataPanel(u)}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  // Card — só no mobile; no desktop a tabela assume.
  const renderUserRow = (u: ManagedUser) => {
    const isSelf = u.uid === myUid;
    const expanded = expandedUid === u.uid;
    return (
      <div key={u.uid}>
        <div
          className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {renderAvatar(u)}
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {u.displayName}
                {isAdminAccount(u) && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-100 dark:bg-purple-900/50 px-2 py-0.5 text-xs font-bold text-purple-700 dark:text-purple-300">
                    <ShieldCheck className="w-3 h-3" /> Administrador
                  </span>
                )}
                {isSelf && <span className="ml-2 text-xs font-bold text-slate-500">(você)</span>}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
              {u.createdAt && (
                <p className="text-xs text-slate-500">
                  Pedido em {formatRequestDate(u.createdAt)}
                </p>
              )}
            </div>
          </div>
          {renderActions(u)}
        </div>

        {expanded && (
          <div className="mt-2 ml-1 sm:ml-4">{renderTeacherDataPanel(u)}</div>
        )}
      </div>
    );
  };

  const renderSection = (list: ManagedUser[], title: string, icon: React.ReactNode, emptyMessage: string | null) => {
    if (list.length === 0 && !emptyMessage) return null;
    if (searching && list.length === 0) return null;
    return (
      <section>
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
          {icon}
          {title} ({list.length})
        </h2>
        {list.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
            {emptyMessage}
          </p>
        ) : (
          <>
            {renderUserTable(list)}
            <div className="space-y-2 md:hidden">{list.map(renderUserRow)}</div>
          </>
        )}
      </section>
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
          e configurações — e pode excluir um planejamento quando precisar. Solicitações recusadas podem ser
          excluídas da lista quando não forem mais necessárias.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:bg-red-950/40 dark:border-red-900/50 dark:text-red-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-900/50 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Carregando usuários…</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome ou e-mail…"
                aria-label="Buscar por nome ou e-mail"
                className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">Ordenar:</span>
              <select
                value={`${sortKey}-${sortDir}`}
                onChange={(e) => {
                  const [key, dir] = e.target.value.split('-') as [SortKey, 'asc' | 'desc'];
                  setSortKey(key);
                  setSortDir(dir);
                }}
                aria-label="Ordenar usuários"
                className="min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="createdAt-desc">Pedido: mais recentes</option>
                <option value="createdAt-asc">Pedido: mais antigas</option>
                <option value="name-asc">Nome (A–Z)</option>
                <option value="name-desc">Nome (Z–A)</option>
                <option value="email-asc">E-mail (A–Z)</option>
                <option value="email-desc">E-mail (Z–A)</option>
                <option value="status-asc">Status</option>
              </select>
            </label>
          </div>

          {searching && visibleUsers.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
              Nenhum usuário encontrado para “{searchQuery}”.
            </p>
          ) : (
            <>
              {renderSection(pending, 'Aguardando aprovação', <Clock className="w-4 h-4 text-amber-500" />, 'Nenhum pedido aguardando. Quando alguém solicitar acesso, aparece aqui.')}
              {renderSection(approved, 'Aprovados', <CheckCircle2 className="w-4 h-4 text-emerald-500" />, 'Nenhum usuário aprovado além de você.')}
              {renderSection(denied, 'Recusados', <XCircle className="w-4 h-4 text-red-500" />, null)}
            </>
          )}

          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {searching
              ? `${visibleUsers.length} de ${users.length} ${users.length === 1 ? 'conta registrada' : 'contas registradas'} no app.`
              : `${users.length} ${users.length === 1 ? 'conta registrada' : 'contas registradas'} no app.`}
          </p>
        </>
      )}

      <ConfirmModal
        isOpen={!!pendingDelete}
        title="Excluir planejamento"
        message={pendingDelete ? (
          <>Excluir o planejamento <strong>“{pendingDelete.label}”</strong> desta professora? Não dá para desfazer.</>
        ) : ''}
        confirmLabel="Sim, Excluir"
        confirming={!!pendingDelete && deletingPlanningId === pendingDelete.planningId}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          const target = pendingDelete;
          setPendingDelete(null);
          void deleteTeacherPlanning(target.uid, target.planningId);
        }}
      />

      <ConfirmModal
        isOpen={!!pendingDeleteUser}
        title="Excluir solicitação recusada"
        message={pendingDeleteUser ? (
          <>Excluir a solicitação recusada de <strong>{pendingDeleteUser.displayName} ({pendingDeleteUser.email})</strong>?
          Ela some da lista de recusados. A conta de login continua existindo e a pessoa poderá pedir acesso
          novamente, se quiser.</>
        ) : ''}
        confirmLabel="Sim, Excluir"
        confirming={!!pendingDeleteUser && deletingUserUid === pendingDeleteUser.uid}
        onCancel={() => setPendingDeleteUser(null)}
        onConfirm={() => {
          if (!pendingDeleteUser) return;
          const target = pendingDeleteUser;
          setPendingDeleteUser(null);
          void deleteDeniedRequest(target);
        }}
      />
    </div>
  );
};
