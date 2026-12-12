import type { WeeklyPlanning } from '../types';

export const FIRESTORE_WARNING_BYTES = 700 * 1024;
export const FIRESTORE_BLOCK_BYTES = 850 * 1024;

export interface PayloadMeasurement {
  bytes: number;
  kib: number;
  largestFields: Array<{ path: string; bytes: number }>;
}

export type PersistenceState = 'idle' | 'saving' | 'saved' | 'error' | 'offline/pending';

/** A save that collided with a newer revision already stored in Firestore. */
export interface PlanningConflict {
  /** The local planning the user was trying to save. */
  local: WeeklyPlanning;
  /** The planning as it currently exists on the server (root + days). */
  remote: WeeklyPlanning;
}

export type PlanningSaveResult =
  | { success: true }
  | { success: false; error?: string; conflict?: PlanningConflict };

/**
 * Thrown by the transactional save when the server holds a newer
 * `remoteRevision` than the one this device based its edit on. The save is
 * aborted BEFORE writing anything, so nobody's work is silently overwritten.
 */
export class PlanningConflictError extends Error {
  constructor(public readonly conflict: PlanningConflict) {
    super('O planejamento foi alterado em outro aparelho desde que você começou a editar.');
    this.name = 'PlanningConflictError';
  }
}

const DAY_KEYS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as const;

/**
 * Merges two versions of the same planning, per day, by item id: every routine
 * item and lesson that exists in either version survives (local wins when the
 * same id exists in both). Header metadata comes from the local version.
 * The merged result is saved as a NEW revision based on the remote revision,
 * so the next save no longer conflicts.
 */
export function mergeWeeklyPlannings(local: WeeklyPlanning, remote: WeeklyPlanning): WeeklyPlanning {
  const mergedDays = { ...local.days };
  for (const dayKey of DAY_KEYS) {
    const localDay = local.days[dayKey];
    const remoteDay = remote.days[dayKey];
    if (!localDay && !remoteDay) continue;
    const mergeById = <T extends { id: string }>(a: T[] = [], b: T[] = []): T[] => {
      const byId = new Map<string, T>();
      for (const item of b) byId.set(item.id, item);
      for (const item of a) byId.set(item.id, item);
      return [...byId.values()];
    };
    mergedDays[dayKey] = {
      ...(remoteDay || localDay)!,
      ...(localDay || remoteDay)!,
      routine: mergeById(localDay?.routine, remoteDay?.routine),
      lessons: mergeById(localDay?.lessons, remoteDay?.lessons),
    };
  }
  return {
    ...remote,
    ...local,
    days: mergedDays,
    remoteRevision: remote.remoteRevision,
  };
}

export function measurePayload(payload: unknown): PayloadMeasurement {
  const encoder = new TextEncoder();
  const bytesOf = (value: unknown) => encoder.encode(JSON.stringify(value)).byteLength;
  const largestFields: Array<{ path: string; bytes: number }> = [];
  const walk = (value: unknown, path: string) => {
    if (value === null || typeof value !== 'object') {
      largestFields.push({ path, bytes: bytesOf(value) });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => walk(item, path ? `${path}.${key}` : key));
  };
  walk(payload, '');
  return {
    bytes: bytesOf(payload),
    kib: Math.round((bytesOf(payload) / 1024) * 10) / 10,
    largestFields: largestFields.sort((a, b) => b.bytes - a.bytes).slice(0, 5),
  };
}

export function assertPayloadIsSafe(payload: unknown, label: string): PayloadMeasurement {
  const measurement = measurePayload(payload);
  if (measurement.bytes >= FIRESTORE_BLOCK_BYTES) {
    throw new PlanningPersistenceError(
      'resource-exhausted',
      `${label} está com ${measurement.kib} KiB e ultrapassa a margem segura de envio. O rascunho foi preservado neste dispositivo.`,
      measurement,
    );
  }
  return measurement;
}

export class PlanningPersistenceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly measurement?: PayloadMeasurement,
  ) {
    super(message);
    this.name = 'PlanningPersistenceError';
  }
}

export function friendlyPersistenceError(error: unknown): { code: string; message: string } {
  const raw = error as { code?: string; message?: string };
  const code = raw?.code || 'unknown';
  const messages: Record<string, string> = {
    'permission-denied': 'Você não tem permissão para salvar este planejamento.',
    unauthenticated: 'Sua sessão expirou. Entre novamente para sincronizar.',
    'resource-exhausted': 'O conteúdo excede o tamanho seguro para sincronização. Seu rascunho local foi preservado.',
    'failed-precondition': 'Não foi possível concluir a sincronização agora. Tente novamente.',
    'aborted': 'O planejamento mudou em outro aparelho. Escolha qual versão manter antes de salvar.',
    'conflict': 'O planejamento foi alterado em outro aparelho. Escolha qual versão manter antes de salvar.',
    unavailable: 'O Firebase está indisponível no momento. Seu rascunho ficou salvo neste dispositivo.',
    'network-request-failed': 'Sem conexão. Seu rascunho ficou salvo neste dispositivo.',
    'invalid-argument': 'Há um dado inválido no planejamento. Seu rascunho foi preservado.',
    storage: 'Não foi possível enviar a imagem. Mantenha o editor aberto e tente novamente.',
  };
  return { code, message: messages[code] || raw?.message || 'Não foi possível salvar agora. Seu rascunho local foi preservado.' };
}

export function planningMetadata(planning: WeeklyPlanning) {
  const { days: _days, ...metadata } = planning;
  return metadata;
}
