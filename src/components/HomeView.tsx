import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Images,
  MapPin,
  PenTool,
  Plus,
} from 'lucide-react';
import { HERO_STUDIO_IMAGE } from '../data/archiveShowcase';
import type { AppView, ArtworkPost, MeetupPost } from '../types';
import { ArtworkGrid } from './ArtworkGrid';

interface HomeViewProps {
  meetups: MeetupPost[];
  featuredArtworks: ArtworkPost[];
  likedIds: Set<string>;
  isAdmin: boolean;
  currentUserId?: string | null;
  onNavigate: (view: AppView) => void;
  onToggleLike: (artwork: ArtworkPost) => void;
  onSelectArtwork: (artwork: ArtworkPost) => void;
  onSelectAuthor: (authorId: string) => void;
}

export function HomeView({
  meetups,
  featuredArtworks,
  likedIds,
  isAdmin,
  currentUserId,
  onNavigate,
  onToggleLike,
  onSelectArtwork,
  onSelectAuthor,
}: HomeViewProps) {
  const [showOtherMeetups, setShowOtherMeetups] = useState(false);
  const [activeOtherIndex, setActiveOtherIndex] = useState(0);

  const featuredMeetup = meetups[0] || null;
  const otherMeetups = meetups.slice(1);
  const safeOtherIndex =
    otherMeetups.length > 0 ? Math.min(activeOtherIndex, otherMeetups.length - 1) : 0;
  const currentOtherMeetup = otherMeetups[safeOtherIndex] || null;

  const handlePrevOther = () => {
    if (otherMeetups.length <= 1) return;
    setActiveOtherIndex((prev) => (prev <= 0 ? otherMeetups.length - 1 : prev - 1));
  };

  const handleNextOther = () => {
    if (otherMeetups.length <= 1) return;
    setActiveOtherIndex((prev) => (prev >= otherMeetups.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-14 pb-20">
      {/* Borderless Clean Hero Explanation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <h1 className="font-brand text-5xl sm:text-6xl lg:text-7xl font-normal tracking-[0.02em] text-[#221C18] dark:text-[#F4EFE6] leading-[1.02] mb-6">
                Creat Crew
              </h1>
              <p className="font-serif italic text-base sm:text-lg text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed max-w-xl mb-8">
                Um espaço criado para amantes de arte, seja desenho ou cinema, nos conectamos para compartilhar referencias e fortalecer a cena artistica de Palmas-TO. Acompanhe nossos encontros presenciais, compartilhe seu processo criativo e evolua seu traço aqui na comunidade. Nossos agenda é mensal. Para contato: creatcrew63@gmail.com ou @creat.crew no insta
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#536e82] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <PenTool className="w-4 h-4 text-white" />
                <span>Abrir Estúdio ao Vivo</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('portfolio')}
                className="group inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#536e82] text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explorar Portfólio</span>
                <ArrowRight className="w-4 h-4 bg-[#536e82] text-[#1E3A8A] dark:text-[#7AA2FF] group-hover:text-[#D62822] dark:group-hover:text-[#FF6B63] transition-colors" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="sm:h-full sm:min-h-[380px] rounded-2xl overflow-hidden bg-[#EDE4D3] dark:bg-[#1E202B] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
              <img
                src={HERO_STUDIO_IMAGE}
                alt="Cadernos abertos, publicações e caneta sobre mesa de estúdio — Experience, Document, Repeat"
                referrerPolicy="no-referrer"
                className="w-full h-auto sm:h-full object-contain sm:object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Collective Drawing Meetups Section (Admin-Managed Home Screen Posts) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              Encontros de Desenho
            </h2>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
              Convocatórias e registros oficiais do coletivo publicados pela administração.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#536e82] text-white text-xs font-semibold hover:bg-[#172554] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Novo Post de Encontro</span>
            </button>
          )}
        </div>

        <div className="space-y-6">
          {featuredMeetup && (() => {
            const hasImage = Boolean(featuredMeetup.imageUrl);
            const hasText = Boolean(featuredMeetup.title || featuredMeetup.content);

            return (
              <article
                key={featuredMeetup.id}
                className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(34,28,24,0.04)]"
              >
                <div
                  className={
                    hasImage && hasText
                      ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch'
                      : 'block'
                  }
                >
                  {hasImage && (
                    <div
                      className={
                        hasText
                          ? 'lg:col-span-6 bg-[#EDE4D3] dark:bg-[#20232E] min-h-[260px]'
                          : 'w-full max-h-[520px] bg-[#EDE4D3] dark:bg-[#20232E] overflow-hidden'
                      }
                    >
                      <img
                        src={featuredMeetup.imageUrl}
                        alt={featuredMeetup.title || 'Encontro de desenho do coletivo Creat Crew'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {hasText && (
                    <div
                      className={`${
                        hasImage ? 'lg:col-span-6' : 'w-full'
                      } bg-white dark:bg-[#14161e] p-6 sm:p-10 flex flex-col justify-between gap-6`}
                    >
                      <div>
                        {(featuredMeetup.eventDate || featuredMeetup.location) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#685D53] dark:text-[#A89F93] mb-3">
                            {featuredMeetup.eventDate && (
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#D62822] dark:text-[#FF6B63]" />
                                <span>{featuredMeetup.eventDate}</span>
                              </span>
                            )}
                            {featuredMeetup.location && (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                                <span>{featuredMeetup.location}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {featuredMeetup.title && (
                          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug mb-3">
                            {featuredMeetup.title}
                          </h3>
                        )}

                        {featuredMeetup.content && (
                          <p className="text-sm sm:text-base text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed whitespace-pre-line">
                            {featuredMeetup.content}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10 flex items-center justify-between text-xs text-[#685D53] dark:text-[#A89F93]">
                        <span>Publicado por {featuredMeetup.authorName}</span>
                        {featuredMeetup.isArchiveFallback && <span>Exemplo do coletivo</span>}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })()}

          {otherMeetups.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowOtherMeetups((prev) => !prev)}
                aria-expanded={showOtherMeetups}
                className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-3 px-5 py-3 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-white dark:bg-[#181A22] text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Images className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                  <span>Outros encontros ({otherMeetups.length})</span>
                </span>
                {showOtherMeetups ? (
                  <ChevronUp className="w-4 h-4 text-[#685D53] dark:text-[#A89F93]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#685D53] dark:text-[#A89F93]" />
                )}
              </button>

              {showOtherMeetups && currentOtherMeetup && (
                <div className="mt-4 bg-white dark:bg-[#14161e] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(34,28,24,0.04)]">
                  <div className="relative bg-[#EDE4D3] dark:bg-[#20232E]">
                    {currentOtherMeetup.imageUrl ? (
                      <div className="w-full aspect-[4/3] sm:aspect-[16/9] max-h-[500px] flex items-center justify-center overflow-hidden">
                        <img
                          src={currentOtherMeetup.imageUrl}
                          alt={currentOtherMeetup.title || `Registro de encontro ${safeOtherIndex + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-full py-12 px-6 text-center text-sm text-[#685D53] dark:text-[#A89F93]">
                        Registro sem imagem
                      </div>
                    )}

                    {otherMeetups.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevOther}
                          aria-label="Encontro anterior"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-[#14161e]/90 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 text-[#221C18] dark:text-[#F4EFE6] flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-[#1E202B] transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextOther}
                          aria-label="Próximo encontro"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-[#14161e]/90 border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 text-[#221C18] dark:text-[#F4EFE6] flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-[#1E202B] transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="p-5 sm:p-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#685D53] dark:text-[#A89F93]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        {currentOtherMeetup.eventDate && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#D62822] dark:text-[#FF6B63]" />
                            <span>{currentOtherMeetup.eventDate}</span>
                          </span>
                        )}
                        {currentOtherMeetup.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                            <span>{currentOtherMeetup.location}</span>
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums">
                        {safeOtherIndex + 1} / {otherMeetups.length}
                      </span>
                    </div>

                    {(currentOtherMeetup.title || currentOtherMeetup.content) && (
                      <div>
                        {currentOtherMeetup.title && (
                          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug mb-2">
                            {currentOtherMeetup.title}
                          </h3>
                        )}
                        {currentOtherMeetup.content && (
                          <p className="text-sm text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed whitespace-pre-line">
                            {currentOtherMeetup.content}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#685D53] dark:text-[#A89F93]">
                      <span>Publicado por {currentOtherMeetup.authorName}</span>

                      {otherMeetups.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          {otherMeetups.map((item, idx) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setActiveOtherIndex(idx)}
                              aria-label={`Ver encontro ${idx + 1}`}
                              className={`h-2 rounded-full transition-all ${
                                idx === safeOtherIndex
                                  ? 'w-6 bg-[#1E3A8A] dark:bg-[#7AA2FF]'
                                  : 'w-2 bg-[#2A2018]/20 dark:bg-[#F4EFE6]/20 hover:bg-[#2A2018]/40 dark:hover:bg-[#F4EFE6]/40'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Featured Portfolio Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
              Destaques
            </h2>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
              Publicações mais recentes compartilhadas pelos membros do Creat Crew.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('portfolio')}
            className="group text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:text-[#D62822] dark:hover:text-[#FF6B63] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Ver grade completa</span>
            <ArrowRight className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF] group-hover:text-[#D62822] dark:group-hover:text-[#FF6B63] transition-colors" />
          </button>
        </div>

        <ArtworkGrid
          artworks={featuredArtworks}
          likedIds={likedIds}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          onToggleLike={onToggleLike}
          onSelectArtwork={onSelectArtwork}
          onSelectAuthor={onSelectAuthor}
        />
      </section>
    </div>
  );
}
