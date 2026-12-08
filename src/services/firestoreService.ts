import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { ArtistProfile, ArtworkPost, FilmReview, MeetupPost, TopFilm } from '../types';
import {
  validateArtworkInput,
  validateFilmReviewInput,
  validateMeetupInput,
  validateTopFilmInput,
} from '../utils/validation';

function getTimestampMs(value?: unknown): number {
  if (!value) return Date.now();
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object') {
    const obj = value as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') return obj.toMillis();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  return 0;
}

function sortNewest<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
}

export function subscribeMeetups(onData: (items: MeetupPost[]) => void) {
  const path = 'meetups';
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MeetupPost, 'id'>) }));
      onData(sortNewest(items));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeArtworks(onData: (items: ArtworkPost[]) => void) {
  const path = 'artworks';
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArtworkPost, 'id'>) }));
      onData(sortNewest(items));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeProfiles(onData: (items: ArtistProfile[]) => void) {
  const path = 'profiles';
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as ArtistProfile);
      onData(sortNewest(items));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeUserLikes(userId: string, onData: (likedArtworkIds: Set<string>) => void) {
  const path = 'likes';
  const q = query(collectionGroup(db, 'likes'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const set = new Set<string>();
      for (const docSnap of snap.docs) {
        const data = docSnap.data() as { artworkId?: string };
        if (data.artworkId) set.add(data.artworkId);
      }
      onData(set);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeFilmReviews(onData: (items: FilmReview[]) => void) {
  const path = 'filmReviews';
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FilmReview, 'id'>) }));
      onData(sortNewest(items));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeUserFilmLikes(userId: string, onData: (likedReviewIds: Set<string>) => void) {
  const path = 'filmLikes';
  const q = query(collectionGroup(db, 'filmLikes'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const set = new Set<string>();
      for (const docSnap of snap.docs) {
        const data = docSnap.data() as { reviewId?: string };
        if (data.reviewId) set.add(data.reviewId);
      }
      onData(set);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export function subscribeTopFilms(userId: string, onData: (items: TopFilm[]) => void) {
  const path = `profiles/${userId}/topFilms`;
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<TopFilm, 'id'>) }))
        .sort((a, b) => a.rank - b.rank);
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export async function createMeetupPost(
  authorId: string,
  authorName: string,
  input: {
    title: string;
    content: string;
    imageUrl: string;
    imagePublicId?: string;
    eventDate: string;
    location: string;
  },
) {
  const clean = validateMeetupInput(input);
  const newRef = doc(collection(db, 'meetups'));
  const path = `meetups/${newRef.id}`;
  try {
    await setDoc(newRef, {
      authorId,
      authorName: authorName.slice(0, 60) || 'Admin',
      title: clean.title,
      content: clean.content,
      imageUrl: clean.imageUrl,
      imagePublicId: clean.imagePublicId,
      eventDate: clean.eventDate,
      location: clean.location,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMeetupPost(
  meetupId: string,
  input: {
    title: string;
    content: string;
    imageUrl: string;
    imagePublicId?: string;
    eventDate: string;
    location: string;
  },
) {
  const clean = validateMeetupInput(input);
  const path = `meetups/${meetupId}`;
  try {
    await updateDoc(doc(db, 'meetups', meetupId), {
      title: clean.title,
      content: clean.content,
      imageUrl: clean.imageUrl,
      imagePublicId: clean.imagePublicId,
      eventDate: clean.eventDate,
      location: clean.location,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMeetupPost(meetupId: string) {
  const path = `meetups/${meetupId}`;
  try {
    await deleteDoc(doc(db, 'meetups', meetupId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createArtworkPost(
  profile: ArtistProfile,
  input: {
    title: string;
    description: string;
    medium: string;
    mediaUrl: string;
    mediaPublicId?: string;
    mediaType: 'image' | 'video';
  },
) {
  const clean = validateArtworkInput(input);
  const newRef = doc(collection(db, 'artworks'));
  const path = `artworks/${newRef.id}`;
  try {
    await setDoc(newRef, {
      authorId: profile.uid,
      authorName: profile.displayName.slice(0, 60),
      authorCrewId: profile.crewId,
      authorAvatarUrl: profile.avatarUrl.slice(0, 500),
      title: clean.title,
      description: clean.description,
      medium: clean.medium,
      mediaType: clean.mediaType,
      mediaUrl: clean.mediaUrl,
      mediaPublicId: clean.mediaPublicId,
      likesCount: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateArtworkPost(
  artworkId: string,
  input: {
    title: string;
    description: string;
    medium: string;
    mediaUrl: string;
  },
) {
  const path = `artworks/${artworkId}`;
  try {
    await updateDoc(doc(db, 'artworks', artworkId), {
      title: input.title.slice(0, 100),
      description: input.description.slice(0, 500),
      medium: input.medium.slice(0, 50),
      mediaUrl: input.mediaUrl.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteArtworkPost(artworkId: string) {
  const path = `artworks/${artworkId}`;
  try {
    await deleteDoc(doc(db, 'artworks', artworkId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function toggleArtworkLike(
  artworkId: string,
  userId: string,
  currentlyLiked: boolean,
  currentLikesCount: number,
) {
  const artworkRef = doc(db, 'artworks', artworkId);
  const likeRef = doc(db, 'artworks', artworkId, 'likes', userId);
  const path = `artworks/${artworkId}/likes/${userId}`;

  const batch = writeBatch(db);
  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(artworkRef, {
      likesCount: Math.max(0, currentLikesCount - 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      userId,
      artworkId,
      createdAt: serverTimestamp(),
    });
    batch.update(artworkRef, {
      likesCount: currentLikesCount + 1,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createFilmReview(
  profile: ArtistProfile,
  input: {
    filmTitle: string;
    filmYear: string;
    rating: number;
    reviewText: string;
    posterUrl: string;
    posterPublicId?: string;
    source: 'manual' | 'letterboxd';
    letterboxdUrl: string;
    watchedDate: string;
  },
) {
  const clean = validateFilmReviewInput(input);
  const newRef = doc(collection(db, 'filmReviews'));
  const path = `filmReviews/${newRef.id}`;
  try {
    await setDoc(newRef, {
      authorId: profile.uid,
      authorName: profile.displayName.slice(0, 60),
      authorCrewId: profile.crewId,
      authorAvatarUrl: profile.avatarUrl.slice(0, 500),
      authorLetterboxd: (profile.letterboxdUsername || '').slice(0, 40),
      filmTitle: clean.filmTitle,
      filmYear: clean.filmYear,
      rating: clean.rating,
      reviewText: clean.reviewText,
      posterUrl: clean.posterUrl,
      posterPublicId: clean.posterPublicId,
      source: clean.source,
      letterboxdUrl: clean.letterboxdUrl,
      watchedDate: clean.watchedDate,
      likesCount: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteFilmReview(reviewId: string) {
  const path = `filmReviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'filmReviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function toggleFilmReviewLike(
  reviewId: string,
  userId: string,
  currentlyLiked: boolean,
  currentLikesCount: number,
) {
  const reviewRef = doc(db, 'filmReviews', reviewId);
  const likeRef = doc(db, 'filmReviews', reviewId, 'filmLikes', userId);
  const path = `filmReviews/${reviewId}/filmLikes/${userId}`;

  const batch = writeBatch(db);
  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(reviewRef, {
      likesCount: Math.max(0, currentLikesCount - 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      userId,
      reviewId,
      createdAt: serverTimestamp(),
    });
    batch.update(reviewRef, {
      likesCount: currentLikesCount + 1,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addTopFilm(
  userId: string,
  input: {
    title: string;
    year: string;
    posterUrl: string;
    posterPublicId?: string;
    rating: number;
    source: 'manual' | 'letterboxd';
    letterboxdUrl: string;
    rank: number;
  },
) {
  const clean = validateTopFilmInput(input);
  const newRef = doc(collection(db, 'profiles', userId, 'topFilms'));
  const path = `profiles/${userId}/topFilms/${newRef.id}`;
  try {
    await setDoc(newRef, {
      authorId: userId,
      title: clean.title,
      year: clean.year,
      posterUrl: clean.posterUrl,
      posterPublicId: clean.posterPublicId,
      rating: clean.rating,
      source: clean.source,
      letterboxdUrl: clean.letterboxdUrl,
      rank: clean.rank,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeTopFilm(userId: string, filmId: string) {
  const path = `profiles/${userId}/topFilms/${filmId}`;
  try {
    await deleteDoc(doc(db, 'profiles', userId, 'topFilms', filmId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
