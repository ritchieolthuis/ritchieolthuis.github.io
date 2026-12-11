# Website rules (De Bijbel Online)

One overview of how the site is meant to behave. Written 2026-11-28 from the decisions in the chat and the code.

**How this file is used**
- Claude reads it before changing the site and changes it in the same task when a rule changes or a new one is made.
- You can read along, correct a rule here, and Claude follows the file. If a rule here and the code disagree, the code is wrong unless you say otherwise.
- Each rule: what, why (your decision), where in the code, how it is checked.
- Not deployed to the website (`*.md` is excluded from the build).
- Detailed history per feature stays in `CLAUDE.md`; this file is the short, current list.

---

## 1. General principles

| # | Rule | Why | Where |
|---|---|---|---|
| G1 | Same thing = same look and colour everywhere (phone, tablet, computer). | "Zelfde ding = zelfde kleur." | tokens in `bible.css` `:root` |
| G2 | Everything must scale at every width, height, input (mouse/touch), sidebar state and zoom. Check with the big sweep after every layout change. | Fixes that worked once broke later. | `claude-capabilities/scripts/scale-sweep/` |
| G3 | When a style changes, re-fit everything that used to fit the old style (for example a text button that no longer fits becomes an icon). | Half-adapted pages. | all |
| G4 | Dutch and English are always both complete; book names, titles and labels follow the language. | Two full languages. | `bible.js` (`OnkL`, `Rc`) |
| G5 | No new colours, fonts or icon styles; line icons only, no emoji. | One style. | `CLAUDE.md` section 2-5 |
| G6 | Test files and screenshots are deleted right after a test; nothing test-related in the project folder. | Disk was full. | working rule |
| G7 | Deploy only after checks; the live site is on GitHub Pages while Vercel is paused (until 2026-12-25). | Vercel limit. | `claude-capabilities/scripts/deploy-github/deploy-snel.sh` |

## 2. Layers (what covers what, bottom to top)

**Rule L1 (corrected 2026-11-28): everything that opens from the header covers everything else, including the chapter arrows and the tab bar.** The old arrows sat above everything (z-index 2147483000); that was wrong.

| Layer | Examples | z / where |
|---|---|---|
| 1. Page text | reading text, footer | auto |
| 2. Chapter arrows | phone arrows (`.onk-pijl`, moved inside the reader container), computer side arrows | z 5 |
| 3. Header | search, Genesis bar, Meer, settings, notes button | z 10 (60 while the picker is open) |
| 4. Header expandables | book/chapter picker, version menu, settings panel | inside the header layer |
| 5. Search overlay | in-page search | z 37 |
| 6. Tab bar | Home, Bijbel, Leesplannen, Gemeenschap, Meer | z 38 |
| 7. Meer menu | Vertaling, Tijdlijn, Parallel, Focusmodus | z 9970 |
| 8. Timeline panel / chooser | events view | z 9980-9990 |

- L2: Because the reader container is `position:fixed`, anything inside it can never be above the layers outside it. Arrows live inside the container for that reason (`attach()` in `ONK-PIJLEN-TEL`).
- L3: While the search overlay is open, the Meer menu, the picker and the version menu are hidden (`html.onk-srch-open`).

## 3. Header (reading view)

| # | Rule | Where |
|---|---|---|
| H1 | Header buttons are rounded squares (14 px), not circles, on phone and computer. | `bible.css` `/*onk-kop-vorm-afgerond*/` |
| H2 | Header height and button size scale with the screen (`--kh`). | `/*onk-kop-schaal*/` |
| H3 | Order: search, Genesis bar (stretches), notes (only with Statenvertaling notes), Meer, settings. Vertaling, Tijdlijn and Parallel live inside Meer. | `ONK-MEER` in `bible.js` |
| H4 | The notes button (Kanttekeningen) is icon-only, same size as the others. | `/*onk-kanttek-knop-rond*/` |
| H5 | The magnifier opens the search page inside the page (slides in), not as a page change. | `ONK-ZOEKEN-OVERLAY` |
| H6 | No line between header and text (tried and removed). | - |

## 4. Reading view

| # | Rule | Where |
|---|---|---|
| R1 | Chapter title (for example "De schepping") sits between "Genesis 1" and verse 1: a bit of white space above, directly attached to verse 1 below. Not too big, not too small. | `p.onk-chap-title`, `/*onk-hoofdstuktitel*/`, `/*onk-kopje-bij-vers*/` |
| R2 | The duplicate heading on verse 1 is not shown when the chapter title is shown. Headings on later verses stay and sit close to their verse. | `OnkBody` (`onkTitel`) |
| R3 | Parallel view shows the title per column in that translation's language (KJV English) and also hides the verse-1 heading. | parallel column JSX |
| R4 | The text-button row Vorige / Volgende at the bottom is gone; the arrows replace it (the buttons stay hidden in the page because the arrows click them). | `/*onk-vorige-volgende-weg*/` |
| R5 | Single-verse view has little empty space under the header. | `/*onk-kop-tekst-ruimte-telefoon*/` |
| R6 | Text column: max 760 px on computer; extra side space only when the arrows need it. | `/*onk-pijlen-alle-breedtes*/` |

## 5. Chapter arrows

| # | Rule | Where |
|---|---|---|
| A1 | Exactly one set of arrows per device. | `/*onk-pijlen-een-set*/` |
| A2 | Computer (sidebar present, or computer focus): round-square arrows at the sides, 32-44 px, placed next to the sidebar; text column makes room. | `/*onk-pijlen-alle-breedtes*/` |
| A3 | Phone and tablet (touch, or window under 480 px): arrows sit 10 px above the tab bar, left above Home, right above Meer; height follows the real tab bar. | `ONK-PIJLEN-TEL`, `place()` |
| A4 | While scrolling, arrows, tab bar slide down and fade; they return when scrolling stops (260 ms) or as soon as the last verse is in view. | `scrolling()`, `lastSeen()` |
| A5 | Same in focus mode and in parallel view. | - |
| A6 | Shape: rounded square 14 px. | `/*onk-pijlen-vorm*/` |

## 6. Navigation (sidebar and tab bar)

| # | Rule | Where |
|---|---|---|
| N1 | Computer (mouse): sidebar from 480 px width. Below 480 px: tab bar. Touch devices: always tab bar. | `bijbel-zijbalk-v2` IIFE in `bible.js`, `bible.css` media `(pointer:coarse),(pointer:fine) and (max-width:479px)` |
| N2 | Sidebar auto-collapses to icons below 900 px unless you opened it; side (left/right) is your choice and stays. | same IIFE |
| N3 | The sidebar has the footer with Taal and the left/right switch at every width. | `onk-zijbalk-kant` IIFE |
| N4 | One tab bar look everywhere: active = blue, inactive = grey, labels 9-11 px, never overlapping. | `/*onk-onderbalk-kleuren*/`, `/*onk-onderbalk-labels-nooit-in-elkaar*/` |
| N5 | The tab bar slides away while scrolling in the reader. | `/*onk-pijlen-telefoon*/` |

## 7. Pickers, menus, popups

| # | Rule | Where |
|---|---|---|
| P1 | Anything that opens by a click falls over the sidebar and over the arrows, never squeezed beside the sidebar. | `/*onk-kiezer-over-zijbalk*/`, `/*onk-kiezer-boven-zijbalk*/` |
| P2 | Book picker: computer (sidebar) = two columns, books in one column; phone and tablet = steps (books, then chapters with titles, then verse). Never the steps on computer. | `/*onk-kiezer-stappen-telefoon*/` |
| P3 | A click outside closes a popup; opening search closes the others. | overlay code |

## 8. Focus mode

| # | Rule | Where |
|---|---|---|
| F1 | Computer: Meer > Focusmodus has two choices: with header (sidebar hidden) and without header. Esc or the small back-arrow button (top right) leaves "without header". | `applyFocusMode`, `.onk-fexit` |
| F2 | Phone and tablet: Focusmodus is one switch = header hidden. It is a setting (`onk-focus-tel`) that stays on across Home, Leesplannen and back. | focus-tel IIFE |
| F3 | Leave on phone: the small back-arrow button top right, or tap the active Bijbel tab. The button exists only while focus is on. | `.onk-ftel` |
| F4 | The tab bar and the arrows stay available in focus mode. | - |
| F5 | In focus mode the text runs up to the top edge. | `/*onk-focus-tekst-tot-boven*/` |

## 9. Notes and timeline

| # | Rule | Where |
|---|---|---|
| K1 | Notes load per book (`data/kanttekeningen/book/<CODE>.json`), not all at once; fallback to the full download. | `mR(code)` |
| K2 | Timeline favourites need a login; titles are factual, never interpretive. | `boektijdlijn/` |

## 10. Reading plans

| # | Rule |
|---|---|
| L1 | A part counts as read only after real reading: verse by verse, time based on word count; opening and closing quickly counts nothing. |
| L2 | Rings follow the reading position per verse; a check mark only after real coverage (at most 5-10% of verses missing, last verse covered). |
| L3 | Day-order plans expire after 2 days behind; part-order plans never expire. |

## 11. Checks and deploy

- Before reporting: `node --check bible.js`, then one measurement script for the changed area; the big sweep for layout changes.
- Deploy: `zsh ~/Desktop/"Claude Workspace"/claude-capabilities/scripts/deploy-github/deploy-snel.sh <tag> "<message>"`, then compare sha256 of `bible.js` and `bible.css` live and local.
- New cache tag on every deploy that changes `bible.js` or `bible.css`.

## 12. Not verified / open

- Nothing here has been checked on a real phone or tablet; only emulation.
- The full 720-combination sweep has not been re-run since the last changes.
- Focus mode text reaches the top edge but 10 px of space remains above it.
