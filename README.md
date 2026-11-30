# Tan Chun Jie — Engineering Portfolio

**HALF-RENDERED.** A toy figure of me stands half-rendered in a display case; an amber seam
finishes the render, and every project gets its own small 3D stage that plays the one failure
it was built to prevent. All text, links and data stay real DOM. The 3D layer is an enhancement
that loads lazily and falls back cleanly.

Routes: `/`, `/projects` (alias `/archive`), `/about`, `/work/:slug`.

## Stack

- Vite 8 + React 19 + TypeScript 7 + Tailwind CSS 4
- three.js 0.187 + React Three Fiber 9 + maath (lazy chunk only, custom GLSL, no post-processing composer)
- zustand (DOM ↔ 3D bridge), procedural Web Audio (muted by default), EN / 简体中文 i18n (no library)

## Quick start

```bash
npm install
npm run dev
```

## Verification gate

```bash
npm run typecheck
npm test
npm run build
npm run budget
npx playwright test
```

`npm run preview` serves the production build (E2E uses its own server on port 4174).

## Where things live

- `src/data/portfolio.config.ts` — the single source of facts (profile, 9 projects, media).
- `src/data/claims.ts` — honesty layer: evidence tier per headline metric, and reviewed wording fixes.
- `src/data/engineering-notes.ts` — limits / next steps per project (reviewer view, not measured results).
- `src/data/portfolio.zh.ts`, `src/i18n/` — Chinese prose overlay and UI dictionaries (facts never duplicated).
- `src/state/` — avatar FSM, quality tiers, routes (pure, unit-tested), app store.
- `src/three/` — the only place that imports three.js: canvas, avatar seam shader, camera rail, stages.
- `src/audio/` — synth, downloaded on the first sound toggle.
- `public/avatar/` — 10 pose renders (9 used; `avatar-coding` is excluded on purpose).
- `IMPLEMENTATION_PLAN.md`, `docs/planning/phase1/` — design plan and the four planning reports.

## Hidden things

- Click the figure four times quickly.
- Leave the page alone for 25 seconds.
- Type `debug` (or the Konami code) for the engine panel.
- `⌘K` / `Ctrl+K` reaches everything, including a 3D-free quick view.
