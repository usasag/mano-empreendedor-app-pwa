# Design: Recursos, Tutoriais e Plataformas

## Arquitetura

### Estrutura de Rotas

```
/resources                → Server Component (página principal com tabs)
  Tab: Tutoriais          → Lista de vídeos how-to
  Tab: Recursos           → Materiais para download (existente)
  Tab: Plataformas        → Diretório de plataformas externas
```

### Firestore Collections

```
tutorials/
  {tutorialId}
    title: string
    description: string
    videoUrl: string          // YouTube embed URL
    thumbnailUrl?: string
    category: string          // "loja" | "cursos" | "compras" | "mentoria" | "suporte" | "admin" | "perfil" | "desapega" | "recursos" | "eventos" | "notificacoes"
    adminOnly: boolean
    order: number
    createdAt: Timestamp
    updatedAt: Timestamp

platforms/
  {platformId}
    name: string
    description: string
    url: string               // External URL
    logoUrl?: string
    category: string          // "formalizacao" | "educacao" | "vendas" | "financas" | "marketing" | "gestao"
    order: number
    createdAt: Timestamp
    updatedAt: Timestamp
```

### Componentes

```
src/features/tutorials/
  types.ts                    // Tutorial type
  services.ts                 // Firestore CRUD
  components/
    TutorialCard.tsx          // Card com thumbnail + título + play
    TutorialList.tsx          // Grid de cards
    TutorialPlayer.tsx        // Modal/inline video player (YouTube embed)

src/features/platforms/
  types.ts                    // Platform type
  services.ts                 // Firestore CRUD
  components/
    PlatformCard.tsx          // Card com logo + nome + descrição + link externo
    PlatformList.tsx          // Grid de cards

src/app/resources/
  page.tsx                    // Server Component: fetch tutorials + resources + platforms
  ResourcesTabs.tsx           // Client Component: tab switching UI
```

### Padrão Server/Client Split

```tsx
// page.tsx (Server Component)
export default async function ResourcesPage() {
  const [tutorials, resources, platforms] = await Promise.all([
    fetchTutorials(),
    fetchResources(),
    fetchPlatforms(),
  ]);

  return (
    <ResourcesTabs
      tutorials={tutorials}
      resources={resources}
      platforms={platforms}
    />
  );
}

// ResourcesTabs.tsx (Client Component)
"use client";
export function ResourcesTabs({ tutorials, resources, platforms }) {
  const [tab, setTab] = useState("tutoriais");
  // ... render tabs and content
}
```

### UI Design

**Tab Bar:**
- 3 tabs horizontais no topo da página
- Ícones: 🎬 Tutoriais | 📄 Recursos | 🌐 Plataformas
- Tab ativa com underline azul (brand.primary)

**Tutorial Card:**
- Thumbnail do vídeo (16:9 aspect ratio)
- Título em bold
- Descrição em 1 linha (truncada)
- Badge de categoria
- Ao clicar: abre player inline ou modal com YouTube embed

**Platform Card:**
- Logo à esquerda (40x40, fallback: primeira letra)
- Nome + descrição à direita
- Botão "Acessar" que abre URL externa em nova aba
- Badge de categoria

### Migração SSR (Fases)

**Fase 1 (neste spec):**
- `/resources` → Server Component

**Fase 2 (spec separado, futuro):**
- `/marketplace`, `/learn`, `/events`, `/mentorship`
- `/` (home) — mais complexo por depender de auth state

### Admin Management

Tutoriais e Plataformas serão gerenciados pela mesma interface admin existente (painel `/admin`), com uma nova seção "Conteúdo" que permite CRUD de tutoriais e plataformas.

### Seed Data

Script `scripts/seed-tutorials-platforms.ts` para popular dados iniciais.

### Translations

Novos keys no sistema i18n:
- `resources.pageTitle` → "Recursos e Tutoriais" / "Resources & Tutorials"
- `resources.tabTutorials` → "Tutoriais" / "Tutorials"
- `resources.tabResources` → "Recursos" / "Resources"
- `resources.tabPlatforms` → "Plataformas" / "Platforms"
- `resources.watchTutorial` → "Assistir" / "Watch"
- `resources.accessPlatform` → "Acessar" / "Access"
- `resources.adminOnly` → "Apenas administradores" / "Admin only"
