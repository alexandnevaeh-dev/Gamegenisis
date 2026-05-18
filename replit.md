# MetroidForge AI

A production-oriented, touch-friendly AI metroidvania game creation platform. Users generate a complete metroidvania game using AI — flowing through Concept → Bible → Story → Characters → World → Mechanics → Audio → Assets → Prototype — then export it as an Android APK/AAB via EAS.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/metroidvania run dev` — run the Expo app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_API_KEY` — auto-provisioned via Replit AI Integrations

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Expo SDK 54 (React Native 0.81) — mobile frontend
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Anthropic Claude (claude-sonnet-4-6 default) via Replit AI Integrations
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Game Engine: Phaser 3 / HTML5 Canvas embedded in WebView

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for the API contract
- `lib/db/src/schema/` — Drizzle ORM table definitions (7 tables)
- `lib/api-zod/src/generated/` — generated Zod schemas from OpenAPI
- `lib/integrations-anthropic-ai/` — Replit-managed Anthropic AI client
- `artifacts/api-server/src/routes/` — Express route handlers (projects, bible, stages, jobs, assets, exports, models)
- `artifacts/api-server/src/lib/generation-service.ts` — AI generation pipeline (9 stages)
- `artifacts/metroidvania/app/(tabs)/` — Expo screens (Projects, Studio, Playtest, Export, Settings)
- `artifacts/metroidvania/state/projectStore.tsx` — React Context for current project + active stage
- `artifacts/metroidvania/lib/gameEngine.ts` — Self-contained HTML5 Canvas game (Prototype preview)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → Zod schemas + React Query hooks
- **Async generation**: POST /generate returns a job ID immediately; client polls GET /jobs/:id every 1.5s
- **Self-contained game engine**: HTML5 Canvas platformer with touch controls (no CDN dependencies); injected into WebView
- **Replit AI Integrations**: No user API key required; Anthropic Claude is billed to Replit credits
- **UUID text PKs**: `$defaultFn(() => crypto.randomUUID())` for all primary keys

## Generation Pipeline (9 stages)

Each stage builds on previous ones for narrative consistency:
1. `concept` — game title, tagline, premise, USP
2. `bible` — world rules, art direction, tone guide, naming conventions
3. `story` — 3-act story, factions, protagonist/antagonist, plot twists
4. `characters` — protagonist, NPCs, enemies, minibosses, bosses
5. `world` — biomes, rooms, progression gates, world map
6. `mechanics` — movement, combat, abilities, upgrades, XP system
7. `audio` — music themes, SFX, ambience, dynamic layers
8. `assets` — sprite specs, tilesets, UI elements, color palette
9. `prototype` — Phaser 3 configuration (playerConfig, platforms, enemies)

## Product

- Create game projects with theme, art style, tone, difficulty, inspiration
- Generate any/all 9 stages on-demand using AI
- Regenerate individual stages; each stage shows its content as formatted sections
- Playtest a self-contained HTML5 canvas platformer (configured by the Prototype stage)
- Export Android APK/AAB via Expo EAS CLI
- Configure which Claude model handles each generation task

## User preferences

- Dark game studio aesthetic: primary #7c3aed (purple), accent #06d6d0 (cyan), background #0d0d1a

## Gotchas

- WebView game preview works on native builds; on web (browser preview) it falls back to a text message
- After updating DB schema, always run `pnpm --filter @workspace/db run push` before restarting the API server
- The generation-service uses `setImmediate` for async execution — fire-and-forget; server restart will lose in-flight jobs (job status stays "running" in DB)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `eas.json` for build profiles (Android APK/AAB + iOS)

## EAS (App Store / Play Store) Workflow

The Expo app lives in `artifacts/metroidvania` (slug `metroidvania`). Run EAS commands from that directory or via the workspace filter.

One-time setup:

```bash
# Install EAS CLI globally (host machine, not inside Replit container)
npm install -g eas-cli

# Log in to your Expo account
pnpm --filter @workspace/metroidvania run eas:login

# Link this folder to an Expo project (writes the projectId into app.json)
cd artifacts/metroidvania && eas init --id <your-expo-project-id>
```

Build commands (run from repo root):

```bash
# Dev client (Android APK + iOS simulator) — for on-device testing
pnpm --filter @workspace/metroidvania run eas:build:dev

# Internal preview (signed APK for Android, ad-hoc IPA for iOS)
pnpm --filter @workspace/metroidvania run eas:build:preview

# Android-only
pnpm --filter @workspace/metroidvania run eas:build:apk   # sideload APK
pnpm --filter @workspace/metroidvania run eas:build:aab   # Play Store bundle

# Production (App Store + Play Store, both platforms, auto-increments build number)
pnpm --filter @workspace/metroidvania run eas:build:production
```

Submit to stores:

```bash
pnpm --filter @workspace/metroidvania run eas:submit:ios
pnpm --filter @workspace/metroidvania run eas:submit:android
```

Before submitting iOS, fill in `submit.production.ios` in `eas.json` (appleId, ascAppId, appleTeamId). Before submitting Android, place your Google Play service-account JSON at `artifacts/metroidvania/google-services.json`.

### Running EAS from this Repl

`eas build` reaches for git, which the Replit sandbox blocks. Always prefix with `EAS_NO_VCS=1` so EAS uploads a tarball instead:

```bash
cd artifacts/metroidvania && EAS_NO_VCS=1 eas build --profile preview --platform android --non-interactive --no-wait
```

`EXPO_TOKEN` is stored as a Replit Secret and is picked up automatically. The project is linked to Expo project `@alexandnevaeh/metroidvania` (projectId `014b39bc-b2f9-42bb-a7b6-9373fb39025c`).

### Latest preview builds

- **Android preview APK (latest — fix: "create game doesn't work" — surfaces error alerts + invalidates project list cache on create)** — build id `8308b64b-4d4e-4b44-a49e-bbeeb432340d`, status: queued
  - Build page (with install QR): https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/8308b64b-4d4e-4b44-a49e-bbeeb432340d
- **Android preview APK (previous — BYOK with masked-key round-trip + 13 model options: Claude/GPT/Gemini/OpenRouter)** — build id `234ba4e3-fd41-475f-86f0-3f2313a612fa`, status: queued
  - Build page (with install QR): https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/234ba4e3-fd41-475f-86f0-3f2313a612fa
- **Android preview APK (pre-security-fix — BYOK + 13 model options)** — build id `5bef2b43-d672-46c7-9a13-31685dfa8d95`, status: queued
  - Build page: https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/5bef2b43-d672-46c7-9a13-31685dfa8d95
- **Android preview APK (previous — playtest control fix: bottom controls no longer hidden by tab bar)** — build id `865d60db-3eeb-4d24-bf3a-ef02087462e8`, status: queued
  - Build page: https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/865d60db-3eeb-4d24-bf3a-ef02087462e8
- **Android preview APK (multi-room metroidvania: doors, bosses, projectiles, secrets, world map, endings)** — build id `96d88093-b94b-49bb-9a7b-8ffce2708399`, status: queued
  - Build page: https://expo.dev/accounts/alexandnevaeh/projects/metroidvania/builds/96d88093-b94b-49bb-9a7b-8ffce2708399
- **Android preview APK (previous — single-room playtest)** — build id `8fd56879-1064-4cb6-a6e8-cd5b44ab1a38`, status: FINISHED
  - Direct APK: https://expo.dev/artifacts/eas/iL9DabWUAgfz26T8LNpJaf.apk
