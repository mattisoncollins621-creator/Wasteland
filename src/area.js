// One loaded place: its picture, its own physics world, its navigation mesh and its people.
// Only one Area exists at a time - walking through a door throws the old one away and builds the next.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { NavMeshQuery, Crowd } from 'recast-navigation';
import { threeToSoloNavMesh } from '@recast-navigation/three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, texture } from './models/kit.js';
import { Swinger, updateSwingers } from './swing.js';
import { duckTick } from './duck.js';
import { looseBar, LOOSE_WEAPONS } from './bar.js';
import { makeMendingKit } from './models/workbench.js';
import { foldedClothes, isClothes } from './models/clothes.js';
import { dropSound } from './arms.js';
import { NPC as NPC_CFG, LIMITS, REPLACED } from './config.js';
import { prof } from './prof.js';
import { tableware, TABLEWARE, makeChest, CHEST_SIZE, CHEST_LOCK } from './models/furniture.js';
import { makePadlock, PADLOCK, STAPLE } from './models/locks.js';
import { M } from './models/materials.js';
import { Creature } from './creature.js';
import { NPC, CARRIED, crateMesh } from './npc.js';
import { WaterMap } from './watermap.js';
import { Errands } from './work.js';
import { clock } from './clock.js';
import { ATTACKS, strike, partAt, thrownStrike } from './combat.js';
import { kindOf, item } from './items.js';
import { breaks, SHARDS } from './shards.js';
import { sees, hears, notice } from './senses.js';
import { isGun, looseGun } from './guns.js';
import { FOUND_KINDS, ROUNDS, looseRound, makeAmmo } from './models/ammo.js';
import { ragKeeper, PAST_BODIES } from './ragdoll.js';

const STEP = 1 / 60;
const crateGeo = new THREE.BoxGeometry(1, 1, 1);
// The glow on things worth picking up (D-081; Matt's card: "Soft glow when near", and no beams of light): a soft
// pool of light on the ground under the thing, breathing, with a small spark over it, once you are near.
// Not on junk (mugs, plates, bottles): a pub full of glowing crockery would be noise, and each glow is drawn.
//   near: metres at which it is at its full; far: metres at which it is gone. size: the pool's width against the
//   thing's own (never under `least` metres). pulse: breaths a second. strength: how bright at its fullest.
//   spark: the spark's width (m). most: glows shown at once (the nearest).
/** Metres past which a small loose thing is not drawn. */
export const SMALL_FAR = 24;
export const GLOW = { near: 6, far: 9, size: 3.4, least: 0.42, pulse: 0.55, strength: 0.6, spark: 0.2, most: 8 };
let glowParts = null;
const glowKit = () => {
  if (glowParts) return glowParts;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.35, 'rgba(255,228,170,0.45)'); r.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c), flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
  glowParts = { flat,
    pool: new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false }),
    spark: new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }) };
  return glowParts;
};
/** The two paints of that glow, for `stand` (src/ready.js): made the first time a thing near you glows otherwise. */
export const glowReady = (ready) => { const K = glowKit(); ready.stand(K.pool, K.flat, false, false); ready.sprite(K.spark); };
/** Faye's pamphlet box (step 8, D-096; the Story tab: "a small wooden box that holds the rest"): boards, with the
 *  top of the stack showing, so what is in it can be seen. A stand-in made in code, as the plan asked. */
// (Its boards are the town's own worn wood, not a flat colour: the art rule allows no flat brown that size.)
const paperCream = new THREE.MeshLambertMaterial({ color: 0xe9e0c6 }), paperGreen = new THREE.MeshLambertMaterial({ color: 0x4f7a55 });
/** The meshes of a small thing made of boxes, merged into one mesh for each material (fewer draws). */
export const mergedByMaterial = (group, name) => {
  group.updateMatrixWorld(true);
  const by = new Map();
  group.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); } });
  const out = new THREE.Group(); out.name = name;
  for (const [mat, list] of by) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = true; out.add(m); }
  return out;
};
/**
 * A part that moves as one (a hanging lantern, D-101's drawing trim): its unnamed pieces of the same material merged
 * into one mesh each, in its own space, so it is drawn in a few draws, not one for every piece (a street lantern was
 * 13: four chain links, a handle and its lamp's panes and frame). Named pieces (a sign's picture) are left as they
 * are, and so is anything that is not a plain mesh. Merged in place: the part keeps its hinge, its swing and its name.
 */
export function mergeInPlace(part) {
  part.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(part.matrixWorld).invert(), by = new Map();
  part.traverse((m) => {
    if (m === part || !m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.name || m.morphTargetInfluences || Array.isArray(m.material) || !m.visible) return;
    (by.get(m.material) || by.set(m.material, []).get(m.material)).push(m);
  });
  for (const [mat, list] of by) {
    if (list.length < 2) continue;
    const geos = list.map((m) => { const g = m.geometry.index ? m.geometry.clone() : m.geometry.clone(); return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); });
    const merged = mergeGeometries(geos, false); if (!merged) continue;          // (pieces that cannot be joined stay as they were)
    const one = new THREE.Mesh(merged, mat); one.castShadow = list.some((m) => m.castShadow); one.receiveShadow = list.some((m) => m.receiveShadow);
    for (const m of list) m.parent.remove(m);
    part.add(one);
  }
  return part;
}
export const pamphletBox = () => {
  const half = [0.19, 0.11, 0.14], mesh = new THREE.Group();
  // (The boards at about their real size: a fifth of the picture across each face, not the whole of it.)
  const small = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.22, uv.getY(i) * 0.22); return g; };
  mesh.add(new THREE.Mesh(small(new THREE.BoxGeometry(0.38, 0.2, 0.28)), M.barrelWood()));
  for (const x of [-0.185, 0.185]) { const c = new THREE.Mesh(small(new THREE.BoxGeometry(0.02, 0.22, 0.3)), M.woodTop()); c.position.x = x; mesh.add(c); }
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.2), paperCream); stack.position.y = 0.1; mesh.add(stack);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.302, 0.032, 0.05), paperGreen); band.position.set(0, 0.1, 0.05); mesh.add(band);
  return { mesh: mergedByMaterial(mesh, 'pamphlet_box'), half };
};
/** One pamphlet, folded: cream paper with the company's green band. */
export const pamphletPaper = () => {
  const half = [0.055, 0.006, 0.085], mesh = new THREE.Group();
  mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.17), paperCream));
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.013, 0.035), paperGreen); band.position.z = 0.045; mesh.add(band);
  return { mesh: mergedByMaterial(mesh, 'pamphlet'), half };
};
let crateMats = null;   // the crate picture (Matt's Gemini crate side) in three slightly different shades
const crateMat = (i) => (crateMats ??= [0xffffff, 0xd8cfc2, 0xf0e2c8].map((c) => new THREE.MeshLambertMaterial({ color: c, map: texture('crate_side.jpg') })))[i];
const blobGeo = new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _fp = new THREE.Vector3();
const _gp = new THREE.Vector3(), _gs = new THREE.Vector3(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);     // (shelf goods)
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Rapier's step() ends by checking every body and collider against its JavaScript lookup tables (for soft bodies,
 * which this game doesn't use): a few hundred calls and some garbage every step, more than the step itself in the
 * town (Dec 16 profile: 0.07 ms against 0.04 ms on a fast machine). Do it only after something was added or removed.
 */
function lazyBookkeeping(world) {
  if (typeof world.mapNewSoftBodies !== 'function') return;
  const sync = world.mapNewSoftBodies.bind(world);
  let dirty = true;
  world.mapNewSoftBodies = () => { if (dirty) { dirty = false; sync(); } };
  for (const k of ['createRigidBody', 'createCollider', 'removeRigidBody', 'removeCollider', 'createImpulseJoint', 'removeImpulseJoint', 'createMultibodyJoint', 'removeMultibodyJoint']) {
    if (typeof world[k] !== 'function') continue;
    const f = world[k].bind(world);
    world[k] = (...args) => { dirty = true; return f(...args); };
  }
}

// Where a round can land on a body lying dead (corpseAt): the bone each part starts at, what it counts as, and how
// wide of the part's middle still hits (m).
const CORPSE = [['Head', 'head', 0.14], ['lowerarm_l', 'leftArm', 0.085], ['lowerarm_r', 'rightArm', 0.085], ['upperarm_l', 'leftArm', 0.09], ['upperarm_r', 'rightArm', 0.09],
  ['calf_l', 'leftLeg', 0.1], ['calf_r', 'rightLeg', 0.1], ['thigh_l', 'leftLeg', 0.11], ['thigh_r', 'rightLeg', 0.11], ['spine_01', 'body', 0.2], ['spine_03', 'body', 0.19]];
// (The same for a dog, on its feet as well: which leg a round went into, D-138; one in a leg counts as one in the body, and may take the leg off: src/main.js dogCuts.)
const DOG_AT = [['head', 'head', 0.13], ['neck1', 'head', 0.1], ['frontLwrL', 'frontLeft', 0.06], ['frontLwrR', 'frontRight', 0.06], ['frontHorselinkL', 'frontLeft', 0.055], ['frontHorselinkR', 'frontRight', 0.055], ['frontUprL', 'frontLeft', 0.06], ['frontUprR', 'frontRight', 0.06],
  ['rearLwrL', 'rearLeft', 0.065], ['rearLwrR', 'rearRight', 0.065], ['rearHorselinkL', 'rearLeft', 0.055], ['rearHorselinkR', 'rearRight', 0.055], ['rearUprL', 'rearLeft', 0.07], ['rearUprR', 'rearRight', 0.07], ['spine_05', 'body', 0.17], ['spine_02', 'body', 0.17]];
/** A loose thing's knock on landing: the least speed (m/s) it must lose in a frame to be heard, the loss that makes it a hard fall, the seconds between two knocks of one thing, and how long a place has to settle before any is heard. */
export const THUD = { least: 1.6, hard: 4.2, wait: 0.3, settled: 1.5 };

export class Area {
  constructor(id, label) {
    this.id = id; this.label = label;
    this.group = new THREE.Group();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = STEP;
    lazyBookkeeping(this.world);
    this.fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this._visual = []; this._nav = []; this._statics = new THREE.Group(); this.solids = [];
    this.placed = [];         // every placed thing's name and outline, so a check can say whose a point is (src/solidcheck.js)
    this.softZones = [];      // outlines of placed things you pass through in real life (cloth, leaves): the solid rule skips them
    this.dynamics = []; this.doors = []; this.spots = []; this.npcs = []; this.creatures = []; this.hero = null; this.named = {}; this.fillerList = [];
    this.chests = [];         // chests that open (src/chests.js)
    this.swingers = [];       // things that hang and swing (src/swing.js)
    this.lamps = [];          // electric lights { light, base } that follow the plant's power (src/power.js)
    this.signs = new Set();   // trade signs placed here (names in the sign atlas), for the smoke test's sign check
    this.moving = new Set();  // people and creatures whose solid shapes have somewhere to go (easeBodies)
    this.fell = [];           // what people let fall out of their arms (fellTick)
    this.acc = 0; this.thrown = 0; this.navMs = 0;
    this.time = 0; this.tickers = []; this.onDispose = [];   // per-frame updates (water, boats) and extra clean-up
    this.env = { bg: 0xaab7b0, fogNear: 30, fogFar: 110, hemi: 1.0, sun: 1.6 };
    ragKeeper(this);          // limp bodies that are moving (src/ragdoll.js)
  }

  /** A static box: drawn (merged into one mesh), solid, and part of the navigation input unless switched off. */
  box(size, pos, { color = 0x888888, rotY = 0, rotX = 0, visible = true, collide = true, nav = true } = {}) {
    const [w, h, d] = size;
    _q.setFromEuler(new THREE.Euler(rotX, rotY, 0, 'YXZ'));
    _m.compose(_v.set(pos[0], pos[1], pos[2]), _q, _s);
    if (visible) {
      const g = new THREE.BoxGeometry(w, h, d).applyMatrix4(_m);
      const c = new THREE.Color(color);
      const arr = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      this._visual.push(g);
    }
    if (nav) {
      const g = new THREE.BoxGeometry(w, h, d).applyMatrix4(_m);
      g.deleteAttribute('normal'); g.deleteAttribute('uv');
      this._nav.push(g);
    }
    if (collide) {
      const desc = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(pos[0], pos[1], pos[2]).setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
      this.world.createCollider(desc, this.fixed);
    }
  }

  /** A textured piece built in code or loaded (a building, a tree, a patch of ground). Everything placed this way is
   *  merged at finalize into one mesh per material. collider: 'bounds' (its bounding box), 'none', or
   *  [w, h, d] (a box that size centred under it, e.g. a tree trunk).
   *  The object goes inside a holder at pos, turned by rotY and scaled, so any position, turn or scale the object
   *  already has is kept (until Dec 15 they were overwritten, and every wear mark placed this way landed in the
   *  middle of the street).
   *  Solid things (any collider but 'none') are recorded so the smoke test can check that no two of them overlap,
   *  like a tree growing through a lamp post. touch: true allows one to touch its neighbours (a barrel against a
   *  wall, a fence meeting a house). */
  place(obj, pos, { rotY = 0, scale = 1, collider = 'bounds', nav = true, pad = 0, touch = false, tree = false, soft = false } = {}) {
    const holder = new THREE.Group();
    holder.name = obj.name || '';
    holder.add(obj);
    holder.position.set(pos[0], pos[1], pos[2]);
    holder.rotation.y = rotY;
    holder.scale.setScalar(scale);
    holder.updateMatrixWorld(true);
    // What stands on shelves comes off them here, to be drawn all together and woken one by one (D-108).
    const goods = []; obj.traverse((o) => { if (o.userData.shelfGood) goods.push(o); });
    for (const o of goods) { this._shelfGood(o); o.removeFromParent(); }
    this._statics.add(holder);
    obj.traverse((o) => { if (o.name.startsWith('picture:sign_')) this.signs.add(o.name.slice(8)); });
    const box = new THREE.Box3().setFromObject(holder);
    const size = box.getSize(new THREE.Vector3());
    this.placed.push({ name: holder.name || 'unnamed', box, size: size.x * size.y * size.z, x: pos[0], z: pos[2] });
    if (soft || tree) this.softZones.push(box);      // a tree is solid at its trunk (its collider); twigs and leaves give way
    if (collider === 'bounds') {
      let thick = box, thin = false; obj.traverse((o) => { thin ||= !!o.userData.thin; });
      if (thin) { thick = new THREE.Box3(); obj.traverse((o) => { if (o.isMesh && !o.userData.thin) thick.expandByObject(o); }); }
      const size = thick.getSize(new THREE.Vector3()), c = thick.getCenter(new THREE.Vector3());
      this.box([size.x + pad, size.y, size.z + pad], [c.x, c.y, c.z], { visible: false, nav });
    } else if (Array.isArray(collider)) {
      const [w, h, d] = collider;
      this.box([w, h, d], [pos[0], pos[1] + h / 2, pos[2]], { visible: false, rotY, nav });
    }
    // Parts of the model that are solid as drawn, wherever the model is placed (the solid rule, docs/RULES.md): a
    // porch's deck, step and posts stand outside the box of the building's walls. The model lists them in its own
    // frame as userData.solids = [[w, h, d, x, y, z], ...] (size, then the middle), and each becomes a box here,
    // turned as the whole model is turned (so list them on the model itself or on a part that isn't turned in it).
    obj.traverse((o) => {
      for (const [w, h, d, x, y, z] of o.userData.solids || []) {
        _v.set(x, y, z).applyMatrix4(o.matrixWorld);
        this.box([w * scale, h * scale, d * scale], [_v.x, _v.y, _v.z], { visible: false, rotY, nav });
      }
    });
    if (collider !== 'none') {
      // Its own outline before the turn, for the overlap check: a box in the holder's space, turned by rotY.
      const local = new THREE.Box3();
      obj.updateMatrix(); obj.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert();
      obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); local.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
      if (!local.isEmpty()) {
        const c = local.getCenter(new THREE.Vector3()).multiplyScalar(scale), h = local.getSize(new THREE.Vector3()).multiplyScalar(scale / 2);
        const cos = Math.cos(rotY), sin = Math.sin(rotY);
        const rec = { name: holder.name || 'unnamed', touch, rotY, hx: h.x, hz: h.z,
          x: pos[0] + c.x * cos + c.z * sin, z: pos[2] - c.x * sin + c.z * cos, y0: pos[1] + c.y - h.y, y1: pos[1] + c.y + h.y };
        if (tree && Array.isArray(collider)) {
          // A tree is its trunk (the collider) up to where the branches start, and its crown above that, so a log
          // or a bench can sit under the branches but a lamp post can't stand in them.
          const crown = rec.y0 + (rec.y1 - rec.y0) * 0.3;
          this.solids.push({ ...rec, name: rec.name + ' (crown)', y0: crown });
          this.solids.push({ name: rec.name + ' (trunk)', touch, rotY, hx: collider[0] / 2, hz: collider[2] / 2, x: pos[0], z: pos[2], y0: pos[1], y1: crown });
        } else this.solids.push(rec);
      }
    }
    // Parts that swing (marked userData.swing, origin at the hinge) stay live instead of merging into the building.
    const swings = [];
    obj.traverse((o) => { if (o.userData.swing) swings.push(o); });
    for (const o of swings) { mergeInPlace(o); this.group.attach(o); this.swingers.push(new Swinger(o, o.userData.swing)); }
    return box;
  }

  /** A chest that opens (D-156, src/chests.js), its front facing `yaw`: put what is in it at `top` above its floor. */
  chest(id, pos, { yaw = 0, padlock = false } = {}) {
    const C = CHEST_SIZE, { box, lid } = makeChest(true, { padlock }), s = Math.sin(yaw), k = Math.cos(yaw); this.place(box, pos, { rotY: yaw, collider: false }); this.box([C.wide, C.high, C.deep], [pos[0], pos[1] + C.high / 2, pos[2]], { visible: false, collide: false, rotY: yaw });      // (nobody walks through it, open or shut)
    const at = (x, y, z) => [pos[0] + x * k + z * s, pos[1] + y, pos[2] - x * s + z * k]; mergeInPlace(lid); lid.position.set(...at(0, C.body, -C.deep / 2)); lid.rotation.set(0, yaw, 0, 'YXZ'); this.group.add(lid);
    const m = at(0, (C.high + C.body) / 2, 0), top = this.world.createCollider(RAPIER.ColliderDesc.cuboid(C.wide / 2, (C.high - C.body) / 2, C.deep / 2).setTranslation(...m).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }), this.fixed);
    const c = { id, pos, yaw, lid, top, u: 0, w: C.wide, d: C.deep, h: C.high, hb: C.body, floor: C.floor };
    // (Its lock, D-158: where the keyhole is and which way it faces; or the padlock that hangs in its staple, src/locks.js.)
    const S = CHEST_LOCK.staple, G = STAPLE.hang, H = [S[0] + G[0], S[1] + G[1], S[2] + G[2]]; c.lock = { at: at(...(padlock ? [H[0] + PADLOCK.plug[0], H[1] + PADLOCK.plug[1], H[2] + PADLOCK.plug[2]] : CHEST_LOCK.plug)), out: [s, 0, k] };
    if (padlock) { const p = makePadlock(); mergeInPlace(p); p.position.set(...at(...H)); p.rotation.y = yaw; this.group.add(p); c.padlock = { mesh: p, hang: at(...H), yaw }; }
    this.chests.push(c); return c;
  }
  /** Pairs of solid placed things that overlap by more than `slack` metres (footprints as turned rectangles). */
  overlaps(slack = 0.05) {
    const out = [];
    const axes = (s) => [[Math.cos(s.rotY), -Math.sin(s.rotY)], [Math.sin(s.rotY), Math.cos(s.rotY)]];
    const reach = (s, [ax, az]) => { const [u, v] = axes(s); return s.hx * Math.abs(u[0] * ax + u[1] * az) + s.hz * Math.abs(v[0] * ax + v[1] * az); };
    for (let i = 0; i < this.solids.length; i++) for (let j = i + 1; j < this.solids.length; j++) {
      const a = this.solids[i], b = this.solids[j];
      if (a.touch || b.touch) continue;
      if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < slack) continue;
      let depth = Infinity;
      for (const ax of [...axes(a), ...axes(b)]) {
        const d = reach(a, ax) + reach(b, ax) - Math.abs((b.x - a.x) * ax[0] + (b.z - a.z) * ax[1]);
        depth = Math.min(depth, d);
      }
      if (depth > slack) out.push(`${a.name} at (${a.x.toFixed(1)}, ${a.z.toFixed(1)}) and ${b.name} at (${b.x.toFixed(1)}, ${b.z.toFixed(1)}) overlap by ${depth.toFixed(2)} m`);
    }
    return out;
  }

  _addDynamic(id, mesh, half, pos, { density = 1, thrown = false, color = 0 } = {}) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2]).setCanSleep(true));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(half[0], half[1], half[2]).setDensity(density).setFriction(0.8).setRestitution(0.05), body);
    mesh.position.set(pos[0], pos[1], pos[2]);
    this.group.add(mesh);
    const d = { id, body, mesh, half, thrown, color, from: [pos[0], pos[2]] };      // (from: where it was put. Which crates are the quay's: src/job.js)
    this.dynamics.push(d);
    return d;
  }

  /** A loose wooden crate. */
  crate(id, pos, size = 0.6, opts = {}) {
    const color = opts.color ?? this.dynamics.length % 3;
    const mesh = new THREE.Mesh(crateGeo, crateMat(color));
    mesh.scale.setScalar(size);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return this._addDynamic(id, mesh, [size / 2, size / 2, size / 2], pos, { density: 0.5, ...opts, color });
  }

  /** Take a loose thing out of this place (into someone's pack, D-063): gone from the world, and saved as gone. */
  take(d) {
    const i = this.dynamics.indexOf(d);
    if (i < 0) return false;
    // (A stall's goods are put out afresh by the clock, src/owners.js: taking one is not kept with the place.)
    if (d.dropped) this.dropped = this.dropped.filter((x) => x !== d.id); else if (!d.stall) (this.taken ??= new Set()).add(d.id);
    this.dynamics.splice(i, 1);
    this.unglow(d);
    this.world.removeRigidBody(d.body);
    d.mesh.removeFromParent();
    return true;
  }

  /**
   * A loose thing is leaving the world: its pool of light goes with it, and it leaves the list the glow is drawn from.
   * (That list is only made afresh every tenth frame. Until D-084 a thing taken while it glowed stayed on it, the glow
   * asked the physics where a body that no longer existed was, and the physics stopped for good: the game froze
   * until the page was loaded again. Matt, Dec 18: it froze on picking up the revolver, and again on the rounds.)
   */
  unglow(d) {
    d.gone = true;
    if (d.glow) { d.glow.removeFromParent(); d.glow = null; }
    const i = this._glowing ? this._glowing.indexOf(d) : -1; if (i >= 0) this._glowing.splice(i, 1);
    // (Nor may it stay in your hands: the oldest severed part is cleared away when a seventh falls, a job's crate when
    // Amos takes it in, and either could be the one you are carrying.)
    if (this.hero && this.hero.held === d) this.hero.held = null;
  }

  /** Something in the program went wrong over one person: noted, and if it goes on for a second they are put back on their feet with nothing on their mind. */
  wentWrong(n, e) {
    this.onWrong?.(`somebody (${n.person?.id || (n.gunman ? 'the drifter' : 'no name')}, ${n.state})`, e); if ((n.wrong = (n.wrong || 0) + 1) !== 30 || !n.agent || !n.sheet.alive || n.limpNow) return;
    try { n.spot = null; n.foe = null; n.blow = null; n.lunge = null; n.floored = null; n.fightMode(false); n.state = 'act'; n.timer = 0; } catch { /* as they were */ }
  }
  /** Take a loose thing away for good without any record of it (a job's crate, src/job.js). */
  removeLoose(d) {
    const i = this.dynamics.indexOf(d); if (i < 0) return;
    this.dynamics.splice(i, 1); this.unglow(d); this.world.removeRigidBody(d.body); d.mesh.removeFromParent(); d.onRemove?.();
  }

  /** Taken in by whoever it was brought to (Junie's crates, src/job.js): gone from here, and in a few days there is
   *  another where it stood, as when one is broken. */
  takeIn(d) {
    if (d.job || d.dropped || d.stall || d.thrown || /-e\d+$/.test(d.id)) { this.removeLoose(d); return; }
    this.take(d); (this.brokenAt ??= new Map()).set(d.id, Math.round(this.now?.() ?? 0));
  }
  /** The crates that stand at the two ends of people's errands (D-122, src/work.js). `errandsWant` is given by main.js. */
  get errands() {
    return (this._errands ??= new Errands(this, (id, s) => {
      const d = this._addDynamic(id, crateMesh(), CARRIED.half, [s.x, s.y + CARRIED.half[1], s.z], { density: 0.5 });
      // (It stands still where it was put, on a counter or down in a cart, until somebody takes hold of it.)
      d.body.setRotation({ x: 0, y: Math.sin(s.yaw / 2), z: 0, w: Math.cos(s.yaw / 2) }, true); d.body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
      return d;
    }));
  }
  /** What is loose of what a ray or a blow has met (`body`): a loose thing, or a crate standing at an errand's end, which
   *  is held still until somebody takes hold of it. free: it is let go to move (not one down in a cart: it stays). */
  looseOf(body, free = false) {
    if (!body) return null;
    const d = body.isDynamic() || body.isFixed() ? this.dynamics.find((x) => x.body.handle === body.handle) : null;
    if (d?.placed && free) { if (d.placed.within) return null; d.placed = null; d.spill = 0; body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); }
    return d || null;
  }
  /** The crate down in a cart that a ray meets within `reach`, though the cart's own plain box stands in its way. */
  inCart(ray, reach, first) {
    let best = null, at = Math.min(reach, first ? first.timeOfImpact + 0.9 : reach);
    for (const d of this.dynamics) if (d.placed?.within) { const t = d.body.collider(0).castRay(ray, reach, true); if (t >= 0 && t < at) { at = t; best = d; } }
    return best;
  }
  errandTick(all = false) { if (this.errandsWant) this.errands.tick(this.errandsWant, all); }

  /** Crates people have dropped (npc.js dropCarried, D-120) are cleared away: one that has lain its time, once you are
   *  well off or cannot see it, and the oldest of too many as soon as you cannot. Never the one in your hands. */
  /** People's and creatures' solid shapes go where they walked to over all of this frame's physics steps, not in the
   *  first: moved a whole frame's way in one step, a walker was three times as fast as they looked to anything they
   *  touched, the slower the machine the worse, and kicked it off like a ball. n: the steps left this frame. */
  easeBodies(n) {
    for (const m of this.moving) {
      const b = m.solid, to = m._bodyAt; if (!b.isEnabled()) { this.moving.delete(m); continue; }
      if (n > 1) { const c = b.translation(), f = 1 / n; if (Math.hypot(to.x - c.x, to.z - c.z) < 1.2) { b.setNextKinematicTranslation({ x: c.x + (to.x - c.x) * f, y: c.y + (to.y - c.y) * f, z: c.z + (to.z - c.z) * f }); continue; } }
      b.setNextKinematicTranslation(to); this.moving.delete(m);
    }
  }
  /** What people let fall is never kicked off like a ball: a body walked or run into it moves it, but no faster than
   *  `CARRIED.pushed` (on a slow frame a runner's shape crosses it in one step and sent it 14 m, into the sea). Yours
   *  once you have had it in your hands: then it flies as you throw it. */
  fellTick() {
    for (let i = this.fell.length - 1; i >= 0; i--) {
      const d = this.fell[i]; if (d.gone || d.placed || d === this.hero?.held) { this.fell.splice(i, 1); continue; }
      if (d.body.isSleeping()) continue;
      const v = d.body.linvel(), h = Math.hypot(v.x, v.z), k = h > CARRIED.pushed ? CARRIED.pushed / h : 1;
      if (k < 1 || v.y > 1) d.body.setLinvel({ x: v.x * k, y: Math.min(v.y, 1), z: v.z * k }, true);
    }
  }
  spillTick(dt) {
    let n = 0; for (const d of this.dynamics) if (d.spill !== undefined && !d.placed) { d.spill += dt; n++; }
    if (!n) return;
    const cam = this.hero?.camera?.position;
    for (const d of this.dynamics) {
      if (d.spill === undefined || d.placed || d === this.hero?.held || (d.spill < CARRIED.stay && n <= CARRIED.most)) continue;
      const t = d.body.translation(), dx = cam ? t.x - cam.x : 1e3, dz = cam ? t.z - cam.z : 0, far = Math.hypot(dx, dz), y = this.hero?.yaw || 0;
      const ahead = (-Math.sin(y) * dx - Math.cos(y) * dz) / (far || 1) > 0.35;       // (within what you can see, turned as you are)
      if (far < CARRIED.far * (d.spill < CARRIED.stay ? 0.5 : 1) || (ahead && far < 60 && this.lineOfSight([cam.x, cam.y, cam.z], [t.x, t.y + 0.2, t.z]))) continue;
      this.removeLoose(d); return;
    }
  }

  /** A push at a hanging thing (a sign, a lantern, a banner, a bulb) from a fist, a shove or a shot: the nearest one
   *  the line from `from` along `dir` passes through within `reach` swings as if pushed that way. Returns it, or null. */
  // ---- What stands on shelves (D-108) ----
  // Each bottle and mug on a shelf is kept as where it stands and what it is: { id, kind, look, m: its place and turn,
  // c: its middle, r: how far it reaches, awake }. They are drawn together, one draw for each look (green glass, brown
  // glass, stoneware), and cost nothing else. Reached by a shot, a blow, a shove or something flying, one is taken
  // off the drawing and becomes a loose thing like the bottles on the bar: it falls, it breaks, it can be picked up.
  // Its name ("bottle-s4") is the same every time the place is built, so the save keeps it as it keeps the rest.
  _shelfGood(o) {
    const sg = o.userData.shelfGood, n = (this.goods ??= []).length;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    // (Its shape, once for each look, in its own space: the first one met is the pattern for the rest.)
    const P = (this._goodShapes ??= {});
    if (!P[sg.look]) { const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), geos = [], mats = new Set();
      o.traverse((m) => { if (m.isMesh) { const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); geos.push(g); mats.add(m.material); } });
      P[sg.look] = { geo: mergeGeometries(geos, false), mat: [...mats][0] }; }
    // (out: the way off the front of its shelf, along the ground: what knocks it sends it that way, not into the back board.)
    const out = new THREE.Vector3(0, 0, 1).transformDirection(o.parent.matrixWorld); out.y = 0; out.normalize();
    this.goods.push({ id: `${sg.kind}-s${n}`, kind: sg.kind, look: sg.look, m: o.matrixWorld.clone(), c, r: Math.max(s.x, s.z) / 2 + 0.01, h: s.y / 2, out, awake: false, at: -1 });
  }
  _buildGoods() {
    if (!this.goods?.length || this.goodMeshes) return;
    this.goodMeshes = {};
    for (const [look, P] of Object.entries(this._goodShapes)) {
      const mine = this.goods.filter((g) => g.look === look);
      const im = new THREE.InstancedMesh(P.geo, P.mat, mine.length); im.name = `shelf-goods-${look}`;
      mine.forEach((g, i) => { g.at = i; g.mesh = im; im.setMatrixAt(i, g.m); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true;
      this.group.add(im); this.goodMeshes[look] = im;
    }
    // (One box round them all, so a thing flying elsewhere in the room is let by without a look at each.)
    this.goodsBox = new THREE.Box3(); for (const g of this.goods) this.goodsBox.expandByPoint(g.c); this.goodsBox.expandByScalar(0.6);
  }
  /** Take one off the drawing (woken, or broken and gone). */
  _hideGood(g) { if (g.mesh && g.at >= 0) { g.mesh.setMatrixAt(g.at, _zero); g.mesh.instanceMatrix.needsUpdate = true; } }
  /** The shelf thing `g` becomes a loose thing going at `vel`, if the place has room for one more (LIMITS.loose).
   *  Returns the loose thing, or null (already woken, or the place is full: it stays where it stands). */
  wakeGood(g, vel = null) {
    if (!g || g.awake || this.full) return null;
    g.awake = true; this._hideGood(g);
    const { mesh, half } = tableware(g.kind);
    if (g.look === 'brown') mesh.traverse((m) => { if (m.isMesh) m.material = M.glassBrown(); });
    const q = new THREE.Quaternion(); g.m.decompose(_gp, q, _gs);
    const d = this._addDynamic(g.id, mesh, half, [g.c.x, g.c.y, g.c.z], { density: 0.6 });
    d.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); mesh.quaternion.copy(q);
    d.shelf = g.look;
    if (vel) d.body.setLinvel(vel, true);
    this.lastGood = g.id;
    return d;
  }
  /** The first shelf thing a line from `from` along `dir` passes within `slack` of, inside `reach`: the thing, with
   *  `along` (how far), or null. */
  goodAlong(from, dir, reach, slack = 0.03) {
    if (!this.goods) return null;
    let best = null, at = reach;
    for (const g of this.goods) {
      if (g.awake) continue;
      const dx = g.c.x - from.x, dy = g.c.y - from.y, dz = g.c.z - from.z, along = dx * dir.x + dy * dir.y + dz * dir.z;
      if (along < 0 || along > at + g.r) continue;
      const ox = dx - dir.x * along, oy = dy - dir.y * along, oz = dz - dir.z * along;
      if (Math.hypot(ox, oz) < g.r + slack && Math.abs(oy) < g.h + slack) { best = g; at = along; }
    }
    if (best) best.along = Math.max(0, at - best.r);
    return best;
  }
  /** A fist or a shove from `from` along `dir`: the shelf thing it reaches is knocked off at `speed`. */
  pokeGood(from, dir, reach, speed = 2) {
    const g = this.goodAlong(from, dir, reach, 0.08);
    return g ? this.wakeGood(g, this._offShelf(g, dir, speed)) : null;
  }
  /** How a shelf thing struck going along `dir` at `speed` comes off: out over the shelf's edge, a little sideways
   *  the way the blow went, and up. */
  _offShelf(g, dir, speed) {
    const side = dir.x * g.out.z - dir.z * g.out.x;              // (how far across the shelf the blow was going)
    return { x: g.out.x * speed * 0.8 + g.out.z * side * speed * 0.5, y: 0.6, z: g.out.z * speed * 0.8 - g.out.x * side * speed * 0.5 };
  }
  /** Each frame: something moving fast that comes to a shelf thing knocks it off (a thrown bottle, a crate, a
   *  woken bottle falling on the one below). Only what moves is looked at, and only near the shelves. */
  goodsTick() {
    if (!this.goodsBox || !this.dynamics.length) return;
    for (let i = 0; i < this.dynamics.length; i++) {
      const d = this.dynamics[i]; if (d.body.isSleeping()) { d._sp = 0; continue; }
      // (The speed it came in at: the frame it meets the shelf's edge it has already been stopped by it.)
      const v = d.body.linvel(), now = Math.hypot(v.x, v.y, v.z), sp = Math.max(now, d._sp || 0); d._sp = now;
      if (sp < 1.2 || d === this.hero?.held) continue;
      const t = d.body.translation(); if (!this.goodsBox.containsPoint(_gp.set(t.x, t.y, t.z))) continue;
      const reach = 0.12 + Math.max(d.half[0], d.half[2]);
      for (const g of this.goods) {
        if (g.awake || Math.abs(g.c.y - t.y) > g.h + d.half[1] + 0.03 || Math.hypot(g.c.x - t.x, g.c.z - t.z) > reach + g.r) continue;
        this.wakeGood(g, this._offShelf(g, _gs.set(v.x, 0, v.z).normalize(), Math.min(4, sp * 0.5)));
      }
    }
  }

  pokeSwinger(from, dir, reach, force = 2) {
    let best = null, bestAt = Infinity;
    for (const s of this.swingers) {
      const c = s.center, dx = c.x - from.x, dy = c.y - from.y, dz = c.z - from.z;
      const along = dx * dir.x + dy * dir.y + dz * dir.z;
      if (along < 0 || along > reach + s.radius) continue;
      const off = Math.hypot(dx - dir.x * along, dy - dir.y * along, dz - dir.z * along);
      if (off < s.radius * 0.85 && along < bestAt) { best = s; bestAt = along; }
    }
    if (best) { best.kick(dir.x * force, dir.z * force); best.cool = 0.3; }
    return best;
  }
  /** Where a fist thrown from `from` along `dir` would meet something within `reach`: a hanging thing's middle or a
   *  loose thing's near side (null: only air). */
  pokePoint(from, dir, reach) {
    for (const s of this.swingers) {
      const c = s.center, dx = c.x - from.x, dy = c.y - from.y, dz = c.z - from.z, along = dx * dir.x + dy * dir.y + dz * dir.z;
      if (along > 0 && along < reach + s.radius && Math.hypot(dx - dir.x * along, dy - dir.y * along, dz - dir.z * along) < s.radius * 0.85)
        return new THREE.Vector3(from.x + dir.x * Math.min(along, reach), from.y + dir.y * Math.min(along, reach), from.z + dir.z * Math.min(along, reach));
    }
    const hit = this.world.castRay(new RAPIER.Ray(from, dir), reach, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC);
    if (!hit) return null;
    const t = hit.timeOfImpact ?? hit.toi;
    return new THREE.Vector3(from.x + dir.x * t, from.y + dir.y * t, from.z + dir.z * t);
  }

  /** Things thrown a moment ago (player.throwHeld marks them `flying`): one that reaches a person or a creature
   *  while still moving fast is a blow by the shared rules (thrownStrike, src/combat.js), as hard as it is heavy
   *  and fast. A thing that breaks (src/shards.js) breaks on them; anything else bounces off. */
  flyingTick(dt) {
    let broke = null;
    for (const d of this.dynamics) {
      const F = d.flying; if (!F) continue;
      F.t += dt;
      const v = d.body.linvel(), sp = Math.hypot(v.x, v.y, v.z), p = d.body.translation();
      // (A lamp in its way is broken, looked for a frame ahead, since a mug that breaks on the post is gone by the next; and where it first comes down, it is heard: D-151.)
      this.lampHit?.(F.at || p, { x: p.x + v.x * dt * 1.2, y: p.y + v.y * dt * 1.2, z: p.z + v.z * dt * 1.2 }, Math.max(...d.half), F.by, v); if (F.v && !F.heard && F.t > 0.12 && Math.hypot(v.x - F.v.x, v.y - F.v.y + 9.8 * dt, v.z - F.v.z) > 2.6) { F.heard = true; this.onThud?.(d, p, F.by); } (F.at ??= {}).x = p.x; F.at.y = p.y; F.at.z = p.z; (F.v ??= {}).x = v.x; F.v.y = v.y; F.v.z = v.z;
      if (F.t > 2.5 || sp < 2.2) { d.flying = null; continue; }
      const f = this.flyingOn(d, p);
      if (!f) { this.flyingOnBody(p, v, Math.max(...d.half)); continue; }
      this.thrownBlow(d, f, p, sp);
      if (this.breakOf(d)) (broke ??= []).push([d, { x: -v.x * 0.2, y: Math.abs(v.y) * 0.2, z: -v.z * 0.2 }, f]);
      else d.body.setLinvel({ x: -v.x * 0.25, y: Math.abs(v.y) * 0.2 + 1, z: -v.z * 0.25 }, true);
      d.flying = null;
    }
    if (broke) for (const [d, v, f] of broke) this.shatter(d, v, f);
  }
  /** A thing flying at `p` going `v` comes down on someone lying limp and at rest (D-119): they are made of solid
   *  parts again, so it lands on them and they move with it. */
  flyingOnBody(p, v, size) {
    for (const n of this.npcs) {
      if (!n.limpNow || n.rag?.active || !n.obj.visible) continue;
      const c = n.fightPos(_fp);
      if (Math.hypot(p.x - c.x, p.z - c.z) < 0.9 + size && Math.abs(p.y - c.y) < 0.7 + size) n.limpKnock('body', { x: v.x * 0.04, y: 0, z: v.z * 0.04 });
    }
    for (const c of this.creatures) if (c.limpNow && !c.rag?.active && c.obj.visible) { const q = c.obj.position; if (Math.hypot(p.x - q.x, p.z - q.z) < 0.8 + size && Math.abs(p.y - q.y) < 0.8 + size) c.limpKnock('body', { x: v.x * 0.04, y: 0, z: v.z * 0.04 }); }
  }
  /** The fighter a flying thing at `p` has reached (not whoever threw it), or null. */
  flyingOn(d, p) {
    const F = d.flying, size = Math.max(...d.half);
    for (const f of this.fighters()) {
      if (f === F.by || !f.sheet?.alive || f.untouchable) continue;
      // (Their solid body turns it away a moment before this looks: the margin is for that moment's bounce.)
      const c = f.fightPos(_fp), r = (f.fightRadius ?? 0.35) + size + 0.3, tall = (f.fightTall ?? 0.85) + size + 0.15;
      if (Math.hypot(p.x - c.x, p.z - c.z) <= r && Math.abs(p.y - c.y) <= tall) return f;
    }
    return null;
  }
  /** A thrown thing lands on someone at `p`, going at `sp` m/s: the blow, on the part of them it reached. */
  thrownBlow(d, f, p, sp) {
    const F = d.flying, c = f.fightPos(_fp), tall = (f.fightTall ?? 0.85) * 2;
    const part = tall > 1.2 ? partAt(p.y - (c.y - tall / 2), tall) : 'body';
    const res = thrownStrike(F.by, f, item(kindOf(d.id)).lb, sp, part);
    f.onStruck?.(res, F.by);
    F.by.onThrownHit?.(res, f, d);
    this.lastThrown = { res, who: f, kind: kindOf(d.id), part, speed: sp };
    return res;
  }
  /** What breaking does to this loose thing (BREAKS, src/shards.js), or null: it does not break. */
  breakOf(d) { return d.breaks === undefined ? (d.breaks = d.job || d.gore ? null : breaks(kindOf(d.id))) : d.breaks; }
  /** A thing breaks (D-091): it is gone from the place for good, and whoever owns the place is told (onBreak: the
   *  shards, the sound, and the crash for those who listen). vel: how it was moving just after what broke it;
   *  on: whoever it broke on, if it was a person. */
  shatter(d, vel, on = null) {
    const kind = kindOf(d.id), t = d.body.translation(), at = new THREE.Vector3(t.x, t.y, t.z), by = d.flying?.by || d.thrownBy || null;
    if (!this.take(d)) return;
    // (A thing that belongs to the place is remembered as broken, and when: its owner replaces it in time. D-095.)
    if (this.taken?.has(d.id)) (this.brokenAt ??= new Map()).set(d.id, Math.round(this.now?.() ?? 0));
    d.onRemove?.();
    this.broken = (this.broken || 0) + 1;
    this.lastBreak = { kind, at, on };
    this.onBreak?.(kind, at, vel, on, by, d);
  }

  /** Burned up (src/blaze.js): gone as a broken thing is, and in time there is another where it stood. */
  consume(d) { if (!this.take(d)) return false; if (this.taken?.has(d.id)) (this.brokenAt ??= new Map()).set(d.id, Math.round(this.now?.() ?? 0)); d.onRemove?.(); return true; }
  /** True when this place holds as many loose things as it may (D-068): nothing more is put down or thrown here. */
  get full() { return this.dynamics.length >= LIMITS.loose; }

  /** Put a thing from a pack down in this place at `pos`: tableware as itself, anything else as a small bundle.
   *  Refused (null) when the place is full, unless it is a saved thing coming back (`id` given). */
  drop(kind, pos, id = null) {
    if (!id && this.full) return null;
    id ??= `${kind}-d${(this.dropCount = (this.dropCount || 0) + 1)}${Date.now() % 100000}`;
    const d = this.loose(id, kind, pos);
    d.dropped = kind;
    (this.dropped ??= []).push(id);
    return d;
  }
  /** A small loose thing of `kind` at `pos`, as it looks lying about: tableware as itself, the gun and the box of
   *  rounds as themselves, anything else as a small bundle. (What keeps it, and whose it is, is the caller's.) */
  loose(id, kind, pos) {
    let mesh, half;
    if (TABLEWARE.includes(kind)) ({ mesh, half } = tableware(kind));
    else if (isGun(kind)) { ({ mesh, half } = looseGun(kind)); mergeInPlace(mesh); }
    else if (FOUND_KINDS.includes(kind)) ({ mesh, half } = makeAmmo(kind));
    else if (ROUNDS.includes(kind)) ({ mesh, half } = looseRound(kind));
    else if (LOOSE_WEAPONS.has(kind)) ({ mesh, half } = looseBar(kind));
    else if (kind === 'mending_kit') { ({ mesh, half } = makeMendingKit()); mergeInPlace(mesh); }
    else if (isClothes(kind)) ({ mesh, half } = foldedClothes(kind));
    else if (kind === 'pamphlet_box') ({ mesh, half } = pamphletBox());
    else if (kind === 'pamphlet') ({ mesh, half } = pamphletPaper());
    else { half = [0.12, 0.07, 0.09]; mesh = new THREE.Mesh(new THREE.BoxGeometry(half[0] * 2, half[1] * 2, half[2] * 2), M.linen()); mesh.name = kind; }
    return this._addDynamic(id, mesh, half, pos, { density: LOOSE_WEAPONS.has(kind) || isGun(kind) ? 2 : 0.6 });
  }

  /** A small thing that lies here from the start, to be found and taken (a revolver, a box of rounds): as a
   *  thing put down from a pack looks, but part of the place, so taking it is remembered as a crate's is. */
  thing(id, kind, pos) {
    let mesh, half;
    if (TABLEWARE.includes(kind)) ({ mesh, half } = tableware(kind));      // (the molotovs on the pier: until build C they lay there looking like boxes of rounds)
    else if (isGun(kind)) { ({ mesh, half } = looseGun(kind)); mergeInPlace(mesh); }
    else if (LOOSE_WEAPONS.has(kind)) ({ mesh, half } = looseBar(kind));
    else if (kind === 'mending_kit') { ({ mesh, half } = makeMendingKit()); mergeInPlace(mesh); }
    else if (isClothes(kind)) ({ mesh, half } = foldedClothes(kind));
    else ({ mesh, half } = ROUNDS.includes(kind) ? looseRound(kind) : makeAmmo(kind));
    return this._addDynamic(id, mesh, half, pos, { density: LOOSE_WEAPONS.has(kind) || isGun(kind) ? 2 : 0.8 });
  }

  /** `d` is `who`'s to sell (src/trade.js): bought or stolen, it is gone from here, and there is another in its place a few days on (`brokenAt`, as for a broken thing). */
  sell(d, who) { if (!d) return d; d.sale = who; const L = ((this.forSale ??= {})[who] ??= []), k = kindOf(d.id); if (!L.includes(k)) L.push(k); return d; }

  /** The height of the ground (or the floor, or whatever fixed thing is there) under a point: looked for from a
   *  little above `y` down to 3 m under it. Returns `y` itself where there is nothing. */
  floorAt(x, y, z) {
    const hit = this.world.castRay(new RAPIER.Ray({ x, y: y + 0.5, z }, { x: 0, y: -1, z: 0 }), 3.5, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    return hit ? y + 0.5 - hit.timeOfImpact : y;
  }

  /**
   * Where something falling at (x, z) from about `y` comes to rest (D-108: blood and glass): the ground or floor under
   * it, looked for as far as 8 m down, or the water's surface where that is higher (or there is no ground in reach,
   * as off the end of the pier). Returns { y, wet } (wet: it is the water); y itself if there is neither.
   */
  landAt(x, y, z) {
    const hit = this.world.castRay(new RAPIER.Ray({ x, y: y + 0.5, z }, { x: 0, y: -1, z: 0 }), 8.5, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    const g = hit ? y + 0.5 - hit.timeOfImpact : null, W = this.water;
    if (W && x > W.bounds[0] && x < W.bounds[2] && z > W.bounds[1] && z < W.bounds[3]) {
      const s = W.surface(x, z);
      if ((g == null || s > g) && s < y + 0.5) return { y: s, wet: true };
    }
    return { y: g ?? y, wet: false };
  }

  /** Each frame: the glow on what is worth picking up near you (`worth(d)` says which loose things are). */
  glowTick(dt, frame, worth) {
    const hero = this.hero; if (!hero) return;
    if (frame % 10 === 0 || !this._glowing) {
      // Which loose things are near enough to glow: looked at a few times a second; the nearest few only.
      const near = [];
      for (const d of this.dynamics) {
        const t = d.body.translation(), dist = Math.hypot(t.x - hero.pos.x, t.z - hero.pos.z);
        // (A small thing a long way off is a pixel or two, and costs as much to draw as one at your feet: D-141.)
        if (!d.gore && !d.stall && (d.half[0] < 0.95 && d.half[1] < 0.06 || Math.max(...d.half) < 0.16)) d.mesh.visible = dist < SMALL_FAR;
        if (dist < GLOW.far && d !== hero.held && !d.gore && worth(d) && !this.chests.some((c) => Math.abs(t.y - c.pos[1]) < c.h && Math.hypot(t.x - c.pos[0], t.z - c.pos[2]) < c.w / 2)) { d.glowDist = dist; near.push(d); } else if (d.glow) d.glow.visible = false;
      }
      near.sort((a, b) => a.glowDist - b.glowDist);
      for (const d of near.splice(GLOW.most)) if (d.glow) d.glow.visible = false;
      this._glowing = near;
    }
    const K = glowKit();
    this.glowT = (this.glowT || 0) + dt;
    // (All of them breathe together, so one material does for all; each fades with its distance by shrinking.)
    const breath = 0.6 + 0.4 * Math.sin(this.glowT * Math.PI * 2 * GLOW.pulse);
    K.pool.opacity = GLOW.strength * breath; K.spark.opacity = Math.min(1, GLOW.strength * 1.3) * breath;
    for (const d of this._glowing) {
      if (d.gone) continue;          // (never ask after the body of a thing that has left: see unglow())
      if (!d.glow) {
        d.glow = new THREE.Group();
        const pool = new THREE.Mesh(K.flat, K.pool), spark = new THREE.Sprite(K.spark); pool.renderOrder = 2; spark.renderOrder = 2;
        d.glowW = Math.max(GLOW.least, Math.max(d.half[0], d.half[2]) * 2 * GLOW.size);
        d.glow.add(pool, spark); this.group.add(d.glow);
      }
      const t = d.body.translation(), k = Math.min(1, Math.max(0, (GLOW.far - d.glowDist) / (GLOW.far - GLOW.near)));
      d.glow.visible = k > 0.02 && d !== hero.held && this.dynamics.includes(d);
      if (!d.glow.visible) continue;
      // (The pool lies under the thing, on whatever it rests on; the spark sits just over it.)
      const low = Math.min(d.half[0], d.half[1], d.half[2]), [pool, spark] = d.glow.children;
      d.glow.position.set(t.x, t.y, t.z);
      pool.position.y = -low + 0.012; pool.scale.setScalar(d.glowW * (0.35 + 0.65 * k));
      spark.position.y = low + GLOW.spark * 0.55; spark.scale.setScalar(GLOW.spark * k);
    }
  }

  // ---- Senses, noise and shots (step 5b, D-080; the rules are src/senses.js and src/combat.js) ----
  /** Places on the walking map that are under water deep enough to put out someone alight, and not over their head
   *  (D-091): found once for the place. */
  wetSpots() {
    if (this._wet) return this._wet;
    const out = this._wet = [], W = this.water;
    if (!W?.bounds || !this.query) return out;
    const [x0, z0, x1, z1] = W.bounds;
    for (let x = x0; x <= x1; x += 2.5) for (let z = z0; z <= z1; z += 2.5) {
      const level = W.surface(x, z), r = this.query.findClosestPoint({ x, y: level - 0.8, z }, { halfExtents: { x: 0.5, y: 1.3, z: 0.5 } });
      if (!r.success || Math.hypot(r.point.x - x, r.point.z - z) > 0.6) continue;
      const deep = level - r.point.y;
      if (deep >= 0.6 && deep <= 1.15) out.push({ x: r.point.x, y: r.point.y, z: r.point.z });
    }
    return out;
  }
  /** Where there is room to swim here, the ways out of the water, and the edges there are to go in by (src/watermap.js, D-125):
   *  worked out once for the place. Null where there is no water. */
  get waterMap() { return this.water?.bounds && this.query ? (this._waterMap ??= new WaterMap(this)) : null; }
  /** The nearest water to `p` for somebody alight, no more than `far` metres of running away, or null: a place in the
   *  shallows, or an edge to go in off ({ ux, uz }: the way off it). */
  waterNear(p, far) {
    const spots = [...this.wetSpots(), ...(this.waterMap?.brinks || [])]; if (!spots.length) return null;
    const near = spots.map((s) => [Math.hypot(s.x - p.x, s.z - p.z), s]).filter((e) => e[0] < far).sort((a, b) => a[0] - b[0]).slice(0, 3);
    for (const [, s] of near) {
      const way = this.query.computePath({ x: p.x, y: p.y, z: p.z }, s);
      if (!way?.success || !(way.path?.length > 1)) continue;
      let len = 0; for (let k = 1; k < way.path.length; k++) len += Math.hypot(way.path[k].x - way.path[k - 1].x, way.path[k].z - way.path[k - 1].z);
      const end = way.path[way.path.length - 1];
      if (len <= far && Math.hypot(end.x - s.x, end.z - s.z) < 1) return s;
    }
    return null;
  }
  /** Everyone here who can notice things: living townsfolk and creatures that are awake and on their feet. */
  watchers() { const out = []; for (const n of this.npcs) if (n.senses) out.push(n); for (const c of this.creatures) if (c.sheet.alive && !c.hurt) out.push(c); return out; }
  /** A noise of `loud` metres at `pos`, made by `by`: whoever hears it is told (onHeard). kind: 'step', 'blow', 'shot'. */
  noise(pos, loud, by, kind) {
    this.lastNoise = { kind, loud, t: this.time, by }; if (kind === 'shot') this.onBang?.(pos, loud, by);
    for (const f of this.watchers()) if (f !== by && f.onHeard && hears(f, pos, loud, this)) f.onHeard(pos, by, kind);
    // (What each of them makes of it, and whoever is asleep: src/stealth.js, D-151.)
    this.onNoise?.(pos, loud, by, kind);
  }
  /** A few of the watchers each frame (all of them about four times a second): how aware each is of the player. */
  senseTick(dt, frame) {
    const hero = this.hero, W = this._watch = (frame % 8 === 0 || !this._watch) ? this.watchers() : this._watch;
    if (!hero?.sheet?.alive || hero.gone) { for (const f of W) f.aware = 0; return; }
    for (let i = frame % 8; i < W.length; i += 8) { const f = W[i]; f.seesHero = sees(f, hero, this); f.aware = notice(f.aware || 0, f.seesHero, dt * 8, hero); }
  }
  /** What the eye mark shows: how aware the most aware watcher is (0..1), how many have fully noticed the player,
   *  and whether one of those means them harm. */
  watched() {
    let most = 0, count = 0, hostile = false, mostHostile = 0;
    for (const f of this._watch || []) {
      const a = f.sheet?.alive ? f.aware || 0 : 0, bad = f.hostile || (f.foe === this.hero && f.state !== 'flee');
      if (a > most) most = a; if (bad && a > mostHostile) mostHostile = a;
      if (a >= 1) { count++; if (bad) hostile = true; }
    }
    return { most, count, hostile, mostHostile };
  }
  /** Who can see the player this instant (for a crime): awake people in view of them, or right beside them. */
  witnesses(except = null) { const out = []; for (const n of this.npcs) if (n !== except && n.senses && !n.hostile && sees(n, this.hero, this) > 0) out.push(n); return out; }
  /**
   * What a round fired from `from` along `dir` (a unit vector) meets within the gun's range: a hanging thing swings,
   * a loose thing is knocked, and the first solid thing stops it. Returns { who, part, point, dist }: who is the
   * person or creature it stopped in (null: a wall, the ground, nothing), part where on them. `by` is not hit.
   */
  shoot(from, dir, gun, by) {
    // (A ragdoll's parts do not stop a round, D-119: what it does to a body is worked out from the body's bones, below.)
    const hit = this.world.castRay(new RAPIER.Ray(from, dir), gun.range, true, undefined, PAST_BODIES, by.collider ?? undefined, by.body ?? by.rigid ?? undefined);
    const dist = hit ? (hit.timeOfImpact ?? hit.toi) : gun.range;
    const out = { who: null, part: null, dist, point: new THREE.Vector3(from.x + dir.x * dist, from.y + dir.y * dist, from.z + dir.z * dist), swung: !!this.pokeSwinger(from, dir, dist, gun.push), knocked: false };
    // A body on the ground has no solid shape any more, so the round is tried against where its head, arms, legs and
    // trunk lie (D-086: a dead body can be shot again, and comes apart).
    // (A severed part lying in the way does not shield the body it came from: the round is followed on past it.)
    let reach = dist; const first = hit?.collider.parent();
    if (first?.isDynamic() && this.dynamics.find((d) => d.body.handle === first.handle)?.gore) {
      const on = this.world.castRay(new RAPIER.Ray(from, dir), gun.range, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, by.collider ?? undefined, by.body ?? by.rigid ?? undefined);
      reach = on ? (on.timeOfImpact ?? on.toi) : gun.range;
    }
    const lying = this.corpseAt(from, dir, reach);
    // (A lamp or a bulb in the way: it breaks, and the round goes no further. src/snuff.js, D-151.)
    const lamp = this.lampAlong?.(from, dir, Math.min(dist, lying ? lying.dist : Infinity)); if (lamp) { out.dist = lamp.dist; out.point.set(from.x + dir.x * lamp.dist, from.y + dir.y * lamp.dist, from.z + dir.z * lamp.dist); out.broke = out.lamp = true; this.onLamp(lamp.L, by, dir, 'shot'); return out; }
    if (lying && lying.dist > dist) { const f = gun.push * Math.min(4, first.mass()); first.applyImpulseAtPoint({ x: dir.x * f, y: dir.y * f + 0.3 * f, z: dir.z * f }, out.point, true); out.knocked = true; }
    if (lying) { out.who = lying.who; out.part = lying.part; out.corpse = true; out.dist = lying.dist; out.point.set(from.x + dir.x * lying.dist, from.y + dir.y * lying.dist, from.z + dir.z * lying.dist); return out; }
    // (A dog on its feet: its own shape, not the ball it is to the physics, so that its head and its legs can be hit. D-138.)
    for (const c of this.creatures) {
      if (!c.sheet.alive || c.hurt || c === by || !c.body.skeleton || !c.obj.visible) continue; const far = dist + (first && first.handle === c.rigid.handle ? 1.4 : 0), on = this.partAlong(c, DOG_AT, from, dir, far); if (!on || on.dist > far + 0.1) continue;
      out.who = c; out.dist = Math.min(on.dist, far); out.point.set(from.x + dir.x * out.dist, from.y + dir.y * out.dist, from.z + dir.z * out.dist); out.part = on.part === 'head' ? 'head' : 'body'; if (on.part !== 'head' && on.part !== 'body') out.leg = on.part; return out;
    }
    // (A bottle or a mug on a shelf in the way: it comes off the shelf and the round breaks it, D-108.)
    const good = this.goodAlong(from, dir, out.dist, 0.06);
    if (good) {
      const d = this.wakeGood(good, { x: dir.x * 2.5, y: 0.8, z: dir.z * 2.5 });
      out.dist = good.along; out.point.set(from.x + dir.x * good.along, from.y + dir.y * good.along, from.z + dir.z * good.along);
      if (d && this.breakOf(d)) { d.thrownBy = by; this.shatter(d, { x: dir.x * 2.5, y: 0.8, z: dir.z * 2.5 }); out.broke = true; } else if (d) out.knocked = true;
      return out;
    }
    const body = hit?.collider.parent();
    if (!body) return out;
    // (A round breaks what breaks: a bottle, a mug, a lantern. Anything else is knocked by it.)
    const loose = this.looseOf(body, true);
    if (loose && body.isDynamic() && this.breakOf(loose)) { loose.thrownBy = by; this.shatter(loose, { x: dir.x * 2.5, y: 0.8, z: dir.z * 2.5 }); out.broke = true; return out; }
    else if (body.isDynamic()) { const f = gun.push * Math.min(4, body.mass()); body.applyImpulseAtPoint({ x: dir.x * f, y: dir.y * f + 0.3 * f, z: dir.z * f }, out.point, true); out.knocked = true; return out; }
    const h = body.handle;
    for (const n of this.npcs) if (n.body.handle === h && n !== by) {
      // (How far to their own right of their middle it landed says body or arm, and which leg.)
      const p = n.obj.position, side = (out.point.x - p.x) * -Math.cos(n.yaw) + (out.point.z - p.z) * Math.sin(n.yaw);
      out.who = n; out.part = n.swim?.low ? (out.point.y - p.y > 0.02 ? 'head' : 'body') : partAt(out.point.y - p.y, 1.75 * n.scale, side); return out;
    }
    for (const c of this.creatures) if (c.rigid?.handle === h && c !== by) { out.who = c; out.part = 'body'; return out; }
    return out;
  }

  /** The dead body, and the part of it, that a line from `from` along `dir` passes through within `reach`: { who, part, dist } or null. */
  corpseAt(from, dir, reach) {
    let best = null, bestK = 1;
    for (const n of this.npcs) {
      if (!(n.state === 'dead' || (n.state === 'down' && (n.bleed || n.hurt))) || !n.obj?.visible) continue;      // (or lying alive with a leg off)
      const o = n.obj.position; if ((o.x - from.x) * dir.x + (o.z - from.z) * dir.z < -2) continue;                // behind the gun
      const on = this.partAlong(n, CORPSE, from, dir, reach); if (on && on.off < bestK) { bestK = on.off; best = { who: n, part: on.part, dist: on.dist }; }
    }
    for (const c of this.creatures) {
      if (!(c.state === 'dead' || c.hurt) || !c.limpNow || !c.obj.visible) continue; const o = c.obj.position; if ((o.x - from.x) * dir.x + (o.z - from.z) * dir.z < -2) continue;
      const on = this.partAlong(c, DOG_AT, from, dir, reach); if (on && on.off < bestK) { bestK = on.off; best = { who: c, part: on.part, dist: on.dist }; }
    }
    return best;
  }
  /** The part of somebody a line passes nearest the middle of, of those in `table` (CORPSE, DOG_AT): { part, dist, off } (off: 0 the middle .. 1 its edge), or null. */
  partAlong(n, table, from, dir, reach) {
    let best = null, bestK = 1;
    const B = (n._corpse ??= (() => { const m = {}; n.obj.traverse((b) => { if (b.isBone) m[b.name] = b; }); return m; })());
    for (const [name, part, r] of table) {
      const b = B[name]; if (!b || b.scale.x < 0.01) continue;                                                   // (no such bone, or that part is gone)
      // The middle of the part: half way from this joint to the next one down (the head: a hand's width past the neck).
      const kid = b.children.find((c) => c.isBone && c.scale.x > 0.01), e = b.matrixWorld.elements; let x = e[12], y = e[13], z = e[14];
      if (kid && name !== 'Head') { const k = kid.matrixWorld.elements; x = (x + k[12]) / 2; y = (y + k[13]) / 2; z = (z + k[14]) / 2; }
      else if (name === 'Head' && b.parent?.isBone) { const k = b.parent.matrixWorld.elements, l = Math.hypot(x - k[12], y - k[13], z - k[14]) || 1; x += (x - k[12]) / l * 0.09; y += (y - k[13]) / l * 0.09; z += (z - k[14]) / l * 0.09; }
      // (A part lying on the ground is passed a hand's width before the round meets the ground under it: that still counts.)
      const t = (x - from.x) * dir.x + (y - from.y) * dir.y + (z - from.z) * dir.z; if (t < 0.3 || t > reach + r * 1.5) continue;
      const off = Math.hypot(x - from.x - dir.x * t, y - from.y - dir.y * t, z - from.z - dir.z * t) / (r * (n.scale || 1));
      if (off < bestK) { bestK = off; best = { part, dist: t, off }; }
    }
    return best;
  }
  /** The first still thing a line from `from` along `dir` meets within `reach` (a wall, a door, furniture, the ground): { point, normal, dist } or null. */
  wallAt(from, dir, reach) {
    const hit = this.world.castRayAndGetNormal(new RAPIER.Ray(from, dir), reach, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    if (!hit) return null;
    const t = hit.timeOfImpact ?? hit.toi;
    return { point: { x: from.x + dir.x * t, y: from.y + dir.y * t, z: from.z + dir.z * t }, normal: hit.normal, dist: t };
  }

  throwCrate(from, dir) {
    if (this.thrown >= LIMITS.thrownCrates || this.full) return false;
    const d = this.crate(`thrown-${this.thrown++}`, [from.x + dir.x, from.y + dir.y, from.z + dir.z], 0.45, { thrown: true });
    d.body.setLinvel({ x: dir.x * 9, y: dir.y * 9 + 1.5, z: dir.z * 9 }, true);
    d.body.setAngvel({ x: 2, y: 1, z: 3 }, true);
    return true;
  }

  /** Call once after all static geometry is placed: merges the picture and bakes the navigation mesh. */
  finalize({ cs = 0.3, ch = 0.15, agentRadius = NPC_CFG.radius, maxAgents = 128 } = {}) {
    const tb = performance.now();
    if (this._visual.length) {
      const geo = mergeGeometries(this._visual, false);
      this.staticMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
      this.staticMesh.receiveShadow = true;
      this.group.add(this.staticMesh);
      this._visual.forEach((g) => g.dispose());
    }
    this._buildGoods();
    if (this._statics.children.length) {
      this.baked = bake(this._statics);
      this.baked.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
      this.group.add(this.baked);
      this._statics = null;
    }
    const t0 = performance.now();
    this.bakeMs = t0 - tb;
    const navGeo = mergeGeometries(this._nav, false);
    const navSource = new THREE.Mesh(navGeo);
    navSource.updateMatrixWorld(true);
    const res = threeToSoloNavMesh([navSource], {
      cs, ch,
      walkableRadius: Math.ceil(agentRadius / cs),
      walkableHeight: Math.ceil(NPC_CFG.height / ch),
      walkableClimb: Math.ceil(0.3 / ch),
      walkableSlopeAngle: 50, maxEdgeLen: 60, minRegionArea: 4, mergeRegionArea: 20,
      detailSampleDist: 6, detailSampleMaxError: 1,
    });
    navGeo.dispose(); this._nav.forEach((g) => g.dispose()); this._nav = null; this._visual = null;
    if (!res.success) throw new Error('Navigation mesh failed: ' + res.error);
    this.navMesh = res.navMesh;
    this.query = new NavMeshQuery(this.navMesh);
    this.crowd = new Crowd(this.navMesh, { maxAgents, maxAgentRadius: 0.5 });
    this.navMs = performance.now() - t0;

    this.blobs = new THREE.InstancedMesh(blobGeo, blobMat, maxAgents);
    this.blobs.count = 0; this.blobs.frustumCulled = false; this.blobs.renderOrder = 1;
    this.group.add(this.blobs);
    this.world.step();   // builds the query structures so the first character-controller move sees every collider
  }

  /** Nearest point a person can stand on. */
  onNav(x, y, z) {
    const r = this.query.findClosestPoint({ x, y, z }, { halfExtents: { x: 2, y: 1.2, z: 2 } });
    return r.success ? r.point : { x, y, z };
  }

  addSpot(type, pos, yaw, { approach = pos, ...extra } = {}) {
    const p = this.onNav(approach[0], approach[1], approach[2]);
    const spot = { ...extra, type, seat: new THREE.Vector3(pos[0], pos[1], pos[2]), approach: new THREE.Vector3(p.x, p.y, p.z), yaw, claimedBy: null };
    this.spots.push(spot);
    if (spot.name) this.named[spot.name] = spot;
    return spot;
  }

  freeSpot(not, types) {
    // (A place one of the six is in or about to need is not free: src/routines.js. Beds are for their owners and
    // for you: nobody wanders into one, so the pub's spare bed is always there to sleep in.)
    // (Nor is a place in a room that is somebody's own at every hour: customers sat down at Amos's table in his back room, and cooked on his stove. D-156. A head count fills everywhere.)
    const own = this.allOut ? [] : (this.private || []).filter((z) => !z.open), theirs = (s) => own.some((z) => z.inside(s.approach.x, s.approach.y, s.approach.z));
    const free = this.spots.filter((s) => !s.claimedBy && !s.owner && !s.reserved && s !== not && !theirs(s) && (types ? types.includes(s.type) : s.type !== 'sleep'));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  /** Everyone here who can be hit and can hit, apart from the player: townsfolk and creatures (src/combat.js). */
  fighters() { return this._fighters = [...this.npcs, ...this.creatures]; }

  /** Put a creature in this place, at home at `home` [x, y, z] (src/creature.js). */
  addCreature(kind, home, opts) { const c = new Creature(kind, this, home, opts); this.creatures.push(c); return c; }
  removeCreatures() { for (const c of this.creatures) c.dispose(this); this.creatures.length = 0; }

  removeNpcs() {
    for (const n of this.npcs) n.dispose(this);
    this.npcs.length = 0;
    for (const s of this.spots) if (s.claimedBy !== this.hero) s.claimedBy = null;
  }
  /** Take one person out of this place (gone through a door). */
  removeNpc(n) {
    const i = this.npcs.indexOf(n); if (i < 0) return;
    this.npcs.splice(i, 1);
    if (n.spot?.claimedBy === n) n.spot.claimedBy = null;
    n.dispose(this);
  }

  // --- Everyone without a written routine (D-071): simple days. `fillers` (set by the place) says who they are
  // (list), between which hours each is out and about here (hours), and which door each goes home through (door).
  /** Put the place's ordinary people in it for `count` on the menu's setting: those who are out at this hour. */
  setFillers(count, all = false) {
    // (The gunman is nobody's neighbour: he stays through a change of crowd, and goes only for a head count.)
    for (const n of [...this.npcs]) if (!n.person && (all || !n.gunman)) this.removeNpc(n);
    this.fillerList = this.fillers ? this.fillers.list(count, all) : []; this.allOut = all;
    // (`all`: a head count for the benchmark and for tests: everyone is out whatever the hour, the six are away.)
    // (Whoever was killed stays dead: their place in the town is not filled again. A head count ignores this.)
    if (!all && this.deadFillers?.size) this.fillerList = this.fillerList.filter((i) => !this.deadFillers.has(i));
    // (Nor is someone who lies knocked out somewhere given a second body, D-119: src/bodies.js keeps who.)
    for (const i of this.fillerList) if (all || (this.fillerOut(i, clock.hour) && !this.outFillers?.has(i))) this.npcs.push(new NPC(i, this));
  }
  fillerOut(i, hour) { const [from, to] = this.fillers.hours(i); return from <= to ? hour >= from && hour < to : hour >= from || hour < to; }
  /** A few times a second: send home whoever's day is over, and bring out whoever's has begun, through their door. */
  tickFillers() {
    if (!this.fillers || clock.held != null || this.allOut) return;
    const hour = clock.hour, here = new Map();
    for (const n of this.npcs) if (!n.person && !n.gunman) here.set(n.index, n);
    let made = 0;
    for (const i of this.fillerList) {
      // (Gone home wet: they are out again once they have changed, D-125.)
      if (this.changing?.has(i)) { const left = this.changing.get(i) - 0.5 / clock.secondsPerMinute; if (left > 0) this.changing.set(i, left); else this.changing.delete(i); if (left > 0 && !here.has(i)) continue; }
      const out = this.fillerOut(i, hour), n = here.get(i);
      if (out && !n && made < 1 && !this.outFillers?.has(i)) { const d = this.fillers.door(i); this.npcs.push(new NPC(i, this, { at: d })); made++; }   // one a tick: no hitch
      else if (!out && n && !n.leaving && n.canBeSent()) n.goHome(this.fillers.door(i));
    }
  }


  /** Whether a straight line from one point to another is clear of anything solid that stands still (walls,
   *  buildings, furniture). People and loose objects don't block it. The start of senses (phase 1, system 5). */
  lineOfSight(from, to) {
    const d = { x: to[0] - from[0], y: to[1] - from[1], z: to[2] - from[2] }, len = Math.hypot(d.x, d.y, d.z);
    if (len < 1e-3) return true;
    const ray = new RAPIER.Ray({ x: from[0], y: from[1], z: from[2] }, { x: d.x / len, y: d.y / len, z: d.z / len });
    const hit = this.world.castRay(ray, len - 0.05, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    return !hit;
  }

  /** Keeps a motionless crowd agent on the player so people walk around them instead of into them. */
  avoid(x, y, z) {
    // (Every frame, standing still too: people who bump into your place in the crowd shove it, and putting it back
    // where you stand is what holds it there. D-101 tried it only after a move, and a runner was held up by it.)
    const p = this.onNav(x, y, z);
    if (!this.playerAgent) {
      this.playerAgent = this.crowd.addAgent(p, { radius: 0.45, height: 1.75, maxAcceleration: 0, maxSpeed: 0, collisionQueryRange: 0.1, separationWeight: 0 });
    } else if (Math.hypot(p.x - x, p.z - z) < 1) this.playerAgent.teleport(p);
  }

  update(dt, camera, frustum, frame, lod) {
    this.time += dt;
    for (const f of this.tickers) f(dt, this.time, camera);
    prof.mark('scene');
    this.crowd.update(dt);
    prof.mark('crowd');
    if (this.fell.length) this.fellTick();
    if ((this._fillT = (this._fillT || 0) + dt) > 0.5) { this.errandTick(); this.spillTick(this._fillT); this._fillT = 0; this.tickFillers(); }
    prof.mark('people');
    this.flyingTick(dt);      // (thrown things reaching people: combat, D-100)
    prof.mark('combat');
    this.senseTick(dt, frame);
    prof.mark('senses');
    // (Each by themselves: a mistake over one of them is not everybody's. D-150.)
    for (let i = this.npcs.length - 1; i >= 0; i--) { const n = this.npcs[i]; try { n.update(dt, this); n.wrong = 0; } catch (e) { this.wentWrong(n, e); } if (n.left) this.removeNpc(n); }
    for (let i = 0; i < this.creatures.length; i++) try { this.creatures[i].update(dt, this, this.hero); } catch (e) { this.onWrong?.('a creature', e); }
    prof.mark('people');
    let animated = 0;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      try { if (n.animate(dt, camera, frustum, frame, lod)) animated++; } catch (e) { this.onWrong?.('how somebody moves', e); }
      if (n.stepped) { n.stepped = false; this.onStep?.(n); }       // a foot of theirs has come down near you (npc.js stepTick)
      // (Nobody in the water or on a ladder has a shadow on the ground under them.)
      const under = n.hurt?.at || n.obj.position; _m.makeTranslation(under.x, (n.swim && n.swim.phase !== 'ashore') || (n.limpNow && n.rag?.inSea) ? -90 : n.obj.position.y + 0.04, under.z);
      this.blobs.setMatrixAt(i, _m);
    }
    // Creatures get the same soft shadow under them (a dead one keeps it).
    for (let i = 0; i < this.creatures.length; i++) {
      const c = this.creatures[i], p = c.limpNow ? _fp.setFromMatrixPosition((c._mid ??= c.obj.getObjectByName('spine_03') || c.obj).matrixWorld).setY(c.obj.position.y) : c.obj.position;      // (lying: under the middle of it)
      _m.makeTranslation(p.x, p.y + 0.04, p.z);
      this.blobs.setMatrixAt(this.npcs.length + i, _m);
    }
    this.blobs.count = this.npcs.length + this.creatures.length;
    this.blobs.instanceMatrix.needsUpdate = true;
    this.animated = animated;
    prof.mark('anim');

    this.acc = Math.min(this.acc + dt, STEP * 3);   // never more than 3 physics steps in one frame
    if (this.rags.size) this.ragBefore(dt);         // (limp bodies: joints kept inside their limits, the living on the ground)
    for (let n = Math.floor(this.acc / STEP + 1e-6); n > 0; n--) { if (this.moving.size) this.easeBodies(n); this.world.step(); this.acc = Math.max(0, this.acc - STEP); }
    if (this.rags.size) this.ragAfter(dt);          // (their bones turned to where the physics has them)
    let broke = null;
    for (const d of this.dynamics) {
      if (d.body.isSleeping()) continue;
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z);
      d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (t.y < -20) { d.body.setTranslation({ x: 0, y: 2, z: 0 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      if (this.water) this.inWater(d, t, dt);
      // The knock of a crate coming down, and the wet slap of a severed part (D-085): heard when a thing loses most of
      // its speed between two frames. Not what is in your hands, which is moved by them.
      const v = d.body.linvel(), sp = Math.hypot(v.x, v.y, v.z), was = d.spWas ?? sp, lost = was - sp; d.spWas = sp;
      // A thing that breaks, jolted hard enough, breaks (D-091): on whoever it reached, if it was thrown at them
      // (their solid body stops it a moment before flyingTick would look).
      const B = d.breaks === undefined ? this.breakOf(d) : d.breaks;
      if (B) {
        // (How much its movement changed in this one frame, whichever way: a thrown thing that lands at a shallow
        // angle loses little speed but is stopped falling all at once.)
        const jolt = Math.hypot(v.x - (d.vx ?? v.x), v.y - (d.vy ?? v.y), v.z - (d.vz ?? v.z)); d.vx = v.x; d.vy = v.y; d.vz = v.z;
        if (jolt > B.lose * (d.flying ? 1 : SHARDS.unthrown) && d !== this.hero?.held) {
          const f = d.flying ? this.flyingOn(d, t) : null;
          if (f) this.thrownBlow(d, f, t, was);
          (broke ??= []).push([d, { x: v.x, y: v.y, z: v.z }, f]);
          continue;
        }
      }
      if (this.onSound) {
        if (lost > THUD.least && this.time > THUD.settled && d !== this.hero?.held && this.time - (d.thudAt ?? -9) > THUD.wait && (d.gore || (d.wood ??= /^(crate|thrown)/.test(d.id) || (d.drops = dropSound(kindOf(d.id))) || false))) {
          d.thudAt = this.time;
          if (d.gore) this.onSound('splat', t, Math.min(1, 0.35 + lost / 8), 20);
          else if (d.drops) this.onSound(d.drops, t, Math.min(1, 0.4 + lost / 5), 26);
          else this.onSound(lost > THUD.hard ? 'boxFall' : 'boxThud', t, Math.min(1, 0.4 + lost / (lost > THUD.hard ? 9 : 5)), 28);
        }
      }
    }
    if (broke) for (const [d, v, f] of broke) this.shatter(d, v, f);
    this.goodsTick();
    duckTick(this, dt);
    updateSwingers(this.swingers, dt, this.time, { outside: !!this.env?.daylight, player: this.swingPlayer, people: this.npcs, dynamics: this.dynamics, heard: this.onSound ? (k, at, v) => this.onSound(k, at, v, 18) : null });
    prof.mark('physics');
  }

  /** A loose thing in the sea (D-061): a splash going in; crates float and bob, the rest sink slowly to the sea bed. */
  inWater(d, t, dt) {
    if (t.y > this.water.level + 0.5) { d.wet = false; return; }
    const level = this.water.surface(t.x, t.z);
    if (t.y >= level) { d.wet = false; return; }
    const v = d.body.linvel();
    if (!d.wet) { d.wet = true; if (v.y < -1.5) this.splash?.(t.x, t.z, Math.min(1, Math.max(...d.half) * 1.5 + -v.y / 25), v.y < -4); }
    d.floats ??= /^(crate|thrown)/.test(d.id);
    if (d.floats) {
      const under = Math.max(0, Math.min(1, (level - t.y + d.half[1] * 0.4) * 3));          // how far under it is
      d.body.setLinvel({ x: v.x * (1 - dt * 1.5), y: v.y * (1 - dt * 4) + under * 9.81 * 2.2 * dt, z: v.z * (1 - dt * 1.5) }, true);
    } else d.body.setLinvel({ x: v.x * (1 - dt * 3), y: Math.max(v.y, -1.2), z: v.z * (1 - dt * 3) }, true);
  }

  dynamicState() {
    const r = (n) => Math.round(n * 1000) / 1000;
    // (A job's crates are the job's to put back, src/job.js; a stall's goods the stall's, src/owners.js; severed parts are not kept.)
    // (Nor is a crate somebody dropped: it is picked up again while you are away, D-120.)
    return this.dynamics.filter((d) => !d.job && !d.gore && !d.stall && d.spill === undefined).map((d) => {
      const t = d.body.translation(), q = d.body.rotation();
      // (free: it was somebody's and you made off with it, D-092: it is not theirs to steal from them twice.)
      return { id: d.id, p: [r(t.x), r(t.y), r(t.z)], q: [r(q.x), r(q.y), r(q.z), r(q.w)], thrown: d.thrown || undefined, c: d.color, dropped: d.dropped || undefined, free: d.free || undefined, m: d.marks || undefined, del: d.delivered || undefined };
    }).concat([...(this.taken || [])].map((id) => (this.brokenAt?.has(id) ? { id, gone: true, broke: this.brokenAt.get(id) } : { id, gone: true })));
  }

  /** `list`: what `dynamicState` wrote. A thing that was broken REPLACED.days game days ago or more is not taken
   *  away again: it has been replaced while you were elsewhere (this is only ever done as a place is built). */
  applyDynamicState(list) {
    if (!list) return;
    const byId = new Map(this.dynamics.map((d) => [d.id, d])), now = this.now?.() ?? 0;
    const goods = new Map((this.goods || []).map((g) => [g.id, g]));
    for (const s of list) {
      let d = byId.get(s.id);
      // (A shelf thing that was knocked off: off its shelf again, where it lay; broken: gone, until it is replaced.)
      const g = goods.get(s.id);
      if (g && !d) {
        if (s.gone) { if (s.broke != null && now - s.broke >= REPLACED.days * 1440) { this.replaced = (this.replaced || 0) + 1; continue; } g.awake = true; this._hideGood(g); (this.taken ??= new Set()).add(s.id); if (s.broke != null) (this.brokenAt ??= new Map()).set(s.id, s.broke); continue; }
        d = this.wakeGood(g); if (!d) continue;
      }
      if (s.gone && s.broke != null) { if (now - s.broke >= REPLACED.days * 1440) { this.replaced = (this.replaced || 0) + 1; continue; } (this.brokenAt ??= new Map()).set(s.id, s.broke); }
      if (s.gone) { if (d) this.take(d); else (this.taken ??= new Set()).add(s.id); continue; }
      if (!d && s.dropped) d = this.drop(s.dropped, s.p, s.id);
      if (!d && s.thrown) { d = this.crate(s.id, s.p, 0.45, { thrown: true, color: s.c }); this.thrown++; }
      if (!d) continue;
      if (s.free) { d.free = true; d.owner = null; }
      if (s.del) d.delivered = true;                               // (carried up for Junie and counted, D-125)
      if (s.m) d.marks = s.m;                                      // (stolen stays stolen while it lies about, D-119)
      d.body.setTranslation({ x: s.p[0], y: s.p[1], z: s.p[2] }, true);
      d.body.setRotation({ x: s.q[0], y: s.q[1], z: s.q[2], w: s.q[3] }, true);
      d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); d.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      d.mesh.position.set(s.p[0], s.p[1], s.p[2]);
      d.mesh.quaternion.set(s.q[0], s.q[1], s.q[2], s.q[3]);
    }
  }

  dispose() {
    this.removeNpcs(); this.removeCreatures();
    this.staticMesh?.geometry.dispose();
    this.staticMesh?.material.dispose();
    this.baked?.traverse((o) => o.isMesh && o.geometry.dispose());   // materials are shared by every area, kept
    // Everything else this place put on the graphics card: boats, loose tableware, signs. Shared shapes (people,
    // heads, props) are freed too and simply go back up when the next place draws them, so the card only ever
    // holds the place the player is in (tools/audit.mjs checks nothing is left behind).
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const f of this.onDispose) f();
    this.blobs?.dispose();
    this.crowd?.destroy(); this.query?.destroy(); this.navMesh?.destroy();
    this.world.free();
  }
}
