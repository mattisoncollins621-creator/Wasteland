// The drifter's gun on you, before he has used it (phase 4, build 6's second half, D-156). Give him a reason (take something of his and will not answer for it, keep a weapon out in
// his camp) and his gun comes up, and he says so: "That's far enough. Hands." It can be talked down, paid off or scared off, each once; walk away from it, or fail, and he
// shoots. Hurt him first and there is none of this. He says it once in a quarrel (NPC.gunman.hands), which is over in a game day (main.js, drifterCross).
// The words are part 3 of the plan document's "Phase 4 words" (src/data/trade.json, "drifter.hands").
import { PERK } from './perks.js';
import { cash } from './job.js';
import WORDS from './data/trade.json';

/**
 * near    metres at which he says it to your face; calls: at which he calls it out, further off; after: seconds his gun has been up by then
 * speech, strength: how hard he is to talk down, and to scare off
 * pay     Betties, and for each Betty that something you took of his is worth
 * shoots  seconds from "no" to the first shot; away: game hours he is gone, if he was scared off
 */
export const HOLDUP = { near: 12.5, calls: 24, after: 0.7, speech: 24, strength: 45, pay: [25, 2], shoots: 0.9, away: 4 };
const W = WORDS.drifter.hands, you = (t) => t.replaceAll('at the player', 'at you').replaceAll('behind them', 'behind you');

/** player; talk; ready(): whether a conversation can open now; say(n, line): said in passing; heard(kind): a sound; settle(n): his quarrel with you is over; leaves(n): he goes. */
export function makeHoldup({ player, talk, ready, say, heard = () => {}, settle = () => {}, leaves = () => {} }) {
  let owed = 0, called = null;
  const shoots = (n) => { const G = n.gunman; G.hands = false; if (!n.holdsUp) return; G.phase = 'aim'; G.t = HOLDUP.shoots; G.fired = false; G.sure = true; player.onAimedAt?.(n, G.t); api.last = 'shoots'; };
  // (The gun goes down as he says it, and he goes back to what he was doing once you have done talking.)
  const over = (n, how, text, then = () => {}) => { settle(n); owed = 0; api.last = how; n.gunman.phase = 'eased'; n.show?.step('down'); n.play('Idle_Loop'); return { say: you(text), last: true, left: [() => { n.standDown(); then(); }] }; };
  const api = {
    HOLDUP, last: null, get price() { return HOLDUP.pay[0] + Math.round(owed * HOLDUP.pay[1]); },
    /** He has a reason. worth: of what you took, if it was that. */
    cross(n, worth = 0) { owed = worth; called = null; n.alarm(player, 'hold'); },
    node(n, say = W.say, talked = false) {
      const p = api.price, replies = [];
      if (!talked) replies.push({ you: W.speech[0], check: { skill: 'speech', hard: HOLDUP.speech }, passGo: () => over(n, 'talked', W.speech[1]), failGo: () => api.node(n, W.speech[2], true) });
      if (player.sheet.money >= p) replies.push({ you: W.pay[0], tag: cash(p), goto: () => { player.sheet.money -= p; if (n.sheet) n.sheet.money = (n.sheet.money || 0) + p; heard('coins'); return over(n, 'paid', W.pay[1]); } });
      replies.push({ you: W.strength[0], check: { skill: 'strength', hard: HOLDUP.strength - (player.sheet.perk('wise') ? PERK.wise.easier : 0) }, passGo: () => over(n, 'scared', W.strength[1], () => leaves(n)), failGo: () => ({ say: W.strength[2], last: true, left: [() => shoots(n)] }) });
      return { say, replies, left: [() => shoots(n)] };
    },
    /** A few times a second. n: the drifter, if he is here. */
    tick(n) {
      if (talk.open) return; if (n?.state === 'gun' && n.gunman.phase === 'eased') { n.standDown(); return; } if (!n?.holdsUp) { called = null; return; }
      const G = n.gunman, p = n.obj.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (G.held < HOLDUP.after || !G.sees) return;
      if (d <= HOLDUP.near && ready()) { talk.start(n, api.node(n)); return; }
      if (d > HOLDUP.near && d < HOLDUP.calls && called !== n) { called = n; say(n, W.say); }
    },
  };
  return api;
}
