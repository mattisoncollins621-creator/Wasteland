// Per-frame timing of the main loop's parts, switched on while the benchmark measures, so a Chromebook run says what
// the slowest frames were doing (D-045: the town stutters 1 frame in 100, the pub never). Each frame records the
// time since the last one, the time each part took, whether the browser cleared memory (garbage collection) since
// the last frame, and, where the browser allows it, how long the graphics chip spent drawing it.
// (D-100, step 9: senses, combat, standing and quests are parts of their own, so every row of the design brief's
// time budget has a figure. Before, senses were counted with people and the rest with input.)
// (D-101: sound is a part of its own, as the brief's budget has it; before, the air's mix and the music were counted
// with the player's movement.)
export const PARTS = ['input', 'scene', 'crowd', 'people', 'senses', 'combat', 'standing', 'quests', 'anim', 'physics', 'blood', 'fire', 'sound', 'draw', 'hud'];

export const prof = {
  on: false,
  rows: [],
  keep: 2400,      // frames kept: the newest (a benchmark step is a few hundred; play is timed all the while, D-100)
  cur: null,
  _t: 0,
  _young: null, _old: null, _holding: null,
  _gl: null, _ext: null, _queries: [], _active: false,

  /** The graphics chip's own timer, if the browser offers it (often it does not). */
  attach(gl) {
    this._gl = gl;
    try { this._ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { this._ext = null; }
  },
  get gpuTimer() { return !!this._ext; },

  begin(gap) {
    if (!this.on) return;
    const row = { gap, parts: {}, gc: false, majorGc: false, gpu: null };
    // Memory clear-outs, seen through two "canaries" (needs no browser flag): a fresh object each frame is lost in any
    // clear-out, small or big; an object kept for two seconds first (so the browser has moved it to long-lived memory)
    // is lost only in a big one. The big ones are the ones that can pause a frame for several milliseconds.
    if (this._young && !this._young.deref()) row.gc = true;
    this._young = new WeakRef({});
    const now = performance.now();
    if (this._old) {
      if (!this._old.deref()) { row.gc = row.majorGc = true; this._old = null; }
    } else if (!this._holding) { this._holding = { at: now, obj: {} }; }
    else if (now - this._holding.at > 2000) { this._old = new WeakRef(this._holding.obj); this._holding = null; }
    this.cur = row; this._t = now;
  },
  /** Ends the part that started at the last mark (or at begin) and names it. */
  mark(name) {
    if (!this.on || !this.cur) return;
    const t = performance.now();
    this.cur.parts[name] = (this.cur.parts[name] || 0) + (t - this._t);
    this._t = t;
  },
  gpuBegin() {
    if (!this.on || !this._ext || !this.cur) return;
    const gl = this._gl, q = gl.createQuery();
    gl.beginQuery(this._ext.TIME_ELAPSED_EXT, q);
    this._queries.push({ q, row: this.cur }); this._active = true;
  },
  gpuEnd() {
    if (!this._active) return;
    this._gl.endQuery(this._ext.TIME_ELAPSED_EXT); this._active = false;
  },
  end() {
    if (!this.on || !this.cur) return;
    this.rows.push(this.cur); this.cur = null;
    if (this.rows.length > this.keep) this.rows.shift();
    this.poll();
  },
  /** This frame is not kept (the game was paused: nothing was done in it). */
  drop() { this.cur = null; },
  /** Collects graphics timings that have come back (a few frames late). */
  poll() {
    const gl = this._gl, ext = this._ext;
    if (!ext || !this._queries.length) return;      // (nothing asked: the graphics chip is not spoken to at all)
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (this._queries.length) {
      const { q, row } = this._queries[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      // (The Chromebook's timer now and then answers with nonsense, 57 billion ms in Matt's run of Dec 22: not counted.)
      const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (!disjoint && ms < 1000) row.gpu = ms;
      gl.deleteQuery(q); this._queries.shift();
    }
  },
  start() { this.rows = []; this.on = true; this._young = this._old = this._holding = null; },
  stop() {
    this.on = false; this.cur = null;
    for (const { q } of this._queries) this._gl.deleteQuery(q);
    this._queries = [];
    const r = this.rows; this.rows = []; return r;
  },
};

/**
 * Sums up one benchmark step's frames: a typical frame (the middle half) and the slowest 1% (at least two frames).
 * A frame's gap (time since the frame before) is paired with the work of the frame before it, because that work (and
 * the drawing it sent to the graphics chip) is what the screen was waiting for. Memory clear-outs are counted when
 * they happened inside that gap. Also how the gaps fall on the screen's 60 Hz beat: 1, 2, or 3+ beats apart.
 */
export function summarise(rows) {
  if (rows.length < 5) return null;
  const pairs = [];
  for (let i = 1; i < rows.length; i++) pairs.push({ gap: rows[i].gap, parts: rows[i - 1].parts, gpu: rows[i - 1].gpu, gc: rows[i].gc, majorGc: rows[i].majorGc });
  const byGap = [...pairs].sort((a, b) => a.gap - b.gap);
  const k = Math.max(2, Math.round(pairs.length * 0.01));
  const slow = byGap.slice(-k), mid = byGap.slice(Math.floor(pairs.length * 0.25), Math.ceil(pairs.length * 0.75));
  const avg = (list) => {
    const parts = {};
    for (const p of PARTS) parts[p] = list.reduce((s, r) => s + (r.parts[p] || 0), 0) / list.length;
    const work = Object.values(parts).reduce((a, b) => a + b, 0);
    const g = list.filter((r) => r.gpu != null);
    return { gap: list.reduce((s, r) => s + r.gap, 0) / list.length, work, parts, gc: list.filter((r) => r.gc).length, major: list.filter((r) => r.majorGc).length, n: list.length, gpu: g.length ? g.reduce((s, r) => s + r.gpu, 0) / g.length : null };
  };
  const beats = [0, 0, 0];
  for (const r of pairs) beats[r.gap < 25 ? 0 : r.gap < 41.7 ? 1 : 2]++;
  return { typical: avg(mid), slow: avg(slow), gcFrames: pairs.filter((r) => r.gc).length, majorFrames: pairs.filter((r) => r.majorGc).length, frames: pairs.length,
    beats: beats.map((b) => Math.round(b / pairs.length * 100)) };
}

/** The lines for the result block, under a step's main line. */
export function profLine(s) {
  if (!s) return '';
  const f = (x) => x.toFixed(1);
  const parts = (a) => PARTS.filter((p) => a.parts[p] >= 0.05).map((p) => `${p} ${f(a.parts[p])}`).join(' ');
  const part = (a) => `${f(a.gap)} ms apart, work ${f(a.work)} (${parts(a)})${a.gpu != null ? `, gpu ${f(a.gpu)}` : ''}`;
  return `    typical: ${part(s.typical)}\n    slowest 1%: ${part(s.slow)}\n`
    + `    beats: ${s.beats[0]}% at 17 ms, ${s.beats[1]}% at 33 ms, ${s.beats[2]}% at 50 ms or more; `
    + `memory clear-outs before ${s.slow.gc} of the ${s.slow.n} slowest (big ${s.slow.major}), ${s.gcFrames} in all (big ${s.majorFrames})`;
}
