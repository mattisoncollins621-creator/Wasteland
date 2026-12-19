// Everything drawn over the 3D view: the frame-rate counter, prompts, menu and loading screen.
const $ = (id) => document.getElementById(id);
const frames = new Float32Array(2400);   // last 2400 frame times in ms (a benchmark step at up to 240 FPS)
let fi = 0, fcount = 0, lastText = 0;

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

  update(now, info) {
    if (now - lastText < 250) return;
    lastText = now;
    const recent = this.measure(Math.max(10, Math.round(this.fps || 30)));
    const all = this.measure();
    this.fps = recent.fps; this.low = all.low;
    const cls = recent.fps >= 29.5 ? 'good' : recent.fps >= 24 ? 'ok' : 'bad';
    $('stats').innerHTML =
      `<b class="${cls}">${recent.fps.toFixed(0)}</b> FPS   (slowest 1%: ${all.low.toFixed(0)})\n` +
      `frame ${(1000 / recent.fps).toFixed(1)} ms   worst ${all.worst.toFixed(0)} ms\n` +
      `people ${info.people}  animating ${info.animated}\n` +
      `draw calls ${info.calls}  triangles ${(info.tris / 1000).toFixed(0)}k\n` +
      `loose objects ${info.dynamics}  awake ${info.awake}\n` +
      `place: ${info.place}  (loaded in ${info.loadMs} ms)\n` +
      `save: ${info.save}`;
  },

  /** Health, hurt limbs and how much you carry, bottom left (D-063). */
  vitals(s) {
    const now = performance.now();
    if (now - (this._vt || 0) < 250) return;
    this._vt = now;
    const hp = Math.round(s.health), max = s.maxHealth;
    const hurt = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'].filter((l) => s.isHurt(l)).map((l) => l.replace(/([A-Z])/, ' $1').toLowerCase());
    $('vitals').innerHTML = `<span class="clock">${this.clockText?.() ?? ''}</span>Health ${hp} / ${max}<div class="bar"><i style="width:${Math.round(100 * hp / max)}%"></i></div>` +
      `<div class="bar stam" title="Stamina"><i id="stamI" style="width:${Math.round(100 * s.fresh)}%"></i></div>` +
      `<span class="${s.overloaded ? 'hurt' : ''}">${s.weight} / ${s.carryLimit} lb${s.overloaded ? ' · too much' : ''}</span>` +
      (hurt.length ? `<br><span class="hurt">Hurt: ${hurt.join(', ')}</span>` : '');
    this.foeDraw();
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
    el.innerHTML = `${f.name} ${Math.ceil(s.health)} / ${s.maxHealth}<div class="bar"><i style="width:${Math.round(100 * s.health / s.maxHealth)}%"></i></div>` +
      `<div class="bar stam"><i style="width:${Math.round(100 * (s.fresh ?? 1))}%"></i></div><span>${f.note}</span>`;
  },
  /** Each frame of a fight (D-077): your stamina bar follows your stamina, and while you are locked on to someone
   *  the mark in the middle of the view shows where your next blow goes and the blows you have landed in a row. */
  fight(player, fists) {
    const st = Math.round(100 * player.sheet.fresh);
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
  senses(w, crouched, gun) {
    const show = crouched || w.hostile || (w.mostHostile || 0) > 0.05, eye = $('eye');
    const lvl = !show ? -1 : Math.round(Math.min(1, w.most) * 10), key = `${lvl}|${w.hostile}|${w.count}`;
    if (key !== this._eye) {
      this._eye = key;
      eye.style.display = show ? 'block' : 'none';
      if (show) {
        eye.classList.toggle('hostile', !!w.hostile); eye.classList.toggle('seen', w.most >= 1);
        eye.style.setProperty('--open', (0.12 + 0.88 * Math.min(1, w.most)).toFixed(2));
        $('eyeNote').textContent = w.most >= 1 ? (w.hostile ? 'Spotted' : `Seen${w.count > 1 ? ' by ' + w.count : ''}`) : w.most > 0.05 ? 'Noticing…' : 'Hidden';
      }
    }
    const a = gun ? `${gun.reloading ? 'Loading…' : gun.loaded + ' / ' + gun.of} · ${gun.spare} in pack` : '';
    if (a !== this._ammo) { this._ammo = a; const el = $('ammo'); el.style.display = a ? 'block' : 'none'; el.textContent = a; }
  },
  /** A blow landed on you: the edges of the view flash red. */
  hurt() { const h = $('hurt'); h.style.transition = 'none'; h.style.opacity = 0.85; requestAnimationFrame(() => { h.style.transition = 'opacity .6s'; h.style.opacity = 0; }); },

  prompt(text) { const p = $('prompt'); p.style.display = text ? 'block' : 'none'; if (text) p.innerHTML = text; },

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
  toast(text, ms = 2600) {
    const t = $('toast'); t.textContent = text; t.style.opacity = 1;
    clearTimeout(this._tt); this._tt = setTimeout(() => (t.style.opacity = 0), ms);
  },

  loading(on, text = '', sub = '') {
    $('loading').classList.toggle('hidden', !on);
    $('loadtext').textContent = text; $('loadsub').textContent = sub;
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
  menu(on) { $('menu').classList.toggle('hidden', !on); },
  menuOpen() { return !$('menu').classList.contains('hidden'); },
  $,
};
