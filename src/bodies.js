// Bodies that stay (phase 4, build 1, D-119): the dead and the knocked out are kept where they lie, in the place you
// leave and in the save; what is in their pockets is theirs until it is taken; a body in town is collected by the
// Mouton sisters once someone has found it; one nobody finds stays; one outside town is gone after a few days.
//
// Matt's cards (Dec 21): bodies stay; the knocked out and the dog are remembered across doors and saves; looting the
// dead and the knocked out, "what they really own", free from enemies and theft under step 6's rule if seen; in town
// "a collector with the handcart takes the dead to a stand-in spot" (the ice house is phase 5); and, in the build
// chat: "Stays until someone finds it", "About 2 minutes" knocked out, a body dragged through a door "comes with you".
// The Story lock's "Lore: the dead, and what people carry" (Dec 21): the Mouton sisters, Tide-sworn, bring their
// handcart, wash and wrap the body and take it to the ice house, "quietly and at any hour"; what the named people
// carry is its table, as written. The watch looking first waits for crime and law (there is no watch yet).
//
// Kept in the save, with the memories (save.memory, src/witness.js: who is dead for good is there too, and a check
// that puts the memories back puts the bodies back with them):
//   memory.lying[place] = [{ who, dead, at, up, p, yaw, pose, cut, found, call, wild, hid, left, pool, sea }]   (see `note`)
//   memory.creatures[place] = [{ kind, health, dead, at, p, yaw, pose }]
//   memory.pockets[who] = { gone: [kinds taken for good], robbed: the day their Betties were taken }
//   memory.out = [numbers of ordinary townsfolk who lie knocked out somewhere: nobody else is put in their place]
import { keepLook } from './assets.js';
import { marksOf, putMarks } from './blood.js';
import * as THREE from 'three';
import { NPC, GUNMAN } from './npc.js';
import { clock, DAY_MINUTES } from './clock.js';
import { SENSES, light } from './senses.js';
import { groupOf, groupOfId } from './standing.js';
import { TOWN_ID, kindOfKey, item, stackKey } from './items.js';
import { PEOPLE } from './routines.js';
import { Collection } from './sisters.js';

/**
 * reach      metres from your eyes within which a body can be searched or taken hold of, and how far off the line
 *            you look along its hips, chest or head may be
 * seen       the share of the day's seeing distance at which someone lying on the ground is seen by a passer-by
 * grass      times that, for one lying in tall grass; lamp: how well a lantern in their hand shows one right beside them, less the further off it is
 * call       game minutes between a body being found and the sisters setting out (Matt's reading: "within about
 *            two game hours", at any hour)
 * away       game minutes within which a body lying in plain view is found while you are somewhere else
 * hidFrom    a body is hidden when nowhere people stand, sit or work within this many metres has a line to it
 * clear      game days before a body nobody collects is gone: one outside town, or one in the sea (in town, one
 *            nobody has found stays until someone does: Matt's card)
 * unseen     metres off (or out of your view) a body must be to be cleared away
 * wild       metres from anywhere people stand, sit or work beyond which a body is "outside town"
 * purse      game days before someone robbed has Betties again (what else was taken is gone for good)
 * few        an ordinary townsperson carries 0 to this many Betties ("Betties are scarce, so purses are small")
 */
export const BODIES = { reach: [2.4, 0.55, 1.35], seen: 0.5, grass: 0.22, lamp: 0.8, call: [40, 110], away: 180, hidFrom: 14, clear: 3, unseen: 30, wild: 18, purse: 3, few: 4 };

/** What the named people carry (the Story lock's table, Dec 21: Betties, keys, tools and goods, one personal thing).
 *  Only those who are in the test settlement have bodies to carry it; the rest are here for when they are built.
 *  Story items are never carried (Matt): they are hidden in places until their part comes. */
export const POCKETS = {
  odessa: { money: 8, items: ['key_seabreeze', 'catch_tally', 'folding_knife', 'gull_feather'] },
  eli: { money: 3, items: ['net_needle', 'pamphlet', 'flask'] },
  lottie: { money: 15, items: ['key_pub', 'bottle_opener', 'bar_rag', 'wooden_die'] },
  amos: { money: 12, items: ['key_store', 'pencil_stub', 'sweets'] },
  junie: { money: 4, items: ['work_gloves', 'crate_hook', 'chalk', 'first_betty'] },
  faye: { money: 2, items: ['key_room', 'pamphlet', 'pen', 'associate_badge', 'tea_tin'] },
  gus: { money: 9, items: ['watch_club'] }, remy: { money: 6, items: ['watch_club'] }, nola: { money: 3, items: ['watch_club'] },      // (the club off their belt: src/gear.js. They have another in a few days: D-141)
  g: { money: 20, items: ['trade_goods', 'photograph', 'pry_bar'] },        // the drifter (his revolver and rounds fall where he does)
};
/** The Mouton sisters, who collect the dead: their looks, and the numbers they go by. */
export const SISTERS = [{ index: 9101, look: { base: true, set: 'f', faceOf: 'mouton-broad', skin: 1, hairStyle: 'bald', hair: 'darkbrown', hat: 'headscarf', top: 'mouton', bottom: 'tar', build: 'heavy' } }, { index: 9102, look: { base: true, set: 'f', faceOf: 'mouton-thin', skin: 0, hairStyle: 'bald', hair: 'grey', hat: 'headscarf', top: 'mouton', bottom: 'tar', build: 'slim' } }];
for (const S of SISTERS) keepLook(S.look);

const rand = (a, b) => a + Math.random() * (b - a);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
/** The name a body is kept under: one of the six by who they are, the drifter, anyone else by their number. */
export const whoOf = (n) => (n.person ? 'p:' + n.person.id : n.gunman ? 'g' : 'f:' + n.index);
const seeded = (n) => { let s = (n * 2654435761) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

export function makeBodies({ save, player, area, witness, director, gore, say, slip = null, spared = () => false }) {
  const mem = () => { const m = (save.memory ??= {}); m.pockets ??= {}; m.out ??= []; m.lying ??= {}; m.creatures ??= {}; return m; };
  const L = () => mem().lying;
  let forgot = false;
  const here = () => (L()[area().id] ??= []);
  const r3 = (n) => Math.round(n * 1000) / 1000;
  let acc = 0, C = null, carried = null; const left = [], fetched = [];       // (C: the sisters at their work; left: carts they were driven off from)

  /** Whether a lying person can be searched or dragged: dead, or knocked out (not just knocked flat for a moment). */
  const lies = (n) => !!n.limpNow && !n.gone && (n.state === 'dead' || (n.state === 'down' && !n.flat && !n.rising && !n.hurt));
  const recOf = (n, list = here()) => { const w = n.kindName ? null : whoOf(n); return w ? list.find((r) => r.who === w) || null : null; };
  const drop = (rec, list = here()) => { const i = list.indexOf(rec); if (i >= 0) list.splice(i, 1); const m = mem(); if (rec.who[0] === 'f') m.out = m.out.filter((x) => x !== +rec.who.slice(2)); if (rec.who[0] === 'p') director.out?.delete(rec.who.slice(2)); };
  const sync = () => { const A = area(); if (A) A.outFillers = new Set([...mem().out, ...(mem().laid || [])]); };

  /** What `who` has on them now: the table's for one of the named, a few Betties for anyone else, less what has
   *  been taken from them (for good) and their Betties if they were robbed in the last few days. */
  const pockets = (who) => {
    const base = who[0] === 'p' ? POCKETS[who.slice(2)] : who === 'g' ? POCKETS.g : null, took = mem().pockets[who];
    const money = base ? base.money + (who === 'g' ? mem().drifter?.took || 0 : 0) : who[0] === 'f' ? Math.floor(seeded(+who.slice(2) + 77)() * (BODIES.few + 1)) : 0, items = [...(base?.items || [])];
    for (const k of took?.gone || []) { if (k === 'watch_club' && clock.day - (took.club ?? -9) >= BODIES.purse) continue; const i = items.indexOf(k); if (i >= 0) items.splice(i, 1); }
    return { money: took?.robbed != null && clock.day - took.robbed < BODIES.purse ? 0 : money, items };
  };

  /** Is a body at `p` seen by `n` (someone awake and on their feet)? Nearer than a standing person would have to be. */
  // (By the light where it lies, not the hour's; a lantern in their own hand shows what is near it; and in tall grass it has to be all but stepped on. D-152.)
  const shown = (p, A) => { const g = A.tall?.inside(p.x, p.z) || 0; return { L: api.lightAt?.(p) ?? light.now, g: g > 0.12 ? BODIES.grass : 1 }; };
  const seenBy = (n, p, A, S = shown(p, A)) => {
    const w = n.fightPos(_a), dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
    if (d > SENSES.far * BODIES.seen * Math.max(S.L, n.gear?.lit ? BODIES.lamp * Math.max(0, 1 - d / 11) : 0) * S.g || Math.abs(p.y - w.y) > 3) return false;
    if (d > SENSES.beside) { const want = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(want - n.facing), Math.cos(want - n.facing))); if (off > SENSES.view) return false; }
    return A.lineOfSight([w.x, w.y + 0.6, w.z], [p.x, p.y + 0.25, p.z]);
  };
  /** Who sees the body `n` this moment (never the sisters at their work, the hostile, the body itself). */
  const seers = (n, A = area()) => { const p = n.fightPos(_b).clone(), S = shown(p, A); return A.npcs.filter((m) => m !== n && m.senses && !m.gunman && !m.hostile && !m.sister && seenBy(m, p, A, S)); };
  /** A body's place is outside town when nowhere people stand, sit or work is near it. */
  const wild = (p, A) => !A.spots.some((s) => !s.temp && !s.camp && Math.hypot(s.seat.x - p[0], s.seat.z - p[2]) < BODIES.wild);
  /** Hidden: no place people stand, sit or work has a line to it (so nobody finds it while you are elsewhere). */
  const hidden = (p, A) => (A.tall?.inside(p[0], p[2]) || 0) > 0.12 || !A.spots.some((s) => !s.temp && !s.camp && Math.hypot(s.approach.x - p[0], s.approach.z - p[2]) < BODIES.hidFrom && Math.abs(s.approach.y - p[1]) < 3 && A.lineOfSight([s.approach.x, s.approach.y + 1.5, s.approach.z], [p[0], p[1] + 0.25, p[2]]));
  const found = (rec, quiet = false) => { if (rec.found != null) return; rec.found = Math.round(clock.total); rec.call = rec.found + Math.round(rand(...BODIES.call)); if (!quiet) slip?.(rec.who[0] === 'p' ? PEOPLE[rec.who.slice(2)]?.name : null); api.lastFound = rec; };

  const api = {
    BODIES, lies, recOf, pockets, seers, lightAt: null, sees: (m, n) => seenBy(m, n.fightPos(_b).clone(), area()),
    get list() { return here(); },
    get all() { return L(); },
    get collecting() { return C; },
    get carried() { return carried; },

    /** A place has just been built, before it is peopled: it is told who lies knocked out somewhere. */
    told(A) { A.outFillers = new Set([...mem().out, ...(mem().laid || [])]); },
    /** Someone has just been made (src/npc.js): what they carry goes onto their own sheet. */
    fill(n) {
      if (n.script || n.sister) return;
      // (An arm that came off somebody who lived is off for good: D-138.)
      const lost = mem().lost?.[whoOf(n)]; if (lost?.length && gore?.on && n.obj) { gore.lose(n, lost); n.brave = false; }
      const P = pockets(whoOf(n));
      n.sheet.money = P.money;
      for (const k of P.items) n.sheet.add(k, 1);
    },
    /** What can be taken from `n`: their Betties and what is in their pack but for what they wear. */
    loot(n) {
      const s = n.sheet, worn = new Set(Object.values(s.gear).filter(Boolean));
      const gun = n.gunman && !n.gunTaken && n.state === 'down' ? [{ key: 'revolver', count: 1 }, ...(n.gunman.loaded > 0 ? [{ key: 'rounds', count: n.gunman.loaded }] : [])].map((x) => ({ key: x.key, n: x.count })) : [];      // (out cold, his gun is there to be taken: D-133)
      if (api.gun?.on(n)) gun.push({ key: 'watch_shotgun', n: 1 });      // (the watch's own, on whoever of them had it: src/watchgun.js, D-152)
      return { money: s.money || 0, items: gun.concat([...s.pack].filter(([k]) => !worn.has(k)).map(([key, count]) => ({ key, n: count }))) };
    },
    /** Free to take from: someone who was trying to kill you (the drifter; anyone hostile). Otherwise it is theirs,
     *  or their family's once they are dead, and taking it is theft if it is seen (step 6's rule). */
    free(n) { return !!n.gunman || !!n.hostile; },
    /** Whether they came after you first (the drifter does only if he is given a reason, D-155: his pockets are no crime to go through either way, but it is not said that he did). */
    began(n) { return n.gunman ? !GUNMAN.peace || !!n.gunman.angry : !!n.hostile; },
    /** `count` of a line of `n`'s pack (or their Betties: key 'money') goes to you. Returns what was taken, or null. */
    take(n, key, count = 1) {
      const s = n.sheet, mine = player.sheet, who = whoOf(n), P = (mem().pockets[who] ??= { gone: [] });
      if (key === 'money') { const m = s.money || 0; if (!m) return null; s.money = 0; mine.money += m; P.robbed = clock.day; if (who === 'g' && mem().drifter) mem().drifter.took = 0; return { key, n: m }; }
      if (n.gunman && !n.gunTaken && n.state === 'down' && (key === 'revolver' || key === 'rounds')) {
        const G = n.gunman, c = key === 'revolver' ? 1 : Math.min(count, G.loaded); if (c <= 0) return null; mine.add(key, c);
        if (key === 'revolver') { n.gunTaken = true; if (mem().drifter) mem().drifter.gunAt = clock.total; if (G.loaded > 0) mine.add('rounds', G.loaded); } G.loaded = key === 'revolver' ? 0 : G.loaded - c;
        return { key, n: c };
      }
      if (key === 'watch_shotgun' && api.gun?.on(n)) { mine.add(key, 1, { s: TOWN_ID }); api.gun.taken(n); return { key, n: 1, mine: stackKey(key, { s: TOWN_ID }) }; }
      const have = s.stack(key); count = Math.min(count, have); if (!count) return null;
      s.remove(key, count);
      const marks = api.free(n) ? null : { s: TOWN_ID }; mine.add(key, count, marks);
      for (let i = 0; i < count; i++) P.gone.push(kindOfKey(key)); if (kindOfKey(key) === 'watch_club') P.club = clock.day;
      return { key, n: count, mine: stackKey(key, marks) };
    },
    /** What was taken out of their pocket goes back into it (src/caught.js): [{ key: as it is in your pack, kind, n }], and Betties. */
    giveBack(n, got, money = 0) {
      const P = (mem().pockets[whoOf(n)] ??= { gone: [] }), m = Math.min(money, player.sheet.money); if (m > 0) { player.sheet.money -= m; n.sheet.money = (n.sheet.money || 0) + m; delete P.robbed; }
      for (const x of got) { if (!player.sheet.remove(x.key, x.n)) continue; n.sheet.add(x.kind, x.n); const i = P.gone.indexOf(x.kind); if (i >= 0) P.gone.splice(i, 1); }
    },
    /** You have taken from `n`'s pockets (once for each time their pockets are opened): theft, if anyone sees. */
    theft(n) {
      if (api.free(n)) return null;
      const r = api.onTheft?.(n); if (r) { if (r.seen) witness.sawYou(); return r; }
      return witness.offence('theft', { group: groupOf(n) || 'town', owner: n.person && n.state !== 'dead' ? n.person.id : null });
    },

    // ---- Keeping them ----
    /** Someone lying is written down where they are (made afresh, or brought up to date). */
    write(n) {
      const A = area(), list = here(), p = n.obj.position;
      let rec = recOf(n, list);
      if (!rec) { rec = { who: whoOf(n), at: Math.round(clock.total), found: null }; list.push(rec); }
      rec.dead = n.state === 'dead' ? 1 : 0; if (n.choked) rec.choked = 1; else delete rec.choked;      // (they never saw who: src/takedown.js)
      rec.up = rec.dead ? null : r3(clock.total + Math.max(0, n.timer) / clock.secondsPerMinute);
      rec.p = [r3(p.x), r3(p.y), r3(p.z)]; rec.yaw = r3(n.yaw);
      rec.wild = wild(rec.p, A) ? 1 : 0;
      const m = mem();
      if (!rec.dead) { if (rec.who[0] === 'f' && !m.out.includes(n.index)) m.out.push(n.index); if (n.person) director.out?.add(n.person.id); }
      else { if (rec.who[0] === 'f') m.out = m.out.filter((x) => x !== n.index); if (n.person) director.out?.delete(n.person.id); }
      sync();
      return rec;
    },
    /** Someone has gone limp: if they are knocked out (not dead, and not just knocked flat) they are written down.
     *  (The dead are written down when the place says they have died, `died`: who is dead for good is the
     *  witnesses' to keep, src/witness.js, and a body is kept only for someone who is.) */
    note(n) {
      if (n.kindName || n.script || n.sister || n.flat || n.hurt || n.state !== 'down') return null;
      return api.write(n);
    },
    /** Someone has died: the body is written down, and if anyone saw it fall it is found from that moment. */
    died(n) {
      if (n.kindName || n.script || n.sister || n.state !== 'dead') return null;
      const rec = api.write(n);
      if (!rec.wild && seers(n).length) found(rec, true);
      return rec;
    },
    /** Bandaged, up, and going home on what they have left: what they have lost is remembered. */
    kept(n) { const cut = Object.keys(n.severed || {}); if (cut.length) (mem().lost ??= {})[whoOf(n)] = cut; },
    /** Bandaged, and with a leg gone: they lie there until you are well away, and then somebody has fetched them. They are not seen about again (until there is a clinic: phase 5). */
    laidUp(n) { const w = whoOf(n); if (w[0] === 'f') { const L = (mem().laid ??= []); if (!L.includes(n.index)) L.push(n.index); } fetched.push({ n, t: 0 }); },
    fetchTick(A, dt) { for (let i = fetched.length - 1; i >= 0; i--) { const f = fetched[i], { n } = f; if (n.gone || !n.hurt) { fetched.splice(i, 1); continue; } if ((f.t += dt) < 25) continue; const p = n.obj.position; if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < BODIES.unseen || A.lineOfSight([player.camera.position.x, player.camera.position.y, player.camera.position.z], [p.x, p.y + 0.3, p.z])) continue; const rec = recOf(n); if (rec) drop(rec); if (n.gunman) witness.death?.(n); A.removeNpc(n); fetched.splice(i, 1); sync(); } },
    /** Someone has gone under for good (D-125): there is no body, and nothing is kept as lying. */
    lost(n) { const rec = recOf(n); if (rec) drop(rec); if (C?.n === n) api.stopCollecting(); sync(); },
    /** A body has come to rest: where and how it lies is kept, and the blood it was owed is pooled under it. */
    rested(n) {
      const owed = !!n.poolOwed;
      if (owed) { n.poolOwed = false; if (gore?.on && !n.rag?.inSea) { const c = n.fightPos(_a), A = area(); gore.pool(c.x, A.floorAt(c.x, c.y, c.z), c.z); } }
      const rec = n.kindName ? null : recOf(n); if (!rec) return;
      if (owed) rec.pool = 1;
      const p = n.obj.position;
      rec.p = [r3(p.x), r3(p.y), r3(p.z)]; rec.yaw = r3(n.yaw); rec.pose = n.rag && !n.rag.active ? n.rag.pose() : null; rec.sea = n.rag?.inSea ? 1 : 0;
      // (What was done to them stays done to them, through a door and a save: the marks on them, and what they have lost. D-137.)
      { const m = marksOf(n), cut = Object.keys(n.severed || {}); if (m || cut.length) rec.hurt = { m, cut, big: n.caved ? 1 : 0 }; }
      rec.wild = wild(rec.p, area()) ? 1 : 0;
    },
    /** Someone knocked out is coming round: they are no longer kept as lying. Where their day is elsewhere (they
     *  were dragged here), they leave by the door once they are up. */
    cameRound(n) {
      const A = area(), rec = recOf(n); if (rec) drop(rec);
      if (C?.n === n) api.stopCollecting();
      sync();
      if (n.person) {
        const p = director.byId?.[n.person.id];
        if (p && p.npc !== n) { if (director.enabled && p.place === A.id && !p.npc) director.adopt(p, n); else n.onFree = () => { n.onFree = null; n.goHome(A.arrivedAt?.pos || A.spawn.pos); }; }
      } else if (!n.gunman && A.fillers && !A.fillerList.includes(n.index)) n.onFree = () => { n.onFree = null; n.goHome(A.arrivedAt?.pos || A.spawn.pos); };
    },
    /** How things lie in this place now, written into what is kept (before a save, and before the place is left).
     *  (Someone still falling, or being dragged, is kept without a pose: they fall afresh where they are.) */
    snapshot(leaving = false) {
      const A = area(); if (!A) return;
      if (forgot) { if (leaving) forgot = false; return; }
      // (Left out cold in the water: nobody is there to swim them in. D-125.)
      if (leaving) for (const n of [...A.npcs]) if (n.state === 'down' && n.limpNow && !n.kindName && n.rag?.inSea && !n.flat) { if (!n.spared) n.drown?.(); else { const r = recOf(n); if (r) drop(r); n.washed = true; } }      // (somebody nothing can kill gets out by themselves: D-133)
      const list = here();
      for (const n of A.npcs) {
        if (n.sister || n.script || n.kindName || n.washed) continue;
        const rec = recOf(n, list);
        // (Badly hurt, and awake: how long they have left, and of what. D-138.)
        if (n.hurt) {
          const R = rec || api.write(n), H = n.hurt, secs = H.dressed ? 20 : n.bleed ? n.sheet.health / n.bleed.rate : 60, p = n.obj.position; R.dead = 0; R.p = [r3(p.x), r3(p.y), r3(p.z)]; R.yaw = r3(n.yaw); R.pose = n.rag && !n.rag.active ? n.rag.pose() : null; R.up = r3(clock.total + secs / clock.secondsPerMinute);
          R.cut = n.rag ? n.rag.order.filter((b) => b.scale.x < 0.01).map((b) => b.name) : []; const m = marksOf(n), cut = Object.keys(n.severed || {}); R.hurt = { m, cut, big: 0 }; R.wound = { part: H.part, lost: H.lost ? 1 : 0, mine: H.by === player ? 1 : 0, knows: H.knows ? 1 : 0, began: H.began ? 1 : 0, dressed: H.dressed ? 1 : 0, from: n.bleed ? r3(n.bleed.from) : 0, health: r3(n.sheet.health), rate: n.bleed ? n.bleed.rate : 0, at: H.wound ? [H.wound.bone.name, ...H.wound.at.toArray().map(r3)] : null }; continue;
        }
        if (rec?.wound) delete rec.wound;
        if (!lies(n)) { if (rec && !(n.state === 'down' && n.flat)) drop(rec, list); continue; }
        const R = rec || api.note(n); if (!R) continue;             // (dead, and never written down: nobody was told of it, as in a benchmark)
        const p = n.obj.position;
        R.p = [r3(p.x), r3(p.y), r3(p.z)]; R.yaw = r3(n.yaw); R.pose = n.rag && !n.rag.active ? n.rag.pose() : null; R.sea = n.rag?.inSea ? 1 : 0;
        // (Out cold in the water: how long they have left, and whether it is your doing. D-125.)
        delete R.air; delete R.mine; if (!R.dead && R.sea) { R.air = r3(n.air ?? 30); if (n.downBy === player) R.mine = 1; }
        R.up = R.dead ? null : r3(clock.total + Math.max(0, n.timer) / clock.secondsPerMinute);
        R.cut = []; if (n.rag) for (const b of n.rag.order) if (b.scale.x < 0.01) R.cut.push(b.name);
        if (!R.cut.length) delete R.cut;
        if (leaving && R.dead && R.found == null) { R.hid = hidden(R.p, A) ? 1 : 0; R.left = Math.round(clock.total); }
      }
      api.dogs(A);
    },
    /** The creatures of a place, kept: a dead one where and how it lies, a hurt one's health. */
    dogs(A) {
      if (!A.creatures.length) return;
      mem().creatures[A.id] = A.creatures.map((c) => ({ kind: c.kindName, health: r3(c.sheet.health), dead: c.state === 'dead' || c.hurt ? 1 : 0, at: c.diedAt ?? (c.state === 'dead' || c.hurt ? (c.diedAt = Math.round(clock.total)) : null),
        // (Left badly hurt, it is dead by the time you are back: D-138.)
        ...(c.severed ? { cut: Object.keys(c.severed) } : {}), p: c.state === 'dead' || c.hurt ? [r3(c.obj.position.x), r3(c.obj.position.y), r3(c.obj.position.z)] : null, yaw: r3(c.obj.rotation.y), pose: (c.state === 'dead' || c.hurt) && c.rag ? c.rag.pose() : null }));
    },

    /** What somebody carried has fallen from their hand (or they have it back): their pockets remember. */
    parted(n, kind, gone) { const w = whoOf(n), T = (mem().pockets[w] ??= { gone: [], robbed: null }); T.gone ??= []; const i = T.gone.indexOf(kind); if (gone && kind === 'watch_club') T.club = clock.day; if (gone && i < 0) T.gone.push(kind); else if (!gone && i >= 0) T.gone.splice(i, 1); },
    /** What time has done to a body nobody was watching: gone (collected, cleared away, or up and about), or still there. */
    stillThere(rec, place) {
      const now = clock.total;
      // (Left bleeding: dead by now, or not yet. Bandaged: gone home.)
      if (rec.wound) { if (now < rec.up) return true; if (rec.wound.dressed || spared(rec.who)) return false; rec.dead = 1; rec.at = Math.round(rec.up); rec.up = null; rec.pool = 1; delete rec.wound; if (rec.who[0] === 'f') mem().out = mem().out.filter((x) => x !== +rec.who.slice(2)); api.onBledOut?.(rec); }
      if (!rec.dead) return now < rec.up;
      if (rec.found == null && !rec.wild && !rec.sea && rec.hid === 0 && rec.left != null && now - rec.left >= BODIES.away) { rec.found = rec.left + BODIES.away; rec.call = rec.found + Math.round(rand(...BODIES.call)); }
      if (rec.found != null && !rec.wild && !rec.sea && now >= rec.call && !(C && C.rec === rec)) return false;                // the sisters have been
      if ((rec.wild || rec.sea) && now - rec.at >= BODIES.clear * DAY_MINUTES) return false;                // outside town, or in the sea: gone in a few days
      return true;
    },
    /** A place has just been built and peopled: whoever is kept as lying here lies here again. */
    restore(A) {
      sync();
      const list = (L()[A.id] ??= []);
      for (const rec of [...list]) {
        if (!api.stillThere(rec, A.id)) { drop(rec, list); continue; }
        if (A.npcs.some((n) => !n.kindName && whoOf(n) === rec.who)) continue;
        const n = api.spawn(A, rec);
        if (!n) drop(rec, list);
      }
      sync();
      // (Creatures: a dead dog lies where it died for a few days; a hurt one is as hurt as it was.)
      const kept = mem().creatures[A.id];
      if (kept) A.creatures.forEach((c, i) => {
        const k = kept[i]; if (!k || k.kind !== c.kindName) return;
        if (k.dead) {
          if (clock.total - (k.at ?? clock.total) >= BODIES.clear * DAY_MINUTES) { c.obj.visible = false; c.sheet.health = 0; c.state = 'dead'; c.untouchable = true; c.collider.setEnabled(false); if (c.agent) { A.crowd.removeAgent(c.agent); c.agent = null; } c.clearedAway = true; return; }
          c.sheet.health = 0; c.diedAt = k.at; c.layAs?.(k); if (k.cut && gore?.on) gore.lose(c, k.cut);
        } else c.sheet.health = Math.min(c.sheet.maxHealth, k.health);
      });
    },
    /** A body for a record, lying as it says. */
    spawn(A, rec, at = rec.p, pool = true) {
      const w = rec.who; let n = null;
      if (w === 'g') n = new NPC(GUNMAN.look, A, { at, gunman: { loaded: 0, health: 1 } });
      else if (w[0] === 'p') { const p = director.byId?.[w.slice(2)]; if (!p) return null; n = new NPC(p.index, A, { person: p, at }); }
      else n = new NPC(+w.slice(2), A, { at });
      A.npcs.push(n);
      n.layAs({ ...rec, p: at }, rec.dead ? 0 : Math.max(0.5, (rec.up - clock.total) * clock.secondsPerMinute));
      n.choked = !!rec.choked; if (n.gunman) n.gunTaken = !rec.wound;
      if (rec.hurt && gore?.on) { gore.lose(n, rec.hurt.cut || []); putMarks(n, rec.hurt.m); n.caved = !!rec.hurt.big; }
      if (rec.wound) n.hurtAs?.(rec.wound, player);
      // (The blood that pooled under them is there still.)
      if (pool && rec.pool && gore?.on && !rec.sea) gore.pool(at[0], A.floorAt(at[0], at[1] + 0.3, at[2]), at[2], true);
      return n;
    },

    /** A save has just been loaded: who lies knocked out is told to whoever would otherwise give them a second body. */
    /** For the checks (tools/): nothing is remembered of who lies anywhere, the dog included, and nothing is written
     *  down of this place as you leave it, so the next place is as a new game finds it. */
    forget() { const m = mem(); m.lying = {}; m.creatures = {}; m.out = []; m.pockets = {}; api.reload(); forgot = true; },
    reload() {
      const m = mem(); m.out = []; director.out?.clear();
      for (const recs of Object.values(L())) for (const rec of recs) if (!rec.dead) { if (rec.who[0] === 'f') m.out.push(+rec.who.slice(2)); else if (rec.who[0] === 'p') director.out?.add(rec.who.slice(2)); }
      if (C) { C.clearAway(); C = null; } carried = null; sync();
    },

    // ---- Who you are looking at ----
    /** The body you could search or take hold of: the nearest lying person (or dead creature) whose hips, chest
     *  or head is close to where you look, within reach. */
    near() {
      const A = area(), sea = player.swimming; if (!A || player.ladder || player.gone) return null;
      const cam = player.camera.position; player.forward(_d);
      let best = null, bd = Infinity;
      const tryAt = (who, x, y, z) => {
        const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, along = dx * _d.x + dy * _d.y + dz * _d.z;
        if (along < 0.1 || along > (sea ? BODIES.reach[2] : BODIES.reach[0])) return;
        const off = Math.hypot(dx - _d.x * along, dy - _d.y * along, dz - _d.z * along);
        if (off < BODIES.reach[1] && off + along * 0.1 < bd) { bd = off + along * 0.1; best = who; }
      };
      const points = (who, names) => { const B = who.rag?.bones; if (!B) return; for (const nm of names) { const b = B[nm]; if (!b || b.scale.x < 0.01) continue; const e = b.matrixWorld.elements; tryAt(who, e[12], e[13], e[14]); } };
      for (const n of A.npcs) if (lies(n) && n.obj.visible && (!sea || n.rag?.inSea)) points(n, ['pelvis', 'spine_02', 'Head', 'calf_l', 'calf_r']);
      if (!sea) for (const c of A.creatures) if (c.state === 'dead' && c.limpNow && c.obj.visible) points(c, ['hips', 'spine2', 'head']);
      return best;
    },

    // ---- Through a door with a body ----
    /** You are going through a door dragging `n`: they are taken out of this place's keeping and come with you. */
    carry(n) {
      if (n.kindName) return null;
      const list = here(), rec = recOf(n, list) || (n.state === 'dead' ? api.write(n) : api.note(n)); if (!rec) return null;
      rec.pose = null; rec.yaw = r3(n.yaw);                       // (dragged: they come to rest afresh where you bring them)
      rec.up = rec.dead ? null : r3(clock.total + Math.max(0, n.timer) / clock.secondsPerMinute);
      const i = list.indexOf(rec); if (i >= 0) list.splice(i, 1);
      if (C?.n === n) api.stopCollecting();
      carried = rec;
      return rec;
    },
    /** In the place you have come into: the body you brought lies behind you, and is yours to take hold of again. */
    bring(A, spawn) {
      const rec = carried; carried = null; if (!rec) return null;
      const yaw = spawn.yaw || 0, q = A.onNav(spawn.pos[0] + Math.sin(yaw) * 0.9, spawn.pos[1], spawn.pos[2] + Math.cos(yaw) * 0.9);
      rec.p = [r3(q.x), r3(q.y), r3(q.z)]; rec.wild = wild(rec.p, A) ? 1 : 0; rec.sea = 0; rec.pool = 0; rec.hid = undefined; rec.left = undefined;
      (L()[A.id] ??= []).push(rec);
      if (!rec.dead) { const m = mem(); if (rec.who[0] === 'f' && !m.out.includes(+rec.who.slice(2))) m.out.push(+rec.who.slice(2)); if (rec.who[0] === 'p') director.out?.add(rec.who.slice(2)); }
      sync();
      return api.spawn(A, rec);
    },

    // ---- Each frame ----
    tick(dt) {
      const A = area(); if (!A) return;
      if (C) api.collectTick(dt);
      if (left.length) api.leftTick(dt);
      if ((acc += dt) < 0.5) return;
      acc = 0;
      const now = clock.total, list = here(); if (fetched.length) api.fetchTick(A, 0.5);
      // Places you are not in: what time does to their bodies is settled when you come back (restore), but the
      // sisters' call is settled as it falls due, so a body is not kept for ever by never going back.
      for (const [place, recs] of Object.entries(L())) if (place !== A.id) for (const rec of [...recs]) if (!api.stillThere(rec, place)) drop(rec, recs);
      for (const rec of [...list]) {
        const n = A.npcs.find((m) => !m.gone && !m.kindName && whoOf(m) === rec.who);
        // (Written down as lying here, and not in the place: the place was peopled afresh, as after a wait. They
        // lie here again, unless time has seen to them meanwhile.)
        if (!n) { if (!api.stillThere(rec, A.id) || !api.spawn(A, rec, rec.p, false)) drop(rec, list); continue; }
        // (Whoever it is, they are not lying as it says: up and about again, or never dead. It is let go.)
        if (rec.dead ? n.state !== 'dead' : n.state !== 'down') { drop(rec, list); continue; }
        if (!rec.dead) continue;
        const far = () => { const p = n.obj.position; return Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > BODIES.unseen || !A.lineOfSight([player.camera.position.x, player.camera.position.y, player.camera.position.z], [p.x, p.y + 0.3, p.z]); };
        if (rec.found == null && !rec.wild && !n.rag?.inSea) { const s = seers(n, A); if (s.length) { found(rec); for (const m of s) m.lookAtBody?.(n); A.onFound?.(n, s); } }
        // (Never found, outside town, or in the sea: gone after a few days, when you are not there to see it go.)
        // (In town a body nobody has found stays until someone does: Matt's card.)
        if ((rec.wild || n.rag?.inSea) && now - rec.at >= BODIES.clear * DAY_MINUTES && far()) { A.removeNpc(n); drop(rec, list); continue; }
        if (rec.found != null && !rec.wild && !n.rag?.inSea && now >= rec.call && !C && player.dragging !== n) api.collect(rec, n);
      }
      for (const c of A.creatures) if (c.state === 'dead' && c.obj.visible && !c.clearedAway) {
        c.diedAt ??= Math.round(now);
        const p = c.obj.position;
        if (now - c.diedAt >= BODIES.clear * DAY_MINUTES && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > BODIES.unseen) { c.obj.visible = false; c.clearedAway = true; c.rag?.freeze(false); }
      }
    },

    // ---- The Mouton sisters (their work itself: src/sisters.js) ----
    /** The sisters set out for a body: in at the edge of the street with the handcart (a place's `collect.from`), or
     *  in at the door of a building, on foot (the cart waits outside). */
    collect(rec, n) {
      const A = area(), from = A.collect?.from || A.arrivedAt?.pos || A.spawn.pos, cart = !!A.collect?.cart;
      const at = (dx) => { const q = A.onNav(from[0] + dx, from[1], from[2]); return [q.x, q.y, q.z]; };
      const two = SISTERS.map((S, i) => { const m = new NPC(S.index, A, { look: S.look, at: at(i ? 0.9 : 0) }); m.sister = true; m.name = 'One of the Mouton sisters'; m.sheet.name = m.name; A.npcs.push(m); return m; });
      // (On the cart, or out in their arms: the body is gone from the place, and its record with it.)
      const onLoaded = () => { drop(rec); A.removeNpc(n); sync(); api.lastCollect = { who: rec.who, at: Math.round(clock.total), taken: true }; };
      C = new Collection({ A, n, rec, two, from, cart, player, onLoaded });
      api.lastCollect = { who: rec.who, at: Math.round(clock.total) };
      return C;
    },
    collectTick(dt) {
      // (Something has gone wrong with one of them: a fight, a fire, a death. The body stays, and they are called again.)
      if (C.n?.gone || C.two.some((m) => (m.gone && !m.left) || !m.sheet.alive || ['hit', 'fight', 'flee', 'down', 'burn', 'dead', 'swim'].includes(m.state))) { api.stopCollecting(true); return; }
      C.tick(dt);
      if (C.done) api.stopCollecting();
    },
    /** The collection is over (or broken off): what is theirs goes with them. `again`: they were stopped. What they had
     *  lifted is put down where they are, they are called again later, and the cart is left standing until nobody sees
     *  it go (`leftTick`). */
    stopCollecting(again = false) {
      if (!C) return;
      const A = area(), W = C; C = null;
      if (again) { const cart = W.breakOff(); if (cart) left.push({ A, ...cart, t: 0 }); if (W.n && W.rec) W.rec.call = Math.round(clock.total + rand(...BODIES.call) * 0.5); }
      else W.clearAway();
      for (const m of W.two) if (!m.gone && m.sheet.alive && !m.left) { m.leaving = true; if (m.canBeSent()) m.sendTo(NPC.point(A.onNav(W.door.x, W.door.y, W.door.z), 'exit')); }
    },
    /** A cart left standing when they were driven off is fetched while you are well away, or cannot see it. */
    leftTick(dt) {
      for (const K of [...left]) {
        K.t += dt; const p = K.g.position, cam = player.camera.position, d = Math.hypot(p.x - cam.x, p.z - cam.z);
        if (K.t < 20 || d < 12 || (d < 70 && K.A.lineOfSight([cam.x, cam.y, cam.z], [p.x, p.y + 0.9, p.z]))) continue;
        api.fetch(K);
      }
    },
    fetch(K) { K.g.removeFromParent(); K.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); K.A.world.removeRigidBody(K.body); left.splice(left.indexOf(K), 1); },
    /** The place is being left: nothing is half done when you come back (a body they had not yet lifted waits for them). */
    leave() { for (const K of [...left]) api.fetch(K); if (C) { C.clearAway(); C = null; } },
  };
  return api;
}
