// A town house's inside (phase 1, step 1): two storeys the size of the outside, built from catalog parts. Downstairs
// the kitchen (a stove against the back wall under the chimney, a dresser with a sink), a table and chairs, drawers,
// shelves and Eli's bed; upstairs Odessa's double bed, a chest, drawers, a washstand and the tin tub; the stairs climb the
// right wall. The door and every window come from the outside's own list (houseOpenings), so they line up.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeRug, wearMark } from '../models/signs.js';
import { HOUSE, houseOpenings } from '../models/house.js';
import { looseBoard } from '../models/street.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import * as HM from '../models/home.js';
import { TUB } from '../models/wash.js';
import { shell, window, frontDoor, stairs, toWorld, ceilingBulb } from './interior.js';
import { houseExit } from './town.js';

/** House number `index` of the town (its variant decides the door side and the windows). */
export async function buildHouse(index = 0) {
  await loadCharacters();
  const W = HOUSE.w, D = HOUSE.d, H = HOUSE.storey;
  const { doorX, windows, chimney } = houseOpenings(index);
  const a = new Area(`house-${index}`, 'a house');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 0.9, sun: 0.35 };   // warm room light, the bulbs on top (D-058)
  const parts = shell(a, { W, D, floors: [H, H], wall: M.plaster(), upper: M.wallpaper() });
  const { look, seat } = parts;
  // Window heights outside are from the ground; inside, the floor is the footing's top.
  for (const o of windows) window(a, { side: o.side, u: o.u, y: o.y - HOUSE.floorY }, W, D);
  frontDoor(a, { x: doorX, w: 0.92, label: 'Leave the house', spawn: houseExit(index), D });

  // The stairs along the wall away from the door, climbing from near the front to the back.
  const away = doorX < 0 ? 1 : -1, x0 = away > 0 ? W / 2 - 1.05 : -W / 2, x1 = away > 0 ? W / 2 : -W / 2 + 1.05;
  // A 1.1 m landing at the foot of the stairs (Dec 16: with the handrail on, 0.75 m left no way round onto them).
  stairs(a, { x0, x1, zFoot: D / 2 - 1.1, H, W, D }, parts);

  // --- Downstairs: the kitchen stove against the back wall under the chimney, a dresser with a sink, a table with
  // two chairs, a chest of drawers, shelves, Eli's bed, a barrel ---
  const seats = [], s = -away;                    // furniture goes on the side away from the stairs
  const [chx, chz] = chimney;
  a.place(HM.makeStove(2 * H), [chx - HM.STOVE_PIPE[0], 0, chz - HM.STOVE_PIPE[1]], { collider: [0.8, 0.9, 0.6] });
  a.box([0.16, H, 0.16], [chx, 1.5 * H, chz], { visible: false, nav: true });          // the pipe through the room upstairs
  a.place(HM.makeDrySink(), [s * (W / 2 - 0.3), 0, 0.0], { rotY: -s * Math.PI / 2 });   // between the two side windows
  const tx = -s * 0.6, tz = 0.9;
  a.place(F.makeTable(), [tx, 0, tz], { pad: -0.1 });
  for (const [dx, dz, rot] of [[0, -0.85, 0], [0, 0.85, Math.PI]]) {
    const p = [tx + dx, 0, tz + dz];
    seat(F.makeChair(), p, rot);
    const back = toWorld([0, -0.75], [p[0], p[2]], rot);
    seats.push([p, rot, [back[0], 0, back[1]], 0.45]);
  }
  a.place(F.makeDrawers(), [-s * 0.7, 0, -D / 2 + 0.25]); look(F.makeLinen(), [-s * 0.7, 0.94, -D / 2 + 0.27]);   // past the stove, clear of the stairs
  a.place(F.makeShelves(1.1, 1.9, 7), [s * (W / 2 - 0.2), 0, 2.55], { collider: 'parts', rotY: -s * Math.PI / 2, pad: -0.05 });   // between the side window and the front wall
  // Eli sleeps downstairs (the Story tab: his sister Odessa has the upstairs): a bed in the back corner.
  const ex = s * (W / 2 - 0.6), ez = -D / 2 + 1.1;
  a.place(F.makeBed(), [ex, 0, ez]);
  a.place(F.makeBarrel(), [s * 2.2, 0, -D / 2 + 0.4]);
  ceilingBulb(a, look, [tx, H - 0.2, tz], 0.7);             // electric bulbs on the plant (D-058)
  look(makeRug(1.3), [tx, 0, tz]);

  // --- Upstairs, Odessa's room (she owns the house): a double bed against the back wall, a nightstand between it
  // and the stove pipe, a chest, drawers, and a washstand and the tin tub along the front wall. The back wall from
  // the pipe to the stairs stays clear: it is the way in from the top of the stairs. ---
  const bx = s * 2.75, bz = -D / 2 + 1.1;
  a.place(F.makeDoubleBed(), [bx, H, bz]);
  a.place(F.makeNightstand(), [s * 1.65, H, -D / 2 + 0.3]);
  a.chest('odessa', [s * (W / 2 - 0.78), H, 0.3]);      // by the side wall, clear of the stove pipe coming up through the floor
  a.place(F.makeDrawers(), [s * (W / 2 - 0.25), H, 2.6], { rotY: -s * Math.PI / 2 }); look(F.makeLinen(), [s * (W / 2 - 0.27), H + 0.94, 2.6], -s * Math.PI / 2);
  a.place(F.makeWashstand(), [s * 1.2, H, D / 2 - 0.3], { rotY: Math.PI });           // between two front windows
  a.place(HM.makeTinTub(), [-s * 0.25, H, D / 2 - 0.5], { rotY: s > 0 ? Math.PI : 0, collider: [1.4, 0.5, 0.8] });   // its bucket away from the washstand
  a.basins = [{ kind: 'home', at: [-s * 0.25, H, D / 2 - 0.5], yaw: Math.PI, out: 0.36, floor: TUB.floor }, { kind: 'stand', at: [s * 1.2, H, D / 2 - 0.3], yaw: Math.PI, out: 0.225, top: 0.88 }];      // (to wash at, and in: src/washing.js, D-160)
  a.warm = [[chx, 0, chz]];
  { const m = wearMark('water_ring', 0.8); m.rotation.x = -Math.PI / 2; m.position.set(-s * 0.3, H + 0.004, D / 2 - 1.15); look(m, [0, 0, 0]); }   // splashes in front of the tub
  ceilingBulb(a, look, [s * 1.2, 2 * H - 0.2, 0], 0.6);
  look(makeRug(1.2), [s * 1.6, H, 0.3]);
  // (A loose board on the way from the stairs to her bed and her chest: whoever lives here steps over it. D-151, src/hush.js.)
  { const b = looseBoard(1.15, 0.2); b.rotation.y = Math.PI / 2; const o = new THREE.Group(); o.add(b); o.position.set(s * 0.35, H, -0.75); a.group.add(o); a.creaks = [{ x: s * 0.35, z: -0.75, y: H, hx: 0.1, hz: 0.57, mesh: o, tilt: 0.05, up: 0.016 }]; }
  { const m = wearMark('water_ring', 0.7); m.rotation.x = -Math.PI / 2; m.position.set(s * 0.4, 0.004, 2.0); look(m, [0, 0, 0]); }

  // Small things to knock about.
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 0.76;
  loose('bowl', tx - 0.2, TOP, tz); loose('mug', tx + 0.22, TOP, tz + 0.15); loose('candle', tx + 0.05, TOP, tz - 0.25);
  loose('candle', bx - s * 0.9, H + 0.58, -D / 2 + 0.3);
  a.crate(`crate-${c++}`, [s * (W / 2 - 0.5), 0.25, 1.4], 0.5);   // under the side window, clear of the sink
  // (An old rifle kept in the chest upstairs, as most households keep one, and nothing to load it with: rounds come by ship. D-142, the Story lock's "Guns in Goodhaven".)
  { const d = a.thing('hunting_rifle-2', 'hunting_rifle', [s * (W / 2 - 0.78), H + 0.115, 0.29]); d.marks = { w: 45 }; d.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, false); }
  a.thing('lamp_oil-1', 'lamp_oil', [s * (W / 2 - 0.5), 0.5 + 0.115, 1.4]);      // (on the crate under the side window: D-152)
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 12 });

  // Spots: the two chairs, the bed, the dresser and drawers, and a couple of places to stand.
  // Odessa's house (src/routines.js): the kitchen chairs, her bed upstairs and her brother Eli's downstairs.
  seats.forEach(([seat, rot, approach, seatH], i) => a.addSpot('sit', seat, rot, { approach, seatH, name: ['kitchen-a', 'kitchen-b'][i] }));
  a.addSpot('sleep', [bx - s * 0.35, H + 0.42, bz], Math.PI, { approach: [bx - s * 1.25, H, bz + 0.6], name: 'bed-odessa', owner: 'odessa' });   // Odessa's side; a second sleeper would take bx + s * 0.35
  a.addSpot('sleep', [ex, 0.42, ez], Math.PI, { approach: [ex - s * 0.95, 0, ez + 0.6], name: 'bed-eli', owner: 'eli' });
  a.addSpot('work', [-s * 0.7, 0, -D / 2 + 0.88], Math.PI, { work: { do: 'fold', at: [-s * 0.7, 0.94, -D / 2 + 0.27] } });
  a.addSpot('work', [chx - 0.1, 0, chz - HM.STOVE_PIPE[1] + 0.76], Math.PI, { work: { do: 'stir', at: [chx + HM.STOVE_POT[0], HM.STOVE_POT[1], chz - HM.STOVE_PIPE[1] + HM.STOVE_POT[2]] } });   // cooking at the stove
  { const r = -s * Math.PI / 2, c = [s * (W / 2 - 0.3), 0.0], b = toWorld([HM.SINK_BASIN[0], HM.SINK_BASIN[2]], c, r), p = toWorld([HM.SINK_BASIN[0] + 0.04, 0.63], c, r); a.addSpot('work', [p[0], 0, p[1]], r + Math.PI, { work: { do: 'dishes', at: [b[0], HM.SINK_BASIN[1], b[1]] } }); }      // washing up at the sink
  a.addSpot('work', [s * (W / 2 - 0.88), H, 2.6], s * Math.PI / 2, { work: { do: 'fold', at: [s * (W / 2 - 0.27), H + 0.94, 2.6] } });      // at the drawers
  a.addSpot('work', [s * 1.2, H, D / 2 - 0.87], 0, { work: { do: 'hands', at: [s * 1.2, H + 0.895, D / 2 - 0.3] } });                    // washing at the washstand
  for (const [x, y, z, yaw] of [[s * 0.3, 0, 1.6, 2.2], [s * 0.6, H, 0.8, -1.2]]) a.addSpot('stand', [x, y, z], yaw);

  // Nobody lives here but the Pruitts (src/routines.js), so there is nobody else to fill it with.
  a.fillers = { list: () => [], hours: () => [0, 24], door: () => [doorX, 0, D / 2 - 1.1] };
  // Whose it is (step 6, D-092; src/owners.js): Odessa's house, and her brother Eli's home. Private at all hours,
  // and everything in it is theirs.
  a.keeper = 'odessa';
  a.private = [{ id: a.id, owners: ['odessa', 'eli'], inside: () => true }];

  a.spawn = { pos: [doorX, 0, D / 2 - 1.0], yaw: 0 };
  return a;
}
