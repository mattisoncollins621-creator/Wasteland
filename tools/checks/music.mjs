export default async ({ page2, check, fs, browser }) => {
  // Music (D-089): seven pieces by Kevin MacLeod, CC BY 4.0. Played out in the page by tools/music-check.js.
  // (Nothing here can say how it sounds, or whether a piece suits its hour: that is Matt's to correct.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../music-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  music check error:', r.error);
    const Ru = r.rule || {}, Pl = r.plays || {}, Fi = r.fight || {};
    check(!r.error && Ru.morning === 'morning:morning,southern' && Ru.day === 'day:southern,morning' && Ru.evening === 'evening:evening,southern' && Ru.night === 'night:darkling,scp,baba' && Ru.small === Ru.night && Ru.fight === 'fight:drums,titans' && Ru.pub === 'pub:' && Ru.pubFight === 'fight:drums,titans' && JSON.stringify(r.pick) === '["a","b","a",null]',
      `music by the hour: ${Ru.morning}; ${Ru.day}; ${Ru.evening}; ${Ru.night}; a fight has its own piece anywhere (${Ru.fight}); none in the pub (it has its own); and the next piece is not the last one when there is another`);
    check(r.pieces === 8 && r.files === 8 && r.playable === 8 && r.credited === 8 && r.macleod === 7 && r.rows === 8 && r.licence && r.setting === 'on quiet off',
      `every piece the game can play (${r.pieces}) has its file, which plays in the browser (${r.playable}), a button in the menu's list to hear it, and its credit there: ${r.macleod} of them Kevin MacLeod's, in his form with the licence (Creative Commons: By Attribution 4.0), and Matt's own; the Music setting is on, quiet or off`);
    check(Pl.before === null && Pl.first === 'morning' && Pl.comingIn && Pl.src && Math.abs(Pl.full - Pl.level) < 0.01 && r.quiet < Pl.full && r.indoors < Pl.full && r.paused < Pl.full && r.keeps
      && Fi.now === 'drums' && Fi.loud > Pl.full && Fi.other < Pl.full && Fi.stillAfter === 'drums' && Fi.then === null && Fi.wait >= 27 && Fi.gone === 0 && Fi.next === 'titans' && r.next === 'southern' && r.pub === null && r.gap?.[0] && r.gap[1]
      && r.off?.now === null && r.off.vols && r.audition?.on === 'evening' && r.audition.sign && r.audition.vol > 0 && r.audition.off === null && r.audition.signOff,
      `how it plays: nothing until its time, then a piece fading in to its level (${Pl.full}; quieter on Quiet ${r.quiet}, indoors ${r.indoors} and with the menu open ${r.paused}), left to finish when the hour moves on; a fight's piece takes over (${Fi.loud} over ${Fi.other}), stays a few seconds after the last blow, then goes (${Fi.gone}) and leaves ${Fi.wait} s of quiet, and the next fight has the other piece (${Fi.now}, then ${Fi.next}); the next piece is another one (${r.next}); none in the pub; off silences all of it; and a button in the menu plays one piece by itself and stops it`);
  }
};
