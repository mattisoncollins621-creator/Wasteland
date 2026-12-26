// The crate job at the harbor (phase 1 step 4, D-071 and D-072): the one town job. During her unloading shift you
// ask Junie for work, carry crates one at a time from her stack on the quay up to her father's stall in the square,
// and she owes you a little for each. She pays what she owes whenever you next find her.
//
// It is also the first use of money (Betties). What a full shift pays is the "day's pay" the pamphlets quest is compared with
// (docs/STORY.md, notes for the build). It is asked for, quit and paid in conversation (step 8, D-096: src/talk.js,
// the words in src/data/talk.json) and has its sheet in the handbook (src/quests.js, "Crates for Junie").
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { clock } from './clock.js';
import { texture } from './models/kit.js';

/** What money is called (Matt and the Story chat, Dec 17, D-073): Betties, the old Greater Good Growers loyalty
 *  tokens with Bountiful Betty on the front (docs/STORY.md, Money). One name in one place. */
export const MONEY = { one: 'Betty', many: 'Betties' };
/** An amount in words: "1 Betty", "6 Betties". */
export const cash = (n) => `${n} ${n === 1 ? MONEY.one : MONEY.many}`;

/** pay: for each crate; shift: crates in a full shift (about 10 real minutes of carrying, to be timed on the
 *  Chromebook); stack: where your next crate waits, by Junie's stack on the quay; drop: the middle of the chalk
 *  square by Amos's stall, on the street's side of it where you see it as you come up (Matt, Dec 23; it lay behind the stall),
 *  and how far from it still counts; ask: how close you stand to talk to her. */
export const CRATE_JOB = { giver: 'junie', place: 'town', pay: 2, shift: 20, stack: [1.3, 0.32, 19.7], drop: [7.4, 0, -23.0], dropRadius: 1.5, ask: 2.6, size: 0.5 };
/** The quay, where the crates she wants moved stand: any crate from inside it counts, whoever put it there (Matt, Dec 23:
 *  "No matter how many I carry over Junie ... still says I have 20": only the one crate put out for you used to). A
 *  crate from anywhere else (the street, her father's own stall) does not. [least x, least z, most x, most z]; piles: how
 *  many stand in the square before they are taken in, and from how many metres off you do not see that done. */
export const QUAY_CRATES = { area: [-14, 13.5, 20, 40], piles: 5, unseen: 16 };
const fromQuay = (d) => { const [x0, z0, x1, z1] = QUAY_CRATES.area, f = d.from; return !!d.job || (/^crate/.test(d.id) && !!f && f[0] > x0 && f[0] < x1 && f[1] > z0 && f[1] < z1); };
export const DAYS_PAY = CRATE_JOB.pay * CRATE_JOB.shift;

/** The board by the chalk square: where its stake stands from the middle of it, how high the board's middle is, how it is
 *  turned (toward whoever comes up the street), and its size, in metres. */
const MARK_BOARD = { at: [1.35, -1.35], high: 1.45, turn: -0.35, size: [0.66, 0.5] };
/** The chalk square that shows where the crates go. */
function chalkMark() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // (Gone over several times with a thick lump of chalk, so it shows white from down the street: Matt, Dec 23.)
  g.lineCap = 'round';
  const chalk = (x0, y0, x1, y1, w) => { for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(250,246,234,${0.5 + rnd() * 0.3})`; g.lineWidth = w * (0.35 + rnd() * 0.5); const j = () => (rnd() - 0.5) * w * 0.7; g.beginPath(); g.moveTo(x0 + j(), y0 + j()); g.lineTo(x1 + j(), y1 + j()); g.stroke(); } };
  for (const [a, b, d, e] of [[18, 18, 238, 18], [238, 18, 238, 238], [238, 238, 18, 238], [18, 238, 18, 18]]) chalk(a, b, d, e, 16);
  chalk(82, 82, 174, 174, 15); chalk(174, 82, 82, 174, 15);
  g.fillStyle = 'rgba(245,240,226,0.16)'; g.fillRect(18, 18, 220, 220);
  const size = CRATE_JOB.dropRadius * 1.7, [x, , z] = CRATE_JOB.drop, B = MARK_BOARD;
  // The square on the ground, and the same mark on a board on a stake at its back corner, which is what you see from
  // down the street with crates and people in between. One drawing for both.
  const flat = new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2).translate(0, 0.03, 0), face = new THREE.PlaneGeometry(B.size[0] * 0.92, B.size[1] * 0.92), uv = face.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.27 + uv.getX(k) * 0.46, 0.27 + uv.getY(k) * 0.46);
  face.rotateY(B.turn).translate(B.at[0] + Math.sin(B.turn) * 0.045, B.high, B.at[1] + Math.cos(B.turn) * 0.045);
  const m = new THREE.Mesh(mergeGeometries([flat, face]), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.material.map.anisotropy = 8; m.position.set(x, 0, z); m.userData.backdrop = true; m.name = 'crate job chalk mark';
  const wood = mergeGeometries([new THREE.BoxGeometry(...B.size, 0.03).rotateY(B.turn).translate(B.at[0] + Math.sin(B.turn) * 0.025, B.high, B.at[1] + Math.cos(B.turn) * 0.025), new THREE.BoxGeometry(0.07, B.high + 0.12, 0.05).rotateY(B.turn).translate(B.at[0] - Math.sin(B.turn) * 0.015, (B.high + 0.12) / 2, B.at[1] - Math.cos(B.turn) * 0.015)]);
  const post = new THREE.Mesh(wood, new THREE.MeshLambertMaterial({ color: 0x8d7c66, map: texture('crate_side.jpg') })); post.castShadow = true; post.name = 'crate job board'; m.add(post);
  return m;
}

/**
 * state: the saved part ({ day, done, owed, on, from }); director: for where Junie is in her day; player;
 * say(text): a line on screen; area(): the loaded place. minds(n): what Junie holds against you, if anything
 * ('killing', 'hated' when the town will not speak to you, or anything else she saw you do: no work, as in step 5).
 * result(how): the work came to an end ('full': the whole shift carried; 'none': taken on and not a crate carried),
 * for what the town makes of it (step 6, D-092). tally(crates, paid): how many have counted and what she has paid, for the
 * playtest log (src/questtimer.js).
 */
export function makeJob({ state, director, player, say, area, minds = null, heard = null, result = null, quests = null, tally = null }) {
  const SHEET = 'crates';
  const sheetLeft = () => quests?.fact(SHEET, 'left', CRATE_JOB.shift - state.done, true);
  let mark = null, count = 0, t = 0;
  const giver = () => director.byId[CRATE_JOB.giver];
  /** True while Junie is at her unloading (the steps of her day where she hauls crates). */
  const shiftOn = () => { const p = giver(), s = p.steps[p.step]; return !!s?.haul && s.place === CRATE_JOB.place; };
  const newDay = () => { if (state.day !== clock.day) { state.day = clock.day; state.done = 0; state.on = false; } };
  const mine = () => area()?.dynamics.filter((d) => d.job) || [];
  const carried = () => Math.max(0, state.done - (state.from ?? 0));
  let stake = null;                                               // (what stops you walking through the board's stake)
  const clearMark = () => { if (!mark) return; mark.removeFromParent(); mark.traverse((o) => { o.geometry?.dispose(); }); mark.material.map.dispose(); mark = null; if (stake) { const A = area(); if (A?.world === stake.world) A.world.removeRigidBody(stake.body); stake = null; } };
  const putMark = (a) => {
    mark = chalkMark(); a.group.add(mark); const [x, , z] = CRATE_JOB.drop, B = MARK_BOARD;
    const body = a.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x + B.at[0], 0.8, z + B.at[1])); a.world.createCollider(RAPIER.ColliderDesc.cuboid(0.05, 0.8, 0.05), body); stake = { world: a.world, body };
  };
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
    /** Crates carried for nothing, to work off a fine (src/amends.js), or null: they come before any paid ones, whatever the hour. */
    amends: () => null,
    state, shiftOn, minds, fromQuay,
    get left() { return CRATE_JOB.shift - state.done; },
    /** What looking at this person offers right now ('' for nothing): the prompt after the E key. */
    promptFor(n) {
      if (!n?.person || n.person.id !== CRATE_JOB.giver || n.state === 'fight' || n.state === 'flee' || n.state === 'down' || n.state === 'dead' || n.state === 'swim') return '';
      if (minds?.(n)) return 'Talk to Junie';                                    // she knows what you did (src/witness.js)
      newDay();
      if (state.owed > 0 && !state.on) return `Collect your pay from Junie (${cash(state.owed)})`;
      if (job.open) return 'Ask Junie for work';
      return 'Talk to Junie';
    },
    /** Whether she has work for you now: her unloading hours, no shift on, some of today's stack left. */
    get open() { newDay(); return !state.on && !job.amends() && shiftOn() && state.done < CRATE_JOB.shift; },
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
      state.paid = pay; tally?.(carried(), pay);
      if (!state.on) quests?.end(SHEET, 'paid', pay);
      return pay;
    },
    /** "I'm done for today": the shift ends with pay for what was carried, and the town thinks a little less of it. */
    quit() {
      if (!state.on) return 0;
      state.on = false; clearMark(); result?.('quit');
      const pay = this.pay();
      if (!pay) { tally?.(0, 0); quests?.end(SHEET, 'paid', 0); }                  // (nothing carried: the sheet closes all the same)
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
      if (state.on || job.amends()) { putMark(a); if (shiftOn() || job.amends()) restock(a, true); }
    },
    /** A few times a second. */
    update(dt) {
      if ((t += dt) < 0.3) return; t = 0;
      const a = area(); if (!a) return;
      newDay();
      const owed = !state.on && job.amends(); if (!state.on && !owed) { if (mark) clearMark(); return; }
      if (!owed && quests && !quests.isOpen(SHEET)) { quests.start(SHEET, ['rate', 'hours', 'collect']); sheetLeft(); }     // (a save from before step 8 with a shift on)
      if (!owed && !shiftOn()) {                                           // her shift ended (or she broke off to eat)
        state.on = false; clearMark();
        say(`The unloading has stopped. ${state.owed ? `Junie owes you ${cash(state.owed)}.` : ''}`);
        if (!state.owed) { tally?.(0, 0); quests?.end(SHEET, 'paid', 0); }
        if (state.done === (state.from ?? -1)) result?.('none');      // (you took the work and carried nothing)
        return;
      }
      if (a.id !== CRATE_JOB.place) return;
      if (!mark) this.sync(a);
      // A crate from the quay set down in the chalk square is delivered. (Amos takes them in as they pile up: not while
      // you stand there watching.)
      const [dx, , dz] = CRATE_JOB.drop, old = a.dynamics.filter((d) => d.delivered && d !== player.held && Math.hypot(d.body.translation().x - dx, d.body.translation().z - dz) < 4);
      if (old.length > QUAY_CRATES.piles && Math.hypot(player.pos.x - dx, player.pos.z - dz) > QUAY_CRATES.unseen) a.takeIn(old[0]);
      for (const d of a.dynamics.filter((x) => !x.delivered && fromQuay(x))) {
        const p = d.body.translation();
        const inSquare = Math.hypot(p.x - CRATE_JOB.drop[0], p.z - CRATE_JOB.drop[2]) < CRATE_JOB.dropRadius && p.y < 1.6;
        if (inSquare && player.held !== d) {
          if (owed) { d.delivered = true; if (d.spill !== undefined) d.spill = undefined; owed.one(); if (!job.amends()) return; continue; }
          d.delivered = true; if (d.spill !== undefined) d.spill = undefined; state.done++; state.owed += CRATE_JOB.pay; sheetLeft(); tally?.(carried(), 0);
          if (state.done >= CRATE_JOB.shift) { state.on = false; clearMark(); say(`That is the last of them: ${CRATE_JOB.shift} crates. Junie owes you ${cash(state.owed)}.`); result?.('full'); return; }
          say(`Crate ${state.done} of ${CRATE_JOB.shift}. Junie owes you ${cash(state.owed)}.`);
        }
      }
      restock(a);
    },
  };
  return job;
}
