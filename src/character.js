// One character sheet for everyone (phase 1 step 3, D-063): the player, the townsfolk and creatures all have the
// same five attributes, ten skills that grow with use, one health bar plus four limbs that can be hurt, a pack
// limited by weight (pounds), and gear: clothes in five places and a bag (D-148). The numbers are a first pass, to be tuned in play.
import { ITEMS, PLACES, SLOTS, garment, item, stackKey, kindOfKey, marksOf } from './items.js';
import { GROW, PERK, skillOf } from './perks.js';

/**
 * The player's family (the Story tab, "Lore: the Marlowes"; Matt, Dec 19): the surname is fixed, so that people can
 * say "the Marlowe seat" and "the Marlowe plots". The player chooses a first name, which is what a sheet's `name`
 * holds; the whole name is that and the family's.
 */
export const FAMILY = 'Marlowe';
/**
 * The player's first name is fixed (Matt, Dec 20, D-108): Jonah for a man, Wren for a woman, so every voice can say
 * it, as Henry is Henry in Kingdom Come. It follows the body chosen; nothing is typed. A save from before this takes
 * the name that fits its body.
 */
export const PLAYER_NAMES = { m: 'Jonah', f: 'Wren' };
export const nameFor = (set) => PLAYER_NAMES[set] || PLAYER_NAMES.m;
/** The first name in a name as given or saved (the family's name taken off the end, if someone typed it too). */
export const firstName = (name) => String(name || '').trim().replace(new RegExp(`\\s+${FAMILY}$`, 'i'), '');
/** The whole name: "Wade Marlowe". Empty for no name. */
export const fullName = (name) => { const f = firstName(name); return f ? `${f} ${FAMILY}` : ''; };

export const ATTRS = ['strength', 'agility', 'endurance', 'wits', 'charm'];
export const SKILLS = ['guns', 'melee', 'sneak', 'lockpick', 'speech', 'barter', 'medicine', 'repair', 'survival', 'athletics'];
/** The attribute each skill starts from. */
export const SKILL_ATTR = {
  guns: 'agility', melee: 'strength', sneak: 'agility', lockpick: 'agility', speech: 'charm',
  barter: 'charm', medicine: 'wits', repair: 'wits', survival: 'endurance', athletics: 'endurance',
};
export const LIMBS = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'];

export const RULES = {
  attr: { min: 1, max: 10, base: 5 },
  creatorPoints: 5,                      // points the character creator shares out on top of the base 5s
  health: { base: 50, perEndurance: 10, regenPerMin: 1.5 },   // 5 Endurance: 100 health; slow healing on its own
  limb: { hurtBelow: 0.35, healPerMin: 0.02, shot: 0.15 },   // a limb's condition is 0..1; hurt below 0.35; a round through it leaves it at 0.15 at best
  carry: { base: 150, perStrength: 10 },                     // 5 Strength: 200 lb
  skill: { start: 5, perAttr: 2, max: 100 },                 // a skill starts at 5 + 2 x its attribute
  // Stamina (D-077): what blows, blocks and dodges are paid from. 5 Endurance: 100. It comes back `regen` a second
  // once `wait` seconds have passed since it was last spent, and `guarding` as fast behind a raised guard.
  // What clothes and armor stop (D-148): with `a` of it where a blow lands, a / (a + half) of the blow is stopped. frayed: the share of it a piece worn right through has lost.
  armor: { half: 50, frayed: 0.5 },
  stamina: { base: 60, perEndurance: 8, regen: 16, wait: 0.75, guarding: 0.35 },
};

let armorHit = null;
/** What is told when a blow lands on something that wears (src/wear.js): (the sheet, the thing's line in the pack, how hard the blow was). */
export const onArmorHit = (f) => { armorHit = f; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAUGHT = { nola: 1, gus: 1, royce: 1 };

export class Character {
  constructor({ name = '', attributes = {}, skills = {}, gear = {}, pack = {}, money = 0 } = {}) {
    this.name = name;
    this.money = money;                                 // what they have to spend (src/job.js says what it is called)
    this.attributes = Object.fromEntries(ATTRS.map((a) => [a, clamp(attributes[a] ?? RULES.attr.base, RULES.attr.min, RULES.attr.max)]));
    this.skills = Object.fromEntries(SKILLS.map((s) => [s, skills[s] ?? this.startingSkill(s)]));
    this.limbs = Object.fromEntries(LIMBS.map((l) => [l, 1]));
    this.health = this.maxHealth;
    this.stamina = this.maxStamina; this.spentAgo = 99;  // (stamina is not saved: a moment's breath brings it back)
    this.pack = new Map(Object.entries(pack));          // item kind -> count
    this.gear = Object.fromEntries(SLOTS.map((s) => [s, gear[s] ?? null]));
    for (const id of Object.values(this.gear)) if (id && !this.pack.has(id)) this.pack.set(id, 1);   // worn things are in the pack too
    this.cond = null;                                   // what being hungry, tired or drunk does to them (src/condition.js, D-159: only you)
    this.perks = null;                                  // the perks picked, and the moves people have shown you (src/perks.js, D-161: only you)
    this.background = null;                             // what you did while you were gone (src/background.js)
    this.clothes = 0;                                   // what a townsperson's own clothes stop, wherever it lands (they wear what they are drawn in)
  }

  startingSkill(s) { return RULES.skill.start + RULES.skill.perAttr * this.attributes[SKILL_ATTR[s]]; }
  get maxHealth() { return RULES.health.base + RULES.health.perEndurance * this.attributes.endurance; }
  get alive() { return this.health > 0; }
  /** Whether they have a perk (a key of PERK, or 'nola', 'gus', 'royce' for a move shown to you). */
  perk(id) { return !!this.perks && this.perks.has(id); }
  /** All the stamina they could have; and how much of that they have in them to get back to, as they are (D-159). */
  get wholeStamina() { return RULES.stamina.base + RULES.stamina.perEndurance * this.attributes.endurance; }
  get maxStamina() { return this.wholeStamina * (this.cond?.stamina ?? 1); }
  /** How much they have left to fight with, 0 (spent) to 1 (fresh). */
  get fresh() { return Math.max(0, Math.min(1, this.stamina / this.maxStamina)); }
  /** Spend stamina on a blow, a block or a dodge (it never goes below nothing). Returns what was left before. */
  spend(amount) { const had = this.stamina; if (amount > 0) { this.stamina = Math.max(0, had - amount); this.spentAgo = 0; } return had; }
  /** Getting your breath back over `dt` real seconds (`guarding`: slower, behind a raised guard). */
  breathe(dt, guarding = false) {
    if (this.stamina >= this.maxStamina) return;
    if ((this.spentAgo += dt) < RULES.stamina.wait) return;
    this.stamina = Math.min(this.maxStamina, this.stamina + RULES.stamina.regen * (this.cond?.breath ?? 1) * (guarding ? RULES.stamina.guarding : 1) * dt);
  }

  // --- Health and limbs ---
  /**
   * Take `amount` of damage, optionally to a limb (which also loses condition). What is worn there stops its share first. how: { part: 'head' (the body if it is
   * not said and there is no limb), club: something blunt, behind: it came from behind, fire: no armor helps }.
   */
  hurt(amount, limb = null, how = null) {
    const part = limb ? (/Arm/.test(limb) ? 'arms' : 'legs') : how?.part === 'head' ? 'head' : 'body', a = how?.fire ? this.clothes : this.stopped(part, how), taken = amount * (1 - a / (a + RULES.armor.half));
    if (armorHit && !how?.fire) for (const s of PLACES) { const k = this.gear[s]; if (k && item(k).wear && this.covers(k, part, how)) armorHit(this, k, amount); }
    this.health = Math.max(0, this.health - taken);
    if (limb && limb in this.limbs) this.limbs[limb] = Math.max(0, this.limbs[limb] - taken / 40);
    return taken;
  }
  heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); }
  /** Bandages and rest: limbs back to working order. */
  mendLimbs(amount = 1) { for (const l of LIMBS) this.limbs[l] = Math.min(1, this.limbs[l] + amount); }
  /** A limb put out of use at once (a round through it): it is hurt from now until it mends. */
  cripple(limb) { if (limb in this.limbs) this.limbs[limb] = Math.min(this.limbs[limb], RULES.limb.shot); }
  isHurt(limb) { return this.limbs[limb] < RULES.limb.hurtBelow; }
  get hurtLegs() { return (this.isHurt('leftLeg') ? 1 : 0) + (this.isHurt('rightLeg') ? 1 : 0); }
  get hurtArms() { return (this.isHurt('leftArm') ? 1 : 0) + (this.isHurt('rightArm') ? 1 : 0); }
  /** Slow healing over time (`dt` seconds of game time). */
  tick(dt) {
    if (!this.alive) return;
    const well = this.cond?.heals ?? 1; this.heal(RULES.health.regenPerMin * well * dt / 60);
    for (const l of LIMBS) this.limbs[l] = Math.min(1, this.limbs[l] + RULES.limb.healPerMin * well * dt / 60);
  }

  /** Rest through `minutes` of game time skipped at once (waiting or sleeping, src/wait.js): the healing that time
   *  would have brought, `times` as much (sleep heals faster), and for sleep the limbs mend with it. */
  rest(minutes, times = 1, perRealSecond = 0.4) {
    this.tick(minutes / perRealSecond * times);
  }

  // --- Pack and gear ---
  get carryLimit() {
    const bag = this.gear.pack ? (item(this.gear.pack).carry || 0) : 0;
    return RULES.carry.base + RULES.carry.perStrength * this.attributes.strength + bag + (this.perk('baggage') ? PERK.baggage : 0);
  }
  get weight() { let w = 0; for (const [k, n] of this.pack) w += item(k).lb * n; return Math.round(w * 100) / 100; }
  get overloaded() { return this.weight > this.carryLimit; }
  /** Whether the thing on this line of the pack is over the part a blow lands on. */
  covers(key, part, how = null) { const it = item(key); return !!it.stops?.[part] && !(it.front && how?.behind); }
  /** How much is stopped there by what they have on: over the part it lands on, less the more worn it is. */
  stopped(part, how = null) { let a = this.clothes; for (const s of PLACES) { const k = this.gear[s]; if (k && this.covers(k, part, how)) a += armorOf(k, part) * (how?.club ? item(k).clubs || 1 : 1); } return a; }
  /** All of it, for the page about you: each thing's best, added up. */
  get armor() { let a = this.clothes; for (const s of PLACES) if (this.gear[s]) a += armorOf(this.gear[s]); return Math.round(a); }
  // (Since D-119 a line of the pack is a kind with its marks, src/items.js: "bottle", or "bottle|s=goodhaven".)
  /** How many of a kind there are, whatever their marks; of a key with marks, how many of exactly that. */
  count(kind) {
    if (String(kind).includes('|')) return this.pack.get(kind) || 0;
    let n = 0; for (const [k, c] of this.pack) if (k === kind || kindOfKey(k) === kind) n += c;
    return n;
  }
  /** How many there are on exactly this line (a kind with no marks: only those with none). */
  stack(key) { return this.pack.get(key) || 0; }
  /** Put `n` of a kind in the pack, with `marks` if it has any. Things too big for a pack (crates) are refused. */
  add(kind, n = 1, marks = null) {
    if (item(kind).handsOnly) return false;
    const key = stackKey(kind, marks);
    this.pack.set(key, (this.pack.get(key) || 0) + n); return true;
  }
  /** Take `n` out: from exactly that line if `kind` is a key with marks or has a line of its own with enough;
   *  otherwise of that kind from any line, those without marks first. False (and nothing taken) if there are too few. */
  remove(kind, n = 1) {
    if (this.count(kind) < n) return false;
    const base = kindOfKey(kind), lines = this.pack.has(kind) && (this.pack.get(kind) >= n || String(kind).includes('|')) ? [kind]
      : [...this.pack.keys()].filter((k) => kindOfKey(k) === base).sort((a, b) => a.length - b.length);
    for (const k of lines) {
      const have = this.pack.get(k) || 0, take = Math.min(have, n); if (!take) continue;
      if (have === take) { this.pack.delete(k); for (const s of SLOTS) if (this.gear[s] === k) this.gear[s] = null; } else this.pack.set(k, have - take);
      if (!(n -= take)) break;
    }
    return true;
  }
  /** Wear something from the pack in its slot (what was there goes back in the pack). */
  equip(kind) {
    const it = item(kind);
    if (!it?.slot || !this.pack.get(kind)) return false;
    this.gear[it.slot] = kind; return true;
  }
  unequip(slot) { this.gear[slot] = null; }

  // --- What it all does to moving and aiming ---
  /** Walking speed multiplier: Agility a little, hurt legs and carrying too much a lot. */
  get moveFactor() {
    let f = 0.95 + this.attributes.agility * 0.01;
    f *= [1, 0.75, 0.55][this.hurtLegs] * (this.cond?.pace ?? 1);
    const over = this.weight - this.carryLimit;
    if (over > 0) f *= Math.max(0.3, 1 - over / this.carryLimit * 1.5);
    return f;
  }
  get canRun() { return !this.overloaded && this.hurtLegs < 2; }
  get canJump() { return !this.overloaded && this.hurtLegs === 0; }
  /** How much a hurt arm and low Agility shake your aim (radians of sway; 0 is steady). */
  get aimShake() { return 0.004 * (10 - this.attributes.agility) / 5 + 0.02 * this.hurtArms + (this.cond?.shake || 0); }

  // --- Skills grow with use ---
  /** Use a skill: it rises a little, more with Wits, less the higher it already is. effort: how much, or the name of a use of it (GROW, src/perks.js), `times` over. */
  use(skill, effort = 1, times = 1) {
    if (!(skill in this.skills)) return 0;
    if (typeof effort === 'string') { const e = GROW[skill]?.[effort]; if (e == null) throw new Error(`no use "${effort}" of ${skill} (src/perks.js GROW)`); effort = e; } effort *= times;
    const s = this.skills[skill], gain = effort * 0.05 * (1 + (this.attributes.wits - 5) * 0.1) * (this.cond?.learns ?? 1) / (1 + s / 25);
    this.skills[skill] = Math.min(RULES.skill.max, s + gain);
    return gain;
  }
  /** Chance (0..1) of passing a check of `difficulty` (0..100) with a skill. */
  chance(skill, difficulty) { return clamp(0.5 + (this.skills[skill] - difficulty) / 60 + (skill === 'speech' ? this.cond?.speech || 0 : 0), 0.05, 0.95); }

  // --- Save ---
  toJSON() {
    const r = (v) => Math.round(v * 1000) / 1000;
    return {
      name: this.name, attributes: { ...this.attributes }, skills: Object.fromEntries(Object.entries(this.skills).map(([k, v]) => [k, r(v)])),
      health: r(this.health), limbs: Object.fromEntries(Object.entries(this.limbs).map(([k, v]) => [k, r(v)])),
      pack: Object.fromEntries(this.pack), gear: { ...this.gear }, money: this.money, ...(this.perks?.size ? { perks: [...this.perks] } : {}), ...(this.background ? { background: this.background } : {}),
    };
  }
  static fromJSON(o) {
    const c = new Character(o || {});
    // (A save from before clothes were things of their own, D-148: what was worn then is not anything now. src/main.js puts on what they were made in.)
    if (o?.gear && !('top' in o.gear)) { c.bare = true; for (const k of [...c.pack.keys()]) if (!(kindOfKey(k) in ITEMS)) c.pack.delete(k); }
    if (o?.health != null) c.health = Math.min(c.maxHealth, o.health);
    if (o?.background) c.background = o.background;
    if (o?.perks) c.perks = new Set(o.perks.filter((id) => id in TAUGHT || skillOf(id)));
    if (o?.limbs) for (const l of LIMBS) if (o.limbs[l] != null) c.limbs[l] = o.limbs[l];
    return c;
  }
}

/** What a thing stops where it stops the most, or on one part, as worn as it is. */
export const armorOf = (key, part = null) => { const st = item(key).stops; if (!st) return 0; const v = part ? st[part] || 0 : Math.max(...Object.values(st)); return v * (1 - RULES.armor.frayed * (+marksOf(key).w || 0) / 100); };
/** The top and the pants of a look (src/base.js), put on: out of the pack if they are in it, and new if they are not. */
export function clothe(sheet, look) {
  for (const s of ['top', 'bottom']) { const k = garment(s, look?.[s]) || garment(s, s === 'top' ? 'sweater' : 'canvas'); if (!sheet.stack(k)) sheet.add(k); sheet.equip(k); }
  return sheet;
}
/** What a new player has to spend with no background (a test's): enough for a few days' bread. Each of the six has its own (src/background.js). D-155. */
export const START_MONEY = 30;
/** A new player: base attributes, the clothes chosen on the page where they are made, a satchel, two bandages. The creator replaces the attributes. */
export function newPlayer(name = '', attributes = {}, look = null) {
  return clothe(new Character({ name, attributes, gear: { pack: 'satchel' }, pack: { bandage: 2 }, money: START_MONEY }), look);
}

/** Share out the creator's points: every attribute 1..10 and the total exactly the base fives plus the points. */
export function validAttributes(a) {
  const total = ATTRS.reduce((t, k) => t + (a[k] ?? 0), 0);
  return ATTRS.every((k) => Number.isInteger(a[k]) && a[k] >= RULES.attr.min && a[k] <= RULES.attr.max) &&
    total === ATTRS.length * RULES.attr.base + RULES.creatorPoints;
}

/** A townsperson's sheet: varied a little around the base from their seed. clothes: how much what they are drawn in stops. */
export function townsperson(seed, clothes = 2) {
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const attributes = Object.fromEntries(ATTRS.map((a) => [a, 3 + Math.floor(rnd() * 5)]));
  const c = new Character({ attributes }); c.clothes = clothes; return c;
}
