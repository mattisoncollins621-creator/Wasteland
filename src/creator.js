// The character creator (phase 1 step 3, D-065; Matt's choices of Dec 16): your name, your body (man or woman, build
// and height), your face (one of the town's faces with no hat built in, shaped with six sliders, and its skin shade),
// your hair colour where the hair can be dyed, ordinary clothes (no uniforms), and your five attributes: each starts
// at 5, you have 5 points to add, and lowering one (down to 1) gives a point back.
//
// It opens on a new game, and from the menu while the game is a test scene. The figure is drawn by the game's own
// renderer in a small scene of its own (no second drawing surface, which would cost the Chromebook memory), with the
// panel down the left and the figure in the space to its right. Drag to turn it. The figure is made by the same code
// as every townsperson (assets.js makePerson), so what you see is what the town sees.
import * as THREE from 'three';
import { makePerson, clips, CREATOR, validLook, lookHeight, outfitColours, headHairs, DEFAULT_PLAYER_LOOK } from './assets.js';
import { ATTRS, SKILLS, SKILL_ATTR, RULES, validAttributes, Character, firstName, fullName } from './character.js';
import { HAIR_COLOURS } from './people.js';

const OUTFIT_NAMES = {
  fisher: 'Fisherman’s coat', dockhand: 'Dockhand’s oilskin', salvager: 'Salvager’s jacket', mechanic: 'Mechanic’s gear',
  farmer: 'Farmhand’s jacket', trader: 'Trader’s long coat',
  net_mender: 'Net mender’s smock', crop_grower: 'Overalls', salvage_diver: 'Diver’s harness', scavenger: 'Leather jacket',
  harbor_hand: 'Harbor hand’s vest', watchwoman: 'Quilted jacket', market_seller: 'Market shawl',
};
const MORPH_NAMES = { wide: 'Face width', tall: 'Face length', jaw: 'Jaw', chin: 'Chin', nose: 'Nose', brow: 'Brow' };
const ATTR_TEXT = {
  strength: ['Strength', 'Carrying, and hitting hard'], agility: ['Agility', 'Speed, sneaking, a steady aim'],
  endurance: ['Endurance', 'Health and stamina'], wits: ['Wits', 'Noticing things, learning faster'], charm: ['Charm', 'Talking, and prices'],
};
const SKILL_NAMES = { guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter', medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics' };
// Names the creator can suggest (the Story tab, "Step 8 build 2: stand-in words rewritten (final)": plain American
// coastal names, none of them anyone's in the story).
const SUGGESTED = { m: ['Wade', 'Hollis', 'Clay', 'Silas', 'Remy', 'Jonah'], f: ['Opal', 'Josie', 'Cora', 'Wren', 'Della', 'Ruth'] };
const PANEL = 400;                              // the panel's width in CSS pixels (index.html #creator .cpanel)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TOTAL = ATTRS.length * RULES.attr.base + RULES.creatorPoints;
const heightFactor = (look) => lookHeight(look) / lookHeight({ ...look, height: 0 });

/** A random look within what the creator offers, for set 'm' or 'f'. */
export function randomLook(set, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const outfit = pick(CREATOR.outfits[set]), head = pick(CREATOR.faces[set]), hairs = headHairs(head);
  return validLook({
    set, outfit, head, colour: Math.floor(rnd() * outfitColours(outfit)), tint: 0,
    face: CREATOR.morphs.map(() => Math.round((rnd() + rnd() - 1) * 0.8 * 20) / 20),
    build: pick(['slim', 'average', 'average', 'heavy']), hair: hairs && rnd() < 0.5 ? pick(hairs) : null, extras: [],
    height: Math.round((rnd() + rnd() - 1) * CREATOR.height), skin: Math.round((rnd() + rnd() - 1) * 2),
  });
}

export function makeCreator({ hud, canvas, onDone }) {
  const root = hud.$('creator'), panel = hud.$('cpanel');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b261f);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  scene.add(new THREE.HemisphereLight(0xf4ecdf, 0x3d342a, 1.15));
  const key = new THREE.DirectionalLight(0xfff0dc, 1.8); key.position.set(1.8, 3.2, 3); scene.add(key);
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
    open: false, mode: 'new', look: null, name: '', attrs: {}, person: null, mixer: null, yaw: 0.35, focus: 'body',
    view: { y: 1, d: 4.4 }, before: null,
  };

  // ---- the figure ----
  function dispose(p) {
    if (!p) return;
    p.obj.removeFromParent();
    p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
    p.body?.skeleton.dispose();
  }
  function rebuild() {
    st.mixer?.stopAllAction();
    dispose(st.person);
    st.look = validLook(st.look);
    const p = makePerson(st.look);
    st.builtHeight = st.look.height;
    p.obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    turntable.add(p.obj);
    st.person = p;
    st.mixer = new THREE.AnimationMixer(p.obj);
    const clip = clips.Idle_Loop || Object.values(clips)[0];
    if (clip) st.mixer.clipAction(clip).play();
  }
  /** Face sliders change only the head's shape: no need to make the figure again. */
  function reshapeFace() { if (st.person) st.person.headMesh.morphTargetInfluences = [...st.look.face, 0]; }

  // ---- the panel ----
  const pointsLeft = () => TOTAL - ATTRS.reduce((t, a) => t + st.attrs[a], 0);
  function row(label, inner, cls = '') { return `<div class="crow ${cls}"><span>${label}</span><div>${inner}</div></div>`; }
  function stepper(id, text) { return `<button class="quiet small" data-step="${id}" data-d="-1" aria-label="Previous">◀</button><b class="cval">${text}</b><button class="quiet small" data-step="${id}" data-d="1" aria-label="Next">▶</button>`; }
  function choice(id, opts, value) {
    return opts.map(([v, t]) => `<button class="small ${v === value ? '' : 'quiet'}" data-choose="${id}" data-v="${v}">${t}</button>`).join('');
  }
  function render() {
    const L = st.look, set = L.set, faces = CREATOR.faces[set], outfits = CREATOR.outfits[set];
    const fi = faces.indexOf(L.head), oi = outfits.indexOf(L.outfit), nc = outfitColours(L.outfit), hairs = headHairs(L.head);
    const left = pointsLeft();
    const sheet = new Character({ attributes: st.attrs });
    const best = [...SKILLS].sort((a, b) => sheet.skills[b] - sheet.skills[a]).slice(0, 3).map((s) => `${SKILL_NAMES[s]} ${Math.round(sheet.skills[s])}`).join(', ');
    const swatch = (v, colour, title) => `<button class="swatch ${L.hair === v ? 'on' : ''}" data-hair="${v ?? ''}" title="${title}" style="background:${colour}"></button>`;
    panel.innerHTML = `
      <h1>${st.mode === 'new' ? 'Coming home' : 'Change your character'}</h1>
      <p class="clead">${st.mode === 'new' ? 'You were born in Goodhaven and left years ago. Now you’re back, for a funeral. Who comes home?' : 'Test scene only: change how you look and your attributes. What you carry stays.'}</p>
      <section data-focus="body">
        <h3>First name</h3>
        <input id="cName" type="text" maxlength="16" placeholder="Your first name" value="${esc(st.name)}" autocomplete="off" spellcheck="false">
        ${row(`<b id="cFull">${esc(fullName(st.name))}</b>`, '<button class="quiet small" data-act="name">Suggest a name</button>')}
        <h3>Body</h3>
        ${row('', choice('set', [['m', 'Man'], ['f', 'Woman']], set))}
        ${row('Build', choice('build', CREATOR.builds.map((b) => [b, b[0].toUpperCase() + b.slice(1)]), L.build))}
        ${row(`Height <small>${lookHeight(L).toFixed(2)} m</small>`, `<input type="range" data-range="height" min="${-CREATOR.height}" max="${CREATOR.height}" step="1" value="${L.height}">`)}
      </section>
      <section data-focus="face">
        <h3>Face</h3>
        ${row('Face', stepper('face', `${fi + 1} of ${faces.length}`))}
        ${CREATOR.morphs.map((m, i) => row(MORPH_NAMES[m], `<input type="range" data-morph="${i}" min="-1" max="1" step="0.05" value="${L.face[i]}">`)).join('')}
        ${row(`Skin <small>${L.skin === 0 ? 'the face’s own' : `${Math.abs(L.skin)} ${L.skin < 0 ? 'darker' : 'lighter'}`}</small>`, `<input type="range" data-range="skin" min="${-CREATOR.skin}" max="${CREATOR.skin}" step="1" value="${L.skin}">`)}
        ${row('', '<button class="quiet small" data-act="faceReset">Reset the face’s shape</button>')}
        <h3>Hair colour</h3>
        ${hairs ? `<div class="swatches">${swatch(null, 'linear-gradient(135deg,#6b5040,#2b2420)', 'Its own colour')}${hairs.map((h) => swatch(h, '#' + new THREE.Color(HAIR_COLOURS[h]).getHexString(), h)).join('')}</div>`
    : '<p class="cnote">This face’s hair keeps its own colour.</p>'}
      </section>
      <section data-focus="body">
        <h3>Clothes</h3>
        ${row('Outfit', stepper('outfit', esc(OUTFIT_NAMES[L.outfit] || L.outfit)))}
        ${nc > 1 ? row('Colour', stepper('colour', `${L.colour + 1} of ${nc}`)) : ''}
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
    const full = hud.$('cFull'); if (full) full.textContent = fullName(st.name);        // (the family's name is fixed: you are a Marlowe)
    const msg = !firstName(st.name) ? 'Give your character a first name.' : left > 0 ? `Spend your ${left} attribute point${left > 1 ? 's' : ''}.` : '';
    if (el) el.textContent = msg;
    const done = hud.$('cDone'); if (done) done.disabled = !!msg;
  }

  // ---- what the panel does ----
  panel.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'cName') { st.name = t.value; why(); return; }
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
    if (t.dataset.range === 'skin') { st.look.skin = +t.value; rebuild(); render(); }
  });
  panel.addEventListener('focusin', (e) => { const s = e.target.closest('section'); if (s) st.focus = s.dataset.focus; });
  panel.addEventListener('pointerdown', (e) => { const s = e.target.closest('section'); if (s) st.focus = s.dataset.focus; });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const L = st.look;
    if (b.dataset.choose === 'set' && b.dataset.v !== L.set) {
      const keep = { height: L.height, build: L.build, face: L.face, skin: L.skin };
      st.look = validLook({ ...DEFAULT_PLAYER_LOOK, ...keep, set: b.dataset.v, outfit: CREATOR.outfits[b.dataset.v][0], head: CREATOR.faces[b.dataset.v][0] });
      rebuild(); render(); return;
    }
    if (b.dataset.choose === 'build') { L.build = b.dataset.v; rebuild(); render(); return; }
    if (b.dataset.step) {
      const d = +b.dataset.d, wrap = (i, n) => (i + d + n) % n;
      if (b.dataset.step === 'face') { const f = CREATOR.faces[L.set]; L.head = f[wrap(f.indexOf(L.head), f.length)]; if (L.hair && !(headHairs(L.head) || []).includes(L.hair)) L.hair = null; st.focus = 'face'; }
      if (b.dataset.step === 'outfit') { const o = CREATOR.outfits[L.set]; L.outfit = o[wrap(o.indexOf(L.outfit), o.length)]; L.colour = 0; }
      if (b.dataset.step === 'colour') L.colour = wrap(L.colour, outfitColours(L.outfit));
      rebuild(); render(); return;
    }
    if (b.dataset.hair != null) { L.hair = b.dataset.hair || null; st.focus = 'face'; rebuild(); render(); return; }
    if (b.dataset.attr) {
      const a = b.dataset.attr, d = +b.dataset.d, v = st.attrs[a] + d;
      if (v >= RULES.attr.min && v <= RULES.attr.max && (d < 0 || pointsLeft() > 0)) st.attrs[a] = v;
      render(); return;
    }
    if (b.dataset.act === 'faceReset') { L.face = CREATOR.morphs.map(() => 0); reshapeFace(); render(); return; }
    if (b.dataset.act === 'random') { st.look = randomLook(L.set); rebuild(); render(); return; }
    // (A name without a keyboard, for someone holding a controller: D-097.)
    if (b.dataset.act === 'name') { const list = SUGGESTED[L.set] || SUGGESTED.m, at = list.indexOf(st.name); st.name = list[(at + 1 + (at < 0 ? Math.floor(Math.random() * list.length) : 0)) % list.length]; render(); return; }
    if (b.dataset.act === 'cancel') { close(); onDone(null); return; }
    if (b.dataset.act === 'done') finish();
  });
  // Drag the figure round (anywhere right of the panel).
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (st.open) { drag = { x: e.clientX, yaw: st.yaw }; canvas.setPointerCapture?.(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => { if (st.open && drag) st.yaw = drag.yaw + (e.clientX - drag.x) * 0.012; });
  addEventListener('pointerup', () => { drag = null; });

  function finish() {
    const name = firstName(st.name);
    if (!name || !validAttributes(st.attrs)) { why(); return false; }
    const out = { look: validLook(st.look), name, attributes: { ...st.attrs }, mode: st.mode };
    close();
    onDone(out);
    return true;
  }
  function close() {
    st.open = false;
    root.classList.add('hidden'); document.body.classList.remove('creating');
    st.mixer?.stopAllAction(); dispose(st.person); st.person = null; st.mixer = null;
  }

  const creator = {
    scene, camera,
    get isOpen() { return st.open; },
    get state() { return st; },
    /** mode 'new' (a new game: no going back) or 'edit' (from the menu); start: { look, name, attributes }. */
    open(mode = 'new', start = {}) {
      st.mode = mode; st.open = true;
      st.look = validLook(start.look || randomLook(Math.random() < 0.5 ? 'm' : 'f'));
      // A look from before the creator (a hatted head, a uniform) is moved to the nearest the creator offers.
      if (!CREATOR.faces[st.look.set].includes(st.look.head)) st.look.head = CREATOR.faces[st.look.set][0];
      if (!CREATOR.outfits[st.look.set].includes(st.look.outfit)) st.look.outfit = CREATOR.outfits[st.look.set][0];
      st.name = firstName(start.name);
      st.attrs = Object.fromEntries(ATTRS.map((a) => [a, start.attributes?.[a] ?? RULES.attr.base]));
      if (ATTRS.reduce((t, a) => t + st.attrs[a], 0) > TOTAL) st.attrs = Object.fromEntries(ATTRS.map((a) => [a, RULES.attr.base]));
      st.yaw = 0.35; st.focus = 'body';
      document.body.classList.add('creating'); root.classList.remove('hidden');
      document.exitPointerLock?.();
      rebuild(); render();
      creator.resize();
    },
    finish, randomLook,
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
      const H = lookHeight(st.look), face = st.focus === 'face';
      const want = face ? { y: H - 0.1, d: 1.15 } : { y: H * 0.52, d: 2.35 * H + 0.2 };
      const k = 1 - Math.exp(-dt * 6);
      st.view.y += (want.y - st.view.y) * k; st.view.d += (want.d - st.view.d) * k;
      camera.position.set(0, st.view.y + (face ? 0.02 : 0.15), st.view.d);
      camera.lookAt(0, st.view.y, 0);
    },
  };
  return creator;
}
