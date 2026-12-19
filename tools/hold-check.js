// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): D-090, how the hand
// holds each small thing. A mug and a jug by the handle, the first two fingers through it; a bowl, a plate and a
// candle on the open hand; a lantern hung from the fist by its wire; a bottle round its body. And for all of them:
// no joint or fingertip of the hand is inside the thing. (Nothing here can say how any of it looks.)
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, a = __wl.area, B = __wl.body, T = __wl.THREE, V = T.Vector3, out = {};
  const menuWas = __wl.hud.menuOpen(); __wl.hud.menu(false);
  const was = { pitch: P.pitch, fists: B.fists }, mine = B.look;
  // Each thing's outline, as it is turned on the lathe: [height from its foot, radius] (src/models/furniture.js).
  const SHAPES = {
    mug: [[0, 0.042], [0.1, 0.045]], jug: [[0, 0.06], [0.09, 0.085], [0.17, 0.07], [0.2, 0.04], [0.23, 0.045]],
    bowl: [[0, 0.045], [0.055, 0.075]], plate: [[0, 0.075], [0.018, 0.11]], candle: [[0, 0.07], [0.02, 0.06], [0.021, 0.023], [0.13, 0.022]],
    lantern: [[0, 0.07], [0.04, 0.07], [0.05, 0.045], [0.17, 0.055], [0.2, 0.03], [0.23, 0.03]], bottle: [[0, 0.035], [0.17, 0.037], [0.22, 0.014], [0.28, 0.013]],
  };
  const radiusAt = (shape, y) => { if (y < shape[0][0] || y > shape[shape.length - 1][0]) return -1; for (let i = 1; i < shape.length; i++) if (y <= shape[i][0]) { const [y0, r0] = shape[i - 1], [y1, r1] = shape[i]; return r0 + (r1 - r0) * (y - y0) / Math.max(1e-6, y1 - y0); } return -1; };
  try {
    B.fists = false; P.pitch = -0.2; P.syncCamera();
    // (Hands differ in size by a fifth between outfits: every hold is tried with your own, the smallest and the largest.)
    const looks = [null, { set: 'm', outfit: 'barkeep', head: 'deckhand' }, { set: 'm', outfit: 'fisher', head: 'deckhand' }];
    for (const look of looks) {
     if (look) { B.make(__wl.people.validLook(look)); P.setEyeHeight(B.eyeHeight, B.scale); await wait(300); }
     const tag = look ? look.outfit : 'own', res = out[tag] = { size: +(B.arm.r.size || B.scale).toFixed(3) };
     for (const kind of Object.keys(SHAPES)) {
      if (P.held) { P.putDown(); await wait(250); }
      const c = __wl.camera.position, d = a.drop(kind, [c.x, c.y - 0.3, c.z - 0.9]); await raf();
      const picked = P.pickUp(d); await wait(600);
      const hand = B.arm.r.jointed, size = B.arm.r.size || B.scale, inner = d.mesh.children[0];
      // (The arm and the fingers ease to their hold over some frames, and the test machine draws six a second:
      // wait until a fingertip has stopped moving against the thing, not for a length of time.)
      { let last = null, still = 0; const t0 = performance.now();
        while (performance.now() - t0 < 8000 && still < 3) { await wait(170); const q = hand.bones.index_03.getWorldPosition(new V()).sub(d.mesh.position); still = last && q.distanceTo(last) < 0.0005 ? still + 1 : 0; last = q; } }
      // The hand's joints and fingertips in the thing's own space, measured from the foot of its middle line.
      const inv = d.mesh.matrixWorld.clone().invert(), foot = inner.position;
      const at = (name) => { const p = hand.bones[name].getWorldPosition(new V()).applyMatrix4(inv); return new V(p.x - foot.x, p.y - foot.y, p.z - foot.z); };
      const pts = {};
      for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
        for (const k of ['01', '02', '03']) pts[`${f}_${k}`] = at(`${f}_${k}`);
        const e = pts[`${f}_03`], b = pts[`${f}_02`]; pts[`${f}_tip`] = e.clone().add(e.clone().sub(b).normalize().multiplyScalar((f === 'pinky' ? 0.015 : 0.02) * size));
      }
      const inside = Object.entries(pts).filter(([, p]) => Math.hypot(p.x, p.z) < radiusAt(SHAPES[kind], p.y) - 0.003).map(([n]) => n);
      const hold = d.mesh.userData.hold, root = hand.root.getWorldPosition(new V()).applyMatrix4(inv); root.sub(foot);
      const r = { picked, hold: hold ? hold.pose : 'round', inside, left: +(B.arm.l?.w ?? 0).toFixed(2) };
      if (hold?.pose === 'handle') {
        // By the handle: the knuckles are outside its rod and the ends of the first two fingers have come back
        // through it, between the rod and the side of the thing, at the handle's own height.
        const bar = hold.at[0] - foot.x, y = hold.at[1] - foot.y;
        const through = (f) => pts[`${f}_01`].x > bar && pts[`${f}_tip`].x < bar - hold.tube && pts[`${f}_tip`].x > radiusAt(SHAPES[kind], pts[`${f}_tip`].y) && Math.abs(pts[`${f}_tip`].y - y) < 0.03;
        r.through = [through('index'), through('middle')]; r.under = pts.ring_tip.y < pts.middle_tip.y; r.thumbOver = pts.thumb_tip.y > pts.index_02.y;
        r.rod = +bar.toFixed(3); r.tips = [+pts.index_tip.x.toFixed(3), +pts.middle_tip.x.toFixed(3)]; r.turned = hold.turn;
      } else if (hold?.pose === 'hook') {
        // Hung from the fist: the knuckles are over the wire and the fingers' ends have come back under it.
        const top = hold.at[1] - foot.y;
        r.over = pts.middle_01.y > top - 0.012; r.hooked = pts.middle_tip.y < top && pts.index_tip.y < top; r.hangs = +(top - 0).toFixed(2); r.oneHand = !__wl.twoHanded(d);
      } else if (hold) {
        // On the open hand: every part of the hand that is under the thing is below its foot.
        const under = Object.values(pts).filter((p) => Math.hypot(p.x, p.z) < SHAPES[kind][0][1]);
        r.under = under.length; r.below = under.every((p) => p.y < 0.002); r.palm = +root.y.toFixed(3);
      } else r.round = +Math.hypot(pts.middle_tip.x, pts.middle_tip.z).toFixed(3);
      res[kind] = r;
      P.putDown(); await wait(300); a.removeLoose?.(d);
     }
    }
  } catch (e) { out.error = String(e.stack || e).slice(0, 400); }
  if (P.held) P.putDown();
  if (B.look !== mine) { B.make(mine); P.setEyeHeight(B.eyeHeight, B.scale); }
  P.pitch = was.pitch; P.syncCamera(); B.fists = was.fists; __wl.hud.menu(menuWas);
  return out;
})()
