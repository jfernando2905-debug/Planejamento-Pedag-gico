import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut, 
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where,
  limit,
  deleteDoc, 
  updateDoc,
  onSnapshot,
  writeBatch,
  deleteField,
  runTransaction,
  serverTimestamp,
  Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

// Explicitly ensure persistence in browser localStorage / IndexedDB
try {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn("Could not set Auth browserLocalPersistence:", err);
  });
} catch (e) {
  console.warn("setPersistence exception:", e);
}

// Firestore's web cache is explicitly persistent. Draft recovery still uses our
// own IndexedDB store because SDK cache is not a user-facing recovery guarantee.
export const db = (() => {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (error) {
    console.warn('Persistent Firestore cache unavailable; using default cache:', error);
    return getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
  }
})();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// ------------------------------------------------------------------
// Login com Google: popup com fallback para redirect.
// O signInWithPopup falha em navegadores embutidos (WhatsApp, Instagram),
// no iOS e quando o popup é bloqueado — e o app só mostrava um erro
// genérico. Nesses casos o login passa a usar signInWithRedirect, que
// abre o Google em tela cheia e volta para o app; o resultado é
// consumido por consumeGoogleRedirectResult() na abertura do app.
// ------------------------------------------------------------------
const GOOGLE_REDIRECT_PENDING_KEY = 'google-redirect-pending';
export const GOOGLE_REDIRECT_ERROR_KEY = 'google-redirect-error';

const POPUP_FALLBACK_CODES = [
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/operation-not-supported-in-this-environment',
  'auth/web-storage-unsupported',
  // Erro interno/rede no popup: o redirect usa navegação em tela cheia
  // (sem depender do popup/iframe), então vale como segundo caminho.
  'auth/internal-error',
  'auth/network-request-failed',
];

/** Tenta o popup; se o ambiente não aceitar popup, usa redirect (navega para o Google). Retorna 'popup' ou 'redirect'. */
export async function signInWithGoogle(): Promise<'popup' | 'redirect'> {
  try {
    await signInWithPopup(auth, googleProvider);
    return 'popup';
  } catch (err: any) {
    if (POPUP_FALLBACK_CODES.includes(err?.code)) {
      try {
        sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
      } catch {
        // sessionStorage indisponível — o redirect ainda funciona; só não
        // saberemos na volta que ele estava pendente.
      }
      await signInWithRedirect(auth, googleProvider);
      return 'redirect';
    }
    throw err;
  }
}

/** Na abertura do app, consome o resultado de um login por redirect. Guarda o código do erro (se houver) para a tela de login exibir.
 *
 * CHAMADA ÚNICA (single-flight): o resultado do redirect só pode ser
 * consumido uma vez por carregamento da página — duas chamadas concorrentes
 * ao getRedirectResult disputam o mesmo resultado e uma delas pode devolver
 * null (ou o erro pode se perder). Por isso todas as chamadas partilham a
 * mesma promise do módulo; o único chamador é o LoginGate, que lê a chave
 * de erro depois que o consumo resolve.
 *
 * Além disso, o consumo precisa do script https://apis.google.com/js/api.js
 * (gapi.iframes), carregado pelo SDK para abrir o iframe oculto de auth —
 * o CSP precisa liberá-lo em script-src, senão o consumo falha com
 * auth/internal-error na volta do redirect. */
let redirectResultPromise: Promise<void> | null = null;
export function consumeGoogleRedirectResult(): Promise<void> {
  if (!redirectResultPromise) {
    redirectResultPromise = consumeGoogleRedirectResultOnce();
  }
  return redirectResultPromise;
}

async function consumeGoogleRedirectResultOnce(): Promise<void> {
  let pending = false;
  try {
    pending = sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
    sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
  } catch {
    pending = false;
  }
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) return; // login concluído; onAuthStateChanged assume.
  } catch (err: any) {
    if (pending || err?.code) {
      try {
        sessionStorage.setItem(GOOGLE_REDIRECT_ERROR_KEY, err?.code || 'auth/unknown');
      } catch {
        // Sem sessionStorage não há como mostrar o erro na volta.
      }
    }
  }
}

/** Mensagem em português para cada erro de login com Google.
 * O default inclui o código do erro: sem ele, todo erro não mapeado caía
 * na mensagem genérica e era impossível saber a causa (foi o que aconteceu
 * em 12/12 — o erro era um código não mapeado). */
export function googleAuthErrorMessage(code: string): string {
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'Este endereço (planejamento-pedagogico.vercel.app) não está autorizado no Firebase. Peça ao administrador para liberar o domínio em Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'O login com Google está desativado neste projeto. É preciso ativar o provedor Google em Firebase → Authentication → Sign-in method → Google → Ativar.';
    case 'auth/account-exists-with-different-credential':
      return 'Já existe uma conta com este e-mail usando outro método de login. Entre com Email e Senha.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada. Fale com o administrador do app.';
    case 'auth/invalid-api-key':
      return 'Chave do Firebase inválida na configuração do app (erro auth/invalid-api-key). Fale com o administrador.';
    case 'auth/app-not-authorized':
      return 'Este app não está autorizado a usar o login com Google (erro auth/app-not-authorized). Fale com o administrador.';
    case 'auth/internal-error':
      return 'Erro interno do Google ao autenticar. Tente de novo em alguns instantes.';
    case 'auth/popup-blocked':
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Abrindo o login do Google em tela cheia… Se não abrir, tente entrar com Email e Senha.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'Este navegador não suporta a janela de login do Google. Abrindo em tela cheia… Se não abrir, tente entrar com Email e Senha ou abra o app no Chrome/Safari.';
    case 'auth/network-request-failed':
      return 'Sem conexão com o Google. Verifique a internet e tente de novo.';
    default:
      return `Não foi possível autenticar com o Google (erro ${code || 'desconhecido'}). Tente entrar com Email e Senha.`;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  return JSON.parse(JSON.stringify(data));
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  deleteDoc,
  updateDoc,
  onSnapshot,
  writeBatch,
  deleteField,
  runTransaction,
  serverTimestamp
};

export type { User, Unsubscribe };
