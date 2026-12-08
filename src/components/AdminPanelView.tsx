import { Calendar, Edit3, Image as ImageIcon, MapPin, Plus, Trash2, Upload, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  createArtworkPost,
  createMeetupPost,
  deleteMeetupPost,
  updateMeetupPost,
} from '../services/firestoreService';
import { MAX_IMAGE_BYTES, uploadMediaFile } from '../services/mediaService';
import { ARCHIVE_ARTWORKS, ARCHIVE_MEETUPS } from '../data/archiveShowcase';
import type { MeetupPost } from '../types';
import { MEETUP_LIMITS } from '../utils/validation';

interface AdminPanelViewProps {
  meetups: MeetupPost[];
  hasLiveMeetups: boolean;
  hasLiveArtworks: boolean;
  onNavigateHome: () => void;
}

export function AdminPanelView({
  meetups,
  hasLiveMeetups,
  hasLiveArtworks,
  onNavigateHome,
}: AdminPanelViewProps) {
  const { user, profile, isAdmin } = useAuth();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePublicId, setImagePublicId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isAdmin || !user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-16 text-center">
        <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 rounded-2xl p-10 shadow-xs">
          <h1 className="font-serif text-2xl font-bold text-[#221C18] dark:text-[#F4EFE6] mb-2">
            Acesso restrito ao Painel ADM
          </h1>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93]">
            Apenas administradores autorizados do coletivo Creat Crew podem publicar encontros na tela inicial.
          </p>
        </div>
      </section>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setEventDate('');
    setLocation('');
    setImageUrl('');
    setImagePublicId('');
    setError(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Envie apenas arquivos de imagem (JPG, PNG, WEBP ou GIF) para o encontro.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Imagens devem ter no máximo 10 MB.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFile(file, file.name);
      setImageUrl(uploaded.secure_url);
      setImagePublicId(uploaded.public_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const payload = { title, content, imageUrl, imagePublicId, eventDate, location };
      if (editingId) {
        await updateMeetupPost(editingId, payload);
        setSuccess('Post de encontro atualizado na tela inicial.');
      } else {
        await createMeetupPost(
          user.uid,
          profile?.displayName || user.displayName || 'Coordenação Creat Crew',
          payload,
        );
        setSuccess('Post de encontro publicado na tela inicial.');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar post de encontro.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (post: MeetupPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(post.content);
    setEventDate(post.eventDate);
    setLocation(post.location);
    setImageUrl(post.imageUrl);
    setImagePublicId(post.imagePublicId || '');
    setSuccess(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteMeetupPost(id);
      if (editingId === id) resetForm();
      setSuccess('Post de encontro removido.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir post.');
    }
  };

  const handlePublishStarterArchive = async () => {
    if (!profile) return;
    setSeeding(true);
    setError(null);
    setSuccess(null);
    try {
      if (!hasLiveMeetups) {
        const sample = ARCHIVE_MEETUPS[0];
        await createMeetupPost(user.uid, profile.displayName, {
          title: sample.title,
          content: sample.content,
          imageUrl: sample.imageUrl,
          eventDate: sample.eventDate,
          location: sample.location,
        });
      }
      if (!hasLiveArtworks) {
        for (const art of ARCHIVE_ARTWORKS) {
          await createArtworkPost(profile, {
            title: art.title,
            description: art.description,
            medium: art.medium,
            mediaUrl: art.mediaUrl,
            mediaType: art.mediaType,
          });
        }
      }
      setSuccess('Acervo inaugural salvo no banco de dados com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao publicar acervo inaugural.');
    } finally {
      setSeeding(false);
    }
  };

  const liveMeetups = meetups.filter((m) => !m.isArchiveFallback);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-8 py-10 pb-20 space-y-12">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Painel ADM — Encontros do Coletivo
          </h1>
          <p className="text-sm text-[#685D53] dark:text-[#A89F93] mt-1">
            Adicione um post com imagem e/ou texto para anunciar encontros de desenho na tela inicial do Creat Crew.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateHome}
          className="px-4 py-2 rounded-xl border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FFFDF7] dark:bg-[#181A22] text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors"
        >
          Ver na Tela Inicial →
        </button>
      </div>

      {/* Create / Edit Meetup Post Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_2px_10px_rgba(34,28,24,0.04)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            {editingId ? 'Editar Encontro na Tela Inicial' : 'Novo Post de Encontro na Tela Inicial'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Título do encontro (opcional)
            </label>
            <input
              type="text"
              maxLength={MEETUP_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Encontro de Sketchbook no Museu"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Data e horário (opcional)
            </label>
            <input
              type="text"
              maxLength={MEETUP_LIMITS.eventDateMax}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              placeholder="Ex.: Domingo · 14:30"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
              Local (opcional)
            </label>
            <input
              type="text"
              maxLength={MEETUP_LIMITS.locationMax}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex.: Parque da Independência"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
            Texto / Convite do encontro (opcional se enviar imagem)
          </label>
          <textarea
            rows={4}
            maxLength={MEETUP_LIMITS.contentMax}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escreva os detalhes do encontro, materiais recomendados, ponto de referência..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] placeholder:text-[#685D53]/60 dark:placeholder:text-[#A89F93]/60 border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-xl focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-2">
            Imagem ou Cartaz do Encontro (opcional se escrever texto)
          </label>

          {imageUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 max-h-72 bg-[#EDE4D3] dark:bg-[#20232E]">
              <img
                src={imageUrl}
                alt="Prévia do encontro"
                referrerPolicy="no-referrer"
                className="w-full max-h-72 object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setImageUrl('');
                  setImagePublicId('');
                }}
                aria-label="Remover imagem"
                className="absolute top-3 right-3 p-2 rounded-lg bg-[#1E3A8A]/90 text-white hover:bg-[#D62822] transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          ) : (
            <label className="block border border-dashed border-[#2A2018]/20 dark:border-[#F4EFE6]/20 rounded-xl p-6 text-center cursor-pointer hover:border-[#1E3A8A] dark:hover:border-[#7AA2FF] transition-colors bg-[#FAF5EC] dark:bg-[#20232E]">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageUpload}
                disabled={uploading}
                className="sr-only"
              />
              <Upload className="w-6 h-6 text-[#1E3A8A] dark:text-[#7AA2FF] mx-auto mb-2" />
              <span className="block text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                {uploading ? 'Enviando imagem...' : 'Enviar imagem do encontro'}
              </span>
              <span className="block text-xs text-[#685D53] dark:text-[#A89F93] mt-1">JPG, PNG, WEBP ou GIF</span>
            </label>
          )}
        </div>

        {error && (
          <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3">
            {error}
          </p>
        )}
        {success && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg p-3">
            {success}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          {(!hasLiveMeetups || !hasLiveArtworks) && (
            <button
              type="button"
              disabled={seeding}
              onClick={handlePublishStarterArchive}
              className="text-xs font-semibold text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6] underline underline-offset-4"
            >
              {seeding ? 'Publicando acervo...' : 'Publicar acervo inicial de exemplo no banco'}
            </button>
          )}

          <button
            type="submit"
            disabled={submitting || uploading}
            className="ml-auto inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D62822] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors disabled:opacity-60"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>
              {submitting
                ? 'Publicando...'
                : editingId
                  ? 'Salvar alterações'
                  : 'Publicar na Tela Inicial'}
            </span>
          </button>
        </div>
      </form>

      {/* Published Meetups Management List */}
      <div className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
          Posts Publicados na Tela Inicial ({liveMeetups.length})
        </h2>

        {liveMeetups.length === 0 ? (
          <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-dashed border-[#2A2018]/18 dark:border-[#F4EFE6]/15 rounded-2xl p-8 text-center text-sm text-[#685D53] dark:text-[#A89F93]">
            Nenhum encontro publicado ainda pelo Painel ADM. Enquanto isso, a tela inicial exibe o exemplo inaugural do coletivo.
          </div>
        ) : (
          <div className="space-y-4">
            {liveMeetups.map((post) => (
              <div
                key={post.id}
                className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-5 flex flex-col sm:flex-row items-start justify-between gap-5 shadow-[0_2px_8px_rgba(34,28,24,0.03)]"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {post.imageUrl ? (
                    <img
                      src={post.imageUrl}
                      alt={post.title || 'Encontro'}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 rounded-xl object-cover shrink-0 border border-[#2A2018]/10 dark:border-[#F4EFE6]/10"
                    />
                  ) : (
                    <div className="w-24 h-20 rounded-xl bg-[#EDE4D3] dark:bg-[#20232E] flex items-center justify-center shrink-0 border border-[#2A2018]/8 dark:border-[#F4EFE6]/10">
                      <ImageIcon className="w-5 h-5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <h3 className="font-serif text-base font-semibold text-[#221C18] dark:text-[#F4EFE6] truncate">
                      {post.title || 'Post visual sem título'}
                    </h3>
                    {(post.eventDate || post.location) && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#685D53] dark:text-[#A89F93]">
                        {post.eventDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#D62822] dark:text-[#FF6B63]" />
                            {post.eventDate}
                          </span>
                        )}
                        {post.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                            {post.location}
                          </span>
                        )}
                      </div>
                    )}
                    {post.content && (
                      <p className="text-xs text-[#685D53] dark:text-[#A89F93] line-clamp-2">{post.content}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 bg-[#FAF5EC] dark:bg-[#20232E] text-xs font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3] dark:hover:bg-white/10 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(post.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-[#FAF5EC] dark:bg-[#20232E] text-xs font-semibold text-[#D62822] dark:text-[#FF8A84] hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#D62822] dark:text-[#FF8A84]" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
