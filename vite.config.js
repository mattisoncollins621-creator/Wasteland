import { defineConfig } from 'vite';
// Relative base so the same build works on GitHub Pages (/Wasteland/) and inside a Steam wrapper later.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  optimizeDeps: { exclude: ['recast-navigation', '@recast-navigation/core', '@recast-navigation/three'] },
});
