import type { WeeklyPlanning } from '../types';

export const FIRESTORE_WARNING_BYTES = 700 * 1024;
export const FIRESTORE_BLOCK_BYTES = 850 * 1024;

export interface PayloadMeasurement {
  bytes: number;
  kib: number;
  largestFields: Array<{ path: string; bytes: number }>;
}

export type PersistenceState = 'idle' | 'saving' | 'saved' | 'error' | 'offline/pending';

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
