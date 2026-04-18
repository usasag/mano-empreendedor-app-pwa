# Mercado Pro-Familia App (PWA)

Plataforma web da comunidade UDV para empreendedorismo, marketplace, cursos, eventos, mentorias e suporte, construída com Next.js, Firebase e Chakra UI.

## Stack

- Next.js 16 (App Router) + React 19
- Firebase Authentication, Firestore, Storage, Functions e Hosting
- Chakra UI 3 + Framer Motion
- Zustand para gerenciamento de estado
- Vitest + Testing Library

## Requisitos

- Node.js 20 (conforme `package.json`)
- npm 10+
- Firebase CLI (`npm i -g firebase-tools`)

## Setup local

1. Instale dependências:

```bash
npm install
```

2. Configure variáveis de ambiente em `.env.local` (e em `functions/.env` quando necessário).

3. Execute o app:

```bash
npm run dev
```

Abra `http://localhost:3000`.

## Scripts principais

- `npm run dev` - ambiente local
- `npm run build` - build de produção
- `npm run start` - inicia build local
- `npm run lint` - lint do projeto
- `npm run typecheck` - checagem TypeScript
- `npm run test` - testes com Vitest
- `npm run seed` - seed de dados
- `npm run create:cdu-admin` - cria admin global CDU
- `npm run backfill:mentorship-timestamps` - corrige timestamps legados
- `npm run test-firebase` - valida conexão/config Firebase
- `npm run cleanup-sessions` - limpa sessões ativas
- `npm run test:mail` - dispara teste de e-mail (Resend)

## Estrutura resumida

- `src/app` - rotas e páginas (App Router)
- `src/features` - módulos por domínio (auth, learn, marketplace, mentorship etc.)
- `src/components` - componentes compartilhados
- `functions/src` - Cloud Functions
- `scripts` - scripts utilitários

## Qualidade

Antes de abrir PR, execute:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Deploy

Deploy principal via Firebase:

```bash
firebase deploy
```

Observações:

- Hosting reescreve para a função SSR `ssrmercadoprofamiliaapp` em `us-central1`.
- Funções usam runtime `nodejs22` definido em `firebase.json`.

## Observabilidade de arquitetura

Este repositório usa Graphify para mapa de código:

- Relatório: `graphify-out/GRAPH_REPORT.md`
- Atualização local: `graphify update .`
