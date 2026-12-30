import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { App } from './App';
import { PROJECTS, SMALL } from './data';
import { fromOldLink } from './oldLinks';
import './style.css';
import './page.css';
import './keyboard.css';

const now = fromOldLink(location.pathname, [...PROJECTS, ...SMALL].map((p) => p.slug));
// A link to a part of the home page keeps it
if (now) history.replaceState(null, '', now === '/' ? `/${location.hash}` : now);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>
);
