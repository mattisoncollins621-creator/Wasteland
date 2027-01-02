// Everything drawn over the 3D view while you play: the compass and the clock, health and stamina, what you are
// pointing at, the frame counter, short notes, and the loading and error screens. Since step 8's second build
// (D-097; Matt's choices of Dec 19) the play screen is light and fades when idle: the compass sits at the top, thin
// bars for health and stamina in a corner fade away when both are full and nothing is happening, and it all takes
// its colours from the world's own worn brass, cream and sea green (index.html). The menus are the handbook
// (src/handbook.js).
import { input, padMarkup } from './gamepad.js';
import STEALTH_WORDS from './data/stealth.json';
const $ = (id) => document.getElementById(id);
/** The small pictures under your health once something costs you (D-159, src/condition.js): an empty bowl, an eye half shut and one shut, a bad stomach, a full one, a bottle, and a sore head; a smell coming off something, a drop, and a frost (D-160). */
const NEEDS = {
  hungry: '<path d="M3 11h18a9 8 0 0 1-6 7.5V20H9v-1.500A9 8 0 0 1 3 11z"/><path d="M14.500 8.500L20 3M19 2l2 2"/>',
  tired: '<path d="M2.500 12.500C6 8 18 8 21.500 12.500"/><path d="M4 13.500c4 4.500 12 4.500 16 0"/><path d="M9.500 13.200a2.500 2.500 0 0 0 5 0"/>',
  worn: '<path d="M2.500 10.500c4 5.500 15 5.500 19 0"/><path d="M5 13.200l-1.500 2.300M9.300 14.700l-.6 2.700M14.700 14.700l.6 2.700M19 13.200l1.500 2.300"/>',
  queasy: '<circle cx="12" cy="12" r="9"/><path d="M8 9.500l1.500.800M16 9.500l-1.500.800"/><path d="M7.500 15.500c1.500-2 3 1 4.500 0s3-2 4.500 0"/>',
  over: '<path d="M6 8c0-3 12-3 12 0 2.500 3 3 11-6 12-9-1-8.500-9-6-12z"/><path d="M9 13.500c1.500 1.500 4.500 1.500 6 0M12 4V2.500"/>',
  drunk: '<path d="M10 2.500h4V8c0 2 3 2.500 3 5.500V20a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 20v-6.500C7 10.500 10 10 10 8z"/><path d="M7.500 15c3-1.500 6 1.500 9 0"/>',
  filthy: '<path d="M4 18c2-3.500 5-3 8-3s6-.5 8 3z"/><path d="M7.500 11c-1.800-1.800 1.800-3.200 0-5M12 11c-1.800-1.800 1.800-3.200 0-5M16.500 11c-1.800-1.800 1.800-3.200 0-5"/>',
  bloody: '<path d="M12 3c3.500 5 6 8 6 11.500a6 6 0 0 1-12 0C6 11 8.500 8 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  chilled: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/><path d="M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>',
  hungover: '<path d="M8 21v-3.500C5 16 4 13.500 4 11a8 7.500 0 0 1 16 0c0 1.500-.5 2.500 1 4.500h-2v3h-4V21"/><path d="M12.500 6l-2.500 4h4l-2.500 4"/>',
};
const BAD = new Set(['worn', 'queasy', 'drunk', 'bloody']);
/**
 * The compass. north: the way north lies on the ground, [x, z]. It follows the game's own sun (src/daylight.js),
 * which comes up over the land and goes down over the sea: so east is inland (-z), west is the sea (+z), and
 * north is to your right as you walk up the street from the water (-x). span: the degrees across the strip.
 * idle: seconds with health and stamina full before their bars fade.
 */
export const COMPASS = { north: [-1, 0], span: 170, idle: 2.5 };
const WINDS = [['N', 0], ['', 45], ['E', 90], ['', 135], ['S', 180], ['', 225], ['W', 270], ['', 315]];
const DEG = 180 / Math.PI;
/** The compass bearing of a way along the ground [x, z]: degrees clockwise from north. */
export const bearing = (dx, dz) => { const [nx, nz] = COMPASS.north, ex = -nz, ez = nx; return (Math.atan2(dx * ex + dz * ez, dx * nx + dz * nz) * DEG + 360) % 360; };
const frames = new Float32Array(2400);   // last 2400 frame times in ms (a benchmark step at up to 240 FPS)
let fi = 0, fcount = 0, lastText = 0;
/** Through a door: how long the view takes to go dark and to come up again (milliseconds; index.html #loading.veil has the same). */
export const VEIL = { down: 190, up: 340 }; let veiling = null;

const ARROWS = { head: '\u2191', left: '\u2190', right: '\u2192', body: '\u2193' };

export const hud = {
  fps: 0, low: 0,

  frame(ms) { frames[fi] = ms; fi = (fi + 1) % frames.length; fcount = Math.min(fcount + 1, frames.length); },

  /** Average frames per second over the last `n` frames and the "1% low" (the slowest 1% of frames). */
  measure(n = fcount) {
    n = Math.min(n, fcount);
    if (!n) return { fps: 0, low: 0, worst: 0 };
    const arr = [];
    for (let i = 0; i < n; i++) arr.push(frames[(fi - 1 - i + frames.length * 2) % frames.length]);
    const sum = arr.reduce((a, b) => a + b, 0);
    arr.sort((a, b) => b - a);
    const k = Math.max(1, Math.round(n * 0.01));
    const slow = arr.slice(0, k).reduce((a, b) => a + b, 0) / k;
    return { fps: 1000 / (sum / n), low: 1000 / slow, worst: arr[0] };
  },

  reset() { fi = 0; fcount = 0; },

  /** How much the frame counter shows: 'small' (the number), 'full' (everything) or 'off'. */
  stats: 'small',
  setStats(mode) { this.stats = ['small', 'full', 'off'].includes(mode) ? mode : 'small'; const el = $('stats'); el.className = this.stats; lastText = 0; },
  update(now, info) {
    if (now - lastText < 250) return;
    lastText = now;
    const recent = this.measure(Math.max(10, Math.round(this.fps || 30)));
    this.fps = recent.fps;
    const cls = recent.fps >= 29.5 ? 'good' : recent.fps >= 24 ? 'ok' : 'bad';
    // (D-101: the slowest 1% of the last 2,400 frames is worked out only when it is shown. Sorting them four times a
    // second cost play more than anything else on the play screen. The number alone is written only when it changes.)
    if (this.stats !== 'full') { const t = this.stats === 'small' ? `<b class="${cls}">${recent.fps.toFixed(0)}</b> FPS` : ''; if (t && t !== this._statsText) { this._statsText = t; $('stats').innerHTML = t; } return; }
    this._statsText = null;
    const all = this.measure(); this.low = all.low;
    $('stats').innerHTML =
      `<b class="${cls}">${recent.fps.toFixed(0)}</b> FPS   (slowest 1%: ${all.low.toFixed(0)})\n` +
      `frame ${(1000 / recent.fps).toFixed(1)} ms   worst ${all.worst.toFixed(0)} ms\n` +
      `people ${info.people}  animating ${info.animated}\n` +
      `draw calls ${info.calls}  triangles ${(info.tris / 1000).toFixed(0)}k\n` +
      `loose objects ${info.dynamics}  awake ${info.awake}\n` +
      `place: ${info.place}  (loaded in ${info.loadMs} ms)\n` +
      `save: ${info.save}` + (this.questLine ? `\nquests: ${this.questLine()}` : '');
  },

  /**
   * Health and stamina, bottom left: two thin bars. Under them, only when it is so: which limbs are hurt, and that
   * you carry too much. With both bars full and nothing to say, they fade away after a moment. busy: something is
   * happening (a fight, fists up, a gun out) that keeps them in view.
   */
  vitals(s, busy = false, bleeding = false, needs = []) {
    const now = performance.now();
    if (now - (this._vt || 0) < 250) return;
    this._vt = now;
    const hp = Math.round(s.health), max = s.maxHealth;
    const hurt = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'].filter((l) => s.isHurt(l)).map((l) => l.replace(/([A-Z])/, ' $1').toLowerCase());
    const el = $('vitals'), full = hp >= max && s.fresh >= 0.995 && !hurt.length && !s.overloaded && !busy && !bleeding && !needs.some((k) => NEEDS[k]);
    if (!full) this._fullAt = null; else this._fullAt ??= now;
    this.idle = full && now - this._fullAt > COMPASS.idle * 1000;
    el.classList.toggle('idle', this.idle);
    const key = `${hp}|${max}|${hurt.join()}|${s.overloaded}|${bleeding}|${needs.join()}`, whole = s.stamina / (s.wholeStamina || s.maxStamina);
    if (key !== this._vk) {
      this._vk = key; this._st = -1;
      el.innerHTML = `<div class="bar${hp < max * 0.35 ? ' low' : ''}" title="Health"><i style="width:${Math.round(100 * hp / max)}%"></i></div>` +
        `<div class="bar stam" title="Stamina"><i id="stamI" style="width:${Math.round(100 * whole)}%"></i></div>` +
        (bleeding ? '<span class="hurt bleed"></span><br>' : '') + (hurt.length ? `<span class="hurt">Hurt: ${hurt.join(', ')}</span><br>` : '') + (s.overloaded ? '<span class="hurt">Too heavy to run or jump</span><br>' : '') +
        (needs.some((k) => NEEDS[k]) ? `<span class="needs">${needs.filter((k) => NEEDS[k]).map((k) => `<svg viewBox="0 0 24 24" data-need="${k}"${BAD.has(k) ? ' class="bad"' : ''}>${NEEDS[k]}</svg>`).join('')}</span>` : '');
    }
    const c = this.clockText?.() ?? '';
    if (c !== this._clock) { this._clock = c; $('clock').textContent = c; }
    this.foeDraw();
  },

  /**
   * The compass, top middle: the four winds, a ring for each place not yet found that is near, and a red pennant
   * where each open assignment points. No enemies. facing: the way you look along the ground [x, z]; pos: where
   * you stand [x, z]; places, quests: [[x, z], ...] in the place you are in.
   */
  compass(facing, pos, places = [], quests = []) {
    const el = $('compass'); if (!el) return;
    if (!this._winds) {
      el.innerHTML = WINDS.map(([w]) => `<i class="${w ? 'wind' : 'tick'}${w === 'N' ? ' north' : ''}">${w ? `<span>${w}</span>` : ''}</i>`).join('');
      this._winds = [...el.children]; this._marks = [];
    }
    // (D-101: the compass's width is read once and again only when the window changes size. Read every other frame,
    // it made the browser lay the page out anew there and then, right after the pointing line was written. And a
    // mark's place is written only when it has moved, so most frames touch nothing.)
    if (!this._cw) { this._cw = el.clientWidth; if (!this._cwHook) { this._cwHook = true; addEventListener('resize', () => { this._cw = 0; }); } }
    const w = this._cw || 440, head = bearing(facing[0], facing[1]), k = w / COMPASS.span;
    const put = (node, deg) => {
      let d = ((deg - head + 540) % 360) - 180; const on = Math.abs(d) <= COMPASS.span / 2;
      if (node._on !== on) { node._on = on; node.style.display = on ? '' : 'none'; }
      if (on) { const x = `translateX(${(w / 2 + d * k).toFixed(1)}px)`; if (node._x !== x) { node._x = x; node.style.transform = x; } }
      return d;
    };
    WINDS.forEach(([, deg], i) => put(this._winds[i], deg));
    const want = [...quests.map((q) => ['quest', q]), ...places.map((q) => ['place', q])];
    while (this._marks.length < want.length) { const m = document.createElement('i'); el.appendChild(m); this._marks.push(m); }
    this.compassShows = { heading: head, quests: [], places: [] };
    this._marks.forEach((m, i) => {
      const it = want[i]; if (!it) { if (m._on !== false) { m._on = false; m.style.display = 'none'; } return; }
      const [kind, [x, z]] = it; if (m.className !== kind) m.className = kind;
      const deg = bearing(x - pos[0], z - pos[1]), off = put(m, deg);
      this.compassShows[kind === 'quest' ? 'quests' : 'places'].push({ bearing: Math.round(deg), off: Math.round(off), shown: Math.abs(off) <= COMPASS.span / 2 });
    });
  },

  /** Who you are fighting, top middle (D-070): their name, their health, and what the last blow did. It stays for
   *  five seconds after the last blow either way, and follows their health while it shows. */
  foe(who, name, note = '') {
    if (!who?.sheet) return;
    this._foe = { who, name, note, until: performance.now() + 5000 };
    this.foeDraw();
  },
  foeDraw() {
    const f = this._foe, el = $('foe');
    if (!f || performance.now() > f.until) { if (f) { this._foe = null; el.style.display = 'none'; } return; }
    const s = f.who.sheet;
    el.style.display = 'block';
    el.innerHTML = `${f.name}<div class="bar${s.health < s.maxHealth * 0.35 ? ' low' : ''}"><i style="width:${Math.round(100 * s.health / s.maxHealth)}%"></i></div>` +
      `<div class="bar stam"><i style="width:${Math.round(100 * (s.fresh ?? 1))}%"></i></div><span>${f.note}</span>`;
  },
  /** The moment to parry (D-136): a small shield in the middle of the view, while a guard raised now would turn the blow aside. hit: it did. */
  parry(on, hit = false) {
    if (hit) { const el = $('parry'); el.className = ''; void el.offsetWidth; el.className = 'hit'; this._parryT = performance.now() + 260; this._parry = null; return; }
    if (on === this._parry || performance.now() < (this._parryT || 0)) return; this._parry = on; $('parry').className = on ? 'now' : '';
  },
  /** Each frame of a fight (D-077): your stamina bar follows your stamina, and while you are locked on to someone
   *  the mark in the middle of the view shows where your next blow goes and the blows you have landed in a row. */
  fight(player, fists) {
    const st = Math.round(100 * player.sheet.stamina / player.sheet.wholeStamina);      // (of all you could have: hungry or worn out, it does not fill, D-159)
    if (st !== this._st) { this._st = st; const el = $('stamI'); if (el) el.style.width = st + '%'; }
    const on = !!player.lock && fists, side = on ? player.side : '', chain = on ? player.chain.join(' ') : '';
    if (on === this._rose && side === this._side && chain === this._chain) return;
    const rose = $('rose');
    if (on !== this._rose) { rose.style.display = on ? 'block' : 'none'; $('cross').style.visibility = on ? 'hidden' : ''; }
    if (side !== this._side) for (const el of rose.querySelectorAll('i')) el.classList.toggle('on', el.dataset.side === side);
    if (chain !== this._chain) $('chain').textContent = on ? player.chain.map((c) => ARROWS[c]).join(' ') : '';
    this._rose = on; this._side = side; this._chain = chain;
  },
  /**
   * Sneaking and the gun (D-080). The eye: shown while you are crouched, or whenever someone who means you harm
   * is noticing you. Shut: nobody sees you. Opening: someone is starting to. Open: you are seen (and by how many).
   * Red: by someone hostile. The rounds: what is in the gun and what is in your pack, while it is in your hand.
   */
  // more (D-151): lit: how much light there is on you (0 to 1); heard: somebody has just heard you, and not seen you; marks: who is noticing you, and which way
  // they are from where you look: [{ a: radians, to your right; k: how much, 0 to 1; bad }].
  senses(w, crouched, gun, { lit = 1, heard = false, marks = [] } = {}) {
    const show = crouched || heard || w.hostile || (w.mostHostile || 0) > 0.05, eye = $('eye'), L = Math.round(Math.min(1, lit) * 12);
    const lvl = !show ? -1 : Math.round(Math.min(1, w.most) * 10), key = `${lvl}|${w.hostile}|${w.count}|${L}|${heard}`;
    for (let i = 0; i < 3; i++) {
      const m = show ? marks[i] : null, el = this._ways?.[i] || (this._ways ??= [...document.querySelectorAll('#marks i')])[i], at = m ? `${Math.round(m.a * 57.3 / 3) * 3}|${Math.round(m.k * 8)}|${!!m.bad}` : '';
      if (el && el._at !== at) { el._at = at; el.style.opacity = m ? (0.5 + 0.5 * m.k).toFixed(2) : 0; if (m) { el.style.transform = `rotate(${(m.a * 57.3).toFixed(0)}deg)`; el.className = m.bad ? 'bad' : m.k >= 1 ? 'full' : ''; } }
    }
    if (key !== this._eye) {
      this._eye = key;
      eye.style.display = show ? 'block' : 'none';
      if (show) {
        eye.classList.toggle('hostile', !!w.hostile); eye.classList.toggle('seen', w.most >= 1);
        eye.style.setProperty('--open', (0.12 + 0.88 * Math.min(1, w.most)).toFixed(2));
        eye.style.setProperty('--lit', (L / 12).toFixed(2));
        $('eyeNote').textContent = heard && w.most < 1 ? STEALTH_WORDS.heard : w.most >= 1 ? (w.hostile ? 'Spotted' : `Seen${w.count > 1 ? ' by ' + w.count : ''}`) : w.most > 0.05 ? 'Noticing…' : 'Hidden';
      }
    }
    const a = gun ? `${gun.reloading ? 'Loading…' : gun.loaded + ' / ' + gun.of} · ${gun.spare} in pack` : '';
    if (a !== this._ammo) { this._ammo = a; const el = $('ammo'); el.style.display = a ? 'block' : 'none'; el.textContent = a; }
  },
  /** A blow landed on you: the edges of the view flash red. */
  hurt() { const h = $('hurt'); h.style.transition = 'none'; h.style.opacity = 0.85; requestAnimationFrame(() => { h.style.transition = 'opacity .6s'; h.style.opacity = 0; }); },

  // (D-101: written only when it changes. Written every frame, it was the page's text made anew each time.)
  // (D-106: with a controller in use the keys it names are its buttons instead; written again when that changes.)
  prompt(text) {
    const key = input.pad ? 'pad:' + text : text;
    if (key === this._prompt) return; this._prompt = key;
    const p = $('prompt'); p.style.display = text ? 'block' : 'none'; if (text) p.innerHTML = input.pad ? padMarkup(text) : text;
  },

  /** A short note (standing changed, a favor moved on): shown above the toast, one after another, so that two at
   *  once are both read (D-092). `notes` keeps the last few, for tests. */
  note(text, ms = 3200) {
    (this._notes ??= []).push([text, ms]); (this.notes ??= []).push(text); if (this.notes.length > 40) this.notes.shift();
    if (!this._noteOn) this._nextNote();
  },
  _nextNote() {
    const n = this._notes.shift(), el = $('note');
    if (!n) { this._noteOn = false; if (el) el.style.opacity = 0; return; }
    this._noteOn = true; if (el) { el.textContent = n[0]; el.style.opacity = 1; }
    setTimeout(() => this._nextNote(), n[1]);
  },
  /** A short line at the foot of the view. html: the text is markup already made safe (a line with its directions in italics). */
  toast(text, ms = 2600, html = false) {
    const t = $('toast'); if (html) t.innerHTML = text; else t.textContent = text; t.style.opacity = 1; this.toastAt = performance.now(); this.toastFor = ms;
    clearTimeout(this._tt); this._tt = setTimeout(() => (t.style.opacity = 0), ms);
  },

  /** A line on a dark screen, one after another (the lock-up: src/lockup.js). */
  dark(text) { $('loading').classList.remove('hidden'); $('loading').classList.add('dark'); const t = $('loadtext'); t.innerHTML = String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\*([^*]+)\*/g, '<i>$1</i>'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; $('loadsub').textContent = ''; },
  loading(on, text = '', sub = '') {
    clearTimeout(veiling); $('loading').classList.remove('dark', 'veil', 'down');
    $('loading').classList.toggle('hidden', !on);
    $('loadtext').textContent = text; $('loadsub').textContent = sub;
  },

  /**
   * Through a door (build D, D-148): the view goes dark, the next place is made behind it, and it comes up again. `text` is only seen if that takes longer than a
   * moment (the browser brings it up by itself, however busy the game is). Going dark: settles once it is.
   */
  veil(on, text = '') {
    const el = $('loading'); clearTimeout(veiling);
    if (on) { el.classList.remove('hidden', 'dark'); el.classList.add('veil'); $('loadtext').textContent = text; $('loadsub').textContent = ''; void el.offsetWidth; el.classList.add('down'); return new Promise((r) => { veiling = setTimeout(r, VEIL.down); }); }
    if (!el.classList.contains('veil')) { hud.loading(false); return null; }
    el.classList.remove('down'); veiling = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('veil'); }, VEIL.up); return null;
  },

  /** The error screen: what failed, the technical detail (to photograph), and a way out. retry: what Try again does. */
  fail(title, err, retry) {
    $('loading').classList.add('hidden');
    $('failtitle').textContent = title;
    $('failtext').textContent = 'The game hit a problem it couldn\'t get past. You can try again, or reload the page.';
    $('faildetail').textContent = String(err?.stack || err?.message || err).slice(0, 1500);
    $('failbox').classList.remove('hidden');
    $('btnRetry').style.display = retry ? '' : 'none';
    $('btnRetry').onclick = () => { $('failbox').classList.add('hidden'); retry?.(); };
    $('btnReload').onclick = () => location.reload();
  },
  failing() { return !$('failbox').classList.contains('hidden'); },
  /** The handbook (src/handbook.js), once main.js has made it. The menu is its Settings and pause page. */
  book: null,
  menu(on) { if (on) this.book?.show('settings'); else this.book?.hide(); },
  menuOpen() { return !!this.book?.open; },
  $,
};
