export default async ({ page2, check, fs }) => {
  // Fighting by the same rules (D-070): the player, a townsperson and the creature at the edge of town all take and
  // give blows by one sum. Played out in the page by tools/fight-check.js with the dice fixed.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../fight-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the fighting check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.sum && Object.values(r.sum).every(Boolean), `one sum for every blow: the same numbers give the same blow whoever throws it; Strength hits harder, Agility is harder to hurt, a blow that reaches lands whatever the dice say (D-135), and can land on a limb; the player, a townsperson and the creature have the same sheet (${show(r.sum)})`);
    check(r.dog && r.dog.home < 9 && r.dog.far !== 'watch' && r.dog.near === 'watch' && r.dog.close === 'warn' && r.dog.unhurt && r.dog.menuSafe && r.dog.crowded.state === 'attack' && r.dog.crowded.bit > 3 && /bit you/.test(r.dog.crowded.panel),
      `the wild dog keeps to its patch, watches you from 10 m, warns you off from 5 m without biting, bites when you crowd it, and waits while your menu is open (${show(r.dog)})`);
    check(r.punchDog?.threw && r.punchDog.who && r.punchDog.hit && r.punchDog.took > 2 && r.punchDog.foe && r.dogFlees?.state === 'flee' && r.dogFlees.ran > 3,
      `with fists up your punch lands on the dog in front of you, and badly hurt it runs (${show(r.punchDog)} ${show(r.dogFlees)})`);
    const Kn = r.punchDog?.knocked || {}, Bw = r.punchDog?.bowled || {};
    // (The roll is a quick there-and-back seen in two or three of the test machine's frames: any of it counts.)
    check(Kn.roll > 0.15 && Kn.roll < 0.8 && Kn.slid > 0.3 && Bw.over && Bw.beat > 0.1 && Bw.roll > 1.1 && Bw.lying >= 2 && Bw.slid > 1.2 && Bw.up && Bw.alive,
      `a blow is seen to land on the dog: a light one knocks it ${Kn.roll} radians sideways and ${Kn.slid} m back; a heavy one holds it for a beat (${Bw.beat} s) and bowls it over onto its side (${Bw.roll} radians, ${Bw.slid} m), where it lies a moment and gets up`);
    check(r.person?.who && r.person.took > 2 && r.person.first === 'hit' && r.person.then === 'fight' && r.person.hitBack > 2 && r.runner?.state === 'flee' && r.runner.ran > 1.5,
      `a townsperson you hit flinches, then one hits you back and another runs (${show(r.person)} ${show(r.runner)})`);
    check(r.knockOut?.down && r.knockOut.said && !r.knockOut.solid && r.knockOut.up !== 'down' && r.knockOut.health >= 30 && r.knockOut.solidAgain,
      `at no health a townsperson is knocked out, and gets up later with some health back (${show(r.knockOut)})`);
    check(r.dogAndPerson?.dogTook > 2 && r.dogAndPerson.dogFoe && r.dogAndPerson.personTook > 3 && r.dogDies?.down && r.dogDies.state === 'dead' && !r.dogDies.solid,
      `the dog and a townsperson fight each other by the same sum, and the dog dies at no health (${show(r.dogAndPerson)} ${show(r.dogDies)})`);
    check(r.blackOut?.down && !r.blackOut.lethal && r.blackOut.gone && /black out/.test(r.blackOut.screen) && r.blackOut.samePlace && r.blackOut.back && r.blackOut.health === Math.round(r.blackOut.of * 0.3) && r.blackOut.moved < 1 && r.blackOut.noSaveLoaded && r.blackOut.newDog,
      `knocked out in a fistfight you black out and come to where you fell with 30% of your health, and no save is loaded (${show(r.blackOut)})`);
  }
};
