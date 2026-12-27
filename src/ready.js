// The drawing programs (shaders) made ahead, while a place is loading, and kept from then on (D-144).
//
// A paint's program is made the first time something wearing it is drawn. On the Chromebook that is a blink. On Windows
// the browser has each one built again for Direct3D, a tenth of a second or so apiece, and the game stands still for it
// (Matt's new laptop, Dec 26: 140 frames a second, and dips to 20 "at dusk or night" and in "fights, fire or blood",
// a few seconds and then fine). What made them in the middle of play, counted:
//   - the lamps: a paint has a program for each number of lights, so all of the town's were made again at the first dusk;
//   - the hurt: the library throws a program away with the last paint that uses it, so each person who bled, and then
//     was gone, had theirs made again for the next (50 times over in one check);
//   - what is only there once something has happened: flesh, soaked clothes, a flash.
// So: a program once made is kept; things that are not in the scene yet have a stand-in of three points here; and the
// first time a place loads, all of it is drawn once, one dot wide, in each light it can have.
import * as THREE from 'three';

/** Three points laid out in memory as `g` is (Direct3D makes a program again for another layout). */
function few(g) {
  const s = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) { if (a.isInstancedBufferAttribute) continue; const from = a.array || a.data.array, b = new THREE.BufferAttribute(new from.constructor(3 * a.itemSize), a.itemSize, a.normalized); b.gpuType = a.gpuType ?? b.gpuType; s.setAttribute(k, b); }
  // (A face's shape is a mix of several: a paint has another program for that.)
  for (const [k, list] of Object.entries(g.morphAttributes)) s.morphAttributes[k] = list.map((a) => new THREE.BufferAttribute(new Float32Array(3 * a.itemSize), a.itemSize)); s.morphTargetsRelative = g.morphTargetsRelative;
  s.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); return s;
}

export function makeReady(renderer, scene) {
  const programs = renderer.info.programs, push = programs.push, group = new THREE.Group(), have = new Set(), been = new Set(); group.name = 'stand-ins';
  // (Counted as used once more than it is, so the count never comes down to none, which is when the library lets one go.)
  programs.push = function (...list) { for (const p of list) p.usedTimes++; return push.apply(this, list); };
  let asked = 0;
  const api = {
    group,
    /** A stand-in for a thing that will wear `paint` on a shape like `shape`; `limbs`: it is moved by a skeleton. The paint is kept for good. */
    stand(paint, shape, limbs = false, shadow = true) {
      const key = [paint.type, limbs, !!paint.map, paint.vertexColors, paint.side, paint.transparent, paint.alphaTest > 0, paint.flatShading, paint.fog, paint.blending, paint.customProgramCacheKey(), Object.keys(shape.attributes).join(), Object.values(shape.morphAttributes)[0]?.length || 0].join('|');
      if (have.has(key)) return; have.add(key);
      const g = few(shape), m = limbs ? new THREE.SkinnedMesh(g, paint) : new THREE.Mesh(g, paint);
      if (limbs) { const b = new THREE.Bone(); m.add(b); m.bind(new THREE.Skeleton([b])); }
      m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; group.add(m);
    },
    sprite(paint) { if (have.has(paint)) return; have.add(paint); const m = new THREE.Sprite(paint); m.frustumCulled = false; group.add(m); },
    /** One for each part of a thing. */
    like(o) { o?.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) for (const p of [].concat(m.material)) api.stand(p, m.geometry, !!m.isSkinnedMesh, m.castShadow); }); },
    /**
     * Everything here made ready: `lights`, lights that come on and go out here by themselves (the street lamps).
     * The first time in a place (`id`) in either light, and drawn; after that, only what is new, for the light it is.
     */
    place(id, camera, lights = []) {
      const key = `${id}|${renderer.shadowMap.enabled}|${lights.length}`, first = !been.has(key); been.add(key); scene.add(group);
      const was = lights.map((l) => l.visible), now = !!was[0], each = lights.length && first ? [!now, now] : [now], put = (on) => lights.forEach((l) => { l.visible = on; });
      try {
        // (All asked for first: a browser that can builds several at once, on other cores. Then drawn, which waits for them.)
        for (const on of each) { if (lights.length) put(on); renderer.compile(scene, camera); }
        if (first) {
          const far = []; scene.traverse((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { o.frustumCulled = false; far.push(o); } });
          renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
          try { for (const on of each) { if (lights.length) put(on); renderer.render(scene, camera); } } finally { renderer.setScissorTest(false); far.forEach((o) => { o.frustumCulled = true; }); }
        }
      } finally { lights.forEach((l, i) => { l.visible = was[i]; }); group.removeFromParent(); }
    },
    /**
     * The same for a place you are not in yet, before you first go there (D-148: a door is a blink, and the first time through one was mostly this). `built`: the place, made for
     * this and thrown away after; its paints' programs stay. here(): the place you are in; all else in the scene goes with you (the sun, what fire and blood are drawn with). The browser makes them on its other cores; nothing waits for them here.
     */
    async ahead(id, built, camera, here, rest) {
      const key = `${id}|${renderer.shadowMap.enabled}|${built.streetLights?.lights.length || 0}`; if (been.has(key)) return false;
      const s = new THREE.Scene(), from = programs.length; s.fog = scene.fog; s.background = scene.background; s.add(built.group);
      const with_ = (f) => { const mine = scene.children.filter((c) => c !== here()); s.add(...mine, group); try { f(); } finally { group.removeFromParent(); scene.add(...mine); } };
      with_(() => renderer.compile(s, camera)); for (let i = 0; i < 400 && programs.slice(from).some((p) => !p.isReady()); i++) await rest();
      // (And drawn, one dot of it, as when a place loads.)
      const far = []; s.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; far.push(o); } }); renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
      try { with_(() => renderer.render(s, camera)); } finally { renderer.setScissorTest(false); far.forEach((o) => { o.frustumCulled = true; }); s.remove(built.group); }
      been.add(key); return true;
    },
    /** In play: what is made but not drawn yet has its list of settings read, one a frame, so that is not left for the moment it is first seen either. */
    tick() { const p = programs[asked]; if (p && p.isReady()) { p.getUniforms(); p.getAttributes(); asked++; } },
    get waiting() { return programs.length - asked; },
  };
  return api;
}
