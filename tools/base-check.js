// The new Jonah and Wren (D-130): two things to draw whoever they are and whatever they wear, nothing of the skin outside a
// collar, pictures painted in the skin, hair and marks asked for, shared by those who look alike and let go with the last of
// them, an old save's look moved over, and a crowd of them that costs no more draws than the townsfolk do.
(async () => {
  const W = __wl, T = W.THREE, P = W.people, R = W.renderer, out = { stage: 'start' }, r2 = (v) => Math.round(v * 100) / 100, wait = window.__wait || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const make = (l) => P.makePerson(P.validLook({ base: true, ...l })), meshes = (p) => { const m = []; p.obj.traverse((o) => { if (o.isMesh) m.push(o); }); return m; };
  const eight = [...W.director.people.map((p) => p.look), ...W.SISTERS.map((s) => s.look)].filter((l) => l?.base);      // (the named people on these bodies: build D)
  const drop = (p) => { p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); }); p.body.skeleton.dispose(); };
  try {
    const C = P.CREATOR; await P.painted();
    // ---- 1. Every set of clothes, haircut and beard: two draws, and within the limit ----
    out.stage = 'draws'; { let most = 0, body = 0, head = 0, n = 0; const kept = [];
      for (const set of ['m', 'f']) { for (const top of C.tops) for (const bottom of C.bottoms) { const p = make({ set, top, bottom }), m = meshes(p); n++; most = Math.max(most, m.length); body = Math.max(body, p.body.geometry.index.count / 3); kept.push(p); }
        for (const hairStyle of C.hair) for (const beard of set === 'm' ? C.beards : ['none']) { const p = make({ set, hairStyle, beard }), m = meshes(p); n++; most = Math.max(most, m.length); head = Math.max(head, p.headMesh.geometry.index.count / 3); kept.push(p); } }
      const far = kept.map((p) => p.body.userData.lods[1].index.count / p.body.geometry.index.count);
      await P.painted(); kept.forEach(drop); out.draws = { looks: n, most, body, head, far: r2(Math.max(...far)) };
      const E = eight.map((l) => P.makePerson(P.validLook(l), { size: P.PICTURES.town })), L = E.map(meshes); await P.painted(); out.eight = { n: E.length, most: Math.max(...L.map((m) => m.length)), body: Math.max(...E.map((p) => p.body.geometry.index.count / 3)), head: Math.max(...E.map((p) => p.headMesh.geometry.index.count / 3)), far: r2(Math.max(...E.map((p) => p.body.userData.lods[1].index.count / p.body.geometry.index.count))), kept: E.every((p) => p.body.material.userData.canvas.users > 1 && p.headMesh.material.userData.canvas.users > 1), faces: new Set(E.map((p) => p.headMesh.material.userData.canvas.key)).size }; E.forEach(drop); }
    // ---- 2. Nothing of the head's own neck comes through a collar, however they bend: the head in one colour, all else in
    // another, seen from three sides; a patch of it cut off from the rest has come through the cloth ----
    out.stage = 'collars'; { let worst = 0, at = '', n = 0; const S = 200, rt = new T.WebGLRenderTarget(S, S), px = new Uint8Array(S * S * 4), scene = new T.Scene(), cam = new T.PerspectiveCamera(17, 1, 0.05, 10), v = new T.Vector3(), red = new T.MeshBasicMaterial({ color: 0xff0000 }), dark = new T.MeshBasicMaterial({ color: 0x000040 });
      for (const set of ['m', 'f']) for (const top of [...C.tops, ...new Set(eight.filter((l) => l.set === set).map((l) => l.top))]) { const p = make({ set, top, hairStyle: 'bald' }), mine = [p.body.material, p.headMesh.material]; await P.painted(); p.body.material = dark; p.headMesh.material = red; p.body.frustumCulled = p.headMesh.frustumCulled = false; scene.add(p.obj); const mx = new T.AnimationMixer(p.obj), neck = p.obj.getObjectByName('neck_01');
        for (const clip of ['Idle_Loop', 'Sprint_Loop', 'Crouch_Idle_Loop', 'Swim_Fwd_Loop', 'Sitting_Idle_Loop']) { if (!W.clips[clip]) continue; mx.stopAllAction(); mx.clipAction(W.clips[clip]).play(); mx.setTime(0.2); p.obj.updateMatrixWorld(true); neck.getWorldPosition(v);
          for (const [yaw, up] of [[0.3, 0.1], [1.6, 0.1], [-1.2, 0.4]]) { cam.position.set(v.x + 1.6 * Math.sin(yaw) * Math.cos(up), v.y + 1.6 * Math.sin(up), v.z + 1.6 * Math.cos(yaw) * Math.cos(up)); cam.lookAt(v); cam.updateMatrixWorld(); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.readRenderTargetPixels(rt, 0, 0, S, S, px); n++;
            const seen = new Uint8Array(S * S), sizes = []; for (let k = 0; k < S * S; k++) if (!seen[k] && px[k * 4] > 120) { let size = 0; const L = [k]; seen[k] = 1; while (L.length) { const q = L.pop(), x = q % S; size++; for (const o of [x > 0 ? q - 1 : -1, x < S - 1 ? q + 1 : -1, q - S, q + S]) if (o >= 0 && o < S * S && !seen[o] && px[o * 4] > 120) { seen[o] = 1; L.push(o); } } sizes.push(size); }
            sizes.sort((a, b) => b - a); const islands = sizes.slice(1).reduce((a, b) => a + b, 0); if (islands > worst) { worst = islands; at = `${set} ${top} ${clip} ${yaw}`; } } }
        p.obj.removeFromParent(); [p.body.material, p.headMesh.material] = mine; drop(p); }
      rt.dispose(); red.dispose(); dark.dispose(); out.collars = { seen: n, through: worst, at }; }
    // ---- 3. The pictures: lighter and darker skin, dyed hair, a tattoo and a scar; the same look is one picture ----
    out.stage = 'pictures'; {
      const read = (p) => { const t = p.headMesh.material.userData.canvas.target, w = t.width, h = t.height, px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(t, 0, 0, w, h, px); return { px, w, h }; };
      const mean = ({ px, w, h }, x0, x1, y0, y1) => { let n = 0; const s = [0, 0, 0]; for (let y = Math.floor(y0 * h); y < y1 * h; y += 3) for (let x = Math.floor(x0 * w); x < x1 * w; x += 3) { for (let k = 0; k < 3; k++) s[k] += px[(y * w + x) * 4 + k]; n++; } return s.map((q) => Math.round(q / n)); };
      const seen = async (l) => { const p = make(l); await P.painted(); const im = read(p); return { p, face: mean(im, 0, 0.62, 0.1, 0.9), hair: mean(im, 0.7, 0.96, 0.05, 0.42) }; };
      const fair = await seen({ set: 'm', skin: 0, hair: 'black' }), dark = await seen({ set: 'm', skin: 8, hair: 'blond' }), same = make({ set: 'm', skin: 0, hair: 'black' }), marked = await seen({ set: 'm', skin: 0, hair: 'black', scars: { cheek: 'l' }, marks: { neckL: 'swallow' } });
      const A = read(fair.p).px, B = read(marked.p).px; let changed = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) > 12) changed++;
      out.pictures = { fair: fair.face, dark: dark.face, black: fair.hair, blond: dark.hair, shared: same.headMesh.material.map === fair.p.headMesh.material.map && same.headMesh.material !== fair.p.headMesh.material, changed: r2(100 * changed / (A.length / 4)) };
      [fair.p, dark.p, same, marked.p].forEach(drop); }
    // ---- 4. Thirty people made and thrown away leave nothing on the graphics card ----
    out.stage = 'freed'; { const before = R.info.memory.textures, L = []; for (let i = 0; i < 30; i++) L.push(P.makePerson(W.creator.randomLook(i % 2 ? 'f' : 'm'))); await P.painted(); const s = new T.Scene(), cam = new T.PerspectiveCamera(); L.forEach((p) => s.add(p.obj)); const rt = new T.WebGLRenderTarget(16, 16); R.setRenderTarget(rt); R.render(s, cam); R.setRenderTarget(null); rt.dispose(); const during = R.info.memory.textures; L.forEach(drop); out.freed = { before, during, after: R.info.memory.textures }; }
    // ---- 5. An old save's look, moved over ----
    out.stage = 'old'; { const o = P.toBase({ set: 'f', outfit: 'net_mender', head: 'braids', hair: 'auburn', skin: -2, build: 'heavy', height: 5, face: [0.4, 0, 0, 0, 0, -0.3] }), m = P.toBase({ set: 'm', outfit: 'fisher', head: 'elder' }), again = P.toBase(o);
      out.old = { f: [o.outfit, o.hairStyle, o.hair, o.build, o.height, o.face[0], o.top, o.bottom], m: [m.outfit, m.hairStyle, m.beard, m.top], same: JSON.stringify(again) === JSON.stringify(o), mine: !!W.save.look.base && W.body.person.look?.base }; }
    // ---- 6. A crowd of them in town: draws beside the townsfolk's, and they walk about like anybody ----
    out.stage = 'crowd'; { if (W.area.id !== 'town') { await W.go('town', { pos: [0.5, 0, 9], yaw: 0 }); await wait(600); } const count = () => { let n = 0; for (const p of W.area.npcs) p.obj.traverse((o) => { if (o.isMesh && o.visible) n++; }); return n; };
      W.area.populate(0); W.area.setFillers(24, true); const theirs = count(), n1 = W.area.npcs.length; const back = W.newBodies(); try { W.area.setFillers(24, true); } finally { back(); } await P.painted(); const ours = count(), n2 = W.area.npcs.length, was = W.area.npcs.map((n) => n.obj.position.clone()); await wait(2500);
      out.crowd = { people: [n1, n2], theirs: r2(theirs / n1), ours: r2(ours / n2), walked: W.area.npcs.filter((n, i) => was[i] && n.obj.position.distanceTo(was[i]) > 0.3).length }; W.area.setFillers(0, true); W.area.populate(); }
    out.stage = 'done';
  } catch (e) { out.error = String(e.stack || e).slice(0, 600); }
  return out;
})()
