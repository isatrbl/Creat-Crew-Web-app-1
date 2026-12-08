import { auth } from '../firebase';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

export interface UploadedMediaResult {
  url: string;
  secure_url: string;
  public_id: string;
  mediaType: 'image' | 'video';
}

export async function uploadMediaFile(
  file: File | Blob,
  filename = 'artwork.png',
): Promise<UploadedMediaResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Faça login para enviar arquivos.');
  }
  if (!user.emailVerified) {
    throw new Error('Verifique seu e-mail para enviar arquivos.');
  }

  const isVideo = file.type.startsWith('video/');
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error('Vídeos devem ter no máximo 20 MB.');
  }
  if (!isVideo && file.size > MAX_IMAGE_BYTES) {
    throw new Error('Imagens devem ter no máximo 10 MB.');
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

  const data = (await response.json()) as {
    url?: string;
    secure_url?: string;
    public_id?: string;
    mediaType?: 'image' | 'video';
    error?: string;
  };
  const secureUrl = data.secure_url || data.url;
  if (!response.ok || !secureUrl || !data.public_id || !data.mediaType) {
    throw new Error(data.error || 'Falha no upload do arquivo.');
  }

  return {
    url: secureUrl,
    secure_url: secureUrl,
    public_id: data.public_id,
    mediaType: data.mediaType,
  };
}
