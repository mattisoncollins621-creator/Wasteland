// Benchmark: one run measures everything the design brief needs from the Chromebook, in three parts.
//   People      - 25, 50, 75 and 100 people all on screen on the sample street, and 50 again at low detail and with the
//                 sea and sky in flat colour (what their shaders cost); then 50 and 100 at the game's steady 30.
// Steps run without the frame-rate cap (to show the headroom), except the steady 30 ones.
// v3 (Dec 16): every step also says what a typical frame and the slowest 1% of frames were doing (src/prof.js),
// to find the town's stutter (D-045).
//   Town size   - the whole town in view from high up, with 0, 14, 28 and 42 extra buildings (9 to 51 in all).
//   Clutter     - the pub with 0, 25, 75 and 175 extra loose objects, some knocked about all the time.
// v12 (phase 4, build 1, D-119): limp bodies at their limits, and three tests the map-limits reviews asked for
// (Matt's card, Dec 21, D-118):
//   Bodies      - 50 people with ten lying dead and as many ragdolls moving as may, at the game's steady 30.
//   Drawing range - the street and the whole town again with nothing drawn past where the fog ends.
//   Water       - (v13, phase 4's build 2, D-125) 50 people with some of them in the harbor all the time: going over the
//                 pier's edge, swimming, and climbing out by the ladders, at the game's steady 30.
//   Brawl       - (v15, phase 4's build 3, D-133) 50 people with twelve of them fighting one another in pairs, half of them with
//                 pry bars, and people round them watching, at the game's steady 30.
//   Hot         - the steady 30 steps once more at the end of the run, when the machine is at its warmest.
//   Doors       - in and out of the pub 25 times (50 loads), with the memory in use read out as it goes.
//   New bodies  - (v14, the new Jonah and Wren, D-130) 50 people, all of them on Jonah's and Wren's bodies in clothes and hair
//                 of their own, at the game's steady 30: what the townsfolk will cost once they are made from them too.
// Each step warms up, then measures for a few seconds. The result block is what Matt pastes back.
import { hud } from './hud.js';
import { prof, summarise, profLine } from './prof.js';

let WARMUP = 2.5, MEASURE = 7;

// The design brief's time budget, by system (ms per frame at a steady 30), and the profiler parts that measure each.
const SYSTEMS = [
  ['Sending the picture to the graphics chip', ['draw'], 11],
  ['Animation', ['anim'], 1.5],
  ['Crowd steering', ['crowd'], 1],
  ['Physics and movement (the player and loose things)', ['physics', 'input'], 1.5],
  ["People's decisions (clock and schedules)", ['people'], 1.5],
  ['Senses and memory', ['senses'], 1.5],
  ['Combat basics', ['combat'], 1],
  ['Characters, factions and reputation', ['standing'], 0.5],
  ['Quests and dialogue', ['quests'], 0.5],
  ['Interface and compass', ['hud'], 0.7],
  ['Sound', ['sound'], 0.5],
  ['Sea, sky, ground details, lights, blood, fire and the rest of the scene', ['scene', 'blood', 'fire'], 0.3],
];
const NOT_YET = ['loading what is near (until the map reaches past what you can see, D-059)'];
// The parts that do their work only while someone plays (D-100): in a benchmark step nobody is being watched for
// theft, no assignment is being followed and nothing is pointed at, so their figures there are next to nothing.
// The play before the run, timed the same way, is what they are judged by.
const PLAY_ONLY = ['Characters, factions and reputation', 'Quests and dialogue', 'Interface and compass'];
/** "Holds a steady 30" (the design brief's words for phase 1), in figures: this share of frames on the 33 ms beat.
 *  Every run of Matt's so far has been 100%. */
const STEADY = 98;

/**
 * How fast the processor is going right now: a small sum of fixed size, timed (ms; smaller is faster; the best of
 * three). Matt's Chromebook runs fast for a while and slows when it is warm, which moves every other number in a
 * run: his run of Dec 18 against Dec 17 had the same draw time at 25 and at 75 people and half as much again at 50
 * (D-088). With this beside each step, a step measured on a slowed processor can be told from one that costs more.
 */
function yardstick() {
  let best = 1e9;
  for (let k = 0; k < 3; k++) { const t0 = performance.now(); let x = 0; for (let i = 0; i < 300000; i++) x += Math.sqrt(i * 1.0001 + (x % 7)); best = Math.min(best, performance.now() - t0); }
  return best;
}

export class Benchmark {
  constructor() { this.active = false; this.results = []; this.cap = 0; }

  /** quick: very short steps, for the automated test (frame rates from it mean nothing). */
  start(ctx, { quick = false } = {}) {
    [WARMUP, MEASURE] = quick ? [0.3, 0.6] : [2.5, 7]; this.quick = quick; this.farWas = null; this.farNow = null;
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
    // The game's own setting (D-048): every frame should arrive on the 33 ms beat.
    for (const n of [50, 100]) {
      S.push({ part: 'people', label: `${n} people, steady 30`, cap: 30, cam: street, setup: async () => { this.detail(this.restore.detail); ctx.area.populate(n); } });
    }
    // The night (D-072): the same street by moonlight with the lamps lit, three of them casting real light.
    S.push({ part: 'people', label: '50 people at night with the lamps lit, steady 30', cap: 30, hour: 23, cam: street, setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); } });
    // A gunfight (v7, D-086): the game's own setting with blood at its limits and the sound as it is set (main.js
    // `gunfight`). Seen from close, so that the blood is a good part of the picture.
    // (The camera keeps to the street, which is narrower than it is long: an oval round the fight, at head height and a bit.)
    const fight = (t, cam) => { const a = t * 0.2; cam.position.set(Math.sin(a) * 3.2, 2.7, -12 + Math.cos(a) * 9.5); cam.lookAt(0, 0.7, -12); };
    S.push({ part: 'fight', label: '50 people in a gunfight, steady 30', cap: 30, cam: fight, each: (dt) => ctx.gunfight.tick(dt), blood: () => ctx.gunfight.count(),
      setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); ctx.gunfight.begin(); this.cleanup?.(); this.cleanup = () => ctx.gunfight.end(); } });
    // A fire (v9, D-091; v10, D-094: the same step with fire drawn the new way, so its figures are not to be set
    // beside v9's): flames, burned bodies and broken things at their limits (main.js `blaze`), from the same
    // close camera as the gunfight: three fires on the ground, three bodies burning, one person after another
    // alight and running, and something breaking three times a second.
    S.push({ part: 'fire', label: '50 people with fire and breakage, steady 30', cap: 30, cam: fight, each: (dt) => ctx.blaze.tick(dt), fire: () => ctx.blaze.count(),
      setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); this.cleanup?.(); ctx.blaze.begin(); this.cleanup = () => ctx.blaze.end(); } });
    // Limp bodies (v12, D-119): ten lying and as many moving as may (main.js `limpBench`), from the same close camera.
    const bodiesStep = (hot = false) => ({ part: hot ? 'hot' : 'bodies', label: `50 people with limp bodies, steady 30${hot ? ' (again, hot)' : ''}`, cap: 30, cam: fight, each: (dt) => ctx.limpBench.tick(dt), bodies: () => ctx.limpBench.count(),
      setup: async () => { this.far(null); this.detail(this.restore.detail); ctx.area.populate(50); this.cleanup?.(); ctx.limpBench.begin(); this.cleanup = () => ctx.limpBench.end(); } });
    S.push(bodiesStep());
    // People in the water (v13, D-125; main.js `waterBench`), seen from over the water beside the pier with the town behind.
    const harbor = (t, cam) => { cam.position.set(-13 + 1.5 * Math.sin(t * 0.31), 1.4, 36 + 4 * Math.sin(t * 0.22)); cam.lookAt(-6, -1, 31); };
    S.push({ part: 'water', label: '50 people with some in the water, steady 30', cap: 30, cam: harbor, each: (dt) => ctx.waterBench.tick(dt), water: () => ctx.waterBench.count(),
      setup: async () => { this.far(null); this.detail(this.restore.detail); ctx.area.populate(50); this.cleanup?.(); ctx.waterBench.begin(); this.cleanup = () => ctx.waterBench.end(); } });
    // A brawl (v15, D-133; main.js `brawlBench`): twelve in six pairs, from the same close camera as the gunfight.
    S.push({ part: 'brawl', label: '50 people in a brawl, steady 30', cap: 30, cam: fight, each: (dt) => ctx.brawlBench.tick(dt), brawl: () => ctx.brawlBench.count(),
      setup: async () => { this.far(null); this.detail(this.restore.detail); ctx.area.populate(50); this.cleanup?.(); ctx.brawlBench.begin(); this.cleanup = () => ctx.brawlBench.end(); } });
    // Everybody on the new bodies (v14, D-130): two things to draw a person, and a picture for each look (25 of them, each worn by two).
    S.push({ part: 'bases', label: '50 people on the new bodies, steady 30', cap: 30, cam: street, setup: async () => { this.cleanup?.(); this.cleanup = null; this.detail(this.restore.detail); const back = ctx.newBodies(); try { ctx.area.populate(50); } finally { back(); } await ctx.painted(); } });
    for (const extra of [0, 14, 28, 42]) {
      S.push({ part: 'town', label: `${9 + extra} buildings`, cam: wide, setup: async () => {
        this.far(null); this.detail(this.restore.detail); ctx.area.populate(50);
        this.cleanup?.(); this.cleanup = extra ? ctx.area.benchBuildings(extra) : null;
      } });
    }
    // The drawing range trimmed to where the fog ends (D-118): what lies between the fog's end and the camera's far
    // edge is drawn and cannot be seen. The street at the game's setting, and the whole town with every extra building.
    S.push({ part: 'range', label: '50 people, steady 30, drawn to the fog’s end', cap: 30, cam: street, setup: async () => { this.cleanup?.(); this.cleanup = null; this.detail(this.restore.detail); ctx.area.populate(50); this.far('fog'); } });
    S.push({ part: 'range', label: '51 buildings, drawn to the fog’s end', cam: wide, setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); this.cleanup?.(); this.cleanup = ctx.area.benchBuildings(42); this.far('fog'); } });
    // Hot (D-118): the game's own steps once more, now that the machine has been at full work for some minutes.
    S.push({ part: 'hot', label: '50 people, steady 30 (again, hot)', cap: 30, cam: street, setup: async () => { this.far(null); this.cleanup?.(); this.cleanup = null; this.detail(this.restore.detail); ctx.area.populate(50); } });
    S.push({ part: 'hot', label: '50 people in a gunfight, steady 30 (again, hot)', cap: 30, cam: fight, each: (dt) => ctx.gunfight.tick(dt), blood: () => ctx.gunfight.count(),
      setup: async () => { this.detail(this.restore.detail); ctx.area.populate(50); ctx.gunfight.begin(); this.cleanup?.(); this.cleanup = () => ctx.gunfight.end(); } });
    S.push(bodiesStep(true));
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
  /** How far the camera draws: 'fog' stops it where the fog ends; null puts it back as the game has it. */
  far(how) {
    const cam = this.ctx.camera; if (!cam) return;
    this.farWas ??= cam.far;
    const to = how === 'fog' ? Math.min(this.farWas, Math.ceil(this.ctx.fogFar() + 2)) : this.farWas;
    if (cam.far !== to) { cam.far = to; cam.updateProjectionMatrix(); }
    this.farNow = to;
  }
  /**
   * In and out of the pub (D-118): `trips` loads in all, the memory in use and what is on the graphics card read out
   * before, every tenth load and after, and each place's first and last loading time. A place that leaked would show
   * here as memory that climbs with every trip.
   */
  async doors(trips) {
    const { ctx } = this, info = () => ({ heap: ctx.heap(), geo: ctx.renderer.info.memory.geometries, tex: ctx.renderer.info.memory.textures });
    // (Shapes and pictures are counted once they have been drawn: a few frames first.)
    for (let k = 0; k < 4; k++) await new Promise((r) => requestAnimationFrame(r));
    const D = { trips, at: [{ n: 0, ...info() }], pub: [], town: [] };
    for (let i = 1; i <= trips; i++) {
      const to = i % 2 ? 'pub' : 'town';
      hud.toast(`Benchmark: through the door, ${i} of ${trips}… (hands off)`, 3000);
      await ctx.go(to); D[to].push(ctx.loadMs); ctx.player.enabled = false;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (i % 10 === 0 || i === trips) D.at.push({ n: i, ...info() });
    }
    return D;
  }
  /** Drawing resolution (1 = every pixel of the window). */
  res(r) { if (this.ctx.settings.resolution !== r) { this.ctx.settings.resolution = r; this.ctx.resize(); } }

  nextStep() {
    this.step++;
    if (this.step >= this.steps.length) return this.finish();
    const s = this.steps[this.step];
    this.pending = true;
    this.res(this.restore.resolution);      // a sharpness step sets its own
    this.ctx.area.benchPlain?.(false);
    this.cap = this.steps[this.step]?.cap || 0;   // measured without the frame-rate cap, except the steady 30 steps
    hud.toast(`Benchmark ${this.step + 1} of ${this.steps.length}: ${s.label || 'filling the pub'}… (hands off)`, 4000);
    this.ctx.setHour(s.hour ?? 12);          // every step is measured at noon unless it says otherwise
    // A step that fails is written into the results and skipped, so a run never hangs on Matt's machine.
    s.setup().then(() => { this.pending = false; this.t = 0; this.measuring = false; this.kick = 0; }, (e) => {
      console.warn('Benchmark step failed', e);
      this.results.push({ part: s.part, label: (s.label || 'clutter') + ' (FAILED: ' + String(e?.message || e).slice(0, 80) + ')', fps: 0, low: 0, worst: 0, calls: 0, tris: 0, awake: 0, loose: 0, people: 0, failed: true });
      this.nextStep();
    });
  }

  /** Which part of the frame's timing a step's own doings are counted as (main.js). */
  get doing() { const s = this.steps?.[this.step], p = s?.part; return p === 'fight' || (p === 'hot' && s.blood) ? 'combat' : p === 'fire' ? 'fire' : p === 'bodies' || (p === 'hot' && s.bodies) ? 'physics' : 'input'; }

  /** Called every frame instead of player movement. */
  update(dt, camera, info) {
    if (this.pending) return;
    const s = this.steps[this.step];
    this.t += dt;
    s.cam(this.t, camera);
    s.each?.(dt);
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
      this.results.push({ prof: breakdown, blood: s.blood?.() || null, fire: s.fire?.() || null, bodies: s.bodies?.() || null, water: s.water?.() || null, brawl: s.brawl?.() || null, far: this.farNow || null, yard: yardstick(),
        part: s.part, label: s.part === 'clutter' ? `${a.dynamics.length} loose objects` : s.label, loose: a.dynamics.length,
        people: a.npcs.length, fps: m.fps, low: m.low, worst: m.worst,
        calls: Math.round(this.calls / this.n), tris: Math.round(this.tris / this.n), awake: Math.round(this.awake / this.n),
      });
      this.nextStep();
    }
  }

  /** One line per system against its phase 1 budget (the design brief's time budget, D-059), from the game's own
   *  setting: 50 people at a steady 30. Then the pub with its lights, and what is not built yet. */
  systemLines(R) {
    const r = R.find((x) => x.label === '50 people, steady 30' && x.prof) || R.find((x) => x.label === '50 people' && x.prof);
    if (!r) return ['Per system: not measured (the 50 people step did not finish).'];
    const t = r.prof.typical, s = r.prof.slow, f = (x) => x.toFixed(1);
    const sum = (a, parts) => parts.reduce((n, p) => n + (a.parts[p] || 0), 0);
    const out = [`Per system, ${r.label} (typical frame, slowest 1% in brackets, against the phase 1 budget):`];
    const over = [];
    const lines = (t, s, where) => {
      for (const [name, parts, budget] of SYSTEMS) {
        const v = sum(t, parts);
        if (v > budget) over.push(`${name} (${f(v)} of ${budget}, ${where})`);
        out.push(`  ${name}: ${f(v)} ms (${f(sum(s, parts))}) of ${budget} - ${v <= budget ? 'ok' : 'OVER'}`);
      }
      if (t.work > 24) over.push(`the game's own work in all (${f(t.work)} of 24, ${where})`);
      if (t.gpu != null && t.gpu > 22) over.push(`the graphics chip (${f(t.gpu)} of 22, ${where})`);
      out.push(`  The game's own work in all: ${f(t.work)} ms (${f(s.work)}) of 24 - ${t.work <= 24 ? 'ok' : 'OVER'}`);
      out.push(t.gpu != null ? `  Graphics chip: ${f(t.gpu)} ms (${s.gpu != null ? f(s.gpu) : '?'}) of 22 - ${t.gpu <= 22 ? 'ok' : 'OVER'}`
        : where === 'in play' ? '  Graphics chip: timed only in the benchmark (its line is above)'
        : '  Graphics chip: not measured (this browser offers no graphics timer); the frame gaps above show it');
    };
    lines(t, s, 'in the benchmark');
    out.push(`  Only at work while you play, so judged by the play lines below: ${PLAY_ONLY.join('; ')}.`);
    out.push(`  Not built yet: ${NOT_YET.join(', ')}.`);
    // Play itself, timed before the run (D-100).
    const P = this.play;
    if (P?.sum) {
      const b = P.sum.beats;
      out.push(`Per system in play, the ${Math.round(P.seconds)} s you played before this run (${P.place}, ${P.people} people there at the end; ${b[0] + b[1]}% of frames on the beat, ${b[2]}% late; the slowest 1% takes in loading at doors):`);
      lines(P.sum.typical, P.sum.slow, 'in play');
    } else out.push(`Per system in play: not timed (${P?.frames ?? 0} frames of play before this run; play for a minute or two first, then run it again).`);
    // The design brief's line for phase 1, answered from the figures above.
    const st = r.prof.beats, steady = /steady 30/.test(r.label) ? st[0] + st[1] : null;
    out.push('Phase 1 check (the design brief: "a Chromebook benchmark run holds a steady 30 with every part inside its time budget"):');
    out.push(steady == null ? '  A steady 30 with 50 people: not measured (the steady step did not finish).'
      : `  A steady 30 with 50 people: ${steady >= STEADY ? 'held' : 'NOT HELD'} (${steady}% of frames on the beat, ${st[2]}% late; held means ${STEADY}% or more).`);
    out.push(`  Every part inside its budget: ${over.length ? 'NO - over: ' + over.join('; ') : P?.sum ? 'yes, in the benchmark and in play' : 'yes in the benchmark; play was not timed'}.`);
    const gf = R.find((x) => x.part === 'fight' && x.prof);
    if (gf) out.push(`In a gunfight (50 people, steady 30${gf.blood ? `; ${gf.blood.marks} marks of blood, ${gf.blood.parts} parts lying about, ${gf.blood.wounds} marks on bodies` : ''}): work ${f(gf.prof.typical.work)} ms (${f(gf.prof.slow.work)}) of 24`
      + `, of it sending the picture ${f(gf.prof.typical.parts.draw || 0)} of 11, the shooting ${f(gf.prof.typical.parts.combat || 0)} and blood ${f(gf.prof.typical.parts.blood || 0)}${gf.prof.typical.gpu != null ? `; graphics chip ${f(gf.prof.typical.gpu)} ms of 22` : ''}; ${gf.prof.beats[1] + gf.prof.beats[0]}% on the beat, ${gf.prof.beats[2]}% late`);
    const fr = R.find((x) => x.part === 'fire' && x.prof);
    if (fr) out.push(`In a fire (50 people, steady 30${fr.fire ? `; ${fr.fire.fires} fires on the ground, ${fr.fire.alight} people alight, ${fr.fire.cards} pieces of fire (tongues of flame, lumps of smoke, sparks), ${fr.fire.skins ?? 0} skins of fire, ${fr.fire.burns} patches of burned flesh, ${fr.fire.shards} broken pieces` : ''}): work ${f(fr.prof.typical.work)} ms (${f(fr.prof.slow.work)}) of 24`
      + `, of it sending the picture ${f(fr.prof.typical.parts.draw || 0)} of 11 and fire ${f(fr.prof.typical.parts.fire || 0)}${fr.prof.typical.gpu != null ? `; graphics chip ${f(fr.prof.typical.gpu)} ms of 22` : ''}; ${fr.prof.beats[1] + fr.prof.beats[0]}% on the beat, ${fr.prof.beats[2]}% late`);
    const bd = R.find((x) => x.part === 'bodies' && x.prof);
    if (bd) out.push(`With limp bodies (50 people, steady 30${bd.bodies ? `; ${bd.bodies.lying} lying limp, ${bd.bodies.moving} of them moving, ${bd.bodies.fell} knocked down while it was measured` : ''}): work ${f(bd.prof.typical.work)} ms (${f(bd.prof.slow.work)}) of 24`
      + `, of it sending the picture ${f(bd.prof.typical.parts.draw || 0)} of 11 and the bodies with the rest of the physics ${f(bd.prof.typical.parts.physics || 0)} of 1.5${bd.prof.typical.gpu != null ? `; graphics chip ${f(bd.prof.typical.gpu)} ms of 22` : ''}; ${bd.prof.beats[1] + bd.prof.beats[0]}% on the beat, ${bd.prof.beats[2]}% late`);
    const wt = R.find((x) => x.part === 'water' && x.prof);
    if (wt) out.push(`With people in the water (50 people, steady 30${wt.water ? `; ${wt.water.swimming} swimming, ${wt.water.climbing} on the ladders, ${wt.water.over} over the edge while it was measured` : ''}): work ${f(wt.prof.typical.work)} ms (${f(wt.prof.slow.work)}) of 24`
      + `, of it sending the picture ${f(wt.prof.typical.parts.draw || 0)} of 11 and people's decisions with their swimming ${f(wt.prof.typical.parts.people || 0)} of 1.5${wt.prof.typical.gpu != null ? `; graphics chip ${f(wt.prof.typical.gpu)} ms of 22` : ''}; ${wt.prof.beats[1] + wt.prof.beats[0]}% on the beat, ${wt.prof.beats[2]}% late`);
    const bw = R.find((x) => x.part === 'brawl' && x.prof);
    if (bw) out.push(`In a brawl (50 people, steady 30${bw.brawl ? `; ${bw.brawl.fighting} people fighting, ${bw.brawl.bars} of them with pry bars, ${bw.brawl.thrown} blows thrown while it was measured` : ''}): work ${f(bw.prof.typical.work)} ms (${f(bw.prof.slow.work)}) of 24`
      + `, of it sending the picture ${f(bw.prof.typical.parts.draw || 0)} of 11, people's decisions ${f(bw.prof.typical.parts.people || 0)} of 1.5 and animation ${f(bw.prof.typical.parts.anim || 0)} of 1.5${bw.prof.typical.gpu != null ? `; graphics chip ${f(bw.prof.typical.gpu)} ms of 22` : ''}; ${bw.prof.beats[1] + bw.prof.beats[0]}% of frames on the beat.`);
    // The drawing range trimmed to the fog's end (D-118), each beside the same step drawn as far as the game draws.
    for (const [trim, full] of [['50 people, steady 30, drawn to the fog’s end', '50 people, steady 30'], ['51 buildings, drawn to the fog’s end', '51 buildings']]) {
      const a = R.find((x) => x.label === trim && x.prof), b = R.find((x) => x.label === full && x.prof);
      if (a && b) out.push(`Drawn to the fog’s end (${a.far} m, not ${this.farWas} m), ${full}: ${a.calls} draw calls (${b.calls} before), ${(a.tris / 1000).toFixed(0)}k triangles (${(b.tris / 1000).toFixed(0)}k), sending the picture ${f(a.prof.typical.parts.draw || 0)} ms (${f(b.prof.typical.parts.draw || 0)})${a.prof.typical.gpu != null && b.prof.typical.gpu != null ? `, graphics chip ${f(a.prof.typical.gpu)} ms (${f(b.prof.typical.gpu)})` : ''}, ${a.fps.toFixed(1)} fps (${b.fps.toFixed(1)})`);
    }
    // Hot (D-118): the same steps at the end of the run, beside themselves at its start.
    for (const h of R.filter((x) => x.part === 'hot' && x.prof)) {
      const c = R.find((x) => x.part !== 'hot' && x.label === h.label.replace(' (again, hot)', '') && x.prof); if (!c) continue;
      out.push(`Hot, ${c.label}: ${h.prof.beats[1] + h.prof.beats[0]}% on the beat (${c.prof.beats[1] + c.prof.beats[0]}% the first time), work ${f(h.prof.typical.work)} ms (${f(c.prof.typical.work)}), sending the picture ${f(h.prof.typical.parts.draw || 0)} (${f(c.prof.typical.parts.draw || 0)})${h.prof.typical.gpu != null && c.prof.typical.gpu != null ? `, graphics chip ${f(h.prof.typical.gpu)} (${f(c.prof.typical.gpu)})` : ''}, yardstick ${h.yard.toFixed(1)} ms (${c.yard.toFixed(1)})`);
    }
    const pub = R.find((x) => x.part === 'clutter' && x.prof);
    if (pub) out.push(`In the pub with its lights (${pub.label}): work ${f(pub.prof.typical.work)} ms (${f(pub.prof.slow.work)})`
      + `${pub.prof.typical.gpu != null ? `, graphics chip ${f(pub.prof.typical.gpu)} ms` : ''}, ${pub.prof.beats[0]}% of frames at 17 ms (uncapped)`);
    return out;
  }

  /** The door trips (D-118): memory as it went, and the first and last loading time of each place. */
  doorLine() {
    const D = this.doorRun; if (!D) return 'Through the doors: not run.';
    if (D.failed) return `Through the doors: FAILED (${D.failed.slice(0, 80)})`;
    const mb = (v) => (v == null ? '?' : v.toFixed(0)), a = D.at[0], z = D.at[D.at.length - 1], most = Math.max(...D.at.map((x) => x.heap ?? 0));
    const ends = (l) => (l.length ? `${l[0]} ms the first time, ${l[l.length - 1]} the last, ${Math.max(...l)} at most` : 'none');
    return `Through the doors ${D.trips} times (town and pub): memory in use ${a.heap == null ? 'not offered by this browser' : `${mb(a.heap)} MB before, ${mb(z.heap)} after, ${mb(most)} at most (${D.at.map((x) => `${x.n}: ${mb(x.heap)}`).join(', ')})`}; `
      + `on the graphics card ${a.geo} shapes and ${a.tex} pictures before, ${z.geo} and ${z.tex} after; loading the pub ${ends(D.pub)}; the town ${ends(D.town)}`;
  }

  loadLine() {
    const L = this.loads, p = L.townParts, ms = (v, limit) => v == null ? '?' : `${v} ms${v > limit ? ' (OVER ' + limit + ')' : ''}`;
    return `loading: pub ${ms(L.pub, 1000)}, store ${ms(L.store, 1000)}, house ${ms(L['house-0'], 1000)}, town ${ms(L.town, 2000)}`
      + (p ? ` (town: building ${p.build}, merging ${p.merge}, walking map ${p.nav}, shaders ${p.shaders})` : '');
  }

  async finish() {
    const { ctx } = this;
    this.pending = true;
    this.cleanup?.(); this.cleanup = null;
    prof.stop();
    this.detail(this.restore.detail); this.res(this.restore.resolution); ctx.area.benchPlain?.(false); this.far(null);
    // Through the doors (v12, D-118): from the town, in and out of the pub.
    if (ctx.area.id !== 'town') await ctx.go('town');
    this.doorRun = await this.doors(this.quick ? 4 : 50).catch((e) => ({ failed: String(e?.message || e) }));
    // The new insides' loading times (the brief: an inside under 1 s), then back to town.
    for (const id of ['store', 'house-0']) { await ctx.go(id); this.loads[id] = ctx.loadMs; }
    await ctx.go('town', this.back); this.loads.town = ctx.loadMs; this.loads.townParts = ctx.area.loadParts;
    ctx.area.populate(this.restore.characters);
    this.active = false; this.pending = false;
    const s = ctx.settings, c = ctx.renderer.domElement;
    const gl = ctx.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const R = this.results, part = (p) => R.filter((r) => r.part === p);
    // The most of each thing that still held 30 frames per second.
    const most = (p, f, none) => { const ok = part(p).filter((r) => r.fps >= 30 && !r.failed && !/low detail|sharpness|plain|steady/.test(r.label)); return ok.length ? f(ok[ok.length - 1]) : none; };
    const summary = [
      'Held 30 FPS with: ' + [
        most('people', (r) => `up to ${r.people} people on screen`, 'people: below 30 at every step'),
        most('town', (r) => `up to ${r.label} in view`, 'town size: below 30 at every step'),
        most('clutter', (r) => `up to ${r.loose} loose objects in a room`, 'clutter: below 30 at every step'),
      ].join('; ') + '.',
    ];
    const table = (p, title, extra = '') => `<h3>${title}</h3><table><tr><th></th><th>Average FPS</th><th>Slowest 1%</th><th>Worst frame</th><th>Draw calls</th><th>Triangles</th>${extra ? '<th>Awake</th>' : ''}</tr>${
      part(p).map((r) => `<tr><td>${r.label}</td><td>${r.fps.toFixed(1)}</td><td>${r.low.toFixed(1)}</td><td>${r.worst.toFixed(0)} ms</td><td>${r.calls}</td><td>${(r.tris / 1000).toFixed(0)}k</td>${extra ? `<td>${r.awake}</td>` : ''}</tr>`).join('')}</table>`;
    hud.$('benchtable').innerHTML = table('people', 'People, all on screen') + table('fight', 'A gunfight (blood at its limits)') + table('fire', 'A fire (flames and breakage at their limits)') + table('bodies', 'Limp bodies (as many moving as may)') + table('brawl', 'A brawl (six pairs fighting)') + table('town', 'Town size, whole town in view') + table('range', 'Drawn only as far as the fog') + table('hot', 'Again, hot (the end of the run)') + table('clutter', 'Cluttered room (the pub)', 1);
    const at50 = R.find((r) => r.label === '50 people') || { fps: 0 };
    const pass = at50.fps >= 30;
    hud.$('benchverdict').innerHTML = (pass
      ? `<b style="color:#8fdc7c">Target met:</b> ${at50.fps.toFixed(0)} FPS with 50 people all on screen (target 30).`
      : `<b style="color:#ff7a66">Below target:</b> ${at50.fps.toFixed(0)} FPS with 50 people all on screen (target 30).`) + '<br>' + summary.join('<br>');
    const line = (r) => `  ${r.label}: avg ${r.fps.toFixed(1)} fps, 1% low ${r.low.toFixed(1)}, worst ${r.worst.toFixed(0)} ms, ${r.calls} calls, ${(r.tris / 1000).toFixed(0)}k tris${r.part === 'clutter' ? `, ${r.awake} awake` : ''}${r.yard ? `, yardstick ${r.yard.toFixed(1)} ms` : ''}${r.prof ? '\n' + profLine(r.prof) : ''}`;
    // Steady 30 (the game's setting): how many frames arrived on the 33 ms beat, and how many were late.
    const steady = R.filter((r) => /steady 30/.test(r.label) && r.prof);
    if (steady.length) summary.push('Steady 30: ' + steady.map((r) => `${r.label.replace(', steady 30', '')} ${r.prof.beats[1] + r.prof.beats[0]}% on the beat, ${r.prof.beats[2]}% late, worst ${r.worst.toFixed(0)} ms`).join('; ') + '.');
    // The processor's own speed through the run (the yardstick): if it slowed, the later steps look worse than they are.
    { const y = R.filter((r) => r.yard > 0); if (y.length) { const fast = y.reduce((m, r) => (r.yard < m.yard ? r : m)), slow = y.reduce((m, r) => (r.yard > m.yard ? r : m));
      summary.push(`Processor speed: the yardstick (the same small sum, timed after every step) took ${fast.yard.toFixed(1)} ms at its fastest (${fast.label}) and ${slow.yard.toFixed(1)} ms at its slowest (${slow.label}): ${Math.round(fast.yard / slow.yard * 100)}% of full speed there.${fast.yard / slow.yard < 0.8 ? ' The processor slowed during the run: steps with a longer yardstick look worse than they are.' : ''}`); } }
    const text = [
      `WASTELAND BENCHMARK v15, build ${__BUILD__}`,        // (which build ran it: D-124)
      'People, all on screen:', ...part('people').map(line),
      'A gunfight (blood at its limits):', ...part('fight').map(line),
      'A fire (flames and breakage at their limits):', ...part('fire').map(line),
      'Limp bodies (as many moving as may):', ...part('bodies').map(line),
      'People in the water (going over, swimming, climbing out):', ...part('water').map(line),
      'A brawl (six pairs, half of them with pry bars):', ...part('brawl').map(line),
      'The new Jonah and Wren, worn by the whole crowd:', ...part('bases').map(line),
      'Town size, whole town in view (50 people):', ...part('town').map(line),
      'Drawn only as far as the fog (D-118):', ...part('range').map(line),
      'Again, hot (the end of the run):', ...part('hot').map(line),
      'Cluttered room (the pub):', ...part('clutter').map(line),
      ...summary,
      ...this.systemLines(R),
      this.loadLine(),
      this.doorLine(),
      `render ${c.width}x${c.height}${document.fullscreenElement ? ' (full screen)' : ''}, resolution ${s.resolution}, shadows ${s.shadows ? 'on' : 'off'}, anim LOD ${s.animLod ? 'on' : 'off'}, detail ${s.detail || 'high'}, frame rate ${s.fps ? 'steady ' + s.fps : 'uncapped'} (steps uncapped unless marked), sound ${s.sound === false ? 'off' : 'on'}, blood ${s.gore === false ? 'off' : 'on'}`,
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
