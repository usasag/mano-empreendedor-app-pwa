---
name: ui-consistency
description: Audit and fix UI quality across this app's screens — spacing, padding, dark-mode contrast, tap targets, affordances, pt-BR copy. Use whenever the user says a screen looks wrong, ugly, cramped, "margem esquisita", "UI horrível", "não parece clicável", "está colado na borda", or asks to make one screen match the quality of another, or to sweep the app for inconsistencies. Also use before shipping any new screen or dialog, and after changing shared layout, theme tokens, or Chakra wrappers. Catches the mechanical defects reliably; forces a real visual check for the rest.
---

# UI consistency

This app is a Chakra UI v3 + Next.js PWA whose users are largely non-technical
and mostly on phones. Most of its UI defects are not creative failures — they
are the same handful of mechanical mistakes repeated across screens, each one
invisible in code review and obvious on screen.

This skill turns "this screen looks wrong" into a specific, checkable list.

## The honest constraint, first

**You cannot see the rendered app.** Reading JSX tells you a `Button` has
`px={2}`; it does not tell you the modal is overlapping the sidebar. Every time
this has been treated as a code-only problem, the mechanical defects got fixed
and the glaring one survived to the next round of screenshots.

So: fix what the audit finds, then get eyes on it. Either your own (see
*Verifying* below) or the user's — but never close the loop on inference alone,
and say plainly which parts you verified and which you reasoned about.

## Workflow

1. **Run the audit script** — `python .claude/skills/ui-consistency/scripts/audit_ui.py`
   from the project root. It reports every mechanical violation with file:line.
   Start here even when the user pointed at one specific screen: these defects
   cluster, and fixing one instance of a pattern while leaving forty is what
   produces "ainda está errado" three rounds in a row.
2. **Read `references/design-standard.md`** for what this project's good screens
   actually do — the tokens, the spacing scale, the component recipes.
3. **Fix by pattern, not by instance.** If the audit finds `<Icon mr={2}/>`
   inside a `Button` in 60 places, fix all 60 in one sweep with a script that
   checks the surrounding context. Fixing only the screen in the screenshot
   guarantees the user finds the next one.
4. **Verify** — typecheck, lint, tests, then look at it.
5. **Report honestly** — what you saw versus what you inferred.

## The defects that actually occur here

Each of these has shipped to production in this app at least once. The audit
script finds them; this section explains why each is wrong, so you can judge
the cases the script cannot.

### Icon margin inside a Button
Chakra v3 `Button` already applies `gap` between its children. Adding `mr={2}`
to the icon stacks on top of it: 16px between icon and label while the button's
own padding stays normal, so the button reads as lopsided. Let the button's
`gap` do the work; set `gap` explicitly on the button when you want a specific
value. The same applies to `Badge` — but a `Badge` has no default gap, so there
you add `gap` to the badge rather than deleting the icon's margin.

### Hardcoded palette scales instead of semantic tokens
`bg="orange.50"` with `color="orange.800"` is a light-mode banner. In dark mode
it stays a bright cream box with dark text — glaring, and sometimes unreadable.
Use the palette's semantic tokens, which adapt: put `colorPalette="orange"` on
the container and use `bg="colorPalette.subtle"`, `borderColor="colorPalette.muted"`,
`color="colorPalette.fg"`. For body text inside such a banner, prefer
`fg.default` / `fg.muted` — they are tuned for contrast against both themes.

### Dialog parts with no explicit padding
`DialogHeader` / `DialogBody` / `DialogFooter` need their own `px`/`py` here.
Passing only `py` leaves the horizontal padding at zero and every row inside
sits flush against the modal edge. Set both, and keep them consistent across
the three parts (`px={6}` is the established value).

### Fields that do not look like fields
An `Input` or `Textarea` on `bg.panel` with only the default outline reads as
plain text — people do not know they can type. Give it a contrasting surface, a
real border, and a focus ring. Inside a `Dialog`, prefer `bg="transparent"` so
it inherits the dialog's own background rather than betting on which token wins
in the portal.

### Controls that do not look like controls
`variant="ghost"` on the same colour as its container is invisible as a
control. Accordion triggers, disclosure rows and secondary actions need a
surface distinct from their background (`bg.muted` over `bg.panel`), a border,
and a hover state.

### Tap targets under 44px
Most of this audience is on a phone. Text links styled as bare `<Text>` inside
a `<Link>` are ~20px tall. Icon-only buttons with `p={0}` and no `minW` end up
22px wide. Add padding, or `minW`/`minH` of 44px. Icon-only controls also need
an `aria-label` — a 22px unlabeled button fails twice over.

### Hover-only affordances
A tooltip that only appears on hover does not exist on a touch screen. When a
control is disabled or needs explanation, render the explanation — a visible
list of what is missing beats a greyed-out button every time. Keep the native
`title` on a wrapper for desktop as a bonus, never as the mechanism. (A
disabled button fires no mouse events at all, so the `title` must sit on a
wrapper element, not the button.)

### Silent redirects where a screen should explain
Bouncing someone to the home page because they lack a permission reads as "the
app is broken". Render a screen that says what happened, that they did nothing
wrong, and what to do next. `src/components/AccessDenied.tsx` is the pattern.

### Truncation used instead of a limit
`lineClamp` hides what the author wrote. If the concern is length, cap the
input (`maxLength` plus a visible counter) and show the text in full.

### Un-accented pt-BR
"Descricao", "Modulo", "Duracao", "video" — the app's primary language is
pt-BR and misspelled Portuguese reads as unfinished. User-facing strings should
also route through `src/lib/i18n` rather than being hardcoded; when you touch a
hardcoded string, consider moving it.

### External placeholder assets
`placehold.co` and similar leftovers make every visitor fetch from a
third-party host to draw a box. Replace with a local icon or asset.

## Verifying

The audit script and `tsc`/`lint`/`vitest` cover the mechanical layer. For the
visual layer:

- **Measure, don't eyeball via screenshot.** Browser screenshots of a
  background tab are unreliable in this environment — a hidden tab renders at
  ~2 FPS and screenshots come back stale, which has produced confidently wrong
  bug reports here. Check `document.visibilityState` before trusting any
  screenshot; if it is `hidden`, the image is not evidence.
- **DOM measurement is reliable even in a hidden tab.** Loading a page inside a
  390px-wide same-origin iframe and reading `getBoundingClientRect()` gives
  trustworthy answers about overflow and tap-target size. `scripts/probe_layout.js`
  does this — paste it into the page console or the browser-automation JS tool.
- **Admin-only surfaces need credentials.** If you cannot reach the screen, say
  so and ask the user to look, rather than declaring it fixed.

## Reference

- `references/design-standard.md` — the tokens, spacing scale and component
  recipes this project settled on, with the screens that exemplify them.
- `scripts/audit_ui.py` — the mechanical audit. Run from the project root.
- `scripts/probe_layout.js` — in-page layout probe for overflow and tap targets.
