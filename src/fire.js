// Fire (D-091; Matt, Dec 18: "Oil lanterns can be thrown and possibly cause a fire if they break"; his card: "Small
// fire, if thrown at a person it lights them on fire and they try to put it out. May need gore for being burned
// too"; and after playing it: "the fire needs to be a little more realistic. Right now it shows up as multiple little
// fireballs on a person's body. I would like it to engulf them or slowly start to engulf them if they can't get the
// fire out ... If they're unable to get it put out then they need to engulf and the body should show fleshy, gross,
// burn damage").
//
// A small fire on the ground: the oil of one lantern burning where it spilled. It burns out by itself, hurts whoever
// stands in it, frightens people near it, and does not spread over the ground, though loose things beside it catch (src/blaze.js, D-138). On a person it does spread: it
// catches where the oil landed and climbs over them, limb by limb, until it is all over them (FIRE.engulf seconds)
// unless they get it out: in water, or by rolling on the ground, which does not always work (src/npc.js `ignite`,
// BURN). Whoever it engulfs dies, and the body burns on for a while.
//
// The rules are FIRE (who is hurt and how much is worked out in src/main.js `fireTick`, by everyone's own sheet;
// what someone alight does about it is src/npc.js). What a fire looks like is here (D-094; Matt, Dec 19, of the
// first version, which was flat sheets of flame turned to the eye: "still just kind of corny and doesn't match the
// game environment well. I don't need photorealistic but it needs to be believable", with a picture of what he
// wants: flame that wraps the body and has a shape of its own, a solid heart and thin tips, a glow where the oil
// burns, dark smoke in lumps, burning oil splashed on the ground, embers):
//  - tongues: flames with a shape of their own. Each is a small solid thing of a few flat sides that stands on its
//    foot, twists and throws its tip about, painted in hard bands (a pale heart, yellow, orange, a red edge), solid
//    at its heart and thin at its tip. On the ground they stand in the oil; on a person they stand all along the
//    limbs and the trunk, more and bigger as the fire spreads, and trail behind someone running.
//  - the skin of fire: the person's own body drawn once more over itself, swollen a little, wherever the fire has
//    reached, so the fire follows every limb as it moves and has their outline; torn, so the body shows through.
//  - smoke in dark lumps with flat sides, lit from below; sparks; a star of light where it catches.
//  - burning oil: a pool the shape of a splash on the ground under a fire.
//    None of it lights anything (a real light would cost the Chromebook a pause each time one was lit); a warm glow
//    is laid on the ground instead.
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
  scare: 7, calm: 9, spare: 8, most: 7, people: 4, burns: 28, bodies: 8 };

/**
 * The fire-damage table (D-091; Matt's numbers, Dec 18). ON since phase 2, build 4 (D-113; Matt's card, Dec 20: "Yes,
 * as the last build"), with the fire's new look, so both are judged together by play. The lint fails the build if it
 * is switched off again. Off (`fireRules.on` false: only the checks that test fire as it was turn it off), fire is
 * what FIRE (above) and BURN (src/burn.js) make it.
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
 * Built on Dec 19 (D-093): `broke`, `setFire` and `fireTick` in src/main.js read it, and `ignite` and
 * `burnStep` in src/npc.js run a burn by it (src/burn.js has the sums).
 */
export const ENABLE_FIRE_DAMAGE_TABLE = true;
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
/** Whether the table is in force right now: the flag above (the menu's switch for trying it is gone, D-113).
 *  Everything that reads the table asks this; a check may turn it off for as long as it runs. */
export const fireRules = { on: ENABLE_FIRE_DAMAGE_TABLE };
/** Which entry of the table a thing that breaks into fire goes by (src/shards.js kinds). */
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

// ---- what is drawn (D-094) ----
// Four colours, hottest first, and the same in everything that burns: the pale heart of a flame, yellow, orange,
// and the red of its edge. Each is laid in a band with a hard edge to the next, as a painter would lay it, and not
// run together.
const PALE = lin(1.0, 0.95, 0.66), YEL = lin(1.0, 0.8, 0.22), ORA = lin(1.0, 0.52, 0.07), RED = lin(0.93, 0.27, 0.04);

/**
 * A tongue of flame, a unit tall and a unit across at its widest, standing on its foot at the origin: a pointed
 * shape of `sides` flat sides, fattest a third of the way up, each ring of it turned a little further round than
 * the one below. Every triangle faces out.
 */
function tongueGeometry(sides = 5) {
  const T = [0, 0.1, 0.28, 0.5, 0.72, 0.89, 1], R = [0, 0.6, 1, 0.82, 0.5, 0.24, 0], v = [];
  const at = (i, s) => { const a = (s % sides) / sides * 6.2832 + i * 0.35; return [Math.cos(a) * R[i] * 0.5, T[i], Math.sin(a) * R[i] * 0.5]; };
  const tri = (a, b, c) => {
    // (turned to face away from the middle, whichever way round it was given)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const nx = uy * wz - uz * wy, nz = ux * wy - uy * wx, mx = (a[0] + b[0] + c[0]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
    if (nx * mx + nz * mz < 0) v.push(...a, ...c, ...b); else v.push(...a, ...b, ...c);
  };
  for (let i = 0; i < T.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = at(i, s), b = at(i, s + 1), c = at(i + 1, s), d = at(i + 1, s + 1);
    if (R[i] > 0) tri(a, b, c);
    if (R[i + 1] > 0) tri(b, d, c);
  }
  return new THREE.Float32BufferAttribute(v, 3);
}

// Tongues. Each has a foot (where it stands), a width and a height, a number of its own, how hot it is, which way
// and how far its top leans (someone running trails their flames), how much of it shows, and how far a loose one
// rises as it shrinks to nothing (0: it stays on its foot).
const TONGUE_VERT = `
uniform float time;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec3 vN; varying vec3 vV; varying vec4 vP;
void main() {
  float t = position.y, seed = iA.z, alpha = iB.z;
  float ph = time * (4.5 + 3.0 * fract(seed * 7.13)) + seed * 43.0;
  float w = iA.x, h = iA.y * (0.82 + 0.2 * sin(ph * 0.83) + 0.1 * sin(ph * 2.1 + 1.7));
  // it turns about its own upright, more towards the tip, and the turning comes and goes
  float tw = seed * 31.4 + t * (0.9 + sin(ph * 0.5) * 0.7);
  float c = cos(tw), s = sin(tw);
  vec3 p = vec3((position.x * c - position.z * s) * w, t * h, (position.x * s + position.z * c) * w);
  vec3 n = vec3(position.x * c - position.z * s, 0.12, position.x * s + position.z * c);
  // waves run up it and throw the tip about; the foot stays where it is
  float sw = t * t;
  p.x += (sin(ph * 1.3 - t * 4.2) * 0.55 + sin(ph * 2.9 - t * 7.5) * 0.25) * w * 1.15 * sw;
  p.z += (cos(ph * 1.07 - t * 3.6) * 0.55 + sin(ph * 2.3 - t * 6.3) * 0.25) * w * 1.15 * sw;
  p.xz += iB.xy * (sw * h);
  if (iB.w > 0.0) {
    float u = fract(time * 1.15 * (0.7 + 0.6 * fract(seed * 3.7)) + seed * 5.0);
    p *= 1.0 - 0.85 * u; p.y += u * iB.w; p.xz += iB.xy * (u * iB.w); alpha *= 1.0 - u * u;
  }
  vec4 mv = viewMatrix * vec4(iPos + p, 1.0);
  vN = mat3(viewMatrix) * n; vV = -mv.xyz;
  vP = vec4(t, seed, alpha, iA.w);
  gl_Position = projectionMatrix * mv;
}`;
const TONGUE_FRAG = `
uniform sampler2D noise; uniform float time;
varying vec3 vN; varying vec3 vV; varying vec4 vP;
void main() {
  float t = vP.x, seed = vP.y;
  // How hot each part of it looks: hottest where it faces the eye and low down (its heart, seen through its
  // sides), cooler round its edge and up towards its tip. A pattern sliding up through it breaks the bands.
  float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float n = texture2D(noise, vec2(seed * 3.7 + f * 0.35, t * 0.7 - time * 0.9)).r;
  float h = f * (0.85 - 0.55 * t) + (1.0 - t) * 0.42 + vP.w * 0.16 + (n - 0.5) * 0.36;
  vec3 c = mix(${RED}, ${ORA}, smoothstep(0.36, 0.4, h));
  c = mix(c, ${YEL}, smoothstep(0.74, 0.78, h));
  c = mix(c, ${PALE}, smoothstep(1.12, 1.17, h));
  // solid at the heart, thinner at the edge, and thin to nothing at the tip
  float a = vP.z * (0.7 + 0.3 * smoothstep(0.36, 0.6, h)) * (1.0 - 0.8 * smoothstep(0.72, 1.0, t));
  if (a < 0.02) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

// Smoke: dark lumps with flat sides that rise from where they start, swell, turn and thin away, over and over.
// Each has a place, a size, how far it rises, a number of its own, how much of it shows, which way it drifts, how
// fast it goes, and how much of the fire's light is on its underside.
const PUFF_VERT = `
uniform float time;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec3 vW; varying vec3 vP;
void main() {
  float seed = iA.z;
  float u = fract(time * iB.z * (0.75 + 0.5 * fract(seed * 7.13)) + seed);
  // no two lumps the same shape: each corner pushed out or in by its own amount
  vec3 p = position * (1.0 + 0.32 * sin(dot(position, vec3(12.9898, 78.233, 37.719)) * 3.0 + seed * 50.0));
  float a1 = seed * 20.0 + time * (0.3 + 0.5 * fract(seed * 3.3)), c1 = cos(a1), s1 = sin(a1);
  p = vec3(p.x * c1 - p.z * s1, p.y, p.x * s1 + p.z * c1);
  float c2 = cos(seed * 9.0), s2 = sin(seed * 9.0);
  p = vec3(p.x, p.y * c2 - p.z * s2, p.y * s2 + p.z * c2);
  vec3 world = iPos + vec3(sin(seed * 40.0 + u * 3.0) * 0.18 * u, u * iA.y, cos(seed * 31.0 + u * 2.3) * 0.18 * u)
    + vec3(iB.x, 0.0, iB.y) * (u * 1.6) + p * (iA.x * (0.3 + 0.95 * u));
  vW = world; vP = vec3(u, iA.w * smoothstep(0.04, 0.16, u) * (1.0 - smoothstep(0.55, 1.0, u)), iB.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;
const PUFF_FRAG = `
varying vec3 vW; varying vec3 vP;
void main() {
  // each flat side has one shade: lighter the more it faces the sky, and lit from below by the fire while it is low
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  float up = n.y * 0.5 + 0.5;
  vec3 c = mix(${lin(0.05, 0.045, 0.042)}, ${lin(0.23, 0.22, 0.21)}, up) * (1.0 + 0.9 * vP.x);
  c += ${lin(0.7, 0.24, 0.04)} * (vP.z * pow(1.0 - vP.x, 4.0) * (1.0 - up) * 0.16);
  float a = vP.y * 0.74;
  if (a < 0.02) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

// The skin of fire on someone alight: their own body drawn once more over itself, pushed out from its surface and
// its upper edges drawn up into points, wherever the fire has reached (each bone of the skeleton has its share,
// `lv`; the head, which is a shape of its own, has `head`). A pattern climbing through it says where it burns
// bright, where it is only an orange film, and where it is torn open and the body shows through. Edge-on to the
// eye it is brighter and more solid, so someone burning has an outline of fire.
const SHELL_BONES = 96;
const SHELL_VERT = `
uniform float time; uniform sampler2D noise; uniform float lv[${SHELL_BONES}]; uniform float head; uniform float sc;
varying vec3 vW; varying vec3 vWN; varying float vL;
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  float L = head;
  #ifdef USE_SKINNING
    vec4 bi = min(skinIndex, vec4(${SHELL_BONES - 1}.0));
    L = skinWeight.x * lv[int(bi.x)] + skinWeight.y * lv[int(bi.y)] + skinWeight.z * lv[int(bi.z)] + skinWeight.w * lv[int(bi.w)];
  #endif
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  float n1 = textureLod(noise, vec2(wp.x * 1.3 + wp.z * 1.1, wp.y * 0.9 - time * 0.8), 0.0).r;
  float n2 = textureLod(noise, vec2(wp.z * 2.1 - wp.x * 0.7, wp.y * 1.7 - time * 1.4), 0.0).g;
  float g = smoothstep(0.0, 0.3, L);
  wp.xyz += wn * (sc * g * (0.008 + 0.03 * n1)) + vec3(0.0, sc * g * 0.3 * n2 * n2 * n2 * (0.35 + 0.65 * max(wn.y, 0.0)), 0.0);
  vW = wp.xyz; vWN = wn; vL = L;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const SHELL_FRAG = `
uniform float time; uniform sampler2D noise; uniform float k;
varying vec3 vW; varying vec3 vWN; varying float vL;
void main() {
  if (vL < 0.02) discard;
  float f = 1.0 - clamp(abs(dot(normalize(vWN), normalize(cameraPosition - vW))), 0.0, 1.0);
  float n1 = texture2D(noise, vec2(vW.x * 1.6 + vW.z * 1.3, vW.y * 1.1 - time * 1.0)).r;
  float n2 = texture2D(noise, vec2(vW.z * 3.1 - vW.x * 1.2, vW.y * 2.4 - time * 1.9)).g;
  float h = vL * (0.2 + 1.05 * (n1 * 0.6 + n2 * 0.4)) + f * f * 0.42 * vL;
  vec3 c = mix(${RED}, ${ORA}, smoothstep(0.6, 0.64, h));
  c = mix(c, ${YEL}, smoothstep(0.86, 0.9, h));
  c = mix(c, ${PALE}, smoothstep(1.12, 1.16, h));
  float a = smoothstep(0.41, 0.45, h) * (0.74 + 0.22 * smoothstep(0.6, 0.86, h)) * k;
  if (a < 0.02) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

// ---- The fire on people, as the fireplace draws its fire (phase 2, build 4, D-113; Matt, Dec 19, of the pub's
// fire: "For the fire on people's bodies when I throw an object at them, I want it to look more like the fire in the
// fireplace. That fire is really good") ----
// The fireplace's flame (src/models/furniture.js `makeFire`): a soft shape drawn by a small program on crossed cards,
// a pale-yellow heart running to orange at its edge, no hard outline, flickering and licking upwards, added to what
// is behind it. Here each flame is two such cards crossed, standing upright on the limb where it burns (never
// turned to the eye: Matt, Dec 19, "never flat sheets that turn to face you"), every flame on every person drawn in
// one go. Each has a foot, a width and a height, a number of its own, how hot it is, which way its top leans, how
// much of it shows, and how far a loose one rises as it goes.
// (In full sun the flames are turned down by this share, so their yellow and orange still read against a bright
// day: Matt's card, Dec 20, "A bit less in daylight". At dusk, at night and indoors they are as the fireplace's.)
const FIRE_LOOK_SUN = '0.32';
const WISP_DEEP = 'vec3(0.95, 0.28, 0.04)', WISP_PALE = 'vec3(1.0, 0.82, 0.38)';
const WISP_VERT = `
uniform float time;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec2 vUv; varying vec3 vP;
void main() {
  float t = position.y, seed = iA.z, alpha = iB.z;
  float ph = time * (2.6 + 1.6 * fract(seed * 7.13)) + seed * 40.0;
  float h = iA.y * (0.86 + 0.14 * sin(ph * 0.9) + 0.07 * sin(ph * 2.3 + 1.1));
  float a = seed * 6.2832 + 0.3 * sin(ph * 0.37);
  vec2 xz = vec2(position.x * cos(a) - position.z * sin(a), position.x * sin(a) + position.z * cos(a));
  vec3 p = vec3(xz.x * iA.x, t * h, xz.y * iA.x);
  p.xz += iB.xy * (t * t * h);
  p.x += sin(ph * 1.3 - t * 3.1) * 0.14 * iA.x * t; p.z += cos(ph * 1.1 - t * 2.7) * 0.14 * iA.x * t;
  if (iB.w > 0.0) {
    float u = fract(time * 1.1 * (0.7 + 0.6 * fract(seed * 3.7)) + seed * 5.0);
    p *= 1.0 - 0.8 * u; p.y += u * iB.w; p.xz += iB.xy * (u * iB.w); alpha *= 1.0 - u * u;
  }
  vUv = vec2(position.x + position.z + 0.5, t); vP = vec3(seed, alpha, iA.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(iPos + p, 1.0);
}`;
const WISP_FRAG = `
uniform sampler2D noise; uniform float time; uniform float sun;
varying vec2 vUv; varying vec3 vP;
void main() {
  float seed = vP.x;
  float n = texture2D(noise, vec2(vUv.x * 0.9 + seed * 3.7, vUv.y * 0.55 - time * 0.95)).r * 0.6 + texture2D(noise, vec2(vUv.x * 1.9 + seed * 1.3, vUv.y * 1.15 - time * 1.6)).g * 0.4;
  float width = 0.48 * (1.0 - vUv.y * 0.8) + 0.04;
  float body = 1.0 - smoothstep(width * 0.55, width, abs(vUv.x - 0.5 + (n - 0.5) * 0.2 * vUv.y));
  float f = body * (1.0 - smoothstep(0.25, 0.95, vUv.y + (n - 0.5) * 0.55)) * smoothstep(0.0, 0.08, vUv.y) * vP.y;
  if (f < 0.01) discard;
  vec3 col = mix(${WISP_DEEP}, ${WISP_PALE}, smoothstep(0.3, 0.95, f * (0.8 + 0.4 * vP.z)));
  gl_FragColor = vec4(col * f * 0.95 * (1.0 - ${FIRE_LOOK_SUN} * sun), f);
}`;
// The skin of fire, soft: the same body drawn over itself, but in the fireplace's colours, with soft edges and added
// to the body under it, brightest at its outline and where the fire is fullest, so the body shows through it as if
// through flame. Torn open where the pattern climbing through it is thin.
const SHELL_SOFT_FRAG = `
uniform float time; uniform sampler2D noise; uniform float k; uniform float sun;
varying vec3 vW; varying vec3 vWN; varying float vL;
void main() {
  if (vL < 0.02) discard;
  float f = 1.0 - clamp(abs(dot(normalize(vWN), normalize(cameraPosition - vW))), 0.0, 1.0);
  float n1 = texture2D(noise, vec2(vW.x * 1.6 + vW.z * 1.3, vW.y * 1.1 - time * 1.0)).r;
  float n2 = texture2D(noise, vec2(vW.z * 3.1 - vW.x * 1.2, vW.y * 2.4 - time * 1.9)).g;
  float h = vL * (0.45 + 0.9 * (n1 * 0.6 + n2 * 0.4)) + f * f * 0.55 * vL;
  float a = smoothstep(0.48, 1.15, h) * k;
  if (a < 0.01) discard;
  vec3 col = mix(${WISP_DEEP}, ${WISP_PALE}, smoothstep(0.85, 1.35, h));
  gl_FragColor = vec4(col * a * 0.95 * (1.0 - ${FIRE_LOOK_SUN} * sun), a);
}`;
/**
 * How the fire on people is drawn (D-113). style: 'A' the soft skin of fire alone; 'B' the skin and soft flames
 * standing on the limbs; 'C' as B, with tall flames over the head and shoulders once they are mostly alight.
 * Matt's card, Dec 20: "B: skin plus flames". sun: how much full sun turns them down (as FIRE_LOOK_SUN, which the
 * programs are built with). near, far: metres from the eye past which someone alight has half their flames, and then only the skin (Matt's
 * card, Dec 20: "Fewer flames far off"). crown: how tall the flames over the head stand in C, against B.
 */
export const FIRE_LOOK = { style: 'B', near: 15, far: 30, crown: 1.7, sun: 0.32 };

// Burning oil on the ground: a pool the shape of a splash, with drops thrown out round it, flat on the floor. It
// burns from its middle; its rim and the drops are oil, dark and wet. Each has a place, a size, a number of its
// own, and how well it is alight.
const POOL_VERT = `
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec2 vUv; varying vec2 vP;
void main() {
  vUv = position.xz; vP = vec2(iA.y, iA.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(iPos + vec3(position.x * iA.x, 0.0, position.z * iA.x), 1.0);
}`;
const POOL_FRAG = `
uniform sampler2D noise; uniform float time;
varying vec2 vUv; varying vec2 vP;
void main() {
  float seed = vP.x, k = vP.y, r = length(vUv), ang = atan(vUv.y, vUv.x);
  float edge = 0.6 + 0.14 * sin(ang * 3.0 + seed * 20.0) + 0.1 * sin(ang * 7.0 + seed * 7.0) + 0.07 * sin(ang * 13.0 + seed * 3.0);
  float inside = 1.0 - smoothstep(edge - 0.03, edge, r);
  for (int i = 0; i < 6; i++) {
    float fi = float(i), a = fi * 1.047 + seed * 9.0 + sin(seed * 31.0 + fi * 2.4) * 0.4, s = 0.03 + 0.04 * fract(seed * 5.1 + fi * 0.61);
    inside = max(inside, 1.0 - smoothstep(s - 0.012, s, length(vUv - vec2(cos(a), sin(a)) * (0.8 + 0.14 * fract(seed * 13.7 + fi * 0.37)))));
  }
  if (inside < 0.02) discard;
  float n1 = texture2D(noise, vUv * 0.9 + vec2(seed * 3.0, -time * 0.25)).r, n2 = texture2D(noise, vUv * 2.3 - vec2(time * 0.4, seed)).g;
  float h = (1.0 - r / max(edge, 0.3)) * 0.95 + (n1 - 0.5) * 0.7 + (n2 - 0.5) * 0.3;
  vec3 c = mix(${RED}, ${ORA}, smoothstep(0.2, 0.24, h));
  c = mix(c, ${YEL}, smoothstep(0.5, 0.54, h));
  c = mix(c, ${PALE}, smoothstep(0.84, 0.88, h));
  vec3 oil = ${lin(0.16, 0.085, 0.03)} + ${lin(0.5, 0.3, 0.1)} * smoothstep(0.62, 0.7, n2) * 0.35;
  gl_FragColor = vec4(mix(oil, c, smoothstep(0.02, 0.08, h) * k), inside * min(1.0, 0.15 + k * 3.0) * 0.94);
  #include <colorspace_fragment>
}`;

// The small flat things, each a card turned to the eye: a spark (2: a hot square stood on its corner, rising from
// where it starts, over and over), steam (3), the flash where a fire catches (4: a star), and a spark thrown out by
// it (5: as 2, but where it is put). Each has a place, a size, a number of its own, a kind, which way it drifts,
// how much of it shows, and how far towards the eye it stands.
const CARD_VERT = `
uniform float time;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB;
varying vec2 vUv; varying vec3 vP;
void main() {
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float kind = iA.w, seed = iA.z, alpha = iB.z;
  vec3 base = iPos, lean = vec3(iB.x, 0.0, iB.y);
  vec2 size = vec2(iA.x), q = vec2(position.x, position.y - 0.5);
  if (kind < 2.5) {
    float u = fract(time * 0.95 * (0.75 + 0.5 * fract(seed * 7.13)) + seed);
    base += vec3(sin(seed * 50.0 + u * 9.0) * 0.16, u * iA.y, cos(seed * 37.0 + u * 7.0) * 0.16) + lean * u;
    alpha *= 1.0 - u * u;
  } else if (kind < 3.5) {
    float u = fract(time * 0.36 * (0.75 + 0.5 * fract(seed * 7.13)) + seed);
    base += vec3(sin(seed * 40.0 + u * 3.0) * 0.14 * u, u * iA.y, cos(seed * 31.0 + u * 2.0) * 0.14 * u) + lean * (u * 1.6);
    size *= 0.4 + 1.0 * u; alpha *= smoothstep(0.0, 0.18, u) * (1.0 - u);
  }
  vec3 p = base + normalize(cameraPosition - base) * iB.w + camRight * (q.x * size.x) + camUp * (q.y * size.y);
  vUv = vec2(position.x + 0.5, position.y); vP = vec3(seed, kind, alpha);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const CARD_FRAG = `
uniform sampler2D noise; uniform float time;
varying vec2 vUv; varying vec3 vP;
void main() {
  float seed = vP.x, kind = vP.y;
  vec2 d = vUv - 0.5;
  vec4 col;
  if (kind < 2.5 || kind > 4.5) {
    float r = abs(d.x) + abs(d.y);
    col = vec4(mix(${ORA}, ${PALE}, 1.0 - smoothstep(0.08, 0.36, r)), (1.0 - smoothstep(0.4, 0.5, r)) * vP.z);
  } else if (kind < 3.5) {
    float n = texture2D(noise, vUv * 0.6 + vec2(seed * 3.0, seed * 5.0 - time * 0.12)).r;
    col = vec4(${lin(0.86, 0.86, 0.84)}, (1.0 - smoothstep(0.35, 1.0, length(d) * 2.0 + (n - 0.5) * 0.6)) * vP.z * 0.5);
  } else {
    // eight points, four of them long, a pale heart
    float r = length(d) * 2.0, ang = atan(d.y, d.x);
    float edge = 0.24 + 0.5 * pow(abs(cos(ang * 4.0 + seed * 6.2832)), 9.0) + 0.26 * pow(abs(cos(ang * 2.0 + seed * 3.1 + 0.6)), 24.0);
    vec3 c = mix(${ORA}, ${YEL}, 1.0 - smoothstep(edge * 0.55, edge * 0.6, r));
    c = mix(c, ${PALE}, 1.0 - smoothstep(edge * 0.3, edge * 0.35, r));
    col = vec4(c, (1.0 - smoothstep(edge - 0.04, edge, r)) * vP.z);
  }
  if (col.a < 0.02) discard;
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

/** One kind of thing drawn many times in one go: `put` lays the next one, `flush` hands the frame's lot to be drawn. */
function instanced(scene, base, most, vertexShader, fragmentShader, uniforms, order, extra = {}) {
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', base);
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3), iA = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
  for (const a of [iPos, iA, iB]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iPos', iPos); geo.setAttribute('iA', iA); geo.setAttribute('iB', iB); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, ...extra });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; scene.add(mesh);
  const S = {
    n: 0, most, mesh,
    put(x, y, z, a0, a1, a2, a3, b0, b1, b2, b3) { if (S.n >= most) return; iPos.setXYZ(S.n, x, y, z); iA.setXYZW(S.n, a0, a1, a2, a3); iB.setXYZW(S.n, b0, b1, b2, b3); S.n++; },
    flush() { geo.instanceCount = S.n; mesh.visible = S.n > 0; if (S.n) { iPos.needsUpdate = true; iA.needsUpdate = true; iB.needsUpdate = true; } },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
  return S;
}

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
  const noise = noiseTexture();
  const timeU = { value: 0 }, noiseU = { value: noise }, sunU = { value: 0 };
  let time = 0, drawn = 0;
  // ---- the pieces of a fire: burning oil, smoke, tongues, and the small flat things ----
  const pools = instanced(scene, new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, -1, 0, -1], 3), FIRE.most + 1, POOL_VERT, POOL_FRAG, { time: timeU, noise: noiseU }, 11.5,
    { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2.5, polygonOffsetUnits: -2.5 });
  const puffs = instanced(scene, new THREE.IcosahedronGeometry(1, 0).attributes.position, 130, PUFF_VERT, PUFF_FRAG, { time: timeU }, 13);
  const tongues = instanced(scene, tongueGeometry(), 460, TONGUE_VERT, TONGUE_FRAG, { time: timeU, noise: noiseU }, 13.5);
  const cards = instanced(scene, new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3), 120, CARD_VERT, CARD_FRAG, { time: timeU, noise: noiseU }, 14, { side: THREE.DoubleSide });
  // (Two cards crossed, a unit tall and a unit across, standing on the origin: the fireplace's flame.)
  const wisps = instanced(scene, new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 0, -0.5, 0, 0, 0.5, 0, 1, 0.5, 0, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5], 3), 260, WISP_VERT, WISP_FRAG, { time: timeU, noise: noiseU, sun: sunU }, 13.6,
    { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const sets = [pools, puffs, tongues, cards, wisps];
  // ---- the skin of fire on a body: one material for each person who can be alight at once ----
  const shellMat = () => new THREE.ShaderMaterial({ uniforms: { time: timeU, noise: noiseU, sun: sunU, lv: { value: new Float32Array(SHELL_BONES) }, head: { value: 0 }, sc: { value: 1 }, k: { value: 0 } },
    vertexShader: SHELL_VERT, fragmentShader: SHELL_SOFT_FRAG, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const shellMats = Array.from({ length: FIRE.people + 2 }, shellMat), shellFree = shellMats.slice();
  // (Its two programs, for a body on a skeleton and for a head, are made when the place loads, with every other, and
  // not the first time somebody burns: a point of each kept in the scene and never seen.)
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(12, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const b = new THREE.Bone(), w = new THREE.SkinnedMesh(g, shellMats[0]); w.add(b); w.bind(new THREE.Skeleton([b])); w.frustumCulled = false; w.visible = false; scene.add(w);
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const w2 = new THREE.Mesh(g2, shellMats[0]); w2.frustumCulled = false; w2.visible = false; scene.add(w2); }
  // A body's shape as the skin of fire needs it: its points, which way each faces, and its skeleton's hold on them,
  // and nothing else (so one program draws every body; the far-off, simpler shape, which is plenty for flames).
  // They share the body's own numbers, and are kept: they are never thrown away while the body's own shape lives.
  const bare = new WeakMap();
  const bareShape = (src, skinned) => {
    let g = bare.get(src);
    if (!g) {
      g = new THREE.BufferGeometry(); g.setAttribute('position', src.attributes.position); g.setAttribute('normal', src.attributes.normal);
      if (skinned) { g.setAttribute('skinIndex', src.attributes.skinIndex); g.setAttribute('skinWeight', src.attributes.skinWeight); }
      if (src.index) g.setIndex(src.index);
      bare.set(src, g);
    }
    return g;
  };
  const wrap = (npc) => {
    const skin = npc.mesh, mat = shellFree.pop();
    if (!mat) return null;
    if (!skin?.isSkinnedMesh || !skin.skeleton || !skin.parent || !skin.geometry.attributes.normal) { shellFree.push(mat); return null; }
    const body = new THREE.SkinnedMesh(bareShape(skin.userData.lods?.[1] || skin.geometry, true), mat);
    body.name = 'flames'; body.userData.wound = true; body.frustumCulled = false; body.renderOrder = 12.5; body.visible = false;
    skin.parent.add(body); body.bind(skin.skeleton, skin.bindMatrix);
    let head = null; const hm = npc.headMesh;
    if (hm?.geometry?.attributes.normal) { head = new THREE.Mesh(bareShape(hm.userData.lods?.[1] || hm.geometry, false), mat); head.name = 'flames'; head.userData.wound = true; head.frustumCulled = false; head.renderOrder = 12.5; head.visible = false; hm.add(head); }
    return { mat, body, head, part: skin.skeleton.bones.map((b) => FIRE_BONES.indexOf(PART_OF(b.name))) };
  };
  // (And the body under it, where the skin of fire is torn, glows a dull red while it burns, like embers: its own materials, which `char` has made its own.)
  const ember = (P, g) => { const C = P.npc._char; if (!C || (P.glow || 0) === g) return; P.glow = g; for (const { m } of C.list) m.emissive?.setRGB(0.2 * g, 0.04 * g, 0.004 * g); };
  const unwrap = (P) => { ember(P, 0); const S = P.shell; if (!S) return; S.body.removeFromParent(); S.head?.removeFromParent(); S.mat.uniforms.k.value = 0; shellFree.push(S.mat); P.shell = null; };
  // ---- the warm light under a fire (what one leaves behind it, on the ground and up a wall, is drawn with the blood's marks: `leaves`, src/gore.js) ----
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,150,50,0.55)'); r.addColorStop(0.5, 'rgba(255,110,30,0.2)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const GLOWS = FIRE.most + FIRE.people;
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false }), GLOWS);
  glow.setColorAt(0, new THREE.Color(0, 0, 0));      // (its list of colours there from the start: another program without it, D-144)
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
  const fires = [], people = [], bursts = [];
  const flameSeeds = (n) => Array.from({ length: n }, () => ({ a: rand(0, 6.28), r: Math.sqrt(Math.random()), seed: Math.random(), k: rand(0.75, 1.25) }));
  const ANCHORS = [...FIRE_BONES, 'hand_l', 'hand_r', 'foot_l', 'foot_r'];
  // Where the tongues stand on a body: each at a share of the way from one joint to the next (or on the joint), on
  // the part of the body that says how big it is, as far out from the bone as that part is thick. [from, to, share,
  // part, size, how far up]: the trunk front and back, the head, the arms, the legs.
  const SITES = [[0, 1, 0.15, 0, 1.1, 0], [0, 1, 0.6, 0, 1.1, 0], [0, 1, 0.9, 1, 1.15, 0], [1, 2, 0.5, 1, 1.15, 0], [1, 2, 0.9, 2, 1.2, 0], [2, 3, 0.3, 2, 1.2, 0], [2, 3, 0.55, 2, 1.15, 0], [1, 2, 0.2, 1, 1.1, 0],
    [3, -1, 0, 3, 1.05, 0.05], [3, -1, 0, 3, 1.05, 0.1],
    [4, 5, 0.15, 4, 0.85, 0], [4, 5, 0.65, 4, 0.85, 0], [5, 12, 0.25, 5, 0.8, 0], [5, 12, 0.85, 5, 0.75, 0], [6, 7, 0.15, 6, 0.85, 0], [6, 7, 0.65, 6, 0.85, 0], [7, 13, 0.25, 7, 0.8, 0], [7, 13, 0.85, 7, 0.75, 0],
    [8, 9, 0.2, 8, 1, 0], [8, 9, 0.7, 8, 1, 0], [9, 14, 0.3, 9, 0.95, 0], [9, 14, 0.85, 9, 0.85, 0], [10, 11, 0.2, 10, 1, 0], [10, 11, 0.7, 10, 1, 0], [11, 15, 0.3, 11, 0.95, 0], [11, 15, 0.85, 11, 0.85, 0]];
  const sitesFor = () => SITES.map(([a, b, u, part, big, up], i) => ({ a, b, u, part, big, up, girth: GIRTH[FIRE_BONES[part]], ang: (i * 2.4 + rand(-0.5, 0.5)) % 6.2832, seed: Math.random(), k: rand(0.8, 1.25) }));
  /** The flash where a fire catches, and the sparks it throws out. */
  const burst = (x, y, z, big = 1) => {
    if (bursts.length >= 4) bursts.shift();
    bursts.push({ x, y, z, big, t: 0, seed: Math.random(), sparks: Array.from({ length: 10 }, () => { const a = rand(0, 6.28), up = rand(1.2, 3.6), out = rand(0.8, 2.6); return { vx: Math.cos(a) * out, vy: up, vz: Math.sin(a) * out, seed: Math.random() }; }) });
  };
  const api = {
    /** The fires on the ground (each { at, floor, t, life, r, by }), and the people alight (each { npc, t }). */
    fires, people,
    /** How much it is full day where the fire is (0 at night and indoors, 1 in full sun), set with the light. */
    set sunlit(v) { sunU.value = Math.max(0, Math.min(1, v)); }, get sunlit() { return sunU.value; },
    get burning() { return fires.length + people.length; },
    /** True when as many people are alight as may be at once (someone whose flames are sinking does not count). */
    get full() { let n = 0; for (const P of people) if (P.fade == null) n++; return n >= FIRE.people; },
    get marks() { return scorched; },
    /** How many pieces of fire were drawn last frame (tongues, lumps of smoke, sparks and pools together), how many
     *  people wear a skin of fire, and how many bodies carry burns. */
    get cards() { return drawn; }, get parts() { return { pools: pools.n, smoke: puffs.n, tongues: tongues.n, flames: wisps.n, flameDraws: wisps.mesh.visible ? 1 : 0, small: cards.n, flashes: bursts.length }; }, get skins() { let n = 0; for (const P of people) if (P.shell?.body.visible) n++; return n; }, get bodies() { return scarred.length; },
    /** A fire starts at `at` on the ground at height `floor`, set by `by` (who is to blame for what it does). */
    // (r: how far it reaches; on: a loose thing it is on, and goes with, D-138: no pool of oil, and as many tongues as it is big.)
    start(at, floor, by = null, life = FIRE.life, { r = FIRE.radius, on = null } = {}) {
      if (fires.length >= FIRE.most) fires.shift();
      const big = r / FIRE.radius, F = { at: new THREE.Vector3(at.x, floor, at.z), floor, t: 0, life, r, on, by, seed: Math.random(), big: Math.max(0.55, Math.min(1.25, Math.sqrt(big))), flames: flameSeeds(Math.round(Math.min(30, on ? 8 + 14 * big : 16 * Math.min(1.8, big)))), bits: flameSeeds(3), smoke: flameSeeds(on ? 4 : 8), sparks: flameSeeds(on ? 4 : 7) };
      fires.push(F);
      burst(at.x, floor + 0.25, at.z, Math.min(1.5, big)); scorched++; api.leaves?.(F);
      return F;
    },
    /** Flames on a person, for as long as `npc.burning` says they are alight, as big on each part of them as it says. */
    ignite(npc) {
      if (people.some((P) => P.npc === npc) || api.full) return false;
      if (people.length >= FIRE.people + 2) { const i = people.findIndex((P) => P.fade != null); if (i >= 0) { unwrap(people[i]); people.splice(i, 1); } }
      const bones = ANCHORS.map((n) => npc.obj.getObjectByName(n) || null);
      const P = { npc, t: 0, bones, sites: sitesFor(), crown: flameSeeds(4), bits: flameSeeds(5), smoke: flameSeeds(11), sparks: flameSeeds(7), fade: null, shell: wrap(npc) };
      people.push(P);
      // (The flash is where it caught: on the part of them the oil landed on.)
      const d = npc.burning?.map?.dist, at = bones[d ? Math.max(0, d.indexOf(0)) : 1] || bones[1];
      if (at) { npc.obj.updateWorldMatrix(true, true); const e = at.matrixWorld.elements; burst(e[12], e[13], e[14], 0.8); }
      return true;
    },
    /** A flame no bigger than a hand, somewhere: { x, y, z, vx, vz, floor, k }, or null. */
    torch: null,
    /** And torches alight, however many: a list of the same, each with its `size` (src/torch.js), or null. */
    torches: null,
    /** Told of every fire as it starts, to lay down what it leaves (src/main.js). */
    leaves: null,
    /** A burst of steam where someone has gone into the water alight. */
    steam(at) { api.puffs = { x: at.x, y: at.y, z: at.z, t: 1.6, seeds: flameSeeds(6) }; },
    /** Each frame: every piece is laid out again; a fire dies down over its last second and a half. */
    tick(dt, eye = null) {
      time += dt; timeU.value = time % 1000;
      if (!fires.length && !people.length && !api.puffs && !bursts.length && !api.torch && !api.torches) { if (drawn) { for (const S of sets) { S.n = 0; S.flush(); } glow.visible = false; drawn = 0; } return; }
      for (const S of sets) S.n = 0;
      let glows = 0;
      const lit = (x, y, z, r, k) => { if (glows >= GLOWS || k <= 0.02) return; const f = r * (0.92 + 0.12 * Math.sin(time * 17 + x) + 0.08 * Math.sin(time * 29.3 + z)); _m.compose(_p.set(x, y + 0.02, z), _q.identity(), _s.set(f, 1, f)); glow.setMatrixAt(glows, _m); glow.setColorAt(glows, _c.setRGB(k, k, k)); glows++; };
      // ---- a fire on the ground: the pool, the tongues standing in it (tallest in the middle), bits that break
      // away upwards, smoke, sparks, and its light on the ground ----
      for (let n = fires.length - 1; n >= 0; n--) {
        const F = fires[n]; F.t += dt; if (F.on) { if (F.on.gone) { fires.splice(n, 1); continue; } const b = F.on.mesh.position; F.at.set(b.x, b.y, b.z); F.floor = b.y - F.on.half[1] * 0.35; }
        if (F.t >= F.life) { fires.splice(n, 1); continue; }
        const k = Math.min(1, F.t / 0.35) * Math.min(1, (F.life - F.t) / 1.5);
        const g = F.big; if (!F.on) pools.put(F.at.x, F.floor + 0.016, F.at.z, F.r * 1.3, F.seed, k, F.t, 0, 0, 0, 0);
        // (On a thing they stand along its top and out of its sides.)
        const H = F.on?.half, top = H ? F.at.y + H[1] * 0.9 - F.floor : 0;
        for (const T of F.flames) { const side = H && T.seed > 0.55, d = !H ? T.r * F.r * 0.8 : side ? Math.max(H[0], H[2]) * 1.12 : T.r * H[0] * 0.95, big = 1 - 0.5 * T.r; tongues.put(F.at.x + Math.cos(T.a) * d, F.floor + 0.01 + (H ? (side ? (T.k - 0.75) * H[1] * 1.6 : top) : 0), F.at.z + Math.sin(T.a) * d, 0.24 * T.k * big * g, 0.9 * T.k * big * g * (0.35 + 0.65 * k), T.seed, 0.7 - 0.5 * T.r, 0.06, 0.02, k, 0); }
        for (const T of F.bits) tongues.put(F.at.x + Math.cos(T.a) * T.r * 0.3, F.floor + 0.5 + top, F.at.z + Math.sin(T.a) * T.r * 0.3, 0.12 * T.k, 0.2 * T.k, T.seed, 0.2, 0.06, 0.02, k * 0.9, 0.9);
        for (const T of F.smoke) puffs.put(F.at.x + Math.cos(T.a) * T.r * 0.3, F.floor + 0.7 + top, F.at.z + Math.sin(T.a) * T.r * 0.3, 0.24 * T.k, 2.1, T.seed, k, 0.25, 0.1, 0.3, 1);
        for (const T of F.sparks) cards.put(F.at.x + Math.cos(T.a) * T.r * 0.4, F.floor + 0.3, F.at.z + Math.sin(T.a) * T.r * 0.4, 0.055, 1.9, T.seed, 2, 0.2, 0.1, k, 0);
        lit(F.at.x, F.on ? F.floor - F.on.half[1] * 0.6 : F.floor, F.at.z, 2.3 * g, k);
      }
      // ---- a rag alight, in a hand or on its way (D-138) ----
      const rag = (L) => { const k = L.k, s = L.size || 1, w = 0.012 * s; for (let i = 0; i < 4; i++) tongues.put(L.x + Math.sin(i * 2.1) * w, L.y - 0.01 * s * s, L.z + Math.cos(i * 2.1) * w, 0.05 * s * (1.2 - i * 0.15), 0.17 * (s > 1 ? 1 + (s - 1) * 0.62 : 1) * k * (1.15 - i * 0.18), 0.2 + i * 0.21, 0.5, L.vx * -0.012, L.vz * -0.012, k, 0); cards.put(L.x, L.y + 0.05 * s, L.z, 0.02, 0.5, 0.4, 2, 0.05, 0.02, k * 0.8, 0); if (s > 1) puffs.put(L.x, L.y + 0.22 * s, L.z, 0.05 * s, 0.9, 0.37, k * 0.35, 0.25, 0.1, 0.4, 0.6); lit(L.x, L.floor, L.z, 1.1 * s, k * 0.35); };
      if (api.torch) rag(api.torch); if (api.torches) api.torches.forEach(rag);
      // ---- someone alight ----
      for (let n = people.length - 1; n >= 0; n--) {
        const P = people[n], B = P.npc.burning; P.t += dt;
        // (Out: the flames sink over two thirds of a second; smoke goes on rising from a body that has burned.)
        if (!B || B.out) { P.fade = (P.fade ?? 1) - dt / 0.65; P.smoulder = (P.smoulder ?? (B?.dead ? FIRE.smoulder : 2.5)) - dt; if ((P.fade <= 0 && P.smoulder <= 0) || !P.npc.obj.parent) { unwrap(P); people.splice(n, 1); continue; } }
        P.k = Math.min(1, P.t / 0.25) * (P.fade != null ? Math.max(0, P.fade) : 1);
        P.mean = B ? B.mean : P.mean || 0; if (B) P.level = B.level;
        // (Where their joints are now, this frame, and not where they were when the last picture was drawn: someone
        // who has just thrown themselves down would leave their flames standing where they stood.)
        P.npc.obj.updateWorldMatrix(true, true);
        const e = P.bones[2]?.matrixWorld.elements || P.npc.obj.matrixWorld.elements, v = P.npc.state === 'dead' || !P.npc.agent ? null : P.npc.agent.velocity?.();
        P.x = e[12]; P.y = e[13]; P.z = e[14]; P.lx = v ? Math.max(-0.5, Math.min(0.5, -v.x * 0.13)) : 0; P.lz = v ? Math.max(-0.5, Math.min(0.5, -v.z * 0.13)) : 0;
        const sc = P.npc.scale || 1, on = P.k > 0.01 && !!P.level, S = P.shell;
        ember(P, on ? Math.round(P.k * Math.max(0, Math.min(1, (P.mean - 0.55) / 0.4)) * 20) / 20 : 0);     // (only once most of them is burning)
        // the skin of fire: how far the fire has got on each bone of them
        if (S) {
          const show = on && P.mean > 0.004;
          S.body.visible = show; if (S.head) S.head.visible = show;
          if (show) { const U = S.mat.uniforms, lv = U.lv.value; for (let i = 0; i < S.part.length && i < SHELL_BONES; i++) lv[i] = S.part[i] >= 0 ? P.level[S.part[i]] : 0; U.head.value = P.level[3]; U.sc.value = sc; U.k.value = P.k; }
        }
        // smoke: thicker as more of them burns, and for a while after from a body that has burned
        const sm = P.fade != null ? Math.min(1, Math.max(0, P.smoulder) / 2) * 0.7 * Math.min(1, P.mean * 2) : Math.min(1, P.mean * 1.6);
        if (sm > 0.03) for (const T of P.smoke) puffs.put(P.x + Math.cos(T.a) * T.r * 0.2, P.y + (0.3 + 0.4 * P.mean) * sc, P.z + Math.sin(T.a) * T.r * 0.2, (0.13 + 0.12 * P.mean) * T.k, 2.0, T.seed, sm, P.lx + 0.25, P.lz + 0.1, 0.32, P.fade != null ? 0 : 1);
        if (!on) continue;
        // The flames (D-113): soft ones on every part the fire has reached, bigger as it takes hold there; fewer far
        // off, none past FIRE_LOOK.far (the skin of fire alone), none at all in style A.
        const L = FIRE_LOOK, far = eye ? Math.hypot(P.x - eye.x, P.z - eye.z) : 0, half = far > L.near;
        if (L.style !== 'A' && far <= L.far) {
          for (let i = 0; i < P.sites.length; i++) {
            const s = P.sites[i];
            if (half && i % 2) continue;
            const a = P.bones[s.a], lv = P.level[s.part]; if (!a || lv < 0.04 || a.scale.x < 0.01) continue;
            const ea = a.matrixWorld.elements, b = s.b >= 0 ? P.bones[s.b] : null; let x = ea[12], y = ea[13], z = ea[14];
            if (b) { const eb = b.matrixWorld.elements; x += (eb[12] - x) * s.u; y += (eb[13] - y) * s.u; z += (eb[14] - z) * s.u; }
            const g = Math.sqrt(lv), r = s.girth * 0.95 * sc;
            const w = (0.16 + 0.14 * g) * s.k * s.big * sc, h = (0.24 + 0.5 * g) * s.k * s.big * sc * (0.7 + 0.3 * P.k), al = P.k * Math.min(1, lv * 4);
            wisps.put(x + Math.cos(s.ang) * r, y + (s.up - 0.06) * sc, z + Math.sin(s.ang) * r, w, h, s.seed, 0.3 + 0.7 * g, P.lx, P.lz, al, 0);
          }
          // Mostly alight: flames stand over the head and shoulders (taller in C), and bits break away upwards.
          if (P.mean > 0.45) {
            const g = Math.min(1, (P.mean - 0.45) / 0.4), tall = L.style === 'C' ? L.crown : 1;
            for (let i = 0; i < P.crown.length; i++) { if (half && i % 2) continue; const T = P.crown[i], b = P.bones[[3, 2, 4, 6][i]]; if (!b || b.scale.x < 0.01) continue; const eb = b.matrixWorld.elements;
              wisps.put(eb[12], eb[13] - 0.06 * sc, eb[14], (0.34 + 0.08 * (tall - 1)) * T.k * sc, (0.6 + 0.12 * (3 - i)) * tall * T.k * sc * g, T.seed, 1, P.lx * 1.4, P.lz * 1.4, P.k * g, 0); }
            if (!half) for (const T of P.bits) wisps.put(P.x + Math.cos(T.a) * T.r * 0.22 * sc, P.y + 0.45 * sc, P.z + Math.sin(T.a) * T.r * 0.22 * sc, 0.16 * T.k * sc, 0.26 * T.k * sc, T.seed, 0.6, P.lx, P.lz, P.k * g * 0.8, 0.85 * tall);
          }
        }
        if (P.mean > 0.15) for (const T of P.sparks) cards.put(P.x + Math.cos(T.a) * T.r * 0.25, P.y, P.z + Math.sin(T.a) * T.r * 0.25, 0.05, 1.7, T.seed, 2, P.lx, P.lz, P.k, 0.15);
        lit(P.x, P.npc.obj.position.y, P.z, 1.1 + 1.3 * P.mean, P.k * (0.4 + 0.6 * P.mean));
      }
      if (api.puffs) { const S = api.puffs; S.t -= dt; if (S.t <= 0) api.puffs = null; else for (const T of S.seeds) cards.put(S.x + Math.cos(T.a) * T.r * 0.3, S.y, S.z + Math.sin(T.a) * T.r * 0.3, 0.7 * T.k, 1.6, T.seed, 3, 0.1, 0.05, Math.min(1, S.t / 0.8), 0.1); }
      // ---- where one has just caught: a star that opens and is gone, and sparks thrown out that fall ----
      for (let n = bursts.length - 1; n >= 0; n--) {
        const Bu = bursts[n]; Bu.t += dt;
        if (Bu.t > 0.6) { bursts.splice(n, 1); continue; }
        if (Bu.t < 0.26) cards.put(Bu.x, Bu.y, Bu.z, (0.45 + 4.2 * Bu.t) * Bu.big, 0, Bu.seed, 4, 0, 0, 1 - Math.max(0, (Bu.t - 0.12) / 0.14), 0.35);
        for (const s of Bu.sparks) cards.put(Bu.x + s.vx * Bu.t, Math.max(Bu.y - 1.6, Bu.y + s.vy * Bu.t - 4.9 * Bu.t * Bu.t), Bu.z + s.vz * Bu.t, 0.045 * Bu.big, 0, s.seed, 5, 0, 0, 1 - Bu.t / 0.6, 0.1);
      }
      drawn = 0; for (const S of sets) { S.flush(); drawn += S.n; }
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
      for (const P of people) unwrap(P);
      fires.length = 0; people.length = 0; bursts.length = 0; api.puffs = null; scorched = 0; api.torch = null; api.torches = null; glow.visible = false; glow.count = 0; drawn = 0;
      for (const S of sets) { S.n = 0; S.flush(); }
      for (const n of scarred) if (n._burns) { n._burns.m.removeFromParent(); n._burns.g.dispose(); n._burns = null; }
      scarred.length = 0;
    },
    dispose() { api.clear(); for (const S of sets) S.dispose(); for (const m of shellMats) m.dispose(); glow.removeFromParent(); noise.dispose(); glow.geometry.dispose(); glow.material.dispose(); glowTex.dispose(); burnMat.dispose(); },
  };
  return api;
}

/** Scorched: a person's own materials darkened towards char by `k` (0 none .. 1 burned black, with the red of raw
 *  flesh left in it). Their materials are made their own the first time, so nobody else who shares them changes. */
export function char(npc, k) {
  const C = skinOf(npc);
  if (k <= C.k) return C.k;
  C.k = Math.min(1, k); paintSkin(C);
  return C.k;
}
/** A copy of a paint for one person or thing alone. */
// (A copy of a paint does not take what was built into it with it (dyed hair, bare skin's own colour), nor the picture it holds on to.)
export function ownCopy(m) {
  const c = m.clone(); if (Object.hasOwn(m, 'onBeforeCompile')) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
  if (m.userData.canvas) Object.defineProperty(c.userData, 'canvas', { value: m.userData.canvas }); if (m.userData.own) c.addEventListener('dispose', () => m.dispose()); c.userData.own = true; return c;
}
/** The same, for anything else that shows on one person alone (src/blood.js). */
export const ownPaint = (npc) => skinOf(npc);
/** This person's own materials, made the first time something has to show on them. */
function skinOf(npc) {
  return (npc._char ??= (() => {
    const list = [];
    npc.obj.traverse((o) => {
      if (!o.isMesh || o.userData.wound || o.userData.stump) return;
      const own = (m) => { const c = ownCopy(m); list.push({ m: c, base: m.color ? m.color.clone() : null }); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
    return { list, k: 0, wet: 0 };
  })());
}
/** Burned (k) and wet (wet), one on top of the other: wet cloth and hair are darker, the red of them more than the blue. */
const paintSkin = (C) => { for (const { m, base } of C.list) if (base) m.color.setRGB(base.r * (1 - 0.85 * C.k) * (1 - WET_SKIN[0] * C.wet), base.g * (1 - 0.93 * C.k) * (1 - WET_SKIN[1] * C.wet), base.b * (1 - 0.95 * C.k) * (1 - WET_SKIN[2] * C.wet)); };
/** How much of each colour being wet through takes (D-125). */
const WET_SKIN = [0.36, 0.32, 0.27];
/** Somebody is wet through (1), or drying (down to 0). */
export function soak(npc, wet) {
  if (!(wet > 0) && !npc._char) return;
  const C = skinOf(npc); if (Math.abs(wet - C.wet) < 0.03 && !(wet === 0 && C.wet) && !(wet === 1 && C.wet !== 1)) return;
  C.wet = wet; paintSkin(C);
}
