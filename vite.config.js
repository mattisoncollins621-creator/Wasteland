import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
// The build's own number (the commit it was made from), shown on the handbook's cover so that Matt can see which
// build his browser has (D-097). A publish is made from a clean tree, so it is the number the publish reports.
let build = 'dev';
try { build = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'dev'; } catch { /* not a checkout */ }
// Relative base so the same build works on GitHub Pages (/Wasteland/) and inside a Steam wrapper later.
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  optimizeDeps: { exclude: ['recast-navigation', '@recast-navigation/core', '@recast-navigation/three'] },
});
