// ---------------------------------------------------------------------------
// Controle de acesso — cadastro fechado + login de administrador
// ---------------------------------------------------------------------------
// O autocadastro aberto acabou: quem cria conta (e-mail/senha ou Google)
// entra como "pending" e NÃO vê nenhum dado do app até o administrador
// aprovar. O administrador é o José (franca.jose.nando@gmail.com) e tem
// ACESSO TOTAL: aprova/recusa acessos E vê e gerencia todos os dados de
// todas as professoras (o painel Gestão de Acessos mostra os dados de cada
// uma; as regras do Firestore liberam leitura/escrita para o admin).
//
// Contas criadas ANTES desta publicação continuam entrando normalmente:
// quem já tinha conta (creationTime anterior ao corte abaixo) nasce com
// status "approved" no primeiro login após a publicação. Só contas novas
// passam pela aprovação.
//
// O perfil de acesso vive em `users/{uid}`:
//   { email, displayName, photoURL?, role: 'admin' | 'teacher',
//     status: 'pending' | 'approved' | 'denied', createdAt, updatedAt }
// A trava real está nas regras do Firestore (firestore.rules): usuário
// pendente não lê nem escreve nenhum dado do app; aprovado só os próprios
// dados; admin lê os perfis e muda o status. A tela só reflete isso.
// ---------------------------------------------------------------------------

import { auth, db, doc, getDoc, setDoc, sendEmailVerification } from './firebase';
import type { User } from './firebase';

export const ADMIN_EMAIL = 'franca.jose.nando@gmail.com';

// Corte da migração: contas do Firebase Auth criadas antes deste instante
// já existiam quando o cadastro fechou e são aprovadas automaticamente.
// Contas criadas depois passam pela aprovação do admin.
export const ACCESS_CUTOFF_ISO = '2026-12-13T12:00:00-03:00';

export type AccessStatus = 'pending' | 'approved' | 'denied';
export type AccessRole = 'admin' | 'teacher';

export interface AccessProfile {
  email: string;
  displayName: string;
  photoURL?: string;
  role: AccessRole;
  status: AccessStatus;
  createdAt: string;
  updatedAt: string;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isAdminProfile(profile: AccessProfile | null | undefined): boolean {
  return !!profile && profile.role === 'admin' && profile.status === 'approved';
}

/**
 * Garante que o usuário tenha um perfil em `users/{uid}` e o devolve.
 * - Perfil já existe: devolve como está (o admin pode ter mudado o status).
 * - Admin (e-mail do José): nasce aprovado com papel admin.
 * - Conta criada antes do corte: nasce aprovada (usuário já existente).
 * - Conta nova: nasce pendente — precisa da aprovação do admin.
 */
export async function ensureAccessProfile(firebaseUser: User): Promise<AccessProfile> {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data() as AccessProfile;
    return {
      email: data.email || firebaseUser.email || '',
      displayName: data.displayName || firebaseUser.displayName || 'Professor(a)',
      photoURL: data.photoURL || firebaseUser.photoURL || undefined,
      role: data.role === 'admin' ? 'admin' : 'teacher',
      status: data.status === 'approved' || data.status === 'denied' ? data.status : 'pending',
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt || new Date().toISOString(),
    };
  }

  const now = new Date().toISOString();
  const isAdmin = isAdminEmail(firebaseUser.email);
  const creationTime = firebaseUser.metadata?.creationTime
    ? Date.parse(firebaseUser.metadata.creationTime)
    : NaN;
  const isExistingAccount = !Number.isNaN(creationTime) && creationTime < Date.parse(ACCESS_CUTOFF_ISO);
  const profile: AccessProfile = {
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName || 'Professor(a)',
    photoURL: firebaseUser.photoURL || undefined,
    role: isAdmin ? 'admin' : 'teacher',
    status: isAdmin || isExistingAccount ? 'approved' : 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(ref, profile);
  return profile;
}

/**
 * E-mail/senha: o Firebase só marca email_verified depois que a professora
 * clica no link de verificação. Sem isso, as regras do banco bloqueiam os
 * dados mesmo com o acesso aprovado — por isso o link é enviado no cadastro
 * (e pode ser reenviado na tela de aguardando aprovação). Contas Google já
 * chegam verificadas. Envia no máximo 1 vez por aparelho a cada 10 minutos.
 */
export async function sendVerificationEmailIfNeeded(): Promise<'sent' | 'already-verified' | 'too-soon' | 'failed'> {
  const current = auth.currentUser;
  if (!current?.email) return 'failed';
  try {
    await current.reload();
  } catch {
    // Sem reload, segue com o estado que já temos.
  }
  if (auth.currentUser?.emailVerified) return 'already-verified';
  try {
    const key = `verification-email-sent:${current.uid}`;
    const last = Number(localStorage.getItem(key) || '0');
    if (Date.now() - last < 10 * 60 * 1000) return 'too-soon';
    await sendEmailVerification(auth.currentUser!);
    localStorage.setItem(key, String(Date.now()));
    return 'sent';
  } catch {
    return 'failed';
  }
}
