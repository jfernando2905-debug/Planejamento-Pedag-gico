import React, { useState, useEffect, useRef } from 'react';
import { 
  Save, 
  Plus, 
  Trash2, 
  Copy, 
  ArrowUp, 
  ArrowDown, 
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Clock, 
  BookOpen, 
  Sparkles, 
  FileCheck, 
  CheckCircle2, 
  Tag,
  Boxes,
  ExternalLink,
  Layers,
  Calendar,
  Eye,
  BookMarked,
  BookOpenCheck,
  ArrowLeft,
  X,
  AlertTriangle,
  FolderPlus,
  FolderDown,
  Search,
  ListChecks,
  RefreshCw,
  BarChart3
} from 'lucide-react';
import { getWeekDatesFromStartDate, buildDefaultRoutineForDay, formatIsoToBrDate, getLocalTodayIso, isMondayIsoDate, getDayFullDateBr } from '../lib/dateUtils';
import { convertPlainTextToHtml } from '../lib/richTextUtils';
import { 
  WeeklyPlanning, 
  DayPlanning, 
  RoutineItem, 
  Lesson, 
  SchoolSettings,
  SavedLesson,
  Story,
  BibleLesson,
  Apostila
} from '../types';
import { auth } from '../lib/firebase';
import { RichTextEditor } from './RichTextEditor';
import { ImageUploader } from './ImageUploader';
import { BnccSelectorModal } from './BnccSelectorModal';
import { RoutineBnccAssistant } from './RoutineBnccAssistant';
import { WeeklyBnccSummaryModal } from './WeeklyBnccSummaryModal';
import { getAgeGroupFromClassName } from '../data/bnccData';
import { PlanningPreviewModal } from './PlanningPreviewModal';
import { StorySelectorModal } from './StorySelectorModal';
import { SaveStoryModal } from './SaveStoryModal';
import { BibleLessonSelectorModal } from './BibleLessonSelectorModal';
import { RoutinePresetModal } from './RoutinePresetModal';
import { ConfirmModal } from './ConfirmModal';
import { isStoryRoutine, extractStoryTitleFromRoutine, findDuplicateStory } from '../lib/storyUtils';
import { generatePlanningPDF } from '../lib/pdfExport';
import { generatePlanningDOCX } from '../lib/docxExport';
import { ExportButtons } from './ExportButtons';
import { ItemMenu } from './ItemMenu';
import { PrimaryButton } from './PrimaryButton';
import { DEFAULT_MATERIALS } from '../data/materialsData';
import type { PersistenceState, PlanningConflict, PlanningSaveResult } from '../lib/planningPersistence';
import { mergeWeeklyPlannings } from '../lib/planningPersistence';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { isPlanningEmpty } from '../lib/planningEmpty';

interface PlanningEditorProps {
  currentPlanning: WeeklyPlanning;
  onChangePlanning: (planning: WeeklyPlanning) => void;
  onSaveFirebase: (planning: WeeklyPlanning, opts?: { force?: boolean }) => Promise<PlanningSaveResult> | void;
  // Regra "planejamento vazio não fica salvo": o editor precisa saber se
  // o planejamento atual já existe na nuvem para não chamar de "salvo"
  // um planejamento novo e vazio nem tentar salvá-lo.
  isSavedPlanning?: boolean;
  // C4: called when the user chooses "Manter a da nuvem" in the conflict screen.
  onAcceptRemotePlanning?: (remote: WeeklyPlanning) => void | Promise<void>;
  persistenceState?: PersistenceState;
  persistenceMessage?: string;
  settings: SchoolSettings | null;
  savedLessons: SavedLesson[];
  onSaveLessonToBank?: (lesson: SavedLesson) => void;
  stories?: Story[];
  onSaveStoryToBank?: (story: Story) => void;
  bibleLessons?: BibleLesson[];
  onClose?: () => void;
  onDiscardChanges?: () => void;
  // Banco de Apostilas: a lista resolve o link da apostila vinculada
  // (apostilaId) para o botão "Ver PDF"; desvincular limpa os campos.
  apostilas?: Apostila[];
  onUnlinkApostila?: () => void;
  // Item 3: dia ativo controlado pelo App (não zera ao trocar de aba);
  // guarda de "Novo Planejamento" (reusa o modal de alterações não salvas).
  activeDayKey: DayKey;
  onActiveDayChange: (day: DayKey) => void;
  onDirtyChange?: (dirty: boolean) => void;
  newPlanningGuardRequest?: { id: number } | null;
  onNewPlanningGuardConsumed?: () => void;
  onConfirmNewPlanning?: () => void;
}

const DAYS_KEYS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as const;
export type DayKey = typeof DAYS_KEYS[number];

const DAY_LABELS: Record<DayKey, string> = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira'
};

const SUBJECT_OPTIONS = [
  'LINGUAGEM',
  'MATEMÁTICA',
  'ARTES',
  'NATUREZA E SOCIEDADE',
  'MUSICALIZAÇÃO',
  'AULA BÍBLICA / DEVOCIONAL',
  'BILÍNGUE',
  'CONTAÇÃO DE HISTÓRIA',
  'ATIVIDADE RECREATIVA',
  'EDUCAÇÃO FÍSICA'
];

// Item 2 (Top 5): resumo em texto puro de conteúdo rico (HTML) para exibir
// no cabeçalho de um bloco recolhido, sem esconder que há conteúdo.
function stripHtmlToText(html: string): string {
  return (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(text: string, max: number): string {
  const t = (text || '').trim();
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
}

// Helper to extract clean content signature for detecting unsaved user changes,
// ignoring volatile metadata/timestamps like createdAt and updatedAt
function getPlanningComparisonSignature(planning: WeeklyPlanning | null | undefined): string {
  if (!planning) return '';
  return JSON.stringify({
    id: planning.id,
    schoolName: planning.schoolName || '',
    className: planning.className || '',
    year: planning.year || '',
    teacher: planning.teacher || '',
    period: planning.period || '',
    week: planning.week || '',
    startDate: planning.startDate || '',
    endDate: planning.endDate || '',
    generalTheme: planning.generalTheme || '',
    project: planning.project || '',
    bookWorked: planning.bookWorked || '',
    generalNotes: planning.generalNotes || '',
    aiDraft: planning.aiDraft || false,
    days: planning.days || {}
  });
}

export const PlanningEditor: React.FC<PlanningEditorProps> = ({
  currentPlanning,
  onChangePlanning,
  onSaveFirebase,
  onAcceptRemotePlanning,
  settings,
  savedLessons,
  onSaveLessonToBank,
  stories = [],
  onSaveStoryToBank,
  bibleLessons = [],
  onClose,
  onDiscardChanges,
  apostilas = [],
  onUnlinkApostila,
  activeDayKey,
  onActiveDayChange,
  onDirtyChange,
  newPlanningGuardRequest,
  onNewPlanningGuardConsumed,
  onConfirmNewPlanning
  ,persistenceState = 'idle'
  ,persistenceMessage = ''
  ,isSavedPlanning
}) => {
  // Regra "planejamento vazio não fica salvo": planejamento novo e vazio
  // não é "salvo" nem "com alterações" — ele ainda não existe em lugar
  // nenhum. Sem a prop, usa a revisão confirmada como fallback.
  const isPersistedPlanning = isSavedPlanning ?? currentPlanning.remoteRevision != null;
  const isEmptyUnsavedPlanning = isPlanningEmpty(currentPlanning) && !isPersistedPlanning;
  const [bnccModalOpen, setBnccModalOpen] = useState(false);
  const [bnccModalTarget, setBnccModalTarget] = useState<{
    type: 'routine' | 'lesson';
    id: string;
  } | null>(null);
  const [weeklyBnccSummaryOpen, setWeeklyBnccSummaryOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('Salvo');
  const [showImportLessonModal, setShowImportLessonModal] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingDocx, setIsGeneratingDocx] = useState(false);

  // Exclusão de rotina/aula aguardando confirmação no ConfirmModal.
  // A confirmação aparece SEMPRE — até para item vazio. O hasContent só
  // muda o texto do aviso (item com conteúdo avisa que o conteúdo será
  // apagado); ele nunca dispensa a confirmação.
  const [pendingDelete, setPendingDelete] = useState<{ kind: 'routine' | 'lesson'; id: string; label: string; hasContent: boolean } | null>(null);
  // C4: save conflict reported by the server (another device saved first).
  const [saveConflict, setSaveConflict] = useState<PlanningConflict | null>(null);
  const [isResolvingConflict, setIsResolvingConflict] = useState(false);

  // Story Save / Update Modal State
  const [saveStoryTarget, setSaveStoryTarget] = useState<{
    routineId?: string;
    lessonId?: string;
    initialData: {
      id?: string;
      title: string;
      author?: string;
      description: string;
      objectives?: string;
      ageRange?: string;
      imageUrl?: string;
    };
    isUpdateMode?: boolean;
  } | null>(null);
  
  // Toast & Import Modal states
  const [toastMessage, setToastMessage] = useState<string>('');
  // Item 10 (UX desktop): toast de erro, no mesmo padrão visual do toast de
  // sucesso (só muda a cor/ícone) — substitui os alert() nativos do editor.
  const [errorToastMessage, setErrorToastMessage] = useState<string>('');
  const showErrorToast = (message: string) => {
    setErrorToastMessage(message);
    setTimeout(() => setErrorToastMessage(''), 5000);
  };
  // Item 3 (UX desktop): visão Dia | Semana do editor; a escolha persiste
  // na sessão, no mesmo padrão dos filtros do Banco de Aulas.
  const [editorView, setEditorView] = useState<'dia' | 'semana'>(() => {
    const saved = loadUiValue<string>('pp:editor:view', 'dia');
    return saved === 'semana' ? 'semana' : 'dia';
  });
  useEffect(() => { saveUiValue('pp:editor:view', editorView); }, [editorView]);
  const [importSearchTerm, setImportSearchTerm] = useState<string>(() => loadUiValue('pp:editor:import-search', ''));
  const [importSubjectFilter, setImportSubjectFilter] = useState<string>(() => loadUiValue('pp:editor:import-subject', 'todos'));
  useEffect(() => { saveUiValue('pp:editor:import-search', importSearchTerm); }, [importSearchTerm]);
  useEffect(() => { saveUiValue('pp:editor:import-subject', importSubjectFilter); }, [importSubjectFilter]);
  const [importPreviewLesson, setImportPreviewLesson] = useState<SavedLesson | null>(null);

  // Block AI Assistant States
  const [generatingRoutineId, setGeneratingRoutineId] = useState<string | null>(null);
  const [blockAiModalLesson, setBlockAiModalLesson] = useState<Lesson | null>(null);
  const [blockAiPrompt, setBlockAiPrompt] = useState<string>('');
  const [isGeneratingBlockLesson, setIsGeneratingBlockLesson] = useState<boolean>(false);
  // Prévia da aula gerada por IA para o bloco: nada é aplicado sem conferir.
  const [blockAiPreview, setBlockAiPreview] = useState<Lesson | null>(null);
  // Confirmação de substituição quando o bloco já tem conteúdo.
  const [blockAiConfirmOverwrite, setBlockAiConfirmOverwrite] = useState<boolean>(false);

  const closeBlockAiModal = () => {
    setBlockAiModalLesson(null);
    setBlockAiPrompt('');
    setBlockAiPreview(null);
    setBlockAiConfirmOverwrite(false);
  };

  // O bloco já tem conteúdo que seria substituído pela aula gerada?
  const blockAiTargetHasContent = (lesson: Lesson | null): boolean => {
    if (!lesson) return false;
    return Boolean(
      lesson.objectives?.trim() ||
      lesson.development?.trim() ||
      (lesson.materials?.length || 0) > 0
    );
  };

  // Retractable Title Model Preset State
  const [expandedTitleItemId, setExpandedTitleItemId] = useState<string | null>(null);

  // Item 2 (Top 5): altura da barra de ações (varia no celular, pois os
  // botões quebram linha) para posicionar as abas de dia logo abaixo dela.
  const actionBarRef = useRef<HTMLDivElement | null>(null);
  const [actionBarHeight, setActionBarHeight] = useState(0);
  useEffect(() => {
    const el = actionBarRef.current;
    if (!el) return;
    const update = () => setActionBarHeight(el.getBoundingClientRect().height);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // AI Handler for individual Routine Block
  const handleGenerateRoutineWithAi = async (routineItem: RoutineItem) => {
    setGeneratingRoutineId(routineItem.id);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/ai/generate-routine-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          title: routineItem.title,
          time: routineItem.time,
          prompt: routineItem.description || routineItem.title,
          ageGroup: currentPlanning.className || settings?.defaultClass || 'KINDER 3'
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erro ao gerar descrição da rotina com IA');
      }
      handleUpdateRoutine(routineItem.id, 'description', data.description);
      setToastMessage(`Descrição da rotina "${routineItem.title || 'Rotina'}" gerada com IA!`);
      setTimeout(() => setToastMessage(''), 3500);
    } catch (err: any) {
      showErrorToast(err?.message || 'Falha ao gerar rotina com IA');
    } finally {
      setGeneratingRoutineId(null);
    }
  };

  // AI Handler for individual Lesson Block
  const handleGenerateBlockLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockAiModalLesson) return;

    setIsGeneratingBlockLesson(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/ai/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          prompt: blockAiPrompt || blockAiModalLesson.theme || blockAiModalLesson.subject,
          subject: blockAiModalLesson.subject,
          theme: blockAiModalLesson.theme,
          ageGroup: currentPlanning.className || settings?.defaultClass || 'KINDER 3'
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Falha ao gerar aula');
      }

      const aiLesson = data.lesson;
      const updatedLesson: Lesson = {
        ...blockAiModalLesson,
        subject: aiLesson.disciplina || blockAiModalLesson.subject,
        theme: aiLesson.nome || aiLesson.tema || blockAiModalLesson.theme,
        objectives: aiLesson.objetivos || blockAiModalLesson.objectives,
        bnccCodes: aiLesson.bnccCodes || blockAiModalLesson.bnccCodes,
        development: aiLesson.desenvolvimento || blockAiModalLesson.development,
        materials: aiLesson.materiais || blockAiModalLesson.materials,
        notes: aiLesson.observacoes || blockAiModalLesson.notes
      };

      // Mostra a PRÉVIA para a professora conferir antes de aplicar. Nada é
      // sobrescrito e nada vai para o Banco de Aulas sozinho: aplicar e
      // "Salvar no Banco" são ações explícitas na prévia.
      setBlockAiPreview(updatedLesson);
      setBlockAiConfirmOverwrite(false);
    } catch (err: any) {
      showErrorToast(err?.message || 'Falha ao gerar conteúdo da aula com IA');
    } finally {
      setIsGeneratingBlockLesson(false);
    }
  };

  // Aplica a aula da prévia no bloco (após conferir; com confirmação extra
  // quando o bloco já tinha conteúdo).
  const handleApplyBlockAiPreview = () => {
    if (!blockAiPreview || !blockAiModalLesson) return;
    if (blockAiTargetHasContent(blockAiModalLesson) && !blockAiConfirmOverwrite) return;

    const currentDayObj = currentPlanning.days[activeDayKey];
    const updatedLessons = currentDayObj.lessons.map(l => l.id === blockAiPreview.id ? blockAiPreview : l);
    updateDayField({
      ...currentDayObj,
      lessons: updatedLessons
    });

    setToastMessage(`Aula das ${blockAiPreview.time} gerada com IA e preenchida!`);
    setTimeout(() => setToastMessage(''), 3500);
    closeBlockAiModal();
  };

  // "Salvar no Banco" explícito a partir da prévia da aula gerada por IA.
  const handleSaveBlockAiPreviewToBank = () => {
    if (!blockAiPreview || !onSaveLessonToBank) return;
    onSaveLessonToBank({
      id: `ai-block-${crypto.randomUUID()}`,
      userId: auth.currentUser?.uid || currentPlanning.userId || '',
      name: blockAiPreview.theme || blockAiPreview.subject,
      subject: blockAiPreview.subject,
      theme: blockAiPreview.theme,
      objectives: blockAiPreview.objectives,
      bnccCodes: blockAiPreview.bnccCodes,
      development: blockAiPreview.development,
      materials: blockAiPreview.materials,
      notes: blockAiPreview.notes,
      createdAt: new Date().toISOString()
    });
    setToastMessage(`Aula "${blockAiPreview.theme || blockAiPreview.subject}" salva no Banco de Aulas!`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Export lesson from planning to Bank
  const handleExportLessonToBank = (lesson: Lesson) => {
    const saved: SavedLesson = {
      id: `exported-${crypto.randomUUID()}`,
      userId: auth.currentUser?.uid || currentPlanning.userId || '',
      name: lesson.theme || lesson.subject || 'Aula do Planejamento',
      subject: lesson.subject || 'LINGUAGEM',
      theme: lesson.theme || '',
      objectives: lesson.objectives || '',
      bnccCodes: lesson.bnccCodes || [],
      development: lesson.development || '',
      materials: lesson.materials || [],
      notes: lesson.notes || '',
      createdAt: new Date().toISOString()
    };

    if (onSaveLessonToBank) {
      onSaveLessonToBank(saved);
    }
    setToastMessage(`Aula "${saved.name}" exportada com sucesso para o Banco de Aulas!`);
    setTimeout(() => setToastMessage(''), 3500);
  };
  
  // Track saved snapshot to detect unsaved modifications
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>(() => getPlanningComparisonSignature(currentPlanning));

  useEffect(() => {
    // When switching to a different planning, reset initial snapshot
    setLastSavedSnapshot(getPlanningComparisonSignature(currentPlanning));
  }, [currentPlanning.id]);

  const isDirty = getPlanningComparisonSignature(currentPlanning) !== lastSavedSnapshot;

  // Item 3: o App precisa saber se há edição suja para guardar o
  // "Novo Planejamento" (a proteção vive no modal abaixo).
  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Item 3: pedido do App para abrir o modal de alterações não salvas
  // antes de criar um novo planejamento; a ação pendente é resolvida
  // nos botões do modal ("Salvar e Sair" / "Sair sem Salvar").
  const [pendingGuardAction, setPendingGuardAction] = useState<'new-planning' | null>(null);
  useEffect(() => {
    if (!newPlanningGuardRequest) return;
    setPendingGuardAction('new-planning');
    setUnsavedModalOpen(true);
    onNewPlanningGuardConsumed?.();
  }, [newPlanningGuardRequest, onNewPlanningGuardConsumed]);

  const handleSave = async (): Promise<boolean> => {
    if (!auth.currentUser?.uid) {
      showErrorToast('Você precisa estar autenticado para salvar planejamentos.');
      return false;
    }
    // Regra "planejamento vazio não fica salvo": salvar um planejamento
    // novo e vazio não cria nada — avisa com calma em vez de fingir erro.
    if (isEmptyUnsavedPlanning) {
      setToastMessage('Nada para salvar ainda — adicione uma aula ou edite a rotina para salvar o planejamento.');
      setTimeout(() => setToastMessage(''), 4500);
      return false;
    }
    setSaveStatus('Salvando...');
    try {
      const res = await onSaveFirebase(currentPlanning);
      if (res && res.success === false) {
        // C4: a conflict opens the resolution screen instead of an alert —
        // the server version is never overwritten silently.
        if (res.conflict) {
          setSaveConflict(res.conflict);
          setSaveStatus('Conflito: escolha qual versão manter');
          return false;
        }
        setSaveStatus(res.error || 'Erro ao salvar no Firebase');
        showErrorToast(`Erro ao salvar no Firebase: ${res.error}`);
        return false;
      } else {
        // Mark as clean only after Firestore confirms successful save.
        // Um rascunho gerado pela IA deixa de pedir a conferência de datas.
        const savedPlanning = currentPlanning.aiDraft
          ? { ...currentPlanning, aiDraft: false }
          : currentPlanning;
        if (currentPlanning.aiDraft) {
          onChangePlanning(savedPlanning);
        }
        setLastSavedSnapshot(getPlanningComparisonSignature(savedPlanning));
        setSaveStatus('Salvo na nuvem');
        setToastMessage('Planejamento salvo e sincronizado na nuvem!');
        setTimeout(() => setToastMessage(''), 3500);
        setTimeout(() => setSaveStatus(''), 3500);
        return true;
      }
    } catch (e: any) {
      setSaveStatus('Erro ao salvar');
      showErrorToast(e?.message || 'Erro ao persistir no Firebase');
      return false;
    }
  };

  // A professora conferiu as datas do rascunho gerado pela IA: o aviso some.
  // (A flag também é limpa automaticamente ao salvar — ver handleSave.)
  const dismissAiDraftNotice = () => {
    const next = { ...currentPlanning, aiDraft: false };
    onChangePlanning(next);
    setLastSavedSnapshot(getPlanningComparisonSignature(next));
  };

  // C4: conflict resolution. "Manter a minha" re-saves on top of the fresh
  // server revision (explicit user choice, never silent). "Manter a da nuvem"
  // discards the local edits for this planning. "Mesclar" unions routines and
  // lessons by id and saves the merged week.
  const resolveConflictKeepMine = async () => {
    if (!saveConflict) return;
    setIsResolvingConflict(true);
    try {
      const res = await onSaveFirebase(currentPlanning, { force: true });
      if (res && res.success === false && res.conflict) {
        setSaveConflict(res.conflict);
        return;
      }
      if (res && res.success === false) {
        showErrorToast(`Erro ao salvar: ${res.error || 'tente novamente.'}`);
        return;
      }
      setLastSavedSnapshot(getPlanningComparisonSignature(currentPlanning));
      setSaveConflict(null);
      setSaveStatus('Salvo na nuvem');
      setToastMessage('Sua versão foi salva na nuvem.');
      setTimeout(() => setToastMessage(''), 3500);
    } finally {
      setIsResolvingConflict(false);
    }
  };

  const resolveConflictKeepRemote = async () => {
    if (!saveConflict) return;
    const remote = saveConflict.remote;
    setIsResolvingConflict(true);
    try {
      await onAcceptRemotePlanning?.(remote);
      setLastSavedSnapshot(getPlanningComparisonSignature(remote));
      setSaveConflict(null);
      setSaveStatus('Versão da nuvem carregada');
      setToastMessage('A versão da nuvem foi carregada.');
      setTimeout(() => setToastMessage(''), 3500);
    } finally {
      setIsResolvingConflict(false);
    }
  };

  const resolveConflictMerge = async () => {
    if (!saveConflict) return;
    const merged = mergeWeeklyPlannings(currentPlanning, saveConflict.remote);
    setIsResolvingConflict(true);
    try {
      onChangePlanning(merged);
      const res = await onSaveFirebase(merged, { force: true });
      if (res && res.success === false && res.conflict) {
        setSaveConflict(res.conflict);
        return;
      }
      if (res && res.success === false) {
        showErrorToast(`Erro ao salvar a mesclagem: ${res.error || 'tente novamente.'}`);
        return;
      }
      setLastSavedSnapshot(getPlanningComparisonSignature(merged));
      setSaveConflict(null);
      setSaveStatus('Salvo na nuvem');
      setToastMessage('Versões mescladas e salvas na nuvem!');
      setTimeout(() => setToastMessage(''), 3500);
    } finally {
      setIsResolvingConflict(false);
    }
  };

  const handleCloseEditor = () => {
    if (isDirty) {
      setUnsavedModalOpen(true);
    } else if (onClose) {
      onClose();
    }
  };

  const [storySelectorTarget, setStorySelectorTarget] = useState<{
    type: 'routine' | 'lesson';
    id: string;
    targetTitle?: string;
  } | null>(null);

  const [routinePresetTarget, setRoutinePresetTarget] = useState<{
    routineId: string;
    mode: 'title' | 'description';
    currentValue: string;
  } | null>(null);

  const handleSelectRoutinePreset = (selectedValue: string, append?: boolean) => {
    if (!routinePresetTarget) return;
    const { routineId, mode, currentValue } = routinePresetTarget;

    if (mode === 'title') {
      handleUpdateRoutine(routineId, 'title', selectedValue);
    } else if (mode === 'description') {
      const presetHtml = convertPlainTextToHtml(selectedValue);
      if (append && currentValue && currentValue.trim().length > 0) {
        const curHtml = convertPlainTextToHtml(currentValue);
        handleUpdateRoutine(routineId, 'description', `${curHtml}${presetHtml}`);
      } else {
        handleUpdateRoutine(routineId, 'description', presetHtml);
      }
    }
  };

  const handleSelectStoryForTarget = (story: Story) => {
    if (!storySelectorTarget) return;

    const { type, id } = storySelectorTarget;
    const currentDay = currentPlanning.days[activeDayKey];

    if (type === 'routine') {
      const updatedRoutine = currentDay.routine.map((item) => {
        if (item.id !== id) return item;

        const newTitle = item.title && item.title.trim() !== '' 
          ? (item.title.toLowerCase().includes(story.title.toLowerCase()) ? item.title : `${item.title}: ${story.title}`)
          : `CONTAÇÃO DE HISTÓRIA: ${story.title}`;

        const storyDetails = `<p><strong>📖 História:</strong> "${story.title}" (${story.author || 'Autor desconhecido'})</p><p><strong>Sinopse:</strong> ${story.description}</p>${story.objectives ? `<p><strong>Objetivos:</strong> ${story.objectives}</p>` : ''}`;
        const newDesc = item.description ? `${storyDetails}<br/>${convertPlainTextToHtml(item.description)}` : storyDetails;

        const images = [...(item.images || [])];
        if (story.imageUrl && !images.includes(story.imageUrl)) {
          images.push(story.imageUrl);
        }

        return {
          ...item,
          title: newTitle,
          description: newDesc,
          images,
          storyId: story.id,
        };
      });

      const updatedDay = { ...currentDay, routine: updatedRoutine };
      const updatedPlanning = {
        ...currentPlanning,
        days: { ...currentPlanning.days, [activeDayKey]: updatedDay }
      };
      onChangePlanning(updatedPlanning);
    } else if (type === 'lesson') {
      const updatedLessons = currentDay.lessons.map((lesson) => {
        if (lesson.id !== id) return lesson;

        const storyDev = `<p><strong>📖 Livro / História:</strong> ${story.title} ${story.author ? `(Autor: ${story.author})` : ''}</p><p><strong>Faixa Etária:</strong> ${story.ageRange || 'Educação Infantil'}</p><p><strong>Sinopse:</strong> ${story.description}</p>${story.objectives ? `<p><strong>Objetivos Pedagógicos:</strong> ${story.objectives}</p>` : ''}<br/>${lesson.development || ''}`;

        const images = [...(lesson.images || [])];
        if (story.imageUrl && !images.includes(story.imageUrl)) {
          images.push(story.imageUrl);
        }

        return {
          ...lesson,
          theme: story.title,
          objectives: lesson.objectives ? `${lesson.objectives}\n${story.objectives}` : (story.objectives || lesson.objectives),
          development: storyDev,
          images,
        };
      });

      const updatedDay = { ...currentDay, lessons: updatedLessons };
      const updatedPlanning = {
        ...currentPlanning,
        days: { ...currentPlanning.days, [activeDayKey]: updatedDay }
      };
      onChangePlanning(updatedPlanning);
    }

    setStorySelectorTarget(null);
  };

  const handleOpenSaveStoryModal = (item: RoutineItem, isUpdateMode = false) => {
    const suggestedTitle = extractStoryTitleFromRoutine(item.title);
    const existingStory = (item.storyId && stories.find(s => s.id === item.storyId)) ||
      findDuplicateStory(stories, suggestedTitle || item.title);

    setSaveStoryTarget({
      routineId: item.id,
      initialData: {
        id: existingStory?.id || item.storyId,
        title: existingStory?.title || suggestedTitle || item.title || 'Contação de História',
        author: existingStory?.author || '',
        description: item.description || existingStory?.description || '',
        objectives: existingStory?.objectives || '',
        ageRange: existingStory?.ageRange || currentPlanning.className || settings?.defaultClass || '3 a 5 anos',
        imageUrl: (item.images && item.images.length > 0 ? item.images[0] : existingStory?.imageUrl) || ''
      },
      isUpdateMode
    });
  };

  const handleSaveStoryFromModal = (savedStory: Story) => {
    if (onSaveStoryToBank) {
      onSaveStoryToBank(savedStory);
    }

    if (saveStoryTarget?.routineId) {
      const rId = saveStoryTarget.routineId;
      const currentDay = currentPlanning.days[activeDayKey];
      const updatedRoutine = currentDay.routine.map(r => {
        if (r.id !== rId) return r;
        const images = [...(r.images || [])];
        if (savedStory.imageUrl && !images.includes(savedStory.imageUrl)) {
          images.push(savedStory.imageUrl);
        }
        return {
          ...r,
          storyId: savedStory.id,
          images
        };
      });
      const updatedPlanning = {
        ...currentPlanning,
        days: {
          ...currentPlanning.days,
          [activeDayKey]: { ...currentDay, routine: updatedRoutine }
        }
      };
      onChangePlanning(updatedPlanning);
    }

    setToastMessage(`História "${savedStory.title}" salva no Banco de Histórias com sucesso!`);
    setTimeout(() => setToastMessage(''), 4000);
    setSaveStoryTarget(null);
  };

  const [bibleSelectorTarget, setBibleSelectorTarget] = useState<{
    type: 'routine' | 'lesson';
    id: string;
    targetTitle?: string;
  } | null>(null);

  const handleSelectBibleLessonForTarget = (bLesson: BibleLesson) => {
    if (!bibleSelectorTarget) return;

    const { type, id } = bibleSelectorTarget;
    const currentDay = currentPlanning.days[activeDayKey];

    if (type === 'routine') {
      const updatedRoutine = currentDay.routine.map((item) => {
        if (item.id !== id) return item;

        const newTitle = item.title && item.title.trim() !== '' 
          ? (item.title.toLowerCase().includes(bLesson.title.toLowerCase()) ? item.title : `AULA BÍBLICA: ${bLesson.title}`)
          : `AULA BÍBLICA: ${bLesson.title}`;

        const passageText = bLesson.passage ? `<p><strong>📖 Passagem:</strong> ${bLesson.passage}</p>` : '';
        const principleText = bLesson.principle ? `<p><strong>✨ Princípio:</strong> ${bLesson.principle}</p>` : '';
        const verseText = bLesson.keyVerse ? `<p><strong>💬 Versículo:</strong> "${bLesson.keyVerse}"</p>` : '';
        const objText = bLesson.objectives ? `<p><strong>📌 Objetivos:</strong></p>${convertPlainTextToHtml(bLesson.objectives)}` : '';
        const matText = bLesson.materials ? `<p><strong>🎨 Materiais:</strong> ${bLesson.materials}</p>` : '';
        const devText = bLesson.development ? `<p><strong>📝 Desenvolvimento:</strong></p>${convertPlainTextToHtml(bLesson.development)}` : '';

        const fullDesc = `${passageText}${principleText}${verseText}${objText}${matText}${devText}`.trim();
        const finalDesc = item.description ? `${fullDesc}<br/>${convertPlainTextToHtml(item.description)}` : fullDesc;

        return {
          ...item,
          title: newTitle,
          description: finalDesc,
        };
      });

      const updatedDay = { ...currentDay, routine: updatedRoutine };
      const updatedPlanning = {
        ...currentPlanning,
        days: { ...currentPlanning.days, [activeDayKey]: updatedDay }
      };
      onChangePlanning(updatedPlanning);
    } else if (type === 'lesson') {
      const updatedLessons = currentDay.lessons.map((lesson) => {
        if (lesson.id !== id) return lesson;

        const bibleDev = `<p><strong>📖 Passagem Bíblica:</strong> ${bLesson.passage || 'Bíblia Sagrada'}</p>${bLesson.principle ? `<p><strong>✨ Princípio:</strong> ${bLesson.principle}</p>` : ''}${bLesson.keyVerse ? `<p><strong>💬 Versículo Chave:</strong> "${bLesson.keyVerse}"</p>` : ''}<br/>${bLesson.development || ''}`;

        return {
          ...lesson,
          subject: 'AULA BÍBLICA / DEVOCIONAL',
          theme: bLesson.title,
          objectives: bLesson.objectives + (bLesson.keyVerse ? `\n\nVersículo Chave: "${bLesson.keyVerse}"` : ''),
          development: bibleDev,
          materials: bLesson.materials ? [bLesson.materials] : lesson.materials,
        };
      });

      const updatedDay = { ...currentDay, lessons: updatedLessons };
      const updatedPlanning = {
        ...currentPlanning,
        days: { ...currentPlanning.days, [activeDayKey]: updatedDay }
      };
      onChangePlanning(updatedPlanning);
    }

    setBibleSelectorTarget(null);
  };

  const handleExportPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const result = await generatePlanningPDF(currentPlanning, settings || undefined);
      if (result.failedImages > 0) {
        setToastMessage(
          result.failedImages === 1
            ? 'PDF gerado, mas 1 imagem não pôde ser incluída. Verifique a conexão ou a origem da imagem.'
            : `PDF gerado, mas ${result.failedImages} imagens não puderam ser incluídas. Verifique a conexão ou a origem das imagens.`
        );
      } else {
        setToastMessage('PDF gerado com sucesso!');
      }
      setTimeout(() => setToastMessage(''), 4500);
    } catch (err) {
      console.error('Erro ao gerar PDF:', err);
      setToastMessage('Não foi possível gerar o PDF. Tente novamente.');
      setTimeout(() => setToastMessage(''), 4500);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    try {
      setIsGeneratingDocx(true);
      const result = await generatePlanningDOCX(currentPlanning, settings || undefined);
      if (result.failedImages > 0) {
        setToastMessage(
          result.failedImages === 1
            ? 'Word gerado, mas 1 imagem não pôde ser incluída. Verifique a conexão ou a origem da imagem.'
            : `Word gerado, mas ${result.failedImages} imagens não puderam ser incluídas. Verifique a conexão ou a origem das imagens.`
        );
      } else {
        setToastMessage('Word (DOCX) gerado com sucesso!');
      }
      setTimeout(() => setToastMessage(''), 4500);
    } catch (err) {
      console.error('Erro ao gerar DOCX:', err);
      setToastMessage('Não foi possível gerar o Word. Tente novamente.');
      setTimeout(() => setToastMessage(''), 4500);
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  // Save status indicator sync
  useEffect(() => {
    if (isDirty) {
      setSaveStatus('Alterações pendentes');
    } else if (isEmptyUnsavedPlanning) {
      setSaveStatus('Ainda não salvo');
    } else {
      setSaveStatus('Salvo com sucesso');
    }
  }, [isDirty, isEmptyUnsavedPlanning]);

  // Item 4 (UX desktop, parcial): Ctrl+S / Cmd+S salva o planejamento sem
  // recarregar a página. Esc e "/" ficam para a frente global de atalhos.
  const handleSaveRef = useRef(handleSave);
  useEffect(() => { handleSaveRef.current = handleSave; });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Item 3: com um modal do editor aberto, Voltar fecha o modal em vez de
  // sair da tela. A tela de conflito de salvamento NÃO entra aqui: ela
  // exige uma decisão explícita e não pode ser descartada com Voltar.
  const closeTopEditorModalRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    closeTopEditorModalRef.current = () => {
      if (unsavedModalOpen) { setUnsavedModalOpen(false); setPendingGuardAction(null); return true; }
      if (pendingDelete) { setPendingDelete(null); return true; }
      if (saveStoryTarget) { setSaveStoryTarget(null); return true; }
      if (routinePresetTarget) { setRoutinePresetTarget(null); return true; }
      if (storySelectorTarget) { setStorySelectorTarget(null); return true; }
      if (bibleSelectorTarget) { setBibleSelectorTarget(null); return true; }
      if (blockAiModalLesson) { setBlockAiModalLesson(null); return true; }
      if (showImportLessonModal) { setShowImportLessonModal(false); return true; }
      if (previewModalOpen) { setPreviewModalOpen(false); return true; }
      if (weeklyBnccSummaryOpen) { setWeeklyBnccSummaryOpen(false); return true; }
      if (bnccModalOpen) { setBnccModalOpen(false); setBnccModalTarget(null); return true; }
      return false;
    };
  });
  const anyEditorModalOpen =
    unsavedModalOpen || !!pendingDelete || !!saveStoryTarget || !!routinePresetTarget ||
    !!storySelectorTarget || !!bibleSelectorTarget || !!blockAiModalLesson ||
    showImportLessonModal || previewModalOpen || weeklyBnccSummaryOpen || bnccModalOpen;
  const editorModalPushedRef = useRef(false);
  useEffect(() => {
    if (anyEditorModalOpen && !editorModalPushedRef.current) {
      try {
        window.history.pushState({ editorModal: true }, '', window.location.href);
      } catch {
        // Histórico indisponível — o modal continua abrindo normalmente.
      }
      editorModalPushedRef.current = true;
    } else if (!anyEditorModalOpen) {
      editorModalPushedRef.current = false;
    }
  }, [anyEditorModalOpen]);
  useEffect(() => {
    const onPopStateCloseEditorModal = () => {
      if (editorModalPushedRef.current) {
        editorModalPushedRef.current = false;
        closeTopEditorModalRef.current();
      }
    };
    window.addEventListener('popstate', onPopStateCloseEditorModal);
    return () => window.removeEventListener('popstate', onPopStateCloseEditorModal);
  }, []);

  // Fill default 13:00 - 17:15 school routine for active day
  // M8: never overwrites a filled routine — only the missing time slots are
  // added. A day that already has every default slot is left untouched.
  const handleFillDefaultRoutine = (dayKey: DayKey) => {
    const dayObj = currentPlanning.days[dayKey] || {
      dayName: DAY_LABELS[dayKey],
      dateStr: '',
      routine: [],
      lessons: []
    };
    const defaultItems = buildDefaultRoutineForDay(dayKey.substring(0, 3));
    const existingTimes = new Set((dayObj.routine || []).map(item => item.time));
    const missing = defaultItems.filter(item => !existingTimes.has(item.time));
    if (missing.length === 0) {
      setToastMessage(`A rotina de ${DAY_LABELS[dayKey]} já está completa — nada foi alterado.`);
      setTimeout(() => setToastMessage(''), 3500);
      return;
    }
    const merged = [...(dayObj.routine || []), ...missing].sort((a, b) => (a.order || 0) - (b.order || 0));
    updateDayField({
      ...dayObj,
      routine: merged
    });
    setToastMessage(`Rotina padrão preenchida para ${DAY_LABELS[dayKey]} (${missing.length} horário(s) adicionado(s), os existentes foram mantidos)!`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Update Top General Info
  const updateGeneralField = (field: keyof WeeklyPlanning, value: any) => {
    onChangePlanning({
      ...currentPlanning,
      [field]: value,
      updatedAt: new Date().toISOString()
    });
  };

  // Recalculate and auto-populate week dates for Monday-Friday
  // M5: the start date MUST be a Monday. Any other weekday is rejected with
  // a warning — the week is never silently recalculated from a Wednesday.
  // The fallback "today" uses local time, never toISOString() (UTC).
  const handleAutoRecalculateDates = (customStartDate?: string) => {
    if (customStartDate && !isMondayIsoDate(customStartDate)) {
      const parsed = new Date(`${customStartDate}T12:00:00`);
      const weekday = isNaN(parsed.getTime()) ? '' : parsed.toLocaleDateString('pt-BR', { weekday: 'long' });
      setToastMessage(`A data inicial precisa ser uma segunda-feira${weekday ? ` — ${customStartDate} é ${weekday}` : ''}. Escolha a segunda-feira da semana.`);
      setTimeout(() => setToastMessage(''), 5000);
      return;
    }
    const refDateStr = customStartDate || currentPlanning.startDate || getLocalTodayIso();
    const weekData = getWeekDatesFromStartDate(refDateStr);

    const safeDays = (currentPlanning.days || {}) as WeeklyPlanning['days'];

    const updatedDays = {
      segunda: { ...(safeDays.segunda || { dayName: 'Segunda-feira', routine: [], lessons: [] }), dateStr: weekData.daysDdMm.segunda },
      terca: { ...(safeDays.terca || { dayName: 'Terça-feira', routine: [], lessons: [] }), dateStr: weekData.daysDdMm.terca },
      quarta: { ...(safeDays.quarta || { dayName: 'Quarta-feira', routine: [], lessons: [] }), dateStr: weekData.daysDdMm.quarta },
      quinta: { ...(safeDays.quinta || { dayName: 'Quinta-feira', routine: [], lessons: [] }), dateStr: weekData.daysDdMm.quinta },
      sexta: { ...(safeDays.sexta || { dayName: 'Sexta-feira', routine: [], lessons: [] }), dateStr: weekData.daysDdMm.sexta },
    };

    const updatedPlanning: WeeklyPlanning = {
      ...currentPlanning,
      startDate: weekData.startDateIso,
      endDate: weekData.endDateIso,
      year: new Date(weekData.monday).getFullYear().toString(),
      week: weekData.weekLabel,
      days: updatedDays,
      updatedAt: new Date().toISOString()
    };

    onChangePlanning(updatedPlanning);
    setToastMessage(`Datas atualizadas (${weekData.daysDdMm.segunda} a ${weekData.daysDdMm.sexta})!`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Item 3 (UX desktop): resumo da semana para a visão Semana — contagem
  // de rotinas e aulas por dia; dia sem nenhum item é "incompleto".
  const weekDaySummaries = DAYS_KEYS.map((key) => {
    const dayObj = currentPlanning.days[key];
    const routineCount = dayObj?.routine?.length || 0;
    const lessonCount = dayObj?.lessons?.length || 0;
    return {
      key,
      routineCount,
      lessonCount,
      hasContent: routineCount + lessonCount > 0,
      dateLabel: getDayFullDateBr(currentPlanning.startDate, DAYS_KEYS.indexOf(key)) || dayObj?.dateStr || ''
    };
  });

  // Helper for current day
  const currentDay = currentPlanning.days[activeDayKey] || {
    dayName: DAY_LABELS[activeDayKey],
    dateStr: '',
    routine: [],
    lessons: []
  };

  // Item 2 (Top 5): blocos recolhíveis (estado local, não persiste). O mapa
  // guarda só as escolhas explícitas do usuário; sem escolha, o padrão é
  // recolher quando o dia tem muitos itens (> 4 entre rotina + aulas) e
  // expandir quando tem poucos — o bloco em edição sempre expande (onFocus
  // nos campos do cabeçalho e ao criar um item novo).
  const [collapsedRoutineIds, setCollapsedRoutineIds] = useState<Record<string, boolean>>({});
  const [collapsedLessonIds, setCollapsedLessonIds] = useState<Record<string, boolean>>({});
  const dayItemCount = (currentDay.routine?.length || 0) + (currentDay.lessons?.length || 0);
  const collapseByDefault = dayItemCount > 4;
  const isRoutineCollapsed = (id: string) => collapsedRoutineIds[id] ?? collapseByDefault;
  const isLessonCollapsed = (id: string) => collapsedLessonIds[id] ?? collapseByDefault;
  const expandRoutine = (id: string) => setCollapsedRoutineIds((prev) => ({ ...prev, [id]: false }));
  const expandLesson = (id: string) => setCollapsedLessonIds((prev) => ({ ...prev, [id]: false }));

  const updateDayField = (updatedDay: DayPlanning) => {
    onChangePlanning({
      ...currentPlanning,
      days: {
        ...currentPlanning.days,
        [activeDayKey]: updatedDay
      },
      updatedAt: new Date().toISOString()
    });
  };

  // Routine Handlers
  const handleAddRoutine = () => {
    const newItem: RoutineItem = {
      id: `r-${crypto.randomUUID()}`,
      time: '13:00 – 13:20',
      title: '',
      description: '',
      order: currentDay.routine.length + 1
    };
    updateDayField({
      ...currentDay,
      routine: [...currentDay.routine, newItem]
    });
    // Item 2: o bloco novo nasce expandido (é o bloco em edição).
    expandRoutine(newItem.id);
  };

  const handleUpdateRoutine = (id: string, field: keyof RoutineItem, value: any) => {
    const routineList = currentDay.routine || [];
    const updated = routineList.map(item => item.id === id ? { ...item, [field]: value } : item);
    updateDayField({ ...currentDay, routine: updated });
  };

  // Excluir rotina SEMPRE pede confirmação no ConfirmModal — até rotina
  // vazia/recém-criada. Nada é removido com um único toque na lixeira.
  // O hasContent só ajusta o texto do aviso; fotos, história e BNCC
  // vinculada também contam como conteúdo.
  const handleDeleteRoutine = (id: string) => {
    const routineList = currentDay.routine || [];
    const target = routineList.find(item => item.id === id);
    if (!target) return;
    const hasContent = [target.title, target.description].some(text => (text || '').trim() !== '')
      || (target.images || []).length > 0
      || !!target.storyId
      || (target.bnccCodes || []).length > 0;
    const title = target.title || 'Rotina sem título';
    setPendingDelete({ kind: 'routine', id, label: target.time ? `${target.time} — ${title}` : title, hasContent });
  };

  const handleDuplicateRoutine = (item: RoutineItem) => {
    const duplicated: RoutineItem = {
      ...item,
      id: `r-${crypto.randomUUID()}`,
      title: `${item.title} (Cópia)`
    };
    const routineList = currentDay.routine || [];
    updateDayField({
      ...currentDay,
      routine: [...routineList, duplicated]
    });
  };

  const handleMoveRoutine = (index: number, direction: 'up' | 'down') => {
    const newRoutine = [...(currentDay.routine || [])];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newRoutine.length) return;

    const temp = newRoutine[index];
    newRoutine[index] = newRoutine[targetIndex];
    newRoutine[targetIndex] = temp;

    updateDayField({ ...currentDay, routine: newRoutine });
  };

  // Lesson Handlers
  // A aula nasce vazia (só o horário vem da rotina de origem) e é criada
  // pelo menu "⋯" de uma rotina — "Adicionar aula neste horário".
  const handleAddLesson = (routineTime: string) => {
    const newLesson: Lesson = {
      id: `l-${crypto.randomUUID()}`,
      subject: 'LINGUAGEM',
      time: routineTime,
      theme: '',
      objectives: '',
      bnccCodes: [],
      development: '',
      materials: [],
      notes: ''
    };
    const lessonsList = currentDay.lessons || [];
    updateDayField({
      ...currentDay,
      lessons: [...lessonsList, newLesson]
    });
    // Item 2: o bloco novo nasce expandido (é o bloco em edição).
    expandLesson(newLesson.id);
    setToastMessage(`Aula criada no horário ${routineTime} — veja em "Aulas e Atividades do Dia".`);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleUpdateLesson = (id: string, field: keyof Lesson, value: any) => {
    const lessonsList = currentDay.lessons || [];
    const updated = lessonsList.map(l => l.id === id ? { ...l, [field]: value } : l);
    updateDayField({ ...currentDay, lessons: updated });
  };

  // Excluir aula SEMPRE pede confirmação no ConfirmModal — até aula
  // vazia/recém-criada. Nada é removido com um único toque na lixeira.
  // O hasContent só ajusta o texto do aviso; BNCC vinculada, observações,
  // fotos e anexos também contam como conteúdo.
  const handleDeleteLesson = (id: string) => {
    const lessonsList = currentDay.lessons || [];
    const target = lessonsList.find(l => l.id === id);
    if (!target) return;
    const hasContent = [target.theme, target.objectives, target.development, (target.materials || []).join(' '), target.notes || ''].some(text => (text || '').trim() !== '')
      || (target.bnccCodes || []).length > 0
      || (target.images || []).length > 0
      || (target.attachments || []).length > 0;
    const title = target.theme || target.subject || 'Aula';
    setPendingDelete({ kind: 'lesson', id, label: target.time ? `${target.time} — ${title}` : title, hasContent });
  };

  const confirmPendingDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'routine') {
      const routineList = currentDay.routine || [];
      updateDayField({
        ...currentDay,
        routine: routineList.filter(item => item.id !== pendingDelete.id)
      });
    } else {
      const lessonsList = currentDay.lessons || [];
      updateDayField({
        ...currentDay,
        lessons: lessonsList.filter(l => l.id !== pendingDelete.id)
      });
    }
    setToastMessage(`${pendingDelete.kind === 'routine' ? 'Rotina' : 'Aula'} "${pendingDelete.label}" excluída.`);
    setTimeout(() => setToastMessage(''), 3500);
    setPendingDelete(null);
  };

  const handleDuplicateLesson = (lesson: Lesson) => {
    const duplicated: Lesson = {
      ...lesson,
      id: `l-${crypto.randomUUID()}`,
      theme: `${lesson.theme} (Cópia)`
    };
    updateDayField({
      ...currentDay,
      lessons: [...currentDay.lessons, duplicated]
    });
  };

  // Track all BNCC codes already mobilized in current weekly planning
  const alreadyUsedCodesInWeek = React.useMemo(() => {
    const codes: string[] = [];
    const daysKeys: DayKey[] = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'];
    for (const k of daysKeys) {
      const d = currentPlanning.days[k];
      if (d) {
        if (Array.isArray(d.routine)) {
          for (const r of d.routine) {
            if (Array.isArray(r.bnccCodes)) {
              codes.push(...r.bnccCodes);
            }
          }
        }
        if (Array.isArray(d.lessons)) {
          for (const l of d.lessons) {
            if (Array.isArray(l.bnccCodes)) {
              codes.push(...l.bnccCodes);
            }
          }
        }
      }
    }
    return codes;
  }, [currentPlanning]);

  // BNCC Selection Modal triggers
  const openBnccForLesson = (lessonId: string) => {
    setBnccModalTarget({ type: 'lesson', id: lessonId });
    setBnccModalOpen(true);
  };

  const openBnccForRoutine = (routineId: string) => {
    setBnccModalTarget({ type: 'routine', id: routineId });
    setBnccModalOpen(true);
  };

  const handleUpdateRoutineBncc = (routineId: string, codes: string[]) => {
    const routineList = currentDay.routine || [];
    const updated = routineList.map(item => item.id === routineId ? { ...item, bnccCodes: codes } : item);
    updateDayField({ ...currentDay, routine: updated });
  };

  const handleApplyBnccCodes = (codes: string[]) => {
    if (bnccModalTarget) {
      if (bnccModalTarget.type === 'lesson') {
        handleUpdateLesson(bnccModalTarget.id, 'bnccCodes', codes);
      } else if (bnccModalTarget.type === 'routine') {
        handleUpdateRoutineBncc(bnccModalTarget.id, codes);
      }
    }
    setBnccModalOpen(false);
    setBnccModalTarget(null);
  };

  // Import lesson from Bank
  const handleImportSavedLesson = (saved: SavedLesson) => {
    const importedLesson: Lesson = {
      id: `l-${crypto.randomUUID()}`,
      subject: saved.subject || 'LINGUAGEM',
      time: '14:00 – 15:00',
      theme: saved.theme || saved.name,
      objectives: saved.objectives || '',
      bnccCodes: saved.bnccCodes || [],
      development: saved.development || '',
      materials: saved.materials || [],
      notes: saved.notes || ''
    };
    updateDayField({
      ...currentDay,
      lessons: [...currentDay.lessons, importedLesson]
    });
    setToastMessage(`Aula "${saved.name}" inserida com sucesso em ${DAY_LABELS[activeDayKey]}!`);
    setTimeout(() => setToastMessage(''), 3500);
    setShowImportLessonModal(false);
    setImportPreviewLesson(null);
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      
      {/* Top Action Bar - Item 2 (Top 5): fixa no topo ao rolar (sticky), com
          fundo opaco e sombra; botões compactos com rótulos curtos no celular. */}
      <div
        ref={actionBarRef}
        className="sticky top-0 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-md mb-6 transition-all flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          {onClose && (
            <button
              id="planning-close-btn"
              onClick={handleCloseEditor}
              className="min-h-11 min-w-11 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center shrink-0"
              title="Fechar / Voltar aos Planejamentos"
              aria-label="Fechar / Voltar aos Planejamentos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300 flex items-center justify-center font-bold shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight truncate">
              {currentPlanning.schoolName || settings?.schoolName ? `${currentPlanning.schoolName || settings?.schoolName} • ` : ''}
              {currentPlanning.className || 'Nova Turma'} – {currentPlanning.week || 'Semana'}
            </h1>
            <div className="text-xs flex flex-wrap items-center gap-2 mt-0.5">
              <span className="text-slate-500 dark:text-slate-400">
                Profe: <strong className="text-slate-700 dark:text-slate-200">{currentPlanning.teacher || settings?.teacherName || 'Professor(a)'}</strong>
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                • Turno: <strong className="text-slate-700 dark:text-slate-200">{currentPlanning.period || settings?.defaultPeriod || 'Vespertino'}</strong>
              </span>
              {currentPlanning.startDate && (
                <span className="text-slate-500 dark:text-slate-500">
                  ({formatIsoToBrDate(currentPlanning.startDate)} a {formatIsoToBrDate(currentPlanning.endDate)})
                </span>
              )}
              {isDirty ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  Alterações não salvas
                </span>
              ) : isEmptyUnsavedPlanning ? (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
                  <span className="inline-block w-2 h-2 rounded-full bg-slate-400" />
                  Novo planejamento — ainda não salvo
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Todas as alterações salvas
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Relatório / Cobertura BNCC da Semana */}
          <button
            id="planning-bncc-summary-btn"
            onClick={() => setWeeklyBnccSummaryOpen(true)}
            className="min-h-11 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            title="Ver cobertura e distribuição dos campos de experiências e direitos da BNCC na semana"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Cobertura BNCC</span>
            <span className="sm:hidden">BNCC</span>
          </button>

          {/* Visualizar Impressão */}
          <button
            id="planning-preview-btn"
            onClick={() => setPreviewModalOpen(true)}
            className="min-h-11 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Visualizar Impressão</span>
            <span className="sm:hidden">Visualizar</span>
          </button>

          {/* Exportar (PDF / Word) + Imprimir — componente único do app */}
          <ExportButtons
            onExportPdf={handleExportPdf}
            onExportDocx={handleExportDocx}
            onPrint={() => setPreviewModalOpen(true)}
            isGeneratingPdf={isGeneratingPdf}
            isGeneratingDocx={isGeneratingDocx}
            idPrefix="planning-export"
          />

          {/* Save Button — um só "Salvar" no app (estilo primário) */}
          <PrimaryButton
            id="planning-save-firebase-btn"
            onClick={handleSave}
          >
            <Save className="w-4 h-4" />
            <span>{persistenceState === 'saving' ? 'Salvando...' : 'Salvar'}</span>
          </PrimaryButton>
          {(persistenceState === 'error' || persistenceState === 'offline/pending') && (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 max-w-56">{persistenceMessage || 'Rascunho local preservado'}</span>
          )}
        </div>
      </div>

      {/* Aviso do rascunho gerado pela IA: conferir as datas antes de salvar */}
      {currentPlanning.aiDraft && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 shadow-sm mb-6 flex flex-wrap items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-52">
            <p className="text-sm font-bold text-amber-800 dark:text-amber-200">
              Rascunho gerado pela IA — confira as datas antes de salvar
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
              Este planejamento ainda <strong>não foi salvo na nuvem</strong>. As datas de segunda a sexta foram calculadas a partir da data inicial informada na IA — confira cada dia no campo de data abaixo e atualize se necessário. Só toque em <strong>Salvar</strong> depois de conferir.
            </p>
          </div>
          <button
            id="ai-draft-dates-checked-btn"
            onClick={dismissAiDraftNotice}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-sm transition-colors shrink-0"
          >
            Já conferi as datas
          </button>
        </div>
      )}

      {/* General Information Header Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Informações Gerais do Planejamento</span>
          </h2>

          <button
            id="planning-auto-recalculate-dates-btn"
            type="button"
            onClick={() => handleAutoRecalculateDates()}
            className="min-h-11 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs"
            title="Calcular e preencher automaticamente as datas de Segunda a Sexta no cabeçalho e nos dias da semana"
          >
            <RefreshCw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Corrigir / Atualizar Datas da Semana</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Escola / Instituição</label>
            <input 
              id="planning-school-input"
              type="text"
              value={currentPlanning.schoolName || ''}
              onChange={(e) => updateGeneralField('schoolName', e.target.value)}
              placeholder={settings?.schoolName || "Ex: Escola de Educação Infantil"}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Professor(a)</label>
            <input 
              id="planning-teacher-input"
              type="text"
              value={currentPlanning.teacher || ''}
              onChange={(e) => updateGeneralField('teacher', e.target.value)}
              placeholder={settings?.teacherName || "Profe Camila"}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Turma</label>
            <input 
              id="planning-class-input"
              type="text"
              value={currentPlanning.className}
              onChange={(e) => updateGeneralField('className', e.target.value)}
              placeholder="Ex: KINDER 3"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Turno / Período</label>
            <input 
              id="planning-period-input"
              type="text"
              value={currentPlanning.period || ''}
              onChange={(e) => updateGeneralField('period', e.target.value)}
              placeholder={settings?.defaultPeriod || "Vespertino"}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ano Letivo</label>
            <input 
              id="planning-year-input"
              type="text"
              value={currentPlanning.year}
              onChange={(e) => updateGeneralField('year', e.target.value)}
              placeholder="2026"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Semana (Título/Identificação)</label>
            <input 
              id="planning-week-input"
              type="text"
              value={currentPlanning.week}
              onChange={(e) => updateGeneralField('week', e.target.value)}
              placeholder="Ex: Semana 33 (10/08 à 14/08)"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Data Inicial (Segunda-feira)</label>
            <input 
              id="planning-start-date-input"
              type="date"
              value={currentPlanning.startDate || ''}
              onChange={(e) => {
                const newStart = e.target.value;
                if (newStart) {
                  handleAutoRecalculateDates(newStart);
                } else {
                  updateGeneralField('startDate', '');
                }
              }}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Data Final (Sexta-feira)</label>
            <input 
              id="planning-end-date-input"
              type="date"
              value={currentPlanning.endDate || ''}
              onChange={(e) => updateGeneralField('endDate', e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tema Geral da Semana</label>
            <input 
              id="planning-general-theme-input"
              type="text"
              value={currentPlanning.generalTheme}
              onChange={(e) => updateGeneralField('generalTheme', e.target.value)}
              placeholder="Ex: Meios de Transporte e Numeral 6"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Projeto Escolar (opcional)</label>
            <input 
              id="planning-project-input"
              type="text"
              value={currentPlanning.project || ''}
              onChange={(e) => updateGeneralField('project', e.target.value)}
              placeholder="Ex: Projeto Identidade"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Livro Trabalhado (opcional)</label>
            <input 
              id="planning-book-input"
              type="text"
              value={currentPlanning.bookWorked || ''}
              onChange={(e) => updateGeneralField('bookWorked', e.target.value)}
              placeholder="Ex: A menina e o Barquinho"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Banco de Apostilas: apostila do método vinculada a este planejamento.
          O link abre o PDF em nova aba; desvincular só limpa os campos. */}
      {currentPlanning.apostilaId && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/40 px-4 py-3 text-xs">
          <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-300 shrink-0" />
          <span className="font-bold text-teal-900 dark:text-teal-100">
            Apostila: {currentPlanning.apostilaName || 'Apostila do método'}
          </span>
          {(() => {
            const linked = (apostilas || []).find((a) => a.id === currentPlanning.apostilaId);
            return linked ? (
              <a
                href={linked.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-11 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver PDF</span>
              </a>
            ) : (
              <span className="text-teal-700 dark:text-teal-300 font-semibold">(apostila removida do banco)</span>
            );
          })()}
          <button
            type="button"
            onClick={() => onUnlinkApostila?.()}
            className="min-h-11 px-3 py-1.5 rounded-lg text-teal-800 dark:text-teal-200 font-bold text-xs hover:bg-teal-100 dark:hover:bg-teal-900/60"
          >
            Desvincular
          </button>
        </div>
      )}

      {/* Days Tabs (Segunda a Sexta) */}
      <div className="space-y-4">
        {/* Item 3 (UX desktop): seletor Dia | Semana junto às abas. A visão
            da semana é só resumo/leitura — a edição continua na visão de dia. */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-2xl bg-slate-200 dark:bg-slate-800 p-1" role="group" aria-label="Visão do editor">
            <button
              type="button"
              onClick={() => setEditorView('dia')}
              aria-pressed={editorView === 'dia'}
              className={`min-h-9 px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${editorView === 'dia' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Dia
            </button>
            <button
              type="button"
              onClick={() => setEditorView('semana')}
              aria-pressed={editorView === 'semana'}
              className={`min-h-9 px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${editorView === 'semana' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Semana
            </button>
          </div>
          {editorView === 'semana' && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Resumo da semana — toque num dia para abrir e editar.
            </p>
          )}
        </div>

        {/* Item 3 (UX desktop): visão da semana — os 5 dias em linhas, só
            leitura/resumo. Clicar num dia volta para a visão daquele dia. */}
        {editorView === 'semana' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Visão da semana</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {currentPlanning.week || 'Semana'}
                {currentPlanning.startDate ? ` (${formatIsoToBrDate(currentPlanning.startDate)} a ${formatIsoToBrDate(currentPlanning.endDate)})` : ''}
              </span>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {weekDaySummaries.map((day) => (
                <li key={day.key}>
                  <button
                    type="button"
                    onClick={() => { onActiveDayChange(day.key); setEditorView('dia'); }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    title={`Abrir ${DAY_LABELS[day.key]} para editar`}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900 dark:text-white">{DAY_LABELS[day.key]}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{day.dateLabel || 'Sem data definida'}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      {day.hasContent ? (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {day.routineCount} {day.routineCount === 1 ? 'rotina' : 'rotinas'} • {day.lessonCount} {day.lessonCount === 1 ? 'aula' : 'aulas'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-xs font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          Incompleto — sem conteúdo
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
              A visão da semana é só um resumo — a edição continua na visão de um dia.
            </p>
          </div>
        )}

        {/* Item 2 (Top 5): abas fixas logo abaixo da barra de ações ao rolar.
            O `top` usa a altura medida da barra, que varia no celular. */}
        {editorView === 'dia' && (
        <div
          className="sticky z-30 flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 bg-slate-200 dark:bg-slate-800 rounded-2xl shadow-sm"
          style={actionBarHeight ? { top: actionBarHeight } : undefined}
        >
          {DAYS_KEYS.map((key) => {
            const dayObj = currentPlanning.days[key];
            const isActive = activeDayKey === key;
            const routineCount = dayObj?.routine?.length || 0;
            const lessonCount = dayObj?.lessons?.length || 0;

            return (
              <button
                key={key}
                id={`day-tab-${key}`}
                onClick={() => onActiveDayChange(key)}
                className={`flex-1 min-w-[130px] min-h-11 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all text-center flex flex-col items-center justify-center gap-0.5 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-md'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{DAY_LABELS[key]}</span>
                <span className="text-xs font-medium opacity-75">
                  {getDayFullDateBr(currentPlanning.startDate, DAYS_KEYS.indexOf(key)) || dayObj?.dateStr || ''} • {lessonCount} aula(s)
                </span>
              </button>
            );
          })}
        </div>
        )}

        {/* Current Day Active Workspace */}
        {editorView === 'dia' && (
        <div className="space-y-6">
          
          {/* Day SubHeader & Date Config */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5 max-w-full">
              <span className="font-extrabold text-sm text-slate-900 dark:text-white shrink-0">
                {DAY_LABELS[activeDayKey]}
              </span>
              <input 
                id={`day-date-input-${activeDayKey}`}
                type="text"
                value={currentDay.dateStr || ''}
                onChange={(e) => updateDayField({ ...currentDay, dateStr: e.target.value })}
                placeholder="Data ex: 27/07"
                className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input 
                id={`day-subheader-input-${activeDayKey}`}
                type="text"
                value={currentDay.subHeader || ''}
                onChange={(e) => updateDayField({ ...currentDay, subHeader: e.target.value })}
                placeholder="Obs ex: PEDAGÓGICA"
                className="w-36 sm:w-48 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="import-from-bank-btn"
                onClick={() => setShowImportLessonModal(true)}
                className="min-h-11 px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-semibold hover:bg-purple-200 transition-colors flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Usar Aula do Banco</span>
              </button>
            </div>
          </div>

          {/* SECTION 1: ROTINA DA ACOLHIDA */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>Rotina & Acolhida Diária</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Higienização, chamada, calendário, lanche, parque, devocional.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="fill-default-routine-btn"
                  onClick={() => handleFillDefaultRoutine(activeDayKey)}
                  className="min-h-11 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 font-semibold text-xs flex items-center gap-1.5 transition-colors border border-blue-200 dark:border-blue-800"
                  title="Preencher com os horários e rotinas padrão da escola"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Carregar Rotina Padrão</span>
                </button>

                <button
                  id="add-routine-item-btn"
                  onClick={handleAddRoutine}
                  className="min-h-11 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-semibold text-xs flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Rotina</span>
                </button>

                {/* Item 2 (Top 5): recolher/expandir todos os blocos de rotina */}
                {currentDay.routine.length > 1 && (
                  currentDay.routine.some((r) => !isRoutineCollapsed(r.id)) ? (
                    <button
                      type="button"
                      onClick={() => setCollapsedRoutineIds((prev) => { const next = { ...prev }; currentDay.routine.forEach((r) => { next[r.id] = true; }); return next; })}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Recolher todos os blocos de rotina"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Recolher tudo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCollapsedRoutineIds((prev) => { const next = { ...prev }; currentDay.routine.forEach((r) => { next[r.id] = false; }); return next; })}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Expandir todos os blocos de rotina"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Expandir tudo</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {currentDay.routine.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-3 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <p>Nenhum item de rotina cadastrado para este dia.</p>
                <button
                  onClick={() => handleFillDefaultRoutine(activeDayKey)}
                  className="min-h-11 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Carregar Rotina e Horários Padrão (13:00 às 17:15)</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {currentDay.routine.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 relative group"
                  >
                    {/* Top Row: Time, Title Input + Retractable "Modelos de Título" Button and Item Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                        <input
                          id={`routine-time-${item.id}`}
                          type="text"
                          value={item.time}
                          onChange={(e) => handleUpdateRoutine(item.id, 'time', e.target.value)}
                          onFocus={() => expandRoutine(item.id)}
                          placeholder="13:00 – 13:20"
                          className="w-28 sm:w-32 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 focus:ring-2 focus:ring-blue-500 outline-none shrink-0"
                        />

                        <div className="relative flex-1 min-w-[200px] flex items-center gap-1.5">
                          <input
                            id={`routine-title-${item.id}`}
                            type="text"
                            value={item.title}
                            onChange={(e) => handleUpdateRoutine(item.id, 'title', e.target.value)}
                            onFocus={() => expandRoutine(item.id)}
                            placeholder="Título ex: ROTINA / CONTAÇÃO DE HISTÓRIA"
                            className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>

                      {/* Ações do item: só menu "⋯" + excluir (o resto vai para o menu).
                          A ação de expandir/editar do card é o recolher/expandir da frente do item 2. */}
                      <div className="flex items-center gap-1 text-slate-500 shrink-0">
                        {/* Item 2 (Top 5): recolher/expandir este bloco */}
                        <button
                          type="button"
                          onClick={() => setCollapsedRoutineIds((prev) => ({ ...prev, [item.id]: !isRoutineCollapsed(item.id) }))}
                          className="min-h-11 min-w-11 flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
                          title={isRoutineCollapsed(item.id) ? 'Expandir bloco' : 'Recolher bloco'}
                          aria-label={isRoutineCollapsed(item.id) ? 'Expandir bloco' : 'Recolher bloco'}
                          aria-expanded={!isRoutineCollapsed(item.id)}
                        >
                          {isRoutineCollapsed(item.id) ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronUp className="w-4 h-4" />
                          )}
                        </button>
                        <ItemMenu
                          id={`routine-menu-${item.id}`}
                          label={`Mais ações do item ${item.title || 'de rotina'}`}
                          items={[
                            {
                              label: 'Adicionar aula neste horário',
                              icon: <Plus className="w-4 h-4" />,
                              onClick: () => handleAddLesson(item.time),
                            },
                            {
                              label: 'Mover para cima',
                              icon: <ArrowUp className="w-4 h-4" />,
                              onClick: () => handleMoveRoutine(idx, 'up'),
                              disabled: idx === 0,
                            },
                            {
                              label: 'Mover para baixo',
                              icon: <ArrowDown className="w-4 h-4" />,
                              onClick: () => handleMoveRoutine(idx, 'down'),
                              disabled: idx === currentDay.routine.length - 1,
                            },
                            {
                              label: 'Duplicar item',
                              icon: <Copy className="w-4 h-4" />,
                              onClick: () => handleDuplicateRoutine(item),
                            },
                            {
                              label: 'Modelos de Título',
                              icon: <ListChecks className="w-4 h-4" />,
                              onClick: () => setExpandedTitleItemId(expandedTitleItemId === item.id ? null : item.id),
                            },
                            {
                              label: 'Modelos de Descrição',
                              icon: <Sparkles className="w-4 h-4" />,
                              onClick: () => setRoutinePresetTarget({ routineId: item.id, mode: 'description', currentValue: item.description }),
                            },
                            {
                              label: 'Escolher do Banco',
                              icon: <BookMarked className="w-4 h-4" />,
                              onClick: () => setStorySelectorTarget({ type: 'routine', id: item.id, targetTitle: `Rotina (${item.title || 'Contação de História'})` }),
                              hidden: !isStoryRoutine(item.title),
                            },
                            {
                              label: 'Adicionar ao Banco',
                              icon: <FolderPlus className="w-4 h-4" />,
                              onClick: () => handleOpenSaveStoryModal(item, false),
                              hidden: !isStoryRoutine(item.title),
                            },
                            {
                              label: 'Atualizar no Banco',
                              icon: <RefreshCw className="w-4 h-4" />,
                              onClick: () => handleOpenSaveStoryModal(item, true),
                              hidden: !isStoryRoutine(item.title) || !(item.storyId || findDuplicateStory(stories, extractStoryTitleFromRoutine(item.title) || item.title)),
                            },
                            {
                              label: 'Escolher Aula Bíblica',
                              icon: <BookOpenCheck className="w-4 h-4" />,
                              onClick: () => setBibleSelectorTarget({ type: 'routine', id: item.id, targetTitle: `Rotina (${item.title || 'Aula Bíblica'})` }),
                              hidden: !/b(í|i)bli|devocional|religi/i.test(item.title),
                            },
                            {
                              label: generatingRoutineId === item.id ? 'Gerando...' : 'Preencher com IA',
                              icon: <Sparkles className="w-4 h-4" />,
                              onClick: () => handleGenerateRoutineWithAi(item),
                              disabled: generatingRoutineId === item.id,
                            },
                          ]}
                        />

                        <button
                          type="button"
                          onClick={() => handleDeleteRoutine(item.id)}
                          className="min-h-11 min-w-11 flex items-center justify-center rounded hover:bg-red-100 dark:hover:bg-red-950/40 text-slate-500 hover:text-red-600"
                          title="Excluir item"
                          aria-label="Excluir item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Item 2 (Top 5): resumo do bloco recolhido — horário e título
                        já estão na linha acima; aqui vão a descrição e os
                        indicadores de conteúdo, para nada ficar escondido. */}
                    {isRoutineCollapsed(item.id) && (
                      <button
                        type="button"
                        onClick={() => expandRoutine(item.id)}
                        className="w-full text-left text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        title="Toque para expandir e ver o conteúdo completo"
                      >
                        <span className="line-clamp-2">
                          {stripHtmlToText(item.description || '')
                            ? truncateText(stripHtmlToText(item.description || ''), 140)
                            : 'Sem descrição — toque para expandir e preencher.'}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          {(item.bnccCodes?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200">
                              {item.bnccCodes!.length} código(s) BNCC
                            </span>
                          )}
                          {(item.images?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                              {item.images!.length} foto(s)
                            </span>
                          )}
                          {item.storyId && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                              História vinculada
                            </span>
                          )}
                          <span className="text-blue-600 dark:text-blue-400">Expandir ↓</span>
                        </span>
                      </button>
                    )}

                    {/* Item 2 (Top 5): corpo do bloco só aparece expandido */}
                    {!isRoutineCollapsed(item.id) && (
                      <>
                    {/* Collapsible Panel for Title Models */}
                    {expandedTitleItemId === item.id && (
                      <div className="p-3 bg-blue-50/90 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-xl space-y-2 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1">
                            <ListChecks className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span>Selecione um Modelo de Título:</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedTitleItemId(null)}
                            className="min-h-11 px-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Recolher ▲
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 max-h-48 overflow-y-auto pr-1">
                          {[
                            "ROTINA / ACOLHIDA",
                            "RODA DE CONVERSA / CHAMADINHA",
                            "ALMOÇO / HIGIENE / BANHEIRO",
                            "LANCHINHO / HIGIENIZAÇÃO",
                            "PARQUE / RECREAÇÃO / PARQUINHO",
                            "CONTAÇÃO DE HISTÓRIAS / RODA DE LEITURA",
                            "MOMENTO BÍBLICO / DEVOCIONAL",
                            "ATIVIDADE DIRIGIDA / PEDAGÓGICA",
                            "MÚSICA E MOVIMENTO / EXPRESSÃO CORPORAL",
                            "SONO / DESCANSO / CALMARIA",
                            "DESPEDIDA / ORGANIZAÇÃO DA SALA"
                          ].map((titleOpt) => (
                            <button
                              key={titleOpt}
                              type="button"
                              onClick={() => {
                                handleUpdateRoutine(item.id, 'title', titleOpt);
                                setExpandedTitleItemId(null);
                              }}
                              className={`min-h-11 px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold border transition-all ${
                                item.title === titleOpt
                                  ? 'bg-blue-600 text-white border-blue-600 font-bold'
                                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-blue-200 dark:border-blue-800/60 hover:bg-blue-100 dark:hover:bg-blue-900/60'
                              }`}
                            >
                              {titleOpt}
                            </button>
                          ))}
                        </div>
                        <div className="pt-1 border-t border-blue-200/60 dark:border-blue-800/60 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setRoutinePresetTarget({ routineId: item.id, mode: 'title', currentValue: item.title });
                              setExpandedTitleItemId(null);
                            }}
                            className="min-h-11 px-2 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline flex items-center gap-1"
                          >
                            <span>Ver todos / Gerenciar títulos...</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Description Section with RichTextEditor */}
                    <div className="space-y-1.5">
                      <RichTextEditor
                        label="Descrição / Atividades da Rotina"
                        value={item.description || ''}
                        onChange={(val) => handleUpdateRoutine(item.id, 'description', val)}
                        placeholder="- Higienização: Banheiro e água&#10;- Chamada e calendário&#10;- Devocional"
                        rows={2}
                      />
                    </div>

                    {/* Assistente Pedagógico BNCC para Rotina */}
                    <RoutineBnccAssistant
                      routineItem={item}
                      classNameStr={currentPlanning.className || settings?.defaultClass || ''}
                      generalTheme={currentPlanning.generalTheme || ''}
                      project={currentPlanning.project || ''}
                      alreadyUsedCodesInWeek={alreadyUsedCodesInWeek}
                      onUpdateBnccCodes={(newCodes) => handleUpdateRoutineBncc(item.id, newCodes)}
                      onOpenManualSearch={() => openBnccForRoutine(item.id)}
                    />

                    {/* Image Upload for Routine */}
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                      <ImageUploader
                        images={item.images || []}
                        onImagesChange={(imgs) => handleUpdateRoutine(item.id, 'images', imgs)}
                        multiple={true}
                        label="Fotos / Imagens da Rotina"
                        hint="Anexe fotos de murais, fichas ou ilustrações da acolhida"
                        maxFiles={4}
                      />
                    </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 2: AULAS E ATIVIDADES PEDAGÓGICAS */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <span>Aulas e Atividades do Dia</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Disciplinas, objetivos BNCC, desenvolvimento detalhado e materiais.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="import-lesson-bank-btn"
                  onClick={() => setShowImportLessonModal(true)}
                  className="min-h-11 px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-semibold text-xs flex items-center gap-1.5 transition-colors border border-purple-200 dark:border-purple-800/80"
                  title="Selecionar planos de aula da IA e do Banco de Aulas"
                >
                  <FolderDown className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Selecionar do Banco (IA)</span>
                </button>

                {/* Item 2 (Top 5): recolher/expandir todos os blocos de aula */}
                {currentDay.lessons.length > 1 && (
                  currentDay.lessons.some((l) => !isLessonCollapsed(l.id)) ? (
                    <button
                      type="button"
                      onClick={() => setCollapsedLessonIds((prev) => { const next = { ...prev }; currentDay.lessons.forEach((l) => { next[l.id] = true; }); return next; })}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Recolher todos os blocos de aula"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Recolher tudo</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCollapsedLessonIds((prev) => { const next = { ...prev }; currentDay.lessons.forEach((l) => { next[l.id] = false; }); return next; })}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Expandir todos os blocos de aula"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Expandir tudo</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {currentDay.lessons.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Nenhuma aula cadastrada para {DAY_LABELS[activeDayKey]}. Para criar uma aula, use o menu ⋯ de uma rotina ("Adicionar aula neste horário"), selecione do Banco de IA ou use a IA.
              </div>
            ) : (
              <div className="space-y-3">
                {currentDay.lessons.map((lesson, index) => (
                  <div
                    key={lesson.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 relative group"
                  >
                    {/* Lesson Top Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center">
                          {index + 1}
                        </span>

                        <select
                          id={`lesson-subject-${lesson.id}`}
                          value={lesson.subject}
                          onChange={(e) => handleUpdateLesson(lesson.id, 'subject', e.target.value)}
                          onFocus={() => expandLesson(lesson.id)}
                          className="px-3 py-1 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 outline-none"
                        >
                          {SUBJECT_OPTIONS.map((sub) => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>

                        <input
                          id={`lesson-time-${lesson.id}`}
                          type="text"
                          value={lesson.time}
                          onChange={(e) => handleUpdateLesson(lesson.id, 'time', e.target.value)}
                          onFocus={() => expandLesson(lesson.id)}
                          placeholder="15:30 – 16:20"
                          className="w-28 sm:w-32 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 focus:ring-2 focus:ring-blue-500 outline-none shrink-0"
                        />
                      </div>

                      {/* Ações da aula: só menu "⋯" + excluir (o resto vai para o menu).
                          A ação de expandir/editar do card é o recolher/expandir da frente do item 2. */}
                      <div className="flex items-center gap-1 text-slate-500 shrink-0">
                        {/* Item 2 (Top 5): recolher/expandir este bloco */}
                        <button
                          type="button"
                          onClick={() => setCollapsedLessonIds((prev) => ({ ...prev, [lesson.id]: !isLessonCollapsed(lesson.id) }))}
                          className="min-h-11 min-w-11 flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
                          title={isLessonCollapsed(lesson.id) ? 'Expandir aula' : 'Recolher aula'}
                          aria-label={isLessonCollapsed(lesson.id) ? 'Expandir aula' : 'Recolher aula'}
                          aria-expanded={!isLessonCollapsed(lesson.id)}
                        >
                          {isLessonCollapsed(lesson.id) ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronUp className="w-4 h-4" />
                          )}
                        </button>
                        <ItemMenu
                          id={`lesson-menu-${lesson.id}`}
                          label={`Mais ações da aula ${lesson.theme || lesson.subject || ''}`}
                          items={[
                            {
                              label: 'Escolher Aula Bíblica',
                              icon: <BookOpenCheck className="w-4 h-4" />,
                              onClick: () => setBibleSelectorTarget({ type: 'lesson', id: lesson.id, targetTitle: `Aula (${lesson.theme || lesson.subject || 'Aula Bíblica'})` }),
                              hidden: !/b(í|i)bli|devocional|religi/i.test(lesson.subject + ' ' + (lesson.theme || '')),
                            },
                            {
                              label: 'Preencher com IA',
                              icon: <Sparkles className="w-4 h-4" />,
                              onClick: () => {
                                setBlockAiModalLesson(lesson);
                                setBlockAiPrompt(lesson.theme || lesson.subject || '');
                                setBlockAiPreview(null);
                                setBlockAiConfirmOverwrite(false);
                              },
                            },
                            {
                              label: 'Exportar p/ Banco (IA)',
                              icon: <FolderPlus className="w-4 h-4" />,
                              onClick: () => handleExportLessonToBank(lesson),
                            },
                            {
                              label: 'Duplicar aula',
                              icon: <Copy className="w-4 h-4" />,
                              onClick: () => handleDuplicateLesson(lesson),
                            },
                            {
                              label: 'Selecionar História do Banco',
                              icon: <BookMarked className="w-4 h-4" />,
                              onClick: () => setStorySelectorTarget({ type: 'lesson', id: lesson.id, targetTitle: 'Aula de Contação de História' }),
                              hidden: !(lesson.subject === 'CONTAÇÃO DE HISTÓRIA' || /conta(ç|c)(ã|a)o|hist(ó|o)ria/i.test(lesson.subject + ' ' + lesson.theme)),
                            },
                            {
                              label: 'Selecionar BNCC',
                              icon: <Plus className="w-4 h-4" />,
                              onClick: () => openBnccForLesson(lesson.id),
                            },
                          ]}
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteLesson(lesson.id)}
                          className="min-h-11 min-w-11 flex items-center justify-center rounded hover:bg-red-100 dark:hover:bg-red-950/40 text-slate-500 hover:text-red-600"
                          title="Excluir aula"
                          aria-label="Excluir aula"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Item 2 (Top 5): resumo da aula recolhida — disciplina e horário
                        já estão na barra acima; aqui vão tema e indicadores de
                        conteúdo, para nada ficar escondido. */}
                    {isLessonCollapsed(lesson.id) && (
                      <button
                        type="button"
                        onClick={() => expandLesson(lesson.id)}
                        className="w-full text-left text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        title="Toque para expandir e ver o conteúdo completo"
                      >
                        <span className="block font-bold text-slate-700 dark:text-slate-200 line-clamp-1">
                          {lesson.theme?.trim() ? lesson.theme : 'Sem tema — toque para expandir e preencher.'}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          {stripHtmlToText(lesson.objectives || '') && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">Objetivos ✓</span>
                          )}
                          {stripHtmlToText(lesson.development || '') && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">Desenvolvimento ✓</span>
                          )}
                          {(lesson.bnccCodes?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200">
                              {lesson.bnccCodes.length} código(s) BNCC
                            </span>
                          )}
                          {(lesson.materials?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                              {lesson.materials.length} material(is)
                            </span>
                          )}
                          {(lesson.images?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                              {lesson.images!.length} foto(s)
                            </span>
                          )}
                          {!stripHtmlToText(lesson.objectives || '') && !stripHtmlToText(lesson.development || '') && !(lesson.bnccCodes?.length || 0) && (
                            <span>Sem conteúdo preenchido ainda</span>
                          )}
                          <span className="text-blue-600 dark:text-blue-400">Expandir ↓</span>
                        </span>
                      </button>
                    )}

                    {/* Item 2 (Top 5): corpo da aula só aparece expandido */}
                    {!isLessonCollapsed(lesson.id) && (
                      <>
                    {/* Tema da Aula */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                          Tema da Aula
                        </label>
                      </div>
                      <input
                        id={`lesson-theme-${lesson.id}`}
                        type="text"
                        value={lesson.theme}
                        onChange={(e) => handleUpdateLesson(lesson.id, 'theme', e.target.value)}
                        placeholder="Ex: Minhas lembranças das férias / Numeral 6"
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                      />
                    </div>

                    {/* Objectives Text */}
                    <RichTextEditor
                      label="Objetivos Específicos da Aula"
                      value={lesson.objectives}
                      onChange={(val) => handleUpdateLesson(lesson.id, 'objectives', val)}
                      placeholder="Ex: - Desenvolver oralidade ao compartilhar vivências..."
                      rows={3}
                    />

                    {/* Development Rich Editor */}
                    <RichTextEditor
                      label="Desenvolvimento da Aula (Passo a Passo)"
                      value={lesson.development}
                      onChange={(val) => handleUpdateLesson(lesson.id, 'development', val)}
                      placeholder="Para começar irei perguntar aos alunos... Em seguida faremos uma roda..."
                      rows={5}
                    />

                    {/* Assistente Pedagógico BNCC para Aula — o mesmo da rotina:
                        sugere objetivos a partir do tema e do desenvolvimento. */}
                    <RoutineBnccAssistant
                      routineItem={{
                        id: lesson.id,
                        time: lesson.time,
                        title: lesson.theme || lesson.subject,
                        description: [stripHtmlToText(lesson.objectives || ''), stripHtmlToText(lesson.development || '')].filter((t) => t !== '').join('\n'),
                        order: index + 1,
                        bnccCodes: lesson.bnccCodes || [],
                      }}
                      contextLabel="aula"
                      classNameStr={currentPlanning.className || settings?.defaultClass || ''}
                      generalTheme={currentPlanning.generalTheme || ''}
                      project={currentPlanning.project || ''}
                      alreadyUsedCodesInWeek={alreadyUsedCodesInWeek}
                      onUpdateBnccCodes={(newCodes) => handleUpdateLesson(lesson.id, 'bnccCodes', newCodes)}
                      onOpenManualSearch={() => openBnccForLesson(lesson.id)}
                    />

                    {/* Materials & Notes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Materiais Utilizados
                        </label>
                        <input
                          id={`lesson-materials-${lesson.id}`}
                          type="text"
                          value={Array.isArray(lesson.materials) ? lesson.materials.join(', ') : lesson.materials}
                          onChange={(e) => handleUpdateLesson(lesson.id, 'materials', e.target.value.split(',').map(s => s.trim()))}
                          placeholder="Massinha, Cartolina, EVA, Bolinhas"
                          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Observações / Dicas
                        </label>
                        <input
                          id={`lesson-notes-${lesson.id}`}
                          type="text"
                          value={lesson.notes || ''}
                          onChange={(e) => handleUpdateLesson(lesson.id, 'notes', e.target.value)}
                          placeholder="Observar engajamento dos alunos..."
                          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Image Upload for Lesson */}
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                      <ImageUploader
                        images={lesson.images || []}
                        onImagesChange={(imgs) => handleUpdateLesson(lesson.id, 'images', imgs)}
                        multiple={true}
                        label="Fotos / Imagens da Aula"
                        hint="Anexe fotos de modelos de atividades, moldes ou esquemas pedagógicos"
                        maxFiles={6}
                      />
                    </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* BNCC Multi Selector Modal */}
      <BnccSelectorModal
        isOpen={bnccModalOpen}
        onClose={() => {
          setBnccModalOpen(false);
          setBnccModalTarget(null);
        }}
        defaultAgeFilter={getAgeGroupFromClassName(currentPlanning.className || '')}
        contextTitle={
          bnccModalTarget?.type === 'routine'
            ? `Rotina: ${currentDay.routine.find(r => r.id === bnccModalTarget.id)?.title || 'Atividade de Rotina'}`
            : bnccModalTarget?.type === 'lesson'
            ? `Aula: ${currentDay.lessons.find(l => l.id === bnccModalTarget.id)?.theme || currentDay.lessons.find(l => l.id === bnccModalTarget.id)?.subject || 'Aula'}`
            : undefined
        }
        selectedCodes={
          bnccModalTarget?.type === 'lesson'
            ? (currentDay.lessons.find(l => l.id === bnccModalTarget.id)?.bnccCodes || [])
            : bnccModalTarget?.type === 'routine'
            ? (currentDay.routine.find(r => r.id === bnccModalTarget.id)?.bnccCodes || [])
            : []
        }
        onSelectCodes={handleApplyBnccCodes}
      />

      {/* Relatório Semanal de Cobertura da BNCC */}
      <WeeklyBnccSummaryModal
        isOpen={weeklyBnccSummaryOpen}
        onClose={() => setWeeklyBnccSummaryOpen(false)}
        planning={currentPlanning}
      />

      {/* Import Lesson from Bank Modal */}
      {showImportLessonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                  <FolderDown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Banco de Aulas da IA e do Professor
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Selecione uma aula salva ou criada com IA para inserir em <strong className="text-purple-600 dark:text-purple-400">{DAY_LABELS[activeDayKey]}</strong>
                  </p>
                </div>
              </div>

              <button 
                onClick={() => {
                  setShowImportLessonModal(false);
                  setImportPreviewLesson(null);
                }} 
                aria-label="Fechar banco de aulas"
                className="min-h-11 min-w-11 p-1.5 rounded-xl text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Subject Filter Bar */}
            <div className="py-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={importSearchTerm}
                  onChange={(e) => setImportSearchTerm(e.target.value)}
                  placeholder="Buscar por nome, tema, disciplina ou código BNCC..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <select
                value={importSubjectFilter}
                onChange={(e) => setImportSubjectFilter(e.target.value)}
                className="w-full sm:w-auto px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none"
              >
                <option value="todos">Todas as Disciplinas</option>
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>

            {/* List / Preview Section */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {importPreviewLesson ? (
                /* Detailed View of Single Lesson */
                <div className="bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-2xl border border-purple-200 dark:border-purple-900/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setImportPreviewLesson(null)}
                      className="min-h-11 px-2 text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                    >
                      ← Voltar para a Lista
                    </button>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300">
                      {importPreviewLesson.subject}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {importPreviewLesson.name}
                  </h4>

                  {importPreviewLesson.objectives && (
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <strong>Objetivos:</strong>
                      <p className="whitespace-pre-line mt-0.5">{importPreviewLesson.objectives}</p>
                    </div>
                  )}

                  {importPreviewLesson.bnccCodes?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-400 mr-1">BNCC:</span>
                      {importPreviewLesson.bnccCodes.map((code) => (
                        <span key={code} className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                          {code}
                        </span>
                      ))}
                    </div>
                  )}

                  {importPreviewLesson.development && (
                    <div className="text-xs text-slate-700 dark:text-slate-300 border-t border-purple-100 dark:border-purple-900/40 pt-2">
                      <strong>Desenvolvimento:</strong>
                      <div 
                        className="whitespace-pre-line mt-1 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                        dangerouslySetInnerHTML={{ __html: importPreviewLesson.development }}
                      />
                    </div>
                  )}

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      onClick={() => handleImportSavedLesson(importPreviewLesson)}
                      className="min-h-11 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 flex items-center gap-1.5 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Inserir em {DAY_LABELS[activeDayKey]}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* List of Saved Lessons */
                (() => {
                  const safeSavedLessons = Array.isArray(savedLessons) ? savedLessons : [];
                  const filtered = safeSavedLessons.filter((l) => {
                    if (!l) return false;
                    const matchesSubject = importSubjectFilter === 'todos' || l.subject === importSubjectFilter;
                    const matchesSearch = !importSearchTerm.trim() || 
                      l.name?.toLowerCase().includes(importSearchTerm.toLowerCase()) ||
                      l.theme?.toLowerCase().includes(importSearchTerm.toLowerCase()) ||
                      l.subject?.toLowerCase().includes(importSearchTerm.toLowerCase()) ||
                      l.bnccCodes?.some(c => c.toLowerCase().includes(importSearchTerm.toLowerCase()));
                    return matchesSubject && matchesSearch;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="py-12 text-center text-xs text-slate-500 space-y-2">
                        <BookOpen className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                        <p>Nenhuma aula encontrada no banco.</p>
                        <p className="text-xs text-slate-500">
                          Dica: Você pode gerar aulas com a IA no botão "Gerar com IA" no topo da tela e salvá-las no banco a qualquer momento.
                        </p>
                      </div>
                    );
                  }

                  return filtered.map((l) => (
                    <div
                      key={l.id}
                      className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-purple-50/30 dark:hover:bg-purple-950/20 text-xs space-y-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {l.name}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                            {l.subject}
                          </span>
                          {l.id.includes('ai') && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-yellow-500" /> Criado por IA
                            </span>
                          )}
                        </div>

                        <div className="text-slate-500 dark:text-slate-400 line-clamp-1">
                          {l.theme ? `Tema: ${l.theme}` : l.objectives ? `Objetivos: ${l.objectives}` : ''}
                        </div>

                        {l.bnccCodes?.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pt-0.5">
                            {l.bnccCodes.map((code) => (
                              <span key={code} className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                {code}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setImportPreviewLesson(l)}
                          className="min-h-11 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detalhes</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleImportSavedLesson(l)}
                          className="min-h-11 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold transition-all shadow-md shadow-purple-500/20 flex items-center gap-1 text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Inserir</span>
                        </button>
                      </div>
                    </div>
                  ));
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Block AI Assistant Modal for Individual Time Slots */}
      {blockAiModalLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20">
                  <Sparkles className="w-5 h-5 text-yellow-300" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Gerar Aula com IA para este Bloco
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Horário: <strong className="text-blue-600 dark:text-blue-400">{blockAiModalLesson.time}</strong> • Disciplina: <strong className="text-purple-600 dark:text-purple-400">{blockAiModalLesson.subject}</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeBlockAiModal}
                aria-label="Fechar geração com IA"
                className="min-h-11 min-w-11 p-1.5 rounded-xl text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {blockAiPreview ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-purple-600 text-white">
                      PRÉVIA GERADA PELA IA — CONFIRA ANTES DE APLICAR
                    </span>
                    <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">{blockAiPreview.subject}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{blockAiPreview.theme}</h4>
                  {blockAiPreview.bnccCodes?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {blockAiPreview.bnccCodes.map((code) => (
                        <span key={code} className="text-xs font-bold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200">
                          BNCC: {code}
                        </span>
                      ))}
                    </div>
                  )}
                  {blockAiPreview.objectives && (
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <div className="font-semibold text-slate-900 dark:text-white mb-0.5">Objetivos:</div>
                      <p className="whitespace-pre-line">{blockAiPreview.objectives}</p>
                    </div>
                  )}
                  {blockAiPreview.development && (
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <div className="font-semibold text-slate-900 dark:text-white mb-0.5">Desenvolvimento:</div>
                      <div
                        className="whitespace-pre-line leading-relaxed bg-white dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"
                        dangerouslySetInnerHTML={{ __html: blockAiPreview.development }}
                      />
                    </div>
                  )}
                  {blockAiPreview.materials?.length > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Materiais: </span>
                      {blockAiPreview.materials.join(', ')}
                    </div>
                  )}
                </div>

                {blockAiTargetHasContent(blockAiModalLesson) && (
                  <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={blockAiConfirmOverwrite}
                      onChange={(e) => setBlockAiConfirmOverwrite(e.target.checked)}
                      className="mt-0.5 accent-amber-600"
                    />
                    <span>
                      <strong>Este bloco já tem conteúdo.</strong> Aplicar vai substituir os objetivos, o desenvolvimento e os materiais atuais deste bloco. Confirme para continuar.
                    </span>
                  </label>
                )}

                <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setBlockAiPreview(null);
                      setBlockAiConfirmOverwrite(false);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Voltar e gerar de novo
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveBlockAiPreviewToBank}
                      className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                    >
                      Salvar no Banco
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyBlockAiPreview}
                      disabled={blockAiTargetHasContent(blockAiModalLesson) && !blockAiConfirmOverwrite}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Sparkles className="w-4 h-4 text-yellow-300" />
                      <span>Aplicar no bloco</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
            <form onSubmit={handleGenerateBlockLesson} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  O que deseja trabalhar nesta aula?
                </label>
                <textarea
                  value={blockAiPrompt}
                  onChange={(e) => setBlockAiPrompt(e.target.value)}
                  placeholder="Ex: Atividade prática lúdica sobre identificação de vogais usando pintura a dedo e músicas em roda."
                  rows={4}
                  className="w-full p-3 text-xs rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  A IA gerará o tema lúdico, objetivos BNCC, desenvolvimento passo a passo e materiais necessários especificamente para este horário.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeBlockAiModal}
                  className="min-h-11 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={isGeneratingBlockLesson}
                  className="min-h-11 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                  <span>{isGeneratingBlockLesson ? 'Gerando Aula...' : 'Gerar prévia da aula'}</span>
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Floating Toast Feedback Notification */}
      {(toastMessage || errorToastMessage) && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
          {toastMessage && (
            <div className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-bottom duration-200 border border-slate-700 dark:border-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}
          {errorToastMessage && (
            <div className="bg-red-600 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-bottom duration-200 border border-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorToastMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      <PlanningPreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        planning={currentPlanning}
        settings={settings}
        onExportPdf={handleExportPdf}
        onExportDocx={handleExportDocx}
        isGeneratingPdf={isGeneratingPdf}
        isGeneratingDocx={isGeneratingDocx}
      />

      {/* Story Selector Modal */}
      <StorySelectorModal
        isOpen={!!storySelectorTarget}
        onClose={() => setStorySelectorTarget(null)}
        stories={stories}
        onSelectStory={handleSelectStoryForTarget}
        targetTitle={storySelectorTarget?.targetTitle}
      />

      {/* Save / Update Story to Story Bank Modal */}
      {saveStoryTarget && (
        <SaveStoryModal
          isOpen={!!saveStoryTarget}
          onClose={() => setSaveStoryTarget(null)}
          initialData={saveStoryTarget.initialData}
          stories={stories}
          onSave={handleSaveStoryFromModal}
          isUpdateMode={saveStoryTarget.isUpdateMode}
        />
      )}

      {/* Routine Title and Description Preset Modal */}
      <RoutinePresetModal
        isOpen={routinePresetTarget !== null}
        onClose={() => setRoutinePresetTarget(null)}
        mode={routinePresetTarget?.mode || 'title'}
        currentValue={routinePresetTarget?.currentValue || ''}
        onSelect={handleSelectRoutinePreset}
      />

      {/* Bible Lesson Selector Modal */}
      <BibleLessonSelectorModal
        isOpen={!!bibleSelectorTarget}
        onClose={() => setBibleSelectorTarget(null)}
        bibleLessons={bibleLessons}
        onSelectBibleLesson={handleSelectBibleLessonForTarget}
        targetTitle={bibleSelectorTarget?.targetTitle}
      />

      {/* Confirmação de exclusão de rotina/aula — sempre, até item vazio. */}
      <ConfirmModal
        isOpen={!!pendingDelete}
        title={`Excluir ${pendingDelete?.kind === 'lesson' ? 'aula' : 'rotina'}?`}
        message={
          <>
            Tem certeza de que deseja excluir <strong>"{pendingDelete?.label}"</strong>?{pendingDelete?.hasContent ? ' Todo o conteúdo digitado nela será apagado.' : ''}
          </>
        }
        confirmLabel="Sim, Excluir"
        onConfirm={confirmPendingDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* C4: another device saved this planning first — nothing is overwritten silently. */}
      {saveConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Este planejamento mudou em outro aparelho</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Alguém (ou você, em outro aparelho) salvou uma versão mais recente na nuvem.</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Sua versão local tem alterações que ainda não foram salvas. Escolha o que fazer — nenhuma opção apaga o trabalho do outro lado sem a sua decisão.
            </p>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1">
              <p><strong className="text-slate-900 dark:text-white">Sua versão:</strong> {saveConflict.local.week} • atualizada em {saveConflict.local.updatedAt ? formatIsoToBrDate(saveConflict.local.updatedAt.slice(0, 10)) : '—'}</p>
              <p><strong className="text-slate-900 dark:text-white">Versão da nuvem:</strong> {saveConflict.remote.week} • atualizada em {saveConflict.remote.updatedAt ? formatIsoToBrDate(saveConflict.remote.updatedAt.slice(0, 10)) : '—'}</p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={resolveConflictKeepMine}
                disabled={isResolvingConflict}
                className="min-h-11 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all text-left"
              >
                Manter a minha versão (sobrescrever a nuvem)
              </button>
              <button
                type="button"
                onClick={resolveConflictMerge}
                disabled={isResolvingConflict}
                className="min-h-11 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all text-left"
              >
                Mesclar as duas (juntar rotinas e aulas das duas versões)
              </button>
              <button
                type="button"
                onClick={resolveConflictKeepRemote}
                disabled={isResolvingConflict}
                className="min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
              >
                Manter a versão da nuvem (descartar minhas alterações não salvas)
              </button>
              <button
                type="button"
                onClick={() => setSaveConflict(null)}
                disabled={isResolvingConflict}
                className="min-h-11 px-4 py-2 rounded-xl text-slate-500 dark:text-slate-400 text-xs font-semibold hover:underline self-end"
              >
                Decidir depois
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Confirmation Modal */}
      {unsavedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Alterações Não Salvas!</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Você fez edições neste planejamento.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Deseja salvar as alterações realizadas antes de fechar o editor de planejamento?
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
              <button
                id="unsaved-modal-cancel-btn"
                onClick={() => {
                  setUnsavedModalOpen(false);
                  setPendingGuardAction(null);
                }}
                className="min-h-11 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Continuar Editando
              </button>
              <button
                id="unsaved-modal-discard-btn"
                onClick={() => {
                  setUnsavedModalOpen(false);
                  onDiscardChanges?.();
                  if (pendingGuardAction === 'new-planning') {
                    setPendingGuardAction(null);
                    onConfirmNewPlanning?.();
                  } else {
                    onClose?.();
                  }
                }}
                className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                Sair sem Salvar
              </button>
              <PrimaryButton
                id="unsaved-modal-save-btn"
                onClick={async () => {
                  const didSave = await handleSave();
                  if (didSave) {
                    setUnsavedModalOpen(false);
                    if (pendingGuardAction === 'new-planning') {
                      setPendingGuardAction(null);
                      onConfirmNewPlanning?.();
                    } else {
                      onClose?.();
                    }
                  }
                }}
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar e Sair</span>
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
