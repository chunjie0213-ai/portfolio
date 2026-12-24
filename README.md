# Portfolio

Source of my portfolio site: [tanchunjie.vercel.app](https://tanchunjie.vercel.app).

Five projects get a full-screen scene you can play with and a short page of their own (`/work/:slug`). Four more are listed at the bottom of the home page.

## Stack

React 19, TypeScript, Vite and Tailwind CSS 4. Motion uses Framer Motion.

The chatbot on the home page is the real trained network from [tarumt-ai-chatbot](https://github.com/chunjie0213-ai/tarumt-ai-chatbot), running in the browser (`src/lib/campusModel.ts`). A test compares its answers with the original model.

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
| `src/components/` | Pages and interface components |
| `public/projects/`, `public/demos/` | Screenshots of the real apps and short silent recordings |
| `scripts/portfolio-config.test.mjs` | The checks run by `npm test` |
| `vercel.json`, `public/_redirects` | Routing and cache settings for Vercel, Netlify or Cloudflare Pages |

## Mock data

These are student projects. The screenshots and recordings show mock data, not real customers, sales or incidents. Any brand names belong to their owners, who are not involved.

## Reuse

You are welcome to read the code. The text, screenshots and videos describe my own and my teammates' work, so please do not republish them as yours.
