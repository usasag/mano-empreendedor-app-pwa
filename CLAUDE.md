# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Rede Pró-Família — a Next.js 16 PWA for the UDV community: marketplace (buyer/seller), courses/learning (student/instructor), mentorship, events, resources, support tickets, and admin/metrics. Primary language is Brazilian Portuguese (pt-BR); user-facing strings go through the i18n system (pt-BR → en-US).

## Commands

```bash
npm run dev          # Dev server at localhost:3000 (PWA disabled in dev)
npm run build        # Production build
npm run lint         # ESLint (eslint-config-next)
npm run typecheck    # tsc --noEmit
npm test             # Vitest (watch mode)
npm test -- --run                              # Run once, no watch
npm test -- src/features/auth/store.test.ts    # Single test file

# Data / ops scripts (tsx)
npm run seed                            # Seed Firestore with sample data
npm run seed:content                    # Seed tutorials + platforms
npm run create:cdu-admin                # Create CDU global admin
npm run backfill:mentorship-timestamps  # Fix legacy timestamps
npm run test-firebase                   # Validate Firebase connection/config
npm run test:mail                       # Send a Resend test email
```

After code changes, verify with `npm run typecheck` and `npm run lint` (and `npm test -- --run` when touching tested modules). Do NOT start dev servers, builds, or deploys without explicit user approval.

## Architecture

**Frontend**: Next.js 16 App Router + React 19 (React Compiler enabled), Chakra UI v3 + Framer Motion, Turbopack. TypeScript strict mode. Import alias `@/` → `src/` (configured in both `tsconfig.json` and `vitest.config.ts`).

**State**: two distinct layers —
- **Zustand** (`src/features/*/store.ts`) for domain/app state. One `useFeatureNameStore` hook per feature. Stores own Firebase listeners (e.g. `onAuthStateChanged` in `auth/store.ts`) and orchestrate service calls.
- **React Query** for server cache, concentrated in `metrics` dashboard hooks (30s polling, `staleTime: 60s`, no refetch on focus).

**Provider order matters** (`src/lib/providers.tsx`): Chakra → React Query → LanguageProvider → AuthInitializer → analytics/notification/onboarding/purchase initializers. Auth must initialize before user-specific behavior.

**Backend**: Firebase Cloud Functions v2 in `functions/src` (runtime `nodejs20` per `firebase.json`). Firestore triggers for stores/products/courses/enrollments/mentorship/tickets/events/resources/users/reviews all funnel into a single `dispatchNotification()` pipeline (`functions/src/`) handling in-app + push + locale-aware email (Resend). This central dispatch is the single notification policy point — extend it rather than adding parallel notification paths.

**Data platform**:
- **Firestore** is the primary DB. Rules in `firestore.rules`, indexes in `firestore.indexes.json`. User profiles live at `users/{userId}`.
- **Cloudflare R2** (S3-compatible, via `@aws-sdk/client-s3`) for file storage. Edge API routes at `src/app/api/storage/presign` (presigned PUT URLs) and `.../delete`. Config via `R2_*` env vars. This is replacing Firebase Storage — prefer R2 routes for new uploads.
- **MongoDB** (`src/lib/mongodb.ts`) — a thin `mongoDb.collection(name)` wrapper recently introduced. Config via `MONGODB_URI` / `MONGODB_DATABASE`.

**Auth gate**: `src/middleware.ts` is a lightweight default-deny gate using a `__session` cookie (set client-side by AuthInitializer). It is NOT cryptographic — real enforcement is Firestore rules + API routes. Edit `PUBLIC_ROUTES` / `PUBLIC_PREFIXES` there when adding public pages.

**Deployment**: Firebase Hosting rewrites all traffic to the SSR function `ssrmercadoprofamiliaapp` (us-central1). `firebase deploy` for full deploy; `firebase deploy --only hosting:preview` for preview. **Never deploy without asking first.**

## Conventions

**Feature module pattern** (`src/features/<name>/`): `store.ts` (Zustand state + actions) · `services.ts` (pure functions doing Firebase/API calls, no store access) · `hooks.ts` · `components/` · `*.test.ts`. Components consume the store via hooks and trigger backend work through store actions, which call services.

**Types**: defined per domain in `src/types/*.ts` (`user.ts`, `store.ts`, `course.ts`, …) and re-exported from `src/types/index.ts`.

**i18n**: custom system in `src/lib/i18n` (`LanguageProvider`, `getMessage()` key-path lookup, `{placeholder}` interpolation, BRL/date formatters). Locales `pt-BR` (default) and `en-US`; resolved from `profile.languagePreference` then `app.locale` in localStorage. Always route translatable strings through it; do NOT translate names/titles/proper nouns. Translations are PT-BR → EN-US only.

**Testing**: Vitest + Testing Library, jsdom environment, setup in `vitest.setup.ts`. Mock Firebase with `vi.mock()` (see `src/features/auth/store.test.ts`).

**Logging**: use `createLogger(scope)` from `src/lib/logger.ts`.

**UI**: use the custom Chakra wrappers in `src/components/ui/*`, theme in `src/theme`, icons from `react-icons`. Forms use react-hook-form + Zod. Rich text uses TipTap.

## Graphify

A code knowledge graph lives in `graphify-out/`. Before answering architecture/codebase questions, consult `graphify-out/GRAPH_REPORT.md` (god nodes, community structure) and `graphify-out/wiki/index.md` if present. After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost). The top god nodes (high-connectivity hotspots to treat carefully): page `loadData()` loaders, route `GET()` handlers, `getSellerDashboardMetrics()`, `getInstructorDashboardMetrics()`, `dispatchNotification()`.
