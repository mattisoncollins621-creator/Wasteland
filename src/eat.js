// Eating and drinking (phase 4, build 6, D-155). Using food out of the Pack shuts the book, and you eat it with your own hands: a loaf or a fish in both, a pie out of its
// tin with a spoon, a beer once the cork is out. Each bite takes a piece out of it and gives back a third of what it is worth to you; stop, and the rest of the bites are
// lost with it. What it does for your hunger, and food that has gone bad, is src/condition.js (D-159). A bowl of stew is set down on Lottie's bar, and eaten there.
// Where the hands go is src/body.js (`eatGoals`); the food, with its bites out of it, is src/models/food.js.
import { item, kindOfKey } from './items.js';

/**
 * how      'bite' in both hands, 'spoon' out of what holds it, 'drink'
 * first    seconds before the first bite (the cork, the spoon); each: seconds from one bite to the next; at: how far into that the mouth is on it (0..1); last: after the last
 * look     where your eyes go as you begin (radians; after that they are your own)
 * stew     what a whole bowl gives back; bar: metres you can move from it before it is left where it is
 */
export const EAT = {
  how: { loaf: 'bite', fresh_fish: 'bite', salted_fish: 'bite', smoked_fish: 'bite', eel_pie: 'spoon', beer: 'drink', stew: 'spoon' },
  first: { bite: 0.35, spoon: 0.45, drink: 0.95 }, each: { bite: 1.75, spoon: 1.55, drink: 1.7 }, at: { bite: 0.4, spoon: 0.55, drink: 0.45 }, last: 0.45, bites: 3, stew: 15, bar: 0.8, look: { bite: -0.2, spoon: -0.3, drink: 0.04 },
};

/** player; free(): whether your hands can be used for it now; sound(kind, vol); onChange(): the pack has changed; done(kind, bites). */
export function makeEat({ player, free = () => true, sound = () => {}, onChange = () => {}, done = () => {}, bit = () => {}, bad = () => false }) {
  let job = null;
  const api = {
    EAT, get job() { return job; },
    /** Eat one of this line of the Pack. at: { x, y, z } where a bowl stands (a bowl of stew, on the bar). Returns whether you have begun. */
    start(key, at = null) {
      const kind = kindOfKey(key), how = EAT.how[kind], S = player.sheet; if (job || !how || !free()) return false;
      if (!at) { if (!S.stack(key) || !item(key).eats) return false; if (player.held && !player.stow()) player.putDown(); S.remove(key, 1); onChange(); }
      job = { key, kind, how, at, t: 0, bites: 0, heals: at ? EAT.stew : item(key).eats, from: [player.pos.x, player.pos.z] };
      player.eating = { kind, how, at, t: 0, bites: 0, u: 0, on: 0, open: how !== 'drink', cork: 0 }; return true;
    },
    stop() { if (!job) return; const J = job; job = null; player.eating = null; if (J.kind === 'beer' && !J.at) player.sheet.add('bottle', 1); onChange(); done(J.kind, J.bites, J.key); },
    tick(dt) {
      if (!job) return; const J = job, X = player.eating; if (!X || player.blow || player.fistsUp || player.armed || player.held || player.takedown || player.swimming || player.down || player.ladder || player.dragging || player.gone || (J.at && Math.hypot(player.pos.x - J.from[0], player.pos.z - J.from[1]) > EAT.bar)) return api.stop();
      J.t += dt; if (J.t < 0.6 && !J.at) player.pitch += (EAT.look[J.how] - player.pitch) * Math.min(1, dt * 6); const how = J.how, first = EAT.first[how], each = EAT.each[how]; X.t = J.t;
      if (how === 'drink') { X.cork = Math.min(1, J.t / (first * 0.7)); if (!X.open && J.t > first * 0.62 - 0.2 && !X.pulled) { X.pulled = true; sound('cork', 0.8); } if (!X.open && J.t > first * 0.62) X.open = true; }
      const v = (J.t - first) / each, i = Math.floor(v), u = v - i; X.n = v < 0 ? 0 : i; X.u = v < 0 ? 0 : i >= EAT.bites ? 0 : u;
      // (Out of view and back: `on` is how far it is up in front of you.)
      const end = first + each * EAT.bites; X.on = Math.min(1, J.t / 0.4) * (1 - Math.min(1, Math.max(0, (J.t - end) / EAT.last)));
      if (J.bites < EAT.bites && v >= J.bites + EAT.at[how]) { J.bites++; X.bites = J.bites; if (!bad(J.key)) player.sheet.heal(J.heals / EAT.bites); bit(J.key, 1 / EAT.bites, EAT.bites - J.bites); sound(how === 'drink' ? 'drink' : how === 'spoon' ? 'chew' : 'eat', 0.75); player.sheet.use('survival', 'bite'); }
      if (J.t >= end + EAT.last) api.stop();
    },
    clear() { job = null; player.eating = null; },
  };
  return api;
}
