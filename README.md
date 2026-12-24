# Portfolio

Source of my portfolio site: [tanchunjie.vercel.app](https://tanchunjie.vercel.app).

It has a home page, a project list, an about page and one case study per project (`/work/:slug`), for nine projects.

## Stack

React 19, TypeScript, Vite and Tailwind CSS 4. Motion uses GSAP, Lenis, Framer Motion and Lottie.

## Run it

Needs Node.js 20.19 or newer.

```bash
git clone https://github.com/chunjie0213-ai/portfolio.git
cd portfolio
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Check the project data, links, media files and deployment config |
| `npm run build` | Type-check, then build into `dist/` |
| `npm run preview` | Serve the production build locally |

No environment variables are needed.

## Where things are

| Path | Contents |
|---|---|
| `src/data/portfolio.config.ts` | Profile text and all project content |
| `src/data/contributors.json` | Contributor names and avatars, stored so the site makes no GitHub API calls |
| `src/components/` | Pages and interface components |
| `public/projects/`, `public/demos/` | Screenshots and short silent demo videos |
| `scripts/portfolio-config.test.mjs` | The checks run by `npm test` |
| `vercel.json`, `public/_redirects` | Routing and cache settings for Vercel, Netlify or Cloudflare Pages |

## Reuse

You are welcome to read the code. The text, screenshots and videos describe my own and my teammates' work, so please do not republish them as yours.
