import type { LetterboxdFeedItem } from '../types';
import { extractLetterboxdUsername } from '../utils/validation';

export async function fetchLetterboxdFeed(rawUsername: string): Promise<{
  username: string;
  profileUrl: string;
  items: LetterboxdFeedItem[];
}> {
  const username = extractLetterboxdUsername(rawUsername);
  if (!username) {
    throw new Error('Informe seu usuário do Letterboxd.');
  }

  const response = await fetch(`/api/letterboxd/${encodeURIComponent(username)}/feed`);
  const data = (await response.json()) as {
    username?: string;
    profileUrl?: string;
    items?: LetterboxdFeedItem[];
    error?: string;
  };

  if (!response.ok || !data.username || !Array.isArray(data.items)) {
    throw new Error(data.error || 'Não foi possível carregar os filmes do Letterboxd.');
  }

  return {
    username: data.username,
    profileUrl: data.profileUrl || `https://letterboxd.com/${data.username}/`,
    items: data.items,
  };
}
