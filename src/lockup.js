// The lock-up (phase 4, build A, D-140): the Company's old security office in the visitor center. For now it is a dark screen (Matt's card, Dec 25:
// "Dark screen now, real cell in phase 5"): a night of it, or three days for a killing, and for a second theft the thief's mark. Then the door, the
// morning, and one of the watch who lets you out. The words are part 8 of the plan document's "Phase 4 words".
import { clock } from './clock.js';
import { item } from './items.js';
import { LAW_WORDS as W, LAW } from './crimes.js';

/** out: the minute of the day they open the door; least: the fewest hours that count as a night; health: how much of it you wake with at least; line: seconds a line of the dark stays, and for each letter of it; stay: seconds whoever lets you out stands there */
export const LOCKUP = { out: 7 * 60, least: 5, health: 0.7, line: [1.5, 0.045], stay: 9 };

/**
 * player; crimes; watch; hud; talk; dead(id); skip(minutes): the hours go by for everybody; go(area, spawn): to a place; exit: outside the visitor center, { pos, yaw };
 * door: where whoever opens it stands; say(n, text): a line said near you; self(which): something you say to yourself; heard(kind); save(reason); director;
 */
export function makeLockup({ player, crimes, watch, hud, dead, skip, go, exit, door, say, self, heard = () => {}, save = () => {}, director, first }) {
  let skipLine = null;
  const pause = (s) => new Promise((r) => { const t = setTimeout(done, api.quick ? 30 : s * 1000); function done() { clearTimeout(t); skipLine = null; r(); } skipLine = done; });
  const show = async (text) => { api.shown.push(text); hud.dark(text); await pause(LOCKUP.line[0] + String(text).length * LOCKUP.line[1]); };
  const api = {
    LOCKUP, quick: false, shown: [], last: null, get dark() { return !!skipLine; },
    /** A key while a line of it is up: on to the next. */
    next() { skipLine?.(); },
    /** `n`: who brings you in. how: { three, marked, carried, drunk }. drunk: only to sleep it off, so nobody goes through your pack, and nothing you owe is settled by it (part 17, D-159). */
    async in(n, how = {}) {
      const s = crimes.state, list = crimes.wanted(), id = n?.person?.id || null; api.shown = [];
      const kill = how.three || list.some((c) => c.kind === 'kill'), steal = list.some((c) => c.kind === 'steal'), marked = !kill && !s.marked && (how.marked || (steal && s.thefts > 0));
      player.gone = true; player.putAway?.();
      hud.dark('');
      // What was stolen goes back, and after a killing they keep your weapons.
      const sheet = player.sheet, goods = how.drunk ? [] : crimes.goods(sheet); for (const g of goods) sheet.remove(g.key, g.n); if (goods.length) crimes.onTaken?.(goods.map((g) => g.kind)); if (goods.some((g) => g.kind === 'watch_shotgun')) watch.gun?.back(null, true); const taken = !how.drunk && (goods.length > 0 || !!s.took); if (!how.drunk) s.took = false;
      if (kill) for (const key of [...sheet.pack.keys()]) if (['weapon', 'ammo'].includes(item(key).kind)) sheet.remove(key, sheet.stack(key));
      const whose = list.find((c) => c.whose)?.whose || null; if (kill) crimes.addFine(crimes.fineFor(list.length ? list : [{ kind: 'kill' }]), whose, true); else if (!how.drunk) crimes.dropFine();
      watch.served(list, 'served'); api.last = { by: id, kill, marked, taken, carried: !!how.carried, from: clock.total };
      if (marked) {
        const gus = !dead('gus'), M = W.mark, D = W.dark.marked.map((x) => x.text), told = (t) => (gus ? `${first('gus')}: ${t}` : t);
        if (gus) { await show(told(M.before)); await show(D[0]); await show(told(M.during)); await show(D[1]); await show(D[2]); await show(told(M.after)); } else { await show(M.any); for (const t of D) await show(t); }
        s.marked = true; api.onMarked?.();
      }
      for (const L of kill ? W.dark.three : W.dark.night) if (!L.if || (L.if === 'carried' && how.carried) || (L.if === 'taken' && taken)) { await show(L.text); if (L.if === 'carried') await show(W.self.wake); }
      let mins = (LOCKUP.out - clock.minutes + 1440) % 1440; if (mins < LOCKUP.least * 60) mins += 1440; if (kill) mins += 2880; skip(Math.ceil(mins));
      sheet.health = Math.max(sheet.health, Math.round(sheet.maxHealth * LOCKUP.health)); sheet.stamina = sheet.maxStamina; player.puffed = false; heard('door');
      const who = watch.letsOut(n); await go('town', exit); watch.reset(true);
      player.gone = false; const m = who ? director.hold(who, door) : null; if (m) { m.obj.position.set(...door); m.yaw = Math.atan2(exit.pos[0] - door[0], exit.pos[2] - door[2]); m.lampUp = false; if (m.spot) m.spot.yaw = m.yaw; }
      hud.loading(false); api.last.out = who; api.last.to = clock.total;
      await new Promise((r) => setTimeout(r, api.quick ? 30 : 900)); const out = kill ? 'outThree' : 'outNight'; if (m) say(m, watch.line(out, m));
      if (!kill) setTimeout(() => self(marked ? 'marked' : 'night'), api.quick ? 60 : 5200);
      setTimeout(() => { if (who && !watch.busyWith(who)) director.release(who); }, api.quick ? 4000 : LOCKUP.stay * 1000);
      save('after the lock-up'); return api.last;
    },
    LAW,
  };
  return api;
}
