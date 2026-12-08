export const CREW_ID_REGEX = /^CC-[A-Z0-9]{6}$/;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const LETTERBOXD_USERNAME_REGEX = /^[a-zA-Z0-9_]{1,40}$/;

export const MEDIA_PUBLIC_ID_MAX = 255;

export const PROFILE_LIMITS = {
  displayNameMin: 2,
  displayNameMax: 60,
  bioMax: 300,
  specialtyMax: 60,
  avatarUrlMax: 500,
  avatarPublicIdMax: MEDIA_PUBLIC_ID_MAX,
  letterboxdMax: 40,
} as const;

export const TOP_FILM_LIMITS = {
  titleMin: 1,
  titleMax: 120,
  yearMax: 10,
  posterUrlMax: 500,
  posterPublicIdMax: MEDIA_PUBLIC_ID_MAX,
  letterboxdUrlMax: 500,
  maxFilms: 4,
} as const;

export const FILM_REVIEW_LIMITS = {
  filmTitleMin: 1,
  filmTitleMax: 120,
  filmYearMax: 10,
  reviewTextMin: 1,
  reviewTextMax: 2000,
  posterUrlMax: 500,
  posterPublicIdMax: MEDIA_PUBLIC_ID_MAX,
  letterboxdUrlMax: 500,
  watchedDateMax: 30,
} as const;

export const MEETUP_LIMITS = {
  titleMax: 100,
  contentMax: 1500,
  imageUrlMax: 500,
  imagePublicIdMax: MEDIA_PUBLIC_ID_MAX,
  eventDateMax: 60,
  locationMax: 120,
} as const;

export const ARTWORK_LIMITS = {
  titleMin: 1,
  titleMax: 100,
  descriptionMax: 500,
  mediumMax: 50,
  mediaUrlMax: 500,
  mediaPublicIdMax: MEDIA_PUBLIC_ID_MAX,
} as const;

export function generateCrewId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `CC-${suffix}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidMediaUrl(url: string): boolean {
  if (!url || url.length > 500) return false;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/') || url.startsWith('/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePublicId(value?: string): string {
  return (value || '').trim().slice(0, MEDIA_PUBLIC_ID_MAX);
}

export function extractLetterboxdUsername(raw: string): string {
  let value = raw.trim().replace(/^@/, '');
  if (!value) return '';
  if (value.includes('letterboxd.com')) {
    try {
      const normalized = value.startsWith('http') ? value : `https://${value}`;
      const url = new URL(normalized);
      const parts = url.pathname.split('/').filter(Boolean);
      value = parts[0] || '';
    } catch {
      return '';
    }
  }
  value = value.toLowerCase();
  if (!LETTERBOXD_USERNAME_REGEX.test(value)) {
    throw new Error('Usuário do Letterboxd inválido. Use apenas letras, números ou underline.');
  }
  return value;
}

export function validateProfileInput(input: {
  displayName: string;
  bio: string;
  specialty: string;
  avatarUrl: string;
  avatarPublicId?: string;
  letterboxdUsername?: string;
}) {
  const displayName = sanitizeText(input.displayName, PROFILE_LIMITS.displayNameMax);
  const bio = sanitizeText(input.bio, PROFILE_LIMITS.bioMax);
  const specialty = sanitizeText(input.specialty, PROFILE_LIMITS.specialtyMax);
  const avatarUrl = input.avatarUrl.trim().slice(0, PROFILE_LIMITS.avatarUrlMax);
  const avatarPublicId = sanitizePublicId(input.avatarPublicId);
  const letterboxdUsername = input.letterboxdUsername
    ? extractLetterboxdUsername(input.letterboxdUsername)
    : '';

  if (displayName.length < PROFILE_LIMITS.displayNameMin) {
    throw new Error('O nome precisa ter pelo menos 2 caracteres.');
  }
  if (avatarUrl && !isValidMediaUrl(avatarUrl)) {
    throw new Error('URL de avatar inválida.');
  }

  return { displayName, bio, specialty, avatarUrl, avatarPublicId, letterboxdUsername };
}

export function validateTopFilmInput(input: {
  title: string;
  year: string;
  posterUrl: string;
  posterPublicId?: string;
  rating: number;
  source: 'manual' | 'letterboxd';
  letterboxdUrl: string;
  rank: number;
}) {
  const title = sanitizeText(input.title, TOP_FILM_LIMITS.titleMax);
  const year = sanitizeText(input.year, TOP_FILM_LIMITS.yearMax);
  const posterUrl = input.posterUrl.trim().slice(0, TOP_FILM_LIMITS.posterUrlMax);
  const posterPublicId = sanitizePublicId(input.posterPublicId);
  const letterboxdUrl = input.letterboxdUrl.trim().slice(0, TOP_FILM_LIMITS.letterboxdUrlMax);
  const rating = Math.min(5, Math.max(0, Number.isFinite(input.rating) ? input.rating : 0));
  const rank = Math.min(6, Math.max(1, Math.round(input.rank || 1)));

  if (title.length < TOP_FILM_LIMITS.titleMin) {
    throw new Error('Informe o título do filme.');
  }
  if (posterUrl && !isValidMediaUrl(posterUrl)) {
    throw new Error('URL do pôster inválida.');
  }
  if (letterboxdUrl && !isValidMediaUrl(letterboxdUrl)) {
    throw new Error('Link do Letterboxd inválido.');
  }

  return {
    title,
    year,
    posterUrl,
    posterPublicId,
    rating,
    source: input.source,
    letterboxdUrl,
    rank,
  };
}

export function validateFilmReviewInput(input: {
  filmTitle: string;
  filmYear: string;
  rating: number;
  reviewText: string;
  posterUrl: string;
  posterPublicId?: string;
  source: 'manual' | 'letterboxd';
  letterboxdUrl: string;
  watchedDate: string;
}) {
  const filmTitle = sanitizeText(input.filmTitle, FILM_REVIEW_LIMITS.filmTitleMax);
  const filmYear = sanitizeText(input.filmYear, FILM_REVIEW_LIMITS.filmYearMax);
  const reviewText = sanitizeText(input.reviewText, FILM_REVIEW_LIMITS.reviewTextMax);
  const posterUrl = input.posterUrl.trim().slice(0, FILM_REVIEW_LIMITS.posterUrlMax);
  const posterPublicId = sanitizePublicId(input.posterPublicId);
  const letterboxdUrl = input.letterboxdUrl.trim().slice(0, FILM_REVIEW_LIMITS.letterboxdUrlMax);
  const watchedDate = sanitizeText(input.watchedDate, FILM_REVIEW_LIMITS.watchedDateMax);
  const rating = Math.min(5, Math.max(0, Number.isFinite(input.rating) ? input.rating : 0));

  if (filmTitle.length < FILM_REVIEW_LIMITS.filmTitleMin) {
    throw new Error('Informe o nome do filme.');
  }
  if (reviewText.length < FILM_REVIEW_LIMITS.reviewTextMin) {
    throw new Error('Escreva o que você achou do filme.');
  }
  if (posterUrl && !isValidMediaUrl(posterUrl)) {
    throw new Error('URL do pôster inválida.');
  }
  if (letterboxdUrl && !isValidMediaUrl(letterboxdUrl)) {
    throw new Error('Link do Letterboxd inválido.');
  }

  return {
    filmTitle,
    filmYear,
    rating,
    reviewText,
    posterUrl,
    posterPublicId,
    source: input.source,
    letterboxdUrl,
    watchedDate,
  };
}

export function validateMeetupInput(input: {
  title: string;
  content: string;
  imageUrl: string;
  imagePublicId?: string;
  eventDate: string;
  location: string;
}) {
  const title = sanitizeText(input.title, MEETUP_LIMITS.titleMax);
  const content = sanitizeText(input.content, MEETUP_LIMITS.contentMax);
  const imageUrl = input.imageUrl.trim().slice(0, MEETUP_LIMITS.imageUrlMax);
  const imagePublicId = sanitizePublicId(input.imagePublicId);
  const eventDate = sanitizeText(input.eventDate, MEETUP_LIMITS.eventDateMax);
  const location = sanitizeText(input.location, MEETUP_LIMITS.locationMax);

  if (!content && !imageUrl) {
    throw new Error('Escreva um texto ou adicione uma imagem para publicar o encontro.');
  }
  if (imageUrl && !isValidMediaUrl(imageUrl)) {
    throw new Error('URL de imagem inválida.');
  }

  return { title, content, imageUrl, imagePublicId, eventDate, location };
}

export function validateArtworkInput(input: {
  title: string;
  description: string;
  medium: string;
  mediaUrl: string;
  mediaPublicId?: string;
  mediaType: 'image' | 'video';
}) {
  const title = sanitizeText(input.title, ARTWORK_LIMITS.titleMax);
  const description = sanitizeText(input.description, ARTWORK_LIMITS.descriptionMax);
  const medium = sanitizeText(input.medium, ARTWORK_LIMITS.mediumMax) || 'Ilustração';
  const mediaUrl = input.mediaUrl.trim().slice(0, ARTWORK_LIMITS.mediaUrlMax);
  const mediaPublicId = sanitizePublicId(input.mediaPublicId);

  if (title.length < ARTWORK_LIMITS.titleMin) {
    throw new Error('Informe um título para a obra.');
  }
  if (!isValidMediaUrl(mediaUrl)) {
    throw new Error('Envie uma imagem ou vídeo válido.');
  }

  return {
    title,
    description,
    medium,
    mediaUrl,
    mediaPublicId,
    mediaType: input.mediaType,
  };
}
