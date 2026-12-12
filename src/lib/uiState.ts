// Item 3 (top 5): preserva busca/filtros e o dia do editor entre trocas de
// aba. sessionStorage sobrevive à remontagem do componente e ao reload da
// página, mas some ao fechar a aba — o contexto não vaza entre sessões.
// Tudo com try/catch: se o armazenamento falhar, o estado em memória
// continua valendo e nada quebra.
export function loadUiValue<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (typeof fallback === 'string') {
      return (typeof parsed === 'string' ? parsed : fallback) as T;
    }
    if (
      typeof fallback === 'object' &&
      fallback !== null &&
      typeof parsed === 'object' &&
      parsed !== null
    ) {
      return { ...fallback, ...(parsed as Record<string, unknown>) } as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveUiValue(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Armazenamento indisponível ou cheio — o estado em memória continua valendo.
  }
}
