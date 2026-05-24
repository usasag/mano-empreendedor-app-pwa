# Comprehensive Architecture Breakdown — Mano Empreendedor App (PWA)

## 1) Executive Summary

This project is a large, production-oriented Next.js 16 PWA for the UDV community, combining:

- marketplace (buyer + seller flows)
- courses/learning (student + instructor flows)
- mentorship
- events/resources/tickets
- admin and metrics operations
- Firebase-based backend + Cloud Functions notification/event pipeline

Current state: the app is functional and broad in scope, with significant evolution already done in backend reliability, i18n foundation, and admin/observability features, but still in an active stabilization phase (many modified files in working tree, test runtime environment issue in this machine, and pending SSR deployment ownership/runtime hygiene follow-up).

---

## 2) Sources Used for This Breakdown

Primary references:

- `graphify-out/GRAPH_REPORT.md`
- `README.md`
- `BACKEND_AUDIT.md`
- `I18N_SPRINT_PLAN_EN.md`
- `.github/copilot-instructions.md`

Additional code/config inspection:

- `package.json`, `functions/package.json`, `firebase.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.ts`
- `src/lib/providers.tsx`, `src/lib/i18n/*`, `src/lib/firebase.ts`, `src/lib/firebase-admin.ts`
- `src/features/*/store.ts` and key service/hook files
- `functions/src/index.ts`, `functions/src/triggers/*`, `functions/src/helpers/*`

---

## 3) Topology and High-Level Architecture

### 3.1 Frontend

- Framework: Next.js 16 (App Router), React 19, TypeScript strict mode
- UI system: Chakra UI v3 + Framer Motion
- PWA: `@ducanh2912/next-pwa` with production-only SW, frontend nav caching, online reload
- Data access: Firebase Client SDK (Auth, Firestore, Storage)
- State layers:
  - Zustand for domain/app state
  - React Query for cache + polling in metrics paths

### 3.2 Backend

- Firebase Cloud Functions v2 (Node.js 20 runtime aligned in config)
- Firestore-triggered automation for stores/products/courses/enrollments/mentorship/tickets/events/resources/users/reviews
- Central notification dispatch pipeline (`dispatchNotification`) for:
  - in-app notifications
  - push
  - email (Resend)
- Firebase Hosting rewrite to SSR function `ssrmercadoprofamiliaapp` (us-central1)

### 3.3 Data Platform

- Firestore default DB + indexes/rules
- Storage rules configured
- Auth providers: email/password + Google Sign-In

---

## 4) Graphify-Based Structural Signals

From `graphify-out/GRAPH_REPORT.md`:

- Corpus: 305 files, ~204k words
- Graph: 859 nodes, 920 edges, 258 communities
- Most connected “god nodes”:
  1. `loadData()`
  2. `GET()`
  3. `getSellerDashboardMetrics()`
  4. `getInstructorDashboardMetrics()`
  5. `dispatchNotification()`

Interpretation:

- The system is currently organized around a few high-connectivity orchestration points:
  - page-level loaders
  - metrics aggregation services
  - notification dispatch
- This is normal for a fast-moving product, but these are the key maintainability pressure zones.

Notable community clusters include:

- admin activity + moderation workflows
- metrics aggregation and funneling logic
- notification and messaging pipeline
- onboarding/auth/navigation and UI shell behavior

---

## 5) Feature/Domain Architecture (Current)

Core domains under `src/features` + `src/app`:

- Auth/profile/onboarding
- Marketplace + my-store + product detail
- Learn/my-courses/lessons
- Mentorship (mentor discovery + requests)
- Events/resources/tickets
- Reviews
- Cart + purchases/WhatsApp checkout intent flow
- Admin + metrics (operations and analytics)

Pattern quality is good and consistent in many areas:

- feature module pattern (store + services + components + tests)
- Firebase service calls mostly in service layer
- stores act as orchestration and UI state layer

---

## 6) Deep Dive: State Management

State is intentionally split into two categories:

1) Domain/application state (Zustand)
2) Server/query cache state (React Query)

### 6.1 Global provider composition

`src/lib/providers.tsx` composes:

- Chakra provider
- React Query client (staleTime 60s, no refetch on window focus)
- LanguageProvider
- AuthInitializer
- Analytics bootstrap
- Notification initializer
- onboarding and purchase trackers

This sequence is important: auth initializes before notification/user-specific behavior.

### 6.2 Zustand stores (11 identified)

- `auth/store.ts`
  - identity source of truth for user/profile/loading/initialized/logout status
  - owns auth lifecycle (`onAuthStateChanged`) and profile hydration
  - role enforcement for CDU admin cases
- `marketplace/store.ts`
  - dual-mode seller/buyer state
  - selected store + products + market filters
- `cart/store.ts`
  - persisted cart (`zustand/middleware/persist`)
  - product + course cart items
  - grouping by store and WhatsApp handoff helpers
- `learn/store.ts`
  - courses, active course, enrollments, enrollment/progress actions
- `notifications/store.ts`
  - unread counts, notifications list, push enablement, preference updates
  - manages live subscription cleanup to avoid listener leaks
- `events`, `resources`, `tickets`, `mentorship`, `reviews`, `purchases` stores
  - domain-specific loading/actions/filtering

### 6.3 React Query usage

React Query is concentrated in analytics/metrics hooks:

- dashboard queries with 30s polling
- infinite query for paginated audit logs
- retry/staleness tuned for operational dashboards

### 6.4 State architecture strengths

- Clear separation between interactive UI state and data-fetch orchestration
- Store actions hide backend complexity from page components
- Persistent cart improves PWA experience and checkout continuity
- Notification/Auth initializers include defensive guards against duplicate initialization

### 6.5 State architecture risks/opportunities

- Some heavy async logic remains in store actions (could be further isolated into domain services/use-cases)
- Metrics service is very large and becoming a hotspot
- Multiple stores do broad refresh after writes (can optimize with incremental local updates where safe)

---

## 7) Backend and Event-Driven Pipeline

### 7.1 Trigger surface

`functions/src/index.ts` exports triggers for:

- stores, products
- courses, enrollments
- mentorship requests
- tickets (+ message created)
- events, resources
- users, reviews

### 7.2 Notification dispatch core

`dispatchNotification()` currently does:

1. create in-app notification
2. fetch user doc once (preference/email/locale extraction)
3. conditional push send
4. conditional email send with locale-aware title/message fallback

This centralization is a major architecture win (single policy point).

### 7.3 Backend audit findings incorporated

From `BACKEND_AUDIT.md` and inspected code:

- runtime mismatch remediation applied (`nodejs20` alignment)
- added try/catch resilience in notification trigger paths
- reduced redundant preference/email/locale reads by reusing user doc
- locale lookup logic consolidated in preferences helper
- product review owner lookup optimized with fast-path metadata keys before expensive fallback scanning

Remaining risk:

- potential framework function token/runtime drift requiring one-time function recreation for SSR function.

---

## 8) Internationalization Architecture (Current + Target)

### 8.1 Current implementation

- custom i18n infrastructure in `src/lib/i18n`
- supported locales: `pt-BR` and `en-US`
- default locale: `pt-BR`
- `LanguageProvider` resolves locale from:
  - `profile.languagePreference` if authenticated
  - local storage fallback (`app.locale`)
- helper functions:
  - `getMessage()` key-path lookup
  - interpolation via `{placeholder}` replacement
  - formatting helpers for BRL/date with locale

### 8.2 Planned/target evolution

`I18N_SPRINT_PLAN_EN.md` proposes migration to `next-intl` with namespace coverage across all major domains, including Cloud Functions text and email templates.

### 8.3 Current maturity

- foundation exists and works for bilingual toggle path
- translation coverage is partial and still being expanded by feature/module
- backend locale-aware notifications are already integrated in dispatch pipeline

---

## 9) Test Coverage and Quality Status

### 9.1 Structural coverage snapshot

Detected test footprint:

- 11 test files
- 31 test cases (it/test)

Coverage focus currently includes:

- auth sign-up flows and error handling
- cart/WhatsApp message formatting
- enrollment security/rules-oriented behavior
- marketplace service query constraints (bounded query)
- key page-level behavior (events/resources/desapega)
- onboarding/sidebar targeting and storage path parsing

### 9.2 Runtime status in this environment

`npm test -- --run` currently fails here due missing optional Rollup native package:

- `Cannot find module @rollup/rollup-linux-x64-gnu`

So: test suite is present and meaningful, but execution is currently blocked by local dependency state (not by test logic itself).

---

## 10) Cloud and Performance Optimizations

Implemented or observed optimizations:

1. Firestore read/cost reduction
   - dispatch path reuses single user doc
   - review-owner fast-path avoids frequent full-store scans

2. Fault tolerance
   - try/catch wrapping in trigger and dispatch paths reduces cascading failures/retries

3. Query safety patterns
   - explicit limits in service queries (example tested in marketplace services)

4. Metrics degradation strategy
   - metrics service uses controlled fallback behavior when missing index/permission issues are encountered
   - degraded sections reported instead of hard-failing full dashboard

5. Frontend performance
   - PWA nav caching and online reload behavior
   - optimized package imports (Chakra/react-icons)
   - React Query stale/refetch strategy tuned for dashboards

6. Security/hosting posture
   - HSTS header in Firebase Hosting config
   - auth provider controls in firebase config

High-value next cloud optimizations:

- split large metrics service into composable query modules
- move expensive fallback scans to precomputed ownership mappings where possible
- enforce index health checks for dashboard queries
- add function-level SLO/error budget monitoring and alerting

---

## 11) Agent Skills and Tools Used in Building/Improving This Project

Based on project docs and workflow artifacts, the engineering process uses a strong AI-assisted/tooling-assisted loop:

### 11.1 AI/agent guidance assets

- `.github/copilot-instructions.md`
  - establishes architecture conventions, testing conventions, module patterns, and Firebase usage expectations
- `AGENTS.md`
  - operational rules for graphify usage, translation process, and deployment safeguards
- sprint/audit docs (`I18N_SPRINT_PLAN_EN.md`, `BACKEND_AUDIT.md`)
  - act as iteration plans and remediation logs

### 11.2 Tooling ecosystem

- Graphify for code graph and hotspot discovery
- Vitest + Testing Library for automated tests
- Firebase CLI + emulators/deploy pipeline
- TS/ESLint/Next build pipeline
- Data scripts (`seed`, backfill, cleanup, diagnostics)

### 11.3 Practical AI-assisted development pattern observed

1. document desired evolution (sprint plans/prompts)
2. implement in feature modules
3. audit/review architecture hotspots (Graphify + backend audit)
4. harden reliability/cost paths
5. validate via tests/build/typecheck
6. update docs and repeat

---

## 12) Current State Assessment

Overall maturity: high feature breadth, medium-to-high architectural maturity, medium operational hardening, medium test maturity.

What is strong now:

- broad feature set across buyer/seller/instructor/admin/support roles
- coherent module structure and typed codebase
- robust event-driven notification backbone
- meaningful i18n and analytics foundations
- practical cloud-cost and reliability fixes already applied

What is still fragile or in-progress:

- local test runtime dependency health in this environment
- large “god node” service files (especially metrics)
- remaining i18n migration breadth
- SSR function ownership/runtime drift risk needs one-time closure
- repository currently in heavy active-change mode (many modified files)

---

## 13) End-to-End Build/Improve Process (Recommended Codified Flow)

1. Discovery
   - inspect graph hubs and high-cohesion communities
   - identify hotspots and expensive paths

2. Domain planning
   - write sprint plan per domain (auth, marketplace, admin, i18n, backend)

3. Implementation
   - follow feature module pattern
   - keep service/store boundaries clean

4. Hardening
   - add error boundaries and trigger-level defensive wrappers
   - optimize Firestore read paths and add query limits/indexes

5. Verification gates
   - lint, typecheck, tests, build
   - environment sanity checks (deps + Firebase config)

6. Documentation and traceability
   - update audit/sprint docs
   - keep architecture report current

7. Deployment discipline
   - deploy only after explicit go/no-go check
   - keep runtime/function ownership consistent to avoid token drift

---

## 14) Priority Improvement Backlog (Architecture-First)

P0

- Resolve local test execution dependency issue (`@rollup/rollup-linux-x64-gnu`) and restore green CI-equivalent test run
- Confirm/standardize SSR function ownership model and eliminate token/runtime drift risk permanently

P1

- Decompose `src/features/metrics/services.ts` into smaller query/aggregation modules
- Expand test coverage for notifications pipeline and critical store actions
- Add integration-level tests for role-critical flows (seller/instructor/admin)

P2

- Complete i18n migration according to sprint plan (UI + backend text)
- Add stronger observability dashboards for function error rates and degraded metrics sections
- Introduce architecture decision records for major cross-cutting patterns (state, notifications, i18n, metrics)

---

## 15) Conclusion

This is a serious, multi-domain PWA with a credible architecture already in place. The project has moved beyond prototype stage: it has clear modularity, event-driven backend automation, analytics surfaces, and structured AI-assisted engineering processes.

The next leap is not “new features first”; it is architecture tightening in hotspot modules, full test/runtime reliability, and completion of bilingual + operational hardening work. That path will convert current breadth into long-term maintainability and cloud efficiency.
