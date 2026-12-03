import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ArtworkPost } from '../types';
import { ArtworkGrid } from './ArtworkGrid';

interface PortfolioViewProps {
  artworks: ArtworkPost[];
  likedIds: Set<string>;
  currentUserId?: string | null;
  isAdmin: boolean;
  onOpenPublish: () => void;
  onToggleLike: (artwork: ArtworkPost) => void;
  onSelectArtwork: (artwork: ArtworkPost) => void;
  onSelectAuthor: (authorId: string) => void;
  onDeleteArtwork: (artworkId: string) => void;
}

type MediaFilter = 'all' | 'image' | 'video' | 'mine';

export function PortfolioView({
  artworks,
  likedIds,
  currentUserId,
  isAdmin,
  onOpenPublish,
  onToggleLike,
  onSelectArtwork,
  onSelectAuthor,
  onDeleteArtwork,
}: PortfolioViewProps) {
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((item) => {
      if (filter === 'image' && item.mediaType !== 'image') return false;
      if (filter === 'video' && item.mediaType !== 'video') return false;
      if (filter === 'mine' && item.authorId !== currentUserId) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.authorCrewId.toLowerCase().includes(q) ||
        item.medium.toLowerCase().includes(q)
      );
    });
  }, [artworks, filter, search, currentUserId]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Portfólio do Coletivo
          </h1>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
            Explore desenhos, estudos e vídeos curtos de processo em grade.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPublish}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D62822] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-white" />
          <span>Publicar Desenho ou Vídeo</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE4D3]/80 dark:bg-[#191B24] rounded-xl w-fit border border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'image', label: 'Desenhos' },
              { id: 'video', label: 'Vídeos Curtos' },
              ...(currentUserId ? [{ id: 'mine' as const, label: 'Meus Trabalhos' }] : []),
            ] as { id: MediaFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-[#FFFDF7] dark:bg-[#242733] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                  : 'text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar obra, artista ou ID..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/65 dark:placeholder:text-[#A89F93]/65 focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
          />
        </div>
      </div>

      <ArtworkGrid
        artworks={filtered}
        likedIds={likedIds}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
        onToggleLike={onToggleLike}
        onSelectArtwork={onSelectArtwork}
        onSelectAuthor={onSelectAuthor}
        onDeleteArtwork={onDeleteArtwork}
      />
    </section>
  );
}
