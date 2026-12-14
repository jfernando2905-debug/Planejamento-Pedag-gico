import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  auth, 
  onAuthStateChanged, 
  signOut, 
  db, 
  collection, 
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  deleteDoc, 
  writeBatch,
  deleteField,
  query, 
  where,
  limit,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Unsubscribe,
  User,
  handleFirestoreError,
  cleanForFirestore,
  OperationType
} from './lib/firebase';
import { listPlanningDrafts, getPlanningDraft, savePlanningDraft, removePlanningDraft, type PlanningDraft } from './lib/planningDrafts';
import { isPlanningEmpty } from './lib/planningEmpty';
import { assertPayloadIsSafe, friendlyPersistenceError, planningMetadata, PlanningConflictError, type PersistenceState, type PlanningSaveResult } from './lib/planningPersistence';
import { PlanningErrorBoundary } from './components/PlanningErrorBoundary';
import { 
  WeeklyPlanning, 
  SavedLesson, 
  Lesson,
  Story, 
  Song, 
  Game, 
  SchoolSettings, 
  UserProfile,
  BibleLesson,
  Apostila
} from './types';
import { SAMPLE_LESSONS, SAMPLE_STORIES, SAMPLE_SONGS, SAMPLE_GAMES } from './data/sampleData';
import { SAMPLE_BIBLE_LESSONS } from './data/sampleBibleLessons';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { PlanningEditor, type DayKey } from './components/PlanningEditor';
import { PlanningList } from './components/PlanningList';
import { LessonBank } from './components/LessonBank';
import { StoryBank } from './components/StoryBank';
import { SongBank } from './components/SongBank';
import { GameBank } from './components/GameBank';
import { BnccExplorer } from './components/BnccExplorer';
import { BibleBank } from './components/BibleBank';
import { ApostilaBank } from './components/ApostilaBank';
import { deleteApostilaFile } from './lib/apostilas';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { PwaInstallModal } from './components/PwaInstallModal';
import { PwaReloadPrompt } from './components/PwaReloadPrompt';
import { LoginGate } from './components/LoginGate';
import { AccessPending } from './components/AccessPending';
import { WelcomeTour } from './components/WelcomeTour';
import { hasSeenWelcomeTour, markWelcomeTourSeen } from './lib/welcomeTour';
import { UserManagement } from './components/UserManagement';
import { ensureAccessProfile, isAdminProfile, type AccessProfile } from './lib/access';
import { shareDoc, shareDocs, sharerDisplayName, unshareDoc } from './lib/sharing';
import { getWeekDates, buildDefaultRoutineForDay } from './lib/dateUtils';
import { loadUiValue, saveUiValue } from './lib/uiState';
import { WifiOff, Bell, AlertTriangle, ChevronDown } from 'lucide-react';

// Título da aba do navegador por tela (item 12b).
const TAB_TITLES: Record<string, string> = {
  dashboard: 'Início',
  'novo-planejamento': 'Novo Planejamento',
  planejamentos: 'Meus Planejamentos',
  'banco-aulas': 'Planos de Aula',
  'banco-historias': 'Histórias Infantil',
  'banco-biblico': 'Aulas Bíblicas',
  'banco-materiais': 'Banco de Materiais',
  'banco-musicas': 'Músicas e Cantigas',
  'banco-brincadeiras': 'Brincadeiras e Jogos',
  'banco-bncc': 'Consulta BNCC',
  'banco-apostilas': 'Banco de Apostilas',
  'gestao-acessos': 'Gestão de Acessos',
};

function createFreshPlanning(userId: string, currentSettings: SchoolSettings | null): WeeklyPlanning {
  const weekData = getWeekDates();
  return {
    id: `planning-${crypto.randomUUID()}`,
    userId: userId,
    schoolName: currentSettings?.schoolName || '',
    className: currentSettings?.defaultClass || '',
    year: new Date(weekData.monday).getFullYear().toString(),
    teacher: currentSettings?.teacherName || '',
    period: currentSettings?.defaultPeriod || 'Vespertino',
    week: weekData.weekLabel,
    startDate: weekData.startDateIso,
    endDate: weekData.endDateIso,
    generalTheme: 'Planejamento Semanal Pedagógico',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    localVersion: 0,
    days: {
      segunda: { 
        dayName: 'Segunda-feira', 
        dateStr: weekData.daysDdMm.segunda, 
        subHeader: 'PEDAGÓGICA', 
        routine: buildDefaultRoutineForDay('seg'), 
        lessons: [] 
      },
      terca: { 
        dayName: 'Terça-feira', 
        dateStr: weekData.daysDdMm.terca, 
        subHeader: 'PEDAGÓGICA', 
        routine: buildDefaultRoutineForDay('ter'), 
        lessons: [] 
      },
      quarta: { 
        dayName: 'Quarta-feira', 
        dateStr: weekData.daysDdMm.quarta, 
        subHeader: 'PEDAGÓGICA', 
        routine: buildDefaultRoutineForDay('qua'), 
        lessons: [] 
      },
      quinta: { 
        dayName: 'Quinta-feira', 
        dateStr: weekData.daysDdMm.quinta, 
        subHeader: 'PEDAGÓGICA', 
        routine: buildDefaultRoutineForDay('qui'), 
        lessons: [] 
      },
      sexta: { 
        dayName: 'Sexta-feira', 
        dateStr: weekData.daysDdMm.sexta, 
        subHeader: 'PEDAGÓGICA', 
        routine: buildDefaultRoutineForDay('sex'), 
        lessons: [] 
      }
    }
  };
}

const KNOWN_TABS = [
  'dashboard',
  'novo-planejamento',
  'planejamentos',
  'banco-aulas',
  'banco-historias',
  'banco-musicas',
  'banco-brincadeiras',
  'banco-materiais',
  'banco-biblico',
  'banco-bncc',
  'banco-apostilas',
  'gestao-acessos',
] as const;

// Item 3: a aba ativa vive na URL (#/aba), então Voltar/Avançar do navegador
// e do celular navegam dentro do app. Aba desconhecida ou sem hash cai no dashboard.
const tabFromHash = (): string => {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return (KNOWN_TABS as readonly string[]).includes(hash) ? hash : 'dashboard';
};

const VALID_DAY_KEYS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() => tabFromHash());
  const activeTabRef = useRef(activeTab);
  // Item 3: o dia ativo do editor é levantado para o App — trocar de aba
  // não desmonta mais esse estado — e persistido para sobreviver ao reload.
  const [activeDayKey, setActiveDayKey] = useState<DayKey>(() => {
    const saved = loadUiValue('pp:editor:active-day', 'segunda');
    return (VALID_DAY_KEYS as readonly string[]).includes(saved) ? (saved as DayKey) : 'segunda';
  });

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    saveUiValue('pp:editor:active-day', activeDayKey);
  }, [activeDayKey]);

  // Item 3: trocar de aba empilha uma entrada no histórico; Voltar/Avançar
  // (botão do navegador ou gesto do celular) lê a aba da URL. Ir para a
  // aba atual não empilha entrada duplicada.
  const navigateToTab = useCallback((tab: string) => {
    if (activeTabRef.current === tab) return;
    activeTabRef.current = tab;
    try {
      window.history.pushState({ tab }, '', `#/${tab}`);
    } catch {
      // Histórico indisponível — a troca de aba continua valendo.
    }
    setActiveTab(tab);
  }, []);

  useEffect(() => {
    const syncTabFromUrl = () => {
      const tab = tabFromHash();
      activeTabRef.current = tab;
      setActiveTab(tab);
    };
    window.addEventListener('popstate', syncTabFromUrl);
    window.addEventListener('hashchange', syncTabFromUrl);
    return () => {
      window.removeEventListener('popstate', syncTabFromUrl);
      window.removeEventListener('hashchange', syncTabFromUrl);
    };
  }, []);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  // Cadastro fechado: perfil de acesso (users/{uid}) e se o e-mail está
  // verificado. Sem aprovação do admin (ou sem e-mail verificado) o app
  // nem assina os dados — mostra a tela de aguardando aprovação. O admin
  // (José) tem acesso total: aprova acessos e vê/gerencia todos os dados.
  const [accessProfile, setAccessProfile] = useState<AccessProfile | null>(null);
  const [emailVerified, setEmailVerified] = useState<boolean>(true);
  const isAdmin = isAdminProfile(accessProfile);
  // Item 11: pedidos de acesso aguardando (só para o admin) — contagem
  // leve sobre a coleção `users`, a mesma que a Gestão de Acessos já lê.
  const [pendingAccessCount, setPendingAccessCount] = useState(0);
  const accessBlocked = !!user && !!accessProfile
    && (accessProfile.status !== 'approved' || !emailVerified);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Item 2 (parcial): sidebar recolhível no desktop — preferência
  // persistida em localStorage; o `main` e os avisos acompanham a largura.
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pp:sidebar:collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('pp:sidebar:collapsed', next ? '1' : '0');
      } catch {
        // Preferência não crítica; o estado em memória continua valendo.
      }
      return next;
    });
  };

  // Item 12a: centro de avisos — os banners empilhados viram uma lista
  // expansível sob um único indicador (nenhuma informação é perdida).
  const [noticesOpen, setNoticesOpen] = useState(false);

  // Data States
  const [plannings, setPlannings] = useState<WeeklyPlanning[]>([]);
  const [currentPlanning, setCurrentPlanning] = useState<WeeklyPlanning | null>(null);
  const [persistenceState, setPersistenceState] = useState<PersistenceState>('idle');
  const [persistenceMessage, setPersistenceMessage] = useState<string>('');
  const [recoveryDraft, setRecoveryDraft] = useState<PlanningDraft | null>(null);
  // M7: visible load errors, one per section, instead of a silently empty screen.
  const [bankErrors, setBankErrors] = useState<Record<string, string>>({});
  // Item 5: primeiro snapshot ainda não chegou = carregando. Depois dele,
  // lista vazia é estado vazio de verdade, não carregamento.
  const [planningsLoading, setPlanningsLoading] = useState<boolean>(true);
  const [banksLoading, setBanksLoading] = useState<Record<string, boolean>>({});
  // M7: bank items whose remote write/delete failed stay visible and pending.
  const [pendingBankOps, setPendingBankOps] = useState<Array<{ key: string; collection: string; label: string; kind: 'save' | 'delete'; item?: unknown; id?: string }>>([]);
  // A4: plannings with a local draft newer than the confirmed remote revision.
  const [pendingSyncIds, setPendingSyncIds] = useState<string[]>([]);
  // A1: hide seeded examples in the banks (persisted per user).
  const [hideSamples, setHideSamples] = useState<boolean>(false);
  // Generic dismissible notice (e.g. a delete that failed remotely).
  const [appNotice, setAppNotice] = useState<string | null>(null);
  const [lessons, setLessons] = useState<SavedLesson[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [bibleLessons, setBibleLessons] = useState<BibleLesson[]>([]);
  // Compartilhamento: itens que outras professoras compartilharam comigo
  // (somente leitura — a cópia editável é feita com "Salvar no meu banco").
  const [sharedStories, setSharedStories] = useState<Story[]>([]);
  const [sharedSongs, setSharedSongs] = useState<Song[]>([]);
  const [sharedPlannings, setSharedPlannings] = useState<WeeklyPlanning[]>([]);
  // Banco de Apostilas: coleção COMPARTILHADA (sem filtro por userId) —
  // todas as professoras aprovadas leem as mesmas apostilas do método.
  const [apostilas, setApostilas] = useState<Apostila[]>([]);

  // Conta nova começa com os dados pré-preenchidos VAZIOS: a professora
  // preenche escola, nome, telefone e turma nas configurações. Contas
  // existentes não são afetadas — o listener do Firestore sobrescreve este
  // estado inicial com os dados já salvos.
  const [settings, setSettings] = useState<SchoolSettings | null>({
    userId: '',
    schoolName: '',
    logoUrl: '',
    teacherName: '',
    city: '',
    state: '',
    phone: '',
    defaultClass: ''
  });

  // Active Unsubscribe Listeners Ref
  const unsubsRef = useRef<Unsubscribe[]>([]);
  const bankUnsubsRef = useRef<Record<string, Unsubscribe>>({});
  const bankRetryRef = useRef<Record<string, () => void>>({});
  const planningsRef = useRef<WeeklyPlanning[]>([]);
  const dirtyPlanningIdsRef = useRef<Set<string>>(new Set());

  // Regra "planejamento vazio não fica salvo": um planejamento só conta
  // como já salvo quando existe na nuvem — revisão confirmada ou presença
  // na lista carregada do Firestore. Planejamento novo e vazio nunca é
  // persistido: nem rascunho local, nem backup, nem nuvem.
  const isPlanningPersisted = (planning: WeeklyPlanning | null | undefined): boolean => {
    if (!planning) return false;
    if (planning.remoteRevision != null) return true;
    return planningsRef.current.some(p => p.id === planning.id);
  };
  const saveQueuesRef = useRef<Map<string, Promise<unknown>>>(new Map());
  const localVersionsRef = useRef<Map<string, number>>(new Map());
  const currentPlanningRef = useRef<WeeklyPlanning | null>(null);
  const dismissedRecoveryDraftIdsRef = useRef<Set<string>>(new Set());
  const flushPendingRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    planningsRef.current = plannings;
  }, [plannings]);

  // A1: visible (non-sample) lists. The Dashboard never counts examples as
  // real content; the banks show them with an "Exemplo" badge unless hidden.
  const visibleLessons = hideSamples ? lessons.filter(l => !l.isSample) : lessons;
  const visibleStories = hideSamples ? stories.filter(s => !s.isSample) : stories;
  const visibleSongs = hideSamples ? songs.filter(s => !s.isSample) : songs;
  const visibleGames = hideSamples ? games.filter(g => !g.isSample) : games;
  const visibleBibleLessons = hideSamples ? bibleLessons.filter(b => !b.isSample) : bibleLessons;
  const realLessons = lessons.filter(l => !l.isSample);
  const realStories = stories.filter(s => !s.isSample);
  const realSongs = songs.filter(s => !s.isSample);
  const realGames = games.filter(g => !g.isSample);
  const realBibleLessons = bibleLessons.filter(b => !b.isSample);

  const toggleHideSamples = () => {
    setHideSamples(prev => {
      const next = !prev;
      try {
        localStorage.setItem(`hide-samples:${auth.currentUser?.uid || ''}`, next ? '1' : '0');
      } catch {
        // Non-critical preference; the toggle still works for this session.
      }
      return next;
    });
  };

  const nextLocalVersion = (planning: WeeklyPlanning) => {
    const knownVersion = localVersionsRef.current.get(planning.id) || 0;
    const currentVersion = Math.max(knownVersion, planning.localVersion || 0);
    const nextVersion = currentVersion + 1;
    localVersionsRef.current.set(planning.id, nextVersion);
    return nextVersion;
  };

  // Dia em que a aula gerada pela IA deve cair: o dia ativo do editor; sem
  // dia ativo, o dia atual da semana (seg–sex); por último, segunda-feira.
  const resolveAiLessonDayKey = (): 'segunda' | 'terca' | 'quarta' | 'quinta' | 'sexta' => {
    const valid = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as const;
    if ((valid as readonly string[]).includes(activeDayKey)) {
      return activeDayKey as typeof valid[number];
    }
    const today = new Date().getDay(); // 0 = domingo … 5 = sexta
    if (today >= 1 && today <= 5) return valid[today - 1];
    return 'segunda';
  };

  useEffect(() => {
    currentPlanningRef.current = currentPlanning;
  }, [currentPlanning]);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);

  // Tour guiado de primeiro acesso (modal em cartões): aparece uma única
  // vez por usuário aprovado. A flag é por UID, no localStorage.
  const [tourOpen, setTourOpen] = useState(false);
  const tourCheckedUidRef = useRef<string | null>(null);

  // Item 3: com um modal global aberto, Voltar fecha o modal em vez de
  // trocar de aba. Cada abertura empilha uma entrada; cada Voltar fecha
  // um modal (o listener abaixo) sem tocar na aba.
  const anyAppModalOpen = authModalOpen || settingsModalOpen || aiAssistantOpen || pwaModalOpen;
  const closeTopAppModalRef = useRef<() => void>(() => {});
  const appModalPushedRef = useRef(false);
  useEffect(() => {
    closeTopAppModalRef.current = () => {
      if (aiAssistantOpen) setAiAssistantOpen(false);
      else if (settingsModalOpen) setSettingsModalOpen(false);
      else if (authModalOpen) setAuthModalOpen(false);
      else if (pwaModalOpen) setPwaModalOpen(false);
    };
  });
  useEffect(() => {
    if (anyAppModalOpen && !appModalPushedRef.current) {
      try {
        window.history.pushState({ appModal: true }, '', window.location.href);
      } catch {
        // Histórico indisponível — o modal continua abrindo normalmente.
      }
      appModalPushedRef.current = true;
    } else if (!anyAppModalOpen) {
      appModalPushedRef.current = false;
    }
  }, [anyAppModalOpen]);
  useEffect(() => {
    const onPopStateCloseAppModal = () => {
      if (appModalPushedRef.current) {
        appModalPushedRef.current = false;
        closeTopAppModalRef.current();
      }
    };
    window.addEventListener('popstate', onPopStateCloseAppModal);
    return () => window.removeEventListener('popstate', onPopStateCloseAppModal);
  }, []);

  // Item 12b: título da aba do navegador acompanha a tela ativa.
  useEffect(() => {
    document.title = activeTab === 'dashboard'
      ? 'CCC Planejamento'
      : `${TAB_TITLES[activeTab] ?? 'Início'} — CCC Planejamento`;
  }, [activeTab]);

  // Item 11 (admin): conta os pedidos de acesso pendentes em tempo real.
  useEffect(() => {
    if (!isAdmin || !user) {
      setPendingAccessCount(0);
      return;
    }
    const unsub = onSnapshot(collection(db, 'users'), (snapshot) => {
      let count = 0;
      snapshot.forEach((d) => {
        const status = (d.data() as AccessProfile).status;
        if (status !== 'approved' && status !== 'denied') count++;
      });
      setPendingAccessCount(count);
    }, () => undefined);
    return () => unsub();
  }, [isAdmin, user?.uid]);

  // Item 4 (parcial): atalhos de teclado globais do desktop.
  // - `Esc` fecha o centro de avisos ou o modal aberto (o Esc do ItemMenu
  //   continua sendo tratado pelo próprio ItemMenu; aqui só agimos quando
  //   há um modal do App ou o tour aberto).
  // - `/` foca a busca da tela atual (quando houver campo "Pesquisar...").
  // Ctrl+S NÃO entra aqui — é do editor (outra frente).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      );
      if (e.key === 'Escape') {
        if (noticesOpen) {
          setNoticesOpen(false);
        } else if (tourOpen) {
          handleCloseTour();
        } else if (anyAppModalOpen) {
          closeTopAppModalRef.current();
        }
        return;
      }
      if (e.key === '/' && !typing && !anyAppModalOpen && !tourOpen) {
        const search = document.querySelector('main input[placeholder^="Pesquisar"]') as HTMLInputElement | null;
        if (search) {
          e.preventDefault();
          search.focus();
          search.select();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyAppModalOpen, tourOpen, noticesOpen]);

  // PWA Install Prompt & Network State
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      // A4: the connection is back — sync whatever stayed pending offline.
      void flushPendingRef.current();
    };
    const handleOffline = () => setIsOffline(true);
    const handleFocus = () => {
      // A4: coming back to the app also retries pending syncs.
      if (!document.hidden) void flushPendingRef.current();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  // M4: flush the draft immediately when the tab is closed or hidden, so the
  // last keystroke does not depend on the 450 ms debounce. IndexedDB is
  // async and cannot be awaited in beforeunload, so a synchronous
  // localStorage backup is written first and restored into IndexedDB on login.
  useEffect(() => {
    const flushDraftNow = () => {
      const planning = currentPlanningRef.current;
      const uid = auth.currentUser?.uid;
      if (!uid || !planning) return;
      // Planejamento novo e vazio não deixa rastro: sem backup no
      // localStorage e sem rascunho no IndexedDB — ao sair ou recarregar,
      // ele simplesmente some.
      if (isPlanningEmpty(planning) && !isPlanningPersisted(planning)) return;
      try {
        localStorage.setItem(`draft-backup:${uid}:${planning.id}`, JSON.stringify({
          planning,
          updatedAt: planning.updatedAt || new Date().toISOString(),
          localVersion: planning.localVersion || 0,
          remoteRevision: planning.remoteRevision,
        }));
      } catch {
        // Storage full — the IndexedDB write below is the primary store.
      }
      savePlanningDraft({
        key: `${uid}:${planning.id}`,
        userId: uid,
        planningId: planning.id,
        planning,
        updatedAt: planning.updatedAt || new Date().toISOString(),
        localVersion: planning.localVersion || 0,
        remoteRevision: planning.remoteRevision,
      }).catch(() => undefined);
    };
    const onVisibilityHidden = () => {
      if (document.visibilityState === 'hidden') flushDraftNow();
    };
    window.addEventListener('beforeunload', flushDraftNow);
    document.addEventListener('visibilitychange', onVisibilityHidden);
    return () => {
      window.removeEventListener('beforeunload', flushDraftNow);
      document.removeEventListener('visibilitychange', onVisibilityHidden);
    };
  }, []);

  // Listen for dark mode changes
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Listen for PWA Install Event. B2: the install modal no longer opens
  // by itself — it only opens when the user taps the install button
  // (handleInstallPwa). The beforeinstallprompt event is only stored here.
  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone ||
      document.referrer.includes('android-app://');

    if (isStandalone) {
      return;
    }

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
      (window as any).deferredPwaPrompt = e;
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      (window as any).deferredPwaPrompt = null;
      setPwaModalOpen(false);
      localStorage.setItem('pwa_modal_shown_v1', 'true');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if ((window as any).deferredPwaPrompt) {
      setInstallPrompt((window as any).deferredPwaPrompt);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallPwa = () => {
    const activePrompt = installPrompt || (window as any).deferredPwaPrompt;
    if (activePrompt) {
      activePrompt.prompt();
      activePrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          setInstallPrompt(null);
          (window as any).deferredPwaPrompt = null;
          setPwaModalOpen(false);
        }
      });
    } else {
      setPwaModalOpen(true);
    }
  };

  // Normalizes Firestore Timestamps (written by serverTimestamp()) back to
  // the ISO strings the rest of the app expects.
  const toIsoString = (value: unknown): string => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    const maybeTimestamp = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTimestamp.toDate === 'function') return maybeTimestamp.toDate().toISOString();
    if (typeof maybeTimestamp.seconds === 'number') return new Date(maybeTimestamp.seconds * 1000).toISOString();
    return '';
  };

  const DAY_DOC_IDS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'] as const;

  const BANK_LABELS: Record<string, string> = {
    stories: 'as histórias',
    lessons: 'as aulas',
    songs: 'as músicas',
    games: 'as brincadeiras',
    bibleLessons: 'as aulas bíblicas',
    plannings: 'os planejamentos',
    settings: 'as configurações',
    apostilas: 'as apostilas',
  };

  // A1: seed the example banks in Firestore exactly once, on the user's first
  // entry, with the real userId and isSample: true. Existing users (who
  // already have any bank document) are never seeded, so nothing they saved
  // is touched and a deleted example can never come back.
  const seedSamplesIfNeeded = async (uid: string) => {
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', uid));
      if (settingsSnap.exists() && (settingsSnap.data() as { samplesSeeded?: boolean }).samplesSeeded) return;
      const bankNames = ['stories', 'lessons', 'songs', 'games', 'bibleLessons'] as const;
      const checks = await Promise.all(
        bankNames.map(name => getDocs(query(collection(db, name), where('userId', '==', uid), limit(1)))),
      );
      if (!checks.some(snap => !snap.empty)) {
        const batch = writeBatch(db);
        const seed = (items: Array<{ id: string }>, collectionName: string) => {
          for (const item of items) {
            batch.set(
              doc(db, collectionName, item.id),
              cleanForFirestore({ ...item, userId: uid, isSample: true, createdAt: new Date().toISOString() }),
              { merge: true },
            );
          }
        };
        seed(SAMPLE_STORIES, 'stories');
        seed(SAMPLE_LESSONS, 'lessons');
        seed(SAMPLE_SONGS, 'songs');
        seed(SAMPLE_GAMES, 'games');
        seed(SAMPLE_BIBLE_LESSONS, 'bibleLessons');
        await batch.commit();
      }
      await setDoc(doc(db, 'settings', uid), { samplesSeeded: true }, { merge: true });
    } catch (e) {
      console.warn('Não foi possível semear os exemplos:', e);
    }
  };

  // Restores synchronous draft backups (written on beforeunload, M4) into the
  // IndexedDB draft store, so the recovery check below can see them.
  const restoreDraftBackups = async (uid: string) => {
    const prefix = `draft-backup:${uid}:`;
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) keys.push(key);
    }
    for (const key of keys) {
      try {
        const backup = JSON.parse(localStorage.getItem(key) || 'null');
        if (!backup?.planning?.id) continue;
        const existing = await getPlanningDraft(uid, backup.planning.id).catch(() => undefined);
        if (!existing || (backup.localVersion || 0) >= (existing.localVersion || 0)) {
          await savePlanningDraft({
            key: `${uid}:${backup.planning.id}`,
            userId: uid,
            planningId: backup.planning.id,
            planning: backup.planning,
            updatedAt: backup.updatedAt || new Date().toISOString(),
            localVersion: backup.localVersion || 0,
            remoteRevision: backup.remoteRevision,
          });
        }
      } catch {
        // Corrupt backup — the IndexedDB draft (if any) still applies.
      }
    }
  };

  // M7: one listener per bank, all filtered by the logged-in user (C2), with
  // a visible per-section error and a retry that re-attaches only that bank.
  const subscribeBank = <T extends { id: string }>(
    uid: string,
    key: string,
    collectionName: string,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
  ) => {
    const subscribe = () => {
      setBanksLoading(prev => ({ ...prev, [key]: true }));
      const bankQuery = query(collection(db, collectionName), where('userId', '==', uid));
      const unsub = onSnapshot(bankQuery, (snapshot) => {
        const items: T[] = [];
        snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as T));
        setter(items);
        setBanksLoading(prev => ({ ...prev, [key]: false }));
        setBankErrors(prev => {
          if (!prev[key]) return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, collectionName);
        setBanksLoading(prev => ({ ...prev, [key]: false }));
        setBankErrors(prev => ({ ...prev, [key]: `Não foi possível carregar ${BANK_LABELS[key] || collectionName}. Verifique a conexão e tente novamente.` }));
      });
      bankUnsubsRef.current[key] = unsub;
      unsubsRef.current.push(unsub);
      bankRetryRef.current[key] = () => {
        bankUnsubsRef.current[key]?.();
        subscribe();
      };
    };
    subscribe();
  };

  // Compartilhamento: segunda escuta por banco — só os itens que outras
  // professoras compartilharam comigo (sharedWith contém meu uid). A regra
  // do Firestore libera a leitura só para os destinatários (e o admin).
  const subscribeSharedBank = <T extends { id: string }>(
    uid: string,
    collectionName: string,
    setter: React.Dispatch<React.SetStateAction<T[]>>,
  ) => {
    const sharedQuery = query(collection(db, collectionName), where('sharedWith', 'array-contains', uid));
    const unsub = onSnapshot(sharedQuery, (snapshot) => {
      const items: T[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as T));
      setter(items);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `${collectionName}/shared`);
    });
    unsubsRef.current.push(unsub);
  };

  // Banco de Apostilas: coleção COMPARTILHADA — sem filtro por userId,
  // todas as professoras aprovadas leem os mesmos documentos (a regra do
  // Firestore libera a leitura para aprovadas e para o admin). Ordenação
  // no cliente (a mais recente primeiro), sem orderBy na consulta.
  const subscribeApostilas = () => {
    const subscribe = () => {
      setBanksLoading(prev => ({ ...prev, apostilas: true }));
      const unsub = onSnapshot(collection(db, 'apostilas'), (snapshot) => {
        const items: Apostila[] = [];
        snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Apostila));
        items.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        setApostilas(items);
        setBanksLoading(prev => ({ ...prev, apostilas: false }));
        setBankErrors(prev => {
          if (!prev.apostilas) return prev;
          const next = { ...prev };
          delete next.apostilas;
          return next;
        });
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, 'apostilas');
        setBanksLoading(prev => ({ ...prev, apostilas: false }));
        setBankErrors(prev => ({ ...prev, apostilas: 'Não foi possível carregar as apostilas. Verifique a conexão e tente novamente.' }));
      });
      bankUnsubsRef.current.apostilas = unsub;
      unsubsRef.current.push(unsub);
      bankRetryRef.current.apostilas = () => {
        bankUnsubsRef.current.apostilas?.();
        subscribe();
      };
    };
    subscribe();
  };

  // Compartilhamento: planejamentos que outras professoras compartilharam
  // comigo. Hidrata os dias como a escuta dos próprios planejamentos, mas
  // sem rascunhos locais nem recuperação — é só leitura.
  const subscribeSharedPlannings = (uid: string) => {
    const sharedQuery = query(collection(db, 'plannings'), where('sharedWith', 'array-contains', uid));
    const unsub = onSnapshot(sharedQuery, async (snapshot) => {
      const loaded: WeeklyPlanning[] = [];
      await Promise.all(snapshot.docs.map(async (docSnap) => {
        const root = docSnap.data() as WeeklyPlanning & { storageFormat?: string };
        if (root.storageFormat === 'fragmented') {
          const daySnapshot = await getDocs(collection(docSnap.ref, 'days'));
          const days = Object.fromEntries(daySnapshot.docs.map(day => [day.id, day.data()]));
          loaded.push({ ...root, id: docSnap.id, days, updatedAt: toIsoString(root.updatedAt) || root.updatedAt, createdAt: toIsoString(root.createdAt) || root.createdAt } as WeeklyPlanning);
        } else {
          loaded.push({ id: docSnap.id, ...root, updatedAt: toIsoString(root.updatedAt) || root.updatedAt, createdAt: toIsoString(root.createdAt) || root.createdAt } as WeeklyPlanning);
        }
      }));
      loaded.sort((a, b) => {
        const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
        const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
        return timeB - timeA;
      });
      setSharedPlannings(loaded);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'plannings/shared');
    });
    unsubsRef.current.push(unsub);
  };

  // A4: recomputes which plannings have a local draft newer than the
  // confirmed remote revision.
  const refreshPendingSync = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setPendingSyncIds([]);
      return;
    }
    const drafts = await listPlanningDrafts(uid).catch(() => [] as PlanningDraft[]);
    const pending = drafts
      .filter(draft => draft.localVersion > (planningsRef.current.find(p => p.id === draft.planningId)?.remoteRevision ?? -1))
      .map(draft => draft.planningId);
    setPendingSyncIds(pending);
  };

  // M7: remote write for one bank document. The item stays visible locally
  // either way; on failure it is registered as pending (banner + retry)
  // instead of pretending it was saved.
  const saveBankDoc = async (collectionName: string, item: { id: string }, label: string) => {
    try {
      await setDoc(doc(db, collectionName, item.id), cleanForFirestore(item), { merge: true });
      setPendingBankOps(prev => prev.filter(p => p.key !== `save:${collectionName}:${item.id}`));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${item.id}`);
      setPendingBankOps(prev => {
        const op = { key: `save:${collectionName}:${item.id}`, collection: collectionName, label, kind: 'save' as const, item };
        return prev.some(p => p.key === op.key) ? prev : [...prev, op];
      });
    }
  };

  const deleteBankDoc = async (collectionName: string, id: string, label: string, restore: () => void) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
      setPendingBankOps(prev => prev.filter(p => p.key !== `delete:${collectionName}:${id}`));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `${collectionName}/${id}`);
      restore();
      setPendingBankOps(prev => {
        const op = { key: `delete:${collectionName}:${id}`, collection: collectionName, label, kind: 'delete' as const, id };
        return prev.some(p => p.key === op.key) ? prev : [...prev, op];
      });
    }
  };

  const retryPendingBankOps = async () => {
    const ops = [...pendingBankOps];
    for (const op of ops) {
      try {
        if (op.kind === 'save' && op.item) {
          await setDoc(doc(db, op.collection, (op.item as { id: string }).id), cleanForFirestore(op.item), { merge: true });
        } else if (op.kind === 'delete' && op.id) {
          await deleteDoc(doc(db, op.collection, op.id));
        } else {
          continue;
        }
        setPendingBankOps(prev => prev.filter(p => p.key !== op.key));
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `${op.collection}/${op.id || ''}`);
      }
    }
  };

  // C4: the user chose "Manter a da nuvem" — load the server version as the
  // current planning and align the local draft with it.
  const handleAcceptRemotePlanning = async (remote: WeeklyPlanning) => {
    const uid = auth.currentUser?.uid || user?.uid;
    if (!uid) return;
    dirtyPlanningIdsRef.current.delete(remote.id);
    localVersionsRef.current.set(
      remote.id,
      Math.max(localVersionsRef.current.get(remote.id) || 0, remote.localVersion || 0, remote.remoteRevision || 0),
    );
    currentPlanningRef.current = remote;
    setCurrentPlanning(remote);
    setPlannings(prev => (prev.some(p => p.id === remote.id)
      ? prev.map(p => (p.id === remote.id ? remote : p))
      : [remote, ...prev]));
    await savePlanningDraft({
      key: `${uid}:${remote.id}`,
      userId: uid,
      planningId: remote.id,
      planning: remote,
      updatedAt: remote.updatedAt,
      localVersion: remote.localVersion || 0,
      remoteRevision: remote.remoteRevision,
    }).catch(() => undefined);
    setPersistenceState('saved');
    setPersistenceMessage('Versão da nuvem carregada.');
    void refreshPendingSync();
  };

  // Firebase Auth Listener & Real-time Firestore Sync
  useEffect(() => {
    // O resultado de um login com Google por redirect é consumido uma única
    // vez pelo LoginGate (quando o usuário está deslogado). Não chamar aqui:
    // duas chamadas concorrentes ao getRedirectResult disputam o resultado.
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      // Clear previous Firestore subscriptions
      unsubsRef.current.forEach(u => u());
      unsubsRef.current = [];

      if (firebaseUser) {
        const uProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || 'Professor(a)',
          photoURL: firebaseUser.photoURL || undefined,
          isAnonymous: firebaseUser.isAnonymous
        };
        setUser(uProfile);
        setEmailVerified(firebaseUser.emailVerified);

        // Cadastro fechado: garante o perfil em users/{uid} (conta nova
        // nasce pendente; conta antiga nasce aprovada; admin nasce admin).
        // Sem aprovação (ou sem e-mail verificado) NADA do app é assinado:
        // nem planejamentos, nem bancos, nem IA — só a tela de aguardando.
        // Falha ao verificar o perfil trava o acesso (fail-closed): a
        // pessoa vê a tela de aguardando e pode tentar de novo.
        const profile = await ensureAccessProfile(firebaseUser).catch((e) => {
          console.warn('Não foi possível verificar o perfil de acesso:', e);
          return null;
        });
        if (!profile) {
          setAccessProfile({
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'Professor(a)',
            photoURL: firebaseUser.photoURL || undefined,
            role: 'teacher',
            status: 'pending',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          setAuthLoading(false);
          return;
        }
        setAccessProfile(profile);
        if (profile.status !== 'approved' || !firebaseUser.emailVerified) {
          // Acompanha o pedido em tempo real: quando o admin aprovar, a
          // tela recarrega sozinha e o app abre.
          const unsubAccess = onSnapshot(doc(db, 'users', firebaseUser.uid), (snap) => {
            if (!snap.exists()) return;
            const data = snap.data() as AccessProfile;
            setAccessProfile(data);
            if (data.status === 'approved') {
              window.location.reload();
            }
          }, () => undefined);
          unsubsRef.current.push(unsubAccess);
          setAuthLoading(false);
          return;
        }

        // Restore M4 backups and per-user preferences before listening.
        await restoreDraftBackups(firebaseUser.uid);
        try {
          const dismissed = JSON.parse(localStorage.getItem(`dismissed-recovery:${firebaseUser.uid}`) || '[]');
          if (Array.isArray(dismissed)) dismissed.forEach(id => dismissedRecoveryDraftIdsRef.current.add(id));
        } catch {
          // Corrupt preference — the banner simply shows again.
        }
        setHideSamples(localStorage.getItem(`hide-samples:${firebaseUser.uid}`) === '1');

        // A1: seed the example banks once, on first entry (no-op for existing users).
        await seedSamplesIfNeeded(firebaseUser.uid);

        // 1. Subscribe to User Settings in Firestore
        try {
          const subscribeSettings = () => {
            const unsubSettings = onSnapshot(doc(db, 'settings', firebaseUser.uid), (docSnap) => {
              if (docSnap.exists()) {
                const fetched = docSnap.data() as SchoolSettings;
                setSettings(fetched);
                localStorage.setItem('schoolSettings', JSON.stringify(fetched));
              }
              setBankErrors(prev => {
                if (!prev.settings) return prev;
                const next = { ...prev };
                delete next.settings;
                return next;
              });
            }, (err) => {
              handleFirestoreError(err, OperationType.GET, `settings/${firebaseUser.uid}`);
              setBankErrors(prev => ({ ...prev, settings: 'Não foi possível carregar as configurações. Verifique a conexão e tente novamente.' }));
            });
            bankUnsubsRef.current.settings = unsubSettings;
            unsubsRef.current.push(unsubSettings);
            bankRetryRef.current.settings = () => {
              bankUnsubsRef.current.settings?.();
              subscribeSettings();
            };
          };
          subscribeSettings();
        } catch (e) {
          console.warn("Error attaching settings snapshot listener:", e);
        }

        // 2. Subscribe to User Plannings in Firestore
        try {
          const subscribePlannings = () => {
            const planningsQuery = query(collection(db, 'plannings'), where('userId', '==', firebaseUser.uid));
            setPlanningsLoading(true);
            const unsubPlannings = onSnapshot(planningsQuery, async (snapshot) => {
              setPlanningsLoading(false);
              const loadedPlannings: WeeklyPlanning[] = [];
              await Promise.all(snapshot.docs.map(async (docSnap) => {
                const root = docSnap.data() as WeeklyPlanning & { storageFormat?: string };
                // Legacy records retain `days` in the root. New records hydrate the
                // same in-memory WeeklyPlanning from five day documents.
                if (root.storageFormat === 'fragmented') {
                  const daySnapshot = await getDocs(collection(docSnap.ref, 'days'));
                  const days = Object.fromEntries(daySnapshot.docs.map(day => [day.id, day.data()]));
                  loadedPlannings.push({ ...root, id: docSnap.id, days, updatedAt: toIsoString(root.updatedAt) || root.updatedAt, createdAt: toIsoString(root.createdAt) || root.createdAt } as WeeklyPlanning);
                } else {
                  loadedPlannings.push({ id: docSnap.id, ...root, updatedAt: toIsoString(root.updatedAt) || root.updatedAt, createdAt: toIsoString(root.createdAt) || root.createdAt } as WeeklyPlanning);
                }
              }));

              // Sort descending by updatedAt or createdAt
              loadedPlannings.sort((a, b) => {
                const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
                const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
                return timeB - timeA;
              });

              const fetchedDrafts = await listPlanningDrafts(firebaseUser.uid).catch(() => [] as PlanningDraft[]);
              // Regra "planejamento vazio não fica salvo": rascunhos de
              // planejamentos novos e vazios (sem cópia na nuvem) são
              // descartados — inclusive os guardados por versões antigas
              // do app — e nunca mais ressuscitam na recuperação nem
              // viram o planejamento atual. Rascunhos de planejamentos
              // já salvos não são tocados, mesmo vazios.
              const emptyUnsavedDrafts = fetchedDrafts.filter(draft =>
                !loadedPlannings.some(planning => planning.id === draft.planningId) &&
                isPlanningEmpty(draft.planning),
              );
              const localDrafts = fetchedDrafts.filter(draft => !emptyUnsavedDrafts.includes(draft));
              emptyUnsavedDrafts.forEach(draft => {
                void removePlanningDraft(firebaseUser.uid, draft.planningId).catch(() => undefined);
                try { localStorage.removeItem(`draft-backup:${firebaseUser.uid}:${draft.planningId}`); } catch { /* ignore */ }
              });
              [...loadedPlannings, ...localDrafts.map(draft => draft.planning)].forEach(planning => {
                localVersionsRef.current.set(
                  planning.id,
                  Math.max(localVersionsRef.current.get(planning.id) || 0, planning.localVersion || 0),
                );
              });
              // M2: recovery is decided by VERSION only (localVersion vs
              // remoteRevision) — never by comparing clocks across devices.
              const recoverable = localDrafts.find(draft => {
                const remote = loadedPlannings.find(planning => planning.id === draft.planningId);
                if (!remote) return true;
                return draft.localVersion > (remote.remoteRevision || 0);
              });
              if (recoverable && !dismissedRecoveryDraftIdsRef.current.has(recoverable.planningId)) {
                setRecoveryDraft(prev => prev || recoverable);
              }

              if (loadedPlannings.length > 0) {
                setPlannings(previous => {
                  const remoteById = new Map(loadedPlannings.map(planning => [planning.id, planning]));
                  const protectedLocal = previous.filter(planning => dirtyPlanningIdsRef.current.has(planning.id));
                  const protectedIds = new Set(protectedLocal.map(planning => planning.id));
                  return [
                    ...loadedPlannings.map(planning => protectedIds.has(planning.id) ? protectedLocal.find(local => local.id === planning.id)! : planning),
                    ...protectedLocal.filter(planning => !remoteById.has(planning.id)),
                  ];
                });
                setCurrentPlanning(prev => {
                  if (prev && dirtyPlanningIdsRef.current.has(prev.id)) return prev;
                  if (!prev) return loadedPlannings[0];
                  const found = loadedPlannings.find(p => p.id === prev.id);
                  return found || loadedPlannings[0];
                });
              } else {
                // A zero-result remote query must never delete or replace a local draft.
                const fresh = recoverable?.planning || createFreshPlanning(firebaseUser.uid, settings);
                setPlannings([]);
                setCurrentPlanning(prev => dirtyPlanningIdsRef.current.has(prev?.id || '') ? prev : fresh);
              }
              setBankErrors(prev => {
                if (!prev.plannings) return prev;
                const next = { ...prev };
                delete next.plannings;
                return next;
              });
              void refreshPendingSync();
            }, (err) => {
              handleFirestoreError(err, OperationType.LIST, 'plannings');
              setPlanningsLoading(false);
              setBankErrors(prev => ({ ...prev, plannings: 'Não foi possível carregar os planejamentos. Verifique a conexão e tente novamente.' }));
            });
            bankUnsubsRef.current.plannings = unsubPlannings;
            unsubsRef.current.push(unsubPlannings);
            bankRetryRef.current.plannings = () => {
              bankUnsubsRef.current.plannings?.();
              subscribePlannings();
            };
          };
          subscribePlannings();
        } catch (e) {
          console.warn("Error attaching plannings snapshot listener:", e);
        }

        // 3-7. Subscribe to the banks — C2: every bank is filtered by userId,
        // exactly like plannings already was. Samples now come from Firestore
        // (seeded once, A1), never merged in memory from SAMPLE_*.
        try {
          subscribeBank<Story>(firebaseUser.uid, 'stories', 'stories', setStories);
          subscribeBank<SavedLesson>(firebaseUser.uid, 'lessons', 'lessons', setLessons);
          subscribeBank<Song>(firebaseUser.uid, 'songs', 'songs', setSongs);
          subscribeBank<Game>(firebaseUser.uid, 'games', 'games', setGames);
          subscribeBank<BibleLesson>(firebaseUser.uid, 'bibleLessons', 'bibleLessons', setBibleLessons);
          // Compartilhamento: o que outras professoras compartilharam comigo.
          subscribeSharedBank<Story>(firebaseUser.uid, 'stories', setSharedStories);
          subscribeSharedBank<Song>(firebaseUser.uid, 'songs', setSharedSongs);
          subscribeSharedPlannings(firebaseUser.uid);
          // Banco de Apostilas (compartilhado com todas as aprovadas).
          subscribeApostilas();
        } catch (e) {
          console.warn("Error attaching bank snapshot listeners:", e);
        }

      } else {
        setUser(null);
        setAccessProfile(null);
        setEmailVerified(true);
        setPlannings([]);
        setSharedStories([]);
        setSharedSongs([]);
        setSharedPlannings([]);
        setApostilas([]);
        setCurrentPlanning(null);
        setPlanningsLoading(false);
        setBanksLoading({});
      }
      setAuthLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubsRef.current.forEach(u => u());
      unsubsRef.current = [];
    };
  }, []);

  // Tour de primeiro acesso: só para usuário aprovado (e com e-mail
  // verificado). Quem está pendente nunca chega aqui — a tela de
  // aguardando retorna antes. Roda uma vez por login (o ref evita reabrir
  // ao trocar de aba ou ao atualizar os dados).
  useEffect(() => {
    if (authLoading || !user || !accessProfile) return;
    if (accessProfile.status !== 'approved' || !emailVerified) return;
    if (tourCheckedUidRef.current === user.uid) return;
    tourCheckedUidRef.current = user.uid;
    if (!hasSeenWelcomeTour(user.uid)) {
      setTourOpen(true);
    }
  }, [authLoading, user, accessProfile, emailVerified]);

  const handleCloseTour = () => {
    const uid = auth.currentUser?.uid || user?.uid;
    if (uid) markWelcomeTourSeen(uid);
    setTourOpen(false);
  };

  // Persist every edit locally before it can be replaced by a remote snapshot.
  // Planejamento novo e vazio não gera rascunho local: ele só passa a ser
  // guardado quando tiver conteúdo de verdade (ou quando já estava salvo).
  useEffect(() => {
    if (!user?.uid || !currentPlanning) return;
    const planning = currentPlanning;
    if (isPlanningEmpty(planning) && !isPlanningPersisted(planning)) return;
    const timer = window.setTimeout(() => {
      savePlanningDraft({
        key: `${user.uid}:${planning.id}`,
        userId: user.uid,
        planningId: planning.id,
        planning,
        updatedAt: planning.updatedAt || new Date().toISOString(),
        localVersion: planning.localVersion || 0,
        remoteRevision: planning.remoteRevision,
      }).catch(error => console.warn('Não foi possível gravar o rascunho local:', error));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [currentPlanning, user?.uid]);

  // C4: transactional save with optimistic concurrency. The server revision
  // (remoteRevision) is checked inside the transaction BEFORE any write; if
  // another device saved a newer revision meanwhile, the transaction aborts
  // and a PlanningConflictError carries the server version for the
  // resolution screen — nobody's work is silently overwritten. updatedAt
  // comes from the server clock (serverTimestamp), never the device clock.
  const persistPlanningRemotely = async (planning: WeeklyPlanning, activeUid: string, force = false) => {
    const version = planning.localVersion || 0;
    const rootData = {
      ...planningMetadata(planning),
      userId: activeUid,
      storageFormat: 'fragmented' as const,
      remoteRevision: version,
      schemaVersion: 2,
    };
    assertPayloadIsSafe({ ...rootData, updatedAt: new Date().toISOString() }, 'Os metadados do planejamento');
    const docRef = doc(db, 'plannings', planning.id);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists()) {
        const serverData = snap.data() as WeeklyPlanning & { remoteRevision?: number };
        const serverRevision = serverData.remoteRevision;
        const baseRevision = planning.remoteRevision;
        if (!force && typeof serverRevision === 'number' && typeof baseRevision === 'number' && serverRevision !== baseRevision) {
          const daySnaps = await Promise.all(DAY_DOC_IDS.map(dayId => tx.get(doc(docRef, 'days', dayId))));
          const days = Object.fromEntries(daySnaps.filter(daySnap => daySnap.exists()).map(daySnap => [daySnap.id, daySnap.data()]));
          const remote: WeeklyPlanning = {
            ...(serverData as WeeklyPlanning),
            id: snap.id,
            days: { ...planning.days, ...days } as WeeklyPlanning['days'],
            updatedAt: toIsoString(serverData.updatedAt) || planning.updatedAt,
          };
          throw new PlanningConflictError({ local: planning, remote });
        }
      }
      // Sentinels (serverTimestamp / deleteField) must reach Firestore intact,
      // so they are added AFTER the JSON round-trip in cleanForFirestore.
      const cleanedRoot = cleanForFirestore(rootData);
      tx.set(docRef, { ...cleanedRoot, updatedAt: serverTimestamp(), days: deleteField() }, { merge: true });
      for (const [dayId, day] of Object.entries(planning.days)) {
        assertPayloadIsSafe(day, `O dia ${dayId}`);
        tx.set(doc(docRef, 'days', dayId), { ...cleanForFirestore({ ...day, localVersion: version }), updatedAt: serverTimestamp() }, { merge: true });
      }
      return { ...planning, userId: activeUid, updatedAt: new Date().toISOString(), storageFormat: 'fragmented' as const, remoteRevision: version };
    });
  };

  // Save Planning to Firebase. Calls for one planning are serialized so a later
  // snapshot can never race a previous full-document write.
  const handleSavePlanningFirebase = async (planningToSave: WeeklyPlanning, opts?: { force?: boolean }): Promise<PlanningSaveResult> => {
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser?.uid) {
      return { success: false, error: 'Usuário não autenticado no Firebase' };
    }

    // Regra "planejamento vazio não fica salvo": um planejamento novo e
    // vazio não é persistido na nuvem — nem o salvar explícito cria o
    // documento. Só passa a existir quando tiver conteúdo de verdade.
    // Planejamentos já salvos não passam por aqui: esvaziar um deles e
    // salvar continua gravando a versão vazia, como antes.
    if (isPlanningEmpty(planningToSave) && !isPlanningPersisted(planningToSave)) {
      return { success: false, error: 'Nada para salvar ainda — adicione uma aula ou edite a rotina para salvar o planejamento.' };
    }

    const planningWithUser: WeeklyPlanning = {
      ...planningToSave,
      userId: currentAuthUser.uid,
      updatedAt: new Date().toISOString(),
      createdAt: planningToSave.createdAt || new Date().toISOString(),
      localVersion: planningToSave.localVersion || nextLocalVersion(planningToSave),
    };

    setPersistenceState(navigator.onLine ? 'saving' : 'offline/pending');
    // Do not wait for debounce: manual Save is never allowed to outrun draft safety.
    try {
      await savePlanningDraft({ key: `${currentAuthUser.uid}:${planningWithUser.id}`, userId: currentAuthUser.uid, planningId: planningWithUser.id, planning: planningWithUser, updatedAt: planningWithUser.updatedAt, localVersion: planningWithUser.localVersion || 0, remoteRevision: planningWithUser.remoteRevision });
      if (!navigator.onLine) {
        const message = 'Sem conexão: o rascunho foi salvo neste dispositivo e ficará pendente.';
        setPersistenceState('offline/pending');
        setPersistenceMessage(message);
        void refreshPendingSync();
        return { success: false, error: message };
      }
      const previous = saveQueuesRef.current.get(planningWithUser.id) || Promise.resolve();
      const operation = previous.catch(() => undefined).then(() => persistPlanningRemotely(planningWithUser, currentAuthUser.uid, opts?.force));
      saveQueuesRef.current.set(planningWithUser.id, operation);
      const confirmed = await operation as WeeklyPlanning;

      localVersionsRef.current.set(planningWithUser.id, planningWithUser.localVersion || 0);
      setPlannings(prev => {
        const exists = prev.some(p => p.id === planningWithUser.id);
        const next = exists ? prev.map(p => {
          if (p.id !== confirmed.id) return p;
          // A newer local edit keeps its content, but must record the
          // confirmed server revision — otherwise the next save would
          // false-conflict against the revision this save just wrote.
          return (p.localVersion || 0) > (confirmed.localVersion || 0)
            ? { ...p, remoteRevision: confirmed.remoteRevision }
            : confirmed;
        }) : [confirmed, ...prev];
        return next;
      });
      const hasNewerLocalEdit = currentPlanningRef.current?.id === confirmed.id
        && (currentPlanningRef.current.localVersion || 0) > (confirmed.localVersion || 0);
      if (!hasNewerLocalEdit) {
        dirtyPlanningIdsRef.current.delete(planningWithUser.id);
        currentPlanningRef.current = confirmed;
        setCurrentPlanning(prev => prev?.id === confirmed.id ? confirmed : prev);
        await savePlanningDraft({ key: `${currentAuthUser.uid}:${confirmed.id}`, userId: currentAuthUser.uid, planningId: confirmed.id, planning: confirmed, updatedAt: confirmed.updatedAt, localVersion: confirmed.localVersion || 0, remoteRevision: confirmed.remoteRevision });
      } else {
        // Keep the newer local content, but sync the confirmed server
        // revision into it (see above — avoids a false conflict next save).
        const synced = { ...currentPlanningRef.current, remoteRevision: confirmed.remoteRevision };
        currentPlanningRef.current = synced;
        setCurrentPlanning(prev => prev?.id === confirmed.id ? synced : prev);
      }
      setPersistenceState('saved');
      setPersistenceMessage('Salvo na nuvem');
      void refreshPendingSync();

      return { success: true };
    } catch (err: any) {
      // C4: a conflict is NOT an error to swallow — the editor shows the
      // resolution screen (keep mine / keep cloud / merge).
      if (err instanceof PlanningConflictError) {
        setPersistenceState('error');
        setPersistenceMessage('O planejamento foi alterado em outro aparelho. Escolha qual versão manter.');
        return { success: false, conflict: err.conflict };
      }
      const diagnostic = friendlyPersistenceError(err);
      console.error('Planning persistence error', { planningId: planningWithUser.id, operation: 'save', code: diagnostic.code, localVersion: planningWithUser.localVersion, message: err?.message });
      handleFirestoreError(err, OperationType.WRITE, `plannings/${planningWithUser.id}`);
      setPersistenceState('error');
      setPersistenceMessage(diagnostic.message);
      void refreshPendingSync();
      return { success: false, error: diagnostic.message };
    }
  };

  // A4: retries every draft whose local version is newer than the confirmed
  // remote revision. Called when the connection returns and when the app
  // regains focus. Conflicted drafts stay pending for the user to resolve.
  const flushPendingSync = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !navigator.onLine) return;
    const drafts = await listPlanningDrafts(uid).catch(() => [] as PlanningDraft[]);
    for (const draft of drafts) {
      const remote = planningsRef.current.find(p => p.id === draft.planningId);
      if (draft.localVersion > (remote?.remoteRevision ?? -1)) {
        await handleSavePlanningFirebase(draft.planning);
      }
    }
    await refreshPendingSync();
  };

  useEffect(() => {
    flushPendingRef.current = flushPendingSync;
  });

  // Duplicate Planning
  const handleDuplicatePlanning = async (planning: WeeklyPlanning) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    // M8: the copy starts a brand-new version history — no inherited
    // localVersion/remoteRevision — and gets a collision-proof id.
    // A cópia também começa sem compartilhamento: quem duplicou decide
    // com quem compartilhar (não herda os destinatários do original).
    const duplicated: WeeklyPlanning = {
      ...planning,
      id: `planning-${crypto.randomUUID()}`,
      userId: activeUid,
      week: `${planning.week} (Cópia)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      localVersion: 0,
      remoteRevision: undefined,
      storageFormat: undefined,
      sharedWith: [],
      sharedByName: '',
    };

    await handleSavePlanningFirebase(duplicated);
    setCurrentPlanning(duplicated);
    navigateToTab('novo-planejamento');
  };

  // Delete Planning — A2: the root document AND the five day subdocuments
  // are deleted in one batch, and the local draft is removed too. The item
  // only leaves the UI after the remote delete succeeds; on failure the
  // planning stays in the list and the user is told to retry.
  const handleDeletePlanning = async (id: string): Promise<boolean> => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return false;

    if (auth.currentUser && db) {
      try {
        const docRef = doc(db, 'plannings', id);
        const batch = writeBatch(db);
        batch.delete(docRef);
        for (const dayId of DAY_DOC_IDS) {
          batch.delete(doc(docRef, 'days', dayId));
        }
        await batch.commit();
        await removePlanningDraft(activeUid, id).catch(() => undefined);
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `plannings/${id}`);
        setAppNotice('Não foi possível excluir o planejamento. Ele foi mantido na lista — verifique a conexão e tente novamente.');
        return false;
      }
    }

    const updated = (planningsRef.current || []).filter(p => p && p.id !== id);
    setPlannings(updated);

    if (currentPlanningRef.current?.id === id) {
      if (updated.length > 0) {
        setCurrentPlanning(updated[0]);
      } else {
        const fresh = createFreshPlanning(activeUid, settings);
        setPlannings([]);
        setCurrentPlanning(fresh);
      }
    }
    return true;
  };

  // Save / Update Story to Story Bank
  const handleSaveStory = async (storyToSave: Story) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const storyWithUser: Story = {
      ...storyToSave,
      userId: activeUid,
      createdAt: storyToSave.createdAt || new Date().toISOString()
    };

    setStories(prev => {
      const currentList = prev || [];
      const exists = currentList.some(x => x && x.id === storyWithUser.id);
      return exists
        ? currentList.map(x => x && x.id === storyWithUser.id ? storyWithUser : x)
        : [storyWithUser, ...currentList];
    });

    if (db && auth.currentUser) {
      await saveBankDoc('stories', storyWithUser, storyWithUser.title);
    }
  };

  // Delete Story from Story Bank — the item only stays deleted if the
  // remote delete succeeds; otherwise it is restored and marked pending.
  const handleDeleteStory = async (id: string) => {
    const target = stories.find(s => s.id === id);
    setStories(prev => (prev || []).filter(s => s && s.id !== id));

    if (auth.currentUser && db) {
      await deleteBankDoc('stories', id, target?.title || 'História', () => {
        if (target) setStories(prev => (prev || []).some(s => s.id === id) ? prev : [...prev, target]);
      });
    }
  };

  // Save / Update Lesson to Lesson Bank
  const handleSaveLesson = async (lessonToSave: SavedLesson) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const lessonWithUser: SavedLesson = {
      ...lessonToSave,
      userId: activeUid,
      createdAt: lessonToSave.createdAt || new Date().toISOString()
    };

    setLessons(prev => {
      const currentList = prev || [];
      const exists = currentList.some(x => x && x.id === lessonWithUser.id);
      return exists
        ? currentList.map(x => x && x.id === lessonWithUser.id ? lessonWithUser : x)
        : [lessonWithUser, ...currentList];
    });

    if (db && auth.currentUser) {
      await saveBankDoc('lessons', lessonWithUser, lessonWithUser.name);
    }
  };

  // Delete Lesson from Lesson Bank
  const handleDeleteLesson = async (id: string) => {
    const target = lessons.find(l => l.id === id);
    setLessons(prev => (prev || []).filter(l => l && l.id !== id));

    if (auth.currentUser && db) {
      await deleteBankDoc('lessons', id, target?.name || 'Aula', () => {
        if (target) setLessons(prev => (prev || []).some(l => l.id === id) ? prev : [...prev, target]);
      });
    }
  };

  // Toggle Favorite Lesson
  const handleToggleFavoriteLesson = async (id: string) => {
    const target = lessons.find(l => l.id === id);
    if (!target) return;
    const updated = { ...target, isFavorite: !target.isFavorite };
    await handleSaveLesson(updated);
  };

  // Save / Update Song to Song Bank
  const handleSaveSong = async (songToSave: Song) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const songWithUser: Song = {
      ...songToSave,
      userId: activeUid,
      createdAt: songToSave.createdAt || new Date().toISOString()
    };

    setSongs(prev => {
      const currentList = prev || [];
      const exists = currentList.some(x => x && x.id === songWithUser.id);
      return exists
        ? currentList.map(x => x && x.id === songWithUser.id ? songWithUser : x)
        : [songWithUser, ...currentList];
    });

    if (db && auth.currentUser) {
      await saveBankDoc('songs', songWithUser, songWithUser.name);
    }
  };

  // Delete Song from Song Bank
  const handleDeleteSong = async (id: string) => {
    const target = songs.find(s => s.id === id);
    setSongs(prev => (prev || []).filter(s => s && s.id !== id));

    if (auth.currentUser && db) {
      await deleteBankDoc('songs', id, target?.name || 'Música', () => {
        if (target) setSongs(prev => (prev || []).some(s => s.id === id) ? prev : [...prev, target]);
      });
    }
  };

  // ------------------------------------------------------------------
  // Compartilhamento entre professoras — histórias, músicas e planejamentos.
  // O item continua sendo do dono, com `sharedWith` (UIDs das destinatárias)
  // e `sharedByName`. Quem recebe é só leitura (as regras travam update e
  // delete); a cópia editável é feita com "Salvar no meu banco" / "Duplicar".
  // ------------------------------------------------------------------
  const mySharerName = () => sharerDisplayName(accessProfile?.displayName || user?.displayName || '');

  const handleShareBankItem = async (collectionName: string, item: { id: string }, recipientUids: string[]) => {
    try {
      await shareDoc(collectionName, item.id, recipientUids, mySharerName());
      setAppNotice(`Compartilhado com ${recipientUids.length === 1 ? '1 professora' : `${recipientUids.length} professoras`}.`);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${collectionName}/${item.id}`);
      setAppNotice('Não foi possível compartilhar. Verifique a conexão e tente novamente.');
    }
  };

  const handleUnshareBankItem = async (collectionName: string, item: { id: string }) => {
    try {
      await unshareDoc(collectionName, item.id);
      setAppNotice('Compartilhamento removido.');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `${collectionName}/${item.id}`);
      setAppNotice('Não foi possível parar de compartilhar. Tente novamente.');
    }
  };

  const handleShareWholeBank = async (collectionName: string, items: Array<{ id: string; sharedWith?: string[] }>, recipientUids: string[]) => {
    try {
      await shareDocs(collectionName, items, recipientUids, mySharerName());
      setAppNotice(`Banco compartilhado com ${recipientUids.length === 1 ? '1 professora' : `${recipientUids.length} professoras`}.`);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, collectionName);
      setAppNotice('Não foi possível compartilhar o banco. Verifique a conexão e tente novamente.');
    }
  };

  // Cópia editável de um item recebido: id novo, dono sou eu, sem
  // compartilhamento herdado (a cópia é minha e só eu decido compartilhar).
  const handleCopySharedStory = async (story: Story) => {
    const { sharedWith: _sharedWith, sharedByName: _sharedByName, ...rest } = story;
    await handleSaveStory({ ...rest, id: `story-${crypto.randomUUID()}`, isFavorite: false, createdAt: new Date().toISOString() });
    setAppNotice('História salva no seu banco.');
  };

  const handleCopySharedSong = async (song: Song) => {
    const { sharedWith: _sharedWith, sharedByName: _sharedByName, ...rest } = song;
    await handleSaveSong({ ...rest, id: `song-${crypto.randomUUID()}`, isFavorite: false, createdAt: new Date().toISOString() });
    setAppNotice('Música salva no seu banco.');
  };

  const handleSharePlanning = async (planning: WeeklyPlanning, recipientUids: string[]) => {
    try {
      await shareDoc('plannings', planning.id, recipientUids, mySharerName());
      setAppNotice(`Planejamento compartilhado com ${recipientUids.length === 1 ? '1 professora' : `${recipientUids.length} professoras`}.`);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `plannings/${planning.id}`);
      setAppNotice('Não foi possível compartilhar o planejamento. Verifique a conexão e tente novamente.');
    }
  };

  const handleUnsharePlanning = async (planning: WeeklyPlanning) => {
    try {
      await unshareDoc('plannings', planning.id);
      setAppNotice('Compartilhamento removido.');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `plannings/${planning.id}`);
      setAppNotice('Não foi possível parar de compartilhar. Tente novamente.');
    }
  };

  // Save / Update Game to Game Bank
  const handleSaveGame = async (gameToSave: Game) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const gameWithUser: Game = {
      ...gameToSave,
      userId: activeUid,
      createdAt: gameToSave.createdAt || new Date().toISOString()
    };

    setGames(prev => {
      const currentList = prev || [];
      const exists = currentList.some(x => x && x.id === gameWithUser.id);
      return exists
        ? currentList.map(x => x && x.id === gameWithUser.id ? gameWithUser : x)
        : [gameWithUser, ...currentList];
    });

    if (db && auth.currentUser) {
      await saveBankDoc('games', gameWithUser, gameWithUser.name);
    }
  };

  // Delete Game from Game Bank
  const handleDeleteGame = async (id: string) => {
    const target = games.find(g => g.id === id);
    setGames(prev => (prev || []).filter(g => g && g.id !== id));

    if (auth.currentUser && db) {
      await deleteBankDoc('games', id, target?.name || 'Brincadeira', () => {
        if (target) setGames(prev => (prev || []).some(g => g.id === id) ? prev : [...prev, target]);
      });
    }
  };

  // Save / Update Bible Lesson to Bible Bank
  const handleSaveBibleLesson = async (bLessonToSave: BibleLesson) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const bibleWithUser: BibleLesson = {
      ...bLessonToSave,
      userId: activeUid,
      createdAt: bLessonToSave.createdAt || new Date().toISOString()
    };

    setBibleLessons(prev => {
      const currentList = prev || [];
      const exists = currentList.some(x => x && x.id === bibleWithUser.id);
      return exists
        ? currentList.map(x => x && x.id === bibleWithUser.id ? bibleWithUser : x)
        : [bibleWithUser, ...currentList];
    });

    if (db && auth.currentUser) {
      await saveBankDoc('bibleLessons', bibleWithUser, bibleWithUser.title);
    }
  };

  // Delete Bible Lesson
  const handleDeleteBibleLesson = async (id: string) => {
    const target = bibleLessons.find(b => b.id === id);
    setBibleLessons(prev => (prev || []).filter(b => b && b.id !== id));

    if (auth.currentUser && db) {
      await deleteBankDoc('bibleLessons', id, target?.title || 'Aula bíblica', () => {
        if (target) setBibleLessons(prev => (prev || []).some(b => b.id === id) ? prev : [...prev, target]);
      });
    }
  };

  // Toggle Favorite Bible Lesson
  const handleToggleFavoriteBible = async (id: string) => {
    const target = bibleLessons.find(b => b.id === id);
    if (!target) return;
    const updated = { ...target, isFavorite: !target.isFavorite };
    await handleSaveBibleLesson(updated);
  };

  // Save School Settings
  const handleSaveSettings = async (newSettings: SchoolSettings) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    const settingsWithUser = { ...newSettings, userId: activeUid || '' };
    setSettings(settingsWithUser);
    localStorage.setItem('schoolSettings', JSON.stringify(settingsWithUser));

    if (activeUid && db) {
      try {
        await setDoc(doc(db, 'settings', activeUid), cleanForFirestore(settingsWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `settings/${activeUid}`);
      }
    }

    if (currentPlanning) {
      const updated = {
        ...currentPlanning,
        schoolName: newSettings.schoolName || currentPlanning.schoolName,
        teacher: newSettings.teacherName || currentPlanning.teacher,
        className: currentPlanning.className || newSettings.defaultClass,
        period: newSettings.defaultPeriod || currentPlanning.period || 'Vespertino'
      };
      setCurrentPlanning(updated);
      setPlannings(prev => prev.map(p => p.id === updated.id ? updated : p));
    }
  };

  // Item 3: guarda de "Novo Planejamento" — o editor avisa se há edição
  // suja (handleEditorDirtyChange) e, nesse caso, o App pede ao editor
  // para abrir o modal "Alterações Não Salvas!" em vez de trocar o
  // planejamento na hora.
  const editorDirtyRef = useRef(false);
  const handleEditorDirtyChange = useCallback((dirty: boolean) => {
    editorDirtyRef.current = dirty;
  }, []);
  const [newPlanningGuardRequest, setNewPlanningGuardRequest] = useState<{ id: number } | null>(null);
  const handleNewPlanningGuardConsumed = useCallback(() => {
    setNewPlanningGuardRequest(null);
  }, []);

  // New Fresh Planning Creation with pre-filled routines and schedules (13:00 to 17:15)
  const createNewPlanningNow = useCallback(() => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;
    const newPlanning = createFreshPlanning(activeUid, settings);

    // Set active draft without adding to saved plannings until explicitly saved
    setCurrentPlanning(newPlanning);
    navigateToTab('novo-planejamento');
  }, [user?.uid, settings, navigateToTab]);

  const handleCreateNewPlanning = () => {
    if (activeTabRef.current === 'novo-planejamento' && editorDirtyRef.current) {
      setNewPlanningGuardRequest({ id: Date.now() });
      return;
    }
    createNewPlanningNow();
  };

  // Banco de Apostilas: salva a apostila subida pelo admin no banco
  // compartilhado (o documento; o arquivo já subiu para o Cloudinary).
  const handleSaveApostila = async (apostila: Apostila) => {
    setApostilas(prev => {
      const exists = (prev || []).some(a => a && a.id === apostila.id);
      const next = exists
        ? prev.map(a => (a.id === apostila.id ? apostila : a))
        : [apostila, ...prev];
      return [...next].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    });
    if (db && auth.currentUser) {
      await saveBankDoc('apostilas', apostila, apostila.name);
    }
  };

  // Exclui a apostila: primeiro o arquivo no Cloudinary (best-effort, via
  // servidor), depois o documento. Se a exclusão remota falhar, o item
  // volta para a lista (mesmo padrão dos outros bancos).
  const handleDeleteApostila = async (apostila: Apostila) => {
    const target = apostilas.find(a => a.id === apostila.id);
    setApostilas(prev => (prev || []).filter(a => a && a.id !== apostila.id));
    if (auth.currentUser && db) {
      const fileDeleted = await deleteApostilaFile(apostila.publicId);
      if (!fileDeleted) {
        setAppNotice('A apostila foi removida do banco, mas o arquivo pode ter ficado no Cloudinary. O administrador pode apagá-lo por lá.');
      }
      await deleteBankDoc('apostilas', apostila.id, apostila.name, () => {
        if (target) setApostilas(prev => (prev || []).some(a => a.id === apostila.id) ? prev : [...prev, target]);
      });
    }
  };

  // Aplica uma mudança versionada ao planejamento atual (mesmo padrão do
  // onChangePlanning do editor): bump de localVersion, marca sujo e atualiza
  // a lista — o save continua sendo feito pelo editor.
  const applyPlanningUpdate = (updated: WeeklyPlanning) => {
    const versioned = {
      ...updated,
      localVersion: nextLocalVersion(updated),
      updatedAt: new Date().toISOString(),
    };
    dirtyPlanningIdsRef.current.add(versioned.id);
    currentPlanningRef.current = versioned;
    setCurrentPlanning(versioned);
    setPlannings(prev => prev.map(p => p.id === versioned.id ? versioned : p));
  };

  // "Usar no planejamento": vincula a apostila ao planejamento em edição
  // (se houver um aberto ou com edição suja, para não descartar nada) ou
  // cria um planejamento novo já com a apostila vinculada.
  const handleUseApostilaInPlanning = (apostila: Apostila) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;
    if (currentPlanning && (activeTabRef.current === 'novo-planejamento' || editorDirtyRef.current)) {
      applyPlanningUpdate({ ...currentPlanning, apostilaId: apostila.id, apostilaName: apostila.name });
      navigateToTab('novo-planejamento');
      return;
    }
    const fresh = createFreshPlanning(activeUid, settings);
    const withApostila: WeeklyPlanning = { ...fresh, apostilaId: apostila.id, apostilaName: apostila.name };
    currentPlanningRef.current = withApostila;
    setCurrentPlanning(withApostila);
    navigateToTab('novo-planejamento');
  };

  // Desvincula a apostila do planejamento em edição.
  const handleUnlinkApostila = () => {
    if (!currentPlanning?.apostilaId) return;
    const next = { ...currentPlanning };
    delete next.apostilaId;
    delete next.apostilaName;
    applyPlanningUpdate(next);
  };

  // Discard local unsaved draft changes
  const handleDiscardChanges = () => {
    if (!currentPlanning) return;
    const saved = plannings.find(p => p.id === currentPlanning.id);
    if (saved) {
      dirtyPlanningIdsRef.current.delete(currentPlanning.id);
      setCurrentPlanning(saved);
    } else if (plannings.length > 0) {
      setCurrentPlanning(plannings[0]);
    }
  };

  const handleRecoverDraft = () => {
    if (!recoveryDraft) return;
    const recovered = recoveryDraft.planning;
    dirtyPlanningIdsRef.current.add(recovered.id);
    localVersionsRef.current.set(recovered.id, Math.max(localVersionsRef.current.get(recovered.id) || 0, recovered.localVersion || 0));
    currentPlanningRef.current = recovered;
    setCurrentPlanning(recovered);
    setPlannings(previous => {
      const exists = previous.some(planning => planning.id === recovered.id);
      return exists ? previous.map(planning => planning.id === recovered.id ? recovered : planning) : [recovered, ...previous];
    });
    setRecoveryDraft(null);
    setPersistenceState('offline/pending');
    setPersistenceMessage('Rascunho local recuperado. Salve quando estiver pronto para sincronizar.');
    navigateToTab('novo-planejamento');
  };

  const handleDismissRecoveryDraft = () => {
    if (!recoveryDraft) return;
    dismissedRecoveryDraftIdsRef.current.add(recoveryDraft.planningId);
    try {
      const key = `dismissed-recovery:${auth.currentUser?.uid || ''}`;
      const prev = JSON.parse(localStorage.getItem(key) || '[]');
      localStorage.setItem(key, JSON.stringify([...new Set([...(Array.isArray(prev) ? prev : []), recoveryDraft.planningId])]));
    } catch {
      // Non-critical preference; the in-memory dismissal still applies.
    }
    setRecoveryDraft(null);
  };

  // Item 12a: centro de avisos — consolida os banners que ficavam
  // empilhados acima do conteúdo (rascunho, erros de carga, pendências de
  // sincronização e aviso genérico) num único indicador expansível, sem
  // perder nenhuma informação nem ação. A faixa de offline continua
  // separada: é um indicador de status, não um aviso descartável.
  // (Definido antes dos early returns: contém um useEffect.)
  type NoticeAction = { label: string; onClick: () => void; primary?: boolean };
  type Notice = { id: string; tone: 'amber' | 'red'; title: string; body: string; actions: NoticeAction[] };
  const notices: Notice[] = [
    ...(recoveryDraft ? [{
      id: 'recovery-draft',
      tone: 'amber' as const,
      title: 'Encontramos um rascunho local mais recente',
      body: 'Ele foi preservado neste dispositivo e ainda não substituiu o planejamento salvo na nuvem.',
      actions: [
        { label: 'Recuperar rascunho', onClick: handleRecoverDraft, primary: true },
        { label: 'Continuar com a nuvem', onClick: handleDismissRecoveryDraft },
      ],
    }] : []),
    ...Object.entries(bankErrors).map(([key, message]) => ({
      id: `bank-error-${key}`,
      tone: 'red' as const,
      title: 'Não foi possível carregar seus dados',
      body: message,
      actions: [{ label: 'Tentar novamente', onClick: () => bankRetryRef.current[key]?.(), primary: true }],
    })),
    ...(pendingSyncIds.length > 0 ? [{
      id: 'pending-sync',
      tone: 'amber' as const,
      title: pendingSyncIds.length === 1 ? '1 planejamento pendente de sincronização' : `${pendingSyncIds.length} planejamentos pendentes de sincronização`,
      body: 'As alterações estão salvas neste dispositivo e serão enviadas quando a conexão permitir.',
      actions: [{ label: 'Sincronizar agora', onClick: () => void flushPendingRef.current(), primary: true }],
    }] : []),
    ...(pendingBankOps.length > 0 ? [{
      id: 'pending-bank-ops',
      tone: 'amber' as const,
      title: 'Itens pendentes de sincronização',
      body: `Não foi possível sincronizar: ${pendingBankOps.map(op => op.label).join(', ')}. Eles continuam visíveis neste dispositivo.`,
      actions: [{ label: 'Tentar novamente', onClick: () => void retryPendingBankOps(), primary: true }],
    }] : []),
    ...(appNotice ? [{
      id: 'app-notice',
      tone: 'red' as const,
      title: 'Aviso',
      body: appNotice,
      actions: [{ label: 'Descartar', onClick: () => setAppNotice(null) }],
    }] : []),
  ];

  // Abre o centro de avisos sozinho quando o primeiro aviso surge, para
  // nada importante passar despercebido; depois disso, quem controla é a
  // professora (o sino mostra a contagem).
  const prevNoticeCountRef = useRef(0);
  useEffect(() => {
    if (prevNoticeCountRef.current === 0 && notices.length > 0) setNoticesOpen(true);
    prevNoticeCountRef.current = notices.length;
  }, [notices.length]);

  // Margem esquerda dos avisos acompanha a largura da sidebar no desktop.
  const bannerMarginClass = sidebarCollapsed ? 'lg:ml-24 lg:mr-8' : 'lg:ml-72 lg:mr-8';

  // Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 animate-pulse mb-4">
          <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        </div>
        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 animate-pulse">
          Carregando sistema de planejamentos...
        </p>
      </div>
    );
  }

  // Mandatory Login Gate if user is not authenticated
  if (!user) {
    return (
      <LoginGate 
        darkMode={darkMode} 
        setDarkMode={setDarkMode} 
      />
    );
  }

  // Cadastro fechado: sem aprovação do admin (ou sem e-mail verificado),
  // mostra só a tela de aguardando — nenhum dado do app é carregado.
  if (accessBlocked && accessProfile) {
    return (
      <AccessPending
        userEmail={user.email}
        userName={user.displayName || 'Professor(a)'}
        status={accessProfile.status}
        emailVerified={emailVerified}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors selection:bg-blue-500 selection:text-white">
      
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-amber-500 text-amber-950 font-extrabold text-xs px-4 py-2 text-center flex items-center justify-center gap-2 shadow-md animate-in fade-in sticky top-0 z-40">
          <WifiOff className="w-4 h-4 flex-shrink-0" />
          <span>Você está navegando no modo offline. Seus dados e planejamentos salvos continuam acessíveis.</span>
        </div>
      )}

      {/* Item 12a: centro de avisos — um indicador com lista expansível no
          lugar dos banners empilhados. Toda a informação e as ações de cada
          aviso continuam aqui; a faixa de offline segue separada acima. */}
      {notices.length > 0 && (
        <div className={`mx-4 mt-4 rounded-2xl border shadow-sm ${bannerMarginClass} ${notices.some(n => n.tone === 'red') ? 'border-red-200 bg-red-50/60' : 'border-amber-200 bg-amber-50/60'}`}>
          <button
            type="button"
            onClick={() => setNoticesOpen(prev => !prev)}
            aria-expanded={noticesOpen}
            className="flex w-full items-center justify-between gap-3 p-4 text-left"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="relative flex items-center justify-center">
                <Bell className="w-5 h-5 text-slate-700" />
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-extrabold text-white">
                  {notices.length}
                </span>
              </span>
              {notices.length === 1 ? 'Você tem 1 aviso' : `Você tem ${notices.length} avisos`}
            </span>
            <ChevronDown className={`w-5 h-5 shrink-0 text-slate-500 transition-transform ${noticesOpen ? 'rotate-180' : ''}`} />
          </button>
          {noticesOpen && (
            <div className="divide-y divide-slate-200/70 border-t border-slate-200/70">
              {notices.map((notice) => (
                <div key={notice.id} className="flex items-start gap-3 p-4 text-sm">
                  <AlertTriangle className={`mt-0.5 w-5 h-5 shrink-0 ${notice.tone === 'red' ? 'text-red-600' : 'text-amber-600'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{notice.title}</p>
                    <p className="mt-1 text-slate-700">{notice.body}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {notice.actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          onClick={action.onClick}
                          className={action.primary
                            ? `rounded-xl px-3 py-2 text-xs font-bold text-white hover:opacity-90 ${notice.tone === 'red' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'}`
                            : 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100'}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        user={user}
        isAdmin={isAdmin}
        settings={settings}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={() => signOut(auth)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAiAssistant={() => setAiAssistantOpen(true)}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        installPrompt={installPrompt}
        onInstallPwa={handleInstallPwa}
        onNewPlanning={handleCreateNewPlanning}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={toggleSidebarCollapsed}
      />

      {/* Main App Canvas — item 1 (parcial): teto sobe de 1280px para 1600px;
          item 2: o padding acompanha a sidebar recolhida (lg:pl-16). */}
      <main className={`w-full min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] mx-auto ${sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'}`}>
        {activeTab === 'dashboard' && (
          <Dashboard
            setActiveTab={navigateToTab}
            plannings={plannings}
            lessons={realLessons}
            stories={realStories}
            songs={realSongs}
            games={realGames}
            bibleLessons={realBibleLessons}
            settings={settings}
            onOpenAiAssistant={() => setAiAssistantOpen(true)}
            onOpenSettings={() => setSettingsModalOpen(true)}
            onSelectPlanning={(p) => {
              setCurrentPlanning(p);
              navigateToTab('novo-planejamento');
            }}
            onNewPlanning={handleCreateNewPlanning}
            pendingSyncCount={pendingSyncIds.length}
            hasRecoveryDraft={!!recoveryDraft}
            pendingAccessCount={pendingAccessCount}
            isAdmin={isAdmin}
            onSyncNow={() => void flushPendingRef.current()}
            onShowNotices={() => {
              setNoticesOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'novo-planejamento' && (
          <PlanningErrorBoundary>
            <PlanningEditor
              currentPlanning={currentPlanning}
              onChangePlanning={(updated) => {
                const versioned = {
                  ...updated,
                  localVersion: nextLocalVersion(updated),
                  updatedAt: new Date().toISOString(),
                };
                dirtyPlanningIdsRef.current.add(versioned.id);
                currentPlanningRef.current = versioned;
                setCurrentPlanning(versioned);
                setPlannings(prev => prev.map(p => p.id === versioned.id ? versioned : p));
              }}
              onDiscardChanges={handleDiscardChanges}
              activeDayKey={activeDayKey}
              onActiveDayChange={setActiveDayKey}
              onDirtyChange={handleEditorDirtyChange}
              newPlanningGuardRequest={newPlanningGuardRequest}
              onNewPlanningGuardConsumed={handleNewPlanningGuardConsumed}
              onConfirmNewPlanning={createNewPlanningNow}
              onSaveFirebase={handleSavePlanningFirebase}
              isSavedPlanning={!!currentPlanning && (currentPlanning.remoteRevision != null || plannings.some(p => p.id === currentPlanning?.id))}
              onAcceptRemotePlanning={handleAcceptRemotePlanning}
              persistenceState={persistenceState}
              persistenceMessage={persistenceMessage}
              settings={settings}
              savedLessons={visibleLessons}
              onSaveLessonToBank={handleSaveLesson}
              stories={visibleStories}
              onSaveStoryToBank={handleSaveStory}
              bibleLessons={visibleBibleLessons}
              onClose={() => navigateToTab('planejamentos')}
              apostilas={apostilas}
              onUnlinkApostila={handleUnlinkApostila}
            />
          </PlanningErrorBoundary>
        )}

        {activeTab === 'planejamentos' && (
          <PlanningList
            plannings={[...plannings, ...sharedPlannings].sort((a, b) => {
              const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
              const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
              return timeB - timeA;
            })}
            loading={planningsLoading}
            onSelectPlanning={(p) => {
              setCurrentPlanning(p);
              navigateToTab('novo-planejamento');
            }}
            onDuplicatePlanning={handleDuplicatePlanning}
            onDeletePlanning={handleDeletePlanning}
            onNewPlanning={handleCreateNewPlanning}
            settings={settings}
            currentUserId={user?.uid}
            onSharePlanning={handleSharePlanning}
            onUnsharePlanning={handleUnsharePlanning}
          />
        )}

        {activeTab === 'banco-aulas' && (
          <LessonBank
            lessons={visibleLessons || []}
            loading={banksLoading.lessons}
            onSaveLesson={handleSaveLesson}
            onDeleteLesson={handleDeleteLesson}
            onToggleFavorite={handleToggleFavoriteLesson}
            hideSamples={hideSamples}
            onToggleHideSamples={toggleHideSamples}
          />
        )}

        {activeTab === 'banco-historias' && (
          <StoryBank
            stories={[...(visibleStories || []), ...sharedStories]}
            loading={banksLoading.stories}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
            currentUserId={user?.uid}
            onShareItem={(story, uids) => handleShareBankItem('stories', story, uids)}
            onUnshareItem={(story) => handleUnshareBankItem('stories', story)}
            onShareWholeBank={(uids) => handleShareWholeBank('stories', realStories, uids)}
            onCopyShared={handleCopySharedStory}
            hideSamples={hideSamples}
            onToggleHideSamples={toggleHideSamples}
          />
        )}

        {activeTab === 'banco-musicas' && (
          <SongBank
            songs={[...(visibleSongs || []), ...sharedSongs]}
            loading={banksLoading.songs}
            onSaveSong={handleSaveSong}
            onDeleteSong={handleDeleteSong}
            currentUserId={user?.uid}
            onShareItem={(song, uids) => handleShareBankItem('songs', song, uids)}
            onUnshareItem={(song) => handleUnshareBankItem('songs', song)}
            onShareWholeBank={(uids) => handleShareWholeBank('songs', realSongs, uids)}
            onCopyShared={handleCopySharedSong}
            hideSamples={hideSamples}
            onToggleHideSamples={toggleHideSamples}
          />
        )}

        {activeTab === 'banco-brincadeiras' && (
          <GameBank
            games={visibleGames || []}
            loading={banksLoading.games}
            onSaveGame={handleSaveGame}
            onDeleteGame={handleDeleteGame}
            hideSamples={hideSamples}
            onToggleHideSamples={toggleHideSamples}
          />
        )}

        {(activeTab === 'banco-materiais' || activeTab === 'banco-biblico') && (
          <BibleBank
            bibleLessons={visibleBibleLessons || []}
            loading={banksLoading.bibleLessons}
            onSaveBibleLesson={handleSaveBibleLesson}
            onDeleteBibleLesson={handleDeleteBibleLesson}
            onToggleFavorite={handleToggleFavoriteBible}
            hideSamples={hideSamples}
            onToggleHideSamples={toggleHideSamples}
          />
        )}

        {activeTab === 'banco-bncc' && (
          <BnccExplorer />
        )}

        {activeTab === 'banco-apostilas' && (
          <ApostilaBank
            apostilas={apostilas}
            loading={banksLoading.apostilas}
            isAdmin={isAdmin}
            onUseInPlanning={handleUseApostilaInPlanning}
            onUploadApostila={handleSaveApostila}
            onDeleteApostila={handleDeleteApostila}
          />
        )}

        {activeTab === 'gestao-acessos' && isAdmin && (
          <UserManagement />
        )}
      </main>

      {/* Global Modals */}
      <PwaReloadPrompt />
      <PwaInstallModal
        isOpen={pwaModalOpen}
        onClose={() => setPwaModalOpen(false)}
        installPrompt={installPrompt}
        onInstallNative={handleInstallPwa}
      />
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => setAuthModalOpen(false)}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onShowTour={() => {
          setSettingsModalOpen(false);
          setTourOpen(true);
        }}
      />

      <WelcomeTour
        isOpen={tourOpen}
        isAdmin={isAdmin}
        userName={user.displayName}
        onClose={handleCloseTour}
      />

      <AiAssistantModal
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
        onSaveToBank={handleSaveLesson}
        defaultClass={settings?.defaultClass || ''}
        defaultTeacher={settings?.teacherName || ''}
        onApplyPlanning={async (newPlanning) => {
          const activeUid = auth.currentUser?.uid || user?.uid;
          if (!activeUid) return;
          // RASCUNHO local: abre no editor para a professora conferir as datas
          // antes de salvar. NÃO salva sozinho na nuvem nem entra na lista de
          // planejamentos salvos (igual a um planejamento novo em branco).
          const draft = { ...newPlanning, userId: activeUid, aiDraft: true };
          dirtyPlanningIdsRef.current.add(draft.id);
          currentPlanningRef.current = draft;
          setCurrentPlanning(draft);
          navigateToTab('novo-planejamento');
          setAiAssistantOpen(false);
        }}
        onApplyLesson={async (lessonData) => {
          if (!currentPlanning) return;
          const newLesson: Lesson = {
            id: `lesson-${crypto.randomUUID()}`,
            subject: lessonData.subject || 'LINGUAGEM',
            time: '13:30 – 14:20',
            theme: lessonData.theme || lessonData.name || 'Aula Gerada por IA',
            objectives: lessonData.objectives || '',
            bnccCodes: lessonData.bnccCodes || [],
            development: lessonData.development || '',
            materials: lessonData.materials || [],
            notes: lessonData.notes || ''
          };

          // A aula cai no DIA EM EDIÇÃO (não sempre na segunda-feira).
          // Só entra no planejamento em memória (rascunho local): não salva
          // cópia no Banco de Aulas nem na nuvem — "Salvar no Banco" e
          // "Salvar" continuam sendo ações explícitas da professora.
          const dayKey = resolveAiLessonDayKey();
          const currentDayObj = currentPlanning.days[dayKey];
          const updatedDay = {
            ...currentDayObj,
            lessons: [...(currentDayObj.lessons || []), newLesson]
          };
          const updatedPlanning = {
            ...currentPlanning,
            days: {
              ...currentPlanning.days,
              [dayKey]: updatedDay
            },
            localVersion: nextLocalVersion(currentPlanning),
            updatedAt: new Date().toISOString()
          };
          dirtyPlanningIdsRef.current.add(updatedPlanning.id);
          currentPlanningRef.current = updatedPlanning;
          setCurrentPlanning(updatedPlanning);
          setPlannings(prev => prev.map(p => p.id === updatedPlanning.id ? updatedPlanning : p));
          navigateToTab('novo-planejamento');
          setAiAssistantOpen(false);
        }}
      />
    </div>
  );
}
