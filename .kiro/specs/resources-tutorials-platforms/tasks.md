# Tasks: Recursos, Tutoriais e Plataformas

## 1. Create Firestore types and services for Tutorials and Platforms
- [ ] 1.1 Create `src/types/tutorial.ts` with Tutorial interface
- [ ] 1.2 Create `src/types/platform.ts` with Platform interface
- [ ] 1.3 Create `src/features/tutorials/services.ts` with CRUD operations (listTutorials, getTutorial, createTutorial, updateTutorial, deleteTutorial)
- [ ] 1.4 Create `src/features/platforms/services.ts` with CRUD operations (listPlatforms, getPlatform, createPlatform, updatePlatform, deletePlatform)

## 2. Update Firestore rules and indexes
- [ ] 2.1 Add `tutorials` collection rules (read: authenticated, write: admin)
- [ ] 2.2 Add `platforms` collection rules (read: public, write: admin)
- [ ] 2.3 Add indexes for `tutorials` (order ASC) and `platforms` (category ASC, order ASC)

## 3. Create Tutorial UI components
- [ ] 3.1 Create `src/features/tutorials/components/TutorialCard.tsx` — card with thumbnail, title, category badge
- [ ] 3.2 Create `src/features/tutorials/components/TutorialList.tsx` — responsive grid of tutorial cards
- [ ] 3.3 Create `src/features/tutorials/components/TutorialPlayer.tsx` — YouTube embed player (modal or inline)

## 4. Create Platform UI components
- [ ] 4.1 Create `src/features/platforms/components/PlatformCard.tsx` — card with logo, name, description, external link button
- [ ] 4.2 Create `src/features/platforms/components/PlatformList.tsx` — responsive grid of platform cards

## 5. Rebuild /resources page with tabs (Server Component pattern)
- [ ] 5.1 Convert `src/app/resources/page.tsx` to Server Component that fetches data server-side
- [ ] 5.2 Create `src/app/resources/ResourcesTabs.tsx` as Client Component with 3 tabs (Tutoriais, Recursos, Plataformas)
- [ ] 5.3 Integrate TutorialList, existing ResourceList, and PlatformList into the tabs
- [ ] 5.4 Filter adminOnly tutorials based on user role

## 6. Update navigation and translations
- [ ] 6.1 Update home page quick action label from "Recursos" to "Recursos e Tutoriais"
- [ ] 6.2 Update bottom navigation / sidebar label
- [ ] 6.3 Add new i18n translation keys for tabs, buttons, and labels (PT-BR and EN-US)

## 7. Admin management for Tutorials and Platforms
- [ ] 7.1 Add "Conteúdo" section to admin panel with Tutorials CRUD
- [ ] 7.2 Add Platforms CRUD to admin "Conteúdo" section
- [ ] 7.3 Form for creating/editing tutorials (title, description, videoUrl, category, adminOnly, order)
- [ ] 7.4 Form for creating/editing platforms (name, description, url, logoUrl, category, order)

## 8. Seed data
- [ ] 8.1 Create `scripts/seed-tutorials-platforms.ts` with initial 12 tutorial entries (placeholder videoUrls) and 10 platform entries
- [ ] 8.2 Add `seed:content` script to package.json

## 9. Testing and validation
- [ ] 9.1 Verify Firestore rules work (tutorials read requires auth, platforms read is public)
- [ ] 9.2 Verify adminOnly tutorials are hidden from non-admin users
- [ ] 9.3 Verify external platform links open in new tab
- [ ] 9.4 Verify Server Component page renders without "use client" at top level
