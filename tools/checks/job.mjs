export default async ({ page2, check, fs }) => {
  // The crate job (step 4, D-071): asking Junie during her shift, a crate by the stack, pay owed for each one set down
  // in the chalk square, and paid when you find her. Played out in the page by tools/job-check.js.
  {
    await page2.evaluate(() => { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; });      // nothing held against you from the fights before (D-080), and standing as on day one (D-092)
    const r = await page2.evaluate(fs.readFileSync(new URL('../job-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the crate job check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(!r.shiftEarly && r.shift && r.who === 'junie' && /Junie: E talk/.test(r.promptAsk) && /Ask Junie for work/.test(r.does) && r.asked && r.on && r.mark && r.crate && r.crateRests,
      `during her shift, looking at Junie offers work; taking it chalks the square by the stall and puts a crate by her stack (${show({ early: r.shiftEarly, prompt: r.promptAsk, on: r.on, mark: r.mark, crateAt: r.crateAt })})`);
    check(r.done === 3 && r.owed === 6 && r.moneyBefore === 0 && r.saved?.done === 3 && r.notSaved && /Junie: E talk/.test(r.promptOn) && r.kept === 1 && r.restocked,
      `three crates set down in the chalk square are three crates' pay owed, kept in the save (${show({ done: r.done, owed: r.owed, saved: r.saved })})`);
    check(!r.afterShift.on && r.afterShift.owed === 6 && !r.afterShift.mark && r.pierEnd === 'pier-end' && /Collect your pay.*6 Betties/.test(r.promptPay) && r.paid && r.money === 6 && r.owedAfter === 0 && r.nextDay.done === 0 && r.daysPay === 40,
      `when her shift ends the job stops with the pay still owed, she pays it at the end of the pier that evening, and the next day starts from none (a full shift pays ${r.daysPay}; ${show(r.afterShift)}, money ${r.money})`);
    const Q = r.quay || {};
    check(Q.stack === 1 && Q.quayside === 1 && Q.errand === 1 && Q.street === 0 && Q.left === 17 && Q.sheet === 17 && /Crate 3 of 20/.test(Q.said) && Q.again && Q.kept,
      `any crate off the quay counts in the chalk square, and one from the street does not (Matt, Dec 23): ${Q.left} to go by Junie, ${Q.sheet} on the sheet, "${Q.said}", and a crate counted once stays counted in the save (${[Q.stack, Q.quayside, Q.errand, Q.street].join()})`);
    check(Q.toStack && Q.pennant && Q.board && Q.point?.up > 1.2 && Q.point.off < 0.5 && Q.point.out > 0.4 && Q.pay === 6 && /finished \(paid\).*3 crates counted, 6 Betties paid/.test(Q.log),
      `whatever crate you hold the pennant points at the square, a board marks it from down the street, Junie's arm goes up the way to it (hand ${Q.point?.up} m up, ${Q.point?.off} radians off the way), and the playtest log has the count and the pay ("${Q.log}")`);
  }
};
