// The test's own clock and dice (D-145), put into a page before the game's code. Until `__T.take()` everything is as in any
// browser. From then on the game's time only moves while a check is waiting for something, a thirtieth of a second a frame,
// however long this machine takes over one; the dice fall the same way every time; and only one frame in `draws` is drawn
// (drawing is nine tenths of a frame here, where there is no graphics chip). So a check gives the same answer each time,
// and a second of the game takes well under a second.
(() => {
  const real = { now: performance.now.bind(performance), date: Date.now, raf: requestAnimationFrame.bind(window), craf: cancelAnimationFrame.bind(window), st: setTimeout.bind(window), ct: clearTimeout.bind(window), si: setInterval.bind(window), ci: clearInterval.bind(window) };
  const FRAME = 1000 / 30, timers = new Map(), frames = new Map(); let own = false, now = 0, date0 = 0, now0 = 0, id = 1e6, loading = 0, drawn = 0, stepping = false;
  performance.now = () => (own ? now : real.now()); Date.now = () => (own ? date0 + now - now0 : real.date());
  const RealDate = Date; window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(own ? date0 + now - now0 : real.date()); } }; window.Date.now = Date.now;
  window.setTimeout = (f, ms = 0, ...a) => { if (!own) { const k = ++id; const t = real.st(() => { if (timers.delete(k)) (typeof f === 'function' ? f(...a) : (0, eval)(f)); }, ms); timers.set(k, { real: t, f, a, at: real.now() + ms }); return k; } timers.set(++id, { f, a, at: now + Math.max(0, +ms || 0) }); return id; };
  window.clearTimeout = window.clearInterval = (k) => { const t = timers.get(k); if (t) { if (t.real) { real.ct(t.real); real.ci(t.real); } timers.delete(k); } };
  window.setInterval = (f, ms = 0, ...a) => { const k = ++id; if (!own) { timers.set(k, { real: real.si(() => f(...a), ms), f, a, at: real.now() + ms, every: Math.max(4, ms) }); return k; } timers.set(k, { f, a, at: now + Math.max(4, ms), every: Math.max(4, ms) }); return k; };
  window.requestAnimationFrame = (f) => { if (own) { frames.set(++id, f); return id; } const k = ++id; real.raf(() => { if (own) frames.set(k, f); else f(real.now()); }); return k; };
  window.cancelAnimationFrame = (k) => { frames.delete(k); };
  // What is being read from the disk or made of it stands the clock still: how long that takes is this machine's business.
  const held = (p) => { loading++; const done = () => { real.st(() => { loading--; }, 0); }; p.then(done, done); return p; };
  const fetch0 = window.fetch; window.fetch = (...a) => held(fetch0(...a));
  for (const k of ['arrayBuffer', 'json', 'text', 'blob']) { const f = Response.prototype[k]; Response.prototype[k] = function () { return held(f.call(this)); }; }
  if (window.createImageBitmap) { const f = window.createImageBitmap; window.createImageBitmap = (...a) => held(f(...a)); }
  { const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) { held(new Promise((r) => { this.addEventListener('load', r, { once: true }); this.addEventListener('error', r, { once: true }); real.st(r, 8000); })); d.set.call(this, v); } }); const dec = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { return held(dec.call(this)); }; }
  for (const A of [window.BaseAudioContext]) if (A) { const f = A.prototype.decodeAudioData; A.prototype.decodeAudioData = function (...a) { return held(f.apply(this, a)); }; }
  const ch = new MessageChannel(), waiting = []; ch.port1.onmessage = () => waiting.shift()?.(); const breath = () => new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); });
  const call = (f, ...a) => { try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { real.st(() => { throw e; }, 0); } };
  function step() {
    const to = now + FRAME;
    for (let n = 0; n < 2000; n++) { let k = null, best = null; for (const [i, t] of timers) if (t.at <= to && (!best || t.at < best.at)) { best = t; k = i; } if (!best) break; now = Math.max(now, best.at); if (best.every) best.at = now + best.every; else timers.delete(k); call(best.f, ...(best.a || [])); }
    now = to; const L = [...frames.values()]; frames.clear(); stepping = true; try { for (const f of L) call(f, now); } finally { stepping = false; } T.frames++;
  }
  const T = window.__T = {
    frames: 0, draws: 15, real,
    get own() { return own; }, get loading() { return loading; },
    /** The clock and the dice are ours from here. */
    take(seed = 1) {
      if (own) return; now = now0 = real.now(); date0 = real.date(); own = true;
      for (const t of timers.values()) if (t.real) { real.ct(t.real); real.ci(t.real); t.real = null; }
      T.dice(seed);
      // (A check that moves the game on by hand, `__wl.step`, moves its clock with it; and as in the game's own
      // frame, nobody holds back from you once no talk and no book is open.)
      { const W = window.__wl; if (W?.step && !W.step.own) { const f = W.step; W.step = Object.assign((dt, ...a) => { now += dt * 1000; if (!W.book.open && !W.talk.open) W.player.safe = false; return f(dt, ...a); }, { own: true }); } }
      const R = window.__wl?.renderer; if (R && !R.__own) { R.__own = true; const draw = R.render.bind(R); T.draw = draw;
        R.render = (s, c) => { if (!stepping || R.getRenderTarget() || T.draws === 1 || ++drawn % T.draws === 0) return draw(s, c);      // (what a check itself draws is always drawn)
         if (s.matrixWorldAutoUpdate) s.updateMatrixWorld(); if (c.parent === null && c.matrixWorldAutoUpdate) c.updateMatrixWorld(); }; }
    },
    dice(seed) { let a = seed * 7919 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    /** Something slow happens now, in the middle of a frame. */
    jump(ms) { if (own) now += ms; else { const t = real.now(); while (real.now() - t < ms); } },
    /** Does `f`, and moves the game on for as long as it is waited for. */
    async run(f, arg) {
      let r = f(arg); if (!own || !r || typeof r.then !== 'function') return r;
      let on = true, out, bad = null; r.then((v) => { out = v; on = false; }, (e) => { bad = [e]; on = false; });
      try { const t0 = real.now(); let stuck = 0; await breath(); while (on) { if (loading > 0 && stuck < 6000) { await new Promise((q) => real.st(q, 2)); stuck += 2; continue; } stuck = Math.max(0, stuck - 1); step(); await breath(); await breath(); if (real.now() - t0 > T.longest) throw new Error(`still waiting after ${Math.round(T.longest / 1000)} s`); } } finally { /* the clock stands again */ }
      if (bad) throw bad[0]; return out;
    },
    longest: 600000,
    wait: (ms) => new Promise((r) => window.setTimeout(r, ms)),
    /** Whether `f` comes true within `ms` of the game's time. */
    async until(f, arg, ms = 30000) { const t = performance.now(); for (;;) { const v = await f(arg); if (v) return v; if (performance.now() - t > ms) return null; await new Promise((r) => requestAnimationFrame(r)); } },
  };
})();
