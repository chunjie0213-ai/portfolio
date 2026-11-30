import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // Read by scripts/check-budget.mjs to measure the initial vs lazy chunk graphs.
    manifest: true,
    // The only large chunk is the lazily loaded 3D layer (three.js); first load stays small
    // and is enforced by scripts/check-budget.mjs instead.
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          // three / @react-three / maath stay in the lazily imported Experience chunk.
          return undefined;
        },
      },
    },
  },
});
