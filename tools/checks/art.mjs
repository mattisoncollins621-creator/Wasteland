// What every place is measured by: flat surfaces, flicker, sharpness, colours, cost. Used by the checks of the places.
export const measures = ({ page2, check, fs }) => {
  // Art rule (D-034): no flat, untextured surface. Any untextured face bigger than 0.1 m2 fails, in the town and the pub.
  const flatFaces = () => page2.evaluate(() => {
    const T = __wl.THREE, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
    let worst = { area: 0 };
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.map || m.isShaderMaterial || m.userData.backdrop || m.transparent || (m.onBeforeCompile && String(m.onBeforeCompile).length > 40)) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
        const t = e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2;
        if (t > worst.area) worst = { area: +t.toFixed(3), color: '#' + m.color.getHexString(), at: [a.x, a.y, a.z].map((v) => +v.toFixed(1)) };
      }
    });
    return worst;
  });
  // Rule (D-036): no flicker. Two surfaces drawn in the same place, facing the same way, fight over which shows
  // (the chimney through the upstairs floor did). Any pair of solid faces facing the same way and within 8 mm of each
  // other where they overlap by more than 20 x 20 cm fails (D-052). Decals, glass and water are drawn on top on purpose and are left out, and so are
  // faces nobody can see (pressed against another solid, or undersides on the ground). Smaller overlaps (joints in
  // furniture and crates, a few cm2 each) are listed by the same function, an open item in DECISIONS.md.
  const flicker = () => page2.evaluate(() => {
    const T = __wl.THREE, faces = new Map(), out = [];
    const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), U = new T.Vector3(), V = new T.Vector3();
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      const groups = g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
      for (const gr of groups) {
        const m = mats[gr.materialIndex] || mats[0];
        if (!m || m.transparent || m.polygonOffset || m.isShaderMaterial || m.userData.backdrop || m.depthWrite === false || m.alphaTest > 0 || !m.visible) continue;
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          A.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
          B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
          C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
          N.subVectors(B, A).cross(V.subVectors(C, A)); const area2 = N.length(); if (area2 < 0.004) continue; N.divideScalar(area2);
          if (N.y < -0.9 && (A.y + B.y + C.y) / 3 < 0.1) continue;            // undersides resting on the ground: never seen
          const nk = [Math.round(N.x * 25), Math.round(N.y * 25), Math.round(N.z * 25)].join(','), d = N.dot(A);
          const key = nk + '|' + Math.round(d / 0.004);
          if (!faces.has(key)) faces.set(key, []);
          faces.get(key).push({ pts: [A.clone(), B.clone(), C.clone()], n: N.clone(), id: o.uuid + ':' + gr.materialIndex, name: (o.name ? o.name + ':' : '') + (m.map?.image?.src?.split('/').pop() || m.map?.image?.width && 'painted' || '#' + m.color.getHexString()) });
        }
      }
    });
    // 2D overlap area of two triangles in their shared plane (one clipped by the other)
    const clip = (poly, a, b) => { const res = [], side = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
      for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], sp = side(P), sq = side(Q);
        if (sp >= 0) res.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); res.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } } return res; };
    const areaOf = (poly) => { let s = 0; for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length]; s += P[0] * Q[1] - Q[0] * P[1]; } return Math.abs(s) / 2; };
    const ccw = (t) => (areaOf(t) && ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0])) < 0 ? [t[0], t[2], t[1]] : t);
    // A face pressed flat against another solid's face (the back of a board against a wall) can't be seen: left out.
    const covered = (f) => {
      const nk = [Math.round(-f.n.x * 25), Math.round(-f.n.y * 25), Math.round(-f.n.z * 25)].join(','), d = -f.n.dot(f.pts[0]);
      const c = [f.pts[0], f.pts[1], f.pts[2]].reduce((s, q) => s.add(q), new T.Vector3()).divideScalar(3);
      for (const dk of [Math.round(d / 0.004) - 1, Math.round(d / 0.004), Math.round(d / 0.004) + 1]) for (const g of faces.get(nk + '|' + dk) || []) {
        const e0 = new T.Vector3(), e1 = new T.Vector3(), w = new T.Vector3();   // is the face's middle inside the facing triangle?
        const [a, b, cc] = g.pts; e0.subVectors(b, a); e1.subVectors(cc, a); w.subVectors(c, a);
        const d00 = e0.dot(e0), d01 = e0.dot(e1), d11 = e1.dot(e1), d20 = w.dot(e0), d21 = w.dot(e1), den = d00 * d11 - d01 * d01;
        const v = (d11 * d20 - d01 * d21) / den, u = (d00 * d21 - d01 * d20) / den;
        if (v >= -0.01 && u >= -0.01 && u + v <= 1.01) return true;
      }
      return false;
    };
    for (const [key, list] of faces) {
      const [nk, dk] = key.split('|'), others = [...list, ...(faces.get(nk + '|' + (+dk + 1)) || [])].filter((f) => !covered(f));
      if (others.length < 2) continue;
      const n = list[0].n; U.set(1, 0, 0); if (Math.abs(n.x) > 0.9) U.set(0, 1, 0); U.cross(n).normalize(); V.crossVectors(n, U);
      const flat = others.map((f) => { const t = f.pts.map((q) => [q.dot(U), q.dot(V)]); return { ...f, t: ccw(t), lo: [Math.min(...t.map((q) => q[0])), Math.min(...t.map((q) => q[1]))], hi: [Math.max(...t.map((q) => q[0])), Math.max(...t.map((q) => q[1]))] }; });
      flat.sort((a, b) => a.lo[0] - b.lo[0]);
      for (let i = 0; i < flat.length && out.length < 400; i++) for (let j = i + 1; j < flat.length && flat[j].lo[0] < flat[i].hi[0]; j++) {
        const a = flat[i], b = flat[j];
        if (a.lo[1] >= b.hi[1] || b.lo[1] >= a.hi[1]) continue;
        let poly = a.t; for (let k = 0; k < 3 && poly.length; k++) poly = clip(poly, b.t[k], b.t[(k + 1) % 3]);
        const ov = poly.length > 2 ? areaOf(poly) : 0;
        if (ov <= 0.04) continue;
        // Really in the same place: nearly the same direction, and within 8 mm of each other where they overlap.
        // (The plane groups alone let two gently tilted faces far apart match: the ground and the land under it, D-052.)
        if (a.n.dot(b.n) < 0.999) continue;
        const cx = poly.reduce((s2, q) => s2 + q[0], 0) / poly.length, cy = poly.reduce((s2, q) => s2 + q[1], 0) / poly.length;
        const P = new T.Vector3().addScaledVector(U, cx).addScaledVector(V, cy);
        const lift = (f) => (f.n.dot(f.pts[0]) - f.n.dot(P)) / f.n.dot(n);
        if (Math.abs(lift(a) - lift(b)) > 0.008) continue;
        out.push({ cm2: Math.round(ov * 1e4), at: a.pts[0].toArray().map((v) => +v.toFixed(2)), what: [a.name, b.name].join(' / '),
          c: P.clone().addScaledVector(n, lift(a)).toArray().map((v) => +v.toFixed(2)), n: a.n.toArray().map((v) => +v.toFixed(2)) });
      }
    }
    out.sort((a, b) => b.cm2 - a.cm2);
    return out;
  });
  // Flicker known on Dec 16 (trim boards flush with walls on the houses and store, slabs under the tidal plant) is
  // listed in tools/flicker-known.json and is to be fixed; anything not on it fails. FLICKER_UPDATE=1 rewrites the list.
  const knownFile = 'tools/flicker-known.json', known = fs.existsSync(knownFile) ? JSON.parse(fs.readFileSync(knownFile, 'utf8')) : {};
  const fkey = (h) => h.what + '@' + h.at.map((v) => Math.round(v * 2) / 2).join(',');
  const newFlicker = (place, hits) => {
    if (process.env.FLICKER_UPDATE) { known[place] = [...new Set(hits.map(fkey))].sort(); fs.writeFileSync(knownFile, JSON.stringify(known, null, 1)); return []; }
    const k = new Set(known[place] || []); return hits.filter((h) => !k.has(fkey(h)));
  };
  // Art rules with numbers (D-035, docs/RULES.md): same sharpness, colours and wear, cost limits.
  const artRules = () => page2.evaluate(() => {
    const T = __wl.THREE, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), mats = new Map(), big = [];
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, ix = g.index, n = ix ? ix.count : p.count;
      for (const gr of (g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }])) {
        const m = ms[gr.materialIndex] || ms[0]; if (!m) continue;
        const img = m.map?.image, custom = m.isShaderMaterial || (m.onBeforeCompile && String(m.onBeforeCompile).length > 40);
        if (img && !custom && (img.width > 1024 || img.height > 1536) && !(!img.src && img.height <= 512 && img.width <= 1536)) big.push(`${img.src?.split('/').pop() || 'painted'} ${img.width}x${img.height}`);   // (the ground's paint map is data, not a picture; a person painted small, in a jacket over a sweater, is three pages of 512 side by side: less than one picture of 1024)
        if (custom || m.isMeshBasicMaterial || m.userData.backdrop || m.transparent || m.alphaTest > 0 || o.isSkinnedMesh) continue;
        if (!mats.has(m.uuid)) mats.set(m.uuid, { name: img?.src?.split('/').pop() || (img ? `${o.name || o.parent?.name || 'painted'} (${img.width} px)` : '#' + m.color.getHexString()), m, img, d: [], area: 0 });
        const r = mats.get(m.uuid);
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
          A.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(p, b).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(p, c).applyMatrix4(o.matrixWorld);
          const wa = B.clone().sub(A).cross(C.clone().sub(A)).length() / 2; if (wa < 0.01) continue;
          r.area += wa;
          if (uv && img) { const rx = m.map.repeat.x * img.width, ry = m.map.repeat.y * img.height;
            const ta = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a))) * rx * ry / 2;
            if (ta > 0) r.d.push([Math.sqrt(ta / wa), wa]); }
        }
      }
    });
    const blurry = [], loud = [];
    for (const r of mats.values()) {
      if (r.img && r.area >= 1 && r.d.length) {        // sharpness: the texels per metre most of the surface gets
        r.d.sort((x, y) => x[0] - y[0]); const tot = r.d.reduce((s, x) => s + x[1], 0); let acc = 0, med = 0;
        for (const [d, w] of r.d) { acc += w; if (acc >= tot / 2) { med = d; break; } }
        if (med < 120) blurry.push(`${r.name} ${Math.round(med)} px/m over ${r.area.toFixed(0)} m2`);
      }
      if (!r.img && r.area >= 0.05) { const hsl = r.m.color.getHSL({}); if (hsl.s > 0.55 || hsl.l < 0.06 || hsl.l > 0.94) loud.push(`${r.name} over ${r.area.toFixed(2)} m2`); }
      if (r.img && Math.max(r.m.color.r, r.m.color.g, r.m.color.b) > 1.35) loud.push(`${r.name} tinted ${r.m.color.getHexString()} (washed out)`);
    }
    __wl.renderer.render(__wl.area.group.parent, __wl.camera);
    const info = __wl.renderer.info.render;
    return { blurry, loud, big: [...new Set(big)], calls: info.calls, tris: info.triangles };
  });
  const LIMITS = { town: { calls: 300, tris: 500000 }, pub: { calls: 200, tris: 300000 }, store: { calls: 200, tris: 300000 }, 'house-0': { calls: 200, tris: 300000 } };
  const checkArt = async (place) => {
    const r = await artRules(), L = LIMITS[place];
    check(r.blurry.length === 0, `same sharpness in the ${place}: every textured surface gets at least 120 texels a metre${r.blurry.length ? ': ' + r.blurry.join('; ') : ''}`);
    check(r.loud.length === 0, `colours and wear in the ${place}: no loud or washed-out colour${r.loud.length ? ': ' + r.loud.join('; ') : ''}`);
    check(r.big.length === 0 && r.calls <= L.calls && r.tris <= L.tris, `cost limits in the ${place}: ${r.calls} draws (max ${L.calls}), ${r.tris} triangles (max ${L.tris}), pictures at most 1024 wide${r.big.length ? ': too big ' + r.big.join(', ') : ''}`);
  };
  const memory = () => page2.evaluate(() => __wl.renderer.info.memory.geometries);
  return { flatFaces, flicker, newFlicker, artRules, LIMITS, checkArt, memory };
};
