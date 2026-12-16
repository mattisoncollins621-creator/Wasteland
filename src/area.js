// One loaded place: its picture, its own physics world, its navigation mesh and its people.
// Only one Area exists at a time - walking through a door throws the old one away and builds the next.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { NavMeshQuery, Crowd } from 'recast-navigation';
import { threeToSoloNavMesh } from '@recast-navigation/three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { model } from './assets.js';
import { bake, texture } from './models/kit.js';
import { NPC as NPC_CFG, LIMITS } from './config.js';

const STEP = 1 / 60;
const crateGeo = new THREE.BoxGeometry(1, 1, 1);
let crateMats = null;   // the crate picture (Matt's Gemini crate side) in three slightly different shades
const crateMat = (i) => (crateMats ??= [0xffffff, 0xd8cfc2, 0xf0e2c8].map((c) => new THREE.MeshLambertMaterial({ color: c, map: texture('crate_side.jpg') })))[i];
const blobGeo = new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

export class Area {
  constructor(id, label) {
    this.id = id; this.label = label;
    this.group = new THREE.Group();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = STEP;
    this.fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this._visual = []; this._nav = []; this._statics = new THREE.Group();
    this.dynamics = []; this.doors = []; this.spots = []; this.npcs = [];
    this.acc = 0; this.thrown = 0; this.navMs = 0;
    this.time = 0; this.tickers = []; this.onDispose = [];   // per-frame updates (water, boats) and extra clean-up
    this.env = { bg: 0xaab7b0, fogNear: 30, fogFar: 110, hemi: 1.0, sun: 1.6 };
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

  /** A kit model placed in the world. Its bounding box becomes the collider and a navigation obstacle. */
  model(kit, name, pos, { rotY = 0, collide = true, nav = true, pad = 0, scale = 1 } = {}) {
    const { obj } = model(kit, name);
    obj.scale.setScalar(scale);
    obj.position.set(pos[0], pos[1], pos[2]);
    obj.rotation.y = rotY;
    obj.updateMatrixWorld(true);
    this.group.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    if (collide || nav) {
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      this.box([size.x + pad, size.y, size.z + pad], [c.x, c.y, c.z], { visible: false, collide, nav });
    }
    return { obj, box };
  }

  /** A textured piece built in code or loaded (a building, a tree, a patch of ground). Everything placed this way is
   *  merged at finalize into one mesh per material. collider: 'bounds' (its bounding box), 'none', or
   *  [w, h, d] (a box that size centred under it, e.g. a tree trunk). */
  place(obj, pos, { rotY = 0, scale = 1, collider = 'bounds', nav = true, pad = 0 } = {}) {
    obj.position.set(pos[0], pos[1], pos[2]);
    obj.rotation.y = rotY;
    obj.scale.setScalar(scale);
    obj.updateMatrixWorld(true);
    this._statics.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    if (collider === 'bounds') {
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      this.box([size.x + pad, size.y, size.z + pad], [c.x, c.y, c.z], { visible: false, nav });
    } else if (Array.isArray(collider)) {
      const [w, h, d] = collider;
      this.box([w, h, d], [pos[0], pos[1] + h / 2, pos[2]], { visible: false, rotY, nav });
    }
    return box;
  }

  _addDynamic(id, mesh, half, pos, { density = 1, thrown = false, color = 0 } = {}) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2]).setCanSleep(true));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(half[0], half[1], half[2]).setDensity(density).setFriction(0.8).setRestitution(0.05), body);
    mesh.position.set(pos[0], pos[1], pos[2]);
    this.group.add(mesh);
    const d = { id, body, mesh, half, thrown, color };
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

  /** A loose kit model (plate, bowl, book...). The collider is the model's bounding box. */
  clutter(id, kit, name, pos) {
    const { obj, box } = model(kit, name);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    obj.position.sub(c);                 // centre the model on the body origin
    const holder = new THREE.Group(); holder.add(obj);
    const half = [Math.max(size.x / 2, 0.03), Math.max(size.y / 2, 0.03), Math.max(size.z / 2, 0.03)];
    return this._addDynamic(id, holder, half, [pos[0], pos[1] + half[1], pos[2]], { density: 0.6 });
  }

  throwCrate(from, dir) {
    if (this.thrown >= LIMITS.thrownCrates) return false;
    const d = this.crate(`thrown-${this.thrown++}`, [from.x + dir.x, from.y + dir.y, from.z + dir.z], 0.45, { thrown: true });
    d.body.setLinvel({ x: dir.x * 9, y: dir.y * 9 + 1.5, z: dir.z * 9 }, true);
    d.body.setAngvel({ x: 2, y: 1, z: 3 }, true);
    return true;
  }

  /** Call once after all static geometry is placed: merges the picture and bakes the navigation mesh. */
  finalize({ cs = 0.3, ch = 0.15, agentRadius = NPC_CFG.radius, maxAgents = 128 } = {}) {
    if (this._visual.length) {
      const geo = mergeGeometries(this._visual, false);
      this.staticMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
      this.staticMesh.receiveShadow = true;
      this.group.add(this.staticMesh);
      this._visual.forEach((g) => g.dispose());
    }
    if (this._statics.children.length) {
      this.baked = bake(this._statics);
      this.baked.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
      this.group.add(this.baked);
      this._statics = null;
    }
    const t0 = performance.now();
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
    return spot;
  }

  freeSpot(not, types) {
    const free = this.spots.filter((s) => !s.claimedBy && s !== not && (!types || types.includes(s.type)));
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  removeNpcs() {
    for (const n of this.npcs) n.dispose(this);
    this.npcs.length = 0;
    for (const s of this.spots) s.claimedBy = null;
  }

  /** Keeps a motionless crowd agent on the player so people walk around them instead of into them. */
  avoid(x, y, z) {
    const p = this.onNav(x, y, z);
    if (!this.playerAgent) {
      this.playerAgent = this.crowd.addAgent(p, { radius: 0.45, height: 1.75, maxAcceleration: 0, maxSpeed: 0, collisionQueryRange: 0.1, separationWeight: 0 });
    } else if (Math.hypot(p.x - x, p.z - z) < 1) this.playerAgent.teleport(p);
  }

  update(dt, camera, frustum, frame, lod) {
    this.time += dt;
    for (const f of this.tickers) f(dt, this.time, camera);
    this.crowd.update(dt);
    let animated = 0;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      n.update(dt, this);
      if (n.animate(dt, camera, frustum, frame, lod)) animated++;
      _m.makeTranslation(n.obj.position.x, n.obj.position.y + 0.04, n.obj.position.z);
      this.blobs.setMatrixAt(i, _m);
    }
    this.blobs.count = this.npcs.length;
    this.blobs.instanceMatrix.needsUpdate = true;
    this.animated = animated;

    this.acc = Math.min(this.acc + dt, STEP * 3);   // never more than 3 physics steps in one frame
    while (this.acc >= STEP) { this.world.step(); this.acc -= STEP; }
    for (const d of this.dynamics) {
      if (d.body.isSleeping()) continue;
      const t = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z);
      d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (t.y < -20) { d.body.setTranslation({ x: 0, y: 2, z: 0 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  dynamicState() {
    const r = (n) => Math.round(n * 1000) / 1000;
    return this.dynamics.map((d) => {
      const t = d.body.translation(), q = d.body.rotation();
      return { id: d.id, p: [r(t.x), r(t.y), r(t.z)], q: [r(q.x), r(q.y), r(q.z), r(q.w)], thrown: d.thrown || undefined, c: d.color };
    });
  }

  applyDynamicState(list) {
    if (!list) return;
    const byId = new Map(this.dynamics.map((d) => [d.id, d]));
    for (const s of list) {
      let d = byId.get(s.id);
      if (!d && s.thrown) { d = this.crate(s.id, s.p, 0.45, { thrown: true, color: s.c }); this.thrown++; }
      if (!d) continue;
      d.body.setTranslation({ x: s.p[0], y: s.p[1], z: s.p[2] }, true);
      d.body.setRotation({ x: s.q[0], y: s.q[1], z: s.q[2], w: s.q[3] }, true);
      d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); d.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      d.mesh.position.set(s.p[0], s.p[1], s.p[2]);
      d.mesh.quaternion.set(s.q[0], s.q[1], s.q[2], s.q[3]);
    }
  }

  dispose() {
    this.removeNpcs();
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
