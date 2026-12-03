import { Mail, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, registerWithEmail, authError, clearAuthError } =
    useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch {
      // Handled by AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName);
      }
      onClose();
    } catch {
      // Handled by AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-2xl max-w-md w-full p-6 sm:p-8 relative shadow-2xl">
        <button
          type="button"
          onClick={() => {
            clearAuthError();
            onClose();
          }}
          aria-label="Fechar janela de login"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#1E3A8A] dark:text-[#7AA2FF] hover:text-[#D62822] dark:hover:text-[#FF6B63] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="font-serif text-2xl font-semibold text-[#221C18] dark:text-[#F4EFE6] mb-2">
          Entrar no <span className="font-brand font-normal tracking-[0.02em]">Creat Crew</span>
        </h2>
        <p className="text-sm text-[#685D53] dark:text-[#A89F93] mb-6">
          Conecte seu e-mail para gerar seu ID único do coletivo, publicar desenhos, curtir obras e desenhar em tempo real.
        </p>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172554] transition-colors disabled:opacity-60"
        >
          <Mail className="w-4 h-4 text-white" />
          <span>Entrar com E-mail Google</span>
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#2A2018]/12 dark:bg-[#F4EFE6]/12" />
          <span className="text-xs text-[#685D53] dark:text-[#A89F93] font-medium">ou usar e-mail e senha</span>
          <div className="h-px flex-1 bg-[#2A2018]/12 dark:bg-[#F4EFE6]/12" />
        </div>

        <div className="flex gap-1 p-1 bg-[#EDE4D3]/75 dark:bg-[#20232E] rounded-lg mb-4 border border-[#2A2018]/8 dark:border-[#F4EFE6]/10">
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setMode('login');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#685D53] dark:text-[#A89F93]'
            }`}
          >
            Já tenho conta
          </button>
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setMode('register');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#685D53] dark:text-[#A89F93]'
            }`}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">
                Nome artístico
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex.: Clara Nogueira"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B4036] dark:text-[#C8C0B4] mb-1">Senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
          </div>

          {authError && (
            <p className="text-xs text-[#D62822] dark:text-[#FF8A84] bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3 leading-relaxed">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 bg-[#FAF5EC] dark:bg-[#20232E] text-sm font-semibold text-[#221C18] dark:text-[#F4EFE6] hover:bg-[#EDE4D3] dark:hover:bg-white/10 transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Conectando...'
              : mode === 'login'
                ? 'Entrar com E-mail'
                : 'Cadastrar e verificar e-mail'}
          </button>
        </form>
      </div>
    </div>
  );
}
