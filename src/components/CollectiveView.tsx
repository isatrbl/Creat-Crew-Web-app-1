import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ArtistProfile, ArtworkPost } from '../types';

interface CollectiveViewProps {
  profiles: ArtistProfile[];
  artworks: ArtworkPost[];
  onSelectArtist: (profile: ArtistProfile) => void;
}

export function CollectiveView({ profiles, artworks, onSelectArtist }: CollectiveViewProps) {
  const [search, setSearch] = useState('');

  const countsByArtist = useMemo(() => {
    const map = new Map<string, number>();
    for (const art of artworks) {
      map.set(art.authorId, (map.get(art.authorId) || 0) + 1);
    }
    return map;
  }, [artworks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.crewId.toLowerCase().includes(q) ||
        p.specialty.toLowerCase().includes(q),
    );
  }, [profiles, search]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Artistas do Coletivo
          </h1>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
            Diretório de membros com ID único e portfólio individual em grade.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar artista ou ID (CC-...)..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/65 dark:placeholder:text-[#A89F93]/65 focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((artist) => {
          const worksCount = countsByArtist.get(artist.uid) || 0;
          return (
            <button
              key={artist.uid}
              type="button"
              onClick={() => onSelectArtist(artist)}
              className="text-left bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-6 hover:border-[#1E3A8A]/45 dark:hover:border-[#7AA2FF]/45 shadow-[0_2px_8px_rgba(34,28,24,0.03)] hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                {artist.avatarUrl ? (
                  <img
                    src={artist.avatarUrl}
                    alt={artist.displayName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#1E3A8A] text-white font-serif text-xl font-semibold flex items-center justify-center shrink-0">
                    {artist.displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <h2 className="font-serif text-lg font-semibold text-[#221C18] dark:text-[#F4EFE6] truncate">
                    {artist.displayName}
                  </h2>
                  <p className="font-mono text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5">
                    {artist.crewId}
                  </p>
                  <p className="text-xs text-[#685D53] dark:text-[#A89F93] mt-1 truncate">
                    {artist.specialty || 'Ilustração'}
                  </p>
                </div>
              </div>

              {artist.bio && (
                <p className="text-sm text-[#4B4036] dark:text-[#D5CDC0] line-clamp-2 leading-relaxed">
                  {artist.bio}
                </p>
              )}

              <div className="pt-4 border-t border-[#2A2018]/8 dark:border-[#F4EFE6]/10 flex items-center justify-between text-xs text-[#685D53] dark:text-[#A89F93]">
                <span className="font-mono tabular-nums">
                  {worksCount} {worksCount === 1 ? 'obra' : 'obras'}
                </span>
                <span className="font-semibold text-[#1E3A8A] dark:text-[#7AA2FF]">
                  Ver portfólio →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
