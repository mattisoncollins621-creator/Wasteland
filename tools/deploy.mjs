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
run('git add -A', tmp);
run(`git -c user.name="${out('git config user.name') || 'Wasteland deploy'}" -c user.email="${out('git config user.email') || 'deploy@localhost'}" commit -q -m "Publish ${sha}"`, tmp);
run(`git push -f ${remote} gh-pages`, tmp);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Published ${sha} to gh-pages.`);
