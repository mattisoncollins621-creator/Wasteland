// The turning figure (phase 4, build D, D-148): you, as you are dressed, on the Pack's Clothes section and on the You page. It is made by the same code as you are
// in the world (src/assets.js makePerson), so what it wears is what you wear; it never tries on what is only picked (Matt's card, Dec 27: "No, only what I'm wearing").
//
// It is drawn by the game's own renderer in a corner of the game's canvas, just before the world is drawn over it, and copied from there to the page: no second
// drawing surface on the graphics card. As many as thirty times a second, only while it can be seen, and up to twice as large as it is shown, for clean edges.
import * as THREE from 'three';
import { clips, lookHeight, lookKey, makePerson, validLook } from './assets.js';

const TURN = { drag: 0.012, stick: 3.2, step: Math.PI / 4, start: 0.4, ease: 10 };

/** look(): how you look now, clothes and all. */
/** paint(person): what you have got on you, laid on the figure too (src/blood.js soil, D-160). */
export function makeFigure({ renderer, look, paint = () => {} }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40), table = new THREE.Group(); scene.add(table);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a7a60, 1.9)); const key = new THREE.DirectionalLight(0xfff0d8, 2.0); key.position.set(-1.5, 3, 3); scene.add(key); const rim = new THREE.DirectionalLight(0xcfe0e8, 0.7); rim.position.set(2.5, 2, -2.5); scene.add(rim);
  // The paper it stands on, lighter in the middle, and its shadow at its feet: painted.
  const paper = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  scene.background = paper(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.7); r.addColorStop(0, '#efe3c4'); r.addColorStop(0.62, '#dcc99e'); r.addColorStop(1, '#c5ae7e'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.95), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paper(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(60,40,20,.5)'); r.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }) })); shade.rotation.x = -Math.PI / 2; scene.add(shade);

  const el = document.createElement('div'); el.className = 'figure'; el.innerHTML = '<canvas></canvas><h4></h4><span class="arr" data-by="-1" title="Turn">↺</span><span class="arr r" data-by="1" title="Turn">↻</span><small></small>';
  const cv = el.querySelector('canvas'), pen = cv.getContext('2d'), F = { person: null, mixer: null, key: '', yaw: TURN.start, to: TURN.start, shown: false, due: 0, old: [], size: [0, 0], frames: 0 };
  const dispose = (p) => { if (!p) return; p.obj.removeFromParent(); p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); }); p.body?.skeleton.dispose(); };
  const painted = (p) => [p.body, p.headMesh].every((m) => m.material.userData.canvas?.ready ?? true);
  function rebuild(l) {
    const was = F.person, at = F.mixer?.time || 0; F.mixer?.stopAllAction(); const p = F.person = makePerson(l); p.obj.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
    F.mixer = new THREE.AnimationMixer(p.obj); F.mixer.clipAction(clips.Idle_Loop || Object.values(clips)[0]).play(); F.mixer.setTime(at); table.add(p.obj);
    // (The one before is seen until the new one's paint is on it, and thrown away after it, so that a picture they share is not painted twice.)
    paint(p); if (was) F.old.push(was); p.obj.visible = !was; F.tall = lookHeight(l); F.asked = performance.now();
  }
  const settle = () => { const p = F.person; if (!p || (!painted(p) && performance.now() - F.asked < 3000)) return; if (F.old.length) { p.obj.visible = true; F.old.splice(0).forEach(dispose); } };
  const api = {
    el, get state() { return F; }, get shown() { return F.shown; },
    /** Put it in this place on the page, `high` pixels high. title: what is written over it; hint: under it. */
    show(slot, high, { title = '', hint = '' } = {}) {
      if (!slot) return; slot.replaceWith(el); el.style.height = `${high}px`; el.querySelector('h4').textContent = title; el.querySelector('small').textContent = hint;
      if (!F.shown) { F.shown = true; F.due = 0; } api.dress();
    },
    /** Dressed again, if anything of how you look has changed. */
    dress() { const l = validLook(look()), k = lookKey(l) + JSON.stringify([l.face, l.build, l.height, l.law, l.marks, l.scars]); if (k !== F.key || !F.person) { F.key = k; rebuild(l); } else paint(F.person); },
    hide() { if (!F.shown) return; F.shown = false; el.remove(); F.mixer?.stopAllAction(); F.old.splice(0).forEach(dispose); dispose(F.person); F.person = F.mixer = null; F.key = ''; },
    turn(by) { F.yaw += by; F.to = F.yaw; }, step(by) { F.to += by * TURN.step; },
    /** One frame of the page: `now` in milliseconds; stick: how far the right stick is pushed across. */
    draw(now, dt, stick = 0) {
      if (!F.shown || !F.person || !el.isConnected) return; if (Math.abs(stick) > 0.15) api.turn(stick * TURN.stick * dt); if (now < F.due) return; const gap = Math.min(0.1, Math.max(0, (now - (F.at || now)) / 1000)); F.at = now; F.due = now + 30;
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      const box = renderer.domElement, pr = renderer.getPixelRatio(), dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      const over = Math.min(2, box.width / cw, box.height / ch), pw = Math.floor(cw * over), ph = Math.floor(ch * over);
      settle(); F.mixer.update(gap); F.yaw += (F.to - F.yaw) * Math.min(1, gap * TURN.ease); table.rotation.y = F.yaw;
      // (All of them from the crown of a hat to the shadow under their boots, whatever the shape of the frame.)
      const H = F.tall + 0.06, mid = H * 0.5 - 0.015, span = Math.max(H * 1.1, 1.0 * h / w); camera.aspect = w / h; camera.position.set(0, mid + 0.2, span / 2 / Math.tan(10 * Math.PI / 180)); camera.lookAt(0, mid, 0); camera.updateProjectionMatrix();
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setViewport(0, 0, pw / pr, ph / pr); renderer.setScissor(0, 0, pw / pr, ph / pr); renderer.setScissorTest(true); renderer.render(scene, camera);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, box.width / pr, box.height / pr); renderer.setScissor(0, 0, box.width / pr, box.height / pr); renderer.shadowMap.autoUpdate = auto;
      pen.imageSmoothingQuality = 'high'; pen.drawImage(box, 0, box.height - ph, pw, ph, 0, 0, cw, ch); F.frames++;
    },
  };
  let drag = null;
  el.addEventListener('pointerdown', (e) => { const by = e.target.dataset?.by; if (by) { api.step(+by); return; } drag = { x: e.clientX, yaw: F.yaw }; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (drag) { F.yaw = F.to = drag.yaw + (e.clientX - drag.x) * TURN.drag; } });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { drag = null; });
  return api;
}
