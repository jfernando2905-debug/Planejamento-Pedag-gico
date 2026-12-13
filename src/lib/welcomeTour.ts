// ---------------------------------------------------------------------------
// Tour guiado de primeiro acesso — Planejamento Pedagógico
// ---------------------------------------------------------------------------
// Mostrado uma única vez por usuário aprovado, logo no primeiro acesso
// (depois do login e da aprovação do admin). É um tour em cartões (modal),
// no mesmo padrão dos outros apps (Escala Comunicação e Carisma Connect):
// passos com "Próximo" até "Finalizar", com "Pular" a qualquer momento.
// A flag vive no localStorage, por UID — não toca no Firestore nem nas
// regras, e funciona mesmo offline.
// ---------------------------------------------------------------------------

export const welcomeTourKey = (uid: string): string => `pp:tour-seen:${uid}`;

export function hasSeenWelcomeTour(uid: string): boolean {
  try {
    return localStorage.getItem(welcomeTourKey(uid)) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeTourSeen(uid: string): void {
  try {
    localStorage.setItem(welcomeTourKey(uid), '1');
  } catch {
    // Sem storage, o tour simplesmente aparece de novo no próximo acesso.
  }
}
