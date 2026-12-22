// One character sheet for everyone (phase 1 step 3, D-063): the player, the townsfolk and creatures all have the
// same five attributes, ten skills that grow with use, one health bar plus four limbs that can be hurt, a pack
// limited by weight (pounds), and gear in four slots. The numbers are a first pass, to be tuned in play.
import { ITEMS, SLOTS, item, stackKey, kindOfKey } from './items.js';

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
  stamina: { base: 60, perEndurance: 8, regen: 16, wait: 0.75, guarding: 0.35 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
  }

  startingSkill(s) { return RULES.skill.start + RULES.skill.perAttr * this.attributes[SKILL_ATTR[s]]; }
  get maxHealth() { return RULES.health.base + RULES.health.perEndurance * this.attributes.endurance; }
  get alive() { return this.health > 0; }
  get maxStamina() { return RULES.stamina.base + RULES.stamina.perEndurance * this.attributes.endurance; }
  /** How much they have left to fight with, 0 (spent) to 1 (fresh). */
  get fresh() { return Math.max(0, Math.min(1, this.stamina / this.maxStamina)); }
  /** Spend stamina on a blow, a block or a dodge (it never goes below nothing). Returns what was left before. */
  spend(amount) { const had = this.stamina; if (amount > 0) { this.stamina = Math.max(0, had - amount); this.spentAgo = 0; } return had; }
  /** Getting your breath back over `dt` real seconds (`guarding`: slower, behind a raised guard). */
  breathe(dt, guarding = false) {
    if (this.stamina >= this.maxStamina) return;
    if ((this.spentAgo += dt) < RULES.stamina.wait) return;
    this.stamina = Math.min(this.maxStamina, this.stamina + RULES.stamina.regen * (guarding ? RULES.stamina.guarding : 1) * dt);
  }

  // --- Health and limbs ---
  /** Take `amount` of damage, optionally to a limb (which also loses condition). Armour takes its share first. */
  hurt(amount, limb = null) {
    const a = this.armour, taken = amount * (1 - a / (a + 50));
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
    this.heal(RULES.health.regenPerMin * dt / 60);
    for (const l of LIMBS) this.limbs[l] = Math.min(1, this.limbs[l] + RULES.limb.healPerMin * dt / 60);
  }

  /** Rest through `minutes` of game time skipped at once (waiting or sleeping, src/wait.js): the healing that time
   *  would have brought, `times` as much (sleep heals faster), and for sleep the limbs mend with it. */
  rest(minutes, times = 1, perRealSecond = 0.4) {
    this.tick(minutes / perRealSecond * times);
  }

  // --- Pack and gear ---
  get carryLimit() {
    const bag = this.gear.pack ? (item(this.gear.pack).carry || 0) : 0;
    return RULES.carry.base + RULES.carry.perStrength * this.attributes.strength + bag;
  }
  get weight() { let w = 0; for (const [k, n] of this.pack) w += item(k).lb * n; return Math.round(w * 100) / 100; }
  get overloaded() { return this.weight > this.carryLimit; }
  get armour() { let a = 0; for (const id of Object.values(this.gear)) if (id) a += item(id).armour || 0; return a; }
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
    f *= [1, 0.75, 0.55][this.hurtLegs];
    const over = this.weight - this.carryLimit;
    if (over > 0) f *= Math.max(0.3, 1 - over / this.carryLimit * 1.5);
    return f;
  }
  get canRun() { return !this.overloaded && this.hurtLegs < 2; }
  get canJump() { return !this.overloaded && this.hurtLegs === 0; }
  /** How much a hurt arm and low Agility shake your aim (radians of sway; 0 is steady). */
  get aimShake() { return 0.004 * (10 - this.attributes.agility) / 5 + 0.02 * this.hurtArms; }

  // --- Skills grow with use ---
  /** Use a skill: it rises a little, more with Wits, less the higher it already is. */
  use(skill, effort = 1) {
    if (!(skill in this.skills)) return 0;
    const s = this.skills[skill], gain = effort * 0.05 * (1 + (this.attributes.wits - 5) * 0.1) / (1 + s / 25);
    this.skills[skill] = Math.min(RULES.skill.max, s + gain);
    return gain;
  }
  /** Chance (0..1) of passing a check of `difficulty` (0..100) with a skill. */
  chance(skill, difficulty) { return clamp(0.5 + (this.skills[skill] - difficulty) / 60, 0.05, 0.95); }

  // --- Save ---
  toJSON() {
    const r = (v) => Math.round(v * 1000) / 1000;
    return {
      name: this.name, attributes: { ...this.attributes }, skills: Object.fromEntries(Object.entries(this.skills).map(([k, v]) => [k, r(v)])),
      health: r(this.health), limbs: Object.fromEntries(Object.entries(this.limbs).map(([k, v]) => [k, r(v)])),
      pack: Object.fromEntries(this.pack), gear: { ...this.gear }, money: this.money,
    };
  }
  static fromJSON(o) {
    const c = new Character(o || {});
    if (o?.health != null) c.health = Math.min(c.maxHealth, o.health);
    if (o?.limbs) for (const l of LIMBS) if (o.limbs[l] != null) c.limbs[l] = o.limbs[l];
    return c;
  }
}

/** A new player: base attributes, work clothes on, a satchel, two bandages. The creator replaces the attributes. */
export function newPlayer(name = '', attributes = {}) {
  const c = new Character({ name, attributes, gear: { outfit: 'work_clothes', pack: 'satchel' }, pack: { bandage: 2 } });
  return c;
}

/** Share out the creator's points: every attribute 1..10 and the total exactly the base fives plus the points. */
export function validAttributes(a) {
  const total = ATTRS.reduce((t, k) => t + (a[k] ?? 0), 0);
  return ATTRS.every((k) => Number.isInteger(a[k]) && a[k] >= RULES.attr.min && a[k] <= RULES.attr.max) &&
    total === ATTRS.length * RULES.attr.base + RULES.creatorPoints;
}

/** A townsperson's sheet: varied a little around the base from their seed, and what they wear as their outfit. */
export function townsperson(seed, outfit = 'work_clothes') {
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const attributes = Object.fromEntries(ATTRS.map((a) => [a, 3 + Math.floor(rnd() * 5)]));
  return new Character({ attributes, gear: { outfit } });
}
