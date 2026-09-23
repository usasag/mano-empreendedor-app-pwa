#!/usr/bin/env python3
"""
Mechanical UI audit for this Chakra v3 + Next.js app.

Finds the defects that keep recurring here and that code review keeps missing.
Every rule below corresponds to something that actually shipped to production.

Run from the project root:
    python .claude/skills/ui-consistency/scripts/audit_ui.py
    python .claude/skills/ui-consistency/scripts/audit_ui.py --path src/app/admin
    python .claude/skills/ui-consistency/scripts/audit_ui.py --rule dark-mode

Exit code is 0 always: this is a report, not a gate. Judgement about which
findings matter belongs to the person reading it.
"""

import argparse
import glob
import os
import re
import sys
from collections import defaultdict

# Palette scales that are light-mode values. Using them for a surface or for
# text means the element does not adapt to dark mode.
PALETTE = r"(?:gray|red|orange|yellow|green|teal|blue|cyan|purple|pink)"
# Two distinct slips, each wrong in only one direction:
#   a LIGHT tint used as a surface -> stays bright in dark mode
#   a DARK tint used as text       -> unreadable on a dark surface
# A near-black background (a video letterbox, a hero band) is a deliberate
# choice that reads correctly in both themes, so it is not flagged.
HARDCODED_SURFACE = re.compile(
    r'(?:bg|borderColor)="' + PALETTE + r'\.(?:50|100|200)"'
    r'|color="' + PALETTE + r'\.(?:700|800|900)"'
)

ICON_WITH_MARGIN = re.compile(r'<Icon\s+as=\{[A-Za-z0-9_]+\}[^/>]*\bm[rl]=\{\d')
TIGHT_PADDING = re.compile(r'px=\{[01]\}')
GHOST_BUTTON = re.compile(r'variant=["\']ghost["\']')
LINE_CLAMP = re.compile(r'lineClamp=\{[123]\}')
EXTERNAL_PLACEHOLDER = re.compile(r'https?://(?:placehold\.co|via\.placeholder\.com|placekitten)')
UNACCENTED = re.compile(
    r'["\'>][^"\'<>]*\b(Modulo|Descricao|Duracao|Regiao|Matriculas|Conteudo|Titulo|Codigo|Endereco|Usuario|Numero)\b'
)
DISABLED_PROP = re.compile(r'\bdisabled=\{')
TITLE_PROP = re.compile(r'\btitle=[{"]')


def enclosing_element(lines, index, tag, lookback=25):
    """True when line `index` sits inside an open <tag …> element.

    Walks upward: hitting the closing tag first means the element above is
    already closed, so we are not inside it.
    """
    close = f"</{tag}>"
    open_tag = f"<{tag}"
    for j in range(index, max(-1, index - lookback), -1):
        if close in lines[j] and j != index:
            return False
        if open_tag in lines[j]:
            return True
    return False


def audit_file(path):
    findings = []
    text = open(path, encoding="utf-8", errors="replace").read()
    lines = text.split("\n")

    for i, line in enumerate(lines):
        loc = f"{path}:{i + 1}"
        stripped = line.strip()

        if ICON_WITH_MARGIN.search(line):
            if enclosing_element(lines, i, "Button"):
                findings.append(("icon-margin", loc,
                                 "Icon margin inside a Button stacks on the button's own gap — remove it",
                                 stripped))
            elif enclosing_element(lines, i, "Badge"):
                findings.append(("icon-margin", loc,
                                 "Badge has no default gap — prefer gap on the Badge over a margin on the icon",
                                 stripped))

        if HARDCODED_SURFACE.search(line):
            findings.append(("dark-mode", loc,
                             "Hardcoded palette scale does not adapt to dark mode — use colorPalette.* or fg./bg. tokens",
                             stripped))

        if TIGHT_PADDING.search(line) and enclosing_element(lines, i, "Button"):
            findings.append(("tap-target", loc,
                             "Button padding under px={2} is cramped and small as a tap target — px={4} py={2} minimum",
                             stripped))

        if GHOST_BUTTON.search(line) and enclosing_element(lines, i, "Button", lookback=3):
            findings.append(("affordance", loc,
                             "Ghost button may be invisible as a control on a same-coloured background — check it reads as clickable",
                             stripped))

        if LINE_CLAMP.search(line):
            findings.append(("truncation", loc,
                             "Truncating hides authored content — prefer a maxLength on input plus a counter",
                             stripped))

        if EXTERNAL_PLACEHOLDER.search(line):
            findings.append(("placeholder-asset", loc,
                             "External placeholder service — every visitor fetches a third-party host; use a local asset",
                             stripped))

        if UNACCENTED.search(line) and "//" not in stripped[:3]:
            findings.append(("pt-br", loc,
                             "Un-accented Portuguese in user-facing text",
                             stripped))

        # A disabled control that never says why. Only flag when nothing nearby
        # offers an explanation.
        if DISABLED_PROP.search(line) and enclosing_element(lines, i, "Button", lookback=15):
            window = "\n".join(lines[max(0, i - 12):min(len(lines), i + 12)])
            if not TITLE_PROP.search(window) and "aria-describedby" not in window:
                findings.append(("unexplained-disabled", loc,
                                 "Disabled button with no visible reason — render what is missing; hover alone fails on touch",
                                 stripped))

    # Dialog parts missing horizontal padding: content ends up flush to the edge.
    for part in ("DialogHeader", "DialogBody", "DialogFooter",
                 "DrawerHeader", "DrawerBody", "DrawerFooter"):
        for m in re.finditer(rf"<{part}\b([^>]*)>", text, re.S):
            props = m.group(1)
            has_px = re.search(r'\b(?:px|paddingX|p)=', props)
            if not has_px:
                line_no = text[:m.start()].count("\n") + 1
                findings.append(("dialog-padding", f"{path}:{line_no}",
                                 f"{part} without horizontal padding — rows sit flush against the modal edge (px={{6}})",
                                 f"<{part} …>"))

    # Icon-only buttons with no accessible name.
    for m in re.finditer(r"<Button\b[^>]*>\s*<Icon[^/]*/>\s*</Button>", text, re.S):
        if "aria-label" not in m.group(0):
            line_no = text[:m.start()].count("\n") + 1
            findings.append(("a11y", f"{path}:{line_no}",
                             "Icon-only button without aria-label",
                             m.group(0).split("\n")[0].strip()))

    return findings


# Split by how much judgement each rule needs. Running the audit for real showed
# that lineClamp in a card grid and a ghost button in a toolbar are usually
# correct — reporting them at the same weight as a broken dialog buried the
# findings that matter.
DEFECTS = {"icon-margin", "dark-mode", "dialog-padding", "tap-target",
           "a11y", "pt-br", "placeholder-asset"}

RULE_HELP = {
    "icon-margin": "Icon spacing inside buttons and badges",
    "dark-mode": "Hardcoded colours that break in dark mode",
    "dialog-padding": "Dialog/drawer sections missing padding",
    "tap-target": "Controls too small or too cramped for touch",
    "affordance": "Ghost controls — fine in a toolbar, wrong on a same-coloured surface",
    "unexplained-disabled": "Disabled controls with no stated reason",
    "truncation": "Truncated text — fine in a card grid, wrong when it hides an author's own description",
    "pt-br": "Un-accented Portuguese",
    "placeholder-asset": "External placeholder images",
    "a11y": "Missing accessible names",
}


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--path", default="src", help="directory to scan (default: src)")
    ap.add_argument("--rule", action="append", help="limit to rule(s); repeatable")
    ap.add_argument("--full", action="store_true", help="list every finding, not just a sample")
    args = ap.parse_args()

    if not os.path.isdir(args.path):
        print(f"not a directory: {args.path} (run from the project root)", file=sys.stderr)
        return 0

    files = [f for f in glob.glob(os.path.join(args.path, "**", "*.tsx"), recursive=True)
             if ".test." not in f]

    by_rule = defaultdict(list)
    for f in files:
        for rule, loc, msg, snippet in audit_file(f):
            if args.rule and rule not in args.rule:
                continue
            by_rule[rule].append((loc, msg, snippet))

    total = sum(len(v) for v in by_rule.values())
    print(f"UI audit — {len(files)} files under {args.path}")
    print("=" * 72)
    if not total:
        print("No mechanical violations found.")
        print("\nThat covers the checkable layer only. Confirm the screen visually")
        print("before calling it done — see 'Verifying' in SKILL.md.")
        return 0

    def emit(group_rules, heading, note):
        group = {r: v for r, v in by_rule.items() if r in group_rules}
        if not group:
            return
        print(chr(10) + "=" * 72)
        print(heading)
        print(note)
        print("=" * 72)
        for rule in sorted(group, key=lambda r: -len(group[r])):
            items = group[rule]
            print(f"{chr(10)}## {rule} — {len(items)} ({RULE_HELP.get(rule, '')})")
            print(f"   {items[0][1]}")
            shown = items if args.full else items[:8]
            for loc, _, snippet in shown:
                print(f"   {loc}")
                if snippet:
                    print(f"       {snippet[:110]}")
            if len(items) > len(shown):
                print(f"   … and {len(items) - len(shown)} more (--full to list)")

    emit(DEFECTS, "DEFECTS — almost always wrong, fix by pattern",
         "Each of these has shipped to production in this app.")
    emit(set(by_rule) - DEFECTS, "REVIEW — depends on context, look before changing",
         "Often correct as-is (clamped card titles, toolbar ghost buttons). Judge each.")

    print("\n" + "=" * 72)
    print(f"{total} findings across {len(by_rule)} rules.")
    print("\nFix by pattern, not by instance: these cluster, and repairing only")
    print("the screen in the screenshot leaves the rest to be found one by one.")
    print("The visual layer is NOT covered here — see 'Verifying' in SKILL.md.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
