import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { useApp } from './state/store.ts';

// Debug / e2e handle (read-only use): ?debug exposes the app store on window.
if (new URLSearchParams(window.location.search).has('debug')) {
  (window as unknown as { __app?: typeof useApp }).__app = useApp;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
