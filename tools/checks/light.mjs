export default async ({ page2, check }) => {
  // The clock, the light and the lamps (phase 1 step 4, D-071 and D-072): one real hour is one day, the light follows
  // the hour, the night is dim but never black, and the street lamps burn from dusk to dawn.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const c = __wl.clock, out = {}, lum = (hex) => { const k = new __wl.THREE.Color(hex); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
      await __wl.go('town'); __wl.hud.menu(false);
      const heldWas = c.held; c.held = null;
      c.set(8, 1); c.advance(150); out.hour = c.minutes - 480;                     // 150 real seconds
      c.set(23.9, 1); c.advance(60); out.nextDay = c.day; out.label = c.label();
      const L = (h) => { const o = __wl.lightAt(h, {}); const r3 = (n) => Math.round(n * 1000) / 1000; return { sun: r3(o.sunI), sky: r3(lum(o.top)), lamps: o.lamps, night: o.night }; };
      out.noon = L(12); out.midnight = L(0); out.dusk = L(19);
      __wl.timeTo(12, 1); await wait(500); const sl = __wl.area.streetLights;
      out.lampsNoon = { lit: sl.lit, real: sl.lights.filter((l) => l.visible).length };
      __wl.timeTo(23, 1); await wait(700);
      out.lampsNight = { lit: sl.lit, real: sl.lights.filter((l) => l.visible).length, lamps: sl.lights.length, near: Math.min(...sl.lights.map((l) => l.position.distanceTo(__wl.camera.position))) };
      out.hud = document.getElementById('clock')?.textContent;
      // The night is not black: the picture's average brightness, measured from the canvas.
      await wait(400);
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const g = cv.getContext('2d');
      __wl.renderer.render(__wl.area.group.parent, __wl.camera); g.drawImage(__wl.renderer.domElement, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
      out.nightBrightness = Math.round(sum / (d.length / 4));
      __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60);
      __wl.hud.menu(true);
      return out;
    });
    const show = (o) => JSON.stringify(o);
    check(Math.abs(r.hour - 60) < 0.01 && r.nextDay === 2 && /^Day 2 · 0:\d\d$/.test(r.label),
      `the clock: 150 real seconds are one game hour (one real hour a day), and midnight starts the next day (${r.hour} minutes, "${r.label}")`);
    check(r.noon.sun > r.dusk.sun && r.midnight.sun > 0 && r.midnight.sun < r.noon.sun * 0.6 && r.midnight.sky < r.noon.sky * 0.5 && r.midnight.night === 1 && r.noon.night === 0,
      `the light follows the hour: noon is brightest, the night is moonlit and dimmer (noon ${show(r.noon)}, midnight ${show(r.midnight)})`);
    check(r.nightBrightness >= 18 && r.nightBrightness < 120, `at 23:00 the street can still be seen: the picture's average brightness is ${r.nightBrightness} of 255 (18 or more)`);
    check(!r.lampsNoon.lit && r.lampsNoon.real === 0 && r.lampsNight.lit && r.lampsNight.real === 3 && r.noon.lamps === 0 && r.midnight.lamps === 1,
      `the street lamps are out by day and lit at night, with real light from the three nearest (${show(r.lampsNoon)} ${show(r.lampsNight)})`);
    check(/23:0\d/.test(r.hud || ''), `the time of day shows beside your health ("${r.hud}")`);
  }
};
