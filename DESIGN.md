# DESIGN.md — Passerelle 2027 (Signalweg)

## Discovery context

- **Artifact:** Multi-user web + Capacitor mobile study workspace for the Swiss Passerelle (SBFI / SMK) summer session 2027.
- **Audience:** A BM candidate studying for months across 8 subjects, 69 chapters, drills, labs, podcasts and 5 mock exams. Long daily sessions on desktop and phone.
- **Primary job:** Make the next study step obvious and doable. One route, no maze.
- **Direction:** _Signalweg_ — Swiss wayfinding. Cool chalk ground, blue-black ink, one signal-red route line, waypoint markers, big confident grotesque type, flat rules, sharp corners. The memorable thing is the **red thread** (`die rote Linie`): a continuous route that runs from the navigation through "Heute", each chapter, the drill session and into the exams.

## Signature move

**Der rote Faden.** Four stations in the order a learner actually works:

1. **Heute** (`/`) — orient: today's guided route, three waypoints, one primary start action.
2. **Lernen** (`/faecher`, `/kapitel/*`) — understand: chapters with contextual drills embedded in the chapter's _Üben & Recall_ tab.
3. **Üben** (`/ueben`) — apply: varied drill generator with a visible scratchpad and waypoint solution steps; rounds of 5.
4. **Prüfen** (`/probetests`) — prove: written, oral and grading tools.

The same red line and numbered waypoints reappear in the desktop rail, mobile tabs, dashboard hero, chapter stepper, drill progress and solution steps.

## Typography

- **Display / UI / headings:** `Archivo Variable` (`@fontsource-variable/archivo/wdth.css`, width axis 62–125%, display set at `font-stretch: 108%`, weights 700–800, tracking −0.02em).
- **Body / reading:** `Public Sans Variable` (`@fontsource-variable/public-sans`), 16px base, prose 17px / 1.72, max 68ch.
- **Code / math / tabular data:** `JetBrains Mono Variable` (kept from previous system).
- All three self-hosted via `@fontsource-variable`; no Google Fonts network requests.
- Avoid: tracked ALL-CAPS eyebrows, middle-dot meta strings, serif+cream+terracotta editorial clichés, mono decoration on ordinary labels.

## Color — "Chalk & Signal"

Authored as tokens in `src/routes/layout.css`; all body text pairs verified ≥ 4.5:1 (WCAG AA) in both themes.

| Role               | Light                 | Dark                  |
| ------------------ | --------------------- | --------------------- |
| bg                 | `#EDF0EE`             | `#0B1013`             |
| surface            | `#F6F8F7`             | `#12191D`             |
| surface-elevated   | `#FFFFFF`             | `#192227`             |
| surface-sunken     | `#E1E6E4`             | `#070B0D`             |
| fg                 | `#0F1518`             | `#EDF1EF`             |
| fg-secondary       | `#334046`             | `#B5C1C0`             |
| fg-muted           | `#56646A`             | `#8C9B9B`             |
| border / strong    | `#C3CECB` / `#7E8F8C` | `#29353A` / `#4C5D62` |
| accent (Signalrot) | `#C4161C`             | `#FF6258`             |
| accent-soft / fg   | `#F8E1DF` / `#FFFFFF` | `#331213` / `#0B1013` |
| success / soft     | `#0F6B45` / `#DCEEE4` | `#58C08B` / `#122A20` |
| warning / soft     | `#7A5208` / `#F4E9CF` | `#E4AC4B` / `#2B2110` |
| danger / soft      | `#B32020` / `#F8DFDF` | `#F0716C` / `#311617` |
| info / soft        | `#155A78` / `#DDEBF2` | `#6BAAD6` / `#12242F` |

Subject waymark colors (small squares/borders only): math `#1F4E8C`, phys `#0E6A78`, chem `#6A3F86`, bio `#1D6B44`, gs `#8A4D16`, geo `#11625C`, de `#A02A26`, en `#51407A` (dark-theme pastel variants in tokens).

Distribution follows 60-30-10: chalk/ink dominate, surfaces step by lightness, signal red is reserved for the thread, current waypoint, focus rings, highlights and selected states. Purple gradients, neon, glassmorphism, decorative blobs and gradient text stay banned.

## Shape, spacing, motion

- **Radii:** `--radius-sm: 0` (primary), `--radius-md: 2px` (small chips). No 6px+ rounding on cards/panels.
- **Shadows:** only on overlays/popovers (`--shadow-floating`); flat surfaces use borders and tone steps.
- **Spacing:** 4px base; tight inside waypoint groups, generous (2.5–3.5rem) between sections.
- **Motion:** 120–280ms ease-out on color/transform/opacity only; `prefers-reduced-motion` respected globally. Progress uses `transform: scaleX`, never width transitions.
- **Icons:** `lucide-svelte`, stroke 1.7–1.9, 13–19px, alongside text (no icon-tile feature cards).

## Components and states

- **Buttons:** `.btn` uses Archivo 600. Primary is ink-on-chalk (`fg` / `bg`) — not red; hover uses `fg-secondary`. Secondary is white surface with `border-strong`; ghost is transparent. All states include hover/active/focus-visible/disabled; ≥44×44px on mobile.
- **Waypoints:** numbered square node (22–28px) connected by a 2px red line; states: done (green/check or filled), current (red filled, accent-fg number), upcoming (outline, muted).
- **Forms:** `.field-input`, `.field-select`, `.field-textarea` with `border-strong`, 2px focus ring, visible labels.
- **Overlays:** CommandPalette, Bestehensnorm, GuidedOnboarding, SprintDrill, FocusTimer, FundamentumDrawer, Lightbox all trap focus, restore focus, close on Escape; backdrop buttons are not tab stops.
- **Empty/loading/error:** skeleton blocks and `EmptyState`/`ErrorState` keep plain, directional copy.

## Navigation & responsive layout

- **Desktop (≥768px):** fixed 236px rail with brand mark, search (`⌘K`), the four red-thread stations numbered 1–4 on a red vertical line, a quiet "Werkstatt" list (3D-Labore, Podcasts, Zeitplan, Werkzeuge), and gamification/settings/theme footer. Subject list lives on `/faecher`, not the rail.
- **Mobile (<768px):** compact header (brand, focus timer, search, werkstatt menu) + five-tab bottom bar: **Heute · Lernen · Üben · Prüfen · Mehr** (Mehr opens the Werkstatt sheet). Safe-area insets respected; all non-prose controls ≥44×44px.
- **Drill integration:** Chapter _Üben & Recall_ tab embeds a contextual `ChapterDrill`; `/ueben` is the full station with theme picker, session rounds, scratchpad and formula drawer.

## Dark mode

Designed, not inverted: deep blue-black ground (`#0B1013`), surfaces by lightness (`#12191D` → `#192227`), off-white text, desaturated pill fills, brighter signal red (`#FF6258`) with dark text on filled controls.

## Accessibility

WCAG 2.2 AA target: verified contrast in light + dark (dashboard, search, chapters), visible focus outlines, keyboard-operable dialogs, focus traps with focusin guard, labelled controls, color never the sole state signal, reduced-motion support, 44px touch targets on coarse pointers.

## Slop audit (frontend-design skill)

- Removed the warm cream `#F6F3EC` + `Newsreader` serif + terracotta `#C23B22` editorial palette (the skill's calibration tell #1).
- Replaced generic tracked uppercase eyebrows and mono-decorated labels in the primary surfaces with sentence-case wayfinding labels in Archivo.
- Replaced boxed card grids on the dashboard with a flat route hero, hairlines and waypoint lists; only overlays carry a shadow.
- One loud element (the red thread/waypoints); everything else stays chalk, ink and quiet subject marks.
