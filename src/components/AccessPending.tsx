import React, { useState } from 'react';
import { BookOpen, Clock, ShieldCheck, Mail, LogOut, RefreshCw, XCircle } from 'lucide-react';
import { auth, signOut } from '../lib/firebase';
import { sendVerificationEmailIfNeeded, type AccessProfile, type AccessStatus } from '../lib/access';

interface AccessPendingProps {
  userEmail: string;
  userName: string;
  status: AccessStatus;
  emailVerified: boolean;
}

/**
 * Tela mostrada a quem entrou mas ainda não pode usar o app:
 * - pending: o pedido de acesso aguarda a aprovação do administrador.
 * - denied: o administrador recusou o acesso.
 * - approved mas e-mail não verificado: o banco exige e-mail verificado
 *   para ler/escrever dados — a pessoa precisa clicar no link que o
 *   Firebase enviou (com botão para reenviar).
 * Quando o admin aprova, o App recarrega sozinho ao perceber a mudança.
 */
export const AccessPending: React.FC<AccessPendingProps> = ({ userEmail, userName, status, emailVerified }) => {
  const [verifyState, setVerifyState] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [checking, setChecking] = useState(false);

  const needsVerification = status === 'approved' && !emailVerified;

  const handleResendVerification = async () => {
    setVerifyLoading(true);
    setVerifyState('');
    const result = await sendVerificationEmailIfNeeded();
    if (result === 'sent') {
      setVerifyState('E-mail de verificação enviado. Verifique a caixa de entrada (e a pasta de spam) e clique no link.');
    } else if (result === 'already-verified') {
      setVerifyState('Seu e-mail já foi verificado. Toque em "Já confirmei — entrar" abaixo.');
    } else if (result === 'too-soon') {
      setVerifyState('O e-mail de verificação já foi enviado há pouco. Aguarde alguns minutos antes de pedir outro.');
    } else {
      setVerifyState('Não foi possível enviar o e-mail de verificação. Tente novamente.');
    }
    setVerifyLoading(false);
  };

  const handleCheckAgain = async () => {
    setChecking(true);
    try {
      await auth.currentUser?.reload();
    } catch {
      // Segue com o reload mesmo sem conseguir recarregar o usuário.
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl text-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white mx-auto flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
          <BookOpen className="w-6 h-6" />
        </div>
        <h1 className="font-black text-base bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
          CCC Planejamento
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Olá, {userName} ({userEmail})
        </p>

        {status === 'denied' ? (
          <>
            <div className="mt-6 flex justify-center">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Acesso não aprovado</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              O administrador não aprovou o acesso desta conta ao Planejamento Pedagógico.
              Se você acha que foi um engano, fale com o administrador do app.
            </p>
          </>
        ) : needsVerification ? (
          <>
            <div className="mt-6 flex justify-center">
              <Mail className="w-12 h-12 text-amber-500" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Confirme seu e-mail</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Seu acesso foi aprovado, mas para liberar seus planejamentos é preciso confirmar o e-mail.
              Enviamos um link de verificação para <strong>{userEmail}</strong> — clique nele e depois toque no botão abaixo.
            </p>
            {verifyState && (
              <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-3">
                {verifyState}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={verifyLoading}
                className="w-full min-h-11 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-sm disabled:opacity-50"
              >
                {verifyLoading ? 'Enviando…' : 'Reenviar e-mail de verificação'}
              </button>
              <button
                type="button"
                onClick={handleCheckAgain}
                disabled={checking}
                className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50"
              >
                {checking ? 'Verificando…' : 'Já confirmei — entrar'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-6 flex justify-center">
              <Clock className="w-12 h-12 text-amber-500" />
            </div>
            <h2 className="mt-4 text-lg font-bold">Aguardando aprovação</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Seu pedido de acesso foi enviado ao administrador. Assim que ele aprovar, esta tela libera
              sozinha — você não precisa fazer nada, só manter o app aberto ou entrar de novo depois.
            </p>
            <div className="mt-4 flex items-start gap-2 text-left text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
              <ShieldCheck className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
              <span>
                Por segurança, o cadastro é fechado: só o administrador aprova novos acessos.
                Nenhum planejamento ou banco fica visível enquanto o pedido aguarda.
              </span>
            </div>
            {!emailVerified && (
              <div className="mt-3 text-left text-xs text-slate-500 dark:text-slate-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl p-3">
                <p className="font-bold text-amber-800 dark:text-amber-300">Falta confirmar seu e-mail</p>
                <p className="mt-1">
                  Enviamos um link de verificação para <strong>{userEmail}</strong>. Confirme o e-mail agora para
                  não travar a liberação depois da aprovação.
                </p>
                {verifyState && <p className="mt-2 text-emerald-700 dark:text-emerald-300">{verifyState}</p>}
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={verifyLoading}
                  className="mt-2 font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
                >
                  {verifyLoading ? 'Enviando…' : 'Reenviar e-mail de verificação'}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleCheckAgain}
              disabled={checking}
              className="mt-5 w-full min-h-11 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              {checking ? 'Verificando…' : 'Já fui aprovado — entrar'}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => signOut(auth)}
          className="mt-3 w-full min-h-11 py-2.5 px-4 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Sair e entrar com outra conta
        </button>
      </div>
    </div>
  );
};

export type { AccessProfile };
