// Jonah and Wren (D-121, D-130): one base man and one base woman, and everything that goes on them. A person made on them
// is a body and a head and nothing more to draw, whatever they wear: their clothes are joined into the body's one shape,
// their hair and beard into the head's, and each of the two is painted into one picture of its own (skin shade, tattoos and
// scars, then the clothes) when the person is made. tools/people/ makes the files from the pictures in art/jonah-and-wren/.
//
// Nothing here is the player's only: `look.base` makes anybody this way (phase 5's townsfolk), and `size` says how large
// their pictures are.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { HAIR_COLOURS } from './people.js';

export const BASES = { m: 'jonah', f: 'wren' };
/** What there is to wear, and to look like. Names as the creator shows them (the Story chat's: "Phase 4 words", part 11). */
export const TOPS = { sweater: 'Navy sweater', coat: 'Rust work coat', shirt: 'Red work shirt', jacket: 'Oiled jacket' };
/** What goes over the top, and on the hands and the head (build D, D-148): one of each. (`watch` is the night watch's quilted jacket, tire tread on its shoulders: theirs, and nobody can put it on. D-149.) `none` is a top or a bottom too: an undershirt, and long drawers. */
export const ARMOR = ['vest', 'diver', 'apron', 'watch'], GLOVES = ['work', 'fingerless'], HATS = ['beanie', 'cap', 'helmet'];
export const BOTTOMS = { canvas: 'Canvas pants', wool: 'Wool pants and sea boots', denim: 'Cuffed denim pants', patched: 'Patched pants' };
export const HAIR = { bald: 'Bald', shaved: 'Shaved', cropped: 'Short crop', combed: 'Combed over', slick: 'Slicked back', curls: 'Short curls', braids: 'Braided rows', shaggy: 'Shaggy', bob: 'Straight bob', tail: 'Short tail', bun: 'Low bun' };
export const BEARDS = { none: 'None', stubble: 'Stubble', mustache: 'Mustache', short: 'Short beard', big: 'Big beard' };
export const FACE_SCARS = { cheek: 'Cheek scar', jaw: 'Burned jaw', eyebrow: 'Eyebrow scar', lip: 'Lip scar' };
/**
 * What only the townsfolk have (build D, D-147), by the body it was made for: clothes, hair, hats and faces of their own. Never offered in the
 * creator. A look says so with `top`, `bottom`, `hairStyle`, `beard`, `hat`, `glasses: true` and `faceOf`; `brow` and `beardHair` are colours of their own.
 */
export const TOWN = {
  m: { tops: ['amos', 'eli'], bottoms: [], hair: [], beards: ['whiskers'], hats: [...HATS, 'oilskin'], faces: ['amos', 'eli', 'gus', 'remy'] },
  f: { tops: ['odessa', 'recruiter', 'lottie', 'junie', 'mouton'], bottoms: ['recruiter', 'pressed', 'harbor', 'tar'], hair: ['highbun', 'knot'], beards: [], hats: [...HATS, 'headscarf'], faces: ['odessa', 'faye', 'lottie', 'junie', 'mouton-broad', 'mouton-thin', 'nola'] },
};
/** Colours of hair that only somebody of the town has: Gus's, sandy going gray. */
export const TOWN_HAIR = { sandy: 0x9b8a6e };
/** Skin shades, light to dark (sRGB, a lit cheek). null: as they were painted. */
export const SKINS = [['Pale', [246, 214, 192]], ['Fair', null], ['Light tan', [214, 160, 122]], ['Tan', [198, 142, 104]], ['Light brown', [172, 118, 82]], ['Brown', [146, 95, 64]], ['Dark brown', [116, 75, 52]], ['Dark', [92, 58, 40]], ['Deep', [66, 43, 33]]];
/** Hair as it was drawn. */
export const OWN_HAIR = 0x6b4a32;
/**
 * Tattoos and scars for the arms, hands and neck: where each is on its sheet (a file of its own, public/assets/characters/marks/),
 * and how wide and how high it is on the skin, in centimetres. band: it goes all the way round. scar: it is paler or darker than
 * whatever skin it is on, where a tattoo is ink.
 */
export const MARKS = {
  anchor: ['Anchor', 5.2, 6.8], eel: ['Eel', 3.4, 8.9], knot: ['Rope knot', 6, 5.6], compass: ['Compass', 6, 6], oars: ['Crossed oars', 6, 5.5], waves: ['Wave band', 0, 2.2, 'band'],
  heron: ['Heron', 5.5, 8], crab: ['Crab', 6.6, 5.2], moth: ['Moth', 6.6, 4], cattails: ['Cattails', 4.6, 7.5], snake: ['Snake', 3.4, 8.5], fish: ['Fish bones', 7, 3],
  lantern: ['Lantern', 4.2, 7.9], saltwheat: ['Saltwheat', 4.3, 8], candle: ['Candle', 5.6, 7], swallow: ['Swallow', 7, 6.4], hand: ['Open hand', 6.8, 5.8], wreath: ['Wreath', 6.4, 5.9],
  thick: ['Broad band', 0, 1.9, 'band'], lines: ['Three lines', 0, 2.4, 'band'], diamonds: ['Diamond band', 0, 2.6, 'band'], shapes: ['Four shapes', 6.4, 1.36], ladder: ['Dots and lines', 3.8, 7], sun: ['Sun', 6, 6],
  cut: ['Long scar', 9.5, 1.06, 'scar'], burn: ['Burn scar', 6.4, 3.75, 'scar'], bite: ['Bite scar', 6, 5, 'scar'], rope: ['Rope burn', 0, 1.7, 'scar band'], stitches: ['Stitched scar', 8.6, 1.93, 'scar'], claws: ['Claw marks', 6.6, 2.25, 'scar'],
};
/**
 * What the law puts on somebody, never offered in the creator (docs/ART.md): the thief's mark, a small hook burned on the right wrist for a
 * second proven theft (phase 4, build A, D-140). A look says so with `law: 'thief'`, and it shows over anything else there. Gloves hide it, and the exile's hook, while they are on (D-148).
 */
export const LAW_MARKS = { thief: ['Thief’s mark', 2.1, 2.6, 'scar'] };
const kindIn = (look, place) => (look?.gloves && /^(hand|wrist)/.test(place) ? null : place === 'wristR' ? look?.law : look?.marks?.[place]), infoOf = (kind) => MARKS[kind] || LAW_MARKS[kind];
/** Where they can go. arm: how far down the forearm its middle is (0 the elbow, 1 the wrist); turn: how far round (radians, 0 the outside). */
export const PLACES = { armL: 'Left forearm', armR: 'Right forearm', handL: 'Left hand', handR: 'Right hand', neckL: 'Neck, left', neckR: 'Neck, right' };
const PLACE_MOST = { armL: [99, 9.5], armR: [99, 9.5], handL: [5, 5], handR: [5, 5], neckL: [5, 4.6], neckR: [5, 4.6], wristR: [9, 9] };      // the most it can be there (centimetres)
/** Which marks fit a place: a band only goes round a forearm. */
export const marksFor = (place) => Object.keys(MARKS).filter((k) => !/band/.test(MARKS[k][3] || '') || place.startsWith('arm'));

const FACE_WIDE = 1024, PIECE = 512;             // the head's picture: the face, and beside it the hair and the beard
const bases = {};                                // name -> what its file holds
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const unpack = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return (i) => (u[i >> 3] >> (i & 7)) & 1; };

/** Reads both base people. (Their pictures are fetched when somebody is painted, only those that are worn.) */
export async function loadBases(url, loader) {
  bases.url = url + 'characters/';
  await Promise.all(Object.values(BASES).map(async (name) => {
    const g = await loader.loadAsync(`${bases.url}base/${name}.glb`), meshes = {};
    g.scene.updateMatrixWorld(true);
    // (A mesh is under its own name; the loader puts nothing between the scene and it.)
    g.scene.traverse((o) => { if (o.isMesh) meshes[o.name] = o; });
    const hide = {}; for (const [k, m] of Object.entries(meshes)) hide[k] = Object.fromEntries(Object.entries(m.userData.hide || {}).map(([n, b]) => [n, unpack(b)]));
    const info = meshes.head.userData, root = new THREE.Group(); root.name = name;
    root.add(g.scene.getObjectByName('root'));
    bases[name] = { name, root, meshes, hide, marks: info.marks, skin: info.skin, plain: info.plain, bodies: new Map(), heads: new Map() };
  }));
}
export const baseInfo = (name) => bases[name] || null;

/** Shapes joined into one: only the triangles that show, and only the points those use. parts: [geometry, keep(triangle), uv(u, v) or null]. */
function join(parts, names) {
  let nv = 0, nt = 0; const maps = [];
  for (const [g, keep] of parts) {
    const idx = g.index.array, n = g.attributes.position.count, map = new Int32Array(n).fill(-1), tris = [];
    for (let t = 0; t < idx.length; t += 3) if (!keep || keep(t / 3)) { for (let k = 0; k < 3; k++) { const v = idx[t + k]; if (map[v] < 0) map[v] = nv++; } tris.push(t); }
    maps.push({ map, tris }); nt += tris.length;
  }
  const out = new THREE.BufferGeometry(), index = new (nv > 65535 ? Uint32Array : Uint16Array)(nt * 3);
  for (const name of names) {
    const size = parts[0][0].attributes[name].itemSize, whole = name === 'skinIndex', a = whole ? new Uint8Array(nv * size) : new Float32Array(nv * size);
    parts.forEach(([g, , uv], p) => {
      const src = g.attributes[name], { map } = maps[p];
      for (let i = 0; i < map.length; i++) { const j = map[i]; if (j < 0) continue; for (let k = 0; k < size; k++) a[j * size + k] = src.getComponent(i, k); if (uv && name === 'uv') { const q = uv(a[j * 2], a[j * 2 + 1]); a[j * 2] = q[0]; a[j * 2 + 1] = q[1]; } }
    });
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  let o = 0; parts.forEach(([g], p) => { const idx = g.index.array, { map, tris } = maps[p]; for (const t of tris) for (let k = 0; k < 3; k++) index[o++] = map[idx[t + k]]; });
  out.setIndex(new THREE.BufferAttribute(index, 1)); out.userData.maps = maps.map((m) => m.map);
  return out;
}

/**
 * How a dressed body's picture is laid out: pages side by side, the first the body's own with what is on the legs and the hands, one for the top and
 * one for the armor. (A top has a page to itself: its edge lies on the skin and the trousers, which would show its colour there.)
 */
const pagesOf = (look) => { const top = look.top !== 'none', armor = !!look.armor; return { n: 1 + top + armor, top: top ? 1 : 0, armor: armor ? 1 + top : 0 }; };
/** What of a look the body's shape depends on. */
const wornOn = (look) => [look.top, look.bottom, look.armor || '', look.gloves || ''].join('|');
/** The dressed body of a base in a look's clothes: { template, geometry, lod } (made once for each set of clothes). `far` makes the simpler one for far off. */
export function dressed(name, look, far) {
  const B = bases[name], key = wornOn(look); if (B.bodies.has(key)) return B.bodies.get(key);
  const pg = pagesOf(look), page = (i) => (u, v) => [(i + u) / pg.n, v], has = (k) => (B.meshes[k] ? k : null);
  const T = look.top === 'none' ? null : has('top-' + look.top), L = look.bottom === 'none' ? null : has('trousers-' + look.bottom), A = look.armor ? has('armor-' + look.armor) : null, G = look.gloves ? has('gloves-' + look.gloves) : null;
  // (What lies under what: not drawn. Each piece's file says which of its triangles are under each thing that can go over it.)
  const under = (piece, over) => { const H = over.filter(Boolean).map((o) => B.hide[piece][o]).filter(Boolean); return H.length ? (t) => !H.some((h) => h(t)) : null; };
  const parts = [[B.meshes.body.geometry, under('body', [T, L, A, G]), page(0)]], from = {};
  const add = (k, over, i) => { if (!k) return; from[k] = parts.length; parts.push([B.meshes[k].geometry, under(k, over), page(i)]); };
  add(L, [T, A], 0); add(G, [T, A], 0); add(T, [A], pg.top); add(A, [], pg.armor);
  const geo = join(parts, ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']);
  geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.userData.sleeves = 1 / pg.n; geo.userData.plain = page(0)(...B.plain);      // (from where across the picture sleeves are, a place that is plain skin, and the turned-in rims of what has sleeves: for src/hands.js)
  geo.userData.rim = []; for (const k of [T, A]) { const r = k && B.meshes[k].userData.rim; if (!r) continue; const rim = unpack(r), map = geo.userData.maps[from[k]]; map.forEach((j, i) => { if (j >= 0 && rim(i)) geo.userData.rim.push(j); }); }
  delete geo.userData.maps;
  const template = SkeletonUtils.clone(B.root), src = B.meshes.body.skeleton, by = {}; template.traverse((o) => { by[o.name] = o; });
  const mesh = new THREE.SkinnedMesh(geo, PLAIN); mesh.name = 'body'; mesh.castShadow = true; template.add(mesh);
  mesh.bind(new THREE.Skeleton(src.bones.map((b) => by[b.name]), src.boneInverses.map((m) => m.clone())), new THREE.Matrix4());
  const out = { template, geometry: geo, lod: far(geo, 0.25, 0.04) };
  B.bodies.set(key, out); return out;
}
/** What of a look's hair, beard, hat and glasses there are shapes of. */
const onHead = (B, look) => { const has = (k) => (B.meshes[k] ? k : null); return { h: has('hair-' + look.hairStyle), b: has('beard-' + look.beard), hat: look.hat ? has('hat-' + look.hat) : null, eyes: look.glasses ? has('worn-glasses') : null }; };
/** The head of a base with a look's hair, beard, hat and glasses on it: one shape, its picture laid out as the painter below fills it. */
export function headed(name, look, finish) {
  const B = bases[name], { h, b, hat, eyes } = onHead(B, look), key = `${h}|${b}|${hat}|${eyes}`;
  if (B.heads.has(key)) return B.heads.get(key);
  // (A hat and glasses have a second strip beside the hair's. Hair is not drawn where the hat is over it.)
  const W = FACE_WIDE + PIECE * (hat || eyes ? 2 : 1), H = B.hide.head, parts = [[B.meshes.head.geometry, (t) => !(h && H[h](t)) && !(b && H[b](t)) && !(hat && H[hat](t)), (u, v) => [u * FACE_WIDE / W, v]]];
  if (h) parts.push([B.meshes[h].geometry, hat && B.hide[h][hat] ? (t) => !B.hide[h][hat](t) : null, (u, v) => [(FACE_WIDE + u * PIECE) / W, v * PIECE / FACE_WIDE]]);
  if (b) parts.push([B.meshes[b].geometry, null, (u, v) => [(FACE_WIDE + u * PIECE) / W, (v + 1) * PIECE / FACE_WIDE]]);
  if (hat) parts.push([B.meshes[hat].geometry, null, (u, v) => [(FACE_WIDE + PIECE + u * PIECE) / W, v * PIECE / FACE_WIDE]]);
  if (eyes) parts.push([B.meshes[eyes].geometry, null, (u, v) => [(FACE_WIDE + PIECE + u * PIECE) / W, (v + 1) * PIECE / FACE_WIDE]]);
  const out = finish(join(parts, ['position', 'normal', 'uv']), B.marks); B.heads.set(key, out); return out;
}

// ---- the painter ----
let renderer = null; const PLAIN = new THREE.MeshLambertMaterial({ color: 0x8a7a6a });
const live = new Set();                          // the pictures there are now
let waiting = 0; const done = [];
/** Which renderer paints (main.js, the preview page): once, before anybody is made. */
export function paintWith(r) {
  renderer = r;
  // (Pictures painted on the graphics card are lost with it: put back when it comes back.)
  r.domElement.addEventListener('webglcontextrestored', () => { for (const p of live) p.paint(); });
}
/** Settles once nobody is waiting to be painted (tests, the loading screen). */
export const painted = () => (waiting ? new Promise((r) => done.push(r)) : Promise.resolve());

const QUAD = new THREE.PlaneGeometry(2, 2), CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, frag, blend = false, vert = VERT, pre = '') => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), vertexShader: vert, fragmentShader: `${pre}varying vec2 vUv; ${Object.entries(uniforms).map(([k, v]) => `uniform ${k[0] === 't' ? 'sampler2D' : typeof v === 'number' ? 'float' : v?.isVector4 ? 'vec4' : v?.isVector2 ? 'vec2' : 'vec3'} ${k};`).join(' ')} void main() { ${frag} }`,
  depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: blend, blending: blend ? THREE.NormalBlending : THREE.NoBlending });
const V3 = () => new THREE.Vector3(1, 1, 1);
let P = null;                                    // the passes, made the first time
const passes = () => (P ??= {
  body: pass({ tMap: null, tSkin: null, shade: V3() }, 'vec3 c = texture2D(tMap, vUv).rgb; gl_FragColor = vec4(mix(c, c * shade, texture2D(tSkin, vUv).r), 1.0);'),
  // (Hair, eyebrows and beards: how light the paint is beside its middle, in the colour of the dye.)
  face: pass({ tMap: null, tParts: null, tStubble: null, tShaved: null, shade: V3(), dye: V3(), stubble: 0, shaved: 0 }, `vec3 c = texture2D(tMap, vUv).rgb, p = texture2D(tParts, vUv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114)); vec3 brow = dye * clamp(pow(l / 0.045, 0.45), 0.55, 1.25) * 0.72;
    c = mix(mix(c, c * shade, p.r), brow, p.g);
    c *= mix(1.0, pow(texture2D(tStubble, vUv).r, 2.2), stubble); c *= mix(1.0, pow(texture2D(tShaved, vUv).r, 2.2), shaved);
    gl_FragColor = vec4(c, 1.0);`),
  hair: pass({ tMap: null, dye: V3() }, 'float r = texture2D(tMap, vUv).r / 0.4314; gl_FragColor = vec4(dye * clamp(pow(r, 1.25), 0.34, 1.7), 1.0);'),
  cloth: pass({ tMap: null }, 'vec4 c = texture2D(tMap, vUv); gl_FragColor = vec4(c.rgb, smoothstep(0.4, 0.6, c.a));', true),
  soft: pass({ tMap: null }, 'gl_FragColor = texture2D(tMap, vUv);', true),
  plain: pass({ tMap: null }, 'gl_FragColor = vec4(texture2D(tMap, vUv).rgb, 1.0);'),
  scar: Object.assign(pass({ tMap: null }, 'gl_FragColor = vec4(pow(texture2D(tMap, vUv).rgb * 1.99219, vec3(2.2)) * 0.5, 1.0);', true), { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor }),
  // A mark on an arm or the neck: the shape itself is drawn into its own picture, and each place on it finds its place on the mark.
  mark: Object.assign(pass({ tMap: null, at: V3(), along: V3(), outward: V3(), size: new THREE.Vector4(1, 1, 0, 0), scar: 0, wide: 1, repeat: 1 }, `vec3 r = vPos - at; float t = dot(r, along); vec3 q = r - along * t, side = cross(along, outward);
    float a = atan(dot(q, side), dot(q, outward)), arc = a * length(q), x = size.z == 1.0 ? a / 6.2832 : size.z == 2.0 ? t / size.x : arc / size.x, y = size.z == 2.0 ? arc / size.y : t / size.y;
    if (size.z == 3.0) { if (dot(q, outward) < 0.004) discard; x = dot(q, side) / size.x; }
    if (size.z == 1.0 && repeat > 1.0) x = fract((x + 0.5) * repeat) - 0.5;
    vec2 uv = vec2(size.w > 0.0 ? x + 0.5 : 0.5 - x, 0.5 - y); if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || length(q) > 0.075) discard;
    vec4 m = texture2D(tMap, uv); vec3 ink = mix(vec3(1.0), vec3(0.16, 0.2, 0.29), m.a * 0.9);
    gl_FragColor = vec4(mix(ink * 0.5, pow(m.rgb * 1.99219, vec3(1.8)) * 0.5, scar), 1.0);`, true, 'varying vec2 vUv; varying vec3 vPos; uniform float wide; void main() { vUv = uv; vPos = position; gl_Position = vec4(uv.x * wide * 2.0 - 1.0, uv.y * 2.0 - 1.0, 0.0, 1.0); }', 'varying vec3 vPos; '), { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor }),
});
const files = new Map();
/** A picture off the disk, kept by the browser and not here: read again when it is wanted again. srgb: colours, not measurements. */
async function picture(path, srgb) {
  const key = path; let p = files.get(key);
  if (!p) { p = fetch(bases.url + path).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.blob(); }); files.set(key, p); p.catch(() => files.delete(key)); }
  const bmp = await createImageBitmap(await p, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  t.done = () => { t.dispose(); bmp.close(); };
  return t;
}
const shared = new Map();                        // one picture for everybody who looks the same: { target, users }
/**
 * A picture painted for one person's body or head. `list`: the files it takes ([path, srgb]); `draw(textures, put)`: the passes.
 * The material has it at once; the paint is on it as soon as the files have been read.
 */
function canvas(key, w, h, list, draw) {
  let c = shared.get(key);
  if (!c) {
    const target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
    target.texture.flipY = false;
    c = { key, target, users: 0, ready: false, dead: false, paint: async () => {
      waiting++; let tex = [];
      try {
        tex = await Promise.all(list.map(([p, s]) => (p ? picture(p, s) : null)));
        if (c.dead || !renderer) return;
        const R = renderer, was = R.getRenderTarget(), auto = R.autoClear, vp = target.viewport.clone(), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.autoClear = false;
        const put = (mat, set, box = null, geo = QUAD) => { for (const [k, v] of Object.entries(set)) { const u = mat.uniforms[k]; if (v?.isTexture || typeof v === 'number') u.value = v; else u.value.copy(v); }
          const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m); target.viewport.set(...(box || [0, 0, w, h])); R.setRenderTarget(target); R.render(scene, CAM); scene.remove(m); };
        target.viewport.set(0, 0, w, h); R.setRenderTarget(target); R.setClearColor(0x8a7a6a, 1); R.clear();
        draw(tex, put); target.viewport.copy(vp); R.setRenderTarget(was); R.autoClear = auto; R.setClearColor(cc, ca); c.ready = true;
      } catch (e) { console.error('painting', key, e); } finally { tex.forEach((t) => t?.done()); if (!--waiting) done.splice(0).forEach((f) => f()); }
    } };
    shared.set(key, c); live.add(c); c.paint();
  }
  return wear(c);
}
function wear(c) {
  c.users++;
  const m = new THREE.MeshLambertMaterial({ map: c.target.texture }); m.userData.own = true; Object.defineProperty(m.userData, 'canvas', { value: c });      // (not copied with the material)
  // (The last of those who wear it has gone, or been made again: so has the picture.)
  let held = true; m.addEventListener('dispose', () => { if (!held) return; held = false; if (!--c.users) { c.dead = true; shared.delete(c.key); live.delete(c); c.target.dispose(); } });
  return m;
}
/** The same paint for a part that came off somebody: a material of its own, so the picture is kept while the part lies there and they are gone (D-133). Anybody else's paint as it is. */
export function samePaint(m) { const c = m?.userData?.canvas; if (!c || c.dead) return m; const n = wear(c); n.color.copy(m.color); n.emissive.copy(m.emissive); return n; }
/** What the skin's paint is multiplied by for a shade (in linear light). */
export const shadeOf = (name, skin) => { const t = SKINS[skin]?.[1], r = bases[name].skin; return new THREE.Vector3(...(t ? t.map((v, i) => lin(v) / lin(r[i])) : [1, 1, 1])); };
/** The colour of bare skin in a shade: for the player's own jointed hands. */
export const skinColour = (name, skin) => { const r = SKINS[skin]?.[1] || bases[name].skin; return new THREE.Color().setRGB(lin(r[0]), lin(r[1]), lin(r[2])).multiplyScalar(0.95); };
const dyeOf = (c) => new THREE.Vector3().setFromColor(new THREE.Color(HAIR_COLOURS[c] ?? TOWN_HAIR[c] ?? OWN_HAIR));

const _m = new THREE.Matrix4();
/** Where a mark goes, in the shape's own numbers: the middle of it, the way up it, the way out from the skin. */
function markAt(B, place, kind) {
  const right = place.endsWith('R'), s = right ? 'r' : 'l', sk = B.meshes.body.skeleton, at = (n) => new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[sk.bones.findIndex((b) => b.name === n)]).invert());
  if (place.startsWith('neck')) { return { at: new THREE.Vector3(0, -0.004, -0.012), along: new THREE.Vector3(0, 1, 0), out: new THREE.Vector3(right ? -1 : 1, 0, 0.3).normalize() }; }
  // (On the back of a hand: laid flat on it, its top to the fingers, as the player's own jointed hand has it. Which way a hand lies was measured for hands.json.)
  if (place.startsWith('hand') || place.startsWith('wrist')) { const m = right ? -1 : 1, up = new THREE.Vector3(0.595 * m, -0.75, 0.287).normalize(); return { at: at('hand_' + s).addScaledVector(up, place.startsWith('wrist') ? 0.03 : 0.062), along: up, out: new THREE.Vector3(0.73 * m, 0.654, 0.192).normalize(), flat: true }; }
  const E = at('lowerarm_' + s), W = at('hand_' + s), along = E.clone().sub(W).normalize(), out = new THREE.Vector3(right ? -1 : 1, 0.55, 0.55); out.addScaledVector(along, -out.dot(along)).normalize();
  return { at: E.clone().lerp(W, /band/.test(infoOf(kind)[3] || '') ? 0.62 : 0.52), along, out };
}
/** How large a mark is in a place (metres, wide and high): as it was meant, or as much as there is room for. */
export function markSize(kind, place) { const [, w, h] = infoOf(kind), [mw, mh] = PLACE_MOST[place], k = Math.min(1, w ? mw / w : 1, mh / h); return [w * k / 100, h * k / 100]; }
function drawMarks(B, look, tex, from, put, places, geo, box, wide) {
  let i = from;
  for (const p of places) { const kind = kindIn(look, p); if (!infoOf(kind)) continue; const M = infoOf(kind), A = markAt(B, p, kind), [w, h] = markSize(kind, p), T = tex[i++]; if (!T) continue;
    // (An anchor hangs with its ring to the elbow; a long flat one, a fish or a cut, lies along the arm.)
    const lying = w > h * 1.6 && p.startsWith('arm'), band = /band/.test(M[3] || '');
    put(passes().mark, { tMap: T, at: A.at, along: A.along, outward: A.out, size: new THREE.Vector4(w || 1, h, band ? 1 : A.flat ? 3 : lying ? 2 : 0, p.endsWith('R') !== !!A.flat ? 1 : -1), scar: /scar/.test(M[3] || '') ? 1 : 0, wide, repeat: kind === 'rope' ? 3 : 1 }, box, geo); }
}
const marksOf = (look, places) => places.map((p) => kindIn(look, p)).filter((k) => infoOf(k)).map((k) => [`marks/${k}.webp`, false]);

/** The body's picture: skin in its shade, what is on the skin, and the clothes over it. (An apron's straps and belt are paint on whatever it is worn over.) */
export function bodyMaterial(look, size = 1024) {
  const name = BASES[look.set], B = bases[name], arms = ['armL', 'armR', 'handL', 'handR', 'wristR'], key = ['body', name, size, wornOn(look), look.skin, ...arms.map((p) => kindIn(look, p) || '')].join('|'), dir = `base/${name}/`, pg = pagesOf(look);
  const file = (k, on = true) => (on ? [`${dir}${k}.webp`, true] : [null]), apron = look.armor === 'apron';
  const list = [file('body'), [dir + 'body-skin.webp', false], file(`trousers-${look.bottom}`, look.bottom !== 'none'), file(`gloves-${look.gloves}`, !!look.gloves), file(`top-${look.top}`, look.top !== 'none'), file(`apron-on-${look.top}`, apron), file(`armor-${look.armor}`, !!look.armor), ...marksOf(look, arms)];
  return canvas(key, size * pg.n, size, list, ([body, skin, legs, gloves, top, strap, armor, ...marks], put) => {
    const S = passes(), page = (i) => [size * i, 0, size, size];
    put(S.body, { tMap: body, tSkin: skin, shade: shadeOf(name, look.skin) }, page(0));
    drawMarks(B, look, marks, 0, put, arms, B.meshes.body.geometry, page(0), 1);
    for (const t of [legs, gloves]) if (t) put(S.cloth, { tMap: t }, page(0));
    if (top) put(S.plain, { tMap: top }, page(pg.top)); if (strap) put(S.soft, { tMap: strap }, page(pg.top)); if (armor) put(S.plain, { tMap: armor }, page(pg.armor));
  });
}
/** The head's: the face in its shade, eyebrows, stubble and scars; the hair and the beard beside it, dyed. */
export function headPaint(look, size = 1024) {
  const name = BASES[look.set], B = bases[name], k = size / FACE_WIDE, dir = `base/${name}/`, neck = ['neckL', 'neckR'], { h: hair, b: beard, hat, eyes } = onHead(B, look), face = look.faceOf ? `face-${look.faceOf}` : 'face';
  const scars = Object.entries(look.scars || {}).filter(([n, s]) => FACE_SCARS[n] && (s === 'l' || s === 'r')), stub = look.beard === 'stubble' && look.set === 'm', shaved = look.hairStyle === 'shaved';
  const key = ['head', name, size, face, hair, beard, hat, eyes, stub, shaved, look.hair, look.brow, look.beardHair, look.skin, scars.join('+'), ...neck.map((p) => look.marks?.[p] || '')].join('|');
  const list = [[`${dir}${face}.webp`, true], [`${dir}${face}-parts.webp`, false], [stub ? dir + 'stubble.webp' : null], [shaved ? dir + 'shaved.webp' : null], [hair && `${dir}${hair}.webp`], [beard && `${dir}${beard}.webp`], [hat && `${dir}${hat}.webp`, true], [eyes && `${dir}${eyes}.webp`, true], ...scars.map(([n, s]) => [dir + `scar-${n}-${s}.webp`, false]), ...marksOf(look, neck)];
  return canvas(key, (FACE_WIDE + PIECE * (hat || eyes ? 2 : 1)) * k, FACE_WIDE * k, list, ([map, parts, stubble, shave, h, b, cloth, wire, ...rest], put) => {
    const S = passes(), dye = dyeOf(look.hair), strip = (FACE_WIDE + PIECE) * k, whole = [0, 0, FACE_WIDE * k, FACE_WIDE * k];
    put(S.face, { tMap: map, tParts: parts, tStubble: stubble || map, tShaved: shave || map, stubble: stubble ? 0.8 : 0, shaved: shave ? 1 : 0, shade: shadeOf(name, look.skin), dye: look.brow ? dyeOf(look.brow) : dye }, whole);
    scars.forEach((_, i) => put(S.scar, { tMap: rest[i] }, whole));
    drawMarks(B, look, rest, scars.length, put, neck, B.meshes.head.geometry, whole, 1);
    if (h) put(S.hair, { tMap: h, dye }, [FACE_WIDE * k, 0, PIECE * k, PIECE * k]);
    if (b) put(S.hair, { tMap: b, dye: look.beardHair ? dyeOf(look.beardHair) : dye }, [FACE_WIDE * k, PIECE * k, PIECE * k, PIECE * k]);
    if (cloth) put(S.plain, { tMap: cloth }, [strip, 0, PIECE * k, PIECE * k]); if (wire) put(S.plain, { tMap: wire }, [strip, PIECE * k, PIECE * k, PIECE * k]);
  });
}
const sheets = new Map();
/** The flat sheet a glove is painted from, for the player's own jointed hands (src/hands.js): kept once it has been read. */
export function gloveSheet(kind) {
  if (!GLOVES.includes(kind)) return null; let t = sheets.get(kind); if (t) return t;
  t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; sheets.set(kind, t);
  t.loaded = fetch(`${bases.url}base/gloves-${kind}-flat.webp`).then((r) => { if (!r.ok) throw new Error(`gloves ${kind}: ${r.status}`); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((b) => { t.image = b; t.needsUpdate = true; }).catch((e) => { console.error('glove', e); sheets.delete(kind); });
  return t;
}
/** The right hand with the law's mark at its wrist, and whatever else is on the back of it: one picture, 5.4 by 10.4 cm, its middle where a mark's is. */
function lawHand(look, kind, law) {
  const W = 0.054, H = 0.104, NX = 208, NY = 400;
  return { kind: law, width: W, height: H, load: async () => {
    const out = new Uint8Array(NX * NY * 4).fill(128); for (let i = 3; i < out.length; i += 4) out[i] = 255;
    for (const [k, y] of [[kind, 0.058], [law, 0.031]]) {
      if (!k) continue; const [w, h] = markSize(k, k === law ? 'wristR' : 'handR'), scar = /scar/.test(infoOf(k)[3] || ''), nx = Math.round(w / W * NX), ny = Math.round(h / H * NY), x0 = Math.round((NX - nx) / 2), y0 = Math.round((0.5 - (y - 0.058) / H) * NY - ny / 2);
      const bmp = await createImageBitmap(await (await fetch(`${bases.url}marks/${k}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = new OffscreenCanvas(nx, ny), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, nx, ny); bmp.close();
      const d = g.getImageData(0, 0, nx, ny).data;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = x0 + i, Y = y0 + j; if (X < 1 || Y < 1 || X > NX - 2 || Y > NY - 2) continue; const s = (j * nx + i) * 4, t = (Y * NX + X) * 4, a = d[s + 3] / 255, near = Math.abs(d[s] - 128) < 7; if (a < 0.5 || (scar && near)) continue; for (let q = 0; q < 3; q++) out[t + q] = scar ? d[s + q] : 128 * (1 - a * 0.9 * (1 - [0.2, 0.24, 0.33][q])); }
    }
    const t = new THREE.DataTexture(out, NX, NY); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  } };
}
/**
 * A mark for the back of one of the player's own jointed hands (src/hands.js): { width, height, load } or null. load(): a picture
 * whose middle gray changes nothing, darker for ink, either way for a scar.
 */
export function handMark(look, side) {
  if (look?.gloves) return null;
  const p = side === 'l' ? 'handL' : 'handR', kind = look?.marks?.[p], law = side === 'r' && LAW_MARKS[look?.law] ? look.law : null; if (law) return lawHand(look, MARKS[kind] ? kind : null, law); if (!kind || !MARKS[kind]) return null;
  const [w, h] = markSize(kind, p), scar = /scar/.test(MARKS[kind][3] || '');
  return { kind, width: w, height: h, load: async () => {
    const bmp = await createImageBitmap(await (await fetch(`${bases.url}marks/${kind}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), N = 160, c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true });
    if (side === 'l') { g.translate(N, 0); g.scale(-1, 1); } g.drawImage(bmp, 4, 4, N - 8, N - 8); bmp.close();
    const im = g.getImageData(0, 0, N, N), d = im.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; for (let k = 0; k < 3; k++) d[i + k] = scar ? (a > 0.5 ? d[i + k] : 128) : 128 * (1 - a * 0.9 * (1 - [0.2, 0.24, 0.33][k])); d[i + 3] = 255; }
    const t = new THREE.DataTexture(new Uint8Array(d.buffer), N, N); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  } };
}
