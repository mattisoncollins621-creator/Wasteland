// Working off a fine (phase 4, build A, D-140): crates carried from the docks to the chalk square, or nets mended on the beach, for nothing. It has a sheet in
// the handbook like any other work. Leave it for two days and the fine is owed again. The words are part 8 of the plan document's "Phase 4 words".
import * as THREE from 'three';
import { clock } from './clock.js';
import { makeNetHeap } from './models/market.js';

/** crate, net: what each takes off a fine, and the least and most of them; mend: seconds a net takes, holding E, and the minutes that go by with it; idle: game days without any of it done until it is over; near: metres from the net. */
export const AMENDS = { crate: 2, crates: [4, 30], net: 5, nets: [2, 12], mend: 8, minutes: 12, idle: 2, near: 1.9 };
const SHEET = (kind) => 'amends-' + kind, clamp = (n, [a, b]) => Math.max(a, Math.min(b, n));

/** crimes; quests; player; area(); at: where the net is spread on the beach, [x, y, z], and how it is turned; nameOf(key); heard(kind): a sound. */
export function makeAmends({ crimes, quests, player, area, at, turn = 0, nameOf, heard = () => {}, pass = () => {} }) {
  const S = () => crimes.state; let net = null, mending = null;
  const api = {
    AMENDS, get state() { return S().amends || null; }, get kind() { return S().amends?.kind || null; }, get open() { return !!S().amends; }, get mending() { return mending; },
    /** Taken on, in place of the fine. */
    start(kind) {
      const f = crimes.dropFine(); if (!f) return false; const of = clamp(Math.ceil(f.n / (kind === 'crates' ? AMENDS.crate : AMENDS.net)), AMENDS[kind]), name = f.whose ? nameOf(f.whose) : null;
      S().amends = { kind, fine: f.n, whose: f.whose, of, done: 0, t: clock.total };
      quests.start(SHEET(kind)); quests.vary(SHEET(kind), { goal: of }); quests.fact(SHEET(kind), name ? 'who' : f.whose ? 'whoAny' : 'whoNone', name, true); quests.fact(SHEET(kind), 'left', of, true); return true;
    },
    /** One more done (a crate set down in the square, a net mended). */
    one() { const a = S().amends; if (!a) return; a.done++; a.t = clock.total; if (a.done >= a.of) { S().amends = null; quests.end(SHEET(a.kind), 'done'); mending = null; heard('page'); } else quests.fact(SHEET(a.kind), 'left', a.of - a.done, true); },
    /** Nothing done for two days: it is over, and the fine is back. */
    late() { const a = S().amends; if (!a || clock.total - a.t < AMENDS.idle * 1440) return false; S().amends = null; mending = null; S().fine = { n: Math.max(1, Math.round(a.fine * (1 - a.done / a.of))), whose: a.whose, t: clock.total, asks: 0, last: clock.total - 700 }; quests.end(SHEET(a.kind), 'quit'); return true; },
    /** The net you could mend from here, if that is the work. */
    near() { return api.kind === 'nets' && area()?.id === 'town' && !player.held && !player.down && !player.swimming && Math.hypot(player.pos.x - at[0], player.pos.z - at[2]) < AMENDS.near; },
    /** E held down at it, and let go. */
    begin() { if (!api.near() || mending) return false; mending = { t: 0 }; if (!player.crouched) player.crouch?.(); player.mending = { u: 0, at: new THREE.Vector3(at[0], at[1] + 0.3, at[2]) }; heard('bandage'); return true; },
    stop() { if (!mending) return; mending = null; player.mending = null; if (net) net.scale.y = 0.16; },
    get share() { return mending ? Math.min(1, mending.t / AMENDS.mend) : 0; },
    tick(dt) {
      const a = area(), want = api.kind === 'nets' && a?.id === 'town';
      if (net && (!want || net.parent !== a.group)) { net.traverse((m) => m.geometry?.dispose()); net.removeFromParent(); net = null; }
      if (want && !net) { net = makeNetHeap(1); net.position.set(...at); net.rotation.y = turn; net.scale.y = 0.16; a.group.add(net); }
      if (!mending) return; if (!api.near()) return api.stop();
      mending.t += dt; player.mending.u = mending.t; if (net) net.scale.y += (0.85 - net.scale.y) * Math.min(1, dt * 4);
      if (mending.t >= AMENDS.mend) { mending.t = 0; heard('bandage'); pass(AMENDS.minutes); api.one(); if (!S().amends) player.mending = null; }
    },
  };
  return api;
}
