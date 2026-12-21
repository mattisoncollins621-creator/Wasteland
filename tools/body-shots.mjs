// Screenshots of the player's own body in the built game (dist/), from its own eyes and from outside, for checking
// the arms and legs (src/body.js). Usage: npm run build && node tools/body-shots.mjs <out dir> [shot ...]
// Each shot sets the player up (a pose, a place, what is held), waits, and takes one picture; see SHOTS below.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = process.argv[2] || '/tmp/body-shots';
fs.mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4186, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e)));
await page.goto('http://localhost:4186/?skipcreator');
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
await page.evaluate(() => { document.getElementById('stats').style.display = 'none'; __wl.area.populate(0); });
// A quiet place in the street, facing up it; `outside` puts the camera there and looks at the player.
const HOME = { pos: [0.5, 0, 9], yaw: 0 };
const outside = (dx, dy, dz, ly = 1.0) => page.evaluate(([dx, dy, dz, ly]) => { const p = __wl.player.pos, f = __wl.player.feet(); __wl.view([p.x + dx, f[1] + dy, p.z + dz], [p.x, f[1] + ly, p.z], true); }, [dx, dy, dz, ly]);
const own = () => page.evaluate(() => __wl.view(null));
const pitch = (v) => page.evaluate((v) => { __wl.player.pitch = v; }, v);
const wait = (ms) => page.waitForTimeout(ms);
const go = async (spot = HOME) => { await page.evaluate(async (s) => { await __wl.go('town', s); __wl.area.populate(0); document.getElementById('stats').style.display = 'none'; }, spot); await wait(700); };
const pickNew = (kind) => page.evaluate((kind) => {
  const P = __wl.player, c = __wl.camera.position, a = __wl.area;
  const d = kind === 'crate' ? a.crate('shot-' + Math.random(), [c.x, c.y - 0.3, c.z - 1.0], 0.5) : a.drop(kind, [c.x, c.y - 0.3, c.z - 0.9]);
  return P.pickUp(d);
}, kind);
// LOOK='{"set":"f","outfit":"net_mender","head":"braids","height":-4}' wears another look for the pictures.
if (process.env.LOOK) await page.evaluate((l) => { const look = __wl.people.validLook({ ...__wl.playerLook(), ...JSON.parse(l) }); __wl.body.make(look); __wl.player.setEyeHeight(__wl.body.eyeHeight, __wl.body.scale); }, process.env.LOOK);
const SEA = { pos: [-40, 0, 24 + 20], yaw: Math.PI };
// Hold the swimming stroke at one moment: wait for the clock to come round to it, then stop the clock there.
const strokeAt = async (t) => { await page.waitForFunction((t) => { const P = __wl.player; if (!P.swimming) return false; const d = (P.stroke - t + 1) % 1; if (d < 0.08) { P.strokeHold = t; return true; } return false; }, t, { timeout: 8000 }).catch(() => console.log('no stroke')); await wait(350); };
console.log('arms', JSON.stringify(await page.evaluate(() => { const A = __wl.body.arm.r; return { upper: +A.l1.toFixed(3), fore: +A.l2.toFixed(3) }; })));
const SHOTS = {
  idle: async () => { await pitch(0); await wait(400); },
  walk: async () => { await page.keyboard.down('KeyW'); await wait(900); },
  run: async () => { await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await wait(1100); },
  run2: async () => { await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await wait(1350); },
  sitlook: async () => { await SHOTS.sit(); await pitch(-1.2); await wait(300); },
  down: async () => { await pitch(-1.15); await wait(700); },
  down2: async () => { await pitch(-1.45); await wait(700); },
  downwalk2: async () => { await pitch(-1.3); await page.keyboard.down('KeyW'); await wait(650); },
  downrun: async () => { await pitch(-1.0); await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await wait(900); },
  downwalk: async () => { await pitch(-1.0); await page.keyboard.down('KeyW'); await wait(600); },
  fists: async () => { await page.keyboard.press('KeyF'); await wait(500); },
  always: async () => { await page.evaluate(() => { __wl.body.always = true; }); await wait(500); },
  alwayswalk: async () => { await page.evaluate(() => { __wl.body.always = true; }); await page.keyboard.down('KeyW'); await wait(500); },
  mug: async () => { await pickNew('mug'); await wait(900); },
  mugdown: async () => { await pickNew('mug'); await pitch(-1.35); await wait(900); },
  fistsdown: async () => { await page.keyboard.press('KeyF'); await pitch(-1.35); await wait(700); },
  crate: async () => { await pickNew('crate'); await wait(900); },
  cratedown: async () => { await pickNew('crate'); await pitch(-0.7); await wait(900); },
  shove: async () => { await page.evaluate(() => { __wl.body.play('shove'); __wl.body.freeze(0.3); }); await wait(500); },
  reach: async () => { await pitch(-0.5); await wait(300); await page.evaluate(() => { const c = __wl.camera.position, f = __wl.player.forward(new __wl.THREE.Vector3()); __wl.body.play('reach', { x: c.x + f.x * 1.3, y: c.y + f.y * 1.3, z: c.z + f.z * 1.3 }); __wl.body.freeze(0.35); }); await wait(500); },
  vault: async () => { await go({ pos: [3, 0, 6.2], yaw: 0 }); await page.evaluate(() => { const W = __wl.area.world, R = __wl.RAPIER; W.createCollider(R.ColliderDesc.cuboid(1.5, 0.45, 0.15).setTranslation(3, 0.45, 5.4)); W.step(); const P = __wl.player; if (!P.tryVault()) console.log('no vault', P.vaultWhy); else { P.vaulting.t = 0.22; P.vaulting.dur = 1e9; } }); await wait(500); },
  shadow: async () => { await page.evaluate(() => { const s = document.getElementById('setShadows'); s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); __wl.player.yaw = 0.98; }); await pitch(-0.85); await page.evaluate(() => { __wl.body.fists = true; }); await wait(900); },
  shadowidle: async () => { await page.evaluate(() => { const s = document.getElementById('setShadows'); s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); __wl.player.yaw = 0.98; __wl.area.populate(6); }); await pitch(-0.85); await wait(1200); },
  shadowwalk: async () => { await page.evaluate(() => { const s = document.getElementById('setShadows'); s.value = '1'; s.dispatchEvent(new Event('change', { bubbles: true })); __wl.player.yaw = 0.98; }); await pitch(-0.85); await page.keyboard.down('KeyW'); await wait(900); },
  door: async () => { await page.evaluate(() => { __wl.body.play('door'); __wl.body.freeze(0.45); }); await wait(500); },
  throw: async () => { await pickNew('mug'); await wait(600); await page.evaluate(() => { __wl.player.throwHeld(); __wl.body.freeze(0.4); }); await wait(400); },
  sit: async () => { await page.evaluate(async () => { const a = __wl.area, s = a.spots.find((x) => x.type === 'sit' && !x.claimedBy); await __wl.go('town', { pos: [s.approach.x, s.approach.y, s.approach.z], yaw: 0 }); __wl.area.populate(0); document.getElementById('stats').style.display = 'none'; const t = __wl.area.spots.filter((x) => x.type === 'sit').sort((p, q) => p.seat.distanceTo(__wl.player.pos) - q.seat.distanceTo(__wl.player.pos))[0]; __wl.player.sit(t); }); await wait(900); await pitch(-0.75); await wait(300); },
  // Swimming: the stroke clock is set to a moment of the stroke (reach, sweep, in) so each can be looked at.
  swim: async () => { await go(SEA); await page.keyboard.down('KeyW'); await wait(1500); await strokeAt(0.28); },
  swim2: async () => { await go(SEA); await page.keyboard.down('KeyW'); await wait(1500); await strokeAt(0.52); },
  swim3: async () => { await go(SEA); await page.keyboard.down('KeyW'); await wait(1500); await strokeAt(0.85); },
  tread: async () => { await go(SEA); await wait(2200); },
  ladder: async () => { await go(SEA); await page.evaluate(() => { const P = __wl.player; P.pos.x = -3.0; P.pos.z = 24 + 14.5; P.yaw = Math.PI / 2; }); await page.keyboard.down('KeyW'); await page.waitForFunction(() => __wl.player.ladder && __wl.player.ladder.mode === 'on' && __wl.player.ladder.climbed > 0.5, null, { timeout: 15000 }).catch(() => console.log('no ladder')); },
};
const names = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(SHOTS);
for (const full of names) {
  const [name, cam = 'own'] = full.split('@');           // name@side, name@front, name@back: the same moment from outside
  if (!SHOTS[name]) { console.log('no shot called', name); continue; }
  await go();
  await page.evaluate(() => { __wl.body.fists = false; __wl.body.always = false; __wl.body.act = null; __wl.player.pitch = 0; });
  await own();
  await SHOTS[name]();
  if (cam === 'side') await outside(2.4, 1.2, 0, 1.0); else if (cam === 'front') await outside(0.5, 1.5, -2.4, 1.1); else if (cam === 'back') await outside(0.6, 1.7, 2.2, 1.1); else if (cam === 'high') await outside(0.3, 2.6, -1.6, 0.9); else if (cam === 'hands') await outside(0.12, 0.95, -0.7, 0.86); else if (cam === 'handsback') await outside(-0.12, 0.95, 0.7, 0.86);
  if (cam !== 'own') await wait(120);
  if (process.env.NOHANDS) await page.evaluate(() => { for (const k of ['l', 'r']) if (__wl.body.arm[k].jointed) __wl.body.arm[k].jointed.mesh.visible = false; });
  if (process.env.NOHANDS) await wait(200);
  const hands = await page.evaluate(() => __wl.body.hands(__wl.camera));
  await page.screenshot({ path: `${out}/${full.replace('@', '_')}.jpg`, type: 'jpeg', quality: 85 });
  for (const k of ['KeyW', 'ShiftLeft']) await page.keyboard.up(k);
  await page.evaluate(() => { __wl.player.strokeHold = null; });
  console.log(full, JSON.stringify(hands));
}
await browser.close(); await server.close();
