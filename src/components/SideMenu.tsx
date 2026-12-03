import {
  Film,
  Home,
  LayoutGrid,
  LogIn,
  PenTool,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import React from 'react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface SideMenuProps {
  open: boolean;
  activeView: AppView;
  isAdmin: boolean;
  onSelect: (view: AppView) => void;
  onOpenAuth: () => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'portfolio', label: 'Portfólio', icon: LayoutGrid },
  { id: 'cinema', label: 'Cinema', icon: Film },
  { id: 'studio', label: 'Estúdio', icon: PenTool },
  { id: 'collective', label: 'Coletivo', icon: Users },
];

export function SideMenu({
  open,
  activeView,
  isAdmin,
  onSelect,
  onOpenAuth,
  onCloseMobile,
}: SideMenuProps) {
  const { user, profile } = useAuth();

  const renderLinks = (isMobileDrawer: boolean) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu lateral">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelect(item.id);
              if (isMobileDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#EDE4D3] dark:bg-[#7AA2FF]/15 text-[#1E3A8A] dark:text-[#7AA2FF] font-semibold'
                : 'text-[#4B4036] dark:text-[#C8C0B4] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/6 hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive
                  ? 'text-[#D62822] dark:text-[#FF6B63]'
                  : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}

      <div className="my-3 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10" />

      {user ? (
        <button
          type="button"
          onClick={() => {
            onSelect('profile');
            if (isMobileDrawer) onCloseMobile();
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
            activeView === 'profile'
              ? 'bg-[#EDE4D3] dark:bg-[#7AA2FF]/15 text-[#1E3A8A] dark:text-[#7AA2FF] font-semibold'
              : 'text-[#4B4036] dark:text-[#C8C0B4] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/6 hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
          }`}
        >
          <User
            className={`w-4 h-4 shrink-0 ${
              activeView === 'profile'
                ? 'text-[#D62822] dark:text-[#FF6B63]'
                : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
            }`}
          />
          <span className="truncate">{profile?.displayName || 'Meu Perfil'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            onOpenAuth();
            if (isMobileDrawer) onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#4B4036] dark:text-[#C8C0B4] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/6 hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap"
        >
          <LogIn className="w-4 h-4 shrink-0 text-[#D62822] dark:text-[#FF6B63]" />
          <span className="truncate">Entrar na Conta</span>
        </button>
      )}

      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            onSelect('admin');
            if (isMobileDrawer) onCloseMobile();
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
            activeView === 'admin'
              ? 'bg-[#D62822]/12 dark:bg-[#FF6B63]/15 text-[#D62822] dark:text-[#FF6B63] font-semibold'
              : 'text-[#4B4036] dark:text-[#C8C0B4] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/6 hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
          }`}
        >
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              activeView === 'admin'
                ? 'text-[#D62822] dark:text-[#FF6B63]'
                : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
            }`}
          />
          <span className="truncate">Painel ADM</span>
        </button>
      )}
    </nav>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      {open && (
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 border-r border-[#2A2018]/12 dark:border-[#F4EFE6]/10 bg-[#FAF5EC]/85 dark:bg-[#15161E]/90 backdrop-blur-md transition-colors">
          {renderLinks(false)}
        </aside>
      )}

      {/* Mobile & Tablet slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Fechar menu lateral"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full bg-[#FAF5EC] dark:bg-[#15161E] border-r border-[#2A2018]/12 dark:border-[#F4EFE6]/10 flex flex-col shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
              <span className="font-brand text-xl font-normal tracking-[0.02em] text-[#221C18] dark:text-[#F4EFE6]">
                Creat Crew
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Fechar menu"
                className="p-2 rounded-xl text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] hover:bg-[#2A2018]/5 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(true)}
          </aside>
        </div>
      )}
    </>
  );
}
