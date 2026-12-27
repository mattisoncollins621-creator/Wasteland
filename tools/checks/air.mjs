export default async ({ page2, check }) => {
  // Recorded sounds and ambience (D-078): the fight's sounds are Kenney's recordings, and the air of the place
  // follows the hour, is quieter indoors, loops without stopping, and goes quiet with the menu's switch.
  {
    const r = await page2.evaluate(async () => {
      const w = (ms) => new Promise((res) => setTimeout(res, ms)), until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return true; await w(100); } return !!fn(); };
      const s = __wl.sound, P = __wl.player, was = s.on, menu = __wl.hud.menuOpen(); __wl.hud.menu(false); s.on = true;
      const o = { recorded: [...s.recorded].sort().join(' '), kinds: {} };
      P.onImpact({ hit: true }, null, 'light'); await w(1200);                       // the first sound opens the recordings
      const said = (fn) => { fn(); return s.lastWas + ':' + s.last; };
      o.kinds.hit = said(() => P.onImpact({ hit: true }, null, 'light')); o.kinds.heavy = said(() => P.onImpact({ hit: true }, null, 'heavy'));
      o.kinds.block = said(() => P.onImpact({ hit: true, blocked: true }, null, 'light')); o.kinds.knock = said(() => P.onImpact(null, null, 'light'));
      o.kinds.miss = said(() => P.onImpact({ hit: false }, null, 'light')); o.kinds.hurt = said(() => P.onHurt({ hit: true, damage: 1 }, __wl.area.npcs[0]));
      P.sheet.health = P.sheet.maxHealth;
      // The air in layers (D-085): each loop is as loud as the place's mix says and the rest are silent.
      const A = () => s.ambience(), G = (k) => A().loops[k]?.gain || 0, loud = () => s.volume * __wl.AMBIENCE.level;
      const follows = () => until(() => { const a = A(); return Object.entries(a.loops).every(([k, L]) => { const want = Math.min(1, loud() * (a.mix[k] || 0)); return want > 0.01 ? L.playing && Math.abs(L.gain - want) < want * 0.15 + 0.005 : L.gain < 0.01; }); }, 30000);
      const heard = () => Object.entries(A().loops).filter(([, L]) => L.gain > 0.01 && L.playing).map(([k]) => k).sort().join(' ');
      const me = (x, z) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); };
      o.kindsListed = A().kinds.sort().join(' ');
      // (A change of hour or place is waited out for a few frames before the loops are asked to have followed it:
      // until the next frame the mix is still the old one, and they match that already.)
      // (And for three frames of the game itself: a long frame on the test machine once outlasted the wait, and the
      // old hour's mix was read as the new one's, D-119.)
      const fr = async (k) => { for (let i = 0; i < k; i++) await new Promise((res) => requestAnimationFrame(res)); };
      __wl.setTime(9); me(0, 0); await w(1200); await fr(3); o.day = await follows(); o.dayHeard = heard(); o.windGain = G('wind'); o.length = A().loops.wind.length; o.wavesStreet = G('waves');
      // The end of one pass runs into the start of the next: jump to 3 s before the end and it is still playing after.
      s.ambienceSeek('wind', o.length - 3); await w(5500); const a2 = A().loops.wind; o.looped = a2.playing && a2.gain > o.windGain * 0.8;
      me(0, 23); await w(1200); await fr(3); o.quay = await follows(); o.wavesQuay = G('waves');                       // at the water the waves are louder
      __wl.setTime(23); me(0, 0); await w(1200); await fr(3); o.night = await follows(); o.nightHeard = heard();
      __wl.setTime(19); await w(1200); await fr(3); o.evening = await follows(); o.eveningHeard = heard();
      await __wl.go('pub'); await w(1200); await fr(3); o.pub = await follows(); o.pubHeard = heard(); o.pubWind = G('wind'); o.pubPeople = __wl.area.npcs.length;
      s.on = false; o.off = await until(() => Object.values(A().loops).every((L) => L.gain === 0 && !L.playing), 25000);
      s.on = was; __wl.setTime(9); await __wl.go('town'); __wl.hud.menu(menu);
      // What the mix is made of, place by place and hour by hour (the rule itself, with nothing playing).
      const mix = (S) => Object.entries(__wl.airMix(S)).filter(([, v]) => v > 0.001).map(([k]) => k).sort().join(' '), far = { town: true, shore: 0.5, pubDoor: 60 };
      o.rule = { morning: mix({ ...far, hour: 9 }), afternoon: mix({ ...far, hour: 14 }), evening: mix({ ...far, hour: 19 }), night: mix({ ...far, hour: 23 }), dawn: mix({ ...far, hour: 6 }),
        byPub: mix({ ...far, hour: 20, pubDoor: 3 }), byPubShut: mix({ ...far, hour: 3, pubDoor: 3 }),
        pub: mix({ pub: true, indoors: true, hour: 20, crowd: 3, fire: 2 }), pubBusy: mix({ pub: true, indoors: true, hour: 21, crowd: 7, fire: 20 }), pubEmpty: mix({ pub: true, indoors: true, hour: 4, crowd: 0, fire: 20 }),
        house: mix({ indoors: true, hour: 14, crowd: 2 }) };
      const W = (S) => __wl.airMix(S); o.levels = { wavesFar: W({ ...far, hour: 9, shore: 0 }).waves, wavesNear: W({ ...far, hour: 9, shore: 1 }).waves, windIn: W({ indoors: true, hour: 9 }).wind, windOut: W({ ...far, hour: 9 }).wind, pubAt3m: W({ ...far, hour: 20, pubDoor: 3 }).pubOutside, pubAt13m: W({ ...far, hour: 20, pubDoor: 13 }).pubOutside };
      return o;
    });
    check(['block', 'click', 'counter', 'fall', 'heavy', 'hit', 'hurt', 'impact', 'knock', 'miss', 'reload', 'shot', 'shotFar', 'whiz'].every((k) => r.recorded.split(' ').includes(k)) && ['hit', 'heavy', 'block', 'knock', 'hurt', 'miss'].every((k) => r.kinds[k] === 'recorded:' + k),
      `the fight's and the gun's sounds are recordings (a blow, a heavy blow, a guard, a miss, wood, a blow taken, a fall, a counter; a shot near and far, a click, a reload, a round striking and one passing) (${JSON.stringify(r.kinds)})`);
    const Ru = r.rule || {}, Lv = r.levels || {};
    check(r.kindsListed === 'eveningHarbor eveningVillage fire pubCrowd1 pubCrowd2 pubMusic1 pubMusic2 pubOutside villageVoices villageWalk waves wind windNight'
      && Ru.morning === 'villageWalk waves wind' && Ru.afternoon === 'villageVoices waves wind' && Ru.evening === 'eveningHarbor eveningVillage waves wind' && Ru.night === 'waves windNight' && Ru.dawn === 'waves wind'
      && Ru.byPub === 'eveningHarbor eveningVillage pubOutside waves wind' && Ru.byPubShut === 'waves windNight'
      && Ru.pub === 'fire pubCrowd1 pubMusic1 waves wind' && Ru.pubBusy === 'pubCrowd1 pubCrowd2 pubMusic2 waves windNight' && Ru.pubEmpty === 'waves windNight' && Ru.house === 'waves wind',
      `the air is made of Matt's loops in layers: wind and waves always, the village by day and in the evening, the tavern through its wall near the door in its hours, and in the pub the crowd, the music and the fire (${JSON.stringify(Ru)})`);
    check(Lv.wavesNear > Lv.wavesFar * 2 && Lv.windIn < Lv.windOut * 0.5 && Lv.pubAt3m > Lv.pubAt13m && Lv.pubAt13m > 0,
      `the waves are louder at the water, the wind fainter indoors, the tavern louder at its door (${JSON.stringify(Lv)})`);
    check(r.day && r.night && r.evening && r.pub && r.quay && r.dayHeard === 'villageWalk waves wind' && (r.nightHeard || '').replace('pubOutside ', '') === 'waves windNight' && /eveningVillage/.test(r.eveningHeard) && r.wavesQuay > r.wavesStreet * 1.15 && r.pubWind < r.windGain * 0.5 && /pubMusic/.test(r.pubHeard) && r.length > 9,
      `in the game each loop follows that mix and the rest are silent: in the street at 9:00 (${r.dayHeard}), at 23:00 (${r.nightHeard}), at 19:00 (${r.eveningHeard}), on the quay (waves ${r.wavesQuay} against ${r.wavesStreet}), in the pub (${r.pubHeard}; ${r.pubPeople} people)`);
    check(r.looped && r.off, `a loop runs from the end of a pass into the start of the next and all of them stop with the sound switch off (${JSON.stringify({ looped: r.looped, off: r.off })})`);
  }
};
