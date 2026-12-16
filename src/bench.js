// Benchmark: holds every character on screen from a slowly circling camera and measures frame rate
// at 25, 50, 75 and 100 characters. The numbers set the performance budget in the design brief.
import { hud } from './hud.js';

const STEPS = [25, 50, 75, 100];
const WARMUP = 2.5, MEASURE = 8;

export class Benchmark {
  constructor() { this.active = false; this.results = []; }

  start(ctx) {
    this.ctx = ctx; this.active = true; this.results = []; this.step = -1; this.t = 0; this.angle = 0;
    this.restore = ctx.settings.characters;
    this.nextStep();
  }

  nextStep() {
    this.step++;
    if (this.step >= STEPS.length) return this.finish();
    this.ctx.area.populate(STEPS[this.step]);
    this.t = 0; this.measuring = false;
    hud.toast(`Benchmark ${this.step + 1} of ${STEPS.length}: ${STEPS[this.step]} characters…`, 4000);
  }

  /** Called every frame instead of player movement. */
  update(dt, camera, info) {
    this.angle += dt * 0.12;
    camera.position.set(Math.sin(this.angle) * 46, 16, -12 + Math.cos(this.angle) * 50);   // round the sample street
    camera.lookAt(0, 0, -12);
    this.t += dt;
    if (!this.measuring && this.t > WARMUP) { this.measuring = true; hud.reset(); this.calls = 0; this.tris = 0; this.n = 0; }
    if (this.measuring) { this.calls += info.calls; this.tris += info.tris; this.n++; }
    if (this.t > WARMUP + MEASURE) {
      const m = hud.measure();
      this.results.push({ chars: STEPS[this.step], fps: m.fps, low: m.low, worst: m.worst, calls: Math.round(this.calls / this.n), tris: Math.round(this.tris / this.n) });
      this.nextStep();
    }
  }

  finish() {
    this.active = false;
    const { ctx } = this;
    ctx.area.populate(this.restore);
    const s = ctx.settings, c = ctx.renderer.domElement;
    const gl = ctx.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const rows = this.results.map((r) => `<tr><td>${r.chars}</td><td>${r.fps.toFixed(1)}</td><td>${r.low.toFixed(1)}</td><td>${r.worst.toFixed(0)} ms</td><td>${r.calls}</td><td>${(r.tris / 1000).toFixed(0)}k</td></tr>`).join('');
    hud.$('benchtable').innerHTML = `<table><tr><th>Characters</th><th>Average FPS</th><th>Slowest 1%</th><th>Worst frame</th><th>Draw calls</th><th>Triangles</th></tr>${rows}</table>`;
    const at50 = this.results.find((r) => r.chars === 50);
    const pass = at50.fps >= 30;
    hud.$('benchverdict').innerHTML = pass
      ? `<b style="color:#8fdc7c">Target met:</b> ${at50.fps.toFixed(0)} FPS with 50 characters all on screen (target 30).`
      : `<b style="color:#ff7a66">Below target:</b> ${at50.fps.toFixed(0)} FPS with 50 characters all on screen (target 30). Try 75% resolution in the menu and run it again.`;
    const text = [
      'WASTELAND TEST SCENE BENCHMARK v1',
      ...this.results.map((r) => `${r.chars} chars: avg ${r.fps.toFixed(1)} fps, 1% low ${r.low.toFixed(1)}, worst ${r.worst.toFixed(0)} ms, ${r.calls} calls, ${(r.tris / 1000).toFixed(0)}k tris`),
      `render ${c.width}x${c.height}, resolution ${s.resolution}, shadows ${s.shadows ? 'on' : 'off'}, anim LOD ${s.animLod ? 'on' : 'off'}, detail ${s.detail || 'high'}`,
      `screen ${screen.width}x${screen.height} dpr ${devicePixelRatio}`,
      `gpu: ${gpu}`,
      `cores ${navigator.hardwareConcurrency}, memory ${navigator.deviceMemory ?? '?'} GB`,
      navigator.userAgent,
    ].join('\n');
    hud.$('benchtext').textContent = text;
    hud.$('bench').classList.remove('hidden');
    document.exitPointerLock?.();
    ctx.onBenchDone(this.results, text);
  }
}
