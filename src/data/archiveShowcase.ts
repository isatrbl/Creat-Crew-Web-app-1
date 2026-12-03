import type { ArtworkPost, ArtistProfile, MeetupPost } from '../types';

export const HERO_STUDIO_IMAGE = '/assets/aistudio/download__51__fe9131ed.jpg';

export const ARCHIVE_MEETUPS: MeetupPost[] = [
  {
    id: 'archive-meetup-urban',
    authorId: 'archive-admin',
    authorName: 'Coordenação Creat Crew',
    title: 'Encontro Aberto de Desenho Urbano — Centro Histórico',
    content:
      'Traga seu sketchbook, nanquim, grafite ou aquarela portátil para uma tarde de observação ao ar livre. Vamos nos reunir na escadaria principal às 15h para desenhar fachadas, movimento de rua e trocar referências no encerramento.',
    imageUrl: '/assets/aistudio/download__50__de1a5cab.jpg',
    eventDate: 'Sábado · 15:00 – 18:30',
    location: 'Escadaria da Praça das Artes',
    isPublic: true,
    isArchiveFallback: true,
  },
];

export const ARCHIVE_ARTWORKS: ArtworkPost[] = [
  {
    id: 'archive-art-page11',
    authorId: 'archive-artist-1',
    authorName: 'Marina Lemos',
    authorCrewId: 'CC-M842K9',
    authorAvatarUrl: '',
    title: 'Página 11 — Trompetista & Retrato 11:11',
    description: 'Caderno de esboços com ilustração em lápis de cor, colagem floral e moldura ornamentada.',
    medium: 'Lápis de Cor & Caneta',
    mediaType: 'image',
    mediaUrl: '/assets/aistudio/p_gina_11_ec6bc922.jpg',
    likesCount: 24,
    isPublic: true,
    isArchiveFallback: true,
  },
  {
    id: 'archive-art-botanical',
    authorId: 'archive-artist-2',
    authorName: 'Rafael Vasconcelos',
    authorCrewId: 'CC-R391P4',
    authorAvatarUrl: '',
    title: 'Folhagem no Vaso & Leque — Caderno de Esboços',
    description: 'Estudo em folha dupla com guache verde, hachuras em nanquim e marcadores sobre papel.',
    medium: 'Guache & Nanquim',
    mediaType: 'image',
    mediaUrl: '/assets/aistudio/P_gina_do_caderno_de_esbo_os_b93f9791.jpg',
    likesCount: 31,
    isPublic: true,
    isArchiveFallback: true,
  },
  {
    id: 'archive-art-cobalt',
    authorId: 'archive-artist-1',
    authorName: 'Marina Lemos',
    authorCrewId: 'CC-M842K9',
    authorAvatarUrl: '',
    title: 'Estudo Duplo em Azul Cobalto & Violeta',
    description: 'Retratos expressivos sobre páginas duplas com base aguada azul e pinceladas em violeta e nanquim.',
    medium: 'Guache & Marcador',
    mediaType: 'image',
    mediaUrl: '/assets/aistudio/download__52__8d7f7f0f.jpg',
    likesCount: 19,
    isPublic: true,
    isArchiveFallback: true,
  },
];

export const ARCHIVE_PROFILES: ArtistProfile[] = [
  {
    uid: 'archive-artist-1',
    crewId: 'CC-M842K9',
    displayName: 'Marina Lemos',
    bio: 'Ilustradora editorial focada em retrato expressivo, carvão e estudos botânicos em guache.',
    specialty: 'Carvão & Guache',
    avatarUrl: '/src/assets/images/avatar_artist_lead_1795878218500.jpg',
    isPublic: true,
  },
  {
    uid: 'archive-artist-2',
    crewId: 'CC-R391P4',
    displayName: 'Rafael Vasconcelos',
    bio: 'Desenhista de arquitetura urbana e cadernos de viagem com bico de pena e aquarela.',
    specialty: 'Nanquim & Urban Sketch',
    avatarUrl: '',
    isPublic: true,
  },
];

export function isLegacyMeetupAsset(meetup: MeetupPost): boolean {
  return (
    meetup.imageUrl.includes('/src/assets/images/') ||
    meetup.title === 'Encontro Aberto de Desenho Urbano — Centro Histórico'
  );
}

export function normalizeShowcaseMeetup(meetup: MeetupPost): MeetupPost {
  if (!isLegacyMeetupAsset(meetup)) return meetup;
  return {
    ...meetup,
    imageUrl: '/assets/aistudio/download__50__de1a5cab.jpg',
  };
}

const LEGACY_ARTWORK_ENTRIES: {
  match: string;
  mediaUrl: string;
  title: string;
  description: string;
  medium: string;
}[] = [
  {
    match: 'art_charcoal_portrait',
    mediaUrl: '/assets/aistudio/p_gina_11_ec6bc922.jpg',
    title: 'Página 11 — Trompetista & Retrato 11:11',
    description:
      'Caderno de esboços com ilustração em lápis de cor, colagem floral e moldura ornamentada.',
    medium: 'Lápis de Cor & Caneta',
  },
  {
    match: 'art_ink_architecture',
    mediaUrl: '/assets/aistudio/P_gina_do_caderno_de_esbo_os_b93f9791.jpg',
    title: 'Folhagem no Vaso & Leque — Caderno de Esboços',
    description:
      'Estudo em folha dupla com guache verde, hachuras em nanquim e marcadores sobre papel.',
    medium: 'Guache & Nanquim',
  },
  {
    match: 'art_botanical_gouache',
    mediaUrl: '/assets/aistudio/download__52__8d7f7f0f.jpg',
    title: 'Estudo Duplo em Azul Cobalto & Violeta',
    description:
      'Retratos expressivos sobre páginas duplas com base aguada azul e pinceladas em violeta e nanquim.',
    medium: 'Guache & Marcador',
  },
];

function findLegacyArtworkReplacement(artwork: ArtworkPost) {
  return LEGACY_ARTWORK_ENTRIES.find((entry) => artwork.mediaUrl.includes(entry.match));
}

export function isLegacyArtworkAsset(artwork: ArtworkPost): boolean {
  return Boolean(findLegacyArtworkReplacement(artwork));
}

export function normalizeShowcaseArtwork(artwork: ArtworkPost): ArtworkPost {
  const replacement = findLegacyArtworkReplacement(artwork);
  if (!replacement) return artwork;
  return {
    ...artwork,
    mediaUrl: replacement.mediaUrl,
    title: replacement.title,
    description: replacement.description,
    medium: replacement.medium,
  };
}
