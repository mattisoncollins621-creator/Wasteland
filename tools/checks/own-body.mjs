export default async ({ page2, check, SLACK }) => {
  // Your own body (D-066; Matt, Dec 16): made from your look, seen from its own eyes. The head is not drawn; the
  // hands are out of view until they are busy (or the menu says always); F raises them; they hold what you carry;
  // they shove and reach; looking down your feet are below you; you can sit where the townsfolk sit; swimming, the
  // strokes leave rings; and with Real shadows on the whole body, head included, casts its shadow.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    const until = (fn, ms, arg) => page2.waitForFunction(fn, arg, { timeout: ms * SLACK }).then(() => true, () => false);
    await page2.evaluate(async () => { await __wl.go('town', { pos: [0.5, 0, 9], yaw: 0 }); __wl.area.populate(0); __wl.player.pitch = 0; });
    await wait(900);
    const seen = (h) => h.z < 1 && Math.abs(h.x) < 1 && h.y > -1.25 && h.y < 1;        // the wrist on the screen (the fingers are above it)
    const hands = () => page2.evaluate(() => __wl.body.hands(__wl.camera));
    const made = await page2.evaluate(() => {
      const b = __wl.body, P = __wl.player, c = __wl.camera.position, f = P.feet();
      return { outfit: b.person.look?.outfit ?? b.look.outfit, saved: __wl.save.look.outfit, eyeAt: +(c.y - f[1]).toFixed(3), eyeHeight: +b.eyeHeight.toFixed(3),
        head: b.headParts.length, headDrawn: b.headParts.some((h) => h.mesh.visible && h.mesh.material.colorWrite !== false), inScene: !!b.person.obj.parent && b.person.obj.visible };
    });
    const rest = await hands();
    await page2.evaluate(() => { const s = document.getElementById('setArms'); s.value = 'always'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(700);
    const always = await hands();
    await page2.evaluate(() => { const s = document.getElementById('setArms'); s.value = 'busy'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(900);
    const hidden = await hands();
    await page2.keyboard.press('KeyF'); await wait(700); const fists = await hands();
    await page2.keyboard.press('KeyF'); await wait(900); const lowered = await hands();
    check(made.inScene && made.outfit === made.saved && Math.abs(made.eyeAt - made.eyeHeight) < 0.03 && made.head >= 1 && !made.headDrawn
      && rest.l.busy === 0 && rest.r.busy === 0 && !seen(rest.l) && !seen(rest.r) && always.l.busy > 0.9 && always.r.busy > 0.9 && seen(always.l) && seen(always.r)
      && hidden.l.busy < 0.05 && fists.l.busy > 0.9 && fists.r.busy > 0.9 && seen(fists.l) && seen(fists.r) && fists.l.y > always.l.y && lowered.r.busy < 0.05,
      `your own body: made from your look, eyes at its eye height, head not drawn; hands out of view until the menu says always or F raises them (${JSON.stringify({ ...made, rest: [rest.l.y, rest.r.y], always: [always.l.y, always.r.y], fists: [fists.l.y, fists.r.y] })})`);

    // Carrying: the right hand is at a mug, both hands at a crate's sides; a shove and a reach use the arms.
    const carry = await page2.evaluate(async () => {
      const P = __wl.player, a = __wl.area, c = __wl.camera.position, w = (ms) => new Promise((r) => setTimeout(r, ms)), b = __wl.body;
      const gap = (h, d, side) => { const t = d.body.translation(); return +Math.hypot(h.at[0] - t.x, h.at[1] - t.y, h.at[2] - t.z).toFixed(2) - (side ? d.half[0] : 0); };
      const mug = a.drop('mug', [c.x, c.y - 0.3, c.z - 0.9]); P.pickUp(mug); await w(1000);
      let h = b.hands(__wl.camera); const m = { busy: h.r.busy, left: h.l.busy, gap: gap(h.r, mug), y: h.r.y };
      P.throwHeld(); await w(120); const thrown = b.act?.kind; await w(700);
      const crate = a.crate('body-test', [c.x, c.y - 0.3, c.z - 1.0], 0.5); P.pickUp(crate); await w(1100);
      h = b.hands(__wl.camera); const k = { l: h.l.busy, r: h.r.busy, gapL: +gap(h.l, crate, true).toFixed(2), gapR: +gap(h.r, crate, true).toFixed(2), apart: +Math.hypot(h.l.at[0] - h.r.at[0], h.l.at[2] - h.r.at[2]).toFixed(2) };
      P.putDown(); await w(500);
      P.shove(); await w(130); h = b.hands(__wl.camera); const shove = { kind: b.act?.kind, l: h.l.busy, r: h.r.busy };
      await w(700);
      return { m, thrown, k, shove };
    });
    check(carry.m.busy > 0.9 && carry.m.left < 0.1 && carry.m.gap < 0.2 && carry.thrown === 'throw' && carry.k.l > 0.9 && carry.k.r > 0.9 && carry.k.gapL < 0.2 && carry.k.gapR < 0.2 && carry.k.apart > 0.45
      && carry.shove.kind === 'shove' && carry.shove.l > 0.3 && carry.shove.r > 0.3,
      `your hands hold what you carry (one at a mug, one on each side of a crate), follow a throw through, and shove (${JSON.stringify(carry)})`);

    // The jointed hands (D-067; Matt, Dec 16: "the hands need to be working"): your body has a hand with fingers that
    // bend on each wrist in place of the outfit's drawn one, in the outfit's glove colour or your skin's; F closes
    // them into fists; carrying a mug the fingers are round it.
    {
      const reach = () => page2.evaluate(() => {
        const b = __wl.body, V = __wl.THREE.Vector3, out = {};
        for (const s of ['l', 'r']) { const h = b.arm[s].jointed; out[s] = +(h.bones.index_03.getWorldPosition(new V()).distanceTo(h.root.getWorldPosition(new V())) / b.arm[s].size).toFixed(3); }
        return out;            // the index finger's last joint from the wrist, in metres at the hand's own size
      });
      const made = await page2.evaluate(() => {
        const b = __wl.body, T = __wl.THREE, body = b.person.body, own = body.geometry, orig = body.userData.lods[0], bones = body.skeleton.bones, m = new T.Matrix4();
        let left = 0;
        for (const s of ['l', 'r']) {
          const hi = bones.findIndex((x) => x.name === 'hand_' + s), li = bones.findIndex((x) => x.name === 'lowerarm_' + s);
          const H = new T.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[hi]).invert()), E = new T.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[li]).invert());
          const al = H.clone().sub(E).normalize(), p = new T.Vector3(), si = orig.attributes.skinIndex, sw = orig.attributes.skinWeight;
          for (const i of new Set(own.index.array)) {
            let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
            if (w > 0.1 && p.fromBufferAttribute(own.attributes.position, i).sub(H).dot(al) > 0.035) left++;
          }
        }
        const colour = (s) => { const c = b.arm[s].jointed.mesh.geometry.attributes.color, a = [0, 0, 0]; for (let i = 0; i < c.count; i++) { a[0] += c.getX(i); a[1] += c.getY(i); a[2] += c.getZ(i); } return a.map((v) => v / c.count); };
        const fit = __wl.handsFit(b.look.outfit), glove = b.person.skinColour;
        const near = (a, t) => a.every((v, k) => v > t[k] * 0.8 && v < t[k] * 1.1);
        return { both: !!(b.arm.l.jointed && b.arm.r.jointed), triangles: b.arm.r.jointed.mesh.geometry.index.count / 3, joints: b.arm.r.jointed.mesh.skeleton.bones.length,
          cut: orig.index.count - own.index.count, left, mode: fit.mode, skinMatches: near(colour('r'), [glove.r, glove.g, glove.b]) && near(colour('l'), [glove.r, glove.g, glove.b]),
          inScene: !!b.arm.r.jointed.mesh.parent && b.arm.r.jointed.mesh.visible, casts: b.arm.r.jointed.mesh.castShadow };
      });
      const open = await reach();
      await page2.keyboard.press('KeyF'); await wait(800); const fist = await reach();
      await page2.keyboard.press('KeyF'); await wait(800); const again = await reach();
      const mug = await page2.evaluate(async () => {
        const P = __wl.player, a = __wl.area, c = __wl.camera.position, w = (ms) => new Promise((r) => setTimeout(r, ms));
        const d = a.drop('mug', [c.x, c.y - 0.3, c.z - 0.9]); P.pickUp(d); await w(1100);
        const b = __wl.body, V = __wl.THREE.Vector3, h = b.arm.r.jointed, t = d.body.translation();
        const r = { reach: +(h.bones.index_03.getWorldPosition(new V()).distanceTo(h.root.getWorldPosition(new V())) / b.arm.r.size).toFixed(3),
          // the fingertip joints are round the mug: nearer its middle than the wrist is
          tip: +h.bones.middle_03.getWorldPosition(new V()).distanceTo(new V(t.x, t.y, t.z)).toFixed(3), wrist: +h.root.getWorldPosition(new V()).distanceTo(new V(t.x, t.y, t.z)).toFixed(3) };
        P.putDown(); await w(500);
        return r;
      });
      // A gloved outfit (the townsfolk's, for the gear to come): the hands take the glove's colour.
      const gloved = await page2.evaluate(() => {
        const b = __wl.body, mine = b.look, fit = __wl.handsFit('dockhand'), look = __wl.people.validLook({ set: 'm', outfit: 'dockhand', head: 'deckhand' });
        b.make(look);
        const c = b.arm.r.jointed.mesh.geometry.attributes.color, a = [0, 0, 0], g = new __wl.THREE.Color().setRGB(...fit.glove[look.colour], __wl.THREE.SRGBColorSpace); let n = 0;
        for (let i = 0; i < c.count; i++) { a[0] += c.getX(i); a[1] += c.getY(i); a[2] += c.getZ(i); n++; }
        const r = { mode: fit.mode, glove: a.every((v, k) => v / n > [g.r, g.g, g.b][k] * 0.8 && v / n < [g.r, g.g, g.b][k] * 1.1) };
        b.make(mine); __wl.player.setEyeHeight(b.eyeHeight, b.scale);
        return r;
      });
      check(made.both && made.inScene && made.casts && made.triangles > 1000 && made.triangles <= 1700 && made.joints === 17 && made.cut > 100 && made.left === 0 && made.mode === 'bare' && made.skinMatches
        && fist.l < open.l * 0.72 && fist.r < open.r * 0.72 && Math.abs(again.r - open.r) < 0.01 && mug.reach < open.r - 0.008 && mug.tip < mug.wrist && gloved.mode === 'glove' && gloved.glove,
        `your hands have fingers that bend: the outfit's drawn hands are off and jointed ones are on your wrists, in the glove's colour or your skin's; F closes them to fists; they close round a mug (${JSON.stringify({ made, open, fist, again, mug, gloved })})`);
    }

    // Looking down: the body stands back from the camera and your feet are below you, on the screen.
    await page2.evaluate(() => { __wl.player.pitch = -1.45; }); await wait(900);
    const down = await page2.evaluate(() => {
      const b = __wl.body, cam = __wl.camera, V = __wl.THREE.Vector3, P = __wl.player;
      const scr = (n) => { const v = b.bones[n].getWorldPosition(new V()).project(cam); return [+v.x.toFixed(2), +v.y.toFixed(2), v.z < 1]; };
      const neck = b.bones.Head.getWorldPosition(new V()), f = P.forward(new V());
      return { back: +((cam.position.x - neck.x) * -Math.sin(P.yaw) + (cam.position.z - neck.z) * -Math.cos(P.yaw)).toFixed(2), l: scr('ball_l'), r: scr('ball_r'), onGround: +(b.bones.ball_l.getWorldPosition(new V()).y - P.feet()[1]).toFixed(2) };
    });
    await page2.evaluate(() => { __wl.player.pitch = 0; });
    const inView = (s) => s[2] && Math.abs(s[0]) < 1 && Math.abs(s[1]) < 1;
    check(down.back > 0.24 && inView(down.l) && inView(down.r) && Math.abs(down.onGround) < 0.12, `looking down, your body is below you with its feet on the ground and on the screen (${JSON.stringify(down)})`);

    // Sitting: E at a free seat sits you on it (eyes lower, the seat yours), and a move key stands you up again.
    const sat = await page2.evaluate(async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), P = __wl.player;
      const s = __wl.area.spots.find((x) => x.type === 'sit' && !x.claimedBy);
      // Stand where people step in to it, facing it.
      await __wl.go('town', { pos: [s.approach.x, s.approach.y, s.approach.z], yaw: 0 }); __wl.area.populate(0);
      const t = __wl.area.spots.filter((x) => x.type === 'sit').sort((p, q) => p.seat.distanceTo(P.pos) - q.seat.distanceTo(P.pos))[0];
      P.yaw = Math.atan2(-(t.seat.x - P.pos.x), -(t.seat.z - P.pos.z)); await w(600);
      return { standing: +(__wl.camera.position.y - P.feet()[1]).toFixed(2), near: !!P.seatNear(), prompt: document.getElementById('prompt')?.textContent || '' };
    });
    await page2.keyboard.press('KeyE'); await wait(1200);
    const seated = await page2.evaluate(() => { const P = __wl.player, st = P.sitting; return { sitting: !!st, claimed: !!st && st.spot.claimedBy === P, eye: st ? +(__wl.camera.position.y - st.spot.approach.y).toFixed(2) : 0, pose: +__wl.body.weights.sit.toFixed(2), prompt: document.getElementById('prompt')?.textContent || '' }; });
    await page2.keyboard.down('KeyW'); await wait(500); await page2.keyboard.up('KeyW'); await wait(300);
    const stood = await page2.evaluate(() => ({ sitting: !!__wl.player.sitting, free: __wl.area.spots.filter((x) => x.type === 'sit').every((x) => x.claimedBy !== __wl.player), eye: +(__wl.camera.position.y - __wl.player.feet()[1]).toFixed(2) }));
    check(sat.near && /Seat: E sit/.test(sat.prompt) && seated.sitting && seated.claimed && seated.eye < sat.standing - 0.3 && seated.eye > 0.8 && seated.pose > 0.9 && /stand up/.test(seated.prompt) && !stood.sitting && stood.free && Math.abs(stood.eye - sat.standing) < 0.1,
      `you can sit on a free seat with E and stand up again by moving (${JSON.stringify({ sat, seated, stood })})`);

    // Swimming: each stroke puts a ring in the water ahead of each hand, and the arms are in the stroke.
    await page2.evaluate(async () => {
      await __wl.go('town', { pos: [-40, 0, 24 + 20], yaw: Math.PI }); await new Promise((r) => setTimeout(r, 1800));
      const s = __wl.area.splashes; s.made = []; const r0 = s.ring.bind(s); s.ring = (x, z, size) => { if (__wl.player.swimming && __wl.player.stroking && Math.hypot(x - __wl.player.pos.x, z - __wl.player.pos.z) < 3) /* (yours: somebody else in the water makes them too) */ s.made.push([x, z, __wl.player.stroke, __wl.player.pos.x, __wl.player.pos.z]); r0(x, z, size); };
    });
    await page2.keyboard.down('KeyW'); await until(() => __wl.area.splashes.made.length >= 4, 20000); const swimHands = await hands(); await page2.keyboard.up('KeyW');
    const swim = await page2.evaluate(() => {
      const P = __wl.player, R = __wl.area.splashes.made, f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
      const ahead = R.map((r) => +((r[0] - r[3]) * f[0] + (r[1] - r[4]) * f[1]).toFixed(2));
      return { swimming: P.swimming, rings: R.length, at: R.map((r) => +r[2].toFixed(2)), ahead };
    });
    check(swim.swimming && swim.rings >= 4 && swim.rings % 2 === 0 && swim.at.every((t) => t >= 0.28 && t < 0.5) && swim.ahead.every((d) => d > 0.4 && d < 0.9) && swimHands.l.busy > 0.9 && swimHands.r.busy > 0.9,
      `swimming forward, each stroke leaves a ring ahead of each hand as the arms reach (${JSON.stringify(swim)})`);

    // Real shadows: the head (not drawn) still casts its shadow with the rest of you; with them off it is not there.
    const sh = await page2.evaluate(async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), s = document.getElementById('setShadows'), b = __wl.body, was = s.value;
      await __wl.go('town', { pos: [0.5, 0, 9], yaw: 0 }); __wl.area.populate(0);
      const set = async (v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await w(400); return b.headParts.every((h) => h.mesh.visible && h.mesh.castShadow && h.mesh.material.colorWrite === false) && b.person.body.castShadow; };
      const on = await set('1'), offAll = await set('0'); const off = b.headParts.every((h) => !h.mesh.visible);
      await set(was);
      return { on, off, offAll };
    });
    check(sh.on && sh.off && !sh.offAll, `with Real shadows on, your whole body casts its shadow, the head you can't see included (${JSON.stringify(sh)})`);
  }
};
