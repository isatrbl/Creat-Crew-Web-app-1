# Creat Crew

Plataforma web full-stack para coletivo artístico de desenho e cinema (Palmas-TO), reunindo portfólio colaborativo em grade, encontros presenciais, grupo de cinema integrado ao Letterboxd e um estúdio de desenho em tempo real multiusuário.

🔗 **Demonstração ao vivo:** [https://creat-crew.onrender.com](https://creat-crew.onrender.com)  
> *Nota: a aplicação está hospedada no plano gratuito do Render; caso esteja em repouso após 15 minutos sem acessos, o primeiro carregamento pode levar cerca de 30–50 segundos.*


## Visão Geral das Funcionalidades

- **Página Inicial & Encontros do Coletivo:** Apresentação da comunidade, destaque para o encontro mais recente e carrossel expansível (**"Outros encontros"**) para registros passados, além de vitrine dos destaques mais recentes.
- **Portfólio Colaborativo:** Publicação de ilustrações e vídeos curtos de processo criativo com filtros por mídia, busca, visualização ampliada (lightbox) e sistema de curtidas.
- **Estúdio Colaborativo ao Vivo:** Tela de desenho compartilhada em tempo real (múltiplas salas, cursores ao vivo, ferramentas de desenho, desfazer por autor e chat lateral).
- **Grupo de Cinema & Letterboxd:** Publicação de resenhas com avaliação por estrelas, Top 4 filmes favoritos no perfil e importação automática de diário/avaliações públicas do Letterboxd.
- **Perfis & Painel Administrativo:** ID único de membro (`CC-XXXXXX`), modo claro/escuro e painel ADM protegido para publicação e curadoria de encontros.

---

## Arquitetura da Aplicação

```text
┌──────────────────────────────────────────────────────────┐
│                     Cliente (React SPA)                  │
│   Vite 8 · React 19 · TypeScript · Tailwind CSS 4        │
│   Konva (Canvas 2D) · Three.js · Firebase Client SDK     │
└───────────────┬────────────────────────────┬─────────────┘
                │ HTTPS / WSS (mesma origem) │ Client SDK
                ▼                            ▼
┌───────────────────────────────┐  ┌───────────────────────┐
│   Servidor Node.js (Express)  │  │       Firebase        │
│  • Arquivos estáticos (dist/) │  │  • Authentication     │
│  • POST /api/media/upload     │  │    (Google / E-mail)  │
│  • GET  /api/letterboxd/...   │  │  • Cloud Firestore    │
│  • WebSocket /ws (salas ao    │  │    (Regras & Schema)  │
│    vivo em memória)           │  └───────────────────────┘
└───────┬───────────────┬───────┘
        │               │
        ▼               ▼
┌──────────────┐ ┌──────────────────┐
│  Cloudinary  │ │  Letterboxd RSS  │
│ (Mídia CDN)  │ │  (Feed Público)  │
└──────────────┘ └──────────────────┘
