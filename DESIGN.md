# DESIGN.md — Passerelle 2027 (Swiss Editorial / Academic Atelier)

- **Artifact type:** Multi-user web + Capacitor mobile study workspace & editorial reader.
- **Audience:** Swiss Passerelle (SBFI / SMK) Sommersession 2027 learner (GIBB TALS background).
- **Adjectives:** Archival, Precise, Calm, Studious, Swiss.
- **Signature move:** Asymmetric **Swiss Reading Sheet** — warm archival paper (`#F6F3EC`) / deep graphite (`#131416`) ruled by `1px` hairlines, pairing `Newsreader` prose with tabular `JetBrains Mono` exam metadata and restrained Swiss vermilion (`#C23B22` / `#E05A40`).
- **Fonts (100% self-hosted):** `@fontsource-variable/newsreader`, `@fontsource/ibm-plex-sans`, `@fontsource-variable/jetbrains-mono`.
- **Anti-AI-slop rules:** Zero purple/indigo gradients, zero neon glow, zero glassmorphism soup, zero border+shadow stacking, flat hairline rules, max 2 radii (`2px`, `6px`), single icon set (`lucide-svelte`, stroke `1.6`), color never the sole state signal.
- **Layout:** Desktop 3-column reading layout (`252px` left rail | `1fr` centered `68ch` reading column | `268px` right TOC/Lernziele/notes rail). Mobile `< 768px`: 5-tab bottom navigation (`Start`, `Fächer`, `Audio`, `Prüfungen`, `Mehr`) respecting `env(safe-area-inset-*)` and `>= 44px` touch targets.
- **Full tokens:** See `src/routes/layout.css` and shared specification `DESIGN_SYSTEM.md`.
