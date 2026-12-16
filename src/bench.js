// Benchmark: one run measures everything the design brief needs from the Chromebook, in three parts.
//   People      - 25, 50, 75 and 100 people all on screen on the sample street, and 50 again at low detail, with the
//                 sea and sky in flat colour (what their shaders cost), and at 85% and 70% sharpness (fewer pixels).
// v3 (Dec 16): every step also says what a typical frame and the slowest 1% of frames were doing (src/prof.js),
// to find the town's stutter (D-045).
//   Town size   - the whole town in view from high up, with 0, 14, 28 and 42 extra buildings (9 to 51 in all).
//   Clutter     - the pub with 0, 25, 75 and 175 extra loose objects, some knocked about all the time.
// Each step warms up, then measures for a few seconds. The result block is what Matt pastes back.
import { hud } from './hud.js';
import { prof, summarise, profLine } from './prof.js';

let WARMUP = 2.5, MEASURE = 7;

export class Benchmark {
  constructor() { this.active = false; this.results = []; }

  /** quick: very short steps, for the automated test (frame rates from it mean nothing). */
  start(ctx, { quick = false } = {}) {
    [WARMUP, MEASURE] = quick ? [0.3, 0.6] : [2.5, 7];
    this.ctx = ctx; this.active = true; this.results = []; this.step = -1; this.t = 0; this.angle = 0;
    this.restore = { characters: ctx.settings.characters, detail: ctx.settings.detail || 'high', resolution: ctx.settings.resolution };
    const p = ctx.player, f = p.feet();
    this.back = { pos: f, yaw: p.yaw };
    this.loads = {};
    this.cleanup = null;
    this.steps = this.plan();
    this.nextStep();
  }

  /** The steps, in order. setup() runs before a step's warm-up; cam() moves the camera every frame. */
  plan() {
    const { ctx } = this, S = [];
    const street = (t, cam) => { const a = t * 0.12; cam.position.set(Math.sin(a) * 46, 16, -12 + Math.cos(a) * 50); cam.lookAt(0, 0, -12); };
    const wide = (t, cam) => { const a = t * 0.1; cam.position.set(Math.sin(a) * 82, 34, -16 + Math.cos(a) * 82); cam.lookAt(0, 0, -16); };
    const room = (t, cam) => { const a = Math.sin(t * 0.35) * 0.35; cam.position.set(5.3, 1.75, 4.2); cam.lookAt(5.3 - 7.3 * Math.cos(0.75 + a), 0.9, 4.2 - 7.3 * Math.sin(0.75 + a)); };
    for (const n of [25, 50, 75, 100]) S.push({ part: 'people', label: `${n} people`, cam: street, setup: async () => ctx.area.populate(n) });
    S.push({ part: 'people', label: '50 people, low detail', cam: street, setup: async () => { ctx.area.populate(50); this.detail('low'); } });
    S.push({ part: 'people', label: '50 people, plain sea and sky', cam: street, setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); ctx.area.benchPlain?.(true); } });
    for (const res of [0.85, 0.7]) {
      S.push({ part: 'people', label: `50 people, ${Math.round(res * 100)}% sharpness`, cam: street, setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); this.res(res); } });
    }
    for (const extra of [0, 14, 28, 42]) {
      S.push({ part: 'town', label: `${9 + extra} buildings`, cam: wide, setup: async () => {
        this.detail(this.restore.detail); ctx.area.populate(50);
        this.cleanup?.(); this.cleanup = extra ? ctx.area.benchBuildings(extra) : null;
      } });
    }
    for (const extra of [0, 25, 75, 175]) {
      S.push({ part: 'clutter', label: '', extra, cam: room, setup: async () => {
        if (ctx.area.id !== 'pub') {
          this.cleanup?.(); this.cleanup = null;
          await ctx.go('pub'); this.loads.pub = ctx.loadMs;
          ctx.player.enabled = false;
        }
        this.cleanup?.();
        const c = extra ? ctx.area.benchClutter(extra) : null;
        this.spawned = c ? c.added : [];
        this.cleanup = c ? c.remove : null;
      } });
    }
    return S;
  }

  detail(level) { this.ctx.settings.detail = level; this.ctx.area.setDetail?.(level); }
  /** Drawing resolution (1 = every pixel of the window). */
  res(r) { if (this.ctx.settings.resolution !== r) { this.ctx.settings.resolution = r; this.ctx.resize(); } }

  nextStep() {
    this.step++;
    if (this.step >= this.steps.length) return this.finish();
    const s = this.steps[this.step];
    this.pending = true;
    this.res(this.restore.resolution);      // a sharpness step sets its own
    this.ctx.area.benchPlain?.(false);
    hud.toast(`Benchmark ${this.step + 1} of ${this.steps.length}: ${s.label || 'filling the pub'}… (hands off)`, 4000);
    // A step that fails is written into the results and skipped, so a run never hangs on Matt's machine.
    s.setup().then(() => { this.pending = false; this.t = 0; this.measuring = false; this.kick = 0; }, (e) => {
      console.warn('Benchmark step failed', e);
      this.results.push({ part: s.part, label: (s.label || 'clutter') + ' (FAILED: ' + String(e?.message || e).slice(0, 80) + ')', fps: 0, low: 0, worst: 0, calls: 0, tris: 0, awake: 0, loose: 0, people: 0, failed: true });
      this.nextStep();
    });
  }

  /** Called every frame instead of player movement. */
  update(dt, camera, info) {
    if (this.pending) return;
    const s = this.steps[this.step];
    this.t += dt;
    s.cam(this.t, camera);
    // In the cluttered room, knock a tenth of the extra things about every 0.8 s (people and the player bumping them).
    if (s.part === 'clutter' && this.spawned?.length && (this.kick += dt) > 0.8) {
      this.kick = 0;
      for (let i = 0; i < Math.max(3, this.spawned.length / 10); i++) {
        const d = this.spawned[Math.floor(Math.random() * this.spawned.length)], m = d.body.mass();
        d.body.applyImpulse({ x: (Math.random() - 0.5) * 3 * m, y: 2.2 * m, z: (Math.random() - 0.5) * 3 * m }, true);
      }
    }
    if (!this.measuring && this.t > WARMUP) { this.measuring = true; hud.reset(); prof.start(); this.calls = 0; this.tris = 0; this.awake = 0; this.n = 0; }
    if (this.measuring) { this.calls += info.calls; this.tris += info.tris; this.awake += info.awake; this.n++; }
    if (this.t > WARMUP + MEASURE) {
      const m = hud.measure(), a = this.ctx.area, breakdown = summarise(prof.stop());
      this.results.push({ prof: breakdown,
        part: s.part, label: s.part === 'clutter' ? `${a.dynamics.length} loose objects` : s.label, loose: a.dynamics.length,
        people: a.npcs.length, fps: m.fps, low: m.low, worst: m.worst,
        calls: Math.round(this.calls / this.n), tris: Math.round(this.tris / this.n), awake: Math.round(this.awake / this.n),
      });
      this.nextStep();
    }
  }

  async finish() {
    const { ctx } = this;
    this.pending = true;
    this.cleanup?.(); this.cleanup = null;
    prof.stop();
    this.detail(this.restore.detail); this.res(this.restore.resolution); ctx.area.benchPlain?.(false);
    await ctx.go('town', this.back); this.loads.town = ctx.loadMs;
    ctx.area.populate(this.restore.characters);
    this.active = false; this.pending = false;
    const s = ctx.settings, c = ctx.renderer.domElement;
    const gl = ctx.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const R = this.results, part = (p) => R.filter((r) => r.part === p);
    // The most of each thing that still held 30 frames per second.
    const most = (p, f, none) => { const ok = part(p).filter((r) => r.fps >= 30 && !r.failed && !/low detail|sharpness|plain/.test(r.label)); return ok.length ? f(ok[ok.length - 1]) : none; };
    const summary = [
      'Held 30 FPS with: ' + [
        most('people', (r) => `up to ${r.people} people on screen`, 'people: below 30 at every step'),
        most('town', (r) => `up to ${r.label} in view`, 'town size: below 30 at every step'),
        most('clutter', (r) => `up to ${r.loose} loose objects in a room`, 'clutter: below 30 at every step'),
      ].join('; ') + '.',
    ];
    const table = (p, title, extra = '') => `<h3>${title}</h3><table><tr><th></th><th>Average FPS</th><th>Slowest 1%</th><th>Worst frame</th><th>Draw calls</th><th>Triangles</th>${extra ? '<th>Awake</th>' : ''}</tr>${
      part(p).map((r) => `<tr><td>${r.label}</td><td>${r.fps.toFixed(1)}</td><td>${r.low.toFixed(1)}</td><td>${r.worst.toFixed(0)} ms</td><td>${r.calls}</td><td>${(r.tris / 1000).toFixed(0)}k</td>${extra ? `<td>${r.awake}</td>` : ''}</tr>`).join('')}</table>`;
    hud.$('benchtable').innerHTML = table('people', 'People, all on screen') + table('town', 'Town size, whole town in view') + table('clutter', 'Cluttered room (the pub)', 1);
    const at50 = R.find((r) => r.label === '50 people') || { fps: 0 };
    const pass = at50.fps >= 30;
    hud.$('benchverdict').innerHTML = (pass
      ? `<b style="color:#8fdc7c">Target met:</b> ${at50.fps.toFixed(0)} FPS with 50 people all on screen (target 30).`
      : `<b style="color:#ff7a66">Below target:</b> ${at50.fps.toFixed(0)} FPS with 50 people all on screen (target 30).`) + '<br>' + summary.join('<br>');
    const line = (r) => `  ${r.label}: avg ${r.fps.toFixed(1)} fps, 1% low ${r.low.toFixed(1)}, worst ${r.worst.toFixed(0)} ms, ${r.calls} calls, ${(r.tris / 1000).toFixed(0)}k tris${r.part === 'clutter' ? `, ${r.awake} awake` : ''}${r.prof ? '\n' + profLine(r.prof) : ''}`;
    // What the stutter is: in the street with 50 people, how the slowest frames differ from a typical one.
    const st = R.find((r) => r.label === '50 people')?.prof;
    if (st) {
      const extra = Object.keys(st.slow.parts).map((p) => [p, st.slow.parts[p] - st.typical.parts[p]]).sort((a, b) => b[1] - a[1])[0];
      const outside = (st.slow.gap - st.slow.work) - (st.typical.gap - st.typical.work);
      summary.push(`Stutter (50 people): slowest frames ${st.slow.gap.toFixed(0)} ms apart against ${st.typical.gap.toFixed(0)} typical; `
        + `the game's own work grew ${(st.slow.work - st.typical.work).toFixed(1)} ms (most in ${extra[0]}, +${extra[1].toFixed(1)}), time outside it grew ${outside.toFixed(1)} ms; `
        + `memory cleared in ${st.slow.gc} of ${st.slow.n} slow frames.`);
    }
    const text = [
      'WASTELAND BENCHMARK v3',
      'People, all on screen:', ...part('people').map(line),
      'Town size, whole town in view (50 people):', ...part('town').map(line),
      'Cluttered room (the pub):', ...part('clutter').map(line),
      ...summary,
      `loading: pub ${this.loads.pub ?? '?'} ms, town ${this.loads.town ?? '?'} ms`,
      `render ${c.width}x${c.height}, resolution ${s.resolution}, shadows ${s.shadows ? 'on' : 'off'}, anim LOD ${s.animLod ? 'on' : 'off'}, detail ${s.detail || 'high'}`,
      `screen ${screen.width}x${screen.height} dpr ${devicePixelRatio}`,
      `gpu: ${gpu} (graphics timer ${prof.gpuTimer ? 'available' : 'not offered by the browser'})`,
      `cores ${navigator.hardwareConcurrency}, memory ${navigator.deviceMemory ?? '?'} GB`,
      navigator.userAgent,
    ].join('\n');
    hud.$('benchtext').textContent = text;
    hud.$('bench').classList.remove('hidden');
    document.exitPointerLock?.();
    ctx.onBenchDone(this.results, text);
  }
}
