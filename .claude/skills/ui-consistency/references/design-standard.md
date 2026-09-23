# The standard this project already set

Extracted from the screens that hold up, so new and broken screens can be
brought to the same bar. When these disagree with a screen, the screen is
wrong.

## Colour: semantic tokens only

Defined in `src/theme/index.ts`. Never hardcode a palette scale for surfaces
or text — those are light-mode values and do not adapt.

| Token | Light | Dark | Use for |
|---|---|---|---|
| `bg.canvas` | `#F8F9FA` | `#121212` | Page background |
| `bg.surface` | `#FFFFFF` | `#1E1E1E` | Cards, panels that sit on the canvas |
| `bg.panel` | `#F1F3F5` | `#2A2A2A` | Sections inside a card; dialog body |
| `bg.muted` | `#E8EAED` | `#333333` | A control that must stand off `bg.panel` |
| `bg.subtle` | `#F5F6F7` | `#252525` | Quiet inset areas (read-only text panels) |
| `fg.default` | `#1F2937` | `#F3F4F6` | Body text |
| `fg.muted` | `#4B5563` | `#B0B8C4` | Secondary text, placeholders |
| `border.default` | `#E5E7EB` | `#3D4654` | Dividers, card borders |

For coloured banners (warning, info, danger), set `colorPalette` on the
container and use its semantic slots — they resolve per theme:

```tsx
<Box colorPalette="orange" bg="colorPalette.subtle"
     borderWidth="1px" borderColor="colorPalette.muted">
  <Icon color="colorPalette.fg" />
  <Text color="fg.default">…</Text>   {/* body text: neutral, best contrast */}
</Box>
```

Brand: `brand.primary` (`#3B82F6`), `brand.primary.dark` (`#2563EB`). The
logo's deep blue `#003399` belongs to the mark and the PWA icon background —
it is not a UI colour.

## Spacing

- Dialog sections: `px={6}`, `py={4}`–`py={5}`. All three parts, always both axes.
- Cards: `p={4}` on mobile, `p={6}` on desktop (`p={{ base: 4, md: 6 }}`).
- Buttons: `px={4} py={2}` minimum. `px={2} py={1}` is too tight for a control
  and too small as a tap target.
- Icon-to-label inside a button: the button's own `gap` (8px is the norm here).
  Never a margin on the icon.
- Stacked form fields: `gap={3}`.

## Components

**Button with an icon**
```tsx
<Button colorPalette="blue" px={4} gap="8px" onClick={…}>
  <Icon as={LuSend} />
  Enviar para Revisão
</Button>
```

**Text field on a panel** — needs surface, border and focus ring, or people do
not see it. Inside a dialog use `bg="transparent"` instead of `bg.surface`.
```tsx
const fieldStyles = {
  bg: "bg.surface",
  borderWidth: "1px",
  borderColor: "border.emphasized",
  borderRadius: "lg",
  px: 3, py: 2,
  _hover: { borderColor: "purple.400" },
  _focus: { borderColor: "purple.500",
            boxShadow: "0 0 0 1px var(--chakra-colors-purple-500)",
            outline: "none" },
  _placeholder: { color: "fg.muted" },
} as const;
```

**Dialog** — cap the height or an expanding section pushes the title off screen;
centre it or it lands against the viewport edge.
```tsx
<DialogRoot placement="center" scrollBehavior="inside">
  <DialogContent maxW="lg" maxH="90dvh" bg="bg.panel"
                 display="flex" flexDirection="column">
    <DialogHeader px={6} pt={5} pb={4} borderBottomWidth="1px" … />
    <DialogBody   px={6} py={5} flex="1" overflowY="auto" … />
    <DialogFooter px={6} pt={4} pb={5} borderTopWidth="1px" … />
```

**Disclosure / accordion trigger** — must not share its container's colour.
```tsx
bg="bg.muted", borderWidth="1px", borderColor="border.default",
borderRadius="lg", px={4}, py={3},
_hover: { bg: "bg.panel", borderColor: "brand.primary" }
```

**Status pill with an icon** — a `Badge` has no default gap:
`<Badge gap="4px"><Icon …/> texto</Badge>`

**Round alert marker** — a `Badge` renders a pill, not a circle. Use a fixed
square `Flex` with `borderRadius="full"`, `w`/`h` 20px, centred, plus an
`aria-label`.

## Copy (pt-BR)

Primary language is Brazilian Portuguese; `en-US` is a translation. Accents are
not optional: módulo, descrição, duração, vídeo, conteúdo, região, matrículas.
Route user-facing strings through `src/lib/i18n/messages/*`.

Tone for a non-technical audience: say what happened, that they did nothing
wrong, and what to do next. Compare:

- ✗ "Erro ao processar solicitação."
- ✓ "Não conseguimos carregar esta página. Isso costuma ser passageiro — tente
  de novo. Se você estiver há muito tempo sem usar o aplicativo, talvez precise
  entrar na sua conta novamente."

## Screens that exemplify the standard

- `src/app/error.tsx`, `src/app/not-found.tsx` — recovery screens: plain
  language, real options, no jargon.
- `src/components/AccessDenied.tsx` — permission refusal done right.
- `src/app/my-store/page.tsx` (submit-for-review banner) — a disabled action
  that explains itself with a visible checklist instead of a hover tooltip.
- `src/app/events/page.tsx` (past events) — a closed state stated in words
  rather than a greyed-out button.

## Mobile

Most usage is on phones.

- No horizontal overflow at 390px. Verified across the public routes; keep it.
- Tap targets ≥ 44px, and ≥ 44px wide for icon-only controls.
- Never make hover the only way to reach information.
- `viewport` allows zoom (`maximumScale: 5`, `userScalable: true`) — do not
  "fix" a layout by disabling it.
