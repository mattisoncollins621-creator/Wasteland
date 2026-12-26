async (T) => {
  // The pictures on the weapon wheel (D-141), drawn from the game's own models: run by tools/make_arm_icons.py, on the built game, through tools/dev/step.mjs.
  const W = __wl, S = 192, world = W.area.group.parent, find = (t) => { let o = null; world.traverse((x) => { if (!o && x.type === t) o = x; }); return o; };
  const Scene = world.constructor, Cam = W.camera.constructor, Rend = W.renderer.constructor, Dir = find('DirectionalLight').constructor, Hemi = find('HemisphereLight').constructor, V = W.camera.position.constructor, Q = W.camera.quaternion.constructor;
  await new Promise((r) => setTimeout(r, 1500)); const R = new Rend({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(S, S); R.setClearColor(0, 0);
  const cam = new Cam(12, 1, 0.1, 50), hemi = new Hemi(0xfff4e2, 0x6a5a48, 2.6), key = new Dir(0xffe9c8, 3.4); key.position.set(-2, 4, 5);
  const a = W.area, take = (kind) => { const d = a.loose(`${kind}-icon`, kind, [0, 40, 0]), m = d.mesh; a.removeLoose(d); return m; };
  // turn: about z (how it leans across the circle), then toward you; loose things lie along x, their far end to the left.
  const LEAN = { boat_hook: -48, shovel: -50, gaff: -48, lantern: 0, molotov: 14, revolver: 8, shotgun: -40, hunting_rifle: -40, lever_rifle: -40, speargun: -40, sawed_off: -24, homemade_gun: -12, flare_gun: 4, company_pistol: 4, fists: 0, mending_kit: 24 };
  for (const kind of [...W.WHEELED, 'fists', 'mending_kit']) {
    const s = new Scene(); s.add(hemi, key); let m, axis = 'x';
    if (kind === 'fists') { const h = W.makeHand('r', { mode: 'bare' }); h.pose(W.HAND_POSES.fist); m = new (find('Group').constructor)(); m.add(h.root, h.anchor, h.mesh); m.rotation.order = 'YXZ'; m.rotation.set(-0.42, -0.62, 0); }
    else if (W.LOOSE.has(kind) && kind !== 'pry_bar' && kind !== 'machete') { m = take(kind); m.visible = true; m.position.set(0, 0, 0); m.quaternion.identity(); const flat = kind === 'shovel' ? 0 : 1; const g = new (find('Group').constructor)(); g.add(m); m.rotation.x = kind === 'torch' || kind === 'belaying_pin' || kind === 'watch_club' || kind === 'baton' ? 0.5 : Math.PI / 2 - (kind === 'shovel' ? 0 : 0.25); m = g; m.rotation.z = -(LEAN[kind] != null ? -LEAN[kind] : 48) * Math.PI / 180; }
    else if (kind === 'pry_bar' || kind === 'machete') { m = take(kind); m.visible = true; m.position.set(0, 0, 0); m.quaternion.identity(); const g = new (find('Group').constructor)(); m.rotation.x = kind === 'machete' ? 0.3 : Math.PI / 2 - 0.25; g.add(m); g.rotation.z = -48 * Math.PI / 180; m = g; }
    else { m = take(kind); m.visible = true; m.position.set(0, 0, 0); m.quaternion.identity(); const g = new (find('Group').constructor)(); if (W.GUN_KINDS.includes(kind)) { m.rotation.set(0, Math.PI / 2, -Math.PI / 2, 'YXZ'); } else if (kind === 'mending_kit') m.rotation.set(0.5, -0.4, 0); else m.rotation.set(0.12, 0.5, 0); g.add(m); g.rotation.z = (LEAN[kind] || 0) * Math.PI / 180; m = g; }
    m.traverse((o) => { o.frustumCulled = false; o.visible = true; }); s.add(m); s.updateMatrixWorld(true);
    // Its bounds as it is seen, corner by corner, so that each fills its circle.
    const P = [], v = new V(); m.traverse((o) => { const p = o.isMesh && o.geometry.attributes.position; if (!p) return; const step = Math.max(1, Math.floor(p.count / 900)); for (let i = 0; i < p.count; i += step) { if (o.isSkinnedMesh) { o.skeleton.update(); o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); } else v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (kind === 'boat_hook' && v.y < 0.2) continue; P.push(v.x, v.y, v.z); } });      // (the boat hook is too long to know at this size: its head)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, Math.hypot(P[i] - cx, P[i + 1] - cy)); if (!(r > 0)) { console.log('> no shape for ' + kind); r = 0.2; }
    const far = r / Math.tan(6 * Math.PI / 180) * 1.04; cam.near = far * 0.5; cam.far = far * 2; cam.position.set(cx, cy, cz + far); cam.lookAt(cx, cy, cz); cam.updateProjectionMatrix(); R.render(s, cam); R.render(s, cam);
    T.shots[kind] = R.domElement.toDataURL('image/png');
  }
  return [...W.WHEELED, 'fists', 'mending_kit'];
}
