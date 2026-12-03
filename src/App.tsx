import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { ArtworkLightbox } from './components/ArtworkLightbox';
import { AuthModal } from './components/AuthModal';
import { CinemaView } from './components/CinemaView';
import { CollaborativeStudioView } from './components/CollaborativeStudioView';
import { CollectiveView } from './components/CollectiveView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { PortfolioView } from './components/PortfolioView';
import { ProfileView } from './components/ProfileView';
import { PublishArtworkModal } from './components/PublishArtworkModal';
import { SideMenu } from './components/SideMenu';
import { TopBar } from './components/TopBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  ARCHIVE_ARTWORKS,
  ARCHIVE_MEETUPS,
  ARCHIVE_PROFILES,
  isLegacyArtworkAsset,
  isLegacyMeetupAsset,
  normalizeShowcaseArtwork,
  normalizeShowcaseMeetup,
} from './data/archiveShowcase';
import {
  deleteArtworkPost,
  subscribeArtworks,
  subscribeFilmReviews,
  subscribeMeetups,
  subscribeProfiles,
  subscribeTopFilms,
  subscribeUserFilmLikes,
  subscribeUserLikes,
  toggleArtworkLike,
  toggleFilmReviewLike,
  updateArtworkPost,
  updateMeetupPost,
} from './services/firestoreService';
import type { AppView, ArtistProfile, ArtworkPost, FilmReview, MeetupPost, TopFilm } from './types';

function CreatCrewApp() {
  const { user, profile, isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);

  const [liveMeetups, setLiveMeetups] = useState<MeetupPost[]>([]);
  const [liveArtworks, setLiveArtworks] = useState<ArtworkPost[]>([]);
  const [liveProfiles, setLiveProfiles] = useState<ArtistProfile[]>([]);
  const [liveFilmReviews, setLiveFilmReviews] = useState<FilmReview[]>([]);
  const [viewedTopFilms, setViewedTopFilms] = useState<TopFilm[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [likedFilmReviewIds, setLikedFilmReviewIds] = useState<Set<string>>(new Set());

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [canvasBlob, setCanvasBlob] = useState<Blob | null>(null);
  const [canvasPreview, setCanvasPreview] = useState<string | null>(null);
  const [lightboxArtwork, setLightboxArtwork] = useState<ArtworkPost | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('creat-crew-theme', isDark ? 'dark' : 'light');
    } catch {
      // Storage unavailable
    }
  }, [isDark]);

  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextDark = !isDark;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!docWithTransition.startViewTransition || prefersReducedMotion) {
      document.documentElement.classList.toggle('dark', nextDark);
      setIsDark(nextDark);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = docWithTransition.startViewTransition(() => {
      document.documentElement.classList.toggle('dark', nextDark);
      setIsDark(nextDark);
    });

    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    });
  };

  useEffect(() => {
    const unsubMeetups = subscribeMeetups(setLiveMeetups);
    const unsubArtworks = subscribeArtworks(setLiveArtworks);
    const unsubProfiles = subscribeProfiles(setLiveProfiles);
    const unsubFilms = subscribeFilmReviews(setLiveFilmReviews);
    return () => {
      unsubMeetups();
      unsubArtworks();
      unsubProfiles();
      unsubFilms();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setLikedIds(new Set());
      setLikedFilmReviewIds(new Set());
      return;
    }
    const unsubArtLikes = subscribeUserLikes(user.uid, setLikedIds);
    const unsubFilmLikes = subscribeUserFilmLikes(user.uid, setLikedFilmReviewIds);
    return () => {
      unsubArtLikes();
      unsubFilmLikes();
    };
  }, [user]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const migratedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAdmin || !user?.emailVerified) return;

    for (const m of liveMeetups) {
      if (m.imageUrl !== '/assets/aistudio/download__50__de1a5cab.jpg' && isLegacyMeetupAsset(m) && !migratedIdsRef.current.has(`m:${m.id}`)) {
        migratedIdsRef.current.add(`m:${m.id}`);
        const next = normalizeShowcaseMeetup(m);
        void updateMeetupPost(m.id, {
          title: next.title,
          content: next.content,
          imageUrl: next.imageUrl,
          eventDate: next.eventDate,
          location: next.location,
        }).catch(() => {});
      }
    }

    for (const a of liveArtworks) {
      if (isLegacyArtworkAsset(a) && !migratedIdsRef.current.has(`a:${a.id}`)) {
        migratedIdsRef.current.add(`a:${a.id}`);
        const next = normalizeShowcaseArtwork(a);
        void updateArtworkPost(a.id, {
          title: next.title,
          description: next.description,
          medium: next.medium,
          mediaUrl: next.mediaUrl,
        }).catch(() => {});
      }
    }
  }, [isAdmin, user?.emailVerified, liveMeetups, liveArtworks]);

  const meetups = useMemo(() => {
    const base = liveMeetups.length > 0 ? liveMeetups : ARCHIVE_MEETUPS;
    return base.map(normalizeShowcaseMeetup);
  }, [liveMeetups]);

  const artworks = useMemo(() => {
    const base = liveArtworks.length > 0 ? liveArtworks : ARCHIVE_ARTWORKS;
    return base.map(normalizeShowcaseArtwork);
  }, [liveArtworks]);

  const profiles = useMemo(() => {
    if (liveProfiles.length > 0) return liveProfiles;
    return ARCHIVE_PROFILES;
  }, [liveProfiles]);

  const allProfilesMap = useMemo(() => {
    const map = new Map<string, ArtistProfile>();
    for (const p of ARCHIVE_PROFILES) map.set(p.uid, p);
    for (const p of liveProfiles) map.set(p.uid, p);
    if (profile) map.set(profile.uid, profile);
    return map;
  }, [liveProfiles, profile]);

  const viewedProfile = useMemo(() => {
    if (activeView !== 'profile') return null;
    if (selectedArtistId) {
      return allProfilesMap.get(selectedArtistId) || null;
    }
    return profile;
  }, [activeView, selectedArtistId, allProfilesMap, profile]);

  useEffect(() => {
    if (
      activeView !== 'profile' ||
      !viewedProfile ||
      viewedProfile.uid.startsWith('archive-')
    ) {
      setViewedTopFilms([]);
      return;
    }
    return subscribeTopFilms(viewedProfile.uid, setViewedTopFilms);
  }, [activeView, viewedProfile]);

  const handleToggleLike = async (artwork: ArtworkPost) => {
    if (artwork.isArchiveFallback) {
      showToast('Publique uma obra ou peça ao administrador para ativar o acervo no banco.');
      return;
    }
    if (!user || !user.emailVerified) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await toggleArtworkLike(
        artwork.id,
        user.uid,
        likedIds.has(artwork.id),
        artwork.likesCount,
      );
      if (lightboxArtwork && lightboxArtwork.id === artwork.id) {
        const currentlyLiked = likedIds.has(artwork.id);
        setLightboxArtwork({
          ...lightboxArtwork,
          likesCount: currentlyLiked
            ? Math.max(0, lightboxArtwork.likesCount - 1)
            : lightboxArtwork.likesCount + 1,
        });
      }
    } catch {
      showToast('Não foi possível atualizar a curtida agora.');
    }
  };

  const handleToggleFilmLike = async (review: FilmReview) => {
    if (!user || !user.emailVerified) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await toggleFilmReviewLike(
        review.id,
        user.uid,
        likedFilmReviewIds.has(review.id),
        review.likesCount,
      );
    } catch {
      showToast('Não foi possível atualizar a curtida agora.');
    }
  };

  const handleDeleteArtwork = async (artworkId: string) => {
    try {
      await deleteArtworkPost(artworkId);
      if (lightboxArtwork?.id === artworkId) {
        setLightboxArtwork(null);
      }
      showToast('Publicação removida.');
    } catch {
      showToast('Não foi possível remover a publicação.');
    }
  };

  const handleOpenPublish = () => {
    if (!user || !user.emailVerified) {
      setAuthModalOpen(true);
      return;
    }
    setCanvasBlob(null);
    setCanvasPreview(null);
    setPublishModalOpen(true);
  };

  const handlePublishFromStudio = (blob: Blob, previewUrl: string) => {
    setCanvasBlob(blob);
    setCanvasPreview(previewUrl);
    setPublishModalOpen(true);
  };

  const handleSelectAuthor = (authorId: string) => {
    if (user && authorId === user.uid) {
      setSelectedArtistId(null);
      setActiveView('profile');
      return;
    }
    setSelectedArtistId(authorId);
    setActiveView('profile');
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'profile') {
      setSelectedArtistId(null);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewedProfileArtworks = useMemo(() => {
    if (!viewedProfile) return [];
    return artworks.filter((a) => a.authorId === viewedProfile.uid);
  }, [artworks, viewedProfile]);

  const isViewingOwnProfile = Boolean(
    activeView === 'profile' && (!selectedArtistId || (user && selectedArtistId === user.uid)),
  );

  return (
    <div className="min-h-screen flex flex-col text-[#221C18] dark:text-[#F4EFE6] relative overflow-x-hidden transition-colors duration-200">
      {/* Painterly crimson & linen gradient texture inspired by download(49).jpg */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[url('/assets/aistudio/download__49__7a777b78.jpg')] bg-cover bg-center opacity-[0.16] dark:opacity-[0.10] mix-blend-multiply dark:mix-blend-soft-light blur-[1px] scale-105" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_24%,rgba(251,244,234,0.88)_0%,rgba(247,227,216,0.50)_54%,rgba(196,42,34,0.22)_100%)] dark:bg-[radial-gradient(ellipse_at_50%_24%,rgba(18,15,20,0.82)_0%,rgba(28,17,21,0.56)_58%,rgba(138,26,24,0.28)_100%)]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <TopBar
          activeView={activeView}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onNavigate={handleNavigate}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-[#221C18] dark:bg-[#242733] text-[#FAF5EC] border border-[#E5DCCB]/15 text-xs font-medium px-4 py-3 rounded-xl shadow-lg max-w-sm"
          >
            {toastMessage}
          </div>
        )}

        <div className="flex-1 flex relative z-10 min-w-0">
          <SideMenu
            open={sidebarOpen}
            activeView={activeView}
            isAdmin={isAdmin}
            onSelect={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onCloseMobile={() => setSidebarOpen(false)}
          />

          <main className="flex-1 min-w-0">
            {activeView === 'home' && (
              <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 pb-1">
                <p className="text-xs font-medium text-[#685D53] dark:text-[#A89F93]">
                  Coletivo Creat Crew · Desenho &amp; Cinema
                </p>
              </div>
            )}

        {activeView === 'home' && (
          <HomeView
            meetups={meetups}
            featuredArtworks={artworks.slice(0, 6)}
            likedIds={likedIds}
            isAdmin={isAdmin}
            currentUserId={user?.uid}
            onNavigate={handleNavigate}
            onToggleLike={handleToggleLike}
            onSelectArtwork={setLightboxArtwork}
            onSelectAuthor={handleSelectAuthor}
          />
        )}

        {activeView === 'portfolio' && (
          <PortfolioView
            artworks={artworks}
            likedIds={likedIds}
            currentUserId={user?.uid}
            isAdmin={isAdmin}
            onOpenPublish={handleOpenPublish}
            onToggleLike={handleToggleLike}
            onSelectArtwork={setLightboxArtwork}
            onSelectAuthor={handleSelectAuthor}
            onDeleteArtwork={handleDeleteArtwork}
          />
        )}

        {activeView === 'cinema' && (
          <CinemaView
            reviews={liveFilmReviews}
            likedReviewIds={likedFilmReviewIds}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToggleLike={handleToggleFilmLike}
            onSelectAuthor={handleSelectAuthor}
          />
        )}

        {activeView === 'studio' && (
          <CollaborativeStudioView
            onOpenAuth={() => setAuthModalOpen(true)}
            onPublishCanvas={handlePublishFromStudio}
          />
        )}

        {activeView === 'collective' && (
          <CollectiveView
            profiles={profiles}
            artworks={artworks}
            onSelectArtist={(artist) => handleSelectAuthor(artist.uid)}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            viewedProfile={viewedProfile}
            isOwnProfile={isViewingOwnProfile}
            isAdmin={isAdmin}
            isDark={isDark}
            artworks={viewedProfileArtworks}
            topFilms={viewedTopFilms}
            likedIds={likedIds}
            onBackToCollective={() => handleNavigate('collective')}
            onNavigate={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenPublish={handleOpenPublish}
            onToggleTheme={handleToggleTheme}
            onToggleLike={handleToggleLike}
            onSelectArtwork={setLightboxArtwork}
            onDeleteArtwork={handleDeleteArtwork}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            meetups={meetups}
            hasLiveMeetups={liveMeetups.length > 0}
            hasLiveArtworks={liveArtworks.length > 0}
            onNavigateHome={() => handleNavigate('home')}
          />
        )}
        </main>
      </div>

      <footer className="relative z-10 border-t border-[#2A2018]/12 dark:border-[#F4EFE6]/10 bg-[#FAF5EC]/82 dark:bg-[#15161E]/88 backdrop-blur-md py-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#685D53] dark:text-[#A89F93]">
          <span className="text-sm text-[#221C18] dark:text-[#F4EFE6]">
            <span className="font-brand text-base tracking-[0.02em]">Creat Crew</span> — Coletivo de Desenhistas &amp; Cinema
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
            >
              Encontros
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('portfolio')}
              className="hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
            >
              Portfólio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('cinema')}
              className="hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
            >
              Cinema
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('studio')}
              className="hover:text-[#221C18] dark:hover:text-[#F4EFE6] transition-colors"
            >
              Estúdio ao Vivo
            </button>
          </div>
        </div>
      </footer>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      <PublishArtworkModal
        open={publishModalOpen}
        initialCanvasBlob={canvasBlob}
        initialCanvasPreview={canvasPreview}
        onClose={() => {
          setPublishModalOpen(false);
          if (canvasPreview) URL.revokeObjectURL(canvasPreview);
          setCanvasBlob(null);
          setCanvasPreview(null);
        }}
        onPublished={() => {
          showToast('Obra publicada no portfólio em grade.');
          setActiveView('portfolio');
        }}
      />

      <ArtworkLightbox
        artwork={lightboxArtwork}
        isLiked={lightboxArtwork ? likedIds.has(lightboxArtwork.id) : false}
        onClose={() => setLightboxArtwork(null)}
        onToggleLike={handleToggleLike}
        onSelectAuthor={handleSelectAuthor}
      />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CreatCrewApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
