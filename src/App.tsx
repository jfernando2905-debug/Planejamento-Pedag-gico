import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, 
  onAuthStateChanged, 
  signOut, 
  db, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  where,
  onSnapshot,
  Unsubscribe,
  User,
  handleFirestoreError,
  cleanForFirestore,
  OperationType
} from './lib/firebase';
import { 
  WeeklyPlanning, 
  SavedLesson, 
  Lesson,
  Story, 
  Song, 
  Game, 
  SchoolSettings, 
  UserProfile,
  BibleLesson
} from './types';
import { SAMPLE_PLANNING, SAMPLE_LESSONS, SAMPLE_STORIES, SAMPLE_SONGS, SAMPLE_GAMES } from './data/sampleData';
import { SAMPLE_BIBLE_LESSONS } from './data/sampleBibleLessons';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { PlanningEditor } from './components/PlanningEditor';
import { PlanningList } from './components/PlanningList';
import { LessonBank } from './components/LessonBank';
import { StoryBank } from './components/StoryBank';
import { SongBank } from './components/SongBank';
import { GameBank } from './components/GameBank';
import { BnccExplorer } from './components/BnccExplorer';
import { BibleBank } from './components/BibleBank';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { PwaInstallModal } from './components/PwaInstallModal';
import { PwaReloadPrompt } from './components/PwaReloadPrompt';
import { LoginGate } from './components/LoginGate';
import { getWeekDates, buildDefaultRoutineForDay } from './lib/dateUtils';
import { WifiOff } from 'lucide-react';

function createFreshPlanning(userId: string, currentSettings: SchoolSettings | null): WeeklyPlanning {
  const weekData = getWeekDates();
  return {
    id: `planning-${Date.now()}`,
    userId: userId,
    schoolName: currentSettings?.schoolName || 'Escola de Educação Infantil Cristão de Curitiba',
    className: currentSettings?.defaultClass || 'KINDER 3',
    year: new Date(weekData.monday).getFullYear().toString(),
    teacher: currentSettings?.teacherName || 'Profe Camila',
    period: currentSettings?.defaultPeriod || 'Vespertino',
    week: weekData.weekLabel,
    startDate: weekData.startDateIso,
    endDate: weekData.endDateIso,
    generalTheme: 'Planejamento Semanal Pedagógico',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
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

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Data States
  const [plannings, setPlannings] = useState<WeeklyPlanning[]>([]);
  const [currentPlanning, setCurrentPlanning] = useState<WeeklyPlanning | null>(null);
  const [lessons, setLessons] = useState<SavedLesson[]>(SAMPLE_LESSONS);
  const [stories, setStories] = useState<Story[]>(SAMPLE_STORIES);
  const [songs, setSongs] = useState<Song[]>(SAMPLE_SONGS);
  const [games, setGames] = useState<Game[]>(SAMPLE_GAMES);
  const [bibleLessons, setBibleLessons] = useState<BibleLesson[]>(SAMPLE_BIBLE_LESSONS);

  const [settings, setSettings] = useState<SchoolSettings | null>({
    userId: '',
    schoolName: 'Escola de Educação Infantil Cristão de Curitiba',
    logoUrl: '',
    teacherName: 'Profe Camila',
    city: 'Curitiba',
    state: 'PR',
    phone: '(41) 99999-9999',
    defaultClass: 'KINDER 3'
  });

  // Active Unsubscribe Listeners Ref
  const unsubsRef = useRef<Unsubscribe[]>([]);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);

  // PWA Install Prompt & Network State
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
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

  // Listen for PWA Install Event & Auto-prompt on FIRST load only
  useEffect(() => {
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (navigator as any).standalone || 
      document.referrer.includes('android-app://');

    if (isStandalone) {
      return;
    }

    const hasBeenShown = localStorage.getItem('pwa_modal_shown_v1');

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
      (window as any).deferredPwaPrompt = e;
      if (!hasBeenShown) {
        setPwaModalOpen(true);
        localStorage.setItem('pwa_modal_shown_v1', 'true');
      }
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

    let timer: NodeJS.Timeout | null = null;
    if (!hasBeenShown) {
      timer = setTimeout(() => {
        if (!isStandalone) {
          setPwaModalOpen(true);
          localStorage.setItem('pwa_modal_shown_v1', 'true');
        }
      }, 1000);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (timer) clearTimeout(timer);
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

  // Firebase Auth Listener & Real-time Firestore Sync
  useEffect(() => {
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

        // 1. Subscribe to User Settings in Firestore
        try {
          const unsubSettings = onSnapshot(doc(db, 'settings', firebaseUser.uid), (docSnap) => {
            if (docSnap.exists()) {
              const fetched = docSnap.data() as SchoolSettings;
              setSettings(fetched);
              localStorage.setItem('schoolSettings', JSON.stringify(fetched));
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `settings/${firebaseUser.uid}`);
          });
          unsubsRef.current.push(unsubSettings);
        } catch (e) {
          console.warn("Error attaching settings snapshot listener:", e);
        }

        // 2. Subscribe to User Plannings in Firestore
        try {
          const planningsQuery = query(collection(db, 'plannings'), where('userId', '==', firebaseUser.uid));
          const unsubPlannings = onSnapshot(planningsQuery, (snapshot) => {
            const loadedPlannings: WeeklyPlanning[] = [];
            snapshot.forEach((docSnap) => {
              loadedPlannings.push({ id: docSnap.id, ...docSnap.data() } as WeeklyPlanning);
            });

            // Sort descending by updatedAt or createdAt
            loadedPlannings.sort((a, b) => {
              const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
              const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
              return timeB - timeA;
            });

            if (loadedPlannings.length > 0) {
              setPlannings(loadedPlannings);
              setCurrentPlanning(prev => {
                if (!prev) return loadedPlannings[0];
                const found = loadedPlannings.find(p => p.id === prev.id);
                return found || loadedPlannings[0];
              });
              localStorage.setItem('local_plannings', JSON.stringify(loadedPlannings));
            } else {
              // User has no saved plannings in Firestore: start with a clean in-memory draft
              const fresh = createFreshPlanning(firebaseUser.uid, settings);
              setPlannings([]);
              setCurrentPlanning(fresh);
              localStorage.removeItem('local_plannings');
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'plannings');
          });
          unsubsRef.current.push(unsubPlannings);
        } catch (e) {
          console.warn("Error attaching plannings snapshot listener:", e);
        }

        // 3. Subscribe to Stories Bank in Firestore
        try {
          const unsubStories = onSnapshot(collection(db, 'stories'), (snapshot) => {
            const firestoreStories: Story[] = [];
            snapshot.forEach(d => {
              firestoreStories.push({ id: d.id, ...d.data() } as Story);
            });
            const combined = [...firestoreStories];
            SAMPLE_STORIES.forEach(sample => {
              if (!combined.some(s => s.id === sample.id || s.title.toLowerCase() === sample.title.toLowerCase())) {
                combined.push(sample);
              }
            });
            setStories(combined);
            localStorage.setItem('local_stories', JSON.stringify(combined));
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'stories');
          });
          unsubsRef.current.push(unsubStories);
        } catch (e) {
          console.warn("Error attaching stories snapshot listener:", e);
        }

        // 4. Subscribe to Lessons Bank in Firestore
        try {
          const unsubLessons = onSnapshot(collection(db, 'lessons'), (snapshot) => {
            const firestoreLessons: SavedLesson[] = [];
            snapshot.forEach(d => {
              firestoreLessons.push({ id: d.id, ...d.data() } as SavedLesson);
            });
            const combined = [...firestoreLessons];
            SAMPLE_LESSONS.forEach(sample => {
              if (!combined.some(l => l.id === sample.id || l.name.toLowerCase() === sample.name.toLowerCase())) {
                combined.push(sample);
              }
            });
            setLessons(combined);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'lessons');
          });
          unsubsRef.current.push(unsubLessons);
        } catch (e) {
          console.warn("Error attaching lessons snapshot listener:", e);
        }

        // 5. Subscribe to Songs Bank in Firestore
        try {
          const unsubSongs = onSnapshot(collection(db, 'songs'), (snapshot) => {
            const firestoreSongs: Song[] = [];
            snapshot.forEach(d => {
              firestoreSongs.push({ id: d.id, ...d.data() } as Song);
            });
            const combined = [...firestoreSongs];
            SAMPLE_SONGS.forEach(sample => {
              if (!combined.some(s => s.id === sample.id || s.name.toLowerCase() === sample.name.toLowerCase())) {
                combined.push(sample);
              }
            });
            setSongs(combined);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'songs');
          });
          unsubsRef.current.push(unsubSongs);
        } catch (e) {
          console.warn("Error attaching songs snapshot listener:", e);
        }

        // 6. Subscribe to Games Bank in Firestore
        try {
          const unsubGames = onSnapshot(collection(db, 'games'), (snapshot) => {
            const firestoreGames: Game[] = [];
            snapshot.forEach(d => {
              firestoreGames.push({ id: d.id, ...d.data() } as Game);
            });
            const combined = [...firestoreGames];
            SAMPLE_GAMES.forEach(sample => {
              if (!combined.some(g => g.id === sample.id || g.name.toLowerCase() === sample.name.toLowerCase())) {
                combined.push(sample);
              }
            });
            setGames(combined);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'games');
          });
          unsubsRef.current.push(unsubGames);
        } catch (e) {
          console.warn("Error attaching games snapshot listener:", e);
        }

        // 7. Subscribe to Bible Lessons Bank in Firestore
        try {
          const unsubBible = onSnapshot(collection(db, 'bibleLessons'), (snapshot) => {
            const firestoreBibles: BibleLesson[] = [];
            snapshot.forEach(d => {
              firestoreBibles.push({ id: d.id, ...d.data() } as BibleLesson);
            });
            const combined = [...firestoreBibles];
            SAMPLE_BIBLE_LESSONS.forEach(sample => {
              if (!combined.some(b => b.id === sample.id || b.title.toLowerCase() === sample.title.toLowerCase())) {
                combined.push(sample);
              }
            });
            setBibleLessons(combined);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'bibleLessons');
          });
          unsubsRef.current.push(unsubBible);
        } catch (e) {
          console.warn("Error attaching bible snapshot listener:", e);
        }

      } else {
        setUser(null);
        setPlannings([]);
        setCurrentPlanning(null);
      }
      setAuthLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubsRef.current.forEach(u => u());
      unsubsRef.current = [];
    };
  }, []);

  // Save Planning to Firebase
  const handleSavePlanningFirebase = async (planningToSave: WeeklyPlanning): Promise<{ success: boolean; error?: string }> => {
    const currentAuthUser = auth.currentUser;
    if (!currentAuthUser?.uid) {
      return { success: false, error: 'Usuário não autenticado no Firebase' };
    }

    const planningWithUser: WeeklyPlanning = {
      ...planningToSave,
      userId: currentAuthUser.uid,
      updatedAt: new Date().toISOString(),
      createdAt: planningToSave.createdAt || new Date().toISOString()
    };

    try {
      const cleanedData = cleanForFirestore(planningWithUser);
      const docRef = doc(db, 'plannings', planningWithUser.id);
      await setDoc(docRef, cleanedData, { merge: true });

      // Update local state and cache with fresh updated list
      setPlannings(prev => {
        const exists = prev.some(p => p.id === planningWithUser.id);
        const next = exists ? prev.map(p => p.id === planningWithUser.id ? planningWithUser : p) : [planningWithUser, ...prev];
        localStorage.setItem('local_plannings', JSON.stringify(next));
        return next;
      });
      setCurrentPlanning(planningWithUser);

      return { success: true };
    } catch (err: any) {
      console.error("Firestore Save Error:", err);
      handleFirestoreError(err, OperationType.WRITE, `plannings/${planningWithUser.id}`);
      return { success: false, error: err?.message || 'Erro ao persistir no Firebase' };
    }
  };

  // Duplicate Planning
  const handleDuplicatePlanning = async (planning: WeeklyPlanning) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    const duplicated: WeeklyPlanning = {
      ...planning,
      id: `planning-${Date.now()}`,
      userId: activeUid,
      week: `${planning.week} (Cópia)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await handleSavePlanningFirebase(duplicated);
    setCurrentPlanning(duplicated);
    setActiveTab('novo-planejamento');
  };

  // Delete Planning
  const handleDeletePlanning = async (id: string) => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'plannings', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `plannings/${id}`);
      }
    }

    const updated = (plannings || []).filter(p => p && p.id !== id);
    setPlannings(updated);
    localStorage.setItem('local_plannings', JSON.stringify(updated));

    if (currentPlanning?.id === id) {
      if (updated.length > 0) {
        setCurrentPlanning(updated[0]);
      } else {
        const fresh = createFreshPlanning(activeUid, settings);
        setPlannings([]);
        setCurrentPlanning(fresh);
      }
    }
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
      const updated = exists
        ? currentList.map(x => x && x.id === storyWithUser.id ? storyWithUser : x)
        : [storyWithUser, ...currentList];
      localStorage.setItem('local_stories', JSON.stringify(updated));
      return updated;
    });

    if (db && auth.currentUser) {
      try {
        const docRef = doc(db, 'stories', storyWithUser.id);
        await setDoc(docRef, cleanForFirestore(storyWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `stories/${storyWithUser.id}`);
      }
    }
  };

  // Delete Story from Story Bank
  const handleDeleteStory = async (id: string) => {
    setStories(prev => {
      const updated = (prev || []).filter(s => s && s.id !== id);
      localStorage.setItem('local_stories', JSON.stringify(updated));
      return updated;
    });

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'stories', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `stories/${id}`);
      }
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
      try {
        const docRef = doc(db, 'lessons', lessonWithUser.id);
        await setDoc(docRef, cleanForFirestore(lessonWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `lessons/${lessonWithUser.id}`);
      }
    }
  };

  // Delete Lesson from Lesson Bank
  const handleDeleteLesson = async (id: string) => {
    setLessons(prev => (prev || []).filter(l => l && l.id !== id));

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'lessons', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `lessons/${id}`);
      }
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
      try {
        const docRef = doc(db, 'songs', songWithUser.id);
        await setDoc(docRef, cleanForFirestore(songWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `songs/${songWithUser.id}`);
      }
    }
  };

  // Delete Song from Song Bank
  const handleDeleteSong = async (id: string) => {
    setSongs(prev => (prev || []).filter(s => s && s.id !== id));

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'songs', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `songs/${id}`);
      }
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
      try {
        const docRef = doc(db, 'games', gameWithUser.id);
        await setDoc(docRef, cleanForFirestore(gameWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `games/${gameWithUser.id}`);
      }
    }
  };

  // Delete Game from Game Bank
  const handleDeleteGame = async (id: string) => {
    setGames(prev => (prev || []).filter(g => g && g.id !== id));

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'games', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `games/${id}`);
      }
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
      try {
        const docRef = doc(db, 'bibleLessons', bibleWithUser.id);
        await setDoc(docRef, cleanForFirestore(bibleWithUser), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `bibleLessons/${bibleWithUser.id}`);
      }
    }
  };

  // Delete Bible Lesson
  const handleDeleteBibleLesson = async (id: string) => {
    setBibleLessons(prev => (prev || []).filter(b => b && b.id !== id));

    if (auth.currentUser && db) {
      try {
        await deleteDoc(doc(db, 'bibleLessons', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `bibleLessons/${id}`);
      }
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

  // New Fresh Planning Creation with pre-filled routines and schedules (13:00 to 17:15)
  const handleCreateNewPlanning = () => {
    const activeUid = auth.currentUser?.uid || user?.uid;
    if (!activeUid) return;
    const newPlanning = createFreshPlanning(activeUid, settings);
    
    // Set active draft without adding to saved plannings until explicitly saved
    setCurrentPlanning(newPlanning);
    setActiveTab('novo-planejamento');
  };

  // Discard local unsaved draft changes
  const handleDiscardChanges = () => {
    if (!currentPlanning) return;
    const saved = plannings.find(p => p.id === currentPlanning.id);
    if (saved) {
      setCurrentPlanning(saved);
    } else if (plannings.length > 0) {
      setCurrentPlanning(plannings[0]);
    }
  };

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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors selection:bg-blue-500 selection:text-white">
      
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-amber-500 text-amber-950 font-extrabold text-xs px-4 py-2 text-center flex items-center justify-center gap-2 shadow-md animate-in fade-in sticky top-0 z-40">
          <WifiOff className="w-4 h-4 flex-shrink-0" />
          <span>Você está navegando no modo offline. Seus dados e planejamentos salvos continuam acessíveis.</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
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
      />

      {/* Main App Canvas */}
      <main className="lg:pl-64 w-full min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        
        {activeTab === 'dashboard' && (
          <Dashboard
            setActiveTab={setActiveTab}
            plannings={plannings}
            lessons={lessons}
            stories={stories}
            songs={songs}
            games={games}
            bibleLessons={bibleLessons}
            settings={settings}
            onOpenAiAssistant={() => setAiAssistantOpen(true)}
            onOpenSettings={() => setSettingsModalOpen(true)}
            onSelectPlanning={(p) => {
              setCurrentPlanning(p);
              setActiveTab('novo-planejamento');
            }}
            onNewPlanning={handleCreateNewPlanning}
          />
        )}

        {activeTab === 'novo-planejamento' && (
          <PlanningEditor
            currentPlanning={currentPlanning}
            onChangePlanning={(updated) => {
              setCurrentPlanning(updated);
              setPlannings(prev => prev.map(p => p.id === updated.id ? updated : p));
            }}
            onDiscardChanges={handleDiscardChanges}
            onSaveFirebase={handleSavePlanningFirebase}
            settings={settings}
            onOpenAiAssistant={() => setAiAssistantOpen(true)}
            savedLessons={lessons}
            onSaveLessonToBank={handleSaveLesson}
            stories={stories}
            onSaveStoryToBank={handleSaveStory}
            bibleLessons={bibleLessons}
            onClose={() => setActiveTab('planejamentos')}
          />
        )}

        {activeTab === 'planejamentos' && (
          <PlanningList
            plannings={plannings}
            onSelectPlanning={(p) => {
              setCurrentPlanning(p);
              setActiveTab('novo-planejamento');
            }}
            onDuplicatePlanning={handleDuplicatePlanning}
            onDeletePlanning={handleDeletePlanning}
            onNewPlanning={handleCreateNewPlanning}
            settings={settings}
          />
        )}

        {activeTab === 'banco-aulas' && (
          <LessonBank
            lessons={lessons || []}
            onSaveLesson={handleSaveLesson}
            onDeleteLesson={handleDeleteLesson}
            onToggleFavorite={handleToggleFavoriteLesson}
          />
        )}

        {activeTab === 'banco-historias' && (
          <StoryBank
            stories={stories || []}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
          />
        )}

        {activeTab === 'banco-musicas' && (
          <SongBank
            songs={songs || []}
            onSaveSong={handleSaveSong}
            onDeleteSong={handleDeleteSong}
          />
        )}

        {activeTab === 'banco-brincadeiras' && (
          <GameBank
            games={games || []}
            onSaveGame={handleSaveGame}
            onDeleteGame={handleDeleteGame}
          />
        )}

        {(activeTab === 'banco-materiais' || activeTab === 'banco-biblico') && (
          <BibleBank
            bibleLessons={bibleLessons || []}
            onSaveBibleLesson={handleSaveBibleLesson}
            onDeleteBibleLesson={handleDeleteBibleLesson}
            onToggleFavorite={handleToggleFavoriteBible}
          />
        )}

        {activeTab === 'banco-bncc' && (
          <BnccExplorer />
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
      />

      <AiAssistantModal
        isOpen={aiAssistantOpen}
        onClose={() => setAiAssistantOpen(false)}
        onSaveToBank={handleSaveLesson}
        defaultClass={settings?.defaultClass || 'KINDER 3'}
        defaultTeacher={settings?.teacherName || 'Profe Camila'}
        onApplyPlanning={async (newPlanning) => {
          const activeUid = auth.currentUser?.uid || user?.uid;
          if (!activeUid) return;
          const withUid = { ...newPlanning, userId: activeUid };
          await handleSavePlanningFirebase(withUid);
          setCurrentPlanning(withUid);
          setActiveTab('novo-planejamento');
          setAiAssistantOpen(false);
        }}
        onApplyLesson={async (lessonData) => {
          const activeUid = auth.currentUser?.uid || user?.uid;
          if (!activeUid) return;
          const newLesson: Lesson = {
            id: `lesson-${Date.now()}`,
            subject: lessonData.subject || 'LINGUAGEM',
            time: '13:30 – 14:20',
            theme: lessonData.theme || lessonData.name || 'Aula Gerada por IA',
            objectives: lessonData.objectives || '',
            bnccCodes: lessonData.bnccCodes || [],
            development: lessonData.development || '',
            materials: lessonData.materials || [],
            notes: lessonData.notes || ''
          };

          // Automatically save AI lesson to lesson bank as well
          const savedAiLesson: SavedLesson = {
            id: `ai-lesson-${Date.now()}`,
            userId: activeUid,
            name: lessonData.name || lessonData.theme || 'Aula Gerada por IA',
            subject: newLesson.subject,
            theme: newLesson.theme,
            objectives: newLesson.objectives,
            bnccCodes: newLesson.bnccCodes,
            development: newLesson.development,
            materials: newLesson.materials,
            notes: newLesson.notes,
            createdAt: new Date().toISOString()
          };
          await handleSaveLesson(savedAiLesson);

          if (currentPlanning) {
            const dayKey = 'segunda';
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
              updatedAt: new Date().toISOString()
            };
            await handleSavePlanningFirebase(updatedPlanning);
          }
          setActiveTab('novo-planejamento');
          setAiAssistantOpen(false);
        }}
      />
    </div>
  );
}
