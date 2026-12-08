import {
  Camera,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  ExternalLink,
  Film,
  LayoutGrid,
  LogIn,
  LogOut,
  Mail,
  PenTool,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addTopFilm, removeTopFilm } from '../services/firestoreService';
import { fetchLetterboxdFeed } from '../services/letterboxdService';
import { MAX_IMAGE_BYTES, uploadMediaFile } from '../services/mediaService';
import type { AppView, ArtistProfile, ArtworkPost, LetterboxdFeedItem, TopFilm } from '../types';
import { PROFILE_LIMITS, TOP_FILM_LIMITS } from '../utils/validation';
import { ArtworkGrid } from './ArtworkGrid';
import { formatStarsText, StarRatingInput } from './StarRating';
import { ThemeModeToggle } from './ThemeModeToggle';

interface ProfileViewProps {
  viewedProfile: ArtistProfile | null;
  isOwnProfile: boolean;
  isAdmin: boolean;
  isDark: boolean;
  artworks: ArtworkPost[];
  topFilms: TopFilm[];
  likedIds: Set<string>;
  onBackToCollective?: () => void;
  onNavigate?: (view: AppView) => void;
  onOpenAuth: () => void;
  onOpenPublish: () => void;
  onToggleTheme: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleLike: (artwork: ArtworkPost) => void;
  onSelectArtwork: (artwork: ArtworkPost) => void;
  onDeleteArtwork: (artworkId: string) => void;
  onOpenAdmin?: () => void;
}

function TopFilmPoster({ posterUrl, title, year }: { posterUrl: string; title: string; year: string }) {
  const [broken, setBroken] = useState(false);

  if (!posterUrl || broken) {
    return (
      <div className="w-full h-full bg-[#1E3A8A] text-[#FAF5EC] p-3 flex flex-col justify-between">
        <Film className="w-5 h-5 text-[#FF6B63]" />
        <div>
          <p className="font-serif text-xs font-semibold leading-snug line-clamp-3">{title}</p>
          {year && <p className="font-mono text-[10px] text-blue-200 mt-1">{year}</p>}
        </div>
      </div>
    );
  }

  return (
    <img
      src={posterUrl}
      alt={`Pôster de ${title}`}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="w-full h-full object-cover"
    />
  );
}

/**
 * Whimsical Vintage spot illustration of an artist's desk
 * (open sketchbook, fountain pen, vintage clapperboard & steaming ceramic teacup)
 */
function VintageAtelierIllustration() {
  return (
    <svg
      viewBox="0 0 260 156"
      fill="none"
      aria-hidden="true"
      className="w-48 sm:w-56 h-auto shrink-0 select-none"
    >
      {/* Soft arched parchment halo */}
      <path
        d="M36 130C36 74 74 34 130 34C186 34 224 74 224 130"
        className="fill-[#EDE4D3] dark:fill-[#222532]"
      />
      {/* Desk line */}
      <line
        x1="22"
        y1="130"
        x2="238"
        y2="130"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="text-[#2A2018]/25 dark:text-[#F4EFE6]/20"
      />
      {/* Vintage film clapperboard tilted behind sketchbook */}
      <g transform="translate(52 44) rotate(-8)">
        <rect
          x="0"
          y="14"
          width="66"
          height="46"
          rx="4"
          className="fill-[#1E3A8A] dark:fill-[#263C7A]"
        />
        <rect
          x="0"
          y="2"
          width="66"
          height="13"
          rx="3"
          className="fill-[#D62822] dark:fill-[#E04D46]"
        />
        <path
          d="M10 2L18 15M26 2L34 15M42 2L50 15M58 2L64 12"
          stroke="#FAF5EC"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="33" cy="37" r="9" className="stroke-[#FAF5EC]/80" strokeWidth="1.5" />
        <path d="M30 33L38 37L30 41V33Z" fill="#FAF5EC" />
      </g>

      {/* Open artist sketchbook */}
      <g transform="translate(86 70)">
        <path
          d="M4 8C4 4.5 6.8 2 10.5 2H50V56H10.5C6.8 56 4 53.5 4 50V8Z"
          className="fill-[#FFFDF7] dark:fill-[#1A1C26] stroke-[#2A2018]/45 dark:stroke-[#F4EFE6]/35"
          strokeWidth="1.5"
        />
        <path
          d="M50 2H89.5C93.2 2 96 4.5 96 8V50C96 53.5 93.2 56 89.5 56H50V2Z"
          className="fill-[#FAF5EC] dark:fill-[#202330] stroke-[#2A2018]/45 dark:stroke-[#F4EFE6]/35"
          strokeWidth="1.5"
        />
        {/* Sketch lines on left page */}
        <path
          d="M14 16C20 11 32 13 38 22C42 28 32 37 22 35C14 33 11 21 14 16Z"
          className="stroke-[#D62822] dark:stroke-[#FF6B63]"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M16 44H39"
          className="stroke-[#2A2018]/30 dark:stroke-[#F4EFE6]/30"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Notes lines on right page */}
        <path
          d="M60 15H84M60 23H80M60 31H84M60 39H74"
          className="stroke-[#1E3A8A]/55 dark:stroke-[#7AA2FF]/60"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Bookmark ribbon */}
        <path d="M53 56V66L57 62L61 66V56" className="fill-[#D62822] dark:fill-[#FF6B63]" />
      </g>

      {/* Steaming vintage ceramic cup */}
      <g transform="translate(194 94)">
        <path
          d="M0 10H24V24C24 30.6 18.6 36 12 36C5.4 36 0 30.6 0 24V10Z"
          className="fill-[#FFFDF7] dark:fill-[#232634] stroke-[#2A2018]/45 dark:stroke-[#F4EFE6]/35"
          strokeWidth="1.5"
        />
        <path
          d="M24 14H27.5C30 14 32 16 32 18.5C32 21 30 23 27.5 23H24"
          className="stroke-[#2A2018]/45 dark:stroke-[#F4EFE6]/35"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M7 4C6 1 9 -1 8 -4M15 4C14 1 17 -1 16 -4"
          className="stroke-[#B47B2B] dark:stroke-[#E0A95B]"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* Brass fountain pen resting diagonally */}
      <g transform="translate(175 68) rotate(32)">
        <rect x="0" y="0" width="5" height="36" rx="2.5" className="fill-[#B47B2B] dark:fill-[#DDA756]" />
        <path d="M0 36L2.5 44L5 36H0Z" className="fill-[#221C18] dark:fill-[#F4EFE6]" />
      </g>
    </svg>
  );
}

export function ProfileView({
  viewedProfile,
  isOwnProfile,
  isAdmin,
  isDark,
  artworks,
  topFilms,
  likedIds,
  onBackToCollective,
  onNavigate,
  onOpenAuth,
  onOpenPublish,
  onToggleTheme,
  onToggleLike,
  onSelectArtwork,
  onDeleteArtwork,
  onOpenAdmin,
}: ProfileViewProps) {
  const { user, privateData, signInWithGoogle, updateArtistProfile, resendVerificationEmail, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarPublicId, setAvatarPublicId] = useState('');
  const [letterboxdUsername, setLetterboxdUsername] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Top Films modal state
  const [topFilmModalOpen, setTopFilmModalOpen] = useState(false);
  const [topFilmMode, setTopFilmMode] = useState<'manual' | 'letterboxd'>('manual');
  const [filmTitle, setFilmTitle] = useState('');
  const [filmYear, setFilmYear] = useState('');
  const [filmRating, setFilmRating] = useState(5);
  const [filmPosterUrl, setFilmPosterUrl] = useState('');
  const [filmPosterPublicId, setFilmPosterPublicId] = useState('');
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [savingTopFilm, setSavingTopFilm] = useState(false);
  const [topFilmError, setTopFilmError] = useState<string | null>(null);

  // Letterboxd picker state inside Top Films modal
  const [lbQueryUser, setLbQueryUser] = useState('');
  const [lbLoading, setLbLoading] = useState(false);
  const [lbItems, setLbItems] = useState<LetterboxdFeedItem[]>([]);
  const [lbError, setLbError] = useState<string | null>(null);

  useEffect(() => {
    if (viewedProfile) {
      setDisplayName(viewedProfile.displayName);
      setSpecialty(viewedProfile.specialty);
      setBio(viewedProfile.bio);
      setAvatarUrl(viewedProfile.avatarUrl);
      setAvatarPublicId(viewedProfile.avatarPublicId || '');
      setLetterboxdUsername(viewedProfile.letterboxdUsername || '');
      setLbQueryUser(viewedProfile.letterboxdUsername || '');
    }
  }, [viewedProfile]);

  /* -------------------------------------------------------------------------- */
  /*  UNAUTHENTICATED USER ACCESS DASHBOARD (Modular Cards + Whimsical Vintage) */
  /* -------------------------------------------------------------------------- */
  if (isOwnProfile && !user) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-20 space-y-8">
        {/* Top Greeting Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#221C18] dark:text-[#F4EFE6]">
              Boas-vindas ao Ateliê <span aria-hidden="true">👋</span>
            </h1>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
              Painel de acesso do artista · Coletivo Creat Crew
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#181A22] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4 text-[#D62822] dark:text-[#FF6B63]" />
            <span>Entrar ou Criar Conta</span>
          </button>
        </div>

        {/* Modular Quick Actions Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              <Zap className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF]" />
              <span>Acesso rápido</span>
            </div>
          </div>

          <div className="sm:bg-[#EDE4D3]/60 sm:dark:bg-[#191B24] sm:rounded-2xl sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle().catch(() => onOpenAuth())}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#1E3A8A]/45 dark:hover:border-[#7AA2FF]/50 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#1E3A8A]/10 dark:bg-[#7AA2FF]/15 text-[#1E3A8A] dark:text-[#7AA2FF] flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#1E3A8A] dark:group-hover:text-[#7AA2FF] transition-colors">
                  Entrar com Google
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Acesso imediato com seu e-mail
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#D62822]/45 dark:hover:border-[#FF6B63]/50 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#D62822]/10 dark:bg-[#FF6B63]/15 text-[#D62822] dark:text-[#FF6B63] flex items-center justify-center">
                <LogIn className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#D62822] dark:group-hover:text-[#FF6B63] transition-colors">
                  E-mail e Senha
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Criar conta ou entrar com senha
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('portfolio')}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#2D6A4F]/45 dark:hover:border-emerald-400/40 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#2D6A4F]/12 dark:bg-emerald-400/15 text-[#2D6A4F] dark:text-emerald-300 flex items-center justify-center">
                <LayoutGrid className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Explorar Portfólio
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Ver desenhos e vídeos em grade
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('studio')}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#B47B2B]/50 dark:hover:border-amber-400/45 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#B47B2B]/14 dark:bg-amber-400/15 text-[#9A6318] dark:text-amber-300 flex items-center justify-center">
                <PenTool className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Estúdio ao Vivo
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Mesa colaborativa em tempo real
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Modular Bento Section: Para você hoje */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-6 sm:p-8 shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex flex-col sm:flex-row items-center justify-between gap-8">
            <div className="space-y-4 text-center sm:text-left">
              <div>
                <p className="text-xs font-medium text-[#685D53] dark:text-[#A89F93] mb-1">
                  Para você hoje · Seu espaço no coletivo
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug">
                  Crie seu cartão de artista no Creat Crew
                </h2>
              </div>
              <p className="text-sm text-[#685D53] dark:text-[#A89F93] max-w-lg leading-relaxed">
                Ao entrar com seu e-mail, você recebe um ID único permanente do coletivo, conecta seu perfil do Letterboxd, monta sua seleção de Top Filmes e publica desenhos ou vídeos na grade.
              </p>
              <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172554] transition-colors whitespace-nowrap"
                >
                  Acessar Minha Conta
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('cinema')}
                  className="px-4 py-2.5 rounded-xl border border-[#2A2018]/14 dark:border-[#F4EFE6]/14 text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  Conhecer Grupo Cinema
                </button>
              </div>
            </div>

            <VintageAtelierIllustration />
          </div>

          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-6 shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex-1 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  O que inclui o seu painel
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#685D53] dark:text-[#A89F93]">
                  <li>· ID único de artista para o diretório e portfólio</li>
                  <li>· Grade de desenhos, estudos e vídeos curtos</li>
                  <li>· Top 4 Filmes integrados ao Letterboxd</li>
                  <li>· Salas de desenho em tempo real no Estúdio</li>
                </ul>
              </div>
            </div>

            <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-5 shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Aparência do Ateliê
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93]">
                  Modo papel claro ou tinta noturna
                </p>
              </div>
              <ThemeModeToggle isDark={isDark} onToggle={onToggleTheme} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* -------------------------------------------------------------------------- */
  /*  EMAIL VERIFICATION PENDING DASHBOARD                                      */
  /* -------------------------------------------------------------------------- */
  if (isOwnProfile && user && !user.emailVerified) {
    return (
      <section className="max-w-5xl mx-auto px-4 sm:px-8 py-10 pb-20 space-y-6">
        <div className="bg-transparent border-0 p-0 sm:bg-[#FFFDF7] sm:dark:bg-[#181A22] sm:border sm:border-[#2A2018]/10 sm:dark:border-[#F4EFE6]/10 sm:rounded-2xl sm:p-8 sm:shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 text-center md:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D62822] dark:text-[#FF6B63]">
              <Mail className="w-4 h-4" />
              <span>Confirmação de e-mail pendente</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              Verifique seu e-mail para ativar o painel
            </h1>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] max-w-lg leading-relaxed">
              Enviamos um link de confirmação para{' '}
              <strong className="text-[#221C18] dark:text-[#F4EFE6]">{user.email}</strong>. Após confirmar, recarregue a página para liberar seu ID único e publicar obras.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row flex-wrap justify-center md:justify-start gap-2.5">
              <button
                type="button"
                onClick={() => void resendVerificationEmail()}
                className="px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172554] transition-colors"
              >
                Reenviar confirmação
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#20232E] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/5 transition-colors"
              >
                Já confirmei, atualizar
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-5 py-2.5 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 text-xs font-semibold text-[#D62822] dark:text-[#FF6B63] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                Sair da conta
              </button>
            </div>
          </div>
          <VintageAtelierIllustration />
        </div>
      </section>
    );
  }

  if (!viewedProfile) {
    return (
      <section className="max-w-5xl mx-auto px-4 sm:px-8 py-16 text-center">
        <p className="text-sm text-[#685D53] dark:text-[#A89F93]">Carregando perfil do artista...</p>
      </section>
    );
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Selecione uma imagem JPG, PNG ou WEBP para o avatar.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMessage('Imagens devem ter no máximo 10 MB.');
      return;
    }
    setUploadingAvatar(true);
    setErrorMessage(null);
    try {
      const uploaded = await uploadMediaFile(file, file.name);
      setAvatarUrl(uploaded.secure_url);
      setAvatarPublicId(uploaded.public_id);
      if (!editing) {
        await updateArtistProfile({
          displayName: viewedProfile.displayName,
          bio: viewedProfile.bio,
          specialty: viewedProfile.specialty,
          avatarUrl: uploaded.secure_url,
          avatarPublicId: uploaded.public_id,
          letterboxdUsername: viewedProfile.letterboxdUsername || '',
        });
        setStatusMessage('Foto de perfil atualizada.');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao atualizar a foto.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await updateArtistProfile({
        displayName,
        bio,
        specialty,
        avatarUrl,
        avatarPublicId,
        letterboxdUsername,
      });
      setEditing(false);
      setStatusMessage('Perfil atualizado com sucesso.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCrewId = async () => {
    try {
      await navigator.clipboard.writeText(viewedProfile.crewId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleOpenTopFilmModal = async (mode: 'manual' | 'letterboxd') => {
    setTopFilmMode(mode);
    setTopFilmError(null);
    setLbError(null);
    setTopFilmModalOpen(true);
    const saved = viewedProfile.letterboxdUsername || '';
    if (mode === 'letterboxd' && saved) {
      await handleFetchLetterboxdForTop(saved);
    }
  };

  const handleFetchLetterboxdForTop = async (usernameOverride?: string) => {
    const target = usernameOverride ?? lbQueryUser;
    setLbLoading(true);
    setLbError(null);
    try {
      const res = await fetchLetterboxdFeed(target);
      setLbItems(res.items);
      setLbQueryUser(res.username);
      if (isOwnProfile && viewedProfile.letterboxdUsername !== res.username) {
        await updateArtistProfile({
          displayName: viewedProfile.displayName,
          bio: viewedProfile.bio,
          specialty: viewedProfile.specialty,
          avatarUrl: viewedProfile.avatarUrl,
          letterboxdUsername: res.username,
        });
        setLetterboxdUsername(res.username);
      }
    } catch (err) {
      setLbError(err instanceof Error ? err.message : 'Erro ao consultar Letterboxd.');
      setLbItems([]);
    } finally {
      setLbLoading(false);
    }
  };

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setTopFilmError('Envie uma imagem JPG, PNG ou WEBP para o pôster.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setTopFilmError('Imagens devem ter no máximo 10 MB.');
      return;
    }
    setUploadingPoster(true);
    setTopFilmError(null);
    try {
      const uploaded = await uploadMediaFile(file, file.name);
      setFilmPosterUrl(uploaded.secure_url);
      setFilmPosterPublicId(uploaded.public_id);
    } catch (err) {
      setTopFilmError(err instanceof Error ? err.message : 'Erro ao enviar pôster.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleAddManualTopFilm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (topFilms.length >= TOP_FILM_LIMITS.maxFilms) {
      setTopFilmError('Você já atingiu o limite de 4 Top Filmes no perfil.');
      return;
    }
    setSavingTopFilm(true);
    setTopFilmError(null);
    try {
      await addTopFilm(user.uid, {
        title: filmTitle,
        year: filmYear,
        posterUrl: filmPosterUrl,
        posterPublicId: filmPosterPublicId,
        rating: filmRating,
        source: 'manual',
        letterboxdUrl: '',
        rank: topFilms.length + 1,
      });
      setFilmTitle('');
      setFilmYear('');
      setFilmRating(5);
      setFilmPosterUrl('');
      setFilmPosterPublicId('');
      setTopFilmModalOpen(false);
    } catch (err) {
      setTopFilmError(err instanceof Error ? err.message : 'Erro ao salvar filme.');
    } finally {
      setSavingTopFilm(false);
    }
  };

  const handlePickLetterboxdTopFilm = async (item: LetterboxdFeedItem) => {
    if (!user) return;
    if (topFilms.length >= TOP_FILM_LIMITS.maxFilms) {
      setTopFilmError('Você já atingiu o limite de 4 Top Filmes no perfil.');
      return;
    }
    setSavingTopFilm(true);
    setTopFilmError(null);
    try {
      await addTopFilm(user.uid, {
        title: item.filmTitle,
        year: item.filmYear,
        posterUrl: item.posterUrl,
        rating: item.rating,
        source: 'letterboxd',
        letterboxdUrl: item.link,
        rank: topFilms.length + 1,
      });
      setTopFilmModalOpen(false);
    } catch (err) {
      setTopFilmError(err instanceof Error ? err.message : 'Erro ao adicionar filme do Letterboxd.');
    } finally {
      setSavingTopFilm(false);
    }
  };

  const handleRemoveTopFilm = async (filmId: string) => {
    if (!user) return;
    try {
      await removeTopFilm(user.uid, filmId);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao remover filme.');
    }
  };

  const totalLikes = artworks.reduce((acc, art) => acc + art.likesCount, 0);
  const firstName = viewedProfile.displayName.trim().split(/\s+/)[0] || viewedProfile.displayName;

  /* -------------------------------------------------------------------------- */
  /*  AUTHENTICATED MODULAR SAAS DASHBOARD (Whimsical Vintage + Deel Grid)      */
  /* -------------------------------------------------------------------------- */
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-20 space-y-10">
      {!isOwnProfile && onBackToCollective && (
        <button
          type="button"
          onClick={onBackToCollective}
          className="text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
        >
          ← Voltar para o Coletivo
        </button>
      )}

      {/* 1. Greeting Header Row (Deel SaaS Dashboard top bar) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={viewedProfile.displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#2A2018]/14 dark:border-[#F4EFE6]/14"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#1E3A8A] text-white font-serif text-2xl font-semibold flex items-center justify-center">
                {viewedProfile.displayName.charAt(0).toUpperCase()}
              </div>
            )}

            {isOwnProfile && (
              <label
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center cursor-pointer hover:bg-[#172554] transition-colors shadow-sm"
                title="Alterar foto de perfil"
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                  disabled={uploadingAvatar}
                />
                <Camera className="w-3.5 h-3.5 text-white" />
              </label>
            )}
          </div>

          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#221C18] dark:text-[#F4EFE6] truncate">
              {isOwnProfile ? (
                <>
                  Olá, {firstName} <span aria-hidden="true">👋</span>
                </>
              ) : (
                viewedProfile.displayName
              )}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#685D53] dark:text-[#A89F93]">
              <button
                type="button"
                onClick={handleCopyCrewId}
                title="Copiar ID único do artista"
                className="inline-flex items-center gap-1 font-mono text-[#221C18] dark:text-[#F4EFE6] hover:text-[#1E3A8A] dark:hover:text-[#7AA2FF] transition-colors"
              >
                <span>{viewedProfile.crewId}</span>
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-[#D62822] dark:text-[#FF6B63]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                )}
              </button>
              <span aria-hidden="true">·</span>
              <span>{viewedProfile.specialty || 'Desenhista'}</span>
              {viewedProfile.letterboxdUsername && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`https://letterboxd.com/${viewedProfile.letterboxdUsername}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#1E3A8A] dark:text-[#7AA2FF] font-medium hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors"
                  >
                    <span>Letterboxd @{viewedProfile.letterboxdUsername}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
              {isOwnProfile && (privateData?.email || user?.email) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[220px]">{privateData?.email || user?.email}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {isOwnProfile && (
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#181A22] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors whitespace-nowrap shrink-0"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
            <span>{editing ? 'Fechar edição' : 'Personalizar'}</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <p className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl px-4 py-2.5">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-xl px-4 py-2.5">
          {errorMessage}
        </p>
      )}

      {/* Inline Profile Customization Drawer */}
      {isOwnProfile && editing && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-transparent border-0 p-0 sm:bg-[#FFFDF7] sm:dark:bg-[#181A22] sm:border sm:border-[#2A2018]/12 sm:dark:border-[#F4EFE6]/12 sm:rounded-2xl sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 shadow-none sm:shadow-[0_2px_10px_rgba(34,28,24,0.04)]"
        >
          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Nome artístico
            </label>
            <input
              type="text"
              required
              minLength={PROFILE_LIMITS.displayNameMin}
              maxLength={PROFILE_LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Especialidade / Estilo
            </label>
            <input
              type="text"
              maxLength={PROFILE_LIMITS.specialtyMax}
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Ex.: Nanquim, Aquarela, Concept Art"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Usuário do Letterboxd (para grupo Cinema e Top Filmes)
            </label>
            <input
              type="text"
              maxLength={PROFILE_LIMITS.letterboxdMax}
              value={letterboxdUsername}
              onChange={(e) => setLetterboxdUsername(e.target.value)}
              placeholder="Ex.: seuusuario ou https://letterboxd.com/seuusuario/"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Biografia
            </label>
            <textarea
              rows={3}
              maxLength={PROFILE_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#1E3A8A] text-white rounded-xl hover:bg-[#172554] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      )}

      {/* 2. Quick Actions Modular 4-Card Grid (Responsive: stacked 1-col on mobile, 4-col on desktop) */}
      {isOwnProfile && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              <Zap className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF]" />
              <span>Ações rápidas</span>
            </div>

            <button
              type="button"
              onClick={() => setShowMoreActions((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
            >
              <span>{showMoreActions ? 'Menos' : 'Mais'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showMoreActions ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <div className="sm:bg-[#EDE4D3]/60 sm:dark:bg-[#191B24] sm:rounded-2xl sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Card 1: Editar Perfil */}
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#2D6A4F]/50 dark:hover:border-emerald-400/45 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#2D6A4F]/12 dark:bg-emerald-400/15 text-[#2D6A4F] dark:text-emerald-300 flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  {editing ? 'Cancelar edição' : 'Editar Perfil'}
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Nome, bio e usuário Letterboxd
                </p>
              </div>
            </button>

            {/* Card 2: Postar Arte */}
            <button
              type="button"
              onClick={onOpenPublish}
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#D62822]/45 dark:hover:border-[#FF6B63]/50 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#D62822]/12 dark:bg-[#FF6B63]/15 text-[#D62822] dark:text-[#FF6B63] flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#D62822] dark:group-hover:text-[#FF6B63] transition-colors">
                  Postar Arte
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Enviar desenho ou vídeo curto
                </p>
              </div>
            </button>

            {/* Card 3: Painel ADM (for Admin) OR Estúdio ao Vivo (for Members) */}
            {isAdmin && onOpenAdmin ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#1E3A8A]/50 dark:hover:border-[#7AA2FF]/50 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
              >
                <span className="w-9 h-9 rounded-full bg-[#1E3A8A]/12 dark:bg-[#7AA2FF]/15 text-[#1E3A8A] dark:text-[#7AA2FF] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#1E3A8A] dark:group-hover:text-[#7AA2FF] transition-colors">
                    Painel ADM
                  </p>
                  <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                    Encontros e acervo do coletivo
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate?.('studio')}
                className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#1E3A8A]/50 dark:hover:border-[#7AA2FF]/50 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
              >
                <span className="w-9 h-9 rounded-full bg-[#1E3A8A]/12 dark:bg-[#7AA2FF]/15 text-[#1E3A8A] dark:text-[#7AA2FF] flex items-center justify-center">
                  <PenTool className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#1E3A8A] dark:group-hover:text-[#7AA2FF] transition-colors">
                    Estúdio ao Vivo
                  </p>
                  <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                    Desenhar em sala compartilhada
                  </p>
                </div>
              </button>
            )}

            {/* Card 4: Sair da conta */}
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Sair da conta"
              className="group text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-xl p-4 hover:border-[#B47B2B]/55 dark:hover:border-amber-400/45 transition-all shadow-[0_2px_8px_rgba(34,28,24,0.03)] flex flex-col justify-between gap-4"
            >
              <span className="w-9 h-9 rounded-full bg-[#B47B2B]/14 dark:bg-amber-400/15 text-[#9A6318] dark:text-amber-300 flex items-center justify-center">
                <LogOut className="w-4 h-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] group-hover:text-[#D62822] dark:group-hover:text-[#FF6B63] transition-colors">
                  Sair da conta
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                  Encerrar sessão atual
                </p>
              </div>
            </button>
          </div>

          {showMoreActions && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate?.('studio')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 hover:border-[#1E3A8A]/45 transition-colors text-left"
              >
                <PenTool className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF] shrink-0" />
                <span className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Abrir Estúdio ao Vivo
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('cinema')}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 hover:border-[#D62822]/45 transition-colors text-left"
              >
                <Clapperboard className="w-4 h-4 text-[#D62822] dark:text-[#FF6B63] shrink-0" />
                <span className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Ir para Grupo Cinema
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleOpenTopFilmModal('letterboxd')}
                disabled={topFilms.length >= TOP_FILM_LIMITS.maxFilms}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 hover:border-[#1E3A8A]/45 disabled:opacity-50 transition-colors text-left"
              >
                <RefreshCw className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF] shrink-0" />
                <span className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                  Importar do Letterboxd
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Modular "Para você hoje" & Metrics Bento Grid */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Para você hoje
          </h2>
          <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
            Notas do ateliê, estatísticas do portfólio e aparência do sistema.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Card: Bio + Vintage Atelier Desk Illustration */}
          <div className="lg:col-span-7 bg-transparent border-0 p-0 sm:bg-[#FFFDF7] sm:dark:bg-[#181A22] sm:border sm:border-[#2A2018]/10 sm:dark:border-[#F4EFE6]/10 sm:rounded-2xl sm:p-7 sm:shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-3 flex-1 w-full">
              <p className="text-xs font-semibold text-[#685D53] dark:text-[#A89F93]">
                Sobre o artista
              </p>
              {viewedProfile.bio ? (
                <p className="font-serif text-base text-[#221C18] dark:text-[#F4EFE6] leading-relaxed">
                  {viewedProfile.bio}
                </p>
              ) : (
                <p className="text-sm text-[#685D53] dark:text-[#A89F93] leading-relaxed">
                  {isOwnProfile
                    ? 'Sua mesa está pronta. Escreva uma breve apresentação sobre seus traços, materiais favoritos e gostos de cinema.'
                    : 'Este artista ainda não adicionou uma biografia ao cartão do coletivo.'}
                </p>
              )}

              {isOwnProfile && !viewedProfile.letterboxdUsername && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors"
                  >
                    <span>Conectar perfil do Letterboxd</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <VintageAtelierIllustration />
          </div>

          {/* Right Modular Column: Metrics Summary + Appearance Settings */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-transparent border-y border-[#2A2018]/10 dark:border-[#F4EFE6]/10 py-4 sm:py-6 sm:px-6 sm:bg-[#FFFDF7] sm:dark:bg-[#181A22] sm:border sm:rounded-2xl sm:shadow-[0_2px_10px_rgba(34,28,24,0.04)] grid grid-cols-3 divide-x divide-[#2A2018]/10 dark:divide-[#F4EFE6]/10 text-center">
              <div className="px-2">
                <p className="font-mono tabular-nums text-2xl font-bold text-[#221C18] dark:text-[#F4EFE6]">
                  {artworks.length}
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-1">
                  Publicações
                </p>
              </div>
              <div className="px-2">
                <p className="font-mono tabular-nums text-2xl font-bold text-[#D62822] dark:text-[#FF6B63]">
                  {totalLikes}
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-1">
                  Curtidas
                </p>
              </div>
              <div className="px-2">
                <p className="font-mono tabular-nums text-2xl font-bold text-[#1E3A8A] dark:text-[#7AA2FF]">
                  {topFilms.length}/4
                </p>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-1">
                  Top Filmes
                </p>
              </div>
            </div>

            {isOwnProfile && (
              <div className="bg-transparent border-0 p-0 sm:bg-[#FFFDF7] sm:dark:bg-[#181A22] sm:border sm:border-[#2A2018]/10 sm:dark:border-[#F4EFE6]/10 sm:rounded-2xl sm:p-5 sm:shadow-[0_2px_10px_rgba(34,28,24,0.04)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                    Configurações de Usuário · Aparência
                  </p>
                  <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                    Alternar entre papel claro e tinta noturna
                  </p>
                </div>
                <ThemeModeToggle isDark={isDark} onToggle={onToggleTheme} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Top Filmes Modular Card Grid */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#2A2018]/10 dark:border-[#F4EFE6]/10 mb-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              Top Filmes
            </h2>
            <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
              Seleção pessoal de cinema — escolha própria ou importada do Letterboxd.
            </p>
          </div>

          {isOwnProfile && topFilms.length < TOP_FILM_LIMITS.maxFilms && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleOpenTopFilmModal('letterboxd')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#181A22] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                <span>Puxar do Letterboxd</span>
              </button>
              <button
                type="button"
                onClick={() => void handleOpenTopFilmModal('manual')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-white" />
                <span>Adicionar Filme</span>
              </button>
            </div>
          )}
        </div>

        {topFilms.length === 0 ? (
          <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-dashed border-[#2A2018]/18 dark:border-[#F4EFE6]/15 rounded-2xl p-8 text-center">
            <p className="text-sm text-[#685D53] dark:text-[#A89F93]">
              {isOwnProfile
                ? 'Adicione até 4 filmes favoritos por escolha própria ou importando do seu Letterboxd.'
                : 'Este membro ainda não definiu seus Top Filmes.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {topFilms.map((film) => (
              <article
                key={film.id}
                className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_2px_8px_rgba(34,28,24,0.03)]"
              >
                <div className="relative aspect-[2/3] bg-[#EDE4D3] dark:bg-[#20232E] overflow-hidden">
                  <TopFilmPoster posterUrl={film.posterUrl} title={film.title} year={film.year} />
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveTopFilm(film.id)}
                      aria-label={`Remover ${film.title}`}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#1E3A8A]/90 text-white hover:bg-[#D62822] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-white" />
                    </button>
                  )}
                </div>

                <div className="p-3.5 space-y-1">
                  <h3 className="font-serif text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] line-clamp-1">
                    {film.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#685D53] dark:text-[#A89F93]">
                    {film.year && <span className="font-mono">{film.year}</span>}
                    {film.year && <span aria-hidden="true">·</span>}
                    <span>{film.source === 'letterboxd' ? 'Letterboxd' : 'Escolha própria'}</span>
                  </div>
                  {film.rating > 0 && (
                    <p className="text-xs text-[#D62822] dark:text-[#FF6B63] font-medium pt-0.5">
                      {formatStarsText(film.rating)}
                    </p>
                  )}
                  {film.letterboxdUrl && (
                    <a
                      href={film.letterboxdUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors pt-1"
                    >
                      <span>Abrir no Letterboxd</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* 5. Artist's Portfolio Grid */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-[#2A2018]/10 dark:border-[#F4EFE6]/10 mb-6">
          <h2 className="font-serif text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Grade de Desenhos e Vídeos
          </h2>
          <span className="text-xs font-mono text-[#685D53] dark:text-[#A89F93] tabular-nums">
            {artworks.length} {artworks.length === 1 ? 'item' : 'itens'}
          </span>
        </div>

        <ArtworkGrid
          artworks={artworks}
          likedIds={likedIds}
          currentUserId={user?.uid}
          isAdmin={isAdmin}
          onToggleLike={onToggleLike}
          onSelectArtwork={onSelectArtwork}
          onDeleteArtwork={isOwnProfile || isAdmin ? onDeleteArtwork : undefined}
        />
      </div>

      {/* Top Film Picker Modal */}
      {topFilmModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="top-film-modal-title"
        >
          <div className="bg-[#FFFDF7] dark:bg-[#181A22] rounded-2xl border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto relative shadow-2xl">
            <button
              type="button"
              onClick={() => setTopFilmModalOpen(false)}
              aria-label="Fechar janela"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2
              id="top-film-modal-title"
              className="font-serif text-xl font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-1"
            >
              Adicionar aos Top Filmes
            </h2>
            <p className="text-xs text-[#685D53] dark:text-[#A89F93] mb-5">
              Escolha um filme manualmente ou puxe direto do seu diário público do Letterboxd.
            </p>

            <div className="flex gap-1 p-1 bg-[#EDE4D3]/75 dark:bg-[#20232E] rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setTopFilmMode('manual')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  topFilmMode === 'manual'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Escolha própria
              </button>
              <button
                type="button"
                onClick={() => setTopFilmMode('letterboxd')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  topFilmMode === 'letterboxd'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
                }`}
              >
                Via Letterboxd
              </button>
            </div>

            {topFilmMode === 'manual' ? (
              <form onSubmit={handleAddManualTopFilm} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                      Título do filme
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={TOP_FILM_LIMITS.titleMax}
                      value={filmTitle}
                      onChange={(e) => setFilmTitle(e.target.value)}
                      placeholder="Ex.: Cidade de Deus"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">Ano</label>
                    <input
                      type="text"
                      maxLength={TOP_FILM_LIMITS.yearMax}
                      value={filmYear}
                      onChange={(e) => setFilmYear(e.target.value)}
                      placeholder="2002"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                    Sua nota
                  </label>
                  <StarRatingInput value={filmRating} onChange={setFilmRating} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                    Pôster (opcional)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FAF5EC] dark:bg-[#20232E] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] cursor-pointer hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handlePosterUpload}
                        disabled={uploadingPoster}
                        className="sr-only"
                      />
                      <Upload className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                      <span>{uploadingPoster ? 'Enviando...' : 'Enviar imagem'}</span>
                    </label>
                    {filmPosterUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilmPosterUrl('');
                          setFilmPosterPublicId('');
                        }}
                        className="text-xs text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63]"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </div>

                {topFilmError && (
                  <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    {topFilmError}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTopFilmModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingTopFilm || uploadingPoster}
                    className="px-5 py-2 text-xs font-semibold bg-[#D62822] text-white rounded-xl hover:bg-[#B91C1C] disabled:opacity-60 transition-colors"
                  >
                    {savingTopFilm ? 'Salvando...' : 'Salvar nos Top Filmes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lbQueryUser}
                    onChange={(e) => setLbQueryUser(e.target.value)}
                    placeholder="Seu usuário do Letterboxd..."
                    className="flex-1 px-3.5 py-2 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                  />
                  <button
                    type="button"
                    disabled={lbLoading}
                    onClick={() => void handleFetchLetterboxdForTop()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172554] disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-white ${lbLoading ? 'animate-spin' : ''}`} />
                    <span>{lbLoading ? 'Buscando...' : 'Sincronizar'}</span>
                  </button>
                </div>

                {lbError && (
                  <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    {lbError}
                  </p>
                )}
                {topFilmError && (
                  <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    {topFilmError}
                  </p>
                )}

                {lbItems.length > 0 && (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {lbItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={savingTopFilm}
                        onClick={() => void handlePickLetterboxdTopFilm(item)}
                        className="w-full text-left p-2.5 rounded-xl border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 bg-[#FAF5EC] dark:bg-[#20232E] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors flex items-center gap-3"
                      >
                        <div className="w-10 aspect-[2/3] rounded overflow-hidden bg-[#EDE4D3] dark:bg-[#181A22] shrink-0">
                          <TopFilmPoster
                            posterUrl={item.posterUrl}
                            title={item.filmTitle}
                            year={item.filmYear}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] truncate">
                            {item.filmTitle}{' '}
                            {item.filmYear && (
                              <span className="font-mono text-xs text-[#685D53] dark:text-[#A89F93]">
                                ({item.filmYear})
                              </span>
                            )}
                          </p>
                          {item.rating > 0 && (
                            <p className="text-xs text-[#D62822] dark:text-[#FF6B63]">{formatStarsText(item.rating)}</p>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] shrink-0">
                          + Adicionar
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
