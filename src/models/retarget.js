// Plays the KayKit pack's animations on a skeleton with different proportions and bone names
// (for example the Quaternius base bodies). Three.js drops the dots from KayKit bone names (upperarm.l -> upperarml). For every frame, each bone copies how far the KayKit bone
// has turned away from the KayKit idle stance, applied on top of this skeleton's own relaxed stance.
// Leg and arm movement is toned down because the KayKit clips were made for short, big-headed characters.
import * as THREE from 'three';

export const QUATERNIUS_FROM_KAYKIT = {
  root: 'root', pelvis: 'hips', spine_01: 'spine', spine_03: 'chest', Head: 'head',
  upperarm_l: 'upperarml', lowerarm_l: 'lowerarml', hand_l: 'wristl',
  upperarm_r: 'upperarmr', lowerarm_r: 'lowerarmr', hand_r: 'wristr',
  thigh_l: 'upperlegl', calf_l: 'lowerlegl', foot_l: 'footl', ball_l: 'toesl',
  thigh_r: 'upperlegr', calf_r: 'lowerlegr', foot_r: 'footr', ball_r: 'toesr',
};
const GAIN = { thigh: 0.6, calf: 0.6, foot: 0.6, ball: 0.6, upperarm: 0.85, lowerarm: 0.85 };
const FULL_LEGS = /^(Sit|Lie|PickUp|Death)/;      // poses that need the knees fully bent
const NOT_GROUNDED = /^(Lie|Death)/;              // the lowest foot is kept on the floor in every other clip
const FEET = ['foot_l', 'ball_l', 'ball_leaf_l', 'foot_r', 'ball_r', 'ball_leaf_r'];

/**
 * @param target  the loaded character (its bones must be in their bind pose)
 * @param donor   the loaded KayKit character scene, @param donorClips its animations
 * @param opts.hipsBone, opts.legTop/legKnee/legFoot (target bone names), opts.armDown (radians from straight down)
 */
export function retarget(target, donor, donorClips, map = QUATERNIUS_FROM_KAYKIT, opts = {}) {
  const o = { hips: 'pelvis', legTop: 'thigh_l', legKnee: 'calf_l', legFoot: 'foot_l', arms: ['l', 'r'], armDown: 0.2, ...opts };
  target.updateMatrixWorld(true); donor.updateMatrixWorld(true);
  const bones = []; target.traverse((b) => { if (b.isBone) bones.push(b); });   // parents before children
  const byName = Object.fromEntries(bones.map((b) => [b.name, b]));
  const dBone = (n) => donor.getObjectByName(n);
  const wq = (obj) => obj.getWorldQuaternion(new THREE.Quaternion());
  const wp = (obj) => obj.getWorldPosition(new THREE.Vector3());

  // Relaxed stance: the bind pose with the arms lowered to the sides.
  const M = new Map(bones.map((b) => [b, wq(b)]));
  for (const side of o.arms) {
    const up = byName['upperarm_' + side], lo = byName['lowerarm_' + side];
    const from = wp(lo).sub(wp(up)).normalize();
    const to = new THREE.Vector3((side === 'l' ? 1 : -1) * Math.sin(o.armDown), -Math.cos(o.armDown), 0.06).normalize();
    const down = new THREE.Quaternion().setFromUnitVectors(from, to);
    up.traverse((b) => { if (b.isBone) M.get(b).premultiply(down); });
  }
  const mappedParent = new Map();
  for (const b of bones) { let p = b.parent; while (p && p.isBone && !map[p.name]) p = p.parent; mappedParent.set(b, p && p.isBone ? p : null); }
  const parentWorld = new Map(bones.map((b) => [b, b.parent ? wq(b.parent) : new THREE.Quaternion()]));
  const gainOf = (n, legs) => (legs && /^(thigh|calf|foot|ball)/.test(n) ? 1 : GAIN[n.replace(/_[lr]$/, '')] ?? 1);
  const bindPos = new Map(bones.map((b) => [b, b.position.clone()]));
  const feet = FEET.map((n) => byName[n]).filter(Boolean);
  const bindLowest = Math.min(...feet.map((b) => wp(b).y));

  // Donor poses.
  const mixer = new THREE.AnimationMixer(donor);
  const donorNames = [...new Set(Object.values(map))];
  const pose = (clip, t) => {
    const a = mixer.clipAction(clip); a.play(); mixer.setTime(t); donor.updateMatrixWorld(true);
    const p = { _hipsPos: dBone('hips').position.clone() };
    for (const n of donorNames) p[n] = wq(dBone(n));
    a.stop(); mixer.uncacheAction(clip);
    return p;
  };
  const idleClip = donorClips.find((c) => c.name === 'Idle');
  const ref = pose(idleClip, 0);
  const legLen = (a, b, c) => a.distanceTo(b) + b.distanceTo(c);
  const scale = legLen(wp(byName[o.legTop]), wp(byName[o.legKnee]), wp(byName[o.legFoot]))
    / legLen(wp(dBone('upperlegl')), wp(dBone('lowerlegl')), wp(dBone('footl'))) * GAIN.thigh;
  const hips = byName[o.hips], hipsWorld = wp(hips), hipsParentInv = hips.parent.matrixWorld.clone().invert();
  const ident = new THREE.Quaternion();

  const clips = {};
  for (const clip of donorClips) {
    const fullLegs = FULL_LEGS.test(clip.name), grounded = !NOT_GROUNDED.test(clip.name);
    const n = Math.max(2, Math.ceil(clip.duration * 30) + 1);
    const times = new Float32Array(n), rot = new Map(bones.map((b) => [b, new Float32Array(n * 4)])), hip = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = times[i] = Math.min(clip.duration, i / 30);
      const P = pose(clip, t);
      const dK = (name) => P[name].clone().multiply(ref[name].clone().invert());
      const dM = new Map(), W = new Map();
      for (const b of bones) {
        let d;
        if (map[b.name]) {
          const mp = mappedParent.get(b), dParent = mp ? dM.get(mp) : ident;
          const rel = (mp ? dK(map[mp.name]).invert() : new THREE.Quaternion()).multiply(dK(map[b.name]));
          if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
          d = dParent.clone().multiply(ident.clone().slerp(rel, gainOf(b.name, fullLegs)));
        } else d = b.parent && b.parent.isBone ? dM.get(b.parent) : ident;
        dM.set(b, d);
        W.set(b, d.clone().multiply(M.get(b)));
        const pw = b.parent && b.parent.isBone ? W.get(b.parent) : parentWorld.get(b);
        pw.clone().invert().multiply(W.get(b)).toArray(rot.get(b), i * 4);
      }
      const world = P._hipsPos.sub(ref._hipsPos).multiplyScalar(scale).add(hipsWorld);
      if (grounded) {                                // walk the skeleton down from the hips and stand on the lowest foot
        const pos = new Map([[hips, world]]);
        for (const b of bones) if (!pos.has(b) && pos.has(b.parent)) pos.set(b, bindPos.get(b).clone().applyQuaternion(W.get(b.parent)).add(pos.get(b.parent)));
        world.y += bindLowest - Math.min(...feet.map((b) => pos.get(b).y));
      }
      world.applyMatrix4(hipsParentInv);
      hip.set([world.x, world.y, world.z], i * 3);
    }
    const tracks = bones.map((b) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, rot.get(b)));
    tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', times, hip));
    clips[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }
  return clips;
}
