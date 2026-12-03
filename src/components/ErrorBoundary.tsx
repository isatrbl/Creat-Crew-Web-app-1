import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocorreu um erro inesperado ao carregar o conteúdo.';
    if (error.message.includes('Missing or insufficient permissions')) {
      friendly = 'Permissão insuficiente para realizar esta ação. Verifique seu login.';
    } else if (error.message.includes('Quota exceeded')) {
      friendly = 'A cota diária de leitura do banco de dados foi atingida. Tente novamente amanhã.';
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5EFE4] dark:bg-[#111218] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 rounded-2xl p-8 text-center">
            <h2 className="font-serif text-2xl font-bold text-[#221C18] dark:text-[#F4EFE6] mb-3">
              Algo interrompeu o estúdio
            </h2>
            <p className="text-sm text-[#685D53] dark:text-[#A89F93] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white rounded-xl hover:bg-[#172554] transition-colors"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
