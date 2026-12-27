export default async ({ page2, check, fs, shots }) => {
  // Step 5b (D-080): senses, the eye, witnesses and memory, the revolver, death for good, the drifter. Played out in
  // the page by tools/senses-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../senses-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the senses check ran to its end${r.error ? ': ' + r.error : ''}`);
    const G = r.gunRules || {};
    check(G.lethal && G.kills && G.head > 1.5 && G.leg < 0.9 && G.legLimb && G.chamber === 6 && G.near > G.far + 0.15 && G.moving < G.near - 0.1 && G.dodging < G.moving,
      `a gun's sums: a round to the head is ${G.head} times one to the body and one to a leg ${G.leg}; it kills where a fist knocks out; someone else's aim is worse further off (${G.near} at 6 m, ${G.far} at 22 m), at a runner (${G.moving}) and at a dodge (${G.dodging})`);
    const S = r.seeing || {};
    check(S.front > 0.5 && S.behind === 0 && S.beside > 0 && S.wallAt > 0 && S.wall === 0 && S.far20 > 0 && S.stand16 > 0 && S.crouch16 === 0 && S.night20 === 0 && S.night6 > 0 && S.lightNight < 0.5 && S.lightDay === 1,
      `seeing: in front yes, behind no (but right beside them yes), not through a wall; by day at 20 m, at night only close by; crouched you are seen from under half as far (${show(S)})`);
    const N = r.noticing || {};
    check(N.noticed && N.gradual && N.forgot && N.eyeSeen?.shown && /Seen/.test(N.eyeSeen.note) && !N.eyeSeen.hostile && N.eyeHidden?.note === 'Hidden' && N.heardNear >= 0.5 && N.heardFar === 0 && !N.eyeStanding,
      `noticing takes time (${N.tookMs} ms at 5 m) and is forgotten out of sight; a footstep is heard 3 m off and not 9 m; crouched, the eye says Hidden or Seen (${show(N)})`);
    const K = r.sneak || {};
    check(K.drop > 0.4 && K.creptPace < K.walkedPace * 0.7 && K.crept > 0.3 && K.quiet > 0 && K.quiet < K.stepLoud,
      `crouched you are lower (${K.drop} m), slower (${K.creptPace} m a second of the game against ${K.walkedPace}: ${K.crept} m in ${K.secs?.[0]} s, ${K.walked} m in ${K.secs?.[1]} s) and quieter (heard ${K.quiet} m off against ${K.stepLoud} m)`);
    const W = r.witness || {};
    check(W.crime?.kind === 'assault' && W.crime.seen === 1 && W.ran && W.knows === 'assault' && W.victimKnows === 'assault' && !W.unseenKnows && !W.wordYet && W.oneBeatingOneCrime,
      `a witness: hit someone with one person watching and one behind a wall: the watcher runs and knows, the one who could not see does not, and one beating is one crime (${show(W)})`);
    check(W.wordOut === -30 && W.word === 'Wary' && !W.everyoneKnows && W.coldToAll === 'cold' && W.toldOnce && W.letGo && W.witnessStill === 'assault' && W.unseen?.seen === 0 && W.unseen.down && !W.unseen.word,
      `memory: once a witness has told, Goodhaven thinks less of you (Wary: people are cold, though only those who saw it know), once for the one crime; days later the town has let it go and the witness has not; with nobody watching and the victim out cold, nobody is told (${show({ wordOut: W.wordOut, word: W.word, coldToAll: W.coldToAll, toldOnce: W.toldOnce, letGo: W.letGo, witnessStill: W.witnessStill, unseen: W.unseen })})`);
    const U = r.gun || {};
    check(U.found?.gun && U.found.box && U.found.gunNow === 1 && U.found.roundsNow === 6 && U.noGunFire && U.drew && U.armed && U.fistsDown && U.reloading && U.loaded === 6 && U.roundsUsed === 6 && U.aiming && U.fov < 60 && U.gunShown,
      `the revolver: it and a box of 6 rounds lie outside the pub; drawn empty it is loaded from your pack (six rounds); right button aims and narrows the view (${show({ found: U.found, loaded: U.loaded, fov: U.fov })})`);
    check(U.chest?.who && U.chest.part === 'body' && U.head?.part === 'head' && /Leg/.test(U.leg?.part || '') && U.head.took > U.chest.took * 1.4 && U.leg.took < U.chest.took && U.left === 3 && U.kicked && U.emptyRefused && U.holstered,
      `shots land where they are aimed: the chest ${U.chest?.took}, the head ${U.head?.took}, a leg ${U.leg?.took}; each uses a round, kicks the view, and an empty gun does not fire (${show({ chest: U.chest, head: U.head, leg: U.leg, left: U.left })})`);
    check(U.shotScares && !U.scaredKnows && U.sign?.swung && U.crate?.knocked && U.crate.speed > 0.3,
      `a shot is heard: someone out of sight runs from it (and holds nothing against you); a hanging sign swings when shot and a loose crate is knocked (${show({ sign: U.sign, crate: U.crate })})`);
    check(U.kill?.state === 'dead' && !U.kill.alive && U.kill.dead && U.kill.crime === 'killing' && U.kill.seen === 1 && U.kill.filed && U.kill.cannotBeHit && U.kill.witnessRuns && U.kill.witnessKnows === 'killing',
      `a gun kills for good: the body lies where it fell, the death is kept in the save, and a witness runs knowing it was a killing (${show(U.kill)})`);
    const D = r.drifter || {};
    check(D.made && D.name === 'Drifter' && D.hostile && D.armedWith && D.clip === 'Pistol_Idle_Loop' && D.creptBehind?.aware < 0.5 && D.creptBehind.state === 'act',
      `the drifter is at his camp with his revolver, and does not notice you crouched 9 m behind him (${show({ at: D.at, creptBehind: D.creptBehind })})`);
    check(D.alarmed && D.eye?.hostile && D.eye.note === 'Spotted' && D.shot?.hit && D.shot.took > 10 && D.shot.warned > 0.5 && D.shot.loadedLeft === 5,
      `he sees you standing 14 m in front of him (${D.alarmMs} ms), the eye turns red, he holds his aim on you ${D.shot?.warned} s before he fires, and his round takes ${D.shot?.took} of your health`);
    check(D.cover?.hidden && D.cover.moved > 1, `after his shots he goes ${D.cover?.moved} m to where you cannot see him and gets down (${show(D.cover)})`);
    check(D.follows?.came && !D.follows.inPubAtOnce && D.follows.etaMs > 1000 && D.follows.state === 'gun' && D.follows.place === 'pub',
      `he follows you through a door: into the pub ${D.follows?.etaMs} ms behind you, still after you (${show(D.follows)})`);
    check(D.killed?.hit && D.killed.state === 'dead' && D.killed.dead && /revolver/.test(D.killed.dropped) && /ammo_box/.test(D.killed.dropped) && !D.killed.crime && D.staysDead,
      `shot dead, he drops his revolver and rounds, it is no crime, and he does not come back (${show(D.killed)})`);
  }
};
