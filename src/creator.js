// The character creator (phase 1 step 3, D-065; made again for the new Jonah and Wren, D-130): your name, your body (man or
// woman, build and height), your face (shaped with six sliders), skin, hair, his beard, face scars, tattoos and scars on
// the forearms, hands and neck, clothes as a top and a bottom, and your five attributes: each starts at 5, you have 5
// points to add, and lowering one (down to 1) gives a point back.
//
// It opens on a new game, and from the menu while the game is a test scene. The figure is drawn by the game's own
// renderer in a small scene of its own (no second drawing surface, which would cost the Chromebook memory), with the
// panel down the left and the figure in the space to its right. Drag to turn it. The figure is made by the same code
// as every townsperson (assets.js makePerson), so what you see is what the town sees.
import * as THREE from 'three';
import { makePerson, clips, CREATOR, validLook, toBase, lookHeight, DEFAULT_PLAYER_LOOK } from './assets.js';
import { TOPS, BOTTOMS, HAIR, BEARDS, FACE_SCARS, SKINS, MARKS, PLACES, marksFor, OWN_HAIR } from './base.js';
import { ATTRS, SKILLS, SKILL_ATTR, RULES, validAttributes, Character, fullName, nameFor } from './character.js';
import { HAIR_COLOURS } from './people.js';
import { BACKGROUND_WORDS, SIX, begin } from './background.js';
import { cash } from './job.js';
import { lookOf } from './items.js';

const MORPH_NAMES = { wide: 'Face width', tall: 'Face length', jaw: 'Jaw', chin: 'Chin', nose: 'Nose', brow: 'Brow' };
const ATTR_TEXT = {
  strength: ['Strength', 'Carrying, and hitting hard'], agility: ['Agility', 'Speed, sneaking, a steady aim'],
  endurance: ['Endurance', 'Health and stamina'], wits: ['Wits', 'Noticing things, learning faster'], charm: ['Charm', 'Talking, and prices'],
};
const SKILL_NAMES = { guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter', medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics' };
const PANEL = 400;                              // the panel's width in CSS pixels (index.html #creator .cpanel)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TOTAL = ATTRS.length * RULES.attr.base + RULES.creatorPoints;
const heightFactor = (look) => lookHeight(look) / lookHeight({ ...look, height: 0 });

/** A random look within what the creator offers, for set 'm' or 'f'. */
export function randomLook(set, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], marks = {}, scars = {};
  if (rnd() < 0.35) { const at = pick(['armL', 'armR', 'handL', 'handR', 'neckL', 'neckR']); marks[at] = pick(marksFor(at)); }
  if (rnd() < 0.25) scars[pick(CREATOR.scars)] = pick(['l', 'r']);
  return validLook({
    base: true, set, top: pick(CREATOR.tops), bottom: pick(CREATOR.bottoms), hairStyle: pick(set === 'f' ? ['bob', 'tail', 'bun', 'cropped', 'combed', 'curls', 'braids', 'shaggy'] : ['cropped', 'combed', 'slick', 'curls', 'braids', 'shaggy', 'tail', 'shaved', 'bald']),
    hair: pick([null, null, ...CREATOR.hairColours.filter((c) => c !== 'white' && c !== 'grey')]), beard: rnd() < 0.5 ? 'none' : pick(CREATOR.beards), skin: Math.floor(rnd() * SKINS.length), marks, scars,
    face: CREATOR.morphs.map(() => Math.round((rnd() + rnd() - 1) * 0.8 * 20) / 20), build: pick(['slim', 'average', 'average', 'heavy']), height: Math.round((rnd() + rnd() - 1) * CREATOR.height),
  });
}

export function makeCreator({ hud, canvas, onDone }) {
  const root = hud.$('creator'), panel = hud.$('cpanel'); let api_ = null;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b261f);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  scene.add(new THREE.HemisphereLight(0xf4ecdf, 0x5a4d3f, 1.7));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.3); key.position.set(1.8, 3.2, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb4c8d8, 0.8); rim.position.set(-2.5, 2.5, -2.5); scene.add(rim);
  // A round floor with a soft shadow under the feet (no real shadows: the town's are off on the Chromebook too).
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g2 = cv.getContext('2d'), grad = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)'); grad.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = grad; g2.fillRect(0, 0, 128, 128);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshLambertMaterial({ color: 0x40382e }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; scene.add(blob);
  const turntable = new THREE.Group(); scene.add(turntable);

  const st = {
    open: false, mode: 'new', step: 'look', bg: null, over: null, look: null, name: '', attrs: {}, person: null, mixer: null, yaw: 0.35, focus: 'body',
    view: { y: 1, d: 4.4 }, before: null, old: [],
  };

  // ---- the figure ----
  /** What you have on besides a shirt and pants (a cap, gloves), by what you did while you were gone: of the one looked at, on the page where that is chosen. */
  const wearing = () => { const id = st.mode === 'new' ? st.over || st.bg : null; if (!id) return st.look; const gear = {}; for (const k of SIX[id].wears) gear[k === 'work_gloves' ? 'gloves' : 'hat'] = k; const L = lookOf(gear); return { ...st.look, hat: L.hat, gloves: L.gloves, ...(st.step === 'bg' ? SIX[id].look : {}) }; };
  function dispose(p) {
    if (!p) return;
    p.obj.removeFromParent();
    p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
    p.body?.skeleton.dispose();
  }
  function rebuild() {
    const was = st.person, clock = st.mixer?.time || 0; st.mixer?.stopAllAction();
    st.look = validLook(st.look);
    const p = makePerson(wearing());
    st.builtHeight = st.look.height;
    p.obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    turntable.add(p.obj);
    st.person = p;
    st.mixer = new THREE.AnimationMixer(p.obj);
    const clip = clips.Idle_Loop || Object.values(clips)[0];
    if (clip) { st.mixer.clipAction(clip).play(); st.mixer.setTime(clock); }
    // (The one before is thrown away last, so that a picture both of them wear is not painted again; and it is what is
    // seen until the new one's paint is on it.)
    st.old.push(was); p.obj.visible = !was; const swap = () => { p.obj.visible = true; for (const o of st.old.splice(0)) if (o !== st.person) dispose(o); };
    const pics = [p.body, p.headMesh].map((m) => m.material.userData.canvas), wait = (n) => { if (st.person !== p) return; if (pics.every((c) => c.ready) || n > 180) swap(); else requestAnimationFrame(() => wait(n + 1)); }; wait(0);
  }
  /** Face sliders change only the head's shape: no need to make the figure again. */
  function reshapeFace() { if (st.person) st.person.headMesh.morphTargetInfluences = [...st.look.face, 0, 0, 0]; }

  // ---- the panel ----
  const pointsLeft = () => TOTAL - ATTRS.reduce((t, a) => t + st.attrs[a], 0);
  function row(label, inner, cls = '') { return `<div class="crow ${cls}"><span>${label}</span><div>${inner}</div></div>`; }
  function stepper(id, text) { return `<button class="quiet small" data-step="${id}" data-d="-1" aria-label="Previous">◀</button><b class="cval">${text}</b><button class="quiet small" data-step="${id}" data-d="1" aria-label="Next">▶</button>`; }
  function choice(id, opts, value) {
    return opts.map(([v, t]) => `<button class="small ${v === value ? '' : 'quiet'}" data-choose="${id}" data-v="${v}">${t}</button>`).join('');
  }
  /** The first page of a new game: what you did in the ten years you were gone (D-161). */
  function renderBackground() {
    const P = BACKGROUND_WORDS.page;
    panel.innerHTML = `${st.note ? `<p class="cnote" id="cOld">${esc(st.note)}</p>` : ''}<h1>${esc(P.company)}</h1><p class="aside">${esc(P.aside)}</p><p class="clead">${esc(P.lead)}</p>
      <div class="bgs">${backgroundCards(st.bg)}</div>`;
  }
  function render() {
    if (st.step === 'bg') { renderBackground(); return; }
    const L = st.look, set = L.set, bare = L.hairStyle === 'bald' || L.hairStyle === 'shaved';
    const left = pointsLeft();
    const sheet = new Character({ attributes: st.attrs }); if (st.bg && st.mode === 'new') begin(sheet, st.bg, true);
    const best = [...SKILLS].sort((a, b) => sheet.skills[b] - sheet.skills[a]).slice(0, 3).map((s) => `${SKILL_NAMES[s]} ${Math.round(sheet.skills[s])}`).join(', ');
    const swatch = (v, colour, title) => `<button class="swatch ${L.hair === v ? 'on' : ''}" data-hair="${v ?? ''}" title="${title}" style="background:${colour}"></button>`;
    panel.innerHTML = `
      <h1>${st.mode === 'new' ? 'Coming home' : 'Change your character'}</h1>
      <p class="clead">${st.mode === 'new' ? 'You were born in Goodhaven and left years ago. Now you’re back, for a funeral. Who comes home?' : 'Test scene only: change how you look and your attributes. What you carry stays.'}</p>
      ${st.note ? `<p class="cnote" id="cOld">${esc(st.note)}</p>` : ''}
      ${st.mode === 'new' && st.bg ? `<section data-focus="body"><h3>${esc(BACKGROUND_WORDS.six[st.bg].name)}</h3><p class="cnote">${esc(BACKGROUND_WORDS.six[st.bg].line)}</p>${row('', '<button class="quiet small" data-act="bgBack">Change</button>')}</section>` : ''}
      <section data-focus="body">
        <h3>Name</h3>
        <p class="cname"><b id="cFull">${esc(fullName(nameFor(L.set)))}</b></p>
        <h3>Body</h3>
        ${row('', choice('set', [['m', 'Man'], ['f', 'Woman']], set))}
        ${row('Build', choice('build', CREATOR.builds.map((b) => [b, b[0].toUpperCase() + b.slice(1)]), L.build))}
        ${row(`Height <small>${lookHeight(L).toFixed(2)} m</small>`, `<input type="range" data-range="height" min="${-CREATOR.height}" max="${CREATOR.height}" step="1" value="${L.height}">`)}
      </section>
      <section data-focus="face">
        <h3>Hair</h3>
        ${row('Hair', stepper('hairStyle', HAIR[L.hairStyle]))}
        ${set === 'm' ? row('Beard', stepper('beard', BEARDS[L.beard])) : ''}
        ${row('Colour', `<div class="swatches">${swatch(null, '#' + new THREE.Color(OWN_HAIR).getHexString(), 'medium brown')}${CREATOR.hairColours.map((h) => swatch(h, '#' + new THREE.Color(HAIR_COLOURS[h]).getHexString(), h)).join('')}</div>`)}
        ${bare && (set === 'f' || L.beard === 'none') ? '<p class="cnote">With no hair, the colour is only in the eyebrows.</p>' : ''}
        <h3>Skin</h3>
        ${row(SKINS[L.skin][0], `<div class="swatches">${SKINS.map(([n, c], i) => `<button class="swatch ${L.skin === i ? 'on' : ''}" data-skin="${i}" title="${n}" aria-label="${n} skin" style="background:rgb(${(c || [232, 181, 150]).join(',')})"></button>`).join('')}</div>`)}
        <h3>Face</h3>
        ${CREATOR.morphs.map((m, i) => row(MORPH_NAMES[m], `<input type="range" data-morph="${i}" min="-1" max="1" step="0.05" value="${L.face[i]}">`)).join('')}
        ${row('', '<button class="quiet small" data-act="faceReset">Reset the face’s shape</button>')}
        <h3>Scars on the face</h3>
        ${CREATOR.scars.map((k) => row(FACE_SCARS[k], choice('scar:' + k, [['', 'None'], ['l', 'Left'], ['r', 'Right']], L.scars[k] || ''))).join('')}
      </section>
      <section data-focus="body">
        <h3>Clothes</h3>
        ${row('Top', stepper('top', TOPS[L.top]))}
        ${row('Pants and boots', stepper('bottom', BOTTOMS[L.bottom]))}
      </section>
      <section data-focus="marks">
        <h3>Tattoos and scars</h3>
        ${CREATOR.places.map((k) => row(PLACES[k], stepper('mark:' + k, L.marks[k] ? MARKS[L.marks[k]][0] : 'None'))).join('')}
        ${(L.marks.armL || L.marks.armR) && L.top !== 'shirt' ? '<p class="cnote">Forearms only show with the red work shirt, whose sleeves are rolled.</p>' : ''}
      </section>
      <section data-focus="body">
        <h3>Attributes <small class="${left ? 'cwarn' : ''}">${left > 0 ? `${left} point${left > 1 ? 's' : ''} to spend` : left < 0 ? `${-left} too many` : 'all points spent'}</small></h3>
        ${ATTRS.map((a) => row(`${ATTR_TEXT[a][0]}<small>${ATTR_TEXT[a][1]}</small>`,
    `<button class="quiet small" data-attr="${a}" data-d="-1" ${st.attrs[a] <= RULES.attr.min ? 'disabled' : ''} aria-label="Less ${ATTR_TEXT[a][0]}">−</button><b class="cval">${st.attrs[a]}</b><button class="quiet small" data-attr="${a}" data-d="1" ${st.attrs[a] >= RULES.attr.max || left <= 0 ? 'disabled' : ''} aria-label="More ${ATTR_TEXT[a][0]}">+</button>`, 'cattr')).join('')}
        <p class="cnote">Health ${sheet.maxHealth} · Carry ${sheet.carryLimit} lb · Best skills: ${best}</p>
      </section>
      <div class="cfoot">
        <p class="cnote cwarn" id="cWhy"></p>
        <button class="quiet" data-act="random">Random look</button>
        ${st.mode === 'edit' ? '<button class="quiet" data-act="cancel">Cancel</button>' : ''}
        <button data-act="done" id="cDone">${st.mode === 'new' ? 'Come home' : 'Done'}</button>
      </div>`;
    why();
  }
  function why() {
    const left = pointsLeft(), el = hud.$('cWhy');
    st.name = nameFor(st.look.set);                                   // (the name follows the body: D-108)
    const full = hud.$('cFull'); if (full) full.textContent = fullName(st.name);
    const msg = left > 0 ? `Spend your ${left} attribute point${left > 1 ? 's' : ''}.` : '';
    if (el) el.textContent = msg;
    const done = hud.$('cDone'); if (done) done.disabled = !!msg;
  }

  // ---- what the panel does ----
  panel.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.morph != null) { st.look.face[+t.dataset.morph] = +t.value; reshapeFace(); return; }
    if (t.dataset.range === 'height') {
      // Height while dragging: the figure is scaled straight away (it is made again when the slider is let go).
      st.look.height = +t.value;
      if (st.person) st.person.obj.scale.setScalar(st.person.scale * heightFactor(st.look) / heightFactor({ ...st.look, height: st.builtHeight }));
      const lab = t.closest('.crow')?.querySelector('small'); if (lab) lab.textContent = `${lookHeight(st.look).toFixed(2)} m`;
      return;
    }
  });
  panel.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.range === 'height') { rebuild(); render(); }
  });
  panel.addEventListener('focusin', (e) => { const s = e.target.closest('section'); if (s) st.focus = s.dataset.focus; });
  panel.addEventListener('pointerdown', (e) => { const s = e.target.closest('section'); if (s) st.focus = s.dataset.focus; });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const L = st.look;
    if (b.dataset.bg) { const fresh = st.bg !== b.dataset.bg; st.bg = b.dataset.bg; st.over = null; if (fresh) Object.assign(L, SIX[st.bg].look); st.step = 'look'; st.focus = 'body'; rebuild(); render(); panel.scrollTop = 0; api_.onStep?.(panel.querySelector('button')); return; }
    if (b.dataset.act === 'bgBack') { st.step = 'bg'; st.over = null; rebuild(); render(); panel.scrollTop = 0; api_.onStep?.(panel.querySelector(`[data-bg="${st.bg}"]`)); return; }
    if (b.dataset.choose === 'set' && b.dataset.v !== L.set) {
      const f = b.dataset.v === 'f';
      st.look = validLook({ ...L, set: b.dataset.v, beard: 'none', hairStyle: f ? (L.hairStyle === 'cropped' ? 'tail' : L.hairStyle) : (L.hairStyle === 'tail' ? 'cropped' : L.hairStyle) });
      rebuild(); render(); return;
    }
    if (b.dataset.choose?.startsWith('scar:')) { const k = b.dataset.choose.slice(5); if (b.dataset.v) L.scars[k] = b.dataset.v; else delete L.scars[k]; st.focus = 'face'; if (b.dataset.v) st.yaw = b.dataset.v === 'l' ? -0.5 : 0.5; rebuild(); render(); return; }
    if (b.dataset.skin != null) { L.skin = +b.dataset.skin; st.focus = 'face'; rebuild(); render(); return; }
    if (b.dataset.choose === 'build') { L.build = b.dataset.v; rebuild(); render(); return; }
    if (b.dataset.step) {
      const d = +b.dataset.d, id = b.dataset.step, next = (list, v) => list[(list.indexOf(v) + d + list.length) % list.length];
      if (id === 'hairStyle') { L.hairStyle = next(CREATOR.hair, L.hairStyle); st.focus = 'face'; }
      if (id === 'beard') { L.beard = next(CREATOR.beards, L.beard); st.focus = 'face'; }
      if (id === 'top') L.top = next(CREATOR.tops, L.top);
      if (id === 'bottom') L.bottom = next(CREATOR.bottoms, L.bottom);
      if (id.startsWith('mark:')) {
        const k = id.slice(5), v = next([null, ...marksFor(k)], L.marks[k] || null); if (v) L.marks[k] = v; else delete L.marks[k];
        st.focus = k.startsWith('neck') ? 'face' : 'marks'; st.yaw = k.endsWith('L') ? -1.15 : 1.15;
      }
      rebuild(); render(); return;
    }
    if (b.dataset.hair != null) { L.hair = b.dataset.hair || null; st.focus = 'face'; rebuild(); render(); return; }
    if (b.dataset.attr) {
      const a = b.dataset.attr, d = +b.dataset.d, v = st.attrs[a] + d;
      if (v >= RULES.attr.min && v <= RULES.attr.max && (d < 0 || pointsLeft() > 0)) st.attrs[a] = v;
      render(); return;
    }
    if (b.dataset.act === 'faceReset') { L.face = CREATOR.morphs.map(() => 0); reshapeFace(); render(); return; }
    if (b.dataset.act === 'random') { st.look = { ...randomLook(L.set), ...(st.bg && st.mode === 'new' ? { top: L.top, bottom: L.bottom } : {}) }; rebuild(); render(); return; }      // (somebody else, in the clothes you came home in)
    if (b.dataset.act === 'cancel') { close(); onDone(null); return; }
    if (b.dataset.act === 'done') finish();
  });
  // (The one pointed at, or with the ring on it, is who stands there.)
  const lookAt = (id) => { if (st.step !== 'bg' || !id || st.over === id) return; st.over = id; clearTimeout(st.wait); st.wait = setTimeout(() => { if (st.open && st.step === 'bg') rebuild(); }, 90); };
  panel.addEventListener('pointerover', (e) => lookAt(e.target.closest('[data-bg]')?.dataset.bg));
  // Drag the figure round (anywhere right of the panel).
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (st.open) { drag = { x: e.clientX, yaw: st.yaw }; canvas.setPointerCapture?.(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => { if (st.open && drag) st.yaw = drag.yaw + (e.clientX - drag.x) * 0.012; });
  addEventListener('pointerup', () => { drag = null; });

  function finish() {
    const name = nameFor(st.look.set);
    if (!validAttributes(st.attrs)) { why(); return false; } if (st.mode === 'new' && st.step === 'bg') return false;
    const out = { look: validLook(st.look), name, attributes: { ...st.attrs }, mode: st.mode, background: st.mode === 'new' ? st.bg : null };
    close();
    onDone(out);
    return true;
  }
  function close() {
    st.open = false;
    root.classList.add('hidden'); document.body.classList.remove('creating');
    st.mixer?.stopAllAction(); for (const o of st.old.splice(0)) dispose(o); dispose(st.person); st.person = null; st.mixer = null;
  }

  const creator = api_ = {
    scene, camera,
    get isOpen() { return st.open; },
    get state() { return st; },
    /** mode 'new' (a new game: no going back) or 'edit' (from the menu); start: { look, name, attributes }. */
    open(mode = 'new', start = {}) {
      st.mode = mode; st.open = true; st.note = start.note || ''; st.step = mode === 'new' ? 'bg' : 'look'; st.bg = null; st.over = null;
      st.look = start.look ? toBase(start.look) : randomLook(Math.random() < 0.5 ? 'm' : 'f');
      st.name = nameFor(st.look.set);
      st.attrs = Object.fromEntries(ATTRS.map((a) => [a, start.attributes?.[a] ?? RULES.attr.base]));
      if (ATTRS.reduce((t, a) => t + st.attrs[a], 0) > TOTAL) st.attrs = Object.fromEntries(ATTRS.map((a) => [a, RULES.attr.base]));
      st.yaw = 0.35; st.focus = 'body';
      document.body.classList.add('creating'); root.classList.remove('hidden');
      document.exitPointerLock?.();
      rebuild(); render();
      creator.resize();
    },
    finish, randomLook, lookAt,
    /** Who you were, chosen (the checks, and nothing else): the page goes on to how you look. */
    choose(id) { st.step = 'bg'; render(); panel.querySelector(`[data-bg="${id}"]`)?.click(); return st.bg === id; },
    /** Told when the page has changed, with what the ring should start on (src/main.js). */
    onStep: null,
    resize() {
      const w = innerWidth, h = innerHeight, side = w > 760 ? PANEL : 0;
      camera.aspect = w / h;
      camera.setViewOffset(w, h, -side / 2, 0, w, h);      // the figure in the middle of the space right of the panel
      camera.updateProjectionMatrix();
    },
    /** One frame: the idle animation, the turn, and the camera easing between the whole body and the face. */
    frame(dt) {
      if (!st.open || !st.person) return;
      st.mixer.update(dt);
      turntable.rotation.y = st.yaw;
      const H = lookHeight(st.look), face = st.focus === 'face', arm = st.focus === 'marks';
      const want = face ? { y: H * 0.905, d: 1.25 } : arm ? { y: H * 0.56, d: 1.9 } : { y: H * 0.52, d: 2.35 * H + 0.2 };
      const k = 1 - Math.exp(-dt * 6);
      st.view.y += (want.y - st.view.y) * k; st.view.d += (want.d - st.view.d) * k;
      camera.position.set(0, st.view.y + (face ? 0.02 : 0.15), st.view.d);
      camera.lookAt(0, st.view.y, 0);
    },
  };
  return creator;
}
/** The six, to choose from: each its name, what you did, and what it gives. (The page an older game is asked on is the same: src/bgpage.js.) */
export const backgroundCards = (on = null, whole = true) => Object.entries(BACKGROUND_WORDS.six).map(([id, b]) => `<button class="bg${on === id ? ' on' : ''}" data-bg="${id}"${on === id ? ' data-first' : ''}><b>${esc(b.name)}</b><span>${esc(b.line)}</span><small>${[...SIX[id].skills.map((s) => SKILL_NAMES[s]), ...(whole ? [cash(SIX[id].money)] : []), b.item[0]].map(esc).join(' · ')}</small></button>`).join('');
