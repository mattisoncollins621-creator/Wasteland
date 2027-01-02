// The pub's inside: two storeys, built and loaded only when the player walks through the door. Room, furniture
// and tableware are built in code from Matt's Gemini pictures (art/interiors/): plank floors, cream board walls over
// sage wainscoting, ceiling beams, a stone fireplace, the bar with shelves of bottles behind it, square tables with
// slatted chairs, bar stools, a bench; upstairs three beds, bedside tables, drawers, a chest and a washstand.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeDoor, makeRailing } from '../models/door.js';
import { makeRug, wearMark, wallGrime } from '../models/signs.js';
import { PUB_EXIT } from './town.js';
import { box, panel } from '../models/kit.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import { makeStewPot, makeChalkboard } from '../models/camp.js';
import { shelfPrice } from '../trade.js';
import TRADE_WORDS from '../data/trade.json';
import { ceilingBulb, stairRail } from './interior.js';
import * as HM from '../models/home.js';
import { BATH, TUB, makeBasket, makeTowel } from '../models/wash.js';

const W = 12, D = 10, H = 3.2;   // room width, depth, floor-to-floor height

/** A point in an object's own frame (front = +z), in the world. */
const hash01 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const toWorld = ([x, z], [px, pz], rot) => [px + x * Math.cos(rot) + z * Math.sin(rot), pz - x * Math.sin(rot) + z * Math.cos(rot)];

/** Who drinks here, and when: how many for the number of people on the menu, and the hours each of them is in (src/listen.js hears them through the door). */
export const PUB_CROWD = { list: (count) => Array.from({ length: count ? Math.min(12, Math.max(5, Math.round(count / 4))) : 0 }, (_, i) => i + 3), hours: (i) => { const u = hash01(i), v = hash01(i * 31 + 7); return [i % 4 === 0 ? 7.5 + u * 2 : 11 + u * 6.5, 20.5 + v * 2.6]; } };
export async function buildPub() {
  await loadCharacters();
  const a = new Area('pub', 'the pub');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 0.9, sun: 0.35 };   // warm room light, the bulbs on top (D-058)
  // Solid and seen: a physics/navigation box plus a textured copy of it (merged with everything else at the end).
  const solid = (size, pos, mat, { tile = 2.4, swap = false, nav = true } = {}) => {
    a.box(size, pos, { visible: false, nav });
    a.place(box(...size, mat, { tile, swap }), pos, { collider: 'none' });
  };
  const look = (obj, pos, rotY = 0) => a.place(obj, pos, { rotY, collider: 'none' });
  // Chairs, stools and benches: solid to the player, like anything you can't walk through (docs/RULES.md), but left
  // out of the navigation mesh, so the paths people take to their seats are what they were.
  const seat = (obj, pos, rotY = 0) => a.place(obj, pos, { rotY, collider: 'bounds', nav: false, touch: true });

  // --- The room: floor, walls, ceiling ---
  solid([W, 0.4, D], [0, -0.2, 0], M.floorBoards());
  // (The back wall has a way through to Lottie's bath room in it, past the end of the bar: D-160.)
  const [bdx, bdw, bdh] = BATH.door, bd0 = bdx - bdw / 2, bd1 = bdx + bdw / 2;
  solid([bd0 + W / 2 + 0.2, 2 * H, 0.2], [(bd0 - W / 2 - 0.2) / 2, H, -D / 2 - 0.1], M.siding(), { swap: true }); solid([W / 2 + 0.2 - bd1, 2 * H, 0.2], [(bd1 + W / 2 + 0.2) / 2, H, -D / 2 - 0.1], M.siding(), { swap: true });
  solid([bdw, 2 * H - bdh, 0.2], [bdx, (2 * H + bdh) / 2, -D / 2 - 0.1], M.siding(), { swap: true, nav: false });
  solid([W + 0.4, 2 * H, 0.2], [0, H, D / 2 + 0.1], M.siding(), { swap: true });
  solid([0.2, 2 * H, D], [-W / 2 - 0.1, H, 0], M.siding(), { swap: true });
  solid([0.2, 2 * H, D], [W / 2 + 0.1, H, 0], M.siding(), { swap: true });
  solid([W, 0.2, D], [0, 2 * H + 0.1, 0], M.boards(), { nav: false });
  // Sage wainscoting with a rail on both floors, beams under each ceiling, posts in the corners.
  for (const y0 of [0, H]) {
    const north = y0 ? [[W, 0.03, 0, -D / 2 + 0.015]] : [[bd0 - 0.1 + W / 2, 0.03, (bd0 - 0.1 - W / 2) / 2, -D / 2 + 0.015]];
    for (const [w, d, x, z] of [...north, [W, 0.03, 0, D / 2 - 0.015], [0.03, D, -W / 2 + 0.015, 0], [0.03, D, W / 2 - 0.015, 0]]) {
      look(box(w, 1.0, d, M.sage(), { tile: 1.6, swap: true }), [x, y0 + 0.5, z]);
      look(box(w + (w > d ? 0 : 0.04), 0.06, d + (d > w ? 0 : 0.04), M.drift()), [x, y0 + 1.02, z]);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) look(box(0.18, H, 0.18, M.drift()), [sx * (W / 2 - 0.09), y0 + H / 2, sz * (D / 2 - 0.09)]);
  }
  for (const z of [-2.6, 0.6, 3.6]) {
    look(box(W - 1.5, 0.24, 0.2, M.drift()), [0.75, H - 0.32, z]);
    look(box(W, 0.24, 0.2, M.drift()), [0, 2 * H - 0.12, z]);
  }

  // Windows on the inside of the walls, with a sill: (wall, position along it, height of the middle).
  const win = (side, u, y) => {
    const o = new THREE.Group();
    o.add(box(1.05, 1.45, 0.04, M.sage(), { tile: 1.6 }));
    o.add(panel(0.88, 1.28, M.window4(), 0.04).translateZ(0.025));
    o.add(box(1.2, 0.06, 0.14, M.drift(), { pos: [0, -0.74, 0.06] }));
    const [x, z, rot] = side === 'east' ? [W / 2 - 0.02, u, -Math.PI / 2] : side === 'south' ? [u, D / 2 - 0.02, Math.PI] : side === 'west' ? [-W / 2 + 0.02, u, Math.PI / 2] : [u, -D / 2 + 0.02, 0];
    look(o, [x, y, z], rot);
  };
  win('east', 0.3, 1.65); win('east', 3.6, 1.65); win('south', -0.5, 1.65); win('south', 4.6, 1.65);
  win('north', 0.65, H + 1.75); win('north', 2.95, H + 1.75); win('north', -3.0, H + 1.75);
  // The windows added outside on Dec 16, matched here: the north wall either side of the bar, the stairwell wall.
  win('north', -3.6, 1.65); win('west', -3.2, 1.65); win('west', -3.5, H + 1.65); win('west', 2.0, H + 1.65); win('east', -1, H + 1.65); win('east', 2.8, H + 1.65); win('south', -1.2, H + 1.65); win('south', 3.6, H + 1.65);

  // --- Upper floor, the stairwell along the west wall, the staircase ---
  const sx0 = -W / 2, sx1 = -W / 2 + 1.5;
  solid([W - 1.5, 0.2, D], [(sx1 + W / 2) / 2, H - 0.1, 0], M.floorBoards());
  solid([1.5, 0.2, 3.7], [(sx0 + sx1) / 2, H - 0.1, -D / 2 + 1.85], M.floorBoards());
  // Upstairs is the lodging: the company's wallpaper above the wainscot and painted boards underfoot (a thin layer on
  // the floor, so the ceiling below keeps its plain boards).
  for (const [w, d, x, z] of [[W, 0.01, 0, -D / 2 + 0.006], [W, 0.01, 0, D / 2 - 0.006], [0.01, D, -W / 2 + 0.006, 0], [0.01, D, W / 2 - 0.006, 0]]) {
    look(box(w, H - 1.05, d, M.wallpaper()), [x, H + 1.05 + (H - 1.05) / 2, z]);
  }
  look(box(W - 1.5, 0.006, D, M.floorPainted()), [(sx1 + W / 2) / 2, H + 0.003, 0]);
  look(box(1.5, 0.006, 3.7, M.floorPainted()), [(sx0 + sx1) / 2, H + 0.003, -D / 2 + 1.85]);
  const steps = 16, rise = H / steps, run = 0.3;
  for (let i = 0; i < steps; i++) {
    const top = rise * (i + 1);
    solid([1.5, top, run], [(sx0 + sx1) / 2, top / 2, 3.5 - run / 2 - i * run], M.woodTop(), { tile: 1.2 });
  }
  // Railings round the stairwell upstairs: an invisible wall people can't walk through, and the railing you see.
  a.box([0.1, 1.0, 6.3], [sx1 + 0.04, H + 0.5, 1.85], { visible: false, nav: true });
  a.box([1.5, 1.0, 0.1], [(sx0 + sx1) / 2, H + 0.5, 4.95], { visible: false, nav: true });
  look(makeRailing(6.3), [sx1 + 0.04, H, 1.85], Math.PI / 2);
  look(makeRailing(1.5), [(sx0 + sx1) / 2, H, 4.95]);
  stairRail(a, look, { x: sx1, zFoot: 3.5, zTop: 3.5 - steps * run, H, steps, toward: -1 });   // up the open side of the stairs

  // --- The way out ---
  look(makeDoor(1.0, 2.2, { braced: true }), [2, 0, D / 2 - 0.06], Math.PI);
  // Rugs by the fire and between the beds, rings left by mugs on the tables and the bar, a spill on the floor.
  look(makeRug(1.7), [4.1, 0, -2.6], Math.PI / 2);
  look(makeRug(1.5), [1.8, H, -2.3]);
  const ring = (x, y, z, w) => { const m = wearMark('water_ring', w); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.004, z); look(m, [0, 0, 0]); };
  for (const [x, z] of [[-2.1, 0.5], [-1.7, 0.95], [2.7, 0.55]]) ring(x, 0.76, z, 0.13);
  for (const x of [0.4, 1.9, 2.9]) ring(x, 1.03, -2.75, 0.12);
  ring(-0.4, 0, 2.3, 0.9); ring(3.4, H, 0.4, 0.8);
  a.doors.push({ pos: new THREE.Vector3(2, 0, D / 2 - 0.6), radius: 1.6, to: 'town', label: 'Leave the pub', spawn: PUB_EXIT });

  // --- Ground floor: the bar along the north wall, shelves behind it, the fireplace on the east wall ---
  const seats = [];
  a.place(F.makeBar(4.6), [1.65, 0, -2.9]);
  a.place(F.makeShelves(2.6, 2.1, 1), [0.65, 0, -4.8], { collider: 'parts', pad: -0.05 });     // its back clear of the wainscot (no flicker)
  for (const x of [0.2, 1.65, 3.1]) {
    seat(F.makeStool(), [x, 0, -1.95]);
    seats.push([[x, 0, -1.95], Math.PI, [x, 0, -1.2], 0.72]);
  }
  a.place(F.makeFireplace(2.0, H - 0.25), [W / 2 - 0.35, 0, -2.6], { rotY: -Math.PI / 2 });
  {   // the fire moves, so it isn't merged with the rest: flames, embers and a warm light on the room
    const fire = F.makeFire(), at = new THREE.Group();
    at.position.set(W / 2 - 0.35, 0, -2.6); at.rotation.y = -Math.PI / 2;
    fire.object.position.set(...F.FIRE_SPOT); at.add(fire.object); a.group.add(at);
    a.tickers.push((dt, t) => fire.tick(t));
    // (Where the fire is in the room, not in the fireplace's own space: until D-096 this was the fireplace's own
    // [0, 0.1, 0.12], a spot in the middle of the floor, and the crackle was measured from there.)
    a.sounds = { fire: [W / 2 - 0.35 - F.FIRE_SPOT[2], F.FIRE_SPOT[1], -2.6] };         // the fire is heard from near it (src/sound.js airMix)
  }
  look(makeStewPot(), [W / 2 - 0.92, 0.1, -1.78], 0.6);
  look(makeChalkboard(['stew', 'eel_pie', 'beer'].map((k) => [TRADE_WORDS.food[k].name, shelfPrice('lottie', k)])), [3.12, 1.92, -D / 2 + 0.1]);
  a.place(F.makeDrawers(), [W / 2 - 0.25, 0, 2.5], { rotY: -Math.PI / 2 }); look(F.makeLinen(), [W / 2 - 0.27, 0.94, 2.5], -Math.PI / 2);
  for (const [x, z] of [[-1.4, -4.45], [-2.15, -4.5], [5.45, 4.4]]) a.place(F.makeBarrel(), [x, 0, z]);
  const tables = [[-1.9, 0.7], [2.5, 0.7]];
  for (const [tx, tz] of tables) {
    a.place(F.makeTable(), [tx, 0, tz], { pad: -0.1 });
    for (const [dx, dz, rot] of [[0, -0.85, 0], [0, 0.85, Math.PI], [-0.85, 0, Math.PI / 2], [0.85, 0, -Math.PI / 2]]) {
      const p = [tx + dx, 0, tz + dz];
      seat(F.makeChair(), p, rot);
      const back = toWorld([0, -0.75], [p[0], p[2]], rot);
      seats.push([p, rot, [back[0], 0, back[1]], 0.45]);
    }
    ceilingBulb(a, look, [tx, H - 0.2, tz], 0.95);          // electric bulbs on the plant (D-058)
  }
  const benchAt = [-2.6, D / 2 - 0.3], benchRot = Math.PI;
  seat(F.makeBench(), [benchAt[0], 0, benchAt[1]], benchRot);
  for (const side of [-0.35, 0.35]) {
    const s = toWorld([side, 0], benchAt, benchRot), ap = toWorld([side, 0.9], benchAt, benchRot);
    seats.push([[s[0], 0, s[1]], benchRot, [ap[0], 0, ap[1]], 0.45]);
  }

  // --- Out back, behind the stove: the bath (D-160). A door past the end of the bar, a stove to heat the water, the tin tub behind it, and her laundry basket by the door. ---
  {
    const [x0, x1] = BATH.x, [, z1] = BATH.z, w = x1 - x0, cx = (x0 + x1) / 2, zb = -D / 2, d = zb - z1, cz = (zb + z1) / 2, h = BATH.high;
    solid([w, 0.4, d], [cx, -0.2, cz], M.floorBoards()); solid([w, h, 0.12], [cx, h / 2, z1 + 0.06], M.boards(), { swap: true }); for (const x of [x0 + 0.06, x1 - 0.06]) solid([0.12, h, d - 0.32], [x, h / 2, cz - 0.04], M.boards(), { swap: true });
    solid([w, 0.14, d - 0.2], [cx, h + 0.07, cz - 0.1], M.boards(), { nav: false });
    for (const x of [x0 + 0.17, x1 - 0.17]) look(box(0.1, h, 0.1, M.drift()), [x, h / 2, z1 + 0.17]); look(box(w - 0.24, 0.12, 0.05, M.drift()), [cx, 0.06, z1 + 0.145]);
    // The frame of the door, and its leaf, which stands open until somebody is in the tub.
    for (const s of [-1, 1]) look(box(0.1, bdh + 0.1, 0.26, M.drift()), [bdx + s * (bdw / 2 + 0.03), (bdh + 0.1) / 2, zb - 0.1]); look(box(bdw + 0.22, 0.1, 0.28, M.drift()), [bdx, bdh + 0.036, zb - 0.1]);
    const leaf = new THREE.Group(), lw = bdw - 0.05; leaf.name = 'bath door'; leaf.add(box(lw, bdh - 0.03, 0.04, M.greenPaint(), { pos: [-lw / 2, bdh / 2, 0] })); for (const y of [0.3, bdh - 0.34]) for (const z of [-0.032, 0.032]) leaf.add(box(lw - 0.1, 0.12, 0.024, M.greenPaintDark(), { pos: [-lw / 2, y, z] })); for (const z of [-0.035, 0.035]) leaf.add(box(0.05, 0.13, 0.03, M.iron(), { pos: [-lw + 0.08, 0.98, z] }));
    leaf.position.set(bd1 - 0.025, 0, zb - 0.16); leaf.traverse((o) => { if (o.isMesh) o.castShadow = false; }); a.group.add(leaf); a.bathDoor = { leaf, at(u) { leaf.rotation.y = -1.62 * u; } }; a.bathDoor.at(1);
    // Inside: the stove with its back to the pub's wall, the tub, a stool for your clothes, towels on pegs, and a small high window.
    a.place(HM.makeStove(h), [BATH.stove[0], 0, BATH.stove[1]], { rotY: Math.PI, collider: [0.76, 0.9, 0.6] }); a.place(HM.makeTinTub(), [BATH.tub[0], 0, BATH.tub[1]], { collider: [1.36, 0.5, 0.74] }); seat(F.makeStool(), [5.5, 0, -7.45]);
    for (const [z, y] of [[-6.55, 1.55], [-7.0, 1.55]]) look(makeTowel(), [x1 - 0.13, y, z], -Math.PI / 2); ring(4.3, 0, -6.72, 0.7);
    const o = new THREE.Group(); o.add(box(0.72, 0.56, 0.04, M.sage(), { tile: 1.6 })); o.add(panel(0.56, 0.4, M.window4(), 0.04).translateZ(0.025)); o.add(box(0.82, 0.05, 0.12, M.drift(), { pos: [0, -0.3, 0.05] })); look(o, [BATH.window, 1.72, z1 + 0.14]);
    ceilingBulb(a, look, [4.75, h, -6.6], 0.42, { range: 5 }); a.place(makeBasket(), [4.45, 0, -4.62], { collider: [0.5, 0.35, 0.5], nav: false });
    a.warm = [[W / 2 - 0.35, 0, -2.6], [BATH.stove[0], 0, BATH.stove[1]]]; a.basins = [{ kind: 'lottie', at: [BATH.tub[0], 0, BATH.tub[1]], yaw: 0, out: 0.35, floor: TUB.floor, door: (u) => a.bathDoor.at(u) }, { kind: 'stand', at: [W / 2 - 0.3, H, 1.5], yaw: -Math.PI / 2, out: 0.225, top: 0.88 }];
  }

  // --- Upstairs: three beds along the north wall, bedside tables, drawers, a chest, a washstand, a small table ---
  const beds = [[-0.5, -3.9], [1.8, -3.9], [4.1, -3.9]];
  for (const [x, z] of beds) a.place(F.makeBed(), [x, H, z]);
  for (const x of [0.65, 2.95]) a.place(F.makeNightstand(), [x, H, -D / 2 + 0.3]);
  a.chest('lottie', [4.1, H, -2.35]);
  a.place(F.makeDrawers(), [W / 2 - 0.25, H, 0.2], { rotY: -Math.PI / 2 });
  a.place(F.makeWashstand(), [W / 2 - 0.3, H, 1.5], { rotY: -Math.PI / 2 });
  a.place(F.makeTable(), [1.2, H, 2.6], { pad: -0.1 });
  seat(F.makeChair(), [1.2, H, 3.45], Math.PI);
  seats.push([[1.2, H, 3.45], Math.PI, [2.1, H, 3.45], 0.45]);
  ceilingBulb(a, look, [1.5, 2 * H - 0.2, -1], 0.8);

  // --- Loose things to knock about: tableware on the tables and the bar, crates on the floors ---
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 0.76;
  for (const [tx, tz] of tables) {
    loose('mug', tx - 0.22, TOP, tz - 0.2); loose('mug', tx + 0.25, TOP, tz + 0.18);
    loose('bowl', tx + 0.2, TOP, tz - 0.22); loose('plate', tx - 0.2, TOP, tz + 0.2);
    loose('lantern', tx + 0.05, TOP, tz + 0.02);
  }
  const BAR = 1.03;
  loose('bottle', 0.0, BAR, -2.85); loose('jug', 0.9, BAR, -2.9); loose('mug', 2.18, BAR, -2.7); loose('mug', 2.5, BAR, -2.64); loose('bottle', 3.8, BAR, -2.95);
  a.thing('lamp_oil-1', 'lamp_oil', [3.52, BAR + 0.115, -2.68]);      // (for the lanterns on her tables: D-152)
  a.thing('belaying_pin-1', 'belaying_pin', [3.25, BAR + 0.04, -3.05]);      // (Lottie's, on her own side of the bar, for whoever needs telling twice: D-141)
  // What Lottie has to sell (D-155), at her end of the bar: beer, corked, and pies. The stew is in its pot on the hearth, and never runs out; the board behind her says what it all is.
  for (const [k, n, x, z, yaw] of [['beer', 1, 1.18, -3.06, 0.4], ['beer', 2, 1.3, -3.09, 2.1], ['beer', 3, 1.42, -3.05, 3.6], ['beer', 4, 1.54, -3.08, 5.0], ['beer', 5, 1.24, -2.95, 1.2], ['beer', 6, 1.48, -2.94, 4.4], ['eel_pie', 1, 0.3, -3.02, 0.5], ['eel_pie', 2, 0.51, -3.04, 2.2], ['eel_pie', 3, 0.4, -2.84, 3.9]]) {
    const d = a.sell(a.thing(`${k}-${n}`, k, [x, BAR + 0.15, z]), 'lottie'); d.body.setTranslation({ x, y: BAR + d.half[1] + 0.003, z }, false); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); }
  a.barFront = { x: [-0.45, 3.75], z: -2.72, top: BAR, stand: -2.02, clear: [1.95] };      // (where a bowl can be set down, and stood at: x from and to; z of the bowl; the taps: src/main.js)
  loose('candle', 0.65, H + 0.58, -D / 2 + 0.3); loose('candle', 2.95, H + 0.58, -D / 2 + 0.3);
  loose('bowl', 1.2, H + TOP, 2.6); loose('mug', 1.45, H + TOP, 2.45);
  for (const [x, z] of [[5.2, -0.6], [5.2, 0.1], [-3.6, 4.3], [4.6, 4.3]]) a.crate(`crate-${c++}`, [x, 0.25, z], 0.5);
  a.crate(`crate-${c++}`, [5.2, 0.75, -0.25], 0.5);
  for (const [x, z] of [[-2.5, 1], [3.5, 0.5], [0, -1]]) a.crate(`crate-${c++}`, [x, H + 0.25, z], 0.5);
  // (And the old shotgun in the chest at the foot of Lottie's bed, with the one shell she has for it: D-142.)
  { const d = a.thing('shotgun-2', 'shotgun', [4.1, H + 0.115, -2.4]); d.marks = { w: 55 }; d.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, false); } a.thing('shells-1', 'shells', [4.4, H + 0.11, -2.2]);
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 32 });

  // --- Spots ---
  // Seats the six people's routines use (src/routines.js) have names: three stools, the corner table (the west one:
  // its north, south and west chairs) and the table by the fire (the east one: its west and east chairs).
  const SEAT_NAMES = { 0: 'stool-end', 1: 'stool-mid', 2: 'stool-far', 3: 'corner-a', 4: 'corner-b', 5: 'table-a', 9: 'fire-a', 10: 'fire-b' };
  seats.forEach(([seat, rot, approach, seatH], i) => a.addSpot('sit', seat, rot, { approach, seatH, name: SEAT_NAMES[i], slots: i === 0 || i === 2 ? [{ x: 0.45, y: 0, z: 0.42 }] : undefined }));      // (a crate brought, or to be taken, beside those two stools)
  a.addSpot('work', [2.75, 0, -3.66], 0, { name: 'bar', work: { do: 'wipe', at: [2.68, 1.03, -3.02] }, slots: [{ x: -0.62, y: 1.03, z: 0.64 }] });              // behind the bar, facing the room
  a.addSpot('work', [4.22, 0, -2.6], Math.PI / 2, { name: 'fire', work: { do: 'fire', at: [W / 2 - 0.35 - 0.1, 0.24, -2.6] }, slots: [{ x: 0.62, y: 0, z: 0.32 }] });     // tending the fire
  a.addSpot('work', [5.08, 0, 2.5], Math.PI / 2, { work: { do: 'fold', at: [W / 2 - 0.27, 0.94, 2.5] } });   // at the drawers
  // Faye rents the first bed and the third is Lottie's own; the middle one is free (you can sleep in it).
  beds.forEach(([x, z], i) => a.addSpot('sleep', [x, H + 0.42, z], Math.PI, { approach: [x + 0.95, H, z + 0.6], ...(i === 0 ? { name: 'bed-faye', owner: 'faye' } : i === 2 ? { name: 'bed-lottie', owner: 'lottie' } : {}) }));   // seat = mattress top, yaw = towards the headboard
  for (const [x, y, z] of [[-3, 0, -2], [4.5, 0, 0.8], [-3.6, 0, 2.6], [-1.5, H, 0], [3.4, H, 0.3], [-4, H, -3.5]]) a.addSpot('stand', [x, y, z], ((x * 7.3 + z * 3.1 + y) % 6.28 + 6.28) % 6.28);   // a fixed facing per spot, the same on every load

  // Whose it is (step 6, D-092; src/owners.js). What is of value here is Lottie's. The common room is always open
  // and so is the free bed upstairs. The upstairs is one open room, so each owned "bedroom" is the space round its
  // bed: Faye's the corner by the first bed, Lottie's the corner by the third with her chest.
  a.keeper = 'lottie';
  a.private = [
    { id: 'pub-faye', owners: ['faye'], inside: (x, y, z) => y > H - 0.6 && x > -1.5 && x < 0.45 && z < -2.7 },
    { id: 'pub-lottie', owners: ['lottie'], inside: (x, y, z) => y > H - 0.6 && x > 3.2 && z < -1.9 },
  ];

  // Patrons (D-071): a few through the day, most in the evening, nobody after closing.
  a.fillers = {
    ...PUB_CROWD,
    door: () => [2, 0, D / 2 - 1.1],
  };

  a.spawn = { pos: [2, 0, 3.9], yaw: 0 };

  // For the benchmark only: n more loose things (tableware and small crates) dropped into the ground-floor room
  // from under the ceiling. Returns them, and a function that takes them out again (so none reach the save).
  a.benchClutter = (n) => {
    let seed = 777; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const kinds = ['mug', 'bowl', 'plate', 'bottle', 'jug', 'candle', 'crate'];
    const added = [];
    for (let i = 0; i < n; i++) {
      const k = kinds[i % kinds.length], pos = [-4.2 + rnd() * 9.4, 2.2 + rnd() * 0.35, -4.2 + rnd() * 8.4];
      if (k === 'crate') added.push(a.crate(`bench-${i}`, pos, 0.35));
      else { const { mesh, half } = F.tableware(k); added.push(a._addDynamic(`bench-${i}`, mesh, half, pos, { density: 0.6 })); }
    }
    const remove = () => {
      for (const d of added) { a.world.removeRigidBody(d.body); a.group.remove(d.mesh); if (!d.mesh.isMesh) d.mesh.traverse((o) => o.geometry?.dispose()); }   // crates share one shape: keep it
      a.dynamics = a.dynamics.filter((d) => !added.includes(d));
    };
    return { added, remove };
  };
  return a;
}
