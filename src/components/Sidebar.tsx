import React, { useState } from 'react';
import { 
  BookOpen, 
  PlusCircle, 
  Library, 
  BookMarked, 
  Music, 
  Gamepad2, 
  FileText, 
  ListOrdered, 
  Settings, 
  Sparkles, 
  Moon, 
  Sun, 
  ShieldCheck,
  Files,
  Package,
  User as UserIcon, 
  LogOut, 
  Download,
  BookOpenCheck,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { UserProfile, SchoolSettings } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserProfile | null;
  isAdmin?: boolean;
  settings: SchoolSettings | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenSettings: () => void;
  onOpenAiAssistant: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  installPrompt: any;
  onInstallPwa: () => void;
  onNewPlanning?: () => void;
  /** Desktop: sidebar recolhida (só ícones, 64px). No mobile o drawer é sempre expandido. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  user,
  isAdmin,
  settings,
  onOpenAuth,
  onLogout,
  onOpenSettings,
  onOpenAiAssistant,
  darkMode,
  setDarkMode,
  installPrompt,
  onInstallPwa,
  onNewPlanning,
  collapsed = false,
  onToggleCollapsed,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  // Hierarquia de cor única: ícones inativos são neutros; só o item ativo
  // usa a cor de destaque (fundo azul + ícone branco). Sem arco-íris.
  const navGroups = [
    {
      title: 'PRINCIPAL',
      items: [
        { id: 'dashboard', label: 'Início', icon: BookOpen },
        { id: 'novo-planejamento', label: 'Novo Planejamento', icon: PlusCircle },
        { id: 'planejamentos', label: 'Meus Planejamentos', icon: ListOrdered },
      ]
    },
    {
      title: 'BANCOS PEDAGÓGICOS',
      items: [
        { id: 'banco-aulas', label: 'Planos de Aula', icon: Library },
        { id: 'banco-historias', label: 'Histórias Infantil', icon: BookMarked },
        { id: 'banco-biblico', label: 'Aulas Bíblicas', icon: BookOpenCheck },
        { id: 'banco-materiais', label: 'Banco de Materiais', icon: Package },
        { id: 'banco-musicas', label: 'Músicas e Cantigas', icon: Music },
        { id: 'banco-brincadeiras', label: 'Brincadeiras e Jogos', icon: Gamepad2 },
        { id: 'banco-bncc', label: 'Consulta BNCC', icon: FileText },
        { id: 'banco-apostilas', label: 'Banco de Apostilas', icon: Files },
      ]
    },
    // Gestão de Acessos: só o administrador vê (cadastro fechado).
    ...(isAdmin ? [{
      title: 'ADMINISTRAÇÃO',
      items: [
        { id: 'gestao-acessos', label: 'Gestão de Acessos', icon: ShieldCheck },
      ]
    }] : [])
  ];

  const handleSelectTab = (tabId: string) => {
    if (tabId === 'novo-planejamento' && onNewPlanning) {
      onNewPlanning();
    } else {
      setActiveTab(tabId);
    }
    setMobileOpen(false);
  };

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors">
      
      {/* Top Brand Logo */}
      <div className={`border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between ${isCollapsed ? 'flex-col gap-2 p-2' : 'p-4'}`}>
        <div 
          onClick={() => handleSelectTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group"
          id="sidebar-brand-logo"
        >
          <img
            src="/logo-planejamento.png"
            alt="Planejamento Pedagógico"
            className="w-10 h-10 rounded-2xl object-cover shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform"
          />
          {!isCollapsed && (
            <div>
              <div className="font-black text-sm sm:text-base bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent leading-tight">
                CCC Planejamento
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold tracking-tight">
                Educação Infantil CCC
              </div>
            </div>
          )}
        </div>

        {/* Desktop: recolher/expandir a sidebar (só ícones, 64px) */}
        {onToggleCollapsed && (
          <button
            onClick={onToggleCollapsed}
            aria-label={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
            title={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
            className="hidden lg:flex min-h-11 min-w-11 p-1.5 rounded-xl text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 items-center justify-center"
          >
            {isCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        )}

        {/* Mobile close button */}
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
          className="lg:hidden min-h-11 min-w-11 p-1.5 rounded-xl text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation links */}
      <div className={`flex-1 overflow-y-auto space-y-6 ${isCollapsed ? 'p-2' : 'p-3'}`}>
        {/* O botão "Gerar com IA" vive só no topo (barra mobile) e no
            Dashboard — a entrada duplicada da Sidebar foi removida (item 4). */}

        {/* Navigation Groups */}
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-1.5">
            {!isCollapsed && (
              <h3 className="px-3 text-xs font-extrabold tracking-wider text-slate-500 dark:text-slate-500 uppercase">
                {group.title}
              </h3>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`sidebar-tab-${item.id}`}
                    onClick={() => handleSelectTab(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    className={`w-full min-h-11 flex items-center rounded-xl font-medium text-xs sm:text-sm transition-all ${
                      isCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className={`flex items-center ${isCollapsed ? '' : 'gap-2.5'}`}>
                      <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                      {!isCollapsed && <span>{item.label}</span>}
                    </div>
                    {isActive && !isCollapsed && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Footer Actions & User */}
      <div className={`border-t border-slate-100 dark:border-slate-800/80 space-y-2 ${isCollapsed ? 'p-2 flex flex-col items-center' : 'p-3'}`}>
        
        {/* PWA Install */}
        <button
          id="sidebar-pwa-install-btn"
          onClick={onInstallPwa}
          title={isCollapsed ? 'Instalar App (Android / iOS)' : undefined}
          aria-label="Instalar App (Android / iOS)"
          className={`min-h-11 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold transition-all shadow-sm ${isCollapsed ? 'w-11 px-0' : 'w-full px-3 py-2'}`}
        >
          <Download className="w-4 h-4 text-emerald-200" />
          {!isCollapsed && <span>Instalar App (Android / iOS)</span>}
        </button>

        {/* Dark Mode & Settings Row */}
        <div className={`flex items-center gap-1.5 ${isCollapsed ? 'flex-col' : ''}`}>
          <button
            id="sidebar-dark-mode-toggle"
            onClick={() => setDarkMode(!darkMode)}
            title={isCollapsed ? (darkMode ? 'Modo Claro' : 'Modo Escuro') : undefined}
            aria-label={darkMode ? 'Modo Claro' : 'Modo Escuro'}
            className={`min-h-11 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium transition-colors ${isCollapsed ? 'w-11 px-0' : 'flex-1 px-3'}`}
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                {!isCollapsed && <span>Modo Claro</span>}
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-600" />
                {!isCollapsed && <span>Modo Escuro</span>}
              </>
            )}
          </button>

          <button
            id="sidebar-settings-btn"
            onClick={onOpenSettings}
            className="min-h-11 min-w-11 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
            title="Configurações da Escola e Professor"
            aria-label="Configurações da Escola e Professor"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* User Card */}
        <div className={`pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between px-1 ${isCollapsed ? 'flex-col gap-2 px-0' : ''}`}>
          {user ? (
            <div className={`flex items-center justify-between w-full ${isCollapsed ? 'flex-col gap-2' : ''}`}>
              <div className={`flex items-center gap-2 min-w-0 ${isCollapsed ? 'justify-center' : ''}`}>
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.displayName || 'Usuário'} 
                    className="w-8 h-8 rounded-full ring-2 ring-blue-500/30"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-bold flex items-center justify-center text-xs flex-shrink-0">
                    {(user.displayName || user.email || 'P')[0].toUpperCase()}
                  </div>
                )}
                {!isCollapsed && (
                  <div className="truncate">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user.displayName || 'Professor(a)'}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {user.email}
                    </div>
                  </div>
                )}
              </div>
              <button
                id="sidebar-logout-btn"
                onClick={onLogout}
                className="min-h-11 min-w-11 p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center justify-center"
                title="Sair da conta"
                aria-label="Sair da conta"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="sidebar-login-btn"
              onClick={onOpenAuth}
              title={isCollapsed ? 'Entrar / Cadastrar' : undefined}
              aria-label="Entrar / Cadastrar"
              className={`min-h-11 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors ${isCollapsed ? 'w-11 px-0' : 'w-full px-3'}`}
            >
              <UserIcon className="w-4 h-4" />
              {!isCollapsed && <span>Entrar / Cadastrar</span>}
            </button>
          )}
        </div>

      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
            className="min-h-11 min-w-11 p-2 rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/logo-planejamento.png"
              alt="Planejamento Pedagógico"
              className="w-7 h-7 rounded-lg object-cover"
            />
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
              CCC Planejamento
            </span>
          </div>
        </div>

        {/* Única entrada de IA da Sidebar: o botão do topo mobile ("Gerar com IA").
            No desktop, o mesmo modal abre pelo Dashboard. */}
        <button
          id="sidebar-ai-assistant-btn"
          onClick={onOpenAiAssistant}
          aria-label="Gerar com IA"
          className="min-h-11 px-3 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs flex items-center gap-1"
        >
          <Sparkles className="w-4 h-4 text-yellow-300" />
          <span className="text-xs">Gerar com IA</span>
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {renderSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Desktop Permanent Left Sidebar */}
      <aside className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
        {renderSidebarContent(collapsed)}
      </aside>
    </>
  );
};
