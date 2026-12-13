// ---------------------------------------------------------------------------
// Compartilhamento entre professoras — histórias, músicas e planejamentos
// ---------------------------------------------------------------------------
// Modelo: o item continua sendo UM documento do dono (stories, songs ou
// plannings), com dois campos a mais:
//
//   sharedWith: string[]  — UIDs das professoras que podem LER o item
//   sharedByName: string  — nome de quem compartilhou (para o selo
//                           "Compartilhado por ...", porque quem recebe não
//                           pode ler o perfil de outra professora em
//                           `users/{uid}` — só o próprio perfil e o admin).
//
// Quem recebe é SOMENTE LEITURA: as regras do Firestore (firestore.rules)
// liberam `read` para quem está em `sharedWith`, mas `update`/`delete`
// continuam só do dono (e do admin, que tem acesso total). Para ter uma
// versão editável, quem recebe usa "Salvar no meu banco" / "Duplicar",
// que cria uma cópia nova com o próprio userId e sem compartilhamento.
//
// A lista de destinatários vem de `users` com status 'approved' — a regra
// de listagem de `users` permite que professoras aprovadas listem só os
// perfis aprovados (para escolher com quem compartilhar).
// ---------------------------------------------------------------------------

import { auth, db, collection, doc, getDocs, query, updateDoc, where, writeBatch } from './firebase';

export interface ShareRecipient {
  uid: string;
  displayName: string;
  email: string;
}

/** Professoras aprovadas que podem receber compartilhamento. */
export async function loadApprovedTeachers(): Promise<ShareRecipient[]> {
  const snap = await getDocs(query(collection(db, 'users'), where('status', '==', 'approved')));
  const list: ShareRecipient[] = [];
  snap.forEach(d => {
    const data = d.data() as { email?: string; displayName?: string };
    list.push({
      uid: d.id,
      displayName: data.displayName || 'Professor(a)',
      email: data.email || '',
    });
  });
  list.sort((a, b) => a.displayName.localeCompare(b.displayName, 'pt-BR'));
  return list;
}

/** Nome de quem está compartilhando (para o selo "Compartilhado por ..."). */
export function sharerDisplayName(fallback: string): string {
  return (auth.currentUser?.displayName || fallback || 'Professor(a)').trim() || 'Professor(a)';
}

/**
 * Compartilha UM item com as professoras escolhidas (substitui a lista
 * anterior — o modal mostra quem já recebe e a professora confirma).
 */
export async function shareDoc(
  collectionName: string,
  docId: string,
  recipientUids: string[],
  sharerName: string,
): Promise<void> {
  await updateDoc(doc(db, collectionName, docId), {
    sharedWith: [...new Set(recipientUids)],
    sharedByName: sharerName,
  });
}

/** Para de compartilhar UM item: ninguém mais o recebe. */
export async function unshareDoc(collectionName: string, docId: string): Promise<void> {
  await updateDoc(doc(db, collectionName, docId), {
    sharedWith: [],
    sharedByName: '',
  });
}

/**
 * Compartilha VÁRIOS itens do banco com as professoras escolhidas. Soma
 * os novos destinatários aos que cada item já tinha (união), para não
 * desfazer compartilhamentos feitos item a item. Em lotes de 450 (o
 * limite do Firestore é 500 operações por batch).
 */
export async function shareDocs(
  collectionName: string,
  items: Array<{ id: string; sharedWith?: string[] }>,
  recipientUids: string[],
  sharerName: string,
): Promise<void> {
  const uniqueRecipients = [...new Set(recipientUids)];
  for (let i = 0; i < items.length; i += 450) {
    const batch = writeBatch(db);
    for (const item of items.slice(i, i + 450)) {
      const merged = [...new Set([...(item.sharedWith || []), ...uniqueRecipients])];
      batch.update(doc(db, collectionName, item.id), {
        sharedWith: merged,
        sharedByName: sharerName,
      });
    }
    await batch.commit();
  }
}
