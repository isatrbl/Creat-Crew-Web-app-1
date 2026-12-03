import { Film, Heart, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ArtworkPost } from '../types';

interface ArtworkGridProps {
  artworks: ArtworkPost[];
  likedIds: Set<string>;
  currentUserId?: string | null;
  isAdmin?: boolean;
  onToggleLike: (artwork: ArtworkPost) => void;
  onSelectArtwork: (artwork: ArtworkPost) => void;
  onSelectAuthor?: (authorId: string) => void;
  onDeleteArtwork?: (artworkId: string) => void;
}

function MediaTile({ artwork }: { artwork: ArtworkPost }) {
  const [broken, setBroken] = useState(false);

  if (broken || !artwork.mediaUrl) {
    return (
      <div className="w-full h-full bg-[#EDE4D3] dark:bg-[#20232E] flex flex-col items-center justify-center p-6 text-center">
        <ImageIcon className="w-7 h-7 text-[#1E3A8A] dark:text-[#7AA2FF] mb-2" />
        <span className="text-xs font-medium text-[#685D53] dark:text-[#A89F93] line-clamp-2">{artwork.title}</span>
      </div>
    );
  }

  if (artwork.mediaType === 'video') {
    return (
      <div className="relative w-full h-full bg-zinc-950">
        <video
          src={artwork.mediaUrl}
          muted
          loop
          playsInline
          preload="metadata"
          onMouseEnter={(e) => {
            void e.currentTarget.play().catch(() => {});
          }}
          onMouseLeave={(e) => {
            e.currentTarget.pause();
            e.currentTarget.currentTime = 0;
          }}
          onError={() => setBroken(true)}
          className="w-full h-full object-cover"
        />
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#FFFDF7]/95 dark:bg-[#181A22]/95 text-[#1E3A8A] dark:text-[#7AA2FF] border border-[#1E3A8A]/15 dark:border-[#F4EFE6]/15 text-[11px] font-semibold">
          <Film className="w-3 h-3 text-[#D62822] dark:text-[#FF6B63]" />
          Vídeo
        </span>
      </div>
    );
  }

  return (
    <img
      src={artwork.mediaUrl}
      alt={artwork.title}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function ArtworkGrid({
  artworks,
  likedIds,
  currentUserId,
  isAdmin,
  onToggleLike,
  onSelectArtwork,
  onSelectAuthor,
  onDeleteArtwork,
}: ArtworkGridProps) {
  if (artworks.length === 0) {
    return (
      <div className="border border-dashed border-[#2A2018]/18 dark:border-[#F4EFE6]/15 rounded-2xl p-12 text-center bg-[#FFFDF7] dark:bg-[#181A22]">
        <p className="font-serif text-lg font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-1">
          Nenhuma publicação encontrada nesta grade
        </p>
        <p className="text-sm text-[#685D53] dark:text-[#A89F93]">
          Publique um desenho ou vídeo curto para inaugurar este espaço.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {artworks.map((artwork) => {
        const isLiked = likedIds.has(artwork.id);
        const canDelete =
          !artwork.isArchiveFallback &&
          Boolean(onDeleteArtwork) &&
          (currentUserId === artwork.authorId || isAdmin);

        return (
          <article
            key={artwork.id}
            className="group bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_8px_rgba(34,28,24,0.03)] transition-all duration-200 hover:shadow-md dark:hover:border-[#F4EFE6]/20"
          >
            <button
              type="button"
              onClick={() => onSelectArtwork(artwork)}
              className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE4D3] dark:bg-[#20232E] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D62822]"
            >
              <MediaTile artwork={artwork} />
            </button>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => onSelectArtwork(artwork)}
                  className="text-left font-serif text-base font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors line-clamp-1"
                >
                  {artwork.title}
                </button>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#685D53] dark:text-[#A89F93]">
                  <span>{artwork.medium}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px]">{artwork.authorCrewId}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#2A2018]/8 dark:border-[#F4EFE6]/10 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectAuthor?.(artwork.authorId)}
                  className="flex items-center gap-2 min-w-0 text-left hover:opacity-80 transition-opacity"
                >
                  {artwork.authorAvatarUrl ? (
                    <img
                      src={artwork.authorAvatarUrl}
                      alt={artwork.authorName}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {artwork.authorName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#4B4036] dark:text-[#D5CDC0] truncate">
                    {artwork.authorName}
                  </span>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteArtwork?.(artwork.id)}
                      aria-label={`Excluir ${artwork.title}`}
                      className="p-1.5 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleLike(artwork)}
                    aria-label={isLiked ? 'Remover curtida' : 'Curtir obra'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isLiked
                        ? 'bg-red-50 dark:bg-red-950/60 text-[#D62822] dark:text-[#FF6B63]'
                        : 'text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        isLiked
                          ? 'fill-[#D62822] text-[#D62822] dark:fill-[#FF6B63] dark:text-[#FF6B63]'
                          : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                      }`}
                    />
                    <span className="font-mono tabular-nums">{artwork.likesCount}</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
