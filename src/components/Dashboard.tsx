import React from 'react';
import { 
  PlusCircle, 
  Library, 
  BookMarked, 
  Music, 
  Gamepad2, 
  FileText, 
  Files,
  Package,
  ListOrdered, 
  Settings, 
  Sparkles, 
  BookOpenCheck, 
  Calendar, 
  ArrowRight,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  CalendarDays,
  CheckCircle2
} from 'lucide-react';
import { WeeklyPlanning, SavedLesson, Story, Song, Game, BibleLesson, SchoolSettings } from '../types';
import { getLocalTodayIso, formatIsoToBrDate, getWeekDates } from '../lib/dateUtils';

interface DashboardProps {
  setActiveTab: (tab: string) => void;
  plannings: WeeklyPlanning[];
  lessons: SavedLesson[];
  stories: Story[];
  songs: Song[];
  games: Game[];
  bibleLessons?: BibleLesson[];
  settings?: SchoolSettings | null;
  onOpenAiAssistant: () => void;
  onOpenSettings: () => void;
  onSelectPlanning: (planning: WeeklyPlanning) => void;
  onNewPlanning?: () => void;
  /** Item 11: pendências vindas do App (sem novas queries). */
  pendingSyncCount?: number;
  hasRecoveryDraft?: boolean;
  pendingAccessCount?: number;
  isAdmin?: boolean;
  onSyncNow?: () => void;
  onShowNotices?: () => void;
}

const DAY_KEYS = [
  { key: 'segunda', short: 'Seg' },
  { key: 'terca', short: 'Ter' },
  { key: 'quarta', short: 'Qua' },
  { key: 'quinta', short: 'Qui' },
  { key: 'sexta', short: 'Sex' },
] as const;

export const Dashboard: React.FC<DashboardProps> = ({
  setActiveTab,
  plannings,
  lessons,
  stories,
  songs,
  games,
  bibleLessons = [],
  settings,
  onOpenAiAssistant,
  onOpenSettings,
  onSelectPlanning,
  onNewPlanning,
  pendingSyncCount = 0,
  hasRecoveryDraft = false,
  pendingAccessCount = 0,
  isAdmin = false,
  onSyncNow,
  onShowNotices,
}) => {

  const recentPlannings = plannings.slice(0, 3);

  const handleCreateNew = () => {
    if (onNewPlanning) {
      onNewPlanning();
    } else {
      setActiveTab('novo-planejamento');
    }
  };

  const openPlanning = (p: WeeklyPlanning) => {
    onSelectPlanning(p);
    setActiveTab('novo-planejamento');
  };

  // Item 11: planejamento da semana atual em destaque — o que cobre hoje
  // (startDate <= hoje <= endDate); sem ele, mostra o estado vazio com
  // atalho para criar e o planejamento mais recente.
  const todayIso = getLocalTodayIso();
  const currentWeekPlanning = plannings.find(
    (p) => p.startDate && p.endDate && p.startDate <= todayIso && todayIso <= p.endDate
  );
  const mostRecentPlanning = plannings[0] ?? null;
  const weekDates = getWeekDates();

  // Item 11: pendências — rascunhos não salvos/sincronizados e, para o
  // admin, pedidos de acesso aguardando. Só aparece quando há algo.
  const pendencies: Array<{
    id: string;
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    body: string;
    actionLabel: string;
    onAction?: () => void;
  }> = [
    ...(pendingSyncCount > 0 ? [{
      id: 'pending-sync',
      icon: RefreshCw,
      title: pendingSyncCount === 1
        ? '1 planejamento com alterações não sincronizadas'
        : `${pendingSyncCount} planejamentos com alterações não sincronizadas`,
      body: 'As alterações estão salvas neste dispositivo e ainda não chegaram à nuvem.',
      actionLabel: 'Sincronizar agora',
      onAction: onSyncNow,
    }] : []),
    ...(hasRecoveryDraft ? [{
      id: 'recovery-draft',
      icon: AlertTriangle,
      title: 'Há um rascunho local mais recente que a nuvem',
      body: 'Um rascunho preservado neste dispositivo aguarda sua decisão.',
      actionLabel: 'Ver aviso',
      onAction: onShowNotices,
    }] : []),
    ...(isAdmin && pendingAccessCount > 0 ? [{
      id: 'pending-access',
      icon: ShieldCheck,
      title: pendingAccessCount === 1
        ? '1 pedido de acesso aguardando aprovação'
        : `${pendingAccessCount} pedidos de acesso aguardando aprovação`,
      body: 'Professoras aguardando liberação para entrar no sistema.',
      actionLabel: 'Revisar acessos',
      onAction: () => setActiveTab('gestao-acessos'),
    }] : []),
  ];

  // Item 11: atalhos compactos no lugar dos 9 cards que repetiam o menu.
  const shortcuts: Array<{
    id: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    badge?: string;
    action: () => void;
  }> = [
    { id: 'novo-planejamento', title: 'Novo Planejamento', icon: PlusCircle, badge: 'Principal', action: handleCreateNew },
    { id: 'planejamentos', title: 'Meus Planejamentos', icon: ListOrdered, count: plannings.length, action: () => setActiveTab('planejamentos') },
    { id: 'banco-aulas', title: 'Planos de Aula', icon: Library, count: lessons.length, action: () => setActiveTab('banco-aulas') },
    { id: 'banco-historias', title: 'Histórias Infantil', icon: BookMarked, count: stories.length, action: () => setActiveTab('banco-historias') },
    { id: 'banco-biblico', title: 'Aulas Bíblicas', icon: BookOpenCheck, count: bibleLessons.length, action: () => setActiveTab('banco-biblico') },
    { id: 'banco-materiais', title: 'Banco de Materiais', icon: Package, action: () => setActiveTab('banco-materiais') },
    { id: 'banco-musicas', title: 'Músicas e Cantigas', icon: Music, count: songs.length, action: () => setActiveTab('banco-musicas') },
    { id: 'banco-brincadeiras', title: 'Brincadeiras e Jogos', icon: Gamepad2, count: games.length, action: () => setActiveTab('banco-brincadeiras') },
    { id: 'banco-bncc', title: 'Consulta BNCC', icon: FileText, badge: 'Oficial', action: () => setActiveTab('banco-bncc') },
    { id: 'banco-apostilas', title: 'Banco de Apostilas', icon: Files, action: () => setActiveTab('banco-apostilas') },
    { id: 'gerar-ia', title: 'Gerar com IA', icon: Sparkles, action: onOpenAiAssistant },
    { id: 'configuracoes', title: 'Configurações', icon: Settings, action: onOpenSettings },
  ];

  const featured = currentWeekPlanning;
  const featuredTotalLessons = featured
    ? DAY_KEYS.reduce((sum, d) => sum + (featured.days?.[d.key]?.lessons?.length ?? 0), 0)
    : 0;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      
      {/* Cabeçalho compacto: semana atual + ações principais */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Início{settings?.teacherName ? `, ${settings.teacherName.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-blue-600" />
            <span>{weekDates.weekNum} • {formatIsoToBrDate(weekDates.startDateIso)} a {formatIsoToBrDate(weekDates.endDateIso)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="dash-hero-new-btn"
            onClick={handleCreateNew}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm flex items-center gap-2 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Novo Planejamento</span>
          </button>

          <button
            id="dash-hero-ai-btn"
            onClick={onOpenAiAssistant}
            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span>Gerar com IA</span>
          </button>
        </div>
      </div>

      {/* Planejamento da semana atual em destaque */}
      {featured ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-extrabold tracking-wider text-blue-600 dark:text-blue-400 uppercase mb-1">
                Esta semana
              </p>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {featured.className} – {featured.year}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {featured.generalTheme || 'Sem tema cadastrado'} • {featured.teacher || settings?.teacherName || 'Professor(a)'} ({featured.period || settings?.defaultPeriod || 'Vespertino'})
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-xs">
              {featured.week}
            </span>
          </div>

          {/* Resumo por dia: quantas aulas e o que falta preencher */}
          <div className="grid grid-cols-5 gap-2 mb-4">
            {DAY_KEYS.map((d) => {
              const day = featured.days?.[d.key];
              const count = day?.lessons?.length ?? 0;
              return (
                <div
                  key={d.key}
                  className={`rounded-xl border p-2.5 text-center ${count === 0 ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'}`}
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">{d.short}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{day?.dateStr || ''}</div>
                  <div className={`mt-1 text-xs font-bold ${count === 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}`}>
                    {count === 0 ? 'Sem aulas' : `${count} ${count === 1 ? 'aula' : 'aulas'}`}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {featuredTotalLessons === 0
                ? 'Nenhuma aula lançada nesta semana ainda.'
                : `${featuredTotalLessons} ${featuredTotalLessons === 1 ? 'aula lançada' : 'aulas lançadas'} na semana.`}
            </p>
            <button
              onClick={() => openPlanning(featured)}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 transition-colors"
            >
              <span>Abrir no editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Nenhum planejamento para esta semana
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {weekDates.weekNum} ({formatIsoToBrDate(weekDates.startDateIso)} a {formatIsoToBrDate(weekDates.endDateIso)}) ainda não tem planejamento.
                </p>
                {mostRecentPlanning && (
                  <button
                    onClick={() => openPlanning(mostRecentPlanning)}
                    className="mt-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <span>Mais recente: {mostRecentPlanning.className} — {mostRecentPlanning.week}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={handleCreateNew}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Criar planejamento desta semana</span>
            </button>
          </div>
        </section>
      )}

      {/* Pendências */}
      {pendencies.length > 0 ? (
        <section className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Pendências</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-bold text-xs">
              {pendencies.length}
            </span>
          </h2>
          <div className="space-y-2">
            {pendencies.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/70 dark:border-amber-900/40 bg-white dark:bg-slate-900 px-4 py-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.body}</p>
                    </div>
                  </div>
                  {item.onAction && (
                    <button
                      onClick={item.onAction}
                      className="shrink-0 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                    >
                      {item.actionLabel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Nenhuma pendência — tudo sincronizado.</span>
        </p>
      )}

      {/* Atalhos compactos */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3 px-1">
          Atalhos
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`dash-shortcut-${item.id}`}
                onClick={item.action}
                aria-label={item.title}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-left hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span className="w-9 h-9 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-blue-950 dark:group-hover:text-blue-400 flex items-center justify-center transition-colors">
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </span>
                  {item.count !== undefined ? (
                    <span className="block text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {item.count} {item.count === 1 ? 'item' : 'itens'}
                    </span>
                  ) : item.badge ? (
                    <span className="block text-xs text-blue-600 dark:text-blue-400 font-semibold">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 text-slate-500 group-hover:translate-x-0.5 group-hover:text-blue-600 transition-all" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Plannings Quick Section */}
      {recentPlannings.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span>Planejamentos Recentes</span>
            </h2>
            <button
              id="dash-view-all-plannings-btn"
              onClick={() => setActiveTab('planejamentos')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>Ver Todos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {recentPlannings.map((p) => (
              <div
                key={p.id}
                id={`dash-recent-planning-${p.id}`}
                role="button"
                tabIndex={0}
                aria-label={`Editar planejamento ${p.className} ${p.week}`}
                onClick={() => openPlanning(p)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openPlanning(p);
                  }
                }}
                className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer flex flex-wrap items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {p.className} – {p.year}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                      {p.week}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    {p.generalTheme || 'Sem tema cadastrado'} • {p.teacher || settings?.teacherName || 'Professor(a)'} ({p.period || settings?.defaultPeriod || 'Vespertino'})
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <span>Editar Planejamento</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
