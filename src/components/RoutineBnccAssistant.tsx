import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, Plus, Check, Trash2, Search, HelpCircle, BookOpen, AlertCircle, RefreshCw, Layers } from 'lucide-react';
import { BNCCItem, RoutineItem } from '../types';
import { auth } from '../lib/firebase';
import { 
  BNCC_DATA, 
  suggestBnccForRoutine, 
  getAgeGroupFromClassName, 
  getAgeGroupName,
  getFieldVisuals,
  BnccSuggestionResult,
  BNCC_RIGHTS
} from '../data/bnccData';

interface RoutineBnccAssistantProps {
  routineItem: RoutineItem;
  // 'rotina' (padrão) ou 'aula': o assistente também é usado dentro das
  // aulas, e os textos "vinculada a esta rotina" precisam acompanhar.
  contextLabel?: 'rotina' | 'aula';
  classNameStr?: string;
  generalTheme?: string;
  project?: string;
  alreadyUsedCodesInWeek?: string[];
  onUpdateBnccCodes: (newCodes: string[]) => void;
  onOpenManualSearch: () => void;
}

export const RoutineBnccAssistant: React.FC<RoutineBnccAssistantProps> = ({
  routineItem,
  contextLabel = 'rotina',
  classNameStr = '',
  generalTheme = '',
  project = '',
  alreadyUsedCodesInWeek = [],
  onUpdateBnccCodes,
  onOpenManualSearch
}) => {
  const currentCodes = useMemo(() => Array.isArray(routineItem.bnccCodes) ? routineItem.bnccCodes : [], [routineItem.bnccCodes]);
  const ageGroupCode = useMemo(() => getAgeGroupFromClassName(classNameStr), [classNameStr]);
  const ageGroupName = useMemo(() => getAgeGroupName(ageGroupCode), [ageGroupCode]);

  const [aiSuggestions, setAiSuggestions] = useState<BnccSuggestionResult[]>([]);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  // Hybrid instant local suggestions
  const localSuggestions = useMemo(() => {
    return suggestBnccForRoutine({
      title: routineItem.title || '',
      description: routineItem.description || '',
      ageGroupCode,
      generalTheme,
      project,
      alreadyUsedCodes: alreadyUsedCodesInWeek
    });
  }, [routineItem.title, routineItem.description, ageGroupCode, generalTheme, project, alreadyUsedCodesInWeek]);

  // Use AI suggestions if available, otherwise hybrid local suggestions
  const activeSuggestions = aiSuggestions.length > 0 ? aiSuggestions : localSuggestions;

  // Fetch contextual AI suggestions from endpoint if teacher requests deeper AI analysis
  const handleFetchAiSuggestions = async () => {
    setIsLoadingAi(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/ai/suggest-bncc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          title: routineItem.title,
          description: routineItem.description,
          ageGroup: ageGroupName,
          className: classNameStr,
          generalTheme,
          project
        })
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.suggestions)) {
        const enriched: BnccSuggestionResult[] = [];
        for (const s of data.suggestions) {
          const item = BNCC_DATA.find(b => b.code === s.code);
          if (item) {
            enriched.push({
              item,
              confidence: (s.confidence === 'high' || s.confidence === 'medium' || s.confidence === 'possible') ? s.confidence : 'high',
              score: s.confidence === 'high' ? 50 : 30,
              reason: s.reason || 'Objetivo identificado pela IA de acordo com o contexto da atividade.'
            });
          }
        }
        if (enriched.length > 0) {
          setAiSuggestions(enriched);
        }
      }
    } catch (err) {
      console.warn('Erro ao buscar sugestões BNCC da IA:', err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleToggleCode = (code: string) => {
    if (currentCodes.includes(code)) {
      onUpdateBnccCodes(currentCodes.filter(c => c !== code));
    } else {
      onUpdateBnccCodes([...currentCodes, code]);
    }
  };

  const handleRemoveCode = (code: string) => {
    onUpdateBnccCodes(currentCodes.filter(c => c !== code));
  };

  // Associated learning rights from currently selected codes
  const selectedItems = useMemo(() => {
    return currentCodes
      .map(c => BNCC_DATA.find(b => b.code === c))
      .filter((b): b is BNCCItem => b !== undefined);
  }, [currentCodes]);

  const activeRights = useMemo(() => {
    const rightsSet = new Set<string>();
    for (const it of selectedItems) {
      if (it.relatedRights) {
        it.relatedRights.forEach(r => rightsSet.add(r));
      }
    }
    return Array.from(rightsSet);
  }, [selectedItems]);

  return (
    <div className="mt-3 p-3.5 bg-slate-50/90 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-3">
      {/* Header with Title, Age indicator and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                BNCC sugerida para esta atividade
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/40 text-sky-800 dark:text-sky-300">
                {ageGroupCode} • {ageGroupName.split('(')[0].trim()}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Objetivos alinhados ao título, descrição e faixa etária da turma.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenManualSearch}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 flex items-center gap-1 shadow-xs transition-colors"
            title="Abrir banco completo com os 93 objetivos da BNCC"
          >
            <Search className="w-3 h-3 text-slate-500" />
            <span>Pesquisar BNCC</span>
          </button>

          <button
            type="button"
            onClick={handleFetchAiSuggestions}
            disabled={isLoadingAi}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-100 flex items-center gap-1 shadow-xs transition-colors disabled:opacity-50"
            title="Pedir análise semântica aprofundada com a IA"
          >
            <RefreshCw className={`w-3 h-3 ${isLoadingAi ? 'animate-spin text-sky-500' : 'text-sky-600'}`} />
            <span>{isLoadingAi ? 'Analisando...' : 'Atualizar c/ IA'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExplanation(!showExplanation)}
            className="p-1 text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 rounded"
            title="Como funciona o Assistente BNCC"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showExplanation && (
        <div className="p-2.5 bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60 rounded-lg text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
          <strong>Como funciona:</strong> O assistente analisa deterministicamente a faixa etária da turma ({ageGroupCode}) e faz a correlação pedagógica entre o texto da rotina e os 5 campos de experiências. A IA sugere, mas <em>você escolhe</em> quais objetivos adicionar.
        </div>
      )}

      {/* Suggested BNCC Cards */}
      {activeSuggestions.length > 0 ? (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeSuggestions.map((sug) => {
              const isSelected = currentCodes.includes(sug.item.code);
              const fieldVisual = getFieldVisuals(sug.item.fieldOfExperience);
              const timesUsedInWeek = alreadyUsedCodesInWeek.filter(c => c === sug.item.code).length;

              return (
                <div
                  key={sug.item.code}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 dark:border-sky-700 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="space-y-1.5">
                    {/* Top Row: Code, Confidence Badge, and Field */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-xs px-2 py-0.5 rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900">
                          {sug.item.code}
                        </span>

                        <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${fieldVisual.badgeBg}`}>
                          {sug.item.fieldOfExperience} • {sug.item.fieldName}
                        </span>
                      </div>

                      {/* Confidence indicator */}
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        sug.confidence === 'high'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : sug.confidence === 'medium'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          sug.confidence === 'high' ? 'bg-emerald-500' : sug.confidence === 'medium' ? 'bg-amber-500' : 'bg-slate-400'
                        }`} />
                        <span>
                          {sug.confidence === 'high' ? 'Alta relação' : sug.confidence === 'medium' ? 'Boa relação' : 'Relação possível'}
                        </span>
                      </span>
                    </div>

                    {/* Full objective text */}
                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {sug.item.description}
                    </p>

                    {/* Pedagogical reason */}
                    <div className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-1 bg-slate-50 dark:bg-slate-800/80 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-sky-700 dark:text-sky-300 shrink-0">Motivo:</span>
                      <span className="italic">{sug.reason}</span>
                    </div>

                    {/* Week frequency hint if used */}
                    {timesUsedInWeek > 0 && (
                      <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                        ℹ️ Já utilizado {timesUsedInWeek} {timesUsedInWeek === 1 ? 'vez' : 'vezes'} nesta semana.
                      </div>
                    )}
                  </div>

                  {/* Add / Added toggle button */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleToggleCode(sug.item.code)}
                      className={`px-3 py-1 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all ${
                        isSelected
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                          : 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
          Digite ou detalhe a descrição desta rotina acima para ver sugestões automáticas da BNCC, ou clique em "Pesquisar BNCC".
        </div>
      )}

      {/* Linked BNCC Section */}
      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>BNCC vinculada a esta {contextLabel} ({currentCodes.length})</span>
          </span>
          {currentCodes.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateBnccCodes([])}
              className="text-xs text-red-500 hover:text-red-700 font-semibold"
            >
              Remover todos
            </button>
          )}
        </div>

        {currentCodes.length === 0 ? (
          <div className="text-xs text-slate-500 italic">
            {contextLabel === 'aula'
              ? 'Nenhum código da BNCC adicionado a esta aula ainda.'
              : 'Nenhum código da BNCC adicionado a esta atividade de rotina ainda.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {selectedItems.map((item) => {
              const fieldVisual = getFieldVisuals(item.fieldOfExperience);
              return (
                <div
                  key={item.code}
                  className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/90 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900 text-sky-800 dark:text-sky-200">
                        {item.code}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        {item.fieldName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCode(item.code)}
                    className="p-1 rounded text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                    title="Remover este objetivo da rotina"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {/* Active Learning Rights Badges */}
            {activeRights.length > 0 && (
              <div className="pt-1.5 flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Direitos de Aprendizagem mobilizados:
                </span>
                {activeRights.map((r) => {
                  const rightMeta = BNCC_RIGHTS.find(br => br.name === r);
                  return (
                    <span
                      key={r}
                      className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      title={rightMeta?.description || r}
                    >
                      {r}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
