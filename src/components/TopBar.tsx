import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface TopBarProps {
  activeView: AppView;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
}

const VIEW_TITLES: Record<AppView, string> = {
  home: 'Início',
  portfolio: 'Portfólio em Grade',
  cinema: 'Grupo Cinema',
  studio: 'Estúdio ao Vivo',
  collective: 'Coletivo',
  profile: 'Perfil do Artista',
  admin: 'Painel ADM',
};

export function TopBar({
  activeView,
  sidebarOpen,
  onToggleSidebar,
  onNavigate,
  onOpenAuth,
}: TopBarProps) {
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#FAF5EC]/92 dark:bg-[#15161E]/92 backdrop-blur-md border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 transition-colors">
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-8 bg-[#b61c1c]">
        {/* Zone 1: Side Menu Toggle + Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Recolher menu lateral' : 'Abrir menu lateral'}
            className="p-2 -ml-1 rounded-xl text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] hover:bg-[#2A2018]/5 dark:hover:bg-white/10 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-brand text-2xl font-normal tracking-[0.02em] text-[#221C18] dark:text-[#F4EFE6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D62822]"
          >
            Creat Crew
          </button>
        </div>

        {/* Zone 2: Clean single-line current view label */}
        <div className="hidden sm:flex items-center">
          <span className="text-sm font-medium text-[#685D53] dark:text-[#A89F93] whitespace-nowrap shrink-0">
            {VIEW_TITLES[activeView]}
          </span>
        </div>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 bg-[#c53737] hover:border-[#1E3A8A]/45 dark:hover:border-[#7AA2FF]/50 transition-colors whitespace-nowrap shrink-0"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {(profile?.displayName || user.email || 'A').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] max-w-[130px] truncate">
                {profile?.displayName || 'Meu Perfil'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-semibold bg-[#c53737] text-white rounded-xl hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0"
            >
              Entrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
