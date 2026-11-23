# Tan Chun Jie — Engineering Portfolio

Multi-page software engineering & Applied AI portfolio (`/`, `/projects`, `/about`, `/work/:slug`) built with **Vite + React + TypeScript + Tailwind CSS**, powered by **GSAP (`ScrollTrigger`)**, **Lenis**, **Framer Motion**, **Lottie**, and a pointer-reactive ambient `<canvas>`.

## Quick Start

```bash
npm install
npm run dev
```

## Production Build & Verification

```bash
npm test
npm run build
npm run preview
```

## Media Assets, Deployment & Configuration

- `src/data/portfolio.config.ts` — Profile config (`Jun - Nov 2027` internship window), 9 curated project definitions, `slides` sequences, and `CAPABILITY_STRATA`
- `src/data/contributors.json` — Pre-cached static GitHub contributors metadata (zero runtime GitHub API calls)
- `public/projects/*.webp` — Real `16:10` / mobile product screenshots (`50 KB` – `227 KB` WebP)
- `public/demos/*.mp4` — Silent looping demo videos (`91 KB` – `1.7 MB` `faststart` H.264 MP4)
- `public/og-cover.png` & `public/favicon.svg` — OpenGraph `1200×630` social card & dark-minimalist favicon
- `vercel.json` & `public/_redirects` — SPA deep-link rewrites and long-lived static asset caching headers for Vercel & Cloudflare Pages / Netlify
