// Publishes dist/ to the gh-pages branch, which GitHub Pages serves as the live website.
// Usage: npm run deploy   (asks the guard, builds, tests, and publishes)
//        node tools/deploy.mjs --check   (only asks the guard: nothing is built or sent)
//
// The guard (D-154; the plan doc's "Two builders at once", rule 1). Publishing puts one copy of the game in place of the
// whole live site, so a copy that is behind would take somebody's work off it without a word. It is refused when:
//   - something in the folder is not committed;
//   - the commit is missing anything that is on origin/main, or GitHub cannot be asked;
//   - its SAVE_VERSION is lower than the published game's, or the published game's cannot be read.
// It is asked twice: before the long test run, and again right before the push, because main can move in between.
// There is no way round it on purpose. To go back to an older game, undo the work with new commits on top of main
// (`git revert`) and leave SAVE_VERSION where it is, or higher. tools/deploy-check.mjs tries every refusal.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAIN = 'refs/remotes/origin/main', LIVE = 'refs/remotes/origin/gh-pages';
const git = (...args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString().trim();
const ask = (...args) => { try { return git(...args); } catch { return null; } };
const run = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: 'inherit' });

/** The save version a commit's source has (null: it cannot be read). */
const saveOf = (commit) => { const m = /export const SAVE_VERSION\s*=\s*(\d+)/.exec(ask('show', `${commit}:src/config.js`) || ''); return m ? +m[1] : null; };
/** The published game's: its version.txt says so ("save 10"). One published before D-154 does not, and there it is read out of the built game. */
function saveOfLive() {
  const said = /^save (\d+)$/m.exec(ask('show', `${LIVE}:version.txt`) || ''); if (said) return +said[1];
  const files = (ask('ls-tree', '-r', '--name-only', LIVE, 'assets') || '').split('\n').filter((f) => /\.js$/.test(f));
  for (const f of files) { const m = /\bv:\s*(\d+),\s*playSeconds\b/.exec(ask('show', `${LIVE}:${f}`) || ''); if (m) return +m[1]; }
  return null;
}

/** Every reason not to publish the commit this folder is on, each in words that say what to do ([]: go ahead). */
function refusals() {
  const no = [], some = (text) => { const L = text.split('\n'); return L.slice(0, 12).map((l) => `      ${l}`).join('\n') + (L.length > 12 ? `\n      and ${L.length - 12} more` : ''); };
  const loose = ask('status', '--porcelain');
  if (loose == null) return ['This folder is not a git checkout.'];
  if (loose) no.push(`There are changes that are not committed, so the live site would match no commit. Commit them or put them away first:\n${some(loose)}`);

  if (ask('fetch', '-q', 'origin', `+refs/heads/main:${MAIN}`) == null) no.push('GitHub could not be asked what is on main, so nobody can say whether this copy is up to date. Try again when the fetch works.');
  else if (ask('merge-base', '--is-ancestor', MAIN, 'HEAD') == null) no.push(`This copy is missing work that is on main. Bring it in, test again, and then publish:\n${some(ask('log', '--format=%h %an: %s', `HEAD..${MAIN}`) || '(it could not be listed)')}`);

  const mine = saveOf('HEAD'), there = ask('ls-remote', '--heads', 'origin', 'gh-pages');
  if (mine == null) no.push('SAVE_VERSION could not be read from src/config.js.');
  if (there == null || (there && ask('fetch', '-q', 'origin', `+refs/heads/gh-pages:${LIVE}`) == null)) no.push('GitHub could not be asked what is published, so its save version is not known. Try again when the fetch works.');
  else if (there && mine != null) {                                    // (nothing there: nothing has ever been published)
    const live = saveOfLive();
    if (live == null) no.push('The published game does not say its save version, and it could not be read out of it either.');
    else if (mine < live) no.push(`SAVE_VERSION here is ${mine}, and the published game's is ${live}: saves made on the live site would not open. Raise it in src/config.js to ${live} or more.`);
  }
  return no;
}
/** Ask the guard; if it says no, say why and end here, with nothing sent. */
function guard(when, tidy = () => {}) {
  const no = refusals();
  if (!no.length) { console.log(`The publish guard, ${when}: go ahead.`); return; }
  tidy();
  console.error(`REFUSED to publish (${when}). The live site has not been touched.\n${no.map((t) => `  - ${t}`).join('\n')}`);
  process.exit(1);
}

if (process.argv.includes('--check')) { guard('before the tests'); process.exit(0); }

const remote = git('remote', 'get-url', 'origin'), sha = git('rev-parse', '--short', 'HEAD');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wasteland-pages-')), tidy = () => fs.rmSync(tmp, { recursive: true, force: true });
fs.cpSync('dist', tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
fs.writeFileSync(path.join(tmp, 'version.txt'), `${sha} ${new Date().toISOString()}\nsave ${saveOf('HEAD')}\n`);
run(tmp, 'init', '-q', '-b', 'gh-pages');
// What is published already is fetched first (its one commit). The site is still pushed as a single new commit with
// no history, but git then sends only the files that changed. Sent whole, the site is one upload of its full size
// every time, and at 60 MB (once the music went in, D-089) that upload was cut off twice running (HTTP 502).
try { run(tmp, 'fetch', '-q', '--depth', '1', remote, 'gh-pages'); } catch { console.warn('Could not fetch what is published: sending the whole site.'); }
run(tmp, 'add', '-A');
run(tmp, '-c', `user.name=${ask('config', 'user.name') || 'Wasteland deploy'}`, '-c', `user.email=${ask('config', 'user.email') || 'deploy@localhost'}`, 'commit', '-q', '-m', `Publish ${sha}`);
guard('right before the push', tidy);
run(tmp, 'push', '-f', remote, 'gh-pages');
tidy();
console.log(`Published ${sha} to gh-pages.`);
