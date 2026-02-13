# Copilot Instructions for Casa da União (Mano Empreendedor App)

## Project Overview

A Next.js 16 Progressive Web App (PWA) for entrepreneurship and education, featuring a regionalized marketplace and online courses. Built with TypeScript, Chakra UI v3, Firebase (Auth, Firestore, Storage), and React Query. Language: Brazilian Portuguese (pt-BR).

## Build, Test, and Lint Commands

```bash
# Development
npm run dev                    # Start dev server at localhost:3000 (PWA disabled in dev)

# Build and Production
npm run build                  # Build for production
npm start                      # Start production server

# Testing
npm test                       # Run all tests with Vitest
npm test -- src/features/auth/store.test.ts   # Run specific test file

# Linting
npm run lint                   # Run ESLint with Next.js config
```

## Architecture

### Project Structure

```
src/
├── app/                       # Next.js App Router pages (login, marketplace, learn, profile, etc.)
├── features/                  # Feature modules with stores, hooks, and services
│   ├── auth/                  # Authentication (Zustand store + Firebase Auth)
│   ├── marketplace/           # Marketplace & store management (seller/buyer modes)
│   ├── learn/                 # Course platform (enrollments, progress tracking)
│   └── mentorship/            # Mentorship features
├── components/
│   ├── layout/                # AppShell, navigation, providers
│   ├── pwa/                   # PWA install prompt
│   └── ui/                    # Chakra UI component library (50+ components)
├── lib/
│   ├── firebase.ts            # Firebase client SDK initialization
│   ├── firebase-admin.ts      # Firebase Admin SDK for server
│   ├── providers.tsx          # Root providers (Chakra, React Query, Auth)
│   └── constants.ts           # App-wide constants
├── theme/                     # Chakra UI theme customization
└── types/                     # TypeScript type definitions (User, Store, Course, etc.)
```

### State Management

- **Zustand stores** in `features/*/store.ts` for domain-specific state (auth, marketplace, learn)
- **React Query** for server state caching (staleTime: 60s, no refetch on window focus)
- **Firebase listeners** managed in Zustand stores (e.g., `onAuthStateChanged` in auth store)

### Firebase Integration

- **Client SDK**: `src/lib/firebase.ts` exports `auth`, `db`, `storage`
- **Admin SDK**: `src/lib/firebase-admin.ts` for server-side operations
- **Environment variables**: `NEXT_PUBLIC_FIREBASE_*` (see firebase.ts for list)
- **Firestore rules**: `firestore.rules` (indexed in `firestore.indexes.json`)
- **Auth providers**: Email/password + Google Sign-In

### PWA Configuration

- **Plugin**: `@ducanh2912/next-pwa` (configured in `next.config.ts`)
- **Behavior**: Disabled in dev, enabled in production
- **Install prompt**: `<InstallPrompt />` component in root providers
- **Manifest**: `/public/manifest.json`

## Key Conventions

### Feature Module Pattern

Each feature in `src/features/` follows a consistent structure:

```
feature-name/
├── store.ts              # Zustand store with state + actions
├── hooks.ts              # React hooks (if needed)
├── services.ts           # Firebase/API calls (pure functions)
├── components/           # Feature-specific components
└── *.test.ts            # Vitest tests
```

- **Stores**: Export a single `useFeatureNameStore` hook
- **Services**: Pure functions that take params and return promises (no direct store access)
- **Components**: Consume store via hooks, call services via store actions

### Import Aliases

- Use `@/` for all imports from `src/` (configured in `tsconfig.json` and `vitest.config.ts`)
- Examples: `import { auth } from "@/lib/firebase"`, `import type { UserProfile } from "@/types"`

### Firebase Patterns

- **Auth state**: Managed in `src/features/auth/store.ts` with `onAuthStateChanged` listener
- **Initialization**: `<AuthInitializer>` component subscribes to auth state on mount
- **User profiles**: Stored in `users/{userId}` Firestore collection with extended data
- **Dummy config**: Firebase config falls back to dummy values if env vars missing (for type safety)

### Testing Conventions

- **Test files**: `*.test.ts` or `*.test.tsx` in `src/` (Vitest auto-discovers)
- **Environment**: jsdom for DOM testing
- **Mocking**: Use `vi.mock()` for Firebase modules (see `src/features/auth/store.test.ts` example)
- **No setup files**: Vitest config has empty `setupFiles` array

### UI Components

- **Chakra UI v3**: Use components from `@/components/ui/*` (custom wrappers)
- **Provider**: Root `<ChakraProvider>` in `src/lib/providers.tsx`
- **Theming**: Custom theme in `src/theme/index.ts`
- **Icons**: Use `react-icons` (optimized package imports in `next.config.ts`)

### Type Definitions

- **User types**: `UserProfile`, `UserRole`, `BrazilRegion` in `src/types/user.ts`
- **Store types**: `Store`, `Product`, `StoreStatus` in `src/types/store.ts`
- **Course types**: `Course`, `CourseModule`, `Lesson`, etc. in `src/types/course.ts`
- **Export pattern**: Re-exported from `src/types/index.ts` for easy imports

### Next.js Configuration

- **React Compiler**: Enabled (`reactCompiler: true`)
- **Turbopack**: Enabled (empty config object)
- **Optimized imports**: Chakra UI and react-icons automatically optimized
- **Language**: `pt-BR` (set in `app/layout.tsx`)

### Form Handling

- **react-hook-form** with Zod validation (`@hookform/resolvers`)
- Forms typically use Chakra UI field components with controlled inputs

### Rich Text Editing

- **TipTap** editor with extensions for formatting (color, highlight, links, alignment, etc.)
- Used in course content and likely marketplace descriptions

## Firebase Deployment

- **Hosting**: Configured to serve `.next` directory (see `firebase.json`)
- **Location**: `southamerica-east1` (Brazil region)
- **Auth**: Email/password + Google Sign-In enabled

## Development Scripts

### Seeding Mock Data

```bash
npm run seed    # Populate Firestore with sample data (users, stores, products, courses)
```

The seed script (`scripts/seed-data.ts`) creates:
- 3 sample users (entrepreneurs + mentor)
- 2 stores with products
- 3 courses with modules

Customize mock data by editing `scripts/seed-data.ts`.
