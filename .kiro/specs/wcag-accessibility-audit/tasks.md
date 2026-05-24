# Tasks

## Task 1: Create shared accessibility utilities
Create the `useReducedMotion` hook and focus styles utility that will be used across multiple components.

### Sub-tasks
- [x] Create `src/hooks/useReducedMotion.ts` with the SSR-safe hook that detects `prefers-reduced-motion: reduce` preference using `window.matchMedia`
- [x] Create `src/lib/accessibility.ts` exporting `focusRingStyle` (blue.500 outline, 2px offset) and `focusRingStyleOnDark` (white outline with blue box-shadow) objects for Chakra UI spread usage

### Requirements
- Requirement 4: Respeito à Preferência de Movimento Reduzido
- Requirement 6: Estilos de Foco Visíveis em Elementos Interativos Customizados

## Task 2: Refactor Status component for accessibility
Update the Status component to include text fallback, aria-label, and role="status".

### Sub-tasks
- [x] Add `statusLabelMap` with PT-BR labels: success="Sucesso", error="Erro", warning="Aviso", info="Info"
- [x] Add `role="status"` to `ChakraStatus.Root`
- [x] Add `aria-label={fallbackLabel}` when no children are provided
- [x] Render `{children || fallbackLabel}` to ensure visible text is always present

### Requirements
- Requirement 5: Indicadores de Status com Texto Além de Cor
- Requirement 7: Badges de Status com Texto Garantido

## Task 3: Add geographic context to StoreCard and store detail page
Update the Store type and display logic to show city/state alongside region names.

### Sub-tasks
- [x] Add optional `city?: string` and `state?: string` fields to the Store interface in `src/types/store.ts`
- [x] Create `formatStoreLocation` helper function that formats location as "{city}/{state} - {region}" with graceful fallback
- [x] Update `StoreCard` component to use `formatStoreLocation` instead of raw `store.region`
- [x] Update `marketplace/[storeId]` page to use `formatStoreLocation` for the location display

### Requirements
- Requirement 2: Contexto Geográfico em Nomes de Região

### Dependencies
- None

## Task 4: Simplify CourseCard statistics
Reduce the stats row from 5+ items to maximum 3 key stats.

### Sub-tasks
- [x] Remove module count and lesson count from the stats Flex row in CourseCard
- [x] Remove the `useMemo` for `stats` computation (moduleCount, lessonCount) since it's no longer needed
- [x] Remove unused imports `LuBookOpen` and `LuVideo` from the component

### Requirements
- Requirement 3: Simplificação de Estatísticas do CourseCard

### Dependencies
- None

## Task 5: Add prefers-reduced-motion to Framer Motion components
Integrate the `useReducedMotion` hook into all components using Framer Motion animations.

### Sub-tasks
- [x] Update `StoreCard` component: conditionally disable `whileHover` translateY effect when reduced motion is preferred
- [x] Update `marketplace/[storeId]` page: conditionally disable fadeIn animations
- [x] Update `marketplace/page.tsx`: conditionally disable header fade-in animation
- [x] Update `desapega/item/[id]` page: conditionally disable header slide-in and modal scale animations
- [x] Update `tickets/page.tsx`: conditionally disable `fadeInUp` variants on sections
- [x] Update `profile/page.tsx`: conditionally disable `fadeInUp` on sections
- [x] Update `mentorship/page.tsx` and `mentorship/my-requests`: conditionally disable header animations

### Requirements
- Requirement 4: Respeito à Preferência de Movimento Reduzido

### Dependencies
- Task 1

## Task 6: Add visible focus styles and ARIA to interactive elements
Add focus rings, aria-pressed to interest chips, and role="tab"/aria-selected to tab buttons.

### Sub-tasks
- [x] Update interest chips in `profile/page.tsx`: add `aria-pressed={editInterests.includes(opt.value)}` and spread `focusRingStyle`
- [x] Update tab buttons in `marketplace/page.tsx`: add `role="tablist"` to container Flex, add `role="tab"` and `aria-selected={activeTab === value}` to each tab button, spread `focusRingStyle`
- [x] Update ticket tab buttons in `tickets/page.tsx` if they use `Box as="button"` pattern: add appropriate ARIA attributes and focus styles

### Requirements
- Requirement 6: Estilos de Foco Visíveis em Elementos Interativos Customizados

### Dependencies
- Task 1

## Task 7: Add accessible back navigation on inner pages
Add aria-labels and focus styles to existing back navigation links.

### Sub-tasks
- [x] Update `marketplace/[storeId]` back link: add `aria-label` to the Link component and spread `focusRingStyleOnDark` on the Flex
- [x] Update `learn/[courseId]` back button: add `aria-label` describing the destination
- [x] Update `desapega/item/[id]` back link: add `aria-label` and focus styles
- [x] Update `mentorship/my-requests` back link: add `aria-label` and focus styles, use i18n for the "Voltar" text

### Requirements
- Requirement 1: Navegação de Retorno Acessível

### Dependencies
- Task 1
