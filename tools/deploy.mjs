// Publishes dist/ to the gh-pages branch, which GitHub Pages serves as the live website.
// Usage: npm run deploy   (builds and tests first)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });
const out = (cmd) => execSync(cmd).toString().trim();
const remote = out('git remote get-url origin');
const sha = out('git rev-parse --short HEAD');
if (out('git status --porcelain')) console.warn('Warning: uncommitted changes - the live site will not match any commit exactly.');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wasteland-pages-'));
fs.cpSync('dist', tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
fs.writeFileSync(path.join(tmp, 'version.txt'), `${sha} ${new Date().toISOString()}\n`);
run('git init -q -b gh-pages', tmp);
// What is published already is fetched first (its one commit). The site is still pushed as a single new commit with
// no history, but git then sends only the files that changed. Sent whole, the site is one upload of its full size
// every time, and at 60 MB (once the music went in, D-089) that upload was cut off twice running (HTTP 502).
try { run(`git fetch -q --depth 1 ${remote} gh-pages`, tmp); } catch { console.warn('Could not fetch what is published: sending the whole site.'); }
run('git add -A', tmp);
run(`git -c user.name="${out('git config user.name') || 'Wasteland deploy'}" -c user.email="${out('git config user.email') || 'deploy@localhost'}" commit -q -m "Publish ${sha}"`, tmp);
run(`git push -f ${remote} gh-pages`, tmp);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Published ${sha} to gh-pages.`);
