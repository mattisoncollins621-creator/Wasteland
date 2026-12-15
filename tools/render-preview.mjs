// Renders preview.html headlessly into images, for approving models without a browser.
// Usage: node tools/render-preview.mjs <out dir> '<json jobs>'
//   each job: [name, query, clip or null, frames]   e.g. ["walk", "model=char&file=fisher.glb&angle=35", "Walking_A", 16]
//   optional 5th item: [width, height] of the window (default 480 x 640).
//   a job without a clip writes one still. Frames are evenly spaced through the clip: <out dir>/<name>/00.png ...
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const [outDir, jobsArg] = process.argv.slice(2);
const server = await createServer({ server: { port: 4181, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 480, height: 640 } })).newPage();
page.on('pageerror', (e) => console.log('ERR', e.message));
for (const [name, query, clip, n = 1, size = [480, 640]] of JSON.parse(jobsArg)) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto('http://localhost:4181/preview.html?' + query);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  fs.mkdirSync(`${outDir}/${name}`, { recursive: true });
  const clips = await page.evaluate(() => window.__clips || {});
  for (let i = 0; i < n; i++) {
    if (clip) await page.evaluate(([c, t]) => window.__pose(c, t), [clip, clips[clip] * i / n]);
    await page.screenshot({ path: `${outDir}/${name}/${String(i).padStart(2, '0')}.png` });
  }
  console.log(name, JSON.stringify(await page.evaluate(() => window.__stats)));
}
await browser.close(); await server.close();
