// The crate job at the harbor (phase 1 step 4, D-071 and D-072): the one town job. During her unloading shift you
// ask Junie for work, carry crates one at a time from her stack on the quay up to her father's stall in the square,
// and she owes you a little for each. She pays what she owes whenever you next find her.
//
// It is also the first use of money (Betties). What a full shift pays is the "day's pay" the pamphlets quest is compared with
// (docs/STORY.md, notes for the build). It is asked for, quit and paid in conversation (step 8, D-096: src/talk.js,
// the words in src/data/talk.json) and has its sheet in the handbook (src/quests.js, "Crates for Junie").
import * as THREE from 'three';
import { clock } from './clock.js';

/** What money is called (Matt and the Story chat, Dec 17, D-073): Betties, the old Greater Good Growers loyalty
 *  tokens with Bountiful Betty on the front (docs/STORY.md, Money). One name in one place. */
export const MONEY = { one: 'Betty', many: 'Betties' };
/** An amount in words: "1 Betty", "6 Betties". */
export const cash = (n) => `${n} ${n === 1 ? MONEY.one : MONEY.many}`;

/** pay: for each crate; shift: crates in a full shift (about 10 real minutes of carrying, to be timed on the
 *  Chromebook); stack: where your next crate waits, by Junie's stack on the quay; drop: the middle of the chalk
 *  square by Amos's stall, and how far from it still counts; ask: how close you stand to talk to her. */
export const CRATE_JOB = { giver: 'junie', place: 'town', pay: 2, shift: 20, stack: [1.3, 0.32, 19.7], drop: [9.6, 0, -20.4], dropRadius: 1.5, ask: 2.6, size: 0.5 };
export const DAYS_PAY = CRATE_JOB.pay * CRATE_JOB.shift;

/** The chalk square that shows where the crates go. */
function chalkMark() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(238,232,214,0.85)'; g.lineWidth = 5; g.setLineDash([14, 7]); g.strokeRect(10, 10, 108, 108);
  g.setLineDash([]); g.lineWidth = 4; g.beginPath(); g.moveTo(44, 44); g.lineTo(84, 84); g.moveTo(84, 44); g.lineTo(44, 84); g.stroke();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(CRATE_JOB.dropRadius * 1.7, CRATE_JOB.dropRadius * 1.7),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.x = -Math.PI / 2; m.position.set(CRATE_JOB.drop[0], 0.03, CRATE_JOB.drop[2]); m.userData.backdrop = true; m.name = 'crate job chalk mark';
  return m;
}

/**
 * state: the saved part ({ day, done, owed, on, from }); director: for where Junie is in her day; player;
 * say(text): a line on screen; area(): the loaded place. minds(n): what Junie holds against you, if anything
 * ('killing', 'hated' when the town will not speak to you, or anything else she saw you do: no work, as in step 5).
 * result(how): the work came to an end ('full': the whole shift carried; 'none': taken on and not a crate carried),
 * for what the town makes of it (step 6, D-092).
 */
export function makeJob({ state, director, player, say, area, minds = null, heard = null, result = null, quests = null }) {
  const SHEET = 'crates';
  const sheetLeft = () => quests?.fact(SHEET, 'left', CRATE_JOB.shift - state.done, true);
  let mark = null, count = 0, t = 0;
  const giver = () => director.byId[CRATE_JOB.giver];
  /** True while Junie is at her unloading (the steps of her day where she hauls crates). */
  const shiftOn = () => { const p = giver(), s = p.steps[p.step]; return !!s?.haul && s.place === CRATE_JOB.place; };
  const newDay = () => { if (state.day !== clock.day) { state.day = clock.day; state.done = 0; state.on = false; } };
  const mine = () => area()?.dynamics.filter((d) => d.job) || [];
  const clearMark = () => { mark?.removeFromParent(); mark = null; };
  /** One crate of yours always waits by the stack while the job is on. A new one is put there when you are not
   *  beside it to see it appear (`now`: at once, when you take the job or come back to the town); crates you have
   *  left lying about are taken back, oldest first, so there are never more than three. */
  const restock = (a, now = false) => {
    const [sx, , sz] = CRATE_JOB.stack, loose = mine().filter((d) => !d.delivered);
    const near = (p, r) => Math.hypot(p.x - sx, p.z - sz) < r;
    if (loose.some((d) => near(d.body.translation(), 2.5)) || a.full) return;
    if (!now && near(player.pos, 6)) return;
    const spare = loose.filter((d) => d !== player.held);
    if (spare.length >= 3) a.removeLoose(spare[0]);
    a.crate(`crate-job${count++}`, CRATE_JOB.stack, CRATE_JOB.size, { color: 1 }).job = true;
  };

  const job = {
    state, shiftOn, minds,
    get left() { return CRATE_JOB.shift - state.done; },
    /** What looking at this person offers right now ('' for nothing): the prompt after the E key. */
    promptFor(n) {
      if (!n?.person || n.person.id !== CRATE_JOB.giver || n.state === 'fight' || n.state === 'flee' || n.state === 'down' || n.state === 'dead' || n.state === 'swim') return '';
      if (minds?.(n)) return 'Talk to Junie';                                    // she knows what you did (src/witness.js)
      newDay();
      if (state.owed > 0 && !state.on) return `Collect your pay from Junie (${cash(state.owed)})`;
      if (!state.on && shiftOn() && state.done < CRATE_JOB.shift) return 'Ask Junie for work';
      return 'Talk to Junie';
    },
    /** Whether she has work for you now: her unloading hours, no shift on, some of today's stack left. */
    get open() { newDay(); return !state.on && shiftOn() && state.done < CRATE_JOB.shift; },
    /** The whole stack is carried and she has not yet paid for it. */
    get lastDown() { newDay(); return !state.on && state.owed > 0 && state.done >= CRATE_JOB.shift; },
    /** Take the work on. */
    start() {
      if (!this.open) return false;
      state.on = true; state.from = state.done;
      quests?.start(SHEET, ['rate', 'hours', 'collect']); sheetLeft();
      const a = area(); if (a?.id === CRATE_JOB.place) this.sync(a);
      return true;
    },
    /** She pays what she owes. Returns the amount. */
    pay() {
      const pay = state.owed; if (!pay) return 0;
      state.owed = 0; player.sheet.money += pay; heard?.('coins');
      if (!state.on) quests?.end(SHEET, 'paid', pay);
      return pay;
    },
    /** "I'm done for today": the shift ends with pay for what was carried, and the town thinks a little less of it. */
    quit() {
      if (!state.on) return 0;
      state.on = false; clearMark(); result?.('quit');
      const pay = this.pay();
      if (!pay) quests?.end(SHEET, 'paid', 0);                  // (nothing carried: the sheet closes all the same)
      return pay;
    },
    /** The job's next step with her, done in one go with a line of narration (tests, and nothing else: in play it
     *  is asked and answered in conversation). */
    talk(n) {
      if (!this.promptFor(n)) return false;
      if (minds?.(n)) { say('Junie: “I saw what you did. No work for you here.”'); return true; }
      if (state.owed > 0 && !state.on) { const full = this.lastDown, pay = this.pay(); say(`Junie counts out ${cash(pay)}. “${full ? 'All of them, and none in the harbor. Here.' : 'Half a job, half the pay. Here.'}”`); }
      else if (this.open) { this.start(); say('Junie: “Lift with your legs. I’m not carrying you up there too.”'); }
      else if (state.on) say(`Junie: “${this.left} to go. They don’t get lighter if you look at them.”`);
      else say('Junie has no work for you just now.');
      return true;
    },
    /** A place was loaded (or the job changed): the chalk square and your next crate are there if the job is on. */
    sync(a) {
      clearMark();
      if (!a || a.id !== CRATE_JOB.place) return;
      newDay();
      if (state.on) { mark = chalkMark(); a.group.add(mark); if (shiftOn()) restock(a, true); }
    },
    /** A few times a second. */
    update(dt) {
      if ((t += dt) < 0.3) return; t = 0;
      const a = area(); if (!a) return;
      newDay();
      if (!state.on) { if (mark) clearMark(); return; }
      if (quests && !quests.isOpen(SHEET)) { quests.start(SHEET, ['rate', 'hours', 'collect']); sheetLeft(); }     // (a save from before step 8 with a shift on)
      if (!shiftOn()) {                                           // her shift ended (or she broke off to eat)
        state.on = false; clearMark();
        say(`The unloading has stopped. ${state.owed ? `Junie owes you ${cash(state.owed)}.` : ''}`);
        if (!state.owed) quests?.end(SHEET, 'paid', 0);
        if (state.done === (state.from ?? -1)) result?.('none');      // (you took the work and carried nothing)
        return;
      }
      if (a.id !== CRATE_JOB.place) return;
      if (!mark) this.sync(a);
      // A crate of yours set down in the chalk square is delivered.
      for (const d of mine()) {
        if (d.delivered) continue;
        const p = d.body.translation();
        const inSquare = Math.hypot(p.x - CRATE_JOB.drop[0], p.z - CRATE_JOB.drop[2]) < CRATE_JOB.dropRadius && p.y < 1.6;
        if (inSquare && player.held !== d) {
          d.delivered = true; state.done++; state.owed += CRATE_JOB.pay; sheetLeft();
          const old = mine().filter((x) => x.delivered); if (old.length > 5) a.removeLoose(old[0]);     // Amos takes them in as they pile up
          if (state.done >= CRATE_JOB.shift) { state.on = false; clearMark(); say(`That is the last of them: ${CRATE_JOB.shift} crates. Junie owes you ${cash(state.owed)}.`); result?.('full'); return; }
          say(`Crate ${state.done} of ${CRATE_JOB.shift}. Junie owes you ${cash(state.owed)}.`);
        }
      }
      restock(a);
    },
  };
  return job;
}
