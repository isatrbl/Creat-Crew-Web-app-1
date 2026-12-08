import type { Timestamp } from 'firebase/firestore';

export type AppView = 'home' | 'portfolio' | 'cinema' | 'studio' | 'collective' | 'profile' | 'admin';

export interface ArtistProfile {
  uid: string;
  crewId: string;
  displayName: string;
  bio: string;
  specialty: string;
  avatarUrl: string;
  avatarPublicId?: string;
  letterboxdUsername?: string;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TopFilm {
  id: string;
  authorId: string;
  title: string;
  year: string;
  posterUrl: string;
  posterPublicId?: string;
  rating: number;
  source: 'manual' | 'letterboxd';
  letterboxdUrl: string;
  rank: number;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FilmReview {
  id: string;
  authorId: string;
  authorName: string;
  authorCrewId: string;
  authorAvatarUrl: string;
  authorLetterboxd: string;
  filmTitle: string;
  filmYear: string;
  rating: number;
  reviewText: string;
  posterUrl: string;
  posterPublicId?: string;
  source: 'manual' | 'letterboxd';
  letterboxdUrl: string;
  watchedDate: string;
  likesCount: number;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LetterboxdFeedItem {
  id: string;
  filmTitle: string;
  filmYear: string;
  rating: number;
  watchedDate: string;
  liked: boolean;
  rewatch: boolean;
  link: string;
  posterUrl: string;
  reviewText: string;
}

export interface UserPrivateData {
  uid: string;
  email: string;
  crewId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MeetupPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  imageUrl: string;
  imagePublicId?: string;
  eventDate: string;
  location: string;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  isArchiveFallback?: boolean;
}

export interface ArtworkPost {
  id: string;
  authorId: string;
  authorName: string;
  authorCrewId: string;
  authorAvatarUrl: string;
  title: string;
  description: string;
  medium: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  mediaPublicId?: string;
  likesCount: number;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  isArchiveFallback?: boolean;
}

export interface CollaborativeStroke {
  id: string;
  userId: string;
  userName: string;
  color: string;
  size: number;
  tool: 'pen' | 'marker' | 'eraser';
  points: number[];
  createdAt: number;
}

export interface StudioUserPresence {
  userId: string;
  userName: string;
  crewId: string;
  color: string;
  authenticated: boolean;
  cursor: { x: number; y: number } | null;
}

export interface StudioChatMessage {
  id: string;
  userId: string;
  userName: string;
  crewId: string;
  text: string;
  createdAt: number;
}
