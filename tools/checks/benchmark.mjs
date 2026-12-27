export const opts = { real: true };      // (it times things: nothing it says means anything on another clock)
export default async ({ page2, check }) => {
  // The benchmark (quick mode) runs every step to the end and puts the game back as it was, so Matt's run can't hang.
  // (Some play first, for its own line in the report: PLAY_TIMING, src/main.js.)
  await page2.waitForFunction((t) => __wl.prof.rows.length > 330 && performance.now() - t > 14000, await page2.evaluate(() => performance.now()), { timeout: 240000 });
  await page2.evaluate(() => { window.__deadWas = JSON.stringify(__wl.witness.state.dead); window.__lyingWas = JSON.stringify(Object.values(__wl.save.memory.lying || {}).flat()); __wl.startBench({ quick: true }); });
  await page2.waitForFunction(() => !document.getElementById('bench').classList.contains('hidden'), null, { timeout: 420000 });
  // (D-101; Matt, Dec 19: with the results up "I can still move my persons camera in the background so I can't scroll
  // through the menu". The game let the mouse go for them and took it straight back. Here the mouse is let go as the
  // results do it.)
  { const m = await page2.evaluate(async () => { const c = __wl.renderer.domElement, w = (ms) => new Promise((r) => setTimeout(r, ms));
      // (The test browser will not always give the mouse back so soon after it was let go, so what is watched is
      // whether the game asks for it: the mouse is let go as the results do it, and the browser's word of it is sent.)
      const ask = c.requestPointerLock; let asked = 0; c.requestPointerLock = function (...a) { asked++; return ask.apply(this, a); };
      try { document.exitPointerLock(); document.dispatchEvent(new Event('pointerlockchange')); await w(800); } finally { c.requestPointerLock = ask; }
      return { asked, enabled: __wl.player.enabled, shown: !document.getElementById('bench').classList.contains('hidden') }; });
    check(m.asked === 0 && !m.enabled && m.shown, `with the benchmark's results up the game leaves the mouse free to scroll them and the view behind does not turn (${JSON.stringify(m)})`); }
  const bench = await page2.evaluate(() => ({ steps: __wl.save.lastBench.results.length, failed: __wl.save.lastBench.results.filter((r) => r.failed).map((r) => r.label),
    heads: __wl.save.lastBench.results.filter((r) => r.part === 'people').map((r) => r.people), clockAfter: [__wl.clock.held, __wl.director.enabled],
    area: __wl.area.id, loose: (__wl.save.bodies.pub || []).filter((b) => String(b.id).startsWith('bench-')).length,
    fight: __wl.save.lastBench.results.find((r) => r.part === 'fight') || null, blaze: __wl.save.lastBench.results.find((r) => r.part === 'fire') || null, fireLeft: __wl.fire.burning + __wl.fire.cards + __wl.shards.count + __wl.fire.bodies, goreLeft: __wl.area.dynamics.filter((d) => d.gore).length + __wl.gore.marks, deadSame: JSON.stringify(__wl.witness.state.dead) === window.__deadWas,
    limp: __wl.save.lastBench.results.find((r) => r.part === 'bodies') || null, brawl: __wl.save.lastBench.results.find((r) => r.part === 'brawl') || null, barsLeft: __wl.area.npcs.filter((n) => n.wields || n.state === 'fight').length, bases: __wl.save.lastBench.results.find((r) => r.part === 'bases') || null, fifty: __wl.save.lastBench.results.find((r) => r.label === '50 people, steady 30') || null, water: __wl.save.lastBench.results.find((r) => r.part === 'water') || null, wetLeft: __wl.area.npcs.filter((n) => n.swim).length, range: __wl.save.lastBench.results.filter((r) => r.part === 'range'), hot: __wl.save.lastBench.results.filter((r) => r.part === 'hot'), doors: __wl.bench.doorRun || null,
    ragMost: __wl.RAG.most, limpLeft: __wl.area.npcs.filter((n) => n.limpNow).length, ragsLeft: __wl.area.rags.size, lyingSame: JSON.stringify(Object.values(__wl.save.memory.lying || {}).flat()) === window.__lyingWas, farNow: __wl.camera.far, farFull: __wl.bench.farWas ?? __wl.camera.far,
    playAgain: __wl.prof.on, text: document.getElementById('benchtext').textContent }));
  const sys = bench.text.split('\n').filter((l) => /^(Per system|  .*: [\d.]+ ms \(|loading:|In the pub|In a gunfight|In a fire|Phase 1 check|  A steady 30|  Every part|  Only at work)/.test(l));
  console.log(sys.map((l) => '      ' + l.trim()).join('\n'));
  check(/Per system/.test(bench.text) && /Animation: [\d.]+ ms/.test(bench.text) && /store \d+ ms/.test(bench.text) && /house \d+ ms/.test(bench.text) && /Processor speed: the yardstick/.test(bench.text) && (bench.text.match(/yardstick [\d.]+ ms$/gm) || []).length === 28,
    'the benchmark reports one line per system against its budget, every place\'s loading time, and how fast the processor was going at each step (a yardstick sum)');
  // (v11, D-100, step 9: every row of the design brief's time budget has a figure, the parts that only work in play
  // are timed from the play before the run, and the brief's line for phase 1 is answered from the figures.)
  { const T = bench.text, rows = ['Sending the picture to the graphics chip', 'Animation', 'Crowd steering', 'Physics and movement', "People's decisions", 'Senses and memory', 'Combat basics', 'Characters, factions and reputation', 'Quests and dialogue', 'Interface and compass', 'Sound'];
    const count = (name) => (T.match(new RegExp('^  ' + name.replace(/[()]/g, '\\$&') + '[^:]*: [\\d.]+ ms \\([\\d.]+\\) of [\\d.]+ - (ok|OVER)$', 'gm')) || []).length;
    const play = T.match(/^Per system in play, the (\d+) s you played before this run \((.+), (\d+) people there at the end; (\d+)% of frames on the beat, (\d+)% late/m);
    check(rows.every((n) => count(n) === 2) && play && +play[1] > 10 && !/Not built yet: .*(quests|factions)/.test(T) && /^Phase 1 check \(the design brief/m.test(T) && /^  A steady 30 with 50 people: (held|NOT HELD) \(\d+% of frames on the beat/m.test(T)
      && /^  Every part inside its budget: (yes, in the benchmark and in play|NO - over: .+)\.$/m.test(T) && bench.playAgain,
      `the benchmark has a figure for every row of the brief's time budget, twice over: in its own 50 people step and in the ${play?.[1]} s of play before the run (${play?.[2]}); it answers the brief's line for phase 1; and play is being timed again after it`); }
  // (28 steps since v15's brawl, D-133; 27 since v14's crowd on the new bodies, D-130; 26 since v13's people in the water; 25 since v12's limp bodies, fog's end and hot steps; 19 since v9's fire; 18 since v7's gunfight; 17 since v6's night step. Head counts are exact: the six named people are away while it counts, and at
  // night everyone is still out for it.)
  check(bench.heads.join() === '25,50,75,100,50,50,50,100,50' && bench.clockAfter[0] === 540 && bench.clockAfter[1],
    `the benchmark's people steps have exactly the number of people they say, at night too, and the clock and the six are put back after it (${bench.heads.join(', ')}; clock ${bench.clockAfter})`);
  // (v7, D-086: a gunfight step, with blood. Nobody it kills is kept dead and none of its blood is left behind.)
  check(bench.fight && !bench.fight.failed && bench.fight.people === 50 && bench.fight.blood?.marks > 20 && bench.fight.blood.parts > 0 && bench.fight.blood.wounds > 0 && /In a gunfight \(50 people, steady 30; \d+ marks of blood/.test(bench.text) && bench.goreLeft === 0 && bench.deadSame,
    `the benchmark has a gunfight in it: 50 people, with ${bench.fight?.blood?.marks} marks of blood, ${bench.fight?.blood?.parts} parts lying about and ${bench.fight?.blood?.wounds} marks on bodies while it was measured; afterwards none of it is left and nobody is kept dead`);
  // (v9, D-091: a fire step. Three fires on the ground, three bodies burning with all their burned flesh, someone alight, and the broken pieces at their limit.)
  { const B = bench.blaze, F = B?.fire || {};
    check(B && !B.failed && B.people === 50 && F.fires === 3 && F.alight >= 3 && F.cards >= 250 && F.cards <= 720 && F.skins >= 3 && F.burns >= 70 && F.shards >= 140 && /WASTELAND BENCHMARK v15/.test(bench.text) && /In a fire \(50 people, steady 30; 3 fires on the ground/.test(bench.text) && /fire [\d.]+/.test(bench.text) && bench.fireLeft === 0 && bench.deadSame,
      `the benchmark has a fire in it: 50 people, ${F.fires} fires on the ground, ${F.alight} people alight, ${F.cards} pieces of fire and ${F.skins} skins of fire, ${F.burns} patches of burned flesh and ${F.shards} broken pieces while it was measured; afterwards none of it is left and nobody is kept dead`); }
  // (v12, D-119: limp bodies, and D-118's three tests: drawn only to the fog's end, the same steps again hot, and
  // memory over the door trips. Quick mode: 4 trips, not 50.)
  { const N = bench.bases, F50 = bench.fifty;
    check(N && !N.failed && N.people === 50 && F50 && N.calls <= F50.calls + 5 && /^The new Jonah and Wren, worn by the whole crowd:/m.test(bench.text), `the benchmark has a step with fifty people on the new bodies, which takes no more draws than the townsfolk do (${N?.calls} against ${F50?.calls})`); }
  { const L = bench.limp, Rg = bench.range, H = bench.hot, D = bench.doors || {}, T = bench.text;
    const Bw = bench.brawl; check(Bw && !Bw.failed && Bw.people === 50 && Bw.brawl?.fighting >= 8 && Bw.brawl.bars >= 4 && Bw.brawl.thrown >= 8 && /^A brawl \(six pairs/m.test(T) && /^In a brawl \(50 people, steady 30; \d+ people fighting, \d+ of them with pry bars, \d+ blows thrown/m.test(T) && bench.barsLeft === 0,
      `the benchmark has a brawl in it: ${Bw?.brawl?.fighting} of the 50 fighting, ${Bw?.brawl?.bars} of them with pry bars, ${Bw?.brawl?.thrown} blows thrown while it was measured; afterwards nobody has a bar and no fight is left`);
    const Wt = bench.water;
    check(Wt && !Wt.failed && Wt.people === 50 && Wt.water?.over >= 6 && Wt.water.in >= 1 && /^People in the water \(/m.test(T) && /^With people in the water \(50 people, steady 30; \d+ swimming, \d+ on the ladders, \d+ over the edge/m.test(T) && bench.wetLeft === 0,
      `the benchmark has a step with people in the harbor (${Wt?.water?.over} went over the pier's edge, ${Wt?.water?.in} still in it as the short step ended) and nobody is left in the water after it`);
    check(L && !L.failed && L.people === 50 && L.bodies?.lying >= 4 && L.bodies.moving >= 1 && L.bodies.moving <= bench.ragMost && /^With limp bodies \(50 people, steady 30; \d+ lying limp, \d+ of them moving/m.test(T) && bench.limpLeft === 0 && bench.ragsLeft === 0 && bench.lyingSame && bench.deadSame,
      `the benchmark has limp bodies in it: 50 people, ${L?.bodies?.lying} lying limp and ${L?.bodies?.moving} of them moving (never more than ${bench.ragMost}) while it was measured; afterwards nobody is left lying and no body is kept`);
    check(Rg.length === 2 && Rg.every((x) => !x.failed && x.far > 60 && x.far < bench.farFull) && bench.farNow === bench.farFull && (T.match(/^Drawn to the fog’s end \(\d+ m, not \d+ m\)/gm) || []).length === 2,
      `the benchmark draws two of its steps only as far as the fog's end (${Rg.map((x) => x.far).join(' and ')} m, not ${bench.farFull} m) beside the same steps drawn in full, and puts the drawing range back (${bench.farNow} m)`);
    check(H.length === 3 && H.every((x) => !x.failed && x.people === 50) && H[1].blood?.marks > 20 && H[2].bodies?.lying >= 4 && (T.match(/^Hot, 50 people/gm) || []).length === 3,
      `the benchmark runs three steps a second time at the end of the run (hot): ${H.map((x) => x.label).join('; ')}`);
    check(D.trips === 4 && D.at?.length === 2 && D.pub?.length === 2 && D.town?.length === 2 && D.at.every((x) => x.geo > 50 && x.tex > 50) && D.at[1].geo < D.at[0].geo * 1.25 && /^Through the doors 4 times \(town and pub\): memory in use /m.test(T),
      `the benchmark goes through the pub's door and back (${D.trips} times here, 50 in a real run) and reads out the memory: ${D.at?.map((x) => `${x.n}: ${x.heap?.toFixed(0)} MB, ${x.geo} shapes, ${x.tex} pictures`).join('; ')}; loading the pub ${D.pub?.join(', ')} ms, the town ${D.town?.join(', ')} ms`); }
  check(bench.steps === 28 && !bench.failed.length && bench.area === 'town' && bench.loose === 0,
    `the benchmark runs all its steps and tidies up (${bench.steps} steps, ${bench.failed.length} failed, back in ${bench.area}, ${bench.loose} benchmark objects left in the save)`);
};
