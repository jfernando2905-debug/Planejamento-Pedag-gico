import React, { useMemo } from 'react';
import { X, Award, BarChart3, CheckCircle2, BookOpen, Clock, Layers, Sparkles } from 'lucide-react';
import { WeeklyPlanning, BNCCItem } from '../types';
import { BNCC_DATA, BNCC_RIGHTS, getFieldVisuals, getAgeGroupFromClassName, getAgeGroupName } from '../data/bnccData';

interface WeeklyBnccSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  planning: WeeklyPlanning;
}

export const WeeklyBnccSummaryModal: React.FC<WeeklyBnccSummaryModalProps> = ({
  isOpen,
  onClose,
  planning
}) => {
  const ageGroupCode = useMemo(() => getAgeGroupFromClassName(planning.className || ''), [planning.className]);
  const ageGroupName = useMemo(() => getAgeGroupName(ageGroupCode), [ageGroupCode]);

  // Aggregate all codes across routine items and lessons
  const stats = useMemo(() => {
    const dayBreakdown: Record<string, { routineCodes: string[]; lessonCodes: string[]; totalCodes: string[] }> = {};
    const allCodesSet = new Set<string>();
    const fieldCounts: Record<string, number> = { EO: 0, CG: 0, TS: 0, EF: 0, ET: 0 };
    const codeOccurrences: Record<string, number> = {};

    const daysKeys = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];

    for (const key of daysKeys) {
      const day = planning.days[key];
      const rCodes: string[] = [];
      const lCodes: string[] = [];

      if (day) {
        if (Array.isArray(day.routine)) {
          for (const r of day.routine) {
            if (Array.isArray(r.bnccCodes)) {
              for (const code of r.bnccCodes) {
                rCodes.push(code);
                allCodesSet.add(code);
                codeOccurrences[code] = (codeOccurrences[code] || 0) + 1;
              }
            }
          }
        }

        if (Array.isArray(day.lessons)) {
          for (const l of day.lessons) {
            if (Array.isArray(l.bnccCodes)) {
              for (const code of l.bnccCodes) {
                lCodes.push(code);
                allCodesSet.add(code);
                codeOccurrences[code] = (codeOccurrences[code] || 0) + 1;
              }
            }
          }
        }
      }

      dayBreakdown[key] = {
        routineCodes: rCodes,
        lessonCodes: lCodes,
        totalCodes: Array.from(new Set([...rCodes, ...lCodes]))
      };
    }

    const uniqueItems: BNCCItem[] = [];
    for (const code of Array.from(allCodesSet)) {
      const item = BNCC_DATA.find(b => b.code === code);
      if (item) {
        uniqueItems.push(item);
        if (fieldCounts[item.fieldOfExperience] !== undefined) {
          fieldCounts[item.fieldOfExperience]++;
        }
      }
    }

    // Mobilized Learning Rights
    const rightsMobilized = new Set<string>();
    for (const item of uniqueItems) {
      if (item.relatedRights) {
        item.relatedRights.forEach(r => rightsMobilized.add(r));
      }
    }

    return {
      totalUniqueCodes: uniqueItems.length,
      fieldCounts,
      uniqueItems,
      rightsMobilized: Array.from(rightsMobilized),
      dayBreakdown,
      codeOccurrences
    };
  }, [planning]);

  if (!isOpen) return null;

  const FIELD_METAS = [
    { code: 'EO', label: 'O eu, o outro e o nós', color: 'emerald' },
    { code: 'CG', label: 'Corpo, gestos e movimentos', color: 'amber' },
    { code: 'TS', label: 'Traços, sons, cores e formas', color: 'purple' },
    { code: 'EF', label: 'Escuta, fala, pensamento e imaginação', color: 'sky' },
    { code: 'ET', label: 'Espaços, tempos, quantidades...', color: 'indigo' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        id="weekly-bncc-summary-modal"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Relatório & Cobertura da BNCC na Semana</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Turma: <strong className="text-sky-600 dark:text-sky-400">{planning.className || 'Educação Infantil'}</strong> ({ageGroupName})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Top Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-1">
              <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">Objetivos Distintos</span>
              <div className="text-2xl font-extrabold text-sky-900 dark:text-white">
                {stats.totalUniqueCodes}
              </div>
              <span className="text-[11px] text-sky-700/80 dark:text-sky-400">mobilizados nesta semana</span>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Direitos de Aprendizagem</span>
              <div className="text-2xl font-extrabold text-emerald-900 dark:text-white">
                {stats.rightsMobilized.length} / 6
              </div>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400">garantidos no planejamento</span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 space-y-1">
              <span className="text-xs font-semibold text-purple-800 dark:text-purple-300">Campos Contemplados</span>
              <div className="text-2xl font-extrabold text-purple-900 dark:text-white">
                {Object.values(stats.fieldCounts).filter(c => c > 0).length} / 5
              </div>
              <span className="text-[11px] text-purple-700/80 dark:text-purple-400">campos de experiências ativos</span>
            </div>
          </div>

          {/* 5 Fields of Experience Balance */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Distribuição por Campos de Experiências
            </h3>

            <div className="space-y-2.5">
              {FIELD_METAS.map((f) => {
                const count = stats.fieldCounts[f.code] || 0;
                const percent = stats.totalUniqueCodes > 0 ? Math.round((count / stats.totalUniqueCodes) * 100) : 0;
                const visual = getFieldVisuals(f.code);

                return (
                  <div key={f.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${visual.badgeBg.split(' ')[0]}`} />
                        <span>[{f.code}] {f.label}</span>
                      </span>
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        {count} {count === 1 ? 'objetivo' : 'objetivos'} ({percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          f.code === 'EO' ? 'bg-emerald-500' :
                          f.code === 'CG' ? 'bg-amber-500' :
                          f.code === 'TS' ? 'bg-purple-500' :
                          f.code === 'EF' ? 'bg-sky-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6 Learning Rights Grid */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Direitos de Aprendizagem e Desenvolvimento
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BNCC_RIGHTS.map((r) => {
                const isPresent = stats.rightsMobilized.includes(r.name);
                return (
                  <div
                    key={r.id}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                      isPresent
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 opacity-60'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${isPresent ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
                    <div>
                      <div className="font-bold text-xs">{r.name}</div>
                      <div className="text-[10px] opacity-80">{isPresent ? 'Mobilizado' : 'Não vinculado'}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All BNCC Objectives Table / List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lista Completa dos Objetivos da Semana ({stats.uniqueItems.length})
            </h3>

            {stats.uniqueItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 border border-dashed rounded-2xl">
                Nenhum código da BNCC foi adicionado aos blocos de rotina ou às aulas desta semana.
              </div>
            ) : (
              <div className="space-y-2">
                {stats.uniqueItems.map((item) => {
                  const visual = getFieldVisuals(item.fieldOfExperience);
                  const timesUsed = stats.codeOccurrences[item.code] || 1;

                  return (
                    <div
                      key={item.code}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-xs px-2 py-0.5 rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900">
                            {item.code}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${visual.badgeBg}`}>
                            {item.fieldName}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Utilizado {timesUsed}x nesta semana
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors"
          >
            Fechar Relatório
          </button>
        </div>
      </div>
    </div>
  );
};
