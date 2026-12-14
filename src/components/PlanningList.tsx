import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Calendar,
  Plus,
  Edit3,
  Copy,
  Trash2,
  Filter,
  Clock,
  Layers,
  Eye,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { WeeklyPlanning, SchoolSettings } from '../types';
import { generatePlanningPDF } from '../lib/pdfExport';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { generatePlanningDOCX } from '../lib/docxExport';
import { PlanningPreviewModal } from './PlanningPreviewModal';
import { normalizeText } from '../lib/storyUtils';
import { ExportButtons } from './ExportButtons';
import { formatIsoToBrDate } from '../lib/dateUtils';
import { ShareModal } from './ShareModal';

interface PlanningListProps {
  plannings: WeeklyPlanning[];
  onSelectPlanning: (planning: WeeklyPlanning) => void;
  onDuplicatePlanning: (planning: WeeklyPlanning) => void;
  onDeletePlanning: (id: string) => Promise<boolean> | void;
  onNewPlanning: () => void;
  settings: SchoolSettings | null;
  loading?: boolean;
  /** UID de quem está logado — para distinguir os próprios planejamentos dos recebidos. */
  currentUserId?: string;
  /** Compartilha UM planejamento com as professoras escolhidas. */
  onSharePlanning?: (planning: WeeklyPlanning, recipientUids: string[]) => Promise<void>;
  /** Para de compartilhar UM planejamento. */
  onUnsharePlanning?: (planning: WeeklyPlanning) => Promise<void>;
}

export const PlanningList: React.FC<PlanningListProps> = ({
  plannings = [],
  onSelectPlanning,
  onDuplicatePlanning,
  onDeletePlanning,
  onNewPlanning,
  settings,
  loading = false,
  currentUserId,
  onSharePlanning,
  onUnsharePlanning,
}) => {
  const [searchTerm, setSearchTerm] = useState(() => loadUiValue('pp:planning-list:search', ''));
  const [yearFilter, setYearFilter] = useState(() => loadUiValue('pp:planning-list:year', 'ALL'));
  const [classFilter, setClassFilter] = useState(() => loadUiValue('pp:planning-list:class', 'ALL'));
  useEffect(() => { saveUiValue('pp:planning-list:search', searchTerm); }, [searchTerm]);
  useEffect(() => { saveUiValue('pp:planning-list:year', yearFilter); }, [yearFilter]);
  useEffect(() => { saveUiValue('pp:planning-list:class', classFilter); }, [classFilter]);
  const [previewPlanning, setPreviewPlanning] = useState<WeeklyPlanning | null>(null);
  const [planningToDelete, setPlanningToDelete] = useState<WeeklyPlanning | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [exporting, setExporting] = useState<{ id: string; format: 'pdf' | 'docx' } | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [sharingPlanning, setSharingPlanning] = useState<WeeklyPlanning | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const handleExport = async (planning: WeeklyPlanning, format: 'pdf' | 'docx') => {
    if (exporting) return;
    setExporting({ id: planning.id, format });
    try {
      const result = format === 'pdf'
        ? await generatePlanningPDF(planning, settings || undefined)
        : await generatePlanningDOCX(planning, settings || undefined);
      const label = format === 'pdf' ? 'PDF' : 'Word';
      if (result.failedImages > 0) {
        showToast(
          result.failedImages === 1
            ? `${label} gerado, mas 1 imagem não pôde ser incluída. Verifique a conexão ou a origem da imagem.`
            : `${label} gerado, mas ${result.failedImages} imagens não puderam ser incluídas. Verifique a conexão ou a origem das imagens.`
        );
      } else {
        showToast(`${label} gerado com sucesso!`);
      }
    } catch (err) {
      console.error(`Erro ao gerar ${format === 'pdf' ? 'PDF' : 'DOCX'}:`, err);
      showToast(`Não foi possível gerar o ${format === 'pdf' ? 'PDF' : 'Word'}. Tente novamente.`);
    } finally {
      setExporting(null);
    }
  };

  const safePlannings = Array.isArray(plannings) ? plannings : [];

  const yearsOptions = useMemo(() => {
    const years = Array.from(new Set(safePlannings.map(p => p?.year).filter(Boolean)));
    return ['ALL', ...years];
  }, [safePlannings]);

  const classOptions = useMemo(() => {
    const classes = Array.from(new Set(safePlannings.map(p => p?.className).filter(Boolean)));
    return ['ALL', ...classes];
  }, [safePlannings]);

  const filteredPlannings = useMemo(() => {
    const term = normalizeText(searchTerm);
    return safePlannings.filter((p) => {
      if (!p) return false;
      const matchSearch =
        normalizeText(p.className || '').includes(term) ||
        normalizeText(p.week || '').includes(term) ||
        normalizeText(p.generalTheme || '').includes(term) ||
        normalizeText(p.teacher || '').includes(term);

      const matchYear = yearFilter === 'ALL' || p.year === yearFilter;
      const matchClass = classFilter === 'ALL' || p.className === classFilter;

      return matchSearch && matchYear && matchClass;
    });
  }, [safePlannings, searchTerm, yearFilter, classFilter]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      
      {/* Top Header & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span>Meus Planejamentos Pedagógicos</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gerencie, filtre e exporte todos os seus planejamentos em um único lugar.
            </p>
          </div>

          <button
            id="list-new-planning-btn"
            onClick={onNewPlanning}
            className="min-h-11 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Planejamento</span>
          </button>
        </div>

        {/* Filters bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input 
              id="list-search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por turma, tema, semana..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              id="list-year-filter"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
            >
              <option value="ALL">Todos os Anos</option>
              {yearsOptions.filter(y => y !== 'ALL').map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              id="list-class-filter"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
            >
              <option value="ALL">Todas as Turmas</option>
              {classOptions.filter(c => c !== 'ALL').map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 space-y-3 animate-pulse">
          <Calendar className="w-10 h-10 mx-auto opacity-40 text-blue-500" />
          <p className="text-sm">Carregando planejamentos…</p>
        </div>
      ) : filteredPlannings.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 space-y-3">
          <Calendar className="w-10 h-10 mx-auto opacity-40 text-blue-500" />
          <p className="text-sm">Nenhum planejamento encontrado.</p>
          <button
            onClick={onNewPlanning}
            className="min-h-11 px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white"
          >
            Criar Primeiro Planejamento
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredPlannings.map((p) => {
            // Recebido de outra professora: somente leitura (ver e duplicar
            // para os próprios planejamentos), sem editar nem excluir.
            const isSharedWithMe = !!currentUserId && p.userId !== currentUserId;
            const sharedCount = (p.sharedWith || []).length;
            return (
            <div
              key={p.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:shadow-xl transition-all flex flex-col justify-between space-y-4 group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                    {p.className}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">{p.year}</span>
                </div>

                {isSharedWithMe && (
                  <span className="inline-block mb-2 text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                    Compartilhado por {p.sharedByName || 'outra professora'}
                  </span>
                )}
                {!isSharedWithMe && sharedCount > 0 && (
                  <span className="inline-block mb-2 text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                    Compartilhado com {sharedCount === 1 ? '1 professora' : `${sharedCount} professoras`}
                  </span>
                )}

                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                  {p.week}
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">
                  {p.generalTheme || 'Sem tema definido'}
                </p>

                <div className="text-xs text-slate-500 dark:text-slate-500 space-y-0.5">
                  <div>Profe: <span className="font-semibold">{p.teacher || settings?.teacherName || 'Professor(a)'}</span> • Turno: <span className="font-semibold">{p.period || settings?.defaultPeriod || 'Vespertino'}</span></div>
                  {p.startDate && <div>Período: {formatIsoToBrDate(p.startDate)} a {formatIsoToBrDate(p.endDate)}</div>}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                {/* Main View / Edit buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id={`list-view-btn-${p.id}`}
                    onClick={() => setPreviewPlanning(p)}
                    className="min-h-11 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    title="Visualizar Impressão"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visualizar</span>
                  </button>

                  {isSharedWithMe ? (
                    <button
                      id={`list-duplicate-btn-${p.id}`}
                      onClick={() => onDuplicatePlanning(p)}
                      className="min-h-11 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                      title="Duplicar para meus planejamentos (cópia editável)"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicar p/ mim</span>
                    </button>
                  ) : (
                    <button
                      id={`list-edit-btn-${p.id}`}
                      onClick={() => onSelectPlanning(p)}
                      className="min-h-11 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                      title="Editar Planejamento"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>

                {/* Secondary Utilities toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-100/80 dark:border-slate-800/80">
                  {/* Exportar (PDF / Word) + Imprimir — componente único do app.
                      Imprimir abre a pré-visualização, onde fica a impressão. */}
                  <ExportButtons
                    onExportPdf={() => handleExport(p, 'pdf')}
                    onExportDocx={() => handleExport(p, 'docx')}
                    onPrint={() => setPreviewPlanning(p)}
                    isGeneratingPdf={exporting?.id === p.id && exporting.format === 'pdf'}
                    isGeneratingDocx={exporting?.id === p.id && exporting.format === 'docx'}
                    idPrefix={`list-${p.id}`}
                  />

                  <div className="flex items-center gap-1">
                    {!isSharedWithMe && onSharePlanning && (
                      <button
                        id={`list-share-btn-${p.id}`}
                        onClick={() => setSharingPlanning(p)}
                        className="min-h-11 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                        title="Compartilhar com outra professora"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartilhar</span>
                      </button>
                    )}

                    {!isSharedWithMe && (
                      <>
                        <button
                          id={`list-duplicate-btn-${p.id}`}
                          onClick={() => onDuplicatePlanning(p)}
                          className="min-h-11 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                          title="Duplicar Planejamento"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicar</span>
                        </button>

                        <button
                          id={`list-delete-btn-${p.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlanningToDelete(p);
                          }}
                          className="min-h-11 min-w-11 p-1.5 rounded-lg bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-600 dark:bg-slate-800 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors flex items-center justify-center"
                          title="Excluir Planejamento"
                          aria-label={`Excluir planejamento ${p.className} ${p.week}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Share Modal */}
      <ShareModal
        isOpen={!!sharingPlanning}
        title="Compartilhar planejamento"
        itemLabel={sharingPlanning ? `${sharingPlanning.className} — ${sharingPlanning.week}` : ''}
        initialSharedWith={sharingPlanning?.sharedWith || []}
        currentUserId={currentUserId}
        onSave={async (uids) => {
          if (sharingPlanning) await onSharePlanning?.(sharingPlanning, uids);
        }}
        onUnshare={sharingPlanning ? async () => { await onUnsharePlanning?.(sharingPlanning); } : undefined}
        onClose={() => setSharingPlanning(null)}
      />

      {/* Single Preview Modal */}
      {previewPlanning && (
        <PlanningPreviewModal
          isOpen={!!previewPlanning}
          onClose={() => setPreviewPlanning(null)}
          planning={previewPlanning}
          settings={settings}
          onExportPdf={() => handleExport(previewPlanning, 'pdf')}
          onExportDocx={() => handleExport(previewPlanning, 'docx')}
          isGeneratingPdf={exporting?.id === previewPlanning.id && exporting.format === 'pdf'}
          isGeneratingDocx={exporting?.id === previewPlanning.id && exporting.format === 'docx'}
        />
      )}

      {/* Floating Toast Feedback Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-bottom duration-200 border border-slate-700 dark:border-slate-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {planningToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Excluir Planejamento</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ação irreversível</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Tem certeza de que deseja excluir o planejamento da turma <strong>"{planningToDelete.className}" ({planningToDelete.week})</strong>?
            </p>

            {deleteError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{deleteError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                id="delete-modal-cancel-btn"
                onClick={() => { setPlanningToDelete(null); setDeleteError(''); }}
                disabled={isDeleting}
                className="min-h-11 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                id="delete-modal-confirm-btn"
                disabled={isDeleting}
                onClick={async () => {
                  setDeleteError('');
                  setIsDeleting(true);
                  try {
                    const ok = await onDeletePlanning(planningToDelete.id);
                    if (ok === false) {
                      setDeleteError('Não foi possível excluir. Verifique a conexão e tente novamente.');
                    } else {
                      setPlanningToDelete(null);
                    }
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="min-h-11 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all flex items-center gap-1.5 disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'Excluindo…' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
