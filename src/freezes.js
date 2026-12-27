// The freeze log (D-144): each time the game stands still for a tenth of a second or more in play, what it was doing.
// Copied from the menu (Testing) and pasted to Claude. Matt's laptop freezes and no other machine has: what is slow on it
// can only be seen on it. Kept in memory only; nothing is sent anywhere.
// (times: how many ordinary frames long, so a machine that is merely slow is not said to freeze.)
export const FREEZE = { ms: 100, times: 2.5, keep: 60 };

/** where(): a few words on where you are and what is going on. */
export function makeFreezes({ renderer, prof, where }) {
  const list = [], wrongs = new Map(), did = [], tasks = [], t0 = performance.now(), mem = () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null);
  const have = () => ({ programs: renderer.info.programs.length, pictures: renderer.info.memory.textures, shapes: renderer.info.memory.geometries, heap: mem() });
  let skip = 2, was = have(), row = null, frames = 0, all = 0, lost = 0, many = 0, usual = 33;
  // (The browser's own word on what held the page up, where it gives it: if it says nothing of a freeze, the page was not what was busy.)
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { tasks.push(e); if (tasks.length > 40) tasks.shift(); } }).observe({ type: 'long-animation-frame' }); } catch { /* not told here */ }
  document.addEventListener('visibilitychange', () => { skip = 2; }); addEventListener('focus', () => { skip = Math.max(skip, 2); });
  const api = {
    list, wrongs,
    /** A mistake in the program, in one part of a frame: the rest of the game went on (D-150). Returns true the first time it is this one. */
    wrong(what, err) {
      const line = String(err?.stack || err).split('\n').slice(0, 4).map((s) => s.trim().replace(/https?:\/\/\S*\//g, '')).join(' < ').slice(0, 420), key = `${what}: ${line}`, W = wrongs.get(key);
      if (W) { W.n++; W.last = performance.now(); return false; } if (wrongs.size < 20) wrongs.set(key, { n: 1, at: performance.now(), last: performance.now(), where: where() }); return true;
    },
    /** The next frames are not freezes: a place has loaded, or the window was away. */
    pass(n = 2) { skip = Math.max(skip, n); did.length = 0; },
    /** Something that can take a moment has just been done. */
    did(what) { if (did.length < 6 && !did.includes(what)) did.push(what); },
    /** A frame has begun, `ms` after the last one. */
    frame(ms, now) {
      const last = prof.rows[prof.rows.length - 1], fresh = last !== row; row = last;
      if (skip > 0) { skip--; did.length = 0; was = have(); return; }
      frames++; all += ms;
      const froze = ms >= Math.max(FREEZE.ms, usual * FREEZE.times); usual += (Math.min(ms, usual * 2) - usual) * 0.04;
      if (froze) {
        const h = have(), parts = fresh && last ? Object.entries(last.parts).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4) : [], work = fresh && last ? Object.values(last.parts).reduce((a, b) => a + b, 0) : 0;
        many++; lost += ms; const e = { at: now, ms, work, parts, paused: !fresh, gc: !!(fresh && prof.cur?.gc), programs: h.programs - was.programs, pictures: h.pictures - was.pictures, shapes: h.shapes - was.shapes, heap: h.heap, did: did.slice(), where: where() };
        list.push(e); if (list.length > FREEZE.keep) list.splice(list.indexOf(list.reduce((a, b) => (b.ms < a.ms ? b : a))), 1);      // (full: the shortest goes)
      }
      did.length = 0; if (frames % 8 === 0 || froze) was = have();
    },
    log(build = '') {
      const f = (n) => Math.round(n), clockOf = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`, gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), c = renderer.domElement;
      const held = (e) => { const from = e.at - e.ms, t = tasks.filter((k) => k.startTime < e.at && k.startTime + k.duration > from); return t.length ? `; the browser: the page was busy ${f(t.reduce((a, k) => a + k.duration, 0))} ms${t[0].scripts?.length ? ` (${t.flatMap((k) => [...k.scripts]).sort((a, b) => b.duration - a.duration).slice(0, 2).map((s) => `${s.invoker || s.name} ${f(s.duration)}`).join(', ')})` : ''}` : ''; };
      return [`WASTELAND FREEZE LOG${build ? `, build ${build}` : ''}`, `${clockOf(performance.now() - t0)} since the page opened; ${frames} frames, ${frames ? (1000 * frames / all).toFixed(0) : 0} a second on average; ${many} freeze${many === 1 ? '' : 's'} of ${FREEZE.ms} ms or more, ${(lost / 1000).toFixed(1)} s in all`,
        ...list.map((e) => `${clockOf(e.at - t0)}  ${f(e.ms)} ms  ${e.where}${e.paused ? ', game paused' : ''}: the game's own work ${f(e.work)} ms${e.parts.length ? ` (${e.parts.map(([k, v]) => `${k} ${f(v)}`).join(', ')})` : ''}${e.programs ? `; ${e.programs} drawing programs made` : ''}${e.pictures > 0 ? `; ${e.pictures} pictures sent` : ''}${e.shapes > 0 ? `; ${e.shapes} shapes sent` : ''}${e.gc ? '; memory cleared out' : ''}${e.heap ? `; ${f(e.heap)} MB` : ''}${e.did.length ? `; ${e.did.join(', ')}` : ''}${held(e)}`),
        list.length ? '' : 'None.', ...(wrongs.size ? ['MISTAKES the game carried on past:', ...[...wrongs].map(([k, w]) => `${clockOf(w.at - t0)}  ${w.n} time${w.n === 1 ? '' : 's'} to ${clockOf(w.last - t0)}, ${w.where}: ${k}`)] : []), `render ${c.width}x${c.height}, screen ${screen.width}x${screen.height} dpr ${devicePixelRatio}`, `gpu: ${x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`, `cores ${navigator.hardwareConcurrency}, memory ${navigator.deviceMemory ?? '?'} GB`, navigator.userAgent].filter(Boolean).join('\n');
    },
  };
  return api;
}
