# Portfolio

Source of my portfolio site: [tanchunjie.vercel.app](https://tanchunjie.vercel.app).

The home page is a keyboard. My name is on the blue keys, five small screens show the main projects, and the other keys are the tools I used. You can type on it: a skill, a project name, or 1 to 5 to open a screen. On a phone each project gets its own full screen instead.

## Stack

React 19, TypeScript, Vite and plain CSS. The keyboard is a set of photographs rendered in Blender, with real links and buttons lying over the keys.

Two project pages have something to try:

- **TAR UMT Chatbot:** the trained network from [tarumt-ai-chatbot](https://github.com/chunjie0213-ai/tarumt-ai-chatbot) runs in the browser (`src/campusModel.ts`). A test compares its predictions with the original model.
- **HRIPCB Vision Lab:** find the faults on a circuit board, then compare with what the model found.

## Run it

Needs Node.js 22.18 or newer.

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
| `src/data.ts` | Profile text and all project content |
| `src/Board.tsx`, `src/Band.tsx`, `src/Phone.tsx` | The keyboard, the project screens and the phone version |
| `src/ProjectDialog.tsx` | The page of each project |
| `src/oldLinks.ts` | Sends links from the old site (`/work/...`) to the right page |
| `public/desk/` | Photographs and short films of the keys |
| `public/shots/`, `public/demos/` | Screenshots of the real apps and short silent recordings |
| `vercel.json`, `public/_redirects` | Routing and cache settings |

## Mock data

These are student projects. The screenshots and recordings show mock data, not real customers, sales or incidents. Any brand names belong to their owners, who are not involved.

## Reuse

You are welcome to read the code. The text, screenshots and videos describe my own and my teammates' work, so please do not republish them as yours.
