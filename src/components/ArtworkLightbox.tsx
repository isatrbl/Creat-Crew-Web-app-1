import { Heart, X } from 'lucide-react';
import { useEffect } from 'react';
import type { ArtworkPost } from '../types';

interface ArtworkLightboxProps {
  artwork: ArtworkPost | null;
  isLiked: boolean;
  onClose: () => void;
  onToggleLike: (artwork: ArtworkPost) => void;
  onSelectAuthor?: (authorId: string) => void;
}

export function ArtworkLightbox({
  artwork,
  isLiked,
  onClose,
  onToggleLike,
  onSelectAuthor,
}: ArtworkLightboxProps) {
  useEffect(() => {
    if (!artwork) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, onClose]);

  if (!artwork) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg:col-span-8 bg-[#0B0B0B] flex items-center justify-center max-h-[65vh] lg:max-h-[90vh]">
          {artwork.mediaType === 'video' ? (
            <video
              src={artwork.mediaUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full h-full max-h-[65vh] lg:max-h-[90vh] object-contain"
            />
          ) : (
            <img
              src={artwork.mediaUrl}
              alt={artwork.title}
              referrerPolicy="no-referrer"
              className="w-full h-full max-h-[65vh] lg:max-h-[90vh] object-contain"
            />
          )}
        </div>

        <div className="lg:col-span-4 p-6 flex flex-col justify-between bg-[#FFFDF7] dark:bg-[#181A22]">
          <div>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2
                  id="lightbox-title"
                  className="font-serif text-xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug"
                >
                  {artwork.title}
                </h2>
                <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-1">{artwork.medium}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar visualização"
                className="p-2 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {artwork.description && (
              <p className="text-sm text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed mb-6">
                {artwork.description}
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10 space-y-4">
            <button
              type="button"
              onClick={() => {
                onSelectAuthor?.(artwork.authorId);
                onClose();
              }}
              className="w-full flex items-center gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-[#EDE4D3]/60 dark:hover:bg-white/5 transition-colors text-left"
            >
              {artwork.authorAvatarUrl ? (
                <img
                  src={artwork.authorAvatarUrl}
                  alt={artwork.authorName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#1E3A8A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                  {artwork.authorName.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] truncate">
                  {artwork.authorName}
                </p>
                <p className="text-xs font-mono text-[#685D53] dark:text-[#A89F93]">
                  {artwork.authorCrewId}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(artwork)}
              className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                isLiked
                  ? 'bg-[#D62822] text-white hover:bg-[#B91C1C]'
                  : 'bg-[#1E3A8A] text-white hover:bg-[#172554]'
              }`}
            >
              <Heart className={`w-4 h-4 text-white ${isLiked ? 'fill-white' : ''}`} />
              <span>{isLiked ? 'Curtido' : 'Curtir obra'}</span>
              <span className="font-mono tabular-nums">({artwork.likesCount})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
