# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

天天基金持仓总览 — a personal dashboard for East Money (天天基金) holdings. The server is Express + Node ESM, the client is React 19 + Vite + Tailwind v4. All upstream fund data comes from a local CLI `ttskill` (default `/Users/eli/.local/bin/ttskill`) which wraps 天天基金 skills; there is no upstream HTTP API except `src/indexData.js` (market indices) and `src/ranks.js` (fund detail HTML), which call East Money endpoints directly.

## Commands

| Task | Command |
| --- | --- |
| Start prod server (port 3456) | `npm start` |
| Client dev server | `npm run dev:client` |
| Build client into `client/dist` | `npm run build:client` |
| Server unit tests | `npm test` |
| Server tests watch | `npm run test:watch` |
| Run a single server test file | `npx vitest run tests/unit/ranks.test.js` |
| Client unit tests | `npm run test:client` |
| E2E (Playwright, port 3457) | `npm run test:e2e` |
| Everything | `npm run test:all` |

First-time E2E: `npx playwright install chromium`.

Client lint: `cd client && npm run lint`. There is no root lint.

## TDD workflow

This repo is developed test-first (see README). When adding a feature or fixing a bug:
1. Red — write a failing test first. Server logic → `tests/unit/*.test.js`; client → `client/src/**/*.test.{js,jsx}` colocated with the component; user flows → `tests/e2e/*.spec.js`.
2. Green — minimal code to pass.
3. Refactor under tests.

`vitest.config.js` only includes `tests/unit/**/*.test.js` — server tests. Client tests have their own vitest config inside `client/`. Don't put server tests under `client/` or vice versa.

## Architecture

### Backend (`src/`)

`createApp({ runTtskill, cacheFile, recommendCacheFile, rationCacheFile, indexCacheFile, rankCacheFile, clientDist, publicDir, ...ttlOverrides })` is the composition root. `server.js` wires it with the real `ttskill` runner and on-disk cache files; `tests/e2e/server.js` wires it with a fixture-backed fake `runTtskill`. Every external dependency (`runTtskill`, file paths, `now()`) is injected — keep it that way so tests don't touch the network or the real CLI.

Modules:
- `ttskill.js` — `createTtskillRunner({ spawnFn })` spawns the local `ttskill` binary and unwraps `raw.data.raw_result.body`. Mock via `spawnFn`.
- `ranks.js` — pure helpers to extract fund codes from holdings, fetch近1月 peer ranks via East Money HTML scraping, and read/write `rank.cache.json`. Pure functions are exported for direct unit testing.
- `recommend.js` — pulls top-N funds across 5 periods (1w/1m/3m/6m/1y) via `TTFUND_CONDITION_SELECT`, writes `recommend.cache.json`, exposes `GET /api/recommend` + `POST /api/recommend/sync` (streamed, NDJSON).
- `ration.js` — 定投 (auto-invest) plans across 3 states (active/paused/terminated).
- `indexData.js` — market indices via East Money quote API (injectable `fetchFn`).

API endpoints are defined inline in `src/app.js`. The `POST /api/sync` endpoint streams progress as newline-delimited JSON (`{step, status, text}`) — the client parses this in `hooks/useSync.js`.

### Cache files (root, gitignored)

`cache.json` (holdings), `recommend.cache.json`, `ration.cache.json`, `index.cache.json`, `rank.cache.json`. All have TTLs defined in `createApp` defaults; each `GET` endpoint returns `{cached, age_sec, ...}` so the client can show expired state. When adding a new cache, follow the same pattern: write from a `POST /api/.../sync`, read with TTL flag, add the path to `createApp` params and `server.js`.

### Frontend (`client/`)

React 19, Tailwind v4 (via `@tailwindcss/vite`), Radix UI primitives, `@tanstack/react-table`. UI primitives live in `client/src/components/ui/` (shadcn-style: `button`, `card`, `progress`, `tabs`, `tooltip`, `charts`).

Tabs are hash-routed in `App.jsx` (`VALID_TABS`); nav items map to `NAV_ITEMS`. Data fetching is split into hooks (`hooks/useSync.js`, `useRecommendSync.js`, `useRationSync.js`, `useIndexSync.js`, `useFundPerformance.js`) — each owns one sync endpoint + cache read. Theme and locale are also hooks (`useTheme`, `useI18n`) with `localStorage` persistence.

i18n (`client/src/i18n.js`) is hand-rolled with `zh-CN` / `en-US` message maps; keys are referenced as `t("key")`. Add new strings to both locales.

### E2E

`tests/e2e/server.js` builds the same `createApp` but swaps `runTtskill` for a fixture reader over `tests/e2e/fixtures/*.json`. The Playwright `webServer` boots it on port 3457. `globalSetup.js` builds the client first so `client/dist` is served. Set `E2E_SEED_CACHE=1` to pre-seed `cache.json` for tests that need a warm cache without calling sync.

## Conventions

- ESM throughout (`"type": "module"`); use `import`/`export`, `node:` prefixes for built-ins.
- No TypeScript. JSDoc only where types are non-obvious.
- Server code stays framework-light — business logic in pure modules (`ranks.js`, `recommend.js`, `ration.js`), Express only in `app.js`.
- Don't introduce new runtime dependencies without a clear need; the server is intentionally just `express`.
