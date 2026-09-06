import type { WeeklyPlanning } from '../types';

export interface PlanningDraft {
  key: string;
  userId: string;
  planningId: string;
  planning: WeeklyPlanning;
  updatedAt: string;
  localVersion: number;
  remoteRevision?: number;
}

const DB_NAME = 'ccc-planning-drafts';
const STORE_NAME = 'drafts';
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB não está disponível neste navegador.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        store.createIndex('userId', 'userId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Não foi possível abrir o armazenamento local.'));
  });
}

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const request = action(transaction.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Falha no armazenamento local.'));
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Falha na transação local.'));
    };
  });
}

export const planningDraftKey = (userId: string, planningId: string) => `${userId}:${planningId}`;

export async function savePlanningDraft(draft: PlanningDraft): Promise<void> {
  await withStore('readwrite', store => store.put(draft));
}

export async function getPlanningDraft(userId: string, planningId: string): Promise<PlanningDraft | undefined> {
  return withStore('readonly', store => store.get(planningDraftKey(userId, planningId)));
}

export async function listPlanningDrafts(userId: string): Promise<PlanningDraft[]> {
  const db = await openDatabase();
  return new Promise<PlanningDraft[]>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).index('userId').getAll(userId);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Não foi possível ler os rascunhos locais.'));
    transaction.oncomplete = () => db.close();
  });
}

export async function removePlanningDraft(userId: string, planningId: string): Promise<void> {
  await withStore('readwrite', store => store.delete(planningDraftKey(userId, planningId)));
}
