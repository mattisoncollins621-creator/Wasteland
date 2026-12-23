// The quest timer (phase 2, build 2, D-108; Matt, Dec 19: the Story tab's pacing budget gives each act and quest a
// target time, "measured by play"). Nothing a player sees: it writes down, for each assignment, how long it took to
// play, and for each thing learned on its sheet (an objective) how long after the start it came; the game minutes
// skipped by waiting or sleeping while it was open; and which of its optional parts were done. It shows on the
// developer overlay (the frame counter set to "Everything") and goes into a playtest log Matt copies from Settings
// and pastes to the Story chat. The pamphlets quest is its first test.
//
// "Real minutes" are minutes of play: the clock runs while the game is played, not while the handbook, a menu, the
// creator or the loading screen is up (a conversation counts: it is playing the quest). Kept in the save, so a
// quest played over several sittings adds up: memory.timer = { played: ms, quests: { id: { start, end, skipped,
// steps: [{ fact, at }], optional: [fact ids], how } } }, every time in ms of play since the first sitting.

import { cash } from './job.js';

/** optional: facts in src/data/quests.json marked as an optional part of their assignment ("optional": [fact ids]). */
export function makeQuestTimer({ memory, quests }) {
  const T = () => (memory.timer ??= { played: 0, quests: {} });
  const mins = (ms) => Math.round(ms / 600) / 100;                         // ms of play to minutes, two places
  const api = {
    get state() { return T(); },
    /** Each frame: `ms` of real time went by, and whether it was play. */
    tick(ms, playing) { if (playing && ms > 0 && ms < 1000) T().played += ms; },
    start(id) {
      const q = T().quests;
      // (Work that comes round again, like the crate job, is timed afresh each time, keeping the last finished one.)
      if (q[id] && q[id].end == null) return;
      q[id] = { start: T().played, end: null, skipped: 0, steps: [], optional: [], how: null };
    },
    fact(id, fact) {
      const r = T().quests[id]; if (!r || r.end != null || r.steps.some((s) => s.fact === fact)) return;
      r.steps.push({ fact, at: T().played - r.start });
      if ((quests.data.sheets[id]?.optional || []).includes(fact)) r.optional.push(fact);
    },
    /** Something counted along the way ({ crates, paid }), for work that is paid by the piece. */
    tally(id, t) { const r = T().quests[id]; if (r && r.end == null) r.tally = { ...r.tally, ...t }; },
    end(id, how) { const r = T().quests[id]; if (!r || r.end != null) return; r.end = T().played; r.how = how; },
    /** Game minutes passed by waiting or sleeping: counted against every assignment open now. */
    skipped(gameMinutes) { for (const r of Object.values(T().quests)) if (r.end == null) r.skipped += Math.round(gameMinutes); },
    /** Each assignment as plain figures: { id, name, minutes, done, skipped, steps: [{ name, minutes }], optional: { done, of } }. */
    rows() {
      const S = quests.data.sheets;
      return Object.entries(T().quests).map(([id, r]) => {
        const sheet = S[id] || {}, of = sheet.optional || [];
        return { id, name: sheet.plain || id, done: r.end != null, how: r.how, tally: r.tally || null, minutes: mins((r.end ?? T().played) - r.start), skipped: r.skipped,
          steps: r.steps.map((s) => ({ name: String(sheet.facts?.[s.fact] ?? s.fact).replace(/\{n\}/g, '#'), minutes: mins(s.at) })), optional: { done: r.optional.length, of: of.length } };
      });
    },
    /** One short line for the developer overlay: the open assignments, minutes played and skipped. */
    overlay() {
      const open = api.rows().filter((r) => !r.done);
      return open.length ? open.map((r) => `${r.name} ${r.minutes} min${r.skipped ? ` (+${r.skipped} skipped)` : ''}`).join('\n') : 'no assignment open';
    },
    /** The playtest log, as text to paste to the Story chat. */
    log(build = '') {
      const lines = [`Wasteland playtest log${build ? ` · build ${build}` : ''} · ${mins(T().played)} minutes played in all`, ''];
      for (const r of api.rows()) {
        lines.push(`${r.name}: ${r.done ? `finished (${r.how}) in` : 'open,'} ${r.minutes} min of play${r.skipped ? `, ${r.skipped} game minutes skipped by waiting or sleeping` : ''}${r.optional.of ? `, optional parts ${r.optional.done} of ${r.optional.of}` : ''}${r.tally ? `, ${r.tally.crates} crate${r.tally.crates === 1 ? '' : 's'} counted, ${cash(r.tally.paid || 0)} paid` : ''}`);
        for (const s of r.steps) lines.push(`  ${s.minutes} min: ${s.name}`);
      }
      if (lines.length === 2) lines.push('No assignments taken on yet.');
      return lines.join('\n');
    },
  };
  return api;
}
