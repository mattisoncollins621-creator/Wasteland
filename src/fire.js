// Fire (D-091; Matt, Dec 18: "Oil lanterns can be thrown and possibly cause a fire if they break"; his card: "Small
// fire, if thrown at a person it lights them on fire and they try to put it out. May need gore for being burned
// too"; and after playing it: "the fire needs to be a little more realistic. Right now it shows up as multiple little
// fireballs on a person's body. I would like it to engulf them or slowly start to engulf them if they can't get the
// fire out ... If they're unable to get it put out then they need to engulf and the body should show fleshy, gross,
// burn damage").
//
// A small fire on the ground: the oil of one lantern burning where it spilled. It burns out by itself, hurts whoever
// stands in it, frightens people near it, and does not spread over the ground. On a person it does spread: it
// catches where the oil landed and climbs over them, limb by limb, until it is all over them (FIRE.engulf seconds)
// unless they get it out: in water, or by rolling on the ground, which does not always work (src/npc.js `ignite`,
// BURN). Whoever it engulfs dies, and the body burns on for a while.
//
// The rules are FIRE (who is hurt and how much is worked out in src/main.js `fireTick`, by everyone's own sheet;
// what someone alight does about it is src/npc.js). What a fire looks like is here:
//  - flames: sheets of flame that lick upwards, each a flat card turned to the eye and drawn by a small program of
//    its own (a moving pattern shapes the tongue and says how hot each part of it is: pale at the heart, orange,
//    then a dull red where it thins); smoke that rises and swells above them; sparks. All of it is one thing to draw.
//    On a person the cards stand on their joints, more and bigger as the fire spreads, and trail behind someone
//    running. They light nothing (a real light would cost the Chromebook a pause each time one was lit); a warm
//    glow is laid on the ground under them instead.
//  - burns: patches of burned flesh on the body's own surface (charred crust, raw meat showing through, blisters),
//    more of them as the fire spreads, all of one body's in one shape that moves with their skeleton; and their own
//    skin and clothes darkened towards char.
import * as THREE from 'three';

/**
 * chance   how often a lantern that breaks starts a fire
 * life     seconds the spilled oil burns; radius: how far from its middle it burns (metres)
 * hurt     health a second taken from whoever stands in it; every: seconds between looks at who does
 * engulf   seconds from catching to being all over someone, if nothing puts it out
 * burn     health a second taken from someone the fire is all over; small: the share of that when it has only just caught
 * corpse   seconds a body goes on burning once the fire is all over it; smoulder: seconds it smokes after that
 * scare    metres within which people who are awake run from a new fire or someone alight; calm: for how many seconds
 * spare    seconds after someone has put themselves out in which a fire on the ground does not catch them again
 * most     fires burning on the ground in a place at once (a new one puts the oldest out); people: people alight at once
 * burns    patches of burned flesh on one body at most; bodies: how many bodies keep theirs (the oldest lose them)
 */
export const FIRE = { chance: 0.9, life: 9, radius: 0.75, hurt: 7, every: 0.25, engulf: 11, burn: 5.5, small: 0.35, corpse: 9, smoulder: 14,
  scare: 7, calm: 9, spare: 8, most: 3, people: 4, burns: 28, bodies: 8 };

/**
 * The fire-damage table (D-091; Matt's numbers, Dec 18). OFF: while ENABLE_FIRE_DAMAGE_TABLE is false and the menu's
 * switch has not been turned on, fire is exactly what FIRE (above) and BURN (src/burn.js) make it. The flag stays
 * false until Matt says to turn it on (the build fails if it is true); the menu's switch is his to try it with.
 * Chances are 0 to 1. One entry for each thing that starts a fire:
 *
 * direct   it broke on someone's body or head: `ignite`, how often they catch; `engulfed`, how often one who catches
 *          burns the worse way (more health a second, and rolling is slower to put it out)
 * splash   it broke at their legs or beside them, or they stepped in the burning oil: the same two chances
 * water    of those who reach water in time, the share who should still die (`fatal`), and how much health the rest
 *          should have lost on the way (`loss`)
 * roll     of those with no water to reach, who can only roll, the share who should die (`fatal`)
 *
 * `fatal` is what the tuning aims at, not a coin to toss: who lives is to come out of what burning costs each second
 * and how long the fire takes to put out, set so that about this share die.
 *
 * Built on Dec 19 (D-093), still off: `broke`, `setFire` and `fireTick` in src/main.js read it, and `ignite` and
 * `burnStep` in src/npc.js run a burn by it (src/burn.js has the sums). There is no molotov in the game yet.
 */
export const ENABLE_FIRE_DAMAGE_TABLE = false;
export const FIRE_DAMAGE_TABLE = {
  molotov: {
    direct: { ignite: 0.90, engulfed: 0.50 },
    splash: { ignite: 0.35, engulfed: 0.10 },
    water: { fatal: 0.25, loss: 'heavy' },
    roll: { fatal: 0.70 },
  },
  oil_lantern: {
    direct: { ignite: 0.60, engulfed: 0.25 },
    splash: { ignite: 0.20, engulfed: 0.05 },
    water: { fatal: 0.15, loss: 'moderate' },
    roll: { fatal: 0.45 },
  },
};
/** Whether the table is in force right now: the flag above, or the switch in the menu ("Fire damage table"), which
 *  is off unless Matt turns it on there. Everything that reads the table asks this. */
export const fireRules = { on: ENABLE_FIRE_DAMAGE_TABLE };
/** Which entry of the table a thing that breaks into fire goes by (src/shards.js kinds). There is no molotov to
 *  throw yet: its entry is reached only by a test, until there is one. */
export const FIRE_SOURCES = { lantern: 'oil_lantern', molotov: 'molotov' };
/**
 * What makes the table's death rates come out (D-093). The table says how many should die; these are the dials
 * that decide who does, found with tools/fire-tune.mjs, which plays a burn out many thousands of times by the same
 * rules as the game (src/burn.js). Nobody dies of a coin toss: a burn costs health every second, more the further
 * it has spread, and whoever runs out of health before the fire is out is dead.
 *   heat      how many times hotter than a plain fire this one burns (health a second)
 *   out       the chance one roll on the ground puts it out, when it has only just caught and when it is all over them
 *   engulfed  the worse way to burn: `start`, how much of them is alight at once; `spread`, how many times faster it
 *             spreads; `burn`, how many times more health a second; `out`, the share of the roll's chance that is left
 * splash: metres from where it breaks within which someone it did not hit is splashed.
 * water: the distances from water (metres, any of them as likely as another) that "within reach of water" is tuned for.
 * With the table on, the fire being all over someone no longer kills them by itself: it is burning at its worst.
 */
export const FIRE_TUNING = {
  splash: 1.5, water: [4, 34],
  molotov: { heat: 3.0, out: [0.66, 0.2], engulfed: { start: 0.5, spread: 3, burn: 1.4, out: 0.35 } },
  oil_lantern: { heat: 1.5, out: [0.70, 0.2], engulfed: { start: 0.5, spread: 3, burn: 3.3, out: 0.35 } },
};

/** The parts of a body the fire spreads over, and which is joined to which. */
export const FIRE_BONES = ['pelvis', 'spine_02', 'spine_03', 'Head', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r'];
const LINKS = [['pelvis', 'spine_02'], ['spine_02', 'spine_03'], ['spine_03', 'Head'], ['spine_03', 'upperarm_l'], ['upperarm_l', 'lowerarm_l'], ['spine_03', 'upperarm_r'], ['upperarm_r', 'lowerarm_r'],
  ['pelvis', 'thigh_l'], ['thigh_l', 'calf_l'], ['pelvis', 'thigh_r'], ['thigh_r', 'calf_r']];
/** Where the fire catches, by the part of them it landed on ('feet': they walked into a fire on the ground). */
const CATCH = { head: 'Head', body: 'spine_02', leftArm: 'lowerarm_l', rightArm: 'lowerarm_r', leftLeg: 'calf_l', rightLeg: 'calf_r', feet: 'calf_l' };
// Every bone of the skeleton belongs to one of those parts (the hands burn with the forearms, the feet with the calves).
const PART_OF = (name) => (FIRE_BONES.includes(name) ? name : /^(hand|lowerarm)/.test(name) ? 'lowerarm_' + name.slice(-1) : /^(clavicle|upperarm)/.test(name) ? 'upperarm_' + name.slice(-1)
  : /^(foot|ball|calf)/.test(name) ? 'calf_' + name.slice(-1) : /^thigh/.test(name) ? 'thigh_' + name.slice(-1) : /^(neck|Head)/.test(name) ? 'Head' : /^spine_01|^root/.test(name) ? 'pelvis' : 'spine_03');
/** How thick each part is (metres, a body of scale 1): how big a burn on it is, and how far it wraps round. */
const GIRTH = { pelvis: 0.15, spine_02: 0.15, spine_03: 0.15, Head: 0.085, upperarm_l: 0.048, upperarm_r: 0.048, lowerarm_l: 0.04, lowerarm_r: 0.04, thigh_l: 0.075, thigh_r: 0.075, calf_l: 0.052, calf_r: 0.052 };

/** How many joins of the body each part is from where the fire caught: { dist: [one for each of FIRE_BONES], far }. */
export function burnMap(part = 'body') {
  const start = CATCH[part] || CATCH.body, dist = FIRE_BONES.map(() => 99), todo = [start]; dist[FIRE_BONES.indexOf(start)] = 0;
  while (todo.length) { const a = todo.shift(), da = dist[FIRE_BONES.indexOf(a)]; for (const [p, q] of LINKS) { const b = p === a ? q : q === a ? p : null; if (b && dist[FIRE_BONES.indexOf(b)] > da + 1) { dist[FIRE_BONES.indexOf(b)] = da + 1; todo.push(b); } } }
  if (part === 'feet') dist[FIRE_BONES.indexOf('calf_r')] = 0;        // (both feet are in it)
  return { dist, far: Math.max(...dist) };
}
/** How much of each part is burning (0..1) when the fire has spread `spread` (0..1) of the way over them. Returns
 *  the mean of them: how much of the whole body is burning. */
export function burnLevels(map, spread, out) {
  let sum = 0;
  for (let i = 0; i < FIRE_BONES.length; i++) { out[i] = Math.max(0, Math.min(1, spread * (map.far + 1) - map.dist[i])); sum += out[i]; }
  return sum / FIRE_BONES.length;
}

const rand = (a, b) => a + Math.random() * (b - a);
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3();
const lin = (r, g, b) => { _c.setRGB(r, g, b, THREE.SRGBColorSpace); return `vec3(${_c.r.toFixed(4)}, ${_c.g.toFixed(4)}, ${_c.b.toFixed(4)})`; };

/** A small picture of soft blotches that repeats without a seam (two different ones, in its red and its green):
 *  the pattern that shapes the flames, slid upwards through them. */
function noiseTexture(N = 64) {
  let sd = 20261218; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const layer = (cells) => { const g = Array.from({ length: cells * cells }, rnd), at = (x, y) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)], out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * cells, fy = y / N * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      out[y * N + x] = (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy; }
    return out; };
  const r = [layer(4), layer(9)], g = [layer(5), layer(11)], data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { data[i * 4] = Math.round(255 * (r[0][i] * 0.65 + r[1][i] * 0.35)); data[i * 4 + 1] = Math.round(255 * (g[0][i] * 0.65 + g[1][i] * 0.35)); data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// The cards. Each has a place (its foot), a size, a number of its own, a kind (0 a flame, 1 smoke, 2 a spark,
// 3 steam), which way and how far its top leans, how much of it shows, and how far towards the eye it stands (a
// flame on a body stands in front of the body from wherever it is seen, so the body is in the fire and not round it).
const VERT = `
uniform float time;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec2 vUv; varying vec3 vP;
void main() {
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float kind = iA.w, seed = iA.z, alpha = iB.z;
  vec3 base = iPos, lean = vec3(iB.x, 0.0, iB.y), right, up;
  vec2 size = iA.xy, q = position.xy;
  if (kind < 0.5) {
    // a flame stands upright on its foot, turned about the upright to the eye (and tipped a little to it from above)
    right = normalize(vec3(camRight.x, 0.0, camRight.z) + vec3(1e-4, 0.0, 0.0)); up = normalize(vec3(0.0, 1.0, 0.0) + camUp * 0.3);
    base += lean * (q.y * q.y);
  } else {
    // smoke, steam and sparks rise from where they start, over and over, and face the eye
    float rate = kind > 1.5 && kind < 2.5 ? 0.95 : 0.36;
    float u = fract(time * rate * (0.75 + 0.5 * fract(seed * 7.13)) + seed);
    right = camRight; up = camUp; q.y -= 0.5;
    if (kind > 1.5 && kind < 2.5) {
      base += vec3(sin(seed * 50.0 + u * 9.0) * 0.16, u * size.y, cos(seed * 37.0 + u * 7.0) * 0.16) + lean * u;
      size = vec2(size.x); alpha *= 1.0 - u * u;
    } else {
      base += vec3(sin(seed * 40.0 + u * 3.0) * 0.14 * u, u * size.y, cos(seed * 31.0 + u * 2.0) * 0.14 * u) + lean * (u * 1.6);
      size = vec2(size.x * (0.4 + 1.0 * u)); alpha *= smoothstep(0.0, 0.18, u) * (1.0 - u);
    }
  }
  vec3 p = base + normalize(cameraPosition - base) * iB.w + right * (q.x * size.x) + up * (q.y * size.y);
  vUv = vec2(position.x + 0.5, position.y); vP = vec3(seed, kind, alpha);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = `
uniform sampler2D noise; uniform float time;
varying vec2 vUv; varying vec3 vP;
void main() {
  float seed = vP.x, kind = vP.y;
  vec4 col;
  if (kind < 0.5) {
    // How hot each part of the sheet is: hottest low down in its middle, cooler up it and out to its sides, which
    // are soft, so that sheets standing side by side are one fire and not several. The pattern slides up through
    // it and tears it, a little at the foot and more and more towards the top, where it is split into tongues.
    vec2 uv = vUv;
    float n1 = texture2D(noise, vec2(uv.x * 0.8 + seed * 7.3, uv.y * 0.6 - time * 1.05 - seed * 3.1)).r;
    float n2 = texture2D(noise, vec2(uv.x * 2.2 - seed * 2.3, uv.y * 1.5 - time * 1.7)).g, n = n1 * 0.55 + n2 * 0.45;
    float x = abs((uv.x - 0.5) * 2.0 + (n1 - 0.5) * (0.2 + uv.y));
    float h = (1.0 - smoothstep(0.1, 1.0, x + uv.y * uv.y * 0.7)) * 1.15 + (n - 0.5) * (0.6 + 1.3 * uv.y) - uv.y * 0.3;
    h *= smoothstep(0.0, 0.1, uv.y);
    vec3 c = mix(${lin(1.0, 0.25, 0.03)}, ${lin(1.0, 0.47, 0.05)}, smoothstep(0.15, 0.4, h));
    c = mix(c, ${lin(1.0, 0.74, 0.16)}, smoothstep(0.45, 0.8, h));
    c = mix(c, ${lin(1.0, 0.93, 0.6)}, smoothstep(0.9, 1.2, h));
    c = mix(c, ${lin(0.78, 0.13, 0.03)}, smoothstep(0.45, 1.0, uv.y) * (1.0 - smoothstep(0.35, 0.8, h)));      // the tips are a duller red
    col = vec4(c, smoothstep(0.14, 0.5, h) * vP.z);
  } else if (kind > 1.5 && kind < 2.5) {
    col = vec4(${lin(1.0, 0.78, 0.32)}, (1.0 - smoothstep(0.2, 0.5, length(vUv - 0.5))) * vP.z);
  } else {
    float n = texture2D(noise, vUv * 0.6 + vec2(seed * 3.0, seed * 5.0 - time * 0.12)).r;
    float a = 1.0 - smoothstep(0.35, 1.0, length(vUv - 0.5) * 2.0 + (n - 0.5) * 0.6);
    col = kind < 1.5 ? vec4(${lin(0.13, 0.12, 0.11)} + n * 0.02, a * vP.z * 0.6) : vec4(${lin(0.86, 0.86, 0.84)}, a * vP.z * 0.5);
  }
  if (col.a < 0.02) discard;
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

/**
 * A patch of burned flesh, a unit across, facing +Z: the skin is gone and the meat under it shows, raw and wet, in
 * lumps no two the same red, with fat among them and a blister or two, inside a rim of black crust. Low, so that it
 * lies on a body (and bent round it when it is put there: `scar`). One shape with its colours in it; every one made
 * has the same number of points. (The first version was mostly crust with flakes of skin standing up from it: on a
 * body already burned dark it read as black spikes.)
 */
function burnGeometry(seed) {
  let sd = seed >>> 0; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), R = (a, b) => a + rnd() * (b - a);
  const parts = [], paint = (geo, r0, g0, b0, uneven = 0.12) => {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) { const k = 1 + R(-uneven, uneven); _c.setRGB(Math.min(1, r0 * k), Math.min(1, g0 * k), Math.min(1, b0 * k), THREE.SRGBColorSpace); for (let j = i; j < i + 3 && j < n; j++) { col[j * 3] = _c.r; col[j * 3 + 1] = _c.g; col[j * 3 + 2] = _c.b; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); if (g !== geo) geo.dispose();
  };
  const CHAR = [[0.07, 0.055, 0.045], [0.12, 0.07, 0.05], [0.05, 0.04, 0.04]], FAT = [[0.88, 0.72, 0.5], [0.84, 0.6, 0.5]];
  const MEAT = [[0.74, 0.13, 0.11], [0.6, 0.08, 0.08], [0.82, 0.24, 0.2], [0.5, 0.055, 0.065], [0.86, 0.36, 0.3], [0.68, 0.1, 0.12]];
  // the bed of the wound: a low dark red mound, its edge uneven
  { const g = new THREE.SphereGeometry(1, 8, 2), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const k = 0.8 + 0.3 * rnd(); pos.setXYZ(i, pos.getX(i) * k, pos.getZ(i) * k, pos.getY(i) * 0.14); }
    paint(g, 0.33, 0.035, 0.035, 0.2); }
  // the rim: black crust round it, broken
  for (let i = 0; i < 6; i++) { const a = (i + R(-0.3, 0.3)) / 6 * 6.2832, d = R(0.74, 0.95), c = CHAR[i % 3];
    paint(new THREE.SphereGeometry(1, 4, 2).scale(R(0.2, 0.32), R(0.12, 0.2), R(0.05, 0.085)).rotateZ(a + 1.57).translate(Math.cos(a) * d, Math.sin(a) * d, 0.05), c[0], c[1], c[2], 0.25); }
  // the meat: lumps and short strands side by side, higher in the middle
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * 0.62, c = MEAT[Math.floor(rnd() * MEAT.length)], strand = rnd() < 0.5;
    const g = strand ? new THREE.SphereGeometry(1, 5, 3).scale(R(0.07, 0.11), R(0.2, 0.32), R(0.06, 0.09)).rotateZ(rnd() * 6.2832) : new THREE.SphereGeometry(1, 5, 3).scale(R(0.14, 0.24), R(0.13, 0.22), R(0.07, 0.12)).rotateZ(rnd() * 6.2832);
    paint(g.translate(Math.cos(a) * d, Math.sin(a) * d, 0.1 + (1 - d) * R(0.02, 0.09)), c[0], c[1], c[2], 0.16); }
  // fat, and a blister at the edge
  for (let i = 0; i < 3; i++) { const a = rnd() * 6.2832, d = i < 2 ? R(0.1, 0.55) : R(0.7, 0.9), c = FAT[i % 2];
    paint(new THREE.SphereGeometry(1, 4, 2).scale(R(0.07, 0.12), R(0.07, 0.12), R(0.05, 0.08)).translate(Math.cos(a) * d, Math.sin(a) * d, 0.13), c[0], c[1], c[2], 0.08); }
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o); col.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; g.dispose(); }
  return { pos, col, n };
}

export function makeFire(scene) {
  // ---- the cards: flames, smoke, sparks, steam ----
  const MOST = 200;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3), iA = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  for (const a of [iPos, iA, iB]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', iPos); geo.setAttribute('iA', iA); geo.setAttribute('iB', iB); geo.instanceCount = 0;
  const noise = noiseTexture();
  const mat = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, noise: { value: noise } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 13; mesh.visible = false; scene.add(mesh);
  let used = 0, time = 0;
  const card = (x, y, z, w, h, seed, kind, lx, lz, alpha, bias) => {
    if (used >= MOST) return;
    iPos.setXYZ(used, x, y, z); iA.setXYZW(used, w, h, seed, kind); iB.setXYZW(used, lx, lz, alpha, bias); used++;
  };
  // ---- what a fire leaves on the ground, and the warm light under one ----
  const scorch = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0907, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 8);
  scorch.frustumCulled = false; scorch.visible = false; scorch.count = 0; scorch.renderOrder = 11; scene.add(scorch);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,150,50,0.55)'); r.addColorStop(0.5, 'rgba(255,110,30,0.2)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const GLOWS = FIRE.most + FIRE.people;
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false }), GLOWS);
  glow.frustumCulled = false; glow.visible = false; glow.count = 0; glow.renderOrder = 12; scene.add(glow);
  let scorched = 0;
  // ---- burned flesh ----
  const BURNS = [11, 29, 47].map(burnGeometry), V = BURNS[0].n;
  const burnMat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, specular: 0x4a2a26, shininess: 36 });     // (wet)
  // (One point of it on one bone, kept in the scene and never seen: the program that draws burned flesh on a
  // skeleton is made when the place loads, with every other, and not the first time somebody burns.)
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(9, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(12, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const b = new THREE.Bone(), w = new THREE.SkinnedMesh(g, burnMat); w.add(b); w.bind(new THREE.Skeleton([b])); w.frustumCulled = false; w.visible = false; scene.add(w); }
  const scarred = [];                                                // the bodies that carry burns, oldest first
  const fires = [], people = [];
  const flameSeeds = (n) => Array.from({ length: n }, () => ({ a: rand(0, 6.28), r: Math.sqrt(Math.random()), seed: Math.random(), k: rand(0.75, 1.25) }));
  const ANCHORS = [...FIRE_BONES, 'hand_l', 'hand_r', 'foot_l', 'foot_r'];
  const api = {
    /** The fires on the ground (each { at, floor, t, life, r, by }), and the people alight (each { npc, t }). */
    fires, people,
    get burning() { return fires.length + people.length; },
    /** True when as many people are alight as may be at once (someone whose flames are sinking does not count). */
    get full() { let n = 0; for (const P of people) if (P.fade == null) n++; return n >= FIRE.people; },
    get marks() { return scorched; },
    /** How many cards were drawn last frame (flames, smoke and sparks together), and how many bodies carry burns. */
    get cards() { return used; }, get bodies() { return scarred.length; },
    /** A fire starts at `at` on the ground at height `floor`, set by `by` (who is to blame for what it does). */
    start(at, floor, by = null, life = FIRE.life) {
      if (fires.length >= FIRE.most) fires.shift();
      const F = { at: new THREE.Vector3(at.x, floor, at.z), floor, t: 0, life, r: FIRE.radius, by, flames: flameSeeds(12), smoke: flameSeeds(4), sparks: flameSeeds(5) };
      fires.push(F);
      // (The scorch is there from the start, under the flames, and stays.)
      const i = scorched % 8; _m.compose(_p.set(at.x, floor + 0.012, at.z), _q.identity(), _s.set(FIRE.radius * rand(0.95, 1.2), 1, FIRE.radius * rand(0.95, 1.2))); scorch.setMatrixAt(i, _m);
      scorched++; scorch.count = Math.min(8, scorched); scorch.instanceMatrix.needsUpdate = true; scorch.visible = true;
      return F;
    },
    /** Flames on a person, for as long as `npc.burning` says they are alight, as big on each part of them as it says. */
    ignite(npc) {
      if (people.some((P) => P.npc === npc) || api.full) return false;
      if (people.length >= FIRE.people + 2) { const i = people.findIndex((P) => P.fade != null); if (i >= 0) people.splice(i, 1); }
      const bones = ANCHORS.map((n) => npc.obj.getObjectByName(n) || null);
      let pack = 0; npc.obj.traverse((o) => { if (/^addon_.*(pack|satchel|ruck)/.test(o.name)) pack = 0.14; });
      people.push({ npc, t: 0, bones, pack, part: ANCHORS.map((n) => FIRE_BONES.indexOf(PART_OF(n))), flames: flameSeeds(ANCHORS.length), crown: flameSeeds(3), smoke: flameSeeds(5), sparks: flameSeeds(4), fade: null });
      return true;
    },
    /** A burst of steam where someone has gone into the water alight. */
    steam(at) { api.puffs = { x: at.x, y: at.y, z: at.z, t: 1.6, seeds: flameSeeds(6) }; },
    /** Each frame: every card is laid out again; a fire dies down over its last second and a half. */
    tick(dt) {
      time += dt; mat.uniforms.time.value = time % 1000;
      if (!fires.length && !people.length && !api.puffs) { if (mesh.visible) { mesh.visible = false; glow.visible = false; used = 0; } return; }
      used = 0; let glows = 0;
      const lit = (x, y, z, r, k) => { if (glows >= GLOWS || k <= 0.02) return; const f = r * (0.92 + 0.12 * Math.sin(time * 17 + x) + 0.08 * Math.sin(time * 29.3 + z)); _m.compose(_p.set(x, y + 0.02, z), _q.identity(), _s.set(f, 1, f)); glow.setMatrixAt(glows, _m); glow.setColorAt(glows, _c.setRGB(k, k, k)); glows++; };
      // (Smoke first, so that the flames are drawn over it.)
      for (const F of fires) { const k = Math.min(1, F.t / 0.5) * Math.min(1, (F.life - F.t) / 1.5); for (const T of F.smoke) card(F.at.x + Math.cos(T.a) * T.r * 0.3, F.floor + 0.55, F.at.z + Math.sin(T.a) * T.r * 0.3, 0.75 * T.k, 2.3, T.seed, 1, 0.25, 0.1, k, 0); }
      for (let n = people.length - 1; n >= 0; n--) {
        const P = people[n], B = P.npc.burning; P.t += dt;
        // (Out: the flames sink over two thirds of a second; smoke goes on rising from a body that has burned.)
        if (!B || B.out) { P.fade = (P.fade ?? 1) - dt / 0.65; P.smoulder = (P.smoulder ?? (B?.dead ? FIRE.smoulder : 2.5)) - dt; if ((P.fade <= 0 && P.smoulder <= 0) || !P.npc.obj.parent) { people.splice(n, 1); continue; } }
        P.k = Math.min(1, P.t / 0.25) * (P.fade != null ? Math.max(0, P.fade) : 1);
        P.mean = B ? B.mean : P.mean || 0; if (B) P.level = B.level;
        const e = P.bones[2]?.matrixWorld.elements || P.npc.obj.matrixWorld.elements, v = P.npc.state === 'dead' || !P.npc.agent ? null : P.npc.agent.velocity?.();
        P.x = e[12]; P.y = e[13]; P.z = e[14]; P.lx = v ? Math.max(-0.5, Math.min(0.5, -v.x * 0.13)) : 0; P.lz = v ? Math.max(-0.5, Math.min(0.5, -v.z * 0.13)) : 0;
        const sm = P.fade != null ? Math.min(1, Math.max(0, P.smoulder) / 2) * 0.7 * Math.min(1, P.mean * 2) : Math.min(1, P.mean * 1.6);
        if (sm > 0.03) for (const T of P.smoke) card(P.x + Math.cos(T.a) * T.r * 0.2, P.y + 0.25, P.z + Math.sin(T.a) * T.r * 0.2, (0.45 + 0.4 * P.mean) * T.k, 2.2, T.seed, 1, P.lx + 0.25, P.lz + 0.1, sm, 0);
      }
      if (api.puffs) { const S = api.puffs; S.t -= dt; if (S.t <= 0) api.puffs = null; else for (const T of S.seeds) card(S.x + Math.cos(T.a) * T.r * 0.3, S.y, S.z + Math.sin(T.a) * T.r * 0.3, 0.7 * T.k, 1.6, T.seed, 3, 0.1, 0.05, Math.min(1, S.t / 0.8), 0.1); }
      for (let n = fires.length - 1; n >= 0; n--) {
        const F = fires[n]; F.t += dt;
        if (F.t >= F.life) { fires.splice(n, 1); continue; }
        const k = Math.min(1, F.t / 0.35) * Math.min(1, (F.life - F.t) / 1.5);
        for (const T of F.flames) { const d = T.r * F.r * 0.85, big = 1 - 0.45 * T.r; card(F.at.x + Math.cos(T.a) * d, F.floor + 0.005, F.at.z + Math.sin(T.a) * d, 0.8 * T.k * big, 1.15 * T.k * big * (0.4 + 0.6 * k), T.seed, 0, 0.06, 0.02, k, 0.02); }
        for (const T of F.sparks) card(F.at.x + Math.cos(T.a) * T.r * 0.4, F.floor + 0.3, F.at.z + Math.sin(T.a) * T.r * 0.4, 0.035, 1.7, T.seed, 2, 0.2, 0.1, k, 0);
        lit(F.at.x, F.floor, F.at.z, 2.3, k);
      }
      for (const P of people) {
        if (!(P.k > 0.01) || !P.level) continue;
        const sc = P.npc.scale || 1;
        for (let i = 0; i < P.bones.length; i++) {
          const b = P.bones[i], lv = P.level[P.part[i]]; if (!b || lv < 0.03 || b.scale.x < 0.01) continue;
          const e = b.matrixWorld.elements, T = P.flames[i], g = Math.sqrt(lv), small = i >= FIRE_BONES.length ? 0.7 : 1;
          card(e[12], e[13] - 0.14 * sc, e[14], (0.4 + 0.3 * g) * T.k * sc * small, (0.42 + 0.62 * g) * T.k * sc * small * (0.75 + 0.25 * P.k), T.seed, 0, P.lx, P.lz, P.k * Math.min(1, lv * 4), (GIRTH[FIRE_BONES[P.part[i]]] * 1.5 + 0.1 + (P.part[i] < 3 ? P.pack : 0)) * sc);
        }
        // (All over them: tall flames stand above the whole body.)
        if (P.mean > 0.45) { const g = Math.min(1, (P.mean - 0.45) / 0.4); for (let i = 0; i < P.crown.length; i++) { const T = P.crown[i], b = P.bones[[3, 2, 0][i]]; if (!b) continue; const e = b.matrixWorld.elements; card(e[12], e[13] - 0.1 * sc, e[14], 0.78 * T.k * sc, (1.0 + 0.35 * i) * T.k * sc * g, T.seed, 0, P.lx * 1.4, P.lz * 1.4, P.k * g, 0.2 * sc); } }
        if (P.mean > 0.15) for (const T of P.sparks) card(P.x + Math.cos(T.a) * T.r * 0.2, P.y, P.z + Math.sin(T.a) * T.r * 0.2, 0.03, 1.5, T.seed, 2, P.lx, P.lz, P.k, 0.15);
        lit(P.x, P.npc.obj.position.y, P.z, 1.1 + 1.3 * P.mean, P.k * (0.4 + 0.6 * P.mean));
      }
      geo.instanceCount = used; iPos.needsUpdate = true; iA.needsUpdate = true; iB.needsUpdate = true; mesh.visible = used > 0;
      glow.count = glows; glow.visible = glows > 0; if (glows) { glow.instanceMatrix.needsUpdate = true; glow.instanceColor.needsUpdate = true; }
    },
    /** The fire on the ground that a point is in, or null (feet at `y`: a floor above or below is not in it). */
    at(x, y, z) { for (const F of fires) if (F.t > 0.2 && F.t < F.life - 0.8 && Math.hypot(x - F.at.x, z - F.at.z) < F.r && Math.abs(y - F.floor) < 1.2) return F; return null; },
    /** How far the nearest thing burning is from a point (metres; Infinity with nothing burning): for its sound. */
    nearest(p) { let d = Infinity; for (const F of fires) d = Math.min(d, Math.hypot(F.at.x - p.x, F.at.z - p.z)); for (const P of people) if (P.fade == null) d = Math.min(d, Math.hypot((P.x ?? 1e9) - p.x, (P.z ?? 1e9) - p.z)); return d; },
    /**
     * Burned flesh on a body (called a few times a second while they burn): as many patches as the fire has earned
     * (`levels`: how much of each part is burning), one or two more each call, each laid on the body's own surface
     * where a part of it is well alight, bent round the limb it is on, and fixed to that bone. Returns how many
     * they now carry.
     */
    scar(npc, levels) {
      const skin = npc.mesh; if (!skin?.isSkinnedMesh || !skin.skeleton || !skin.parent) return 0;
      let S = npc._burns;
      if (!S) {
        const g = new THREE.BufferGeometry(), N = FIRE.burns * V;
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
        g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(N * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
        g.setDrawRange(0, 0);
        const m = new THREE.SkinnedMesh(g, burnMat); m.frustumCulled = false; m.userData.wound = true; m.name = 'burns';
        skin.parent.add(m); m.bind(skin.skeleton, skin.bindMatrix);
        const bones = skin.skeleton.bones;
        // (What they carry on their back or wear on their head covers the skin there: no burn is put under it.)
        let pack = false, hat = false; npc.obj.traverse((o) => { if (/^addon_/.test(o.name)) { if (/pack|satchel|ruck/.test(o.name)) pack = true; else if (o.parent?.name === 'Head' || /scarf|cap|hat|hood/.test(o.name)) hat = true; } });
        S = npc._burns = { m, g, n: 0, part: bones.map((b) => FIRE_BONES.indexOf(PART_OF(b.name))), head: bones.findIndex((b) => b.name === 'Head'), pack, hat };
        scarred.push(npc);
        while (scarred.length > FIRE.bodies) { const old = scarred.shift(), O = old._burns; if (O) { O.m.removeFromParent(); O.g.dispose(); old._burns = null; } }
      }
      let sum = 0; for (let i = 0; i < levels.length; i++) sum += levels[i];
      const want = Math.min(FIRE.burns, Math.round(sum / levels.length * FIRE.burns * 1.15));
      if (S.n >= want) return S.n;
      npc.obj.updateWorldMatrix(true, true);
      const bones = skin.skeleton.bones, inv = skin.skeleton.boneInverses, sc = npc.scale || 1;
      for (let added = 0, tries = 0; added < 2 && S.n < want && tries < 24; tries++) {
        // A place on their surface: the middle of one of its triangles, as it is posed this instant.
        const onHead = !!npc.headMesh && S.head >= 0 && levels[FIRE_BONES.indexOf('Head')] > 0.45 && Math.random() < 0.16, src = onHead ? npc.headMesh : skin, sg = src.geometry, idx = sg.index;
        const t = Math.floor(Math.random() * (idx ? idx.count : sg.attributes.position.count) / 3) * 3, ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
        let bi = S.head;
        if (!onHead) { const si = sg.attributes.skinIndex, sw = sg.attributes.skinWeight; let w = -1; for (let k = 0; k < 4; k++) { const wk = sw.getComponent(ia, k); if (wk > w) { w = wk; bi = si.getComponent(ia, k); } } }
        const part = S.part[bi]; if (part < 0 || levels[part] < 0.45 || bones[bi].scale.x < 0.01) continue;
        src.getVertexPosition(ia, _a); src.getVertexPosition(ib, _b); src.getVertexPosition(ic, _d);
        src.localToWorld(_a); src.localToWorld(_b); src.localToWorld(_d);
        _n.subVectors(_b, _a).cross(_t.subVectors(_d, _a)); if (_n.lengthSq() < 1e-10) continue; _n.normalize();
        _p.copy(_a).add(_b).add(_d).multiplyScalar(1 / 3);
        if (S.pack || S.hat) { const yaw = npc.yaw ?? npc.obj.rotation.y, fwd = _n.x * Math.sin(yaw) + _n.z * Math.cos(yaw), name = FIRE_BONES[part]; if ((S.pack && /^(spine|pelvis)/.test(name) && fwd < 0.1) || (S.hat && name === 'Head' && (fwd < 0.35 || _n.y > 0.5))) continue; }
        _t.set(_n.y, -_n.x, 0); if (_t.lengthSq() < 0.01) _t.set(0, _n.z, -_n.y); _t.normalize().applyAxisAngle(_n, Math.random() * 6.2832); _u.crossVectors(_n, _t);
        // (As big as the part allows, and bent round it: its edge is as far below its middle as the limb curves away.)
        const girth = GIRTH[FIRE_BONES[part]] * sc, r = girth * (girth < 0.08 * sc ? rand(0.85, 1.25) : rand(0.7, 1.05)), bend = r / (2 * girth), B = BURNS[Math.floor(Math.random() * BURNS.length)];
        // from the world into the bone's own space, and from there to where the skeleton was bound
        _m.copy(bones[bi].matrixWorld).invert(); _m2.copy(inv[bi]).invert().multiply(_m);
        const pos = S.g.attributes.position, col = S.g.attributes.color, si = S.g.attributes.skinIndex, sw = S.g.attributes.skinWeight, o = S.n * V;
        for (let k = 0; k < V; k++) {
          const x = B.pos[k * 3], y = B.pos[k * 3 + 1], z = B.pos[k * 3 + 2] * 0.8 - (x * x + y * y) * bend + 0.02;
          _a.copy(_p).addScaledVector(_t, x * r).addScaledVector(_u, y * r).addScaledVector(_n, z * r).applyMatrix4(_m2);
          pos.setXYZ(o + k, _a.x, _a.y, _a.z); col.setXYZ(o + k, B.col[k * 3], B.col[k * 3 + 1], B.col[k * 3 + 2]); si.setXYZW(o + k, bi, 0, 0, 0); sw.setXYZW(o + k, 1, 0, 0, 0);
        }
        S.n++; added++;
        for (const at of [pos, col, si, sw]) { at.addUpdateRange?.(o * at.itemSize, V * at.itemSize); at.needsUpdate = true; }
        S.g.setDrawRange(0, S.n * V);
      }
      return S.n;
    },
    /** Nothing burning, no scorch, no burned flesh (leaving a place). */
    clear() {
      fires.length = 0; people.length = 0; api.puffs = null; scorched = 0; scorch.count = 0; scorch.visible = false; mesh.visible = false; glow.visible = false; glow.count = 0; used = 0; geo.instanceCount = 0;
      for (const n of scarred) if (n._burns) { n._burns.m.removeFromParent(); n._burns.g.dispose(); n._burns = null; }
      scarred.length = 0;
    },
    dispose() { api.clear(); mesh.removeFromParent(); scorch.removeFromParent(); glow.removeFromParent(); geo.dispose(); mat.dispose(); noise.dispose(); scorch.geometry.dispose(); scorch.material.dispose(); glow.geometry.dispose(); glow.material.dispose(); glowTex.dispose(); burnMat.dispose(); },
  };
  return api;
}

/** Scorched: a person's own materials darkened towards char by `k` (0 none .. 1 burned black, with the red of raw
 *  flesh left in it). Their materials are made their own the first time, so nobody else who shares them changes. */
export function char(npc, k) {
  const C = (npc._char ??= (() => {
    const list = [];
    npc.obj.traverse((o) => {
      if (!o.isMesh || o.userData.wound || o.userData.stump) return;
      const own = (m) => { const c = m.clone(); list.push({ m: c, base: m.color ? m.color.clone() : null }); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
    return { list, k: 0 };
  })());
  if (k <= C.k) return C.k;
  C.k = Math.min(1, k);
  for (const { m, base } of C.list) if (base) m.color.setRGB(base.r * (1 - 0.85 * C.k), base.g * (1 - 0.93 * C.k), base.b * (1 - 0.95 * C.k));
  return C.k;
}
