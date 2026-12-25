// Standing with Goodhaven's three groups (phase 1 step 6, D-092; Matt's choices with the planning chat, Dec 19).
// The Harbor Council, the Cult of the Greater Good and the townsfolk each hold one opinion of you: a number the game
// never shows, and a word that it does (Trusted, Liked, Neutral, Wary, Hated). Work and favors raise it; a crime that
// was seen lowers it; left alone it creeps back to the middle over game days. Beside it every person keeps what
// they saw you do themselves (src/witness.js), and treats you by whichever is worse.
// The drifter and the creatures keep none: they react only to what they see.
// Kept in the save with the memories (save.memory.standing), so a test that puts the memories back puts this back.
import { clock, DAY_MINUTES } from './clock.js';

/** The three groups: the name the sheet shows, and the name a note on screen uses. */
export const GROUPS = {
  council: { name: 'The Council', says: 'The Council' },
  cult: { name: 'The Cult', says: 'The Cult' },
  town: { name: 'The townsfolk', says: 'The townsfolk', plural: true },
};
/** Who belongs where (the Story tab): Odessa is Council and Faye is Cult; everyone else in town is townsfolk. */
export const MEMBERS = { odessa: 'council', faye: 'cult', lottie: 'town', amos: 'town', junie: 'town', eli: 'town' };
/** The group a named person belongs to. */
export const groupOfId = (id) => MEMBERS[id] || 'town';
/** The group someone in the world belongs to (null: the drifter, a creature, nobody). */
export const groupOf = (n) => (!n || n.gunman || n.kindName || !n.sheet ? null : n.person ? groupOfId(n.person.id) : 'town');

/**
 * most: standing runs from -most to most, and starts at 0 with all three.
 * trusted, liked, wary, hated: where each word begins (Neutral is everything between liked and wary).
 * fade: points a game day that standing creeps back towards 0.
 * moves: how far each thing moves it. First guesses, for Matt to tune by play.
 *   killing, assault: [with the victim's group, with the townsfolk as well when the victim was not one of them]
 *   cruel: the same two when they had given up and were on their knees (D-137); outlaw: killing somebody like the drifter so, whom it is no crime to fight
 *   theft, broke, trespass: with the owner's group; gunfire: with the townsfolk
 *   job: a full shift of work for a group; jobFail: taking work and doing none of it
 *   favor: a favor done for a group; against: what a favor marked as taking a side costs with the other side
 */
export const STANDING = {
  most: 100, trusted: 60, liked: 20, wary: -20, hated: -60, fade: 3,
  // (mercy: bandaging somebody makes up for part of what you did to them: with their group, and the townsfolk; softer: that, off what it costs once it is told, if it has not been yet; other: for somebody you had not hurt. D-138; Matt's card, Dec 25: "Makes up for part".)
  mercy: { back: [13, 7], other: 8 },
  moves: { killing: [-70, -40], assault: [-30, -15], cruel: { killing: [-90, -60], assault: [-40, -25], outlaw: [0, -15] }, theft: -12, broke: -6, trespass: -6, gunfire: -5, job: 10, jobFail: -3, favor: 30, against: -8 },
};
/** The word for a standing. */
export const wordFor = (v) => (v >= STANDING.trusted ? 'Trusted' : v >= STANDING.liked ? 'Liked' : v > STANDING.wary ? 'Neutral' : v > STANDING.hated ? 'Wary' : 'Hated');
/** How people of a group treat you, from best to worst: a warm word, a plain one, a cold one, none at all. */
export const TONES = ['warm', 'neutral', 'cold', 'refuse'];
export const toneFor = (word) => ({ Trusted: 'warm', Liked: 'warm', Neutral: 'neutral', Wary: 'cold', Hated: 'refuse' })[word] || 'neutral';
/** The worse of two tones (either may be null). */
export const worseTone = (a, b) => TONES[Math.max(TONES.indexOf(a), TONES.indexOf(b))] || a || b || null;

/**
 * memory: the saved memories (src/witness.js keeps them; this adds `standing` to them).
 * note(text): a short line on screen when standing changes.
 */
export function makeStanding({ memory, note, slip = null, changed = null }) {
  // (Looked up every time: a test may put the whole of the memories back, and this with them.)
  const S = () => { const s = (memory.standing ??= {}); s.v ??= { council: 0, cult: 0, town: 0 }; s.at ??= clock.total; return s; };
  /** (step 8, D-096: told by the handbook's slip when there is one; the words are the Story tab's.) */
  const tell = (g, up) => { api.told = { group: g, up }; if (slip) slip(g, up); else note(`${GROUPS[g].says} ${GROUPS[g].plural ? 'think' : 'thinks'} ${up ? 'better' : 'less'} of you.`); };
  const api = {
    get state() { return S(); },
    value: (g) => S().v[g] ?? 0,
    word: (g) => wordFor(api.value(g)),
    tone: (g) => toneFor(api.word(g)),
    /** Move standing with group `g` by `by` points. Returns how far it moved. */
    move(g, by, { quiet = false } = {}) {
      if (!GROUPS[g] || !by) return 0;
      api.tick();                                              // (what has faded since it was last looked at fades first, not out of this)
      const s = S(), was = s.v[g] ?? 0, now = Math.max(-STANDING.most, Math.min(STANDING.most, was + by));
      s.v[g] = now;
      if (now !== was) changed?.(g);
      if (now !== was && !quiet) tell(g, now > was);
      return now - was;
    },
    /** Now and then: standing creeps back towards the middle as game days go by. A word that changes is told. */
    tick() {
      const s = S(), days = (clock.total - s.at) / DAY_MINUTES;
      s.at = clock.total;
      if (!(days > 0)) return;
      for (const g of Object.keys(GROUPS)) {
        const was = s.v[g] ?? 0; if (!was) continue;
        const now = was - Math.sign(was) * Math.min(Math.abs(was), STANDING.fade * days);
        s.v[g] = now;
        if (wordFor(now) !== wordFor(was)) tell(g, now > was);
      }
    },
    /** What the sheet shows: each group's name and its word. No numbers. */
    rows: () => Object.keys(GROUPS).map((g) => ({ group: g, name: GROUPS[g].name, word: api.word(g) })),
  };
  return api;
}
