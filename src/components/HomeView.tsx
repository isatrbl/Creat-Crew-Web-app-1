import { ArrowRight, Calendar, MapPin, PenTool, Plus } from 'lucide-react';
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
              <p className="font-serif italic text-lg sm:text-xl text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed max-w-xl mb-8">
                Um espaço criado para desenhistas compartilharem estudos em grade, desenharem lado a lado em tempo real e acompanharem os próximos encontros presenciais do coletivo.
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

        <div className="space-y-8">
          {meetups.map((meetup, index) => {
            const hasImage = Boolean(meetup.imageUrl);
            const hasText = Boolean(meetup.title || meetup.content);

            return (
              <article
                key={meetup.id}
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
                        src={meetup.imageUrl}
                        alt={meetup.title || 'Encontro de desenho do coletivo Creat Crew'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {hasText && (
                    <div
                      className={`${
                        hasImage ? 'lg:col-span-6' : 'w-full'
                      } ${index === 0 ? 'bg-white dark:bg-[#14161e]' : ''} p-6 sm:p-10 flex flex-col justify-between gap-6`}
                    >
                      <div>
                        {(meetup.eventDate || meetup.location) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#685D53] dark:text-[#A89F93] mb-3">
                            {meetup.eventDate && (
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#D62822] dark:text-[#FF6B63]" />
                                <span>{meetup.eventDate}</span>
                              </span>
                            )}
                            {meetup.location && (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                                <span>{meetup.location}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {meetup.title && (
                          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug mb-3">
                            {meetup.title}
                          </h3>
                        )}

                        {meetup.content && (
                          <p className="text-sm sm:text-base text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed whitespace-pre-line">
                            {meetup.content}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10 flex items-center justify-between text-xs text-[#685D53] dark:text-[#A89F93]">
                        <span>Publicado por {meetup.authorName}</span>
                        {meetup.isArchiveFallback && <span>Exemplo do coletivo</span>}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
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
