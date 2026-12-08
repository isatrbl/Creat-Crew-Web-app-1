import { ExternalLink, Film, Heart, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createFilmReview, deleteFilmReview } from '../services/firestoreService';
import { fetchLetterboxdFeed } from '../services/letterboxdService';
import { MAX_IMAGE_BYTES, uploadMediaFile } from '../services/mediaService';
import type { FilmReview, LetterboxdFeedItem } from '../types';
import { FILM_REVIEW_LIMITS } from '../utils/validation';
import { formatStarsText, StarRatingInput } from './StarRating';

interface CinemaViewProps {
  reviews: FilmReview[];
  likedReviewIds: Set<string>;
  onOpenAuth: () => void;
  onToggleLike: (review: FilmReview) => void;
  onSelectAuthor: (authorId: string) => void;
}

type ReviewFilter = 'all' | 'letterboxd' | 'manual' | 'mine';

function PosterFrame({ posterUrl, title, year }: { posterUrl: string; title: string; year: string }) {
  const [broken, setBroken] = useState(false);

  if (!posterUrl || broken) {
    return (
      <div className="w-full h-full bg-[#172A6E] text-white p-3 flex flex-col justify-between">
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

export function CinemaView({
  reviews,
  likedReviewIds,
  onOpenAuth,
  onToggleLike,
  onSelectAuthor,
}: CinemaViewProps) {
  const { user, profile, isAdmin, updateArtistProfile } = useAuth();
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [search, setSearch] = useState('');

  // Composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTab, setComposerTab] = useState<'letterboxd' | 'manual'>('letterboxd');

  // Letterboxd sync state
  const [lbInput, setLbInput] = useState(profile?.letterboxdUsername || '');
  const [lbLoading, setLbLoading] = useState(false);
  const [lbError, setLbError] = useState<string | null>(null);
  const [lbItems, setLbItems] = useState<LetterboxdFeedItem[]>([]);
  const [lbLoadedUser, setLbLoadedUser] = useState('');
  const [selectedLbItem, setSelectedLbItem] = useState<LetterboxdFeedItem | null>(null);

  // Review form fields
  const [filmTitle, setFilmTitle] = useState('');
  const [filmYear, setFilmYear] = useState('');
  const [rating, setRating] = useState(4);
  const [reviewText, setReviewText] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterPublicId, setPosterPublicId] = useState('');
  const [letterboxdUrl, setLetterboxdUrl] = useState('');
  const [watchedDate, setWatchedDate] = useState('');
  const [source, setSource] = useState<'manual' | 'letterboxd'>('manual');
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter === 'letterboxd' && r.source !== 'letterboxd') return false;
      if (filter === 'manual' && r.source !== 'manual') return false;
      if (filter === 'mine' && r.authorId !== user?.uid) return false;
      if (!q) return true;
      return (
        r.filmTitle.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        r.reviewText.toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, search, user?.uid]);

  const openComposer = async (initialTab: 'letterboxd' | 'manual') => {
    if (!user || !user.emailVerified) {
      onOpenAuth();
      return;
    }
    setComposerTab(initialTab);
    setFormError(null);
    setLbError(null);
    setSelectedLbItem(null);
    const savedLb = profile?.letterboxdUsername || '';
    setLbInput(savedLb);
    setComposerOpen(true);

    if (initialTab === 'letterboxd' && savedLb && lbLoadedUser !== savedLb) {
      await handleLoadLetterboxd(savedLb);
    }
  };

  const handleLoadLetterboxd = async (usernameOverride?: string) => {
    const target = usernameOverride ?? lbInput;
    setLbLoading(true);
    setLbError(null);
    try {
      const result = await fetchLetterboxdFeed(target);
      setLbItems(result.items);
      setLbLoadedUser(result.username);
      setLbInput(result.username);

      if (profile && profile.letterboxdUsername !== result.username) {
        await updateArtistProfile({
          displayName: profile.displayName,
          bio: profile.bio,
          specialty: profile.specialty,
          avatarUrl: profile.avatarUrl,
          letterboxdUsername: result.username,
        });
      }
    } catch (err) {
      setLbError(err instanceof Error ? err.message : 'Erro ao buscar perfil do Letterboxd.');
      setLbItems([]);
    } finally {
      setLbLoading(false);
    }
  };

  const handlePickLetterboxdItem = (item: LetterboxdFeedItem) => {
    setSelectedLbItem(item);
    setFilmTitle(item.filmTitle);
    setFilmYear(item.filmYear);
    setRating(item.rating);
    setReviewText(item.reviewText);
    setPosterUrl(item.posterUrl);
    setPosterPublicId('');
    setLetterboxdUrl(item.link);
    setWatchedDate(item.watchedDate);
    setSource('letterboxd');
    setFormError(null);
  };

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Envie uma imagem JPG, PNG ou WEBP para o pôster.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError('Imagens devem ter no máximo 10 MB.');
      return;
    }
    setUploadingPoster(true);
    setFormError(null);
    try {
      const uploaded = await uploadMediaFile(file, file.name);
      setPosterUrl(uploaded.secure_url);
      setPosterPublicId(uploaded.public_id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Falha ao enviar pôster.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setFormError('Seu perfil ainda está sendo carregado.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await createFilmReview(profile, {
        filmTitle,
        filmYear,
        rating,
        reviewText,
        posterUrl,
        posterPublicId,
        source,
        letterboxdUrl,
        watchedDate,
      });
      setComposerOpen(false);
      setFilmTitle('');
      setFilmYear('');
      setRating(4);
      setReviewText('');
      setPosterUrl('');
      setPosterPublicId('');
      setLetterboxdUrl('');
      setWatchedDate('');
      setSource('manual');
      setSelectedLbItem(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao publicar opinião.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await deleteFilmReview(reviewId);
    } catch {
      // Handled by ErrorBoundary / toast
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10 mb-8">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Grupo Cinema
          </h1>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
            Recompartilhe suas impressões do Letterboxd ou publique novas opiniões sobre filmes com o coletivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void openComposer('letterboxd')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#181A22] text-xs sm:text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4 text-[#1E3A8A] dark:text-[#7AA2FF]" />
            <span>Importar do Letterboxd</span>
          </button>
          <button
            type="button"
            onClick={() => void openComposer('manual')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D62822] text-white text-xs sm:text-sm font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Compartilhar Filme</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDE4D3]/80 dark:bg-[#191B24] rounded-xl w-fit border border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'letterboxd', label: 'Via Letterboxd' },
              { id: 'manual', label: 'Escritos aqui' },
              ...(user ? [{ id: 'mine' as const, label: 'Minhas Opiniões' }] : []),
            ] as { id: ReviewFilter; label: string }[]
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
            placeholder="Buscar filme, membro ou comentário..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/65 dark:placeholder:text-[#A89F93]/65 focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
          />
        </div>
      </div>

      {/* Reviews Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-dashed border-[#2A2018]/18 dark:border-[#F4EFE6]/15 rounded-2xl p-12 text-center">
          <Film className="w-8 h-8 text-[#1E3A8A] dark:text-[#7AA2FF] mx-auto mb-3" />
          <h2 className="font-serif text-lg font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-1">
            Nenhuma resenha compartilhada ainda
          </h2>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93] max-w-md mx-auto">
            Conecte seu perfil do Letterboxd ou escreva diretamente o que achou do último filme que assistiu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((review) => {
            const isLiked = likedReviewIds.has(review.id);
            const canDelete = user?.uid === review.authorId || isAdmin;
            const stars = formatStarsText(review.rating);

            return (
              <article
                key={review.id}
                className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-5 flex flex-col sm:flex-row gap-5 shadow-[0_2px_8px_rgba(34,28,24,0.03)]"
              >
                <div className="w-28 sm:w-32 aspect-[2/3] rounded-xl overflow-hidden border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 shrink-0 bg-[#EDE4D3] dark:bg-[#20232E] self-start">
                  <PosterFrame
                    posterUrl={review.posterUrl}
                    title={review.filmTitle}
                    year={review.filmYear}
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#221C18] dark:text-[#F4EFE6] leading-snug">
                          {review.filmTitle}
                          {review.filmYear && (
                            <span className="font-mono text-sm font-normal text-[#685D53] dark:text-[#A89F93] ml-2">
                              {review.filmYear}
                            </span>
                          )}
                        </h2>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#685D53] dark:text-[#A89F93]">
                          {stars && (
                            <span className="text-[#D62822] dark:text-[#FF6B63] font-medium tracking-tight">
                              {stars}
                            </span>
                          )}
                          {stars && <span aria-hidden="true">·</span>}
                          <span>
                            {review.source === 'letterboxd' ? 'Via Letterboxd' : 'Creat Crew Cinema'}
                          </span>
                          {review.watchedDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{review.watchedDate}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(review.id)}
                          aria-label={`Excluir opinião sobre ${review.filmTitle}`}
                          className="p-1.5 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <p className="mt-3 text-sm text-[#4B4036] dark:text-[#D5CDC0] leading-relaxed whitespace-pre-line">
                      {review.reviewText}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#2A2018]/8 dark:border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectAuthor(review.authorId)}
                        className="flex items-center gap-2 min-w-0 text-left hover:opacity-80 transition-opacity"
                      >
                        {review.authorAvatarUrl ? (
                          <img
                            src={review.authorAvatarUrl}
                            alt={review.authorName}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                            {review.authorName.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] truncate">
                          {review.authorName}
                        </span>
                      </button>

                      {review.letterboxdUrl && (
                        <a
                          href={review.letterboxdUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors shrink-0"
                        >
                          <span aria-hidden="true">·</span>
                          <span>Letterboxd</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike(review)}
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
                      <span className="font-mono tabular-nums">{review.likesCount}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Share Film Review / Import from Letterboxd Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cinema-composer-title"
        >
          <div className="bg-[#FFFDF7] dark:bg-[#181A22] rounded-2xl border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto relative shadow-2xl">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Fechar janela"
              className="absolute top-4 right-4 p-2 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2
              id="cinema-composer-title"
              className="font-serif text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-1"
            >
              Compartilhar Filme no Grupo Cinema
            </h2>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] mb-5">
              Puxe direto do seu perfil no Letterboxd ou escreva sua opinião manualmente.
            </p>

            <div className="flex gap-1 p-1 bg-[#EDE4D3]/75 dark:bg-[#20232E] rounded-xl mb-6 border border-[#2A2018]/8 dark:border-[#F4EFE6]/10">
              <button
                type="button"
                onClick={() => {
                  setComposerTab('letterboxd');
                  setSource('letterboxd');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  composerTab === 'letterboxd'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#685D53] dark:text-[#A89F93]'
                }`}
              >
                Importar do Letterboxd
              </button>
              <button
                type="button"
                onClick={() => {
                  setComposerTab('manual');
                  setSelectedLbItem(null);
                  setSource('manual');
                  setLetterboxdUrl('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  composerTab === 'manual'
                    ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#685D53] dark:text-[#A89F93]'
                }`}
              >
                Escrever Manualmente
              </button>
            </div>

            {composerTab === 'letterboxd' && !selectedLbItem && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={lbInput}
                    onChange={(e) => setLbInput(e.target.value)}
                    placeholder="Seu usuário do Letterboxd (ex.: seuusuario)"
                    className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                  />
                  <button
                    type="button"
                    disabled={lbLoading}
                    onClick={() => void handleLoadLetterboxd()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172554] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-white ${lbLoading ? 'animate-spin' : ''}`} />
                    <span>{lbLoading ? 'Buscando...' : 'Sincronizar Diário'}</span>
                  </button>
                </div>

                {lbError && (
                  <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    {lbError}
                  </p>
                )}

                {lbItems.length > 0 && (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    <p className="text-xs text-[#685D53] dark:text-[#A89F93]">
                      Selecione um filme assistido por <strong>@{lbLoadedUser}</strong> para recompartilhar:
                    </p>
                    {lbItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePickLetterboxdItem(item)}
                        className="w-full text-left p-3 rounded-xl border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 bg-[#FAF5EC] dark:bg-[#20232E] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors flex items-start gap-3"
                      >
                        <div className="w-12 aspect-[2/3] rounded overflow-hidden bg-[#EDE4D3] dark:bg-[#181A22] shrink-0">
                          <PosterFrame
                            posterUrl={item.posterUrl}
                            title={item.filmTitle}
                            year={item.filmYear}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                            {item.filmTitle}{' '}
                            {item.filmYear && (
                              <span className="font-mono text-xs text-[#685D53] dark:text-[#A89F93]">
                                ({item.filmYear})
                              </span>
                            )}
                          </p>
                          <div className="text-xs text-[#685D53] dark:text-[#A89F93] mt-0.5 flex items-center gap-2">
                            {item.rating > 0 && (
                              <span className="text-[#D62822] dark:text-[#FF6B63]">
                                {formatStarsText(item.rating)}
                              </span>
                            )}
                            {item.watchedDate && <span className="font-mono">{item.watchedDate}</span>}
                          </div>
                          {item.reviewText && (
                            <p className="text-xs text-[#4B4036] dark:text-[#D5CDC0] line-clamp-2 mt-1">
                              {item.reviewText}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(composerTab === 'manual' || selectedLbItem) && (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                {selectedLbItem && (
                  <div className="flex items-center justify-between bg-[#FAF5EC] dark:bg-[#20232E] border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 rounded-xl px-4 py-2.5 text-xs">
                    <span className="text-[#4B4036] dark:text-[#D5CDC0]">
                      Importado do Letterboxd · você pode editar ou complementar o texto abaixo antes de publicar.
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLbItem(null)}
                      className="font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:underline ml-3 shrink-0"
                    >
                      Trocar filme
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                      Nome do filme
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FILM_REVIEW_LIMITS.filmTitleMax}
                      value={filmTitle}
                      onChange={(e) => setFilmTitle(e.target.value)}
                      placeholder="Ex.: Memórias de um Assassino"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">Ano</label>
                    <input
                      type="text"
                      maxLength={FILM_REVIEW_LIMITS.filmYearMax}
                      value={filmYear}
                      onChange={(e) => setFilmYear(e.target.value)}
                      placeholder="2003"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                    Sua avaliação
                  </label>
                  <StarRatingInput value={rating} onChange={setRating} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                    O que você achou do filme?
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={FILM_REVIEW_LIMITS.reviewTextMax}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Escreva suas impressões sobre fotografia, direção, narrativa ou referências visuais..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FAF5EC] dark:bg-[#20232E] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] cursor-pointer hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePosterUpload}
                      disabled={uploadingPoster}
                      className="sr-only"
                    />
                    <Upload className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                    <span>{uploadingPoster ? 'Enviando...' : 'Enviar imagem do pôster'}</span>
                  </label>
                  {posterUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setPosterUrl('');
                        setPosterPublicId('');
                      }}
                      className="text-xs text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63]"
                    >
                      Remover pôster
                    </button>
                  )}
                </div>

                {formError && (
                  <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="px-4 py-2.5 text-sm font-medium text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingPoster}
                    className="px-5 py-2.5 text-sm font-semibold bg-[#D62822] text-white rounded-lg hover:bg-[#B91C1C] disabled:opacity-60"
                  >
                    {submitting ? 'Publicando...' : 'Publicar no Grupo Cinema'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
