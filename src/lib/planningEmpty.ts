import { DEFAULT_SCHOOL_ROUTINE } from './dateUtils';
import type { DayPlanning, RoutineItem, WeeklyPlanning } from '../types';

// Regra "planejamento vazio não fica salvo": um planejamento novo só
// passa a existir (rascunho local, backup ou nuvem) quando tiver conteúdo
// de verdade. "Vazio" = só a grade padrão de rotinas, sem nenhuma aula,
// sem texto editado, sem BNCC vinculada, sem fotos/anexos e sem apostila.
//
// O que NÃO conta como conteúdo: os campos que já nascem preenchidos
// (escola, turma, professora, turno, semana, datas, tema geral padrão e
// o sub-cabeçalho "PEDAGÓGICA" de cada dia) — eles vêm das configurações
// ou da grade padrão, não da professora.

const DEFAULT_GENERAL_THEME = 'Planejamento Semanal Pedagógico';
const DEFAULT_DAY_SUBHEADER = 'PEDAGÓGICA';

function isDefaultRoutineItem(item: RoutineItem, index: number): boolean {
  const expected = DEFAULT_SCHOOL_ROUTINE[index];
  if (!expected) return false;
  if (item.time !== expected.time) return false;
  if (item.title !== expected.title) return false;
  if (item.description !== expected.description) return false;
  if (item.order !== expected.order) return false;
  // Qualquer extra (foto, história, BNCC) já é conteúdo da professora.
  if ((item.images || []).length > 0) return false;
  if (item.storyId) return false;
  if ((item.bnccCodes || []).length > 0) return false;
  return true;
}

function isDayEmpty(day: DayPlanning | undefined | null): boolean {
  if (!day) return true;
  // Qualquer aula — mesmo recém-criada e ainda sem texto — já é conteúdo:
  // a professora começou alguma coisa naquele dia.
  if ((day.lessons || []).length > 0) return false;
  const subHeader = (day.subHeader || '').trim();
  if (subHeader !== '' && subHeader !== DEFAULT_DAY_SUBHEADER) return false;
  const routine = day.routine || [];
  // A grade tem que ser exatamente a padrão: faltando, sobrando ou com
  // qualquer item alterado, já houve edição.
  if (routine.length !== DEFAULT_SCHOOL_ROUTINE.length) return false;
  return routine.every((item, index) => isDefaultRoutineItem(item, index));
}

/** Verdadeiro quando o planejamento ainda não tem nenhum conteúdo da professora. */
export function isPlanningEmpty(planning: WeeklyPlanning | null | undefined): boolean {
  if (!planning) return true;
  if (planning.apostilaId) return false;
  if (planning.aiDraft) return false;
  const theme = (planning.generalTheme || '').trim();
  if (theme !== '' && theme !== DEFAULT_GENERAL_THEME) return false;
  if ((planning.generalNotes || '').trim() !== '') return false;
  if ((planning.project || '').trim() !== '') return false;
  if ((planning.bookWorked || '').trim() !== '') return false;
  const days = planning.days || {};
  return Object.values(days).every(isDayEmpty);
}
