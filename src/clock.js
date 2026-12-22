// The game's clock (phase 1 step 4, D-071). One real hour is one game day (Matt, Dec 17), so a game hour is 2.5 real
// minutes. Time is kept as minutes since midnight plus a day count, starts at 8:00 on day 1, and is saved. Everything
// that depends on the time of day (the light in daylight.js, people's routines) reads it from here and nowhere else.
export const DAY_MINUTES = 1440;
/** Game minutes that pass in one real second: 1440 a real hour. */
export const RATE = DAY_MINUTES / 3600;

export const clock = {
  /** Real seconds in one game minute (2.5). */
  secondsPerMinute: 1 / RATE,
  minutes: 8 * 60,       // since midnight, 0 .. 1440
  day: 1,
  held: null,            // tests and the benchmark hold the clock at a time (minutes), or null to let it run
  /** Let `dt` real seconds pass. Returns the game minutes that passed. */
  advance(dt) {
    if (this.held != null) { this.minutes = this.held; return 0; }
    return this.skip(dt * RATE);
  },
  /** Jump forward `mins` game minutes (waiting, sleeping). */
  skip(mins) {
    this.minutes += mins;
    while (this.minutes >= DAY_MINUTES) { this.minutes -= DAY_MINUTES; this.day++; }
    return mins;
  },
  /** The hour of the day as a number, 0 .. 24 (14.5 is half past two in the afternoon). */
  get hour() { return this.minutes / 60; },
  /** Minutes since the game began: for "two evenings later" and for comparing moments. */
  get total() { return (this.day - 1) * DAY_MINUTES + this.minutes; },
  /** Minutes from now until the next time the clock reads `hour` (a number 0 .. 24). */
  until(hour) { const m = hour * 60 - this.minutes; return m > 0 ? m : m + DAY_MINUTES; },
  /** "14:35" */
  time() { const m = Math.floor(this.minutes); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; },
  label() { return `Day ${this.day} · ${this.time()}`; },
  set(hour, day = this.day) { this.minutes = ((hour * 60) % DAY_MINUTES + DAY_MINUTES) % DAY_MINUTES; this.day = day; },
  toJSON() { return { minutes: Math.round(this.minutes * 100) / 100, day: this.day }; },
  load(j) { if (j && Number.isFinite(j.minutes) && j.day >= 1) { this.minutes = j.minutes % DAY_MINUTES; this.day = Math.floor(j.day); } },
};
/** "7:30" or 7.5 -> 7.5 */
export const hours = (t) => (typeof t === 'number' ? t : (([h, m]) => +h + (+m || 0) / 60)(String(t).split(':')));
