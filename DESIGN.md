# DESIGN.md — Passerelle 2027 ("Der Faden")

## Concept

**"Der Faden" is content coherence, not a drawn line.**

- No literal thread, route line, waypoint dots, numbered rail nodes or decorative connectors.
- Coherence is structural: one ordered journey through the content — **Etappen 1–8** (the eight subjects), ordered chapters, ending at **Ziel · Prüfung 2027**.
- Chapter reading flow: `Einstieg → Konzepte → Üben → Weiter auf dem Faden` (see mockup 07).
- Quiet game/progress layer: `Stufe`, level title, XP bar (e.g. `Stufe 1 · Lehrling`, `125 XP / 200 XP` — real values come from the backend gamification state), streak, `+XP` rewards and achievements — editorial, never arcade.
- Full-bleed, two-tone editorial spreads using the whole viewport: cool fog + warm paper, deep pine top bar.

## Palette — "Fog & Pine"

All colors are tokens in `src/routes/layout.css`. Use CSS variables only; no red, yellow, ochre or terracotta anywhere in the interface.

| Role             | Light                 | Dark                  |
| ---------------- | --------------------- | --------------------- |
| bg (fog)         | `#E5ECE7`             | `#08110F`             |
| surface (paper)  | `#F1F0E4`             | `#101B18`             |
| surface-elevated | `#F7F5EB`             | `#15231F`             |
| surface-sunken   | `#E7E4D3`             | `#1C2D29`             |
| fg (pine ink)    | `#0E2D2B`             | `#F1ECDF`             |
| fg-secondary     | `#334B46`             | `#C5D1CA`             |
| fg-muted         | `#56675F`             | `#9BAFA6`             |
| border / strong  | `#C9D2CC` / `#9BAEA5` | `#2C443F` / `#4A655E` |
| accent / hover   | `#0E2D2B` / `#173E3A` | `#F1ECDF` / `#FFFFFF` |
| accent-soft / fg | `#D8E2DA` / `#F1F0E4` | `#1E332E` / `#0B1715` |
| accent-2 (sage)  | `#38665A`             | `#9FC9B8`             |
| success / soft   | `#2F6F55` / `#DCE9E2` | `#8FD0B2` / `#10271F` |
| warning / soft   | `#33645A` / `#DCE5DF` | `#9FC9B8` / `#182C27` |
| danger / soft    | `#3B5A6B` / `#DCE5EA` | `#A8C7D8` / `#16262E` |
| info / soft      | `#2F5B7A` / `#DCE8EF` | `#9CC2DA` / `#13242E` |

Top bar: pine `#0E2D2B` light / `#06110F` dark. Dark emphasis blocks (Ziel, rail next chapter): `#173B36`.

Subject tokens (cool, desaturated; dark variants in tokens): math `#1F4E6B`, phys `#2E6B75`, chem `#4E5D7A`, bio `#2F6F55`, gs `#6B6055`, geo `#356B62`, de `#5A4B6B`, en `#3E5A6E`.

Browser/PWA chrome: light `#E5ECE7`, dark `#08110F` (`app.html`, `static/theme-init.js`, theme store, Capacitor splash/status bar, manifest).

## Typography

- **Display / editorial:** `Newsreader Variable` (`@fontsource-variable/newsreader/wght.css` + `wght-italic.css`), 200–800, italics for emphasis. `h1`/`h2`/editorial titles, big quotes, serif ledes, card titles.
- **Body / UI:** `Public Sans Variable` (`@fontsource-variable/public-sans`).
- **Labels / data / mono:** `JetBrains Mono Variable` (`@fontsource-variable/jetbrains-mono`, `.font-data`).
- Self-hosted only via the three `@fontsource-variable/*` packages above; no other font families are imported.
- Headings: Newsreader 480–560, tight tracking (`-0.02em` to `-0.045em`). Tiny mono uppercase labels are reserved for meta/kickers; otherwise sentence case.

## Gamification thresholds

Implemented in `src/lib/domain/gamification.ts` and mirrored by the backend (`study/gamification.rs`). The top-bar XP bar shows `total_xp / next_level_xp`; progress is capped at 100 %.

| Stufe | Titel            | XP ab | Nächste Stufe ab |
| ----: | ---------------- | ----: | ---------------: |
|     1 | Lehrling         |     0 |              200 |
|     2 | Gymnasiast       |   200 |              600 |
|     3 | Kandidat         |   600 |            1 400 |
|     4 | Maturand         | 1 400 |            2 800 |
|     5 | Passerelle-Profi | 2 800 |            5 000 |
|     6 | ETH-Bereit       | 5 000 |            7 000 |

Example: `125 XP` → **Stufe 1 · Lehrling**, next threshold `200 XP` (live state); `600 XP` → **Stufe 3 · Kandidat**, next threshold `1 400 XP`.

**Karteikarten-Vollbild:** `/werkzeuge?tab=karten` launches an Anki-style full-viewport study mode (`FlashcardStudy`) with large question/answer cards, SM-2 rating buttons (`Nochmal/Schwer/Gut/Leicht`, keys `1–4`), `Leertaste` to reveal, `Esc` to exit, and a side-by-side Apple Pencil scratchpad (`PencilCanvas ephemeral`) that is never persisted and clears automatically on every card change. A tab overview keeps the next-card preview, custom-card form, subject filter and due counter; chapter pages deep-link into fullscreen with `?lernmodus=1&fach=<subject>`.

Server-authoritative XP rewards (local fallback mirrors the backend): Lernziel `+15`, Übung `+25`, Karteikarte `+5`, Labor `+30`, Podcast `+40`, Kapitel gemeistert `+100`, Probetest `+150`, Skizze `+10`, Tagesplan komplett `+60`, Fokusblock `+35`. Streaks count consecutive learning days; the compact mobile HUD shows `Stufe n`, level title and `n Tag(e) Serie`.

## Layout

- Full-bleed edge-to-edge; no centered floating sheet. Split tonal surfaces fill the viewport (fog column + paper column; paper main + fog rail).
- Container padding `clamp(20px, 3.6vw, 64px)`; desktop max-width none.
- Few borders/rules: tonal panels (`--surface`, `--surface-sunken`), spacing and typography do the work. Sharp corners (0–2px); no shadows except overlays/popovers; no gradients/glass.
- Mobile 390px: no horizontal overflow, top bar wraps to two rows, all interactive controls ≥44×44px (see `layout.css` touch floor).

## Navigation / IA

- **Top bar (full width):** brand `Passerelle` + mono `2027`; links `Faden` (`/`), `Katalog` (`/faecher`), `Üben` (`/ueben`), `Prüfen` (`/probetests`), `Werkstatt` panel (`/labore`, `/podcasts`, `/zeitplan`, `/werkzeuge` + tool tabs).
- **Quiet HUD (logged in):** `STUFE n` + level title + streak, XP bar with `total / next XP` from `gamificationStore`, focus timer, search (opens CommandPalette, `⌘K`), theme toggle, avatar (→ `/einstellungen`).
- Mobile two-row top bar: brand + compact level/streak/XP + search/theme/avatar, then primary nav with the compact `Stufe n · Titel · n Tag(e) Serie` readout right-aligned; Werkstatt opens a full-width sheet. Old station rail and 5-tab bottom bar are removed.
- Login (`/login`) renders without app chrome; chapter focus mode hides the top bar while active.

## Screens

1. **`/` — Dein Faden:** full-bleed fog editorial column (date/days to exam, `Dein Faden.`, serif lede, next step with `Weiterlernen`, today's 3 guided steps, stats, next Prüfungsstein from real `/api/probetests` data — first unpassed stone by `sort_order` using the same pass logic as `/probetests` — Bestehensnorm, quick links) + paper journey column (`DER FADEN`, `Acht Etappen, ein Weg.`, 8 Etappen from `api.subjects`/dashboard with chapter counts and next chapter, current etappe highlighted by tonal inset, `ZIEL · PRÜFUNG 2027` block). Below: fog band with podcast panel, 3D-lab list, milestones, stats; paper band with gamification strip, 12-week heatmap, achievements.
2. **`/faecher` — Katalog:** sticky fog editorial column with overall progress and an Etappe filter; paper column with all 8 Etappen, chapter rows linking to `/kapitel/*`, status badges, objectives/hours/labs, next-chapter links and Ziel block.
3. **`/faecher/[subject]`:** full-bleed paper Etappe with motif identity, chapter list, progress meta and grayscale archival plate; fog sticky rail with progress, upcoming steps, dark `WEITER AUF DEM FADEN` block; podcasts and diagrams preserved.
4. **`/login`:** full-bleed fog poster (`Dein Faden.`, 69/25/5 stats, route copy) + paper Zitadel SSO sheet; all login logic and accessibility preserved.
5. **Chapter/drill/search/Prüfen/Werkstatt routes** follow the same tokens, typography and full-bleed logic. `/zeitplan` derives week totals, phase spans and progress from the `/api/schedule` rows (e.g. `W1–W11 · 11 Wochen`, `36 Wochen · 4 Phasen · 28 Phasenabschnitte`) instead of hardcoded counts; `/podcasts` and `/podcasts/[episode]` pass cleaned podcast titles (`cleanPodcastTitle`) into the global `AudioPlayerBar`, and the player cleans defensively too.

## Subject identity (frontend-only)

Each subject has a tailored inline SVG motif in `SubjectMark.svelte` (`motif` prop): math graph, physics wave, chemistry ring, biology cell, history portico, geography contours, German book, English dialogue bubbles. Motifs use each subject's cool token and appear in Etappe lists, Katalog headers and subject pages — cohesive, no backend dependency.

## Components and states

- **Buttons:** `.btn` is pine-on-paper (accent/accent-fg), sharp, 44px min height, Public Sans 600. `.btn-primary`, `.btn-secondary` (outlined), `.btn-ghost`, `.btn-danger`; all keep hover/disabled/focus-visible states.
- **Forms:** `.field-input`, `.field-select`, `.field-textarea` with sharp borders, 2px focus, visible labels.
- **Overlays:** CommandPalette, Bestehensnorm, GuidedOnboarding, SprintDrill, FocusTimer, Lightbox and Werkstatt panel trap/restore focus, close on Escape; backdrops are not tab stops.
- **Shared primitives:** `SubjectMark` (mark/code/motif), `StatusBadge`, `ProgressBar`, `EmptyState`, `ErrorState`, `GamificationStrip`, `ConsistencyHeatmap`, `AchievementsGallery`, `FocusTimer`, `SprintDrillModal`, `GuidedOnboardingModal`, `BestehensnormWidget`, `ExternalAidsChecklist` all use the tokens above. `BestehensnormWidget` shows a neutral **Noch offen** state with `Noch keine Prüfung absolviert — Startwerte für die Simulation.` when no Probetest attempt exists (and the home Bestehensnorm button likewise says `Noch offen`); once attempts exist or a simulator grade is edited, the SBFI pass/fail calculation is shown as before.
- **Loading/error:** tonal skeletons and `ErrorState` (deep slate danger, no red) with retry.

## Dark mode

Designed, not inverted: deep fog `#08110F`, paper `#101B18`, sunken `#1C2D29`, warm off-white text `#F1ECDF`, pale sage `#9FC9B8`, alt pine `#173B36` for dark emphasis blocks, inverted grayscale archival plates. Top bar `#06110F`.

## Accessibility

WCAG 2.2 AA target: contrast checked in both themes (small labels on fog/sunken use `--fg-secondary` or the AA-safe `--fg-muted #56675F`), visible focus outlines, skip link, keyboard-operable dialogs with focus traps, labelled controls, 44px touch targets on mobile/coarse pointers, colour never the sole state cue, reduced motion honoured. No drawn line/thread/waypoint graphics; no red/yellow accents.
