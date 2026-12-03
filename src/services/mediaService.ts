import { auth } from '../firebase';

export async function uploadMediaFile(
  file: File | Blob,
  filename = 'artwork.png',
): Promise<{ url: string; mediaType: 'image' | 'video' }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Faça login para enviar arquivos.');
  }

  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append('file', file, filename);

  const response = await fetch('/api/media/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = (await response.json()) as { url?: string; mediaType?: 'image' | 'video'; error?: string };
  if (!response.ok || !data.url || !data.mediaType) {
    throw new Error(data.error || 'Falha no upload do arquivo.');
  }

  return { url: data.url, mediaType: data.mediaType };
}
