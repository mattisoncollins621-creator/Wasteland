// Model preview page (dev only): shows one model under the game's lighting so it can be approved before it goes in.
//   npm run dev, then open /preview.html?model=pub            buildings and props built in code
//                         /preview.html?model=crate
//                         /preview.html?model=shape&file=tmp_head.glb      any model as a plain grey shape
//                         /preview.html?model=char&file=fisher.glb&clip=Walk_Loop&t=0.4   one character file, animated
// Camera: angle (degrees around), height, dist, look (height looked at), fov. person=0 hides the 1.75 m scale block.
// tools/render-preview.mjs drives this page headlessly to make preview images.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makePub } from './models/pub.js';
import { makeCrate } from './models/crate.js';
import { makeStore } from './models/store.js';
import { makeHouse } from './models/house.js';
import { makeVisitorCenter } from './models/visitor.js';
import { makeTidalPlant } from './models/tidal.js';
import { loadProps, prop } from './props.js';
import * as F from './models/furniture.js';
import { makeRowboat, makeWorkBoat } from './models/boats.js';
import * as S from './models/street.js';
import { stats, box, lambert } from './models/kit.js';
import { CATALOG, makePart } from './models/catalog.js';
import { paintWith } from './base.js';
import { loadCharacters, loadAnimations, makeCharacter, headNames, headInfo, womensWalk, clips as peopleClips } from './assets.js';
import { loadHands, makeHand, HAND_POSES, gripAlong } from './hands.js';

const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) ? +q.get(k) : d);
let rig = null;
const models = {
  // A row of people as the game makes them (random heads and shape tweaks): ?model=lineup&n=6&first=0
  // Every head in the library, untweaked: ?model=lineup&heads=1   (one of them: &only=<head name>)
  // Everyone posed: &clip=Walk_Loop&t=0.3
  lineup: async () => {
    await loadCharacters();
    const g = new THREE.Group(), first = num('first', 0);
    const list = q.get('heads') ? headNames().filter((h) => !q.get('only') || q.get('only').split(',').includes(h)) : null;
    const n = list ? list.length : num('n', 6);
    for (let i = 0; i < n; i++) {
      const { obj } = list ? makeCharacter(first, { head: list[i], plain: true, hair: q.get('hair') || undefined, extras: q.get('extras') ? q.get('extras').split(',') : undefined, face: q.get('face') ? q.get('face').split(',').map(Number) : undefined, build: q.get('build') || undefined }) : makeCharacter(first + i * num('step', 1), { drawnBuild: !!q.get('drawn'), build: q.get('build') || undefined, extras: q.get('extras') ? q.get('extras').split(',') : undefined, face: q.get('face') ? q.get('face').split(',').map(Number) : undefined, head: q.get('head') || undefined, step: num('step', 1), skin: num('skin', 0), height: num('height_cm', 0) });
      obj.position.x = (i - (n - 1) / 2) * num('gap', 0.75);
      if (q.get('marks')) {            // dots on the head's marks: eyes red, nose green, mouth blue, chin yellow
        const made = obj.getObjectByName('head'), info = headInfo(list ? list[i] : made.userData.headName), m = info.marks, f = info.fit;
        const dot = (x, y, z, c) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: c })); d.position.set(x, y, z); made.parent.add(d); };
        dot(m.eyeX, m.eye, f.eyeZ + 0.004, 0xff2020); dot(-m.eyeX, m.eye, f.eyeZ + 0.004, 0xff2020); dot(0, m.nose, f.noseZ + 0.003, 0x20ff20);
        dot(0, m.mouth, f.noseZ - 0.012, 0x3060ff); dot(0, m.chin, f.noseZ - 0.02, 0xffff20); dot(f.earX, f.earY, f.earZ, 0xff20ff); dot(-f.earX, f.earY, f.earZ, 0xff20ff);
      }
      obj.rotation.y = num('turn', 0) * Math.PI / 180;            // each person turned on the spot (side and back views of a row)
      if (q.get('clip') !== 'none') { const m = new THREE.AnimationMixer(obj); m.clipAction(peopleClips[q.get('clip') || 'Idle_Loop']).play(); m.setTime(num('t', 0.2)); }   // clip=none: the rest pose
      g.add(obj);
    }
    return g;
  },
  // Any model file as a plain grey shape, centred, feet on the ground: ?model=shape&file=<name in assets/characters/>
  shape: async () => {
    const g = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'assets/characters/' + q.get('file'));
    g.scene.traverse((o) => { if (o.isMesh) o.material = lambert({ color: 0xb8b2a6 }); });
    const b = new THREE.Box3().setFromObject(g.scene), c = b.getCenter(new THREE.Vector3());
    g.scene.position.set(-c.x, -b.min.y, -c.z);       // centred, feet on the ground
    return g.scene;
  },
  // Models from a kit folder in a row, with two people for scale; &mute=1 recolours them towards a weathered palette.
  // ?model=props&dir=lab&files=Rock_3:1.5,Wheat:1   (name:scale, files in assets/kits/<dir>/<name>.glb)
  props: async () => {
    const g = new THREE.Group(), L = new GLTFLoader(), B = import.meta.env.BASE_URL + 'assets/kits/' + (q.get('dir') || 'lab') + '/';
    const list = (q.get('files') || '').split(',').filter(Boolean).map((f) => f.split(':'));
    const loaded = await Promise.all(list.map(([f]) => L.loadAsync(B + f + '.glb')));
    let x = 0;
    loaded.forEach((gl, i) => {
      const o = gl.scene; o.scale.setScalar(+(list[i][1] || 1));
      o.traverse((m) => {
        if (!m.isMesh) return;
        const old = Array.isArray(m.material) ? m.material : [m.material];
        const mats = old.map((om) => {
          const c = om.color ? om.color.clone() : new THREE.Color(1, 1, 1);
          if (q.get('mute')) {     // dusty and weathered: less saturated, a little darker, nudged towards olive brown
            const hsl = {}; c.getHSL(hsl);
            c.setHSL(hsl.h + (hsl.h > 0.15 && hsl.h < 0.45 ? -0.03 : 0), hsl.s * 0.5, hsl.l * 0.85 + 0.03);
            c.lerp(new THREE.Color(0x6b5a44), 0.18);
          }
          return lambert({ color: c, map: om.map || null });
        });
        m.material = Array.isArray(m.material) ? mats : mats[0];
      });
      const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3());
      o.position.set(x + sz.x / 2 - (b.min.x + b.max.x) / 2 * 0 - b.getCenter(new THREE.Vector3()).x, -b.min.y, -b.getCenter(new THREE.Vector3()).z);
      x += sz.x + 0.6;
      g.add(o);
    });
    await loadCharacters();
    for (const [k, dx] of [[0, -1.2], [8, -0.5]]) { const { obj } = makeCharacter(k); obj.position.x = dx; g.add(obj); const m = new THREE.AnimationMixer(obj); m.clipAction(peopleClips.Idle_Loop).play(); m.setTime(0.3); }
    g.position.x = -x / 2;
    return g;
  },
  pub: () => makePub(),
  crate: () => makeCrate(),
  store: () => makeStore(),
  house: () => makeHouse(Number(q.get('v') || 0)),
  visitor: () => makeVisitorCenter(),
  tidal: () => makeTidalPlant(),
  // The harbor boats and the outdoor bench: ?model=boats
  boats: () => { const g = new THREE.Group(); const r = makeRowboat(), w = makeWorkBoat(), b = F.makeParkBench(); r.position.set(-4.5, 0.25, 0); w.position.set(1.5, 0.45, 0); b.position.set(-4.5, 0, 3.5); g.add(r, w, b); return g; },
  // One part from src/models/catalog.js by its number: ?model=part&i=3 (tools/catalog.mjs renders them all)
  part: async () => makePart(num('i', 0)),
  // The street furniture in the same order as Matt's picture: ?model=street
  street: () => {
    const g = new THREE.Group();
    [[S.makeLampPost(), -5.2], [S.makeLanternPost(), -4.2], [S.makePicketFence(1.6), -2.2], [S.makePlankFence(3.2), 0.6], [S.makeSignpost(), 3.4], [S.makeRainBarrel(), 4.8]]
      .forEach(([o, x]) => { o.position.x = x; g.add(o); });
    return g;
  },
  // Every piece of pub furniture in a row, with tableware on the table: ?model=furniture
  furniture: () => {
    const g = new THREE.Group(); let x = 0;
    const row = [F.makeTable(), F.makeChair(), F.makeStool(), F.makeBench(), F.makeBar(2.2), F.makeShelves(1.2, 2.1), F.makeBed(), F.makeDrawers(), F.makeNightstand(), F.makeChest(), F.makeWashstand(), F.makeBarrel()];
    for (const o of row) {
      const b = new THREE.Box3().setFromObject(o), w = b.getSize(new THREE.Vector3()).x;
      o.position.x = x + w / 2; x += w + 0.35; g.add(o);
    }
    ['mug', 'bowl', 'plate', 'bottle', 'jug', 'lantern', 'candle'].forEach((k, i) => {
      const { mesh, half } = F.tableware(k); mesh.position.set(0.45 - 0.33 + (i % 4) * 0.22, 0.76 + half[1], -0.25 + Math.floor(i / 4) * 0.45); g.add(mesh);
    });
    g.position.x = -x / 2;
    return g;
  },
  // A prop model file as the game shows it: ?model=prop&file=betty.glb (in assets/props/)
  // several in a row: &files=Bush_1:1.4,CommonTree_1:2   (name:scale, as the town loads them)
  prop: async () => {
    const list = (q.get('files') || (q.get('file') || 'betty.glb').replace('.glb', '') + ':1').split(',').map((f) => f.split(':'));
    await loadProps(list.map(([f]) => f));
    const g = new THREE.Group(); let x = 0;
    for (const [f, sc] of list) {
      const { obj } = prop(f); obj.scale.setScalar(+sc || 1);
      const b = new THREE.Box3().setFromObject(obj), w = b.getSize(new THREE.Vector3()).x;
      obj.position.x = x + w / 2 - b.getCenter(new THREE.Vector3()).x; x += w + 0.8; g.add(obj);
    }
    g.position.x = -x / 2;
    return g;
  },
  // The animation library's own figure playing one of its clips, to compare with ours (dev only; art/ is not shipped):
  // ?model=ual&src=1&clip=Idle_Loop&t=0.2&turn=-90
  ual: async () => {
    const g = await new GLTFLoader().loadAsync(`/art/animations/UAL${q.get('src') || 1}_Standard.glb`);
    g.scene.traverse((o) => { if (o.isMesh) { o.material = lambert({ color: 0xb8b2a6 }); o.frustumCulled = false; } });
    const m = new THREE.AnimationMixer(g.scene), c = g.animations.find((a) => a.name === (q.get('clip') || 'Idle_Loop'));
    m.clipAction(c).play(); m.setTime(num('t', 0.2));
    const holder = new THREE.Group(); holder.add(g.scene); holder.rotation.y = num('turn', 0) * Math.PI / 180;
    return holder;
  },
  // The jointed hand (D-067), a row for each pose and a column for each side it is seen from:
  // ?model=hand&poses=flat,relaxed,grip,fist&side=r&mode=bare|glove|fingerless&person=0
  hand: async () => {
    await loadHands(import.meta.env.BASE_URL + 'assets/');
    const g = new THREE.Group(), poses = (q.get('poses') || 'flat,relaxed,grip,fist').split(',');
    const views = [[0, 0], [0, 180], [0, -90], [0, 90], [-35, -40], [70, 0]];      // tilt and turn, degrees: palm, back, thumb side, little-finger side, three-quarter, from the fingertips
    poses.forEach((name, r) => views.forEach(([tilt, turn], c) => {
      const h = makeHand(q.get('side') || 'r', { mode: q.get('mode') || 'bare' }), holder = new THREE.Group();
      h.pose(HAND_POSES[name]);
      holder.add(h.root, h.anchor, h.mesh);
      // &rod=0.04,0.025,...: a rod of that radius (one per pose) lying across the palm where a held thing would, to fit grips to.
      const rr = q.get('rod') ? +q.get('rod').split(',')[r] : 0;
      if (rr) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.2, 20), lambert({ color: 0x8d9aa0 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, gripAlong(rr), 0.016 + rr); holder.add(rod); }
      holder.rotation.order = 'YXZ'; holder.rotation.set(tilt * Math.PI / 180, turn * Math.PI / 180, 0);
      holder.position.set((c - (views.length - 1) / 2) * 0.24, 1.2 + (poses.length - 1 - r) * 0.27, 0);
      g.add(holder);
    }));
    return g;
  },
  char: async () => {
    const L = new GLTFLoader(), B = import.meta.env.BASE_URL + 'assets/characters/';
    const [own, clips] = await Promise.all([L.loadAsync(B + (q.get('file') || 'fisher.glb')), loadAnimations()]);
    own.scene.traverse((o) => { if (o.isMesh) { o.material = lambert({ map: o.material.map }); o.frustumCulled = false; } });
    clips.Walk_F_Loop = womensWalk(clips.Walk_Loop);
    rig = { clips, mixer: new THREE.AnimationMixer(own.scene) };
    return own.scene;
  },
};
const name = q.get('model') in models ? q.get('model') : 'pub';

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
paintWith(renderer);
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9b8b2);
scene.fog = new THREE.Fog(0xa9b8b2, 35, 120);
scene.add(new THREE.HemisphereLight(0xdfe8ee, 0x5a5346, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.7);
sun.position.set(30, 60, 20);
scene.add(sun);
scene.add(box(200, 1, 200, lambert({ color: 0x7f8f62 }), { pos: [0, -0.5, 0] }));

const model = await models[name]();
scene.add(model);
if (name === 'part') {     // catalog parts: centred on the spot the camera looks at
  const b = new THREE.Box3().setFromObject(model), c = b.getCenter(new THREE.Vector3());
  model.position.x -= c.x; model.position.z -= c.z;
}
const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3()), mid = bounds.getCenter(new THREE.Vector3());
if (q.get('person') !== '0') {
  // A 1.75 m grey stand-in person for scale.
  const grey = lambert({ color: 0x55585a });
  const px = num('px', name === 'pub' ? 0.4 : name === 'part' ? -(size.x / 2 + 0.45) : 1.1), pz = num('pz', name === 'pub' ? 6.6 : 0.2);
  scene.add(box(0.45, 1.45, 0.28, grey, { pos: [px, 0.725, pz] }), box(0.26, 0.3, 0.26, grey, { pos: [px, 1.6, pz] }));
}
// Catalog parts are framed on their own middle, from a little above, so signs up a wall and rugs on the floor show.
const part = name === 'part', small = part && size.length() < 0.3, span = small ? size.length() : Math.max(size.length(), 1.2);
const a = num('angle', 35) * Math.PI / 180, dist = num('dist', part ? (small ? span * 1.5 + 0.02 : span * 1.25 + 0.6) : size.length() * 1.25);      // (a small thing is looked at close: D-158)
const h = num('height', part ? mid.y + span * 0.45 : size.y * 0.75);
const camera = new THREE.PerspectiveCamera(num('fov', 45), innerWidth / innerHeight, small ? 0.02 : 0.05, small ? 60 : 300);
camera.position.set(Math.sin(a) * dist, h, Math.cos(a) * dist);
camera.lookAt(0, num('look', part ? mid.y : size.y * 0.45), 0);
const s = stats(model);
document.getElementById('info').textContent = `${name}: ${s.tris} triangles, ${s.meshes} parts, ${size.x.toFixed(1)} x ${size.y.toFixed(1)} x ${size.z.toFixed(1)} m`;
window.__stats = { ...s, size: size.toArray() };

// Characters: window.__pose(clip, seconds) freezes a converted clip at a moment; ?clip= and ?t= do the same on load.
if (rig) {
  let action = null;
  window.__clips = Object.fromEntries(Object.entries(rig.clips).map(([k, c]) => [k, c.duration]));
  window.__pose = (clip, t) => {
    if (action) action.stop();
    if (clip) { action = rig.mixer.clipAction(rig.clips[clip]); action.play(); rig.mixer.setTime(t); }
    renderer.render(scene, camera);
  };
  if (q.get('clip')) window.__pose(q.get('clip'), num('t', 0));
}
let frames = 0;
(function loop() { renderer.render(scene, camera); if (++frames < 90 && !rig) requestAnimationFrame(loop); else window.__ready = true; })();
