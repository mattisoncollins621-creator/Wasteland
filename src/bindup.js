// Bandaging yourself (phase 4, build 9, D-161; Matt's card, Jan 2: "Bandaging yourself takes time"). Until now a bandage was used up in the Pack and that was that. Now the book
// shuts and your own hands do it, as they do when you eat: round whichever arm or leg of yours is the worst off (your left forearm, if none is), a few seconds of it, sooner with
// more Medicine. The roll is used up when it is on and not before: struck, or with something else to do, you have it still. It shows on your sleeve for the rest of the day.
// Where your hands go is src/body.js (`bindGoals`).
import { clock } from './clock.js';
import { item } from './items.js';
import { PERK } from './perks.js';

/**
 * time    seconds it takes; skill: how many of them go with all of Medicine
 * mends   how much of a hurt limb comes back, with no Medicine and for each point of it; each: how much more it heals for each point
 * low     metres your eyes come down to get at your own leg; look: where your eyes go as you begin (radians: an arm, a leg), and seconds of that
 * stays   game hours it can be seen on you
 */
export const BIND = { time: 4.6, skill: 1.8, mends: [0.5, 0.005], each: 0.01, low: 0.68, look: [-0.42, -1.1, 0.8], stays: 14 };

/** player; body: your own (src/body.js); free(): whether your hands can be used for it now; sound(kind, vol); onChange(): the pack has changed; done(): it is on; random. */
export function makeBind({ player, body, free = () => true, sound = () => {}, onChange = () => {}, done = () => {}, random = Math.random }) {
  let job = null, worn = null; const knows = (k) => player.sheet.perk(k);
  const api = {
    BIND, get job() { return job; }, get share() { return job ? Math.min(1, job.t / job.dur) : 0; },
    seconds() { return (BIND.time - BIND.skill * Math.min(1, player.sheet.skills.medicine / 100)) * (knows('prompt') ? PERK.prompt : 1); },
    /** Which of you it goes on: the worst arm or leg, or your left forearm. */
    limb() { const L = Object.entries(player.sheet.limbs).sort((a, b) => a[1] - b[1])[0]; return L[1] < 0.92 ? L[0] : 'leftArm'; },
    /** Begin. Returns whether you have. */
    start(kind = 'bandage') {
      const S = player.sheet; if (job || !S.count(kind) || !free()) return false; if (player.held && !player.stow()) player.putDown(); const limb = api.limb();
      job = { kind, limb, t: 0, dur: api.seconds(), from: [player.pos.x, player.pos.z], turn: 0 }; player.binding = { limb, leg: /Leg/.test(limb), side: /^left/.test(limb) ? -1 : 1, t: 0, u: 0, dur: job.dur }; sound('bandage', 0.9); return true;
    },
    stop() { if (!job) return; job = null; player.binding = null; if (worn && !worn.on) { worn.wrap?.off(); worn = null; } },
    /** What one does for you, with your Medicine as it is. */
    heals(kind = 'bandage') { const S = player.sheet, it = item(kind); return { health: it.heals * (1 + S.skills.medicine * BIND.each) * (knows('better') ? PERK.better : 1), limbs: knows('never') ? 1 : BIND.mends[0] + S.skills.medicine * BIND.mends[1] }; },
    /** On, and tied. (Also how it is done at once, for whatever has no time for it: the checks.) */
    finish(kind = 'bandage') {
      const S = player.sheet, H = api.heals(kind); if (!S.count(kind)) return false; const kept = knows('waste') && random() < PERK.waste; if (!kept) S.remove(kind, 1); api.last = { kept, ...H };
      S.heal(H.health); S.mendLimbs(H.limbs); S.use('medicine', 'self'); onChange(); done(kind, kept); return true;
    },
    tick(dt) {
      if (worn?.on && clock.total > worn.until) { worn.wrap?.off(); worn = null; }
      if (!job) return; const J = job, X = player.binding, legs = J.limb.endsWith('Leg');
      if (!X || player.blow || player.fistsUp || player.armed || player.held || player.takedown || player.swimming || player.down || player.ladder || player.vaulting || player.dragging || player.gone || player.dodge || !player.grounded || !player.sheet.count(J.kind)) return api.stop();
      if (legs && J.t > 0.5 && Math.hypot(player.pos.x - J.from[0], player.pos.z - J.from[1]) > 0.35) return api.stop();
      J.t += dt; X.t = J.t; X.u = api.share; if (J.t < BIND.look[2]) player.pitch += (BIND.look[legs ? 1 : 0] - player.pitch) * Math.min(1, dt * 6);
      // (The cloth itself, on your sleeve or your pants: a band that grows as the roll goes round.)
      if (J.t > 0.55 && !J.cloth) { J.cloth = true; worn?.wrap?.off(); worn = { wrap: body.bandage?.(J.limb) || null, on: false }; } worn?.wrap?.set?.(0.15 + 0.85 * Math.min(1, (J.t - 0.55) / Math.max(0.3, J.dur - 1)));
      if (J.t < J.dur) return; const kind = J.kind; if (worn) { worn.on = true; worn.until = clock.total + BIND.stays * 60; } job = null; player.binding = null; api.finish(kind);
    },
    /** A bath, a new place to wake up in: it is off. */
    off() { worn?.wrap?.off(); worn = null; }, get worn() { return worn; },
    clear() { job = null; player.binding = null; api.off(); },
  };
  return api;
}
