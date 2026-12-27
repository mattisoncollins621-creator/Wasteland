// The six people's days (phase 1 step 4, D-071): Odessa, Faye, Lottie, Amos, Junie and Eli, hour by hour, as the
// Story tab wrote them (docs/STORY.md, "The six people"). Every step is an action at a real, named spot that one
// person can claim (the towns' are in areas/town.js TOWN_SPOTS; the rooms' are named where they are built).
//
// How it runs. A person is always in one PLACE (the town, the pub, the store, the house) and only one place is
// loaded at a time, so a day is kept in two ways behind one set of numbers:
//   - Out of sight ("the cheap version"): no body at all. A move is a list of legs (to the door, along the street,
//     from the door to the spot), each with a time it should take, and the clock moves the person along them.
//   - In the place you are in: a real body (src/npc.js) walks the leg that is in this place. When it reaches a door
//     it is taken out and the next leg carries on by the clock; when you walk into a place, whoever is on a leg
//     there is put part-way along it, and whoever has arrived is at their spot doing what the step says.
// Where everyone is can be worked out from the time alone (resync), so nothing about it is saved: after loading a
// save, sleeping or waiting, people are simply where their day puts them.
import * as THREE from 'three';
import { clock, DAY_MINUTES, RATE, hours } from './clock.js';
import { TOWN_SPOTS, TOWN_DOORS } from './areas/town.js';
import { NPC } from './npc.js';
import { reserveLook } from './assets.js';

/** walk: metres a second; bend: how much longer a real path is than the straight line; inside: game minutes to
 *  cross a room between its door and any spot in it; soon: a spot is kept free this many minutes before it is due. */
export const ROUTINE = { walk: 1.25, bend: 1.3, inside: { pub: 5, store: 3, 'house-0': 5, hall: 3 }, soon: 40, dwell: 6 };

const SIT_TALK = 'Sitting_Talking_Loop', TALK = 'Idle_Talking_Loop';
/**
 * Each person: who they are, how they look, and their day. `look` is fixed (step 6, D-092). The six are on Jonah's
 * and Wren's bodies, with faces and clothes of their own that nobody else has (build D, D-147; src/base.js TOWN), and so is the watch,
 * in the jacket only they wear (D-149, before stealth: you have to be able to tell them from the rest). `index` is the number their
 * character sheet is worked out from (and their look, before step 6).
 * A step is [time, 'place:spot', options]: from that time they go there and do it until the next step.
 * options: anim (what they do there), carry (a crate in their arms on the way), haul: 'place:spot' (they go back
 * and forth between that spot and this one, carrying a crate this way, for as long as the step lasts).
 */
export const PEOPLE = {
  odessa: { name: 'Odessa Pruitt', index: 104,
    look: { base: true, set: 'f', faceOf: 'odessa', skin: 1, hairStyle: 'highbun', hair: 'grey', glasses: true, top: 'odessa', bottom: 'wool', build: 'slim' },
    steps: [
    ['6:00', 'house-0:kitchen-a', { anim: SIT_TALK }],            // breakfast with Eli
    ['7:00', 'town:pier-boats', { anim: TALK }],                  // her boat crews
    ['9:00', 'town:quay-bench'],                                  // the catch tally
    ['12:00', 'pub:table-a'],
    ['13:00', 'town:stall-talk', { anim: TALK }],
    ['15:00', 'town:betty-bench-a'],                              // watching the recruiter's table
    ['18:30', 'pub:corner-a', { anim: SIT_TALK }],                // arguing with Amos
    ['20:30', 'house-0:kitchen-a'],
    ['22:00', 'house-0:bed-odessa'],
  ] },
  faye: { name: 'Faye Calloway', index: 108,
    look: { base: true, set: 'f', faceOf: 'faye', skin: 1, hairStyle: 'cropped', hair: 'auburn', top: 'recruiter', bottom: 'recruiter', build: 'average' },
    steps: [
    ['6:30', 'pub:stool-end'],                                    // breakfast at the end of the bar
    ['7:30', 'town:faye-visitor', { anim: 'Interact', carry: true }],   // the pamphlet box out, the stack set out
    ['8:00', 'town:faye-chair', { anim: SIT_TALK }],
    ['13:00', 'town:quay-talk', { anim: TALK }],                  // down to the harbor workers
    ['15:00', 'town:faye-chair', { anim: SIT_TALK }],
    ['19:00', 'town:faye-visitor', { anim: 'Interact' }],         // the stack back in the box, the box under the table
    ['19:30', 'pub:fire-a', { anim: SIT_TALK }],                  // tea
    ['21:30', 'pub:bed-faye'],
  ] },
  lottie: { name: 'Lottie Guidry', index: 109,
    look: { base: true, set: 'f', faceOf: 'lottie', skin: 5, hairStyle: 'braids', hair: 'black', top: 'lottie', bottom: 'pressed', build: 'slim' },
    steps: [
    ['6:00', 'town:chopping-block'],                              // firewood
    ['6:45', 'pub:fire', { carry: true }],                        // feeds the fire
    ['7:00', 'pub:bar'],
    ['10:00', 'store:shop-front'],                                // a crate of stock from the store
    ['10:15', 'pub:bar', { carry: true }],
    ['14:00', 'pub:fire-b'],                                      // eats by the fire
    ['15:00', 'pub:bar'],
    ['23:30', 'town:pub-handcart', { carry: true }],              // the empties out
    ['23:45', 'pub:bed-lottie'],
  ] },
  amos: { name: 'Amos Teague', index: 101,
    look: { base: true, set: 'm', faceOf: 'amos', skin: 6, hairStyle: 'curls', hair: 'grey', beard: 'short', beardHair: 'black', brow: 'black', glasses: true, top: 'amos', bottom: 'canvas', build: 'slim' },
    steps: [
    ['6:00', 'store:back-a', { anim: SIT_TALK }],                 // breakfast with Junie
    ['6:30', 'town:amos-stall', { carry: true }],                 // a crate of goods up to his stall
    ['7:00', 'store:counter'],
    ['12:00', 'pub:stool-mid'],
    ['13:00', 'store:counter'],
    ['18:00', 'town:amos-stall'],                                 // fetches the crate back
    ['18:12', 'store:counter', { carry: true }],
    ['18:30', 'pub:corner-b', { anim: SIT_TALK }],                // arguing with Odessa
    ['21:00', 'store:back-a'],                                    // the accounts
    ['22:00', 'store:bed-amos'],
  ] },
  junie: { name: 'Junie Teague', index: 111,
    look: { base: true, set: 'f', faceOf: 'junie', skin: 4, hairStyle: 'bob', hair: 'black', hat: 'beanie', top: 'junie', bottom: 'harbor', build: 'average' },
    steps: [
    ['6:00', 'store:back-b', { anim: SIT_TALK }],
    ['6:45', 'town:quay-stack', { haul: 'town:pier-crates' }],    // crates off the boats onto the stack
    ['11:30', 'town:bollard-seat'],
    ['12:15', 'town:quay-handcart', { haul: 'town:quay-stack' }], // loads the handcart
    ['16:00', 'pub:stool-far', { carry: true }],                  // a crate of fish up to Lottie, then a drink
    ['18:00', 'town:pier-end'],
    ['20:00', 'store:back-b', { anim: SIT_TALK }],
    ['21:30', 'store:bed-junie'],
  ] },
  eli: { name: 'Eli Pruitt', index: 95,
    look: { base: true, set: 'm', faceOf: 'eli', skin: 2, hairStyle: 'bald', hair: 'white', beard: 'whiskers', hat: 'cap', top: 'eli', bottom: 'wool', build: 'slim' },
    steps: [
    ['5:30', 'house-0:kitchen-b'],
    ['7:00', 'town:drying-rack'],                                 // mends nets
    ['11:00', 'town:faye-visitor', { anim: TALK }],               // takes a pamphlet
    ['11:30', 'town:betty-bench-b'],                              // reads it
    ['13:00', 'pub:fire-a'],
    ['14:00', 'town:drying-rack'],
    ['17:30', 'house-0:kitchen-b'],
    ['19:00', 'town:betty-bench-b'],
    ['22:00', 'house-0:bed-eli'],
  ] },
  // The watch (phase 4, build A, D-140): Gus Thibodeaux runs it, and Remy Fontaine and Nola Breaux take their turns, so there is always one of them
  // about and two late at night. `watch`: they carry a club, and a lantern after dark (src/watch.js). They have their own
  // faces and the watch's jacket (D-149; Remy's rust overalls and the shirts under the jackets wait for phase 5). Off duty they are at the visitor center, where the lock-up is ('hall': it has no inside yet).
  gus: { name: 'Gus Thibodeaux', index: 121, watch: true,
    look: { base: true, set: 'm', faceOf: 'gus', skin: 1, hairStyle: 'cropped', hair: 'sandy', beard: 'mustache', hat: 'oilskin', armor: 'watch', top: 'sweater', bottom: 'wool', build: 'heavy' },
    steps: [['0:20', 'town:watch-quay'], ['1:00', 'town:watch-street'], ['1:40', 'town:watch-stalls'], ['2:20', 'town:watch-betty'], ['3:00', 'hall:desk'],
      ['19:30', 'town:watch-hall'], ['20:00', 'town:watch-betty'], ['20:40', 'town:watch-stalls'], ['21:15', 'town:watch-street'], ['21:55', 'town:watch-quay'], ['22:35', 'town:watch-lane'], ['23:05', 'town:watch-street'], ['23:40', 'town:watch-west']] },
  remy: { name: 'Remy Fontaine', index: 127, watch: true,
    look: { base: true, set: 'm', faceOf: 'remy', skin: 4, hairStyle: 'cropped', hair: 'black', beard: 'short', armor: 'watch', top: 'sweater', bottom: 'denim', build: 'average' },
    steps: [['0:00', 'town:watch-hall'], ['0:35', 'town:watch-west'], ['1:15', 'town:watch-hall'], ['2:00', 'town:watch-pier'], ['2:50', 'town:watch-lane'], ['3:30', 'town:watch-street'], ['4:15', 'town:watch-stalls'], ['5:00', 'town:watch-betty'], ['5:45', 'town:watch-quay'], ['6:30', 'hall:bench'],
      ['13:00', 'town:watch-quay'], ['14:00', 'town:watch-pier'], ['15:00', 'town:watch-lane'], ['16:00', 'town:watch-street'], ['17:00', 'town:watch-stalls'], ['18:00', 'town:watch-betty'], ['19:00', 'town:watch-street'], ['19:45', 'hall:bench']] },
  nola: { name: 'Nola Breaux', index: 133, watch: true,
    look: { base: true, set: 'f', faceOf: 'nola', skin: 3, hairStyle: 'knot', hair: 'brown', armor: 'watch', top: 'sweater', bottom: 'patched', build: 'slim' },
    steps: [['0:30', 'hall:cot'], ['6:30', 'town:watch-hall'], ['7:00', 'town:watch-street'], ['7:45', 'town:watch-quay'], ['8:30', 'town:watch-stalls'], ['9:30', 'town:watch-betty'], ['10:15', 'town:watch-street'], ['11:00', 'town:watch-pier'], ['11:45', 'town:watch-stalls'], ['12:30', 'town:watch-west'], ['13:10', 'hall:cot'],
      ['20:15', 'town:watch-west'], ['21:00', 'town:watch-pier'], ['21:40', 'town:watch-lane'], ['22:20', 'town:watch-street'], ['23:00', 'town:watch-betty'], ['23:40', 'town:watch-stalls']] },
};

for (const p of Object.values(PEOPLE)) if (p.look) reserveLook(p.look);
/** What the six, and the watch, wore before they had bodies and faces of their own (build D, D-147; the watch D-149): still nobody's in the crowd, so none of them is taken for one of the six, and nobody else's look changed. */
for (const [outfit, head] of [['council_member', 'silver_bun'], ['recruiter', 'auburn'], ['barkeep', 'braids'], ['trader', 'curly'], ['harbor_hand', 'grey_beanie'], ['fisher', 'elder'], ['dockhand', 'souwester'], ['salvager', 'curly'], ['watchwoman', 'short_dark']]) reserveLook({ outfit, head });
const ref = (r) => { const i = r.indexOf(':'); return { place: r.slice(0, i), spot: r.slice(i + 1) }; };
const townPos = (name) => { const t = TOWN_SPOTS[name]; return t.approach || t.pos; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const streetMinutes = (a, b) => dist(a, b) * ROUTINE.bend / ROUTINE.walk * RATE;

class Person {
  constructor(id, data) {
    this.id = id; this.name = data.name; this.index = data.index; this.look = data.look || null; this.watch = !!data.watch; this.fighter = !!data.watch || !!data.fighter;       // (trained: they turn blows aside, D-136)
    this.errand = null;
    this.base = data.steps.map(([t, r, o = {}]) => ({ t: hours(t) * 60, ...ref(r), ...o, haul: o.haul ? ref(o.haul) : null }));
    this.steps = this.base.map((s) => ({ ...s }));
    this.step = -1; this.legs = []; this.leg = 0; this.legStart = 0; this.npc = null;
  }
  /** The step whose time has come at `m` minutes past midnight (the last one runs on past midnight). */
  stepAt(m) { let i = this.steps.length - 1; for (let k = 0; k < this.steps.length; k++) if (this.steps[k].t <= m) i = k; return i; }
  get arrived() { return this.leg >= this.legs.length; }
  /** The place this person is in right now. */
  /** (On an errand of the game's own, src/watch.js: wherever that has them, until it lets them go.) */
  get place() { return this.errand ? this.errand : this.arrived ? this.steps[this.step].place : this.legs[this.leg].place; }
}

/**
 * The legs of a move from `from` ({ place, spot } or { place, at: [x, y, z] } for someone out on the street) to
 * the step's spot: each { place, from, to, mins } where from and to are { spot } or { door: the other place }.
 */
function route(from, to) {
  const legs = [], inside = (place) => ROUTINE.inside[place] ?? 4;
  if (from.place === to.place) {
    if (from.spot === to.spot) return legs;
    const mins = to.place === 'town' ? streetMinutes(from.at || townPos(from.spot), townPos(to.spot)) : inside(to.place) * 0.6;
    legs.push({ place: to.place, from: from.at ? { at: from.at } : { spot: from.spot }, to: { spot: to.spot }, mins });
    return legs;
  }
  let at = from.at || (from.place === 'town' ? townPos(from.spot) : null);
  if (from.place !== 'town') { legs.push({ place: from.place, from: { spot: from.spot }, to: { door: 'town' }, mins: inside(from.place) }); at = TOWN_DOORS[from.place]; }
  const end = to.place === 'town' ? townPos(to.spot) : TOWN_DOORS[to.place];
  legs.push({ place: 'town', from: from.place === 'town' ? (from.at ? { at: from.at } : { spot: from.spot }) : { door: from.place }, to: to.place === 'town' ? { spot: to.spot } : { door: to.place }, mins: streetMinutes(at, end) });
  if (to.place !== 'town') legs.push({ place: to.place, from: { door: 'town' }, to: { spot: to.spot }, mins: inside(to.place) });
  return legs;
}

export class Director {
  constructor() {
    this.people = Object.entries(PEOPLE).map(([id, d]) => new Person(id, d));
    this.byId = Object.fromEntries(this.people.map((p) => [p.id, p]));
    this.area = null; this.enabled = true; this.synced = false; this.tick = 0;
    this.out = new Set();     // who lies knocked out somewhere: given no other body until they come round (src/bodies.js)
  }

  // --- by the clock alone ---
  /** Put everyone where the time says they are: the step that is due, and how far along its legs they have got. */
  resync() {
    const now = clock.total, m = clock.minutes;
    for (const p of this.people) {
      p.errand = null;
      const i = p.stepAt(m), s = p.steps[i], prev = p.steps[(i + p.steps.length - 1) % p.steps.length];
      let since = m - s.t; if (since < 0) since += DAY_MINUTES;
      p.step = i; p.legs = route({ place: prev.place, spot: prev.spot }, s); p.leg = 0; p.legStart = now - since; p.blocked = null; p.haulAt = 'to'; p.haulT = 0;
      while (p.leg < p.legs.length && now >= p.legStart + p.legs[p.leg].mins) { p.legStart += p.legs[p.leg].mins; p.leg++; }
    }
    this.synced = true;
    if (this.area) { const a = this.area; this.detach(); this.attach(a); }
  }

  /**
   * Habits that have changed (step 8, D-096: what a quest's ending or a death does to someone's day). `list` is
   * every change that holds now; each names `who` and the step that starts `at` a time of the day as the Story tab
   * wrote it ('15:00'), and gives it a new place (`to`: 'place:spot', with `anim`, `carry`), a new time (`time`),
   * or drops it (`drop`); `add: [time, 'place:spot', options]` is a step of its own. Everyone's day is put back
   * as written first, so the list can be worked out afresh from what the save says. Returns whether anything is
   * different from before.
   */
  vary(list = []) {
    const key = JSON.stringify(list);
    if (key === this.varied) return false;
    this.varied = key;
    for (const p of this.people) p.steps = p.base.map((s) => ({ ...s }));
    for (const c of list) {
      const p = this.byId[c.who]; if (!p) continue;
      if (c.add) { const [t, r, o = {}] = c.add; p.steps.push({ t: hours(t) * 60, ...ref(r), ...o, haul: o.haul ? ref(o.haul) : null }); continue; }
      const at = hours(c.at) * 60, i = p.steps.findIndex((s) => Math.abs(s.t - at) < 0.01); if (i < 0) continue;
      if (c.drop) { p.steps.splice(i, 1); continue; }
      const s = p.steps[i];
      if (c.to) { Object.assign(s, ref(c.to)); s.anim = c.anim; s.carry = !!c.carry; s.haul = null; }
      if (c.time) s.t = hours(c.time) * 60;
    }
    for (const p of this.people) { p.steps.sort((a, b) => a.t - b.t); p.step = -1; }
    this.synced = false;
    if (this.area && this.enabled) this.resync();
    return true;
  }

  /** Where a person is, in words a test can check. */
  where(id) {
    const p = this.byId[id], s = p.steps[p.step];
    return { place: p.place, step: p.step, spot: s.spot, target: `${s.place}:${s.spot}`, arrived: p.arrived, leg: p.leg, legs: p.legs.length, live: !!p.npc, state: p.npc?.state ?? null, at: p.npc ? p.npc.spot?.name ?? null : null };
  }

  // --- in the place that is loaded ---
  /** The loaded place changed: give a body to everyone who is in it. */
  attach(area) {
    this.area = area;
    if (!this.enabled) return;
    if (!this.synced) { this.area = null; this.resync(); this.area = area; }
    for (const p of this.people) if (p.place === area.id && !p.errand) this.embody(p);
    this.reserve();
  }
  /** The place is about to be thrown away (its people with it). */
  detach() {
    if (this.area) for (const p of this.people) if (p.npc) { const n = p.npc; p.npc = null; n.onArrive = n.onFree = null; if (!n.gone) this.area.removeNpc(n); }
    this.area = null;
  }
  setEnabled(on) { if (on === this.enabled) return; const a = this.area; this.detach(); this.enabled = on; if (a) this.attach(a); }

  pos(leg, end) {
    const a = this.area, e = leg[end];
    if (e.at) return e.at;
    if (e.spot) { const s = a.named[e.spot]; return s ? [s.approach.x, s.approach.y, s.approach.z] : a.spawn.pos; }
    return a.id === 'town' ? TOWN_DOORS[e.door] : [a.spawn.pos[0], a.spawn.pos[1], a.spawn.pos[2] + 0.15];
  }

  /** Give `p` a body in the loaded place: at their spot if they have arrived, or part-way along their leg. */
  embody(p) {
    if (this.dead?.has(p.id)) return;                                           // killed (src/witness.js): their day is over for good
    if (this.out?.has(p.id)) return;                                            // lying knocked out somewhere (src/bodies.js): they are where they lie
    const a = this.area, s = p.steps[p.step];
    if (p.arrived) {
      const spot = a.named[s.spot];
      const free = spot && (!spot.claimedBy || !spot.claimedBy.person && spot.claimedBy !== a.hero);
      if (free && spot.claimedBy) a.removeNpc(spot.claimedBy);                   // someone ordinary was put there on loading: they give it up
      p.npc = new NPC(p.index, a, { person: p, startSpot: free ? spot : null, at: free ? null : this.pos({ to: { spot: s.spot } }, 'to') });
      p.npc.actAnim = s.anim || null;
      if (free) { p.npc.actAnim = s.anim || null; if (s.anim && spot.type !== 'sleep') p.npc.play(s.anim, { fade: 0 }); } else p.blocked = spot || null;
    } else {
      const leg = p.legs[p.leg], f = Math.min(1, Math.max(0, (clock.total - p.legStart) / Math.max(0.01, leg.mins)));
      const A = this.pos(leg, 'from'), B = this.pos(leg, 'to');
      p.npc = new NPC(p.index, a, { person: p, at: [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f] });
    }
    a.npcs.push(p.npc);
    p.npc.onArrive = (spot) => this.arrived(p, spot);
    p.npc.onFree = () => this.command(p);                       // after a fight: back to the day
    if (!p.arrived) this.command(p, true);
  }

  /** A body that was made for `p` elsewhere (they lay knocked out, src/bodies.js, and have come round in the place
   *  their day has them in): it is theirs from here on. */
  adopt(p, n) {
    if (p.npc && p.npc !== n) return false;
    p.npc = n; n.onArrive = (spot) => this.arrived(p, spot); n.onFree = () => this.command(p);
    return true;
  }

  /** now: they have just come in here (at a door, or part-way along), with whatever they carry in their arms already.
   *  Send `p`'s body towards the end of the leg they are on (or to their spot, if they have arrived). */
  command(p, now = false) {
    const a = this.area, n = p.npc, s = p.steps[p.step];
    if (!n || !a || n.left) return;
    p.blocked = null;
    const leg = p.arrived ? null : p.legs[p.leg];
    if (leg && leg.place !== a.id) return;
    if (leg && leg.to.door) { n.sendTo(NPC.point(this.pos(leg, 'to'), 'exit'), { carry: !!s.carry && !s.haul, now, sure: s.sure }); return; }
    const name = leg ? leg.to.spot : (s.haul && p.haulAt === 'from' ? s.haul.spot : s.spot), spot = a.named[name];
    if (!spot) { console.warn(`Routine: no spot named ${name} in ${a.id} (${p.name})`); return; }
    const carry = s.haul ? p.haulAt === 'to' && n.state !== 'act' || (p.haulAt === 'to' && !!p.hauling) : !!s.carry;
    if (n.spot === spot && n.state === 'act') { n.actAnim = s.anim || null; if (s.anim) n.play(s.anim); return; }
    if (spot.claimedBy && spot.claimedBy !== n) {
      // Someone is in it (you, perhaps): wait beside it until it is free.
      p.blocked = spot;
      if (!(n.spot?.temp && n.spot.for === spot)) { const w = NPC.point(spot.approach); w.for = spot; n.sendTo(w); }
      return;
    }
    n.sendTo(spot, { anim: s.haul && name !== s.spot ? null : s.anim || null, carry, now, sure: s.sure });
  }

  /** Where the door of a place is, on the street. */
  doorOf(place) { return TOWN_DOORS[place]; }
  /** The watch has something for them to do (src/watch.js): their day waits. With no body in this place they are given one, at `at` ([x, y, z]: a door).
   *  Returns their body, or null if there is nobody to send. */
  hold(id, at = null) {
    const p = this.byId[id], a = this.area; if (!p || !a || !this.enabled || this.dead?.has(id) || this.out?.has(id)) return null;
    if (!p.npc && !at) return null; p.errand = a.id; p.blocked = null;
    if (!p.npc) { p.npc = new NPC(p.index, a, { person: p, at }); a.npcs.push(p.npc); }
    p.npc.onArrive = null; p.npc.onFree = null; return p.npc;
  }
  /** And back to their day, from where they stand. */
  release(id) {
    const p = this.byId[id], a = this.area; if (!p?.errand) return; const at = p.npc && !p.npc.gone ? p.npc.obj.position : null; p.errand = null;
    const from = at && a ? { place: a.id, spot: null, at: a.id === 'town' ? [at.x, at.y, at.z] : null } : { place: 'town', spot: null, at: TOWN_DOORS.hall };
    p.step = p.stepAt(clock.minutes); p.legs = route(from, p.steps[p.step]); p.leg = 0; p.legStart = clock.total; p.haulAt = 'to'; p.haulT = 0;
    if (p.npc && !p.npc.gone) { p.npc.onArrive = (spot) => this.arrived(p, spot); p.npc.onFree = () => this.command(p); this.command(p); }
  }

  /** `p`'s body reached where it was sent. */
  arrived(p, spot) {
    const s = p.steps[p.step];
    if (spot.type === 'exit') { p.npc.onArrive = null; p.npc = null; if (!p.arrived) { p.leg++; p.legStart = clock.total; } return; }
    if (spot.temp) return;                                      // waiting beside a taken spot
    if (!p.arrived && p.legs[p.leg].to.spot === spot.name) { p.leg = p.legs.length; }
    p.haulT = 0;
  }

  /** A few times a second. */
  update() {
    if (!this.enabled) return;
    if (!this.synced) this.resync();
    const now = clock.total, m = clock.minutes, a = this.area;
    for (const p of this.people) {
      if (p.errand) continue;
      const i = p.stepAt(m);
      if (i !== p.step) {
        // The next step is due: a new move from wherever they are now.
        const was = p.steps[p.step], leg = p.arrived ? null : p.legs[p.leg];
        const n = p.npc, here = n ? [n.obj.position.x, n.obj.position.y, n.obj.position.z] : null;
        const from = leg ? { place: leg.place, spot: leg.to.spot ?? null, at: leg.place === 'town' ? here || (leg.to.spot ? townPos(leg.to.spot) : TOWN_DOORS[leg.to.door]) : null }
          : { place: was.place, spot: was.haul && p.haulAt === 'from' ? was.haul.spot : was.spot };
        if (from.place !== 'town' && !from.spot) from.spot = was.spot;
        p.step = i; p.legs = route(from, p.steps[i]); p.leg = 0; p.legStart = now; p.haulAt = 'to'; p.haulT = 0;
        if (n) this.command(p);
      }
      if (!p.arrived) {
        const leg = p.legs[p.leg];
        if (p.npc) { /* the body is walking it: arrived() moves things on */ }
        else if (a && leg.place === a.id) this.embody(p);
        else if (now >= p.legStart + leg.mins) { p.legStart += leg.mins; p.leg++; if (a && !p.arrived && p.legs[p.leg].place === a.id) { p.legStart = now; this.embody(p); } else if (a && p.arrived && p.place === a.id) this.embody(p); }
      } else if (p.npc) {
        const s = p.steps[p.step], n = p.npc;
        if (p.blocked && !p.blocked.claimedBy) this.command(p);
        // Hauling: back and forth between the two spots, a crate in the arms one way.
        if (s.haul && s.place === a?.id && n.state === 'act' && !n.spot?.temp) {
          if (!p.haulT) p.haulT = performance.now() + ROUTINE.dwell * 1000 * (0.8 + Math.random() * 0.5);     // a moment at each end
          else if (performance.now() > p.haulT) {
            const to = p.haulAt === 'to' ? 'from' : 'to', spot = a.named[to === 'to' ? s.spot : s.haul.spot];
            // (Nothing to take, or nowhere to put it, D-122: a while longer here.)
            if (to === 'to' && (!a.errands.top(n.spot) || !a.errands.free(spot))) p.haulT = performance.now() + 3000;
            else if (spot && (!spot.claimedBy || spot.claimedBy === n)) { p.haulT = 0; p.haulAt = to; n.sendTo(spot, { anim: null, carry: to === 'to' }); }
          }
        }
      }
    }
    if (a && this.tick++ % 4 === 0) this.reserve();
  }

  /** How many crates should be standing at a place now (D-122; src/work.js Errands): one where somebody will fetch one
   *  in the next three hours, one where somebody has brought one (it is put away after a few), and some at both ends
   *  of Junie's hauling. */
  crateAt(place, name, m = clock.minutes) {
    let n = 0;
    for (const p of this.people) {
      if (this.dead?.has(p.id) || this.out?.has(p.id)) continue;
      const is = (r) => r && r.place === place && r.spot === name, on = p.stepAt(m);
      p.steps.forEach((s, i) => {
        if (s.haul) { if (is(s.haul)) n = Math.max(n, on === i ? 4 : 2); if (is(s)) n = Math.max(n, 1); return; }
        if (!s.carry) return;
        const due = (s.t - m + DAY_MINUTES) % DAY_MINUTES, since = (m - s.t + DAY_MINUTES) % DAY_MINUTES;
        if ((due < 180 || since < 15) && is(p.steps[(i + p.steps.length - 1) % p.steps.length])) n++;
        if (since >= 30 && since < 240 && is(s)) n++;
      });
    }
    return n;
  }

  /** Keep the spots the six are in, or will need soon, free of everyone else (who move on if they are in one). */
  reserve(a = this.area) {
    if (!a || !this.enabled) return;
    if (!this.synced) this.resync();
    for (const s of Object.values(a.named)) s.reserved = null;
    const m = clock.minutes;
    const hold = (p, st) => { for (const r of [st, st.haul]) if (r && r.place === a.id && a.named[r.spot]) a.named[r.spot].reserved = p.id; };
    for (const p of this.people) {
      hold(p, p.steps[p.step]);
      const nx = p.steps[(p.step + 1) % p.steps.length]; let due = nx.t - m; if (due < 0) due += DAY_MINUTES;
      if (due < ROUTINE.soon) hold(p, nx);
    }
    for (const s of Object.values(a.named)) {
      const c = s.claimedBy;
      if (s.reserved && c && c !== a.hero && !c.person && c.state === 'act') c.timer = 0;       // an ordinary sitter gets up and goes
    }
  }
}
