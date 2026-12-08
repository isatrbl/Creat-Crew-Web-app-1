import { Upload, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createArtworkPost } from '../services/firestoreService';
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, uploadMediaFile } from '../services/mediaService';
import { ARTWORK_LIMITS } from '../utils/validation';

interface PublishArtworkModalProps {
  open: boolean;
  initialCanvasBlob?: Blob | null;
  initialCanvasPreview?: string | null;
  onClose: () => void;
  onPublished?: () => void;
}

const MEDIUM_OPTIONS = [
  'Ilustração Digital',
  'Nanquim & Bico de Pena',
  'Grafite & Carvão',
  'Aquarela & Guache',
  'Estúdio Colaborativo',
  'Animação / Vídeo Curto',
];

export function PublishArtworkModal({
  open,
  initialCanvasBlob,
  initialCanvasPreview,
  onClose,
  onPublished,
}: PublishArtworkModalProps) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [medium, setMedium] = useState('Ilustração Digital');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<'image' | 'video'>('image');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialCanvasBlob && initialCanvasPreview) {
      setPreviewUrl(initialCanvasPreview);
      setPreviewType('image');
      setMedium('Estúdio Colaborativo');
      setFile(null);
    } else if (!open) {
      setTitle('');
      setDescription('');
      setFile(null);
      setPreviewUrl(null);
      setError(null);
    }
  }, [open, initialCanvasBlob, initialCanvasPreview]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const isVideo = selected.type.startsWith('video/');
    if (isVideo && selected.size > MAX_VIDEO_BYTES) {
      setError('Vídeos devem ter no máximo 20 MB.');
      return;
    }
    if (!isVideo && selected.size > MAX_IMAGE_BYTES) {
      setError('Imagens devem ter no máximo 10 MB.');
      return;
    }
    setError(null);
    setFile(selected);
    setPreviewType(isVideo ? 'video' : 'image');
    if (isVideo && medium !== 'Animação / Vídeo Curto') {
      setMedium('Animação / Vídeo Curto');
    }
    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setError('Seu perfil ainda está sendo preparado. Aguarde um instante.');
      return;
    }

    const mediaBlob = file || initialCanvasBlob;
    if (!mediaBlob) {
      setError('Selecione uma foto de desenho ou vídeo curto para publicar.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFile(
        mediaBlob,
        file ? file.name : 'estudio-creat-crew.png',
      );
      await createArtworkPost(profile, {
        title,
        description,
        medium,
        mediaUrl: uploaded.secure_url,
        mediaPublicId: uploaded.public_id,
        mediaType: uploaded.mediaType,
      });
      onPublished?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível publicar a obra.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >
      <div className="bg-[#FFFDF7] dark:bg-[#181A22] rounded-2xl border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto relative shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela de publicação"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 hover:text-[#D62822] dark:hover:text-[#FF6B63] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="publish-modal-title" className="font-serif text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-1">
          Publicar no Portfólio
        </h2>
        <p className="text-sm text-[#685D53] dark:text-[#A89F93] mb-6">
          Envie uma foto de desenho, ilustração ou vídeo curto de processo (JPG, PNG, WEBP, MP4 ou WEBM).
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!initialCanvasBlob && (
            <label className="block border border-dashed border-[#2A2018]/20 dark:border-[#F4EFE6]/20 rounded-xl p-5 text-center cursor-pointer hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors bg-[#FAF5EC] dark:bg-[#20232E]">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Upload className="w-6 h-6 text-[#1E3A8A] dark:text-[#7AA2FF] mx-auto mb-2" />
              <span className="block text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                {file ? file.name : 'Selecionar imagem ou vídeo curto'}
              </span>
              <span className="block text-xs text-[#685D53] dark:text-[#A89F93] mt-1">
                Máximo: 10 MB (imagens) ou 20 MB (vídeos)
              </span>
            </label>
          )}

          {previewUrl && (
            <div className="rounded-xl overflow-hidden border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 bg-[#EDE4D3] dark:bg-[#20232E] aspect-[4/3]">
              {previewType === 'video' ? (
                <video src={previewUrl} controls className="w-full h-full object-contain bg-black" />
              ) : (
                <img src={previewUrl} alt="Prévia da obra" className="w-full h-full object-contain" />
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Título da obra
            </label>
            <input
              type="text"
              required
              maxLength={ARTWORK_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Estudo de Luz no Parque"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Técnica / Meio
            </label>
            <select
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            >
              {MEDIUM_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Notas de processo (opcional)
            </label>
            <textarea
              rows={3}
              maxLength={ARTWORK_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Materiais utilizados, referências ou história do desenho..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          {error && (
            <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold bg-[#D62822] text-white rounded-lg hover:bg-[#B91C1C] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Publicando...' : 'Publicar obra'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
