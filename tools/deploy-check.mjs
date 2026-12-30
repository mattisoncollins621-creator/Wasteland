// Tries every refusal of the publish guard (tools/deploy.mjs, D-154), and one publish that goes through, on a pretend
// GitHub: a bare repository in a temporary folder. The real one is never asked for anything: git is given no settings
// of this computer's, and every copy's `origin` is a path in that folder, looked at before each try.
// Usage: node tools/deploy-check.mjs   (part of npm test; a few seconds)
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPLOY = path.join(path.dirname(fileURLToPath(import.meta.url)), 'deploy.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wasteland-guard-')), hub = path.join(root, 'hub.git');
const env = { PATH: process.env.PATH, HOME: root, TMPDIR: root, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: 'file',
  GIT_AUTHOR_NAME: 'Check', GIT_AUTHOR_EMAIL: 'check@localhost', GIT_COMMITTER_NAME: 'Check', GIT_COMMITTER_EMAIL: 'check@localhost' };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const put = (dir, file, text) => { const f = path.join(dir, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const config = (n) => `export const SAVE_VERSION = ${n};\n`;
const commit = (dir, what, files) => { for (const [f, t] of Object.entries(files)) put(dir, f, t); git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', what); };
const live = () => git(hub, 'rev-parse', 'refs/heads/gh-pages');

let bad = 0, n = 0;
const check = (name, ok, why = '') => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} the publish guard: ${name}${ok || !why ? '' : `\n${why}`}`); };
/** A builder's own copy, up to date with the pretend GitHub, with a built game in it. */
let copies = 0;
const copy = (...how) => { const dir = path.join(root, `copy-${++copies}`); git(root, 'clone', '-q', ...how, `file://${hub}`, dir); put(dir, 'dist/index.html', `<p>copy ${copies}</p>`); return dir; };
const deploy = (dir, ...args) => {
  const at = git(dir, 'remote', 'get-url', 'origin'); if (!at.startsWith(`file://${root}`)) throw new Error(`not the pretend GitHub: ${at}`);
  const r = spawnSync(process.execPath, [DEPLOY, ...args], { cwd: dir, env }); return { code: r.status, text: `${r.stdout}${r.stderr}` };
};
/** Refused both times it is asked, saying `words`, with the pretend site as it was. */
const refused = (name, dir, ...words) => {
  const was = live(), before = deploy(dir, '--check'), after = deploy(dir), ok = [before, after].every((r) => r.code === 1 && r.text.includes('REFUSED') && words.every((w) => r.text.includes(w)));
  check(name, ok && live() === was, `${before.text}\n${after.text}`);
};

try {
  git(root, 'init', '-q', '--bare', '-b', 'main', hub);
  const seed = path.join(root, 'seed'); git(root, 'init', '-q', '-b', 'main', seed); git(seed, 'remote', 'add', 'origin', `file://${hub}`);
  commit(seed, 'The game', { 'src/config.js': config(10), '.gitignore': 'dist/\n' }); git(seed, 'push', '-q', 'origin', 'main');
  // A site as they were published before the guard: version.txt has no save version, and the built game does.
  const site = path.join(root, 'site'); git(root, 'init', '-q', '-b', 'gh-pages', site);
  commit(site, 'Publish old', { 'version.txt': 'abc1234 2026-12-29T16:07:03.113Z\n', 'assets/other.js': 'let v=3;', 'assets/index-x.js': 'const s={v:10,playSeconds:0,place:"town"};' }); git(site, 'push', '-q', `file://${hub}`, 'gh-pages');

  { const d = copy(); put(d, 'src/new.js', '1'); refused('a file that is not committed', d, 'not committed', 'src/new.js'); }
  { const d = copy(); put(d, 'src/config.js', config(11)); refused('a change that is not committed', d, 'not committed', 'src/config.js'); }
  { const d = copy(); commit(d, 'Lower', { 'src/config.js': config(9) }); refused('a save version lower than one read out of the published game', d, 'SAVE_VERSION here is 9', 'is 10'); }
  { const d = copy(); git(d, 'remote', 'set-url', 'origin', `file://${root}/gone.git`); refused('GitHub cannot be asked', d, 'could not be asked what is on main', 'could not be asked what is published'); }

  // Up to date and tested: it goes out, and the site says its save version from then on.
  { const d = copy(), was = live(); commit(d, 'Build 6', { 'src/config.js': config(11) }); const a = deploy(d, '--check'), still = live() === was, b = deploy(d), said = git(hub, 'show', 'gh-pages:version.txt');
    check('asked before the tests, it sends nothing', a.code === 0 && still, a.text);
    check('a copy that has everything is published, with its save version on it', b.code === 0 && live() !== was && /^save 11$/m.test(said) && said.startsWith(git(d, 'rev-parse', '--short', 'HEAD')) && git(hub, 'show', 'gh-pages:index.html').includes('copy'), `${b.text}\n${said}`);
    git(d, 'push', '-q', 'origin', 'HEAD:main'); }
  { const d = copy(); commit(d, 'Lower again', { 'src/config.js': config(10) }); refused('a save version lower than the one the site says', d, 'SAVE_VERSION here is 10', 'is 11'); }

  // Somebody else's work reaches main after this copy was made, and in the last case while its tests are running.
  const other = copy(); const theirs = (what, file) => { commit(other, what, { [file]: '1' }); git(other, 'push', '-q', 'origin', 'HEAD:main'); };
  { const d = copy(); theirs('Lamp posts by somebody else', 'src/lamps.js'); refused('a copy that is behind main', d, 'missing work that is on main', 'Lamp posts by somebody else'); }
  { const d = copy(); commit(d, 'Mine', { 'src/mine.js': '1' }); theirs('Fences by somebody else', 'src/fences.js'); refused('a copy with work of its own that is behind main', d, 'missing work that is on main', 'Fences by somebody else'); }
  { const d = copy('--depth', '1'); theirs('Boats by somebody else', 'src/boats.js'); refused('the same from a copy with no history', d, 'missing work that is on main', 'Boats by somebody else'); }
  { const d = copy('--depth', '1'); commit(d, 'On top', { 'src/top.js': '1' }); const r = deploy(d, '--check'); check('a copy with no history that has everything may publish', r.code === 0, r.text); }
  { const d = copy(), was = live(), a = deploy(d, '--check'); theirs('Nets, while the tests ran', 'src/nets.js'); const b = deploy(d);
    check('main moving while the tests run is caught right before the push', a.code === 0 && b.code === 1 && b.text.includes('right before the push') && b.text.includes('Nets, while the tests ran') && live() === was, `${a.text}\n${b.text}`); }

  // A published game nobody can read the save version of.
  { const was = live(); commit(site, 'Odd', { 'version.txt': 'abc\n', 'assets/index-x.js': 'nothing' }); git(site, 'push', '-q', '-f', `file://${hub}`, 'gh-pages'); refused('a published game that does not say its save version', copy(), 'does not say its save version'); void was; }

  const left = fs.readdirSync(root).filter((f) => f.startsWith('wasteland-pages-')); check('nothing is left lying about after a refusal', !left.length, left.join(', '));
} catch (e) { bad++; console.log(`FAIL the publish guard: the check itself stopped: ${e.message}\n${e.stderr || ''}`); } finally { fs.rmSync(root, { recursive: true, force: true }); }
console.log(bad ? `FAILED: ${bad} of ${n} checks of the publish guard` : `All ${n} checks of the publish guard passed.`);
process.exit(bad ? 1 : 0);
