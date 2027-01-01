export default async ({ page2, check }) => {
  // Waiting and sleeping (step 4): hours pass at once, you mend, people are where their day puts them, and it is
  // saved. A bed with an owner is not yours; the pub's spare bed is.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const P = __wl.player, c = __wl.clock, out = {}, heldWas = c.held;
      const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
      await __wl.go('town'); __wl.hud.menu(false); __wl.timeTo(14, 1);
      P.sheet.health = 40; P.sheet.limbs.leftLeg = 0.2; const limb0 = P.sheet.limbs.leftLeg;
      out.opened = __wl.wait.show('wait'); out.choices = [...document.querySelectorAll('#waitBtns button')].map((b) => b.textContent);
      document.querySelector('#waitBtns button[data-mins="180"]')?.click();
      await wait(1600);
      out.afterWait = { time: c.time(), health: Math.round(P.sheet.health), open: __wl.wait.open };
      // A bed: the pub's spare one is offered, an owned one is not.
      await __wl.go('pub'); await wait(600);
      __wl.hud.menu(false);                                       // (with no mouse to capture, the menu comes back when a panel closes)
      const beds = __wl.area.spots.filter((s) => s.type === 'sleep'); out.beds = beds.map((b) => b.owner || 'free');
      const at = async (b) => {
        P.pos.set(b.approach.x, b.approach.y + 0.92, b.approach.z); P.body.setTranslation(P.pos, true); P.vy = 0;
        P.yaw = Math.atan2(-(b.seat.x - P.pos.x), -(b.seat.z - P.pos.z)); P.pitch = -0.5; P.syncCamera(); await wait(500);
        return { bed: !!P.bedNear(), prompt: prompt() };
      };
      out.owned = await at(beds.find((b) => b.owner)); out.free = await at(beds.find((b) => !b.owner));
      const h0 = P.sheet.health;
      await __wl.passTime(c.until(6), true); await wait(300);
      out.afterSleep = { time: c.time(), day: c.day, health: Math.round(P.sheet.health), healed: P.sheet.health > h0, limb: P.sheet.limbs.leftLeg > limb0 };
      out.saved = __wl.saves.newest()?.data.clock; out.savedAs = __wl.saves.newest()?.meta.reason;
      out.lottie = __wl.director.where('lottie').target;
      out.sleepers = __wl.area.npcs.filter((n) => n.person && n.currentName === 'Lie_Idle').map((n) => n.person.id).sort();
      P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
      __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60); __wl.hud.menu(true);
      return out;
    });
    const show = (o) => JSON.stringify(o);
    check(r.opened && r.choices.length >= 5 && r.afterWait.time === '17:00' && r.afterWait.health > 40 && !r.afterWait.open,
      `waiting (T): three hours pass at once and you mend a little (${show(r.afterWait)}; choices ${r.choices.join(', ')})`);
    check(r.beds.filter((b) => b === 'free').length === 1 && r.owned.bed && /Bed: E sleep/.test(r.owned.prompt) && r.free.bed && /Bed: E sleep/.test(r.free.prompt),
      `somebody's own bed is offered to you too, with nobody in it (D-159), and so is the pub's spare bed, with its prompt (beds ${r.beds.join(', ')}; owned ${show(r.owned)}; free ${show(r.free)})`);
    check(/^6:0\d$/.test(r.afterSleep.time) && r.afterSleep.day === 2 && r.afterSleep.healed && r.afterSleep.limb && r.saved && r.saved.day === 2 && r.savedAs === 'on sleeping' && r.sleepers.join() === 'faye' && r.lottie === 'town:chopping-block',
      `sleeping until 6:00 brings the next morning, heals you and mends a hurt leg, is kept as an autosave, and at 6:00 Faye is still asleep in her bed while Lottie is up and on her way to chop wood (${show(r.afterSleep)}, saved ${show(r.saved)}, asleep ${r.sleepers}, Lottie bound for ${r.lottie})`);
  }
};
