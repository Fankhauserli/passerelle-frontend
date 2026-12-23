# passerelle-frontend

Web app and Capacitor 8 mobile client for the **Passerelle 2027** study platform (SBFI/SMK Ergänzungsprüfung Sommersession 2027). The SvelteKit 5 / Runes / TypeScript / TailwindCSS v4 app is designed with the **Der Faden** system — Newsreader + Public Sans + JetBrains Mono, cool fog / warm paper / deep pine / sage palette, full-bleed editorial spreads, and one structural learning journey from Etappen 1–8 to Ziel Prüfung 2027 (no drawn thread).

See [DESIGN.md](./DESIGN.md) for the design system, gamification thresholds and tokens, and [GLOSSARY.md](./GLOSSARY.md) for the ubiquitous Passerelle domain vocabulary.

## Architecture

- **SPA-first SvelteKit 5** (`src/routes/+layout.ts`: `ssr = false`, `prerender = false`) with two adapters: `@sveltejs/adapter-node` for the web/container build and `@sveltejs/adapter-static` for the Capacitor bundle.
- **Routes** (`src/routes/`): `/` Dein Faden, `/faecher` + `/faecher/[subject]`, `/kapitel/[slug]`, `/ueben`, `/suche`, `/probetests` (+ `/[slug]`, `/muendlich`), `/labore`, `/podcasts` (+ `/[episode]`), `/zeitplan`, `/werkzeuge`, `/einstellungen`, `/login`.
- **Library** (`src/lib/`):
  - `api/` — typed `apiRequest` client, endpoint wrappers, list-envelope unwrapping, offline cache/service worker helpers.
  - `auth/` — session store (web cookie session via backend BFF; native PKCE + nonce OIDC in `native-oidc.ts`, backed by Capacitor SecureStorage).
  - `domain/` — grading/Bestehensnorm, gamification levels/XP, SM-2, countdown, display-format cleaners (`cleanPodcastTitle`, `cleanChapterTitle`), schedule week parsing/totals, probetest selection helpers.
  - `components/` — shared editorial UI (AudioPlayerBar, BestehensnormWidget, CommandPalette, FocusTimer, GamificationStrip, ConsistencyHeatmap, AchievementsGallery, …), `blocks/` chapter renderer blocks, `drills/` 27 drill families, `labs/` interactive 3D/2D labs, `markdown/` Markdown/Mermaid/KaTeX/search-snippet pipeline, `stores/` rune-based stores.
- **Content and auth data are served by the backend** (`/api/**`, `/auth/**`); this repo ships no secrets. Media/audio URLs resolve through `resolveApiUrl` (`src/lib/config.ts`).

## Getting started

Prerequisites: [Bun](https://bun.sh) (CI uses the latest 1.x release) and Node 22 for the container runtime.

```bash
bun install --frozen-lockfile
bun run dev          # Vite dev server, proxies /api + /auth to BACKEND_URL (default http://localhost:8080)
```

Useful env for local development: `BACKEND_URL=http://localhost:8080` (Vite proxy target for `/api` and `/auth`). Build-time Vite variables are listed under [Configuration](#configuration).

### Scripts and checks

| Command                | Purpose                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `bun run dev`          | Local dev server with backend proxy                                                          |
| `bun run check`        | `svelte-kit sync` + `svelte-check --tsconfig ./tsconfig.json`                                |
| `bun run lint`         | Prettier check + ESLint                                                                      |
| `bun run format`       | Prettier write                                                                               |
| `bun run test:unit`    | Vitest unit tests (`src/**/*.{test,spec}.ts`, Node environment)                              |
| `bun run build:node`   | Production SvelteKit node build (`ADAPTER=node`, output `build/index.js`)                    |
| `bun run build:static` | Static SPA build for Capacitor (`ADAPTER=static`, `build/` fallback `index.html`)            |
| `bun run test:e2e`     | Playwright E2E against `vite preview` on `127.0.0.1:4173` (build `bun run build:node` first) |

Playwright projects cover desktop (`1440×900`) and mobile (`390×844`). The E2E suite intercepts `**/api/**` with fixtures, so it runs without a live backend or session; it still exercises the real built assets, CSP and route rendering.

## Build and deployment

- **Web / container:** `Dockerfile` is a multi-stage build (`oven/bun:1-alpine` builder → `node:22-alpine` runner). `bun run build` runs the node build; the runtime runs `node build/index.js` as non-root user `node`, listening on `PORT=3000` (`HOST=0.0.0.0`). The image is designed to run behind the platform ingress with the backend on the same origin so `/api` and `/auth` are first-party.
- **CI / release:** `.github/workflows/release.yml` runs lint, type check, unit tests, node build and Playwright E2E on pushes/PRs, then builds and pushes the container image to `ghcr.io/fankhauserli/passerelle-frontend/passerelle-frontend` and pushes a `v*` Git tag. For non-pull-request pushes, the workflow also builds a static web bundle and an Android release APK artifact. Android signing is mandatory for those runs: all four `PASSERELLE_KEYSTORE_*` repository secrets below must be configured or the `android` job fails with an explicit error (there is no debug/unsigned APK fallback). After building, CI verifies the APK exists, passes `apksigner verify`, is not debug-signed or debuggable, and matches package `ch.voyagera.passerelle` and the release `versionName` before uploading `android/app/build/outputs/apk/release/app-release.apk`. Production deployment (Helm/Argo CD, TLS, secrets) is managed in the separate infra repository.
- **Flashcards (SM-2):** `/werkzeuge?tab=karten` shows the deck overview and launches a full-viewport study mode with large cards, spaced-repetition ratings (keys 1–4, Space to reveal, Esc to exit) and an ephemeral Apple Pencil scratchpad that clears after every card. Deep link: `/werkzeuge?tab=karten&lernmodus=1` (optional `&fach=<slug>`).
- **Mobile:** Capacitor projects live in `android/` and `ios/` (`capacitor.config.json`, app id `ch.voyagera.passerelle`). Build the static bundle (`bun run build:static` with the mobile Vite env values), then run `bunx cap sync android` / `ios`. Native builds do not use cleartext HTTP, and web tokens never live in browser storage. Android release signing uses the git-ignored `android/keystore.properties` locally or the `PASSERELLE_KEYSTORE_PATH`, `PASSERELLE_KEYSTORE_PASSWORD`, `PASSERELLE_KEY_ALIAS` and `PASSERELLE_KEY_PASSWORD` environment variables; in CI, repository secrets `PASSERELLE_KEYSTORE_BASE64` (base64 of the JKS), `PASSERELLE_KEYSTORE_PASSWORD`, `PASSERELLE_KEY_ALIAS` and `PASSERELLE_KEY_PASSWORD` are required for the signed release build (any missing secret fails the `android` job).

### GitHub Releases (Android APK + unsigned iOS IPA)

On pushes to `main`, the release workflow builds:

- the **signed Android release APK** (`android` job, using all four `PASSERELLE_KEYSTORE_*` repository secrets; missing secrets fail the job and no debug/unsigned APK is published; the job verifies the signature, package and versionName before upload),
- an **unsigned iOS IPA** (`ios` job on a `macos-latest` runner; `xcodebuild -target App -sdk iphoneos CODE_SIGNING_ALLOWED=NO`),
- and a **GitHub Release** `v<version>` (`release` job) containing `Passerelle-<version>.apk`, `Passerelle-<version>-unsigned.ipa` and `SHA256SUMS.txt`.

The GitHub Release assets are the authoritative distributable artifacts. Local outputs under `android/app/build/` are untracked developer builds (different build timestamps/asset hashes) and are never release artifacts; verify downloads against `SHA256SUMS.txt` on the release page.

iOS cannot install an unsigned IPA directly from a release page. To sideload it without the App Store, download `Passerelle-<version>-unsigned.ipa` and re-sign it with your own Apple ID using **AltStore**, **SideStore** or **Sideloadly** (AltServer can auto-refresh on the same Wi-Fi). With a free Apple ID the sideloaded app expires after 7 days and must be refreshed/re-signed; a paid Apple Developer account lasts longer. Passerelle progress (XP, objectives, drills, attempts) is stored on the server, so re-signing or reinstalling does not lose learning progress; only local-only data (offline cache, scratchpad sketches) may be lost if the app is deleted. Alternatively, use the web app as a PWA (Safari → "Zum Home-Bildschirm") with no expiry and no Apple account.

## Legal & compliance

Swiss revFADP/FMG/UWG and EU GDPR/ePrivacy/accessibility measures, data map, breach process and open operator tasks are documented in [`COMPLIANCE.md`](COMPLIANCE.md). Public legal pages: `/datenschutz`, `/nutzungsbedingungen`, `/impressum`, `/barrierefreiheit`; account data export and deletion live under `/einstellungen`.

## Configuration

All Vite variables are **build-time inlined** (set them in the environment or CI, then rebuild; changing them at runtime has no effect).

| Variable                     | Default / source                                               | Purpose                                                                                         |
| ---------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `BACKEND_URL`                | `http://localhost:8080` (dev proxy only)                       | Target for `/api` and `/auth` during `bun run dev`                                              |
| `VITE_API_BASE_URL`          | same origin on web; `https://passerelle.voyagera.ch` on native | API/media base URL; defaults are in `src/lib/config.ts`                                         |
| `VITE_OIDC_ISSUER`           | `https://auth.voyagera.ch`                                     | Zitadel issuer for native OIDC authorize/token endpoints                                        |
| `VITE_OIDC_MOBILE_CLIENT_ID` | optional override; default `404622801442439367` (public)       | Native OIDC public client id for Zitadel "Passerelle Mobile" (PKCE public client, not a secret) |
| `VITE_OIDC_PROJECT_ID`       | optional override; default `404622801308221639` (public)       | Zitadel project id used for project audience/roles scopes in the native authorize request       |

The release workflow passes the `VITE_OIDC_*` repository Variables when set (falling back to the production public IDs in `src/lib/config.ts` and the workflow) and verifies both values are present in the built `build/` bundle before syncing Capacitor. Overrides remain supported for staging deployments. The native redirect URIs (`ch.voyagera.passerelle://auth/callback` and `.../auth/logout`) must be registered on the Zitadel native application (managed in `voyagera-ch/infra`); changing the app scheme requires updating Zitadel first.

## Security notes and advisory mitigations

- **CSP and headers:** `svelte.config.js` defines a strict CSP (`default-src 'self'`, self-hosted fonts, `object-src 'none'`, `frame-ancestors 'none'` on the node adapter, explicit Zitadel/API connect origins). Output sanitization uses DOMPurify / escaped Svelte interpolation for search snippets and Markdown rendering.
- **Auth/CSRF:** The web app relies on the backend's HTTP-only session cookie (Zitadel BFF); mutating JSON requests send `X-Requested-With: passerelle-web`. Native uses Authorization Code + PKCE with state/nonce, stores tokens only in Capacitor SecureStorage (iOS Keychain `whenUnlockedThisDeviceOnly` / Android Keystore), and sends `Authorization: Bearer` with credentials omitted.
- **`bun audit` advisory mitigation:** At the `0.1.0-pre.24` audit, `bun audit` reports four advisories in the locked `@sveltejs/kit` 2.70.4 (one high remote-form DoS, one moderate `query.batch`, two low enhanced-form redirect/prerender XSS). These code paths are **not reachable** in this app: `ssr = false` and `prerender = false`, there are no remote functions, no `$app/server` imports, no `query.batch`, no `use:enhance`, no SvelteKit form actions and no server-side cookies/session logic; all forms use client-side `onsubmit` handlers calling the JSON `apiRequest` helper. The CI runs `bun audit || true` as an advisory gate and the lockfile pins `katex@0.19.1` and `cookie@0.7.0` via `overrides`. Upgrade `@sveltejs/kit` once patched releases are available and re-run the audit.
- **Native ID token note:** `src/lib/auth/native-oidc.ts` validates the ID token's nonce, issuer, audience, `exp` (with leeway) and `nbf`, and enforces a strict algorithm allowlist (`RS256`, `ES256`, `EdDSA`; malformed/`none` and symmetric algorithms are rejected). It does **not** verify the JWT signature locally: the ID token is only client-side defense-in-depth after the code+PKCE exchange, and **API authorization relies on the access token, which the backend verifies against Zitadel's JWKS**. Do not treat client-side ID-token claims as an authorization boundary.
- **Reporting:** Please report security issues privately to the repository owner rather than opening a public issue with exploit details.
