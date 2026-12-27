import { measures } from './art.mjs';
export default async ({ page2, check, fs }) => {
  const { memory } = measures({ page2, check, fs });
  // Cost rule: one place on the graphics card at a time. Two more trips through the door must not pile shapes up.
  const trip = async () => { await page2.evaluate(() => __wl.go('pub')); await page2.waitForTimeout(2500); await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(2500); };
  await trip(); const geo0 = await memory();          // the count once both places have been drawn
  const later = []; for (let i = 0; i < 3; i++) { await trip(); later.push(await memory()); }
  const geo1 = Math.min(...later);
  // (The count wanders with which people are near enough to be drawn in full: over 34 runs with nothing kept, one
  // reading against another was anywhere from 14 fewer to 16 more. A place that was not freed adds its dozens of
  // shapes on every trip and never gives them back, so the lowest of the three later readings is what is judged:
  // with a leak even that one is dozens up; chance alone does not put all three over the line. Measured with
  // nobody in town on Dec 17 (D-081): 200, 200, 199, 200 over four trips.)
  check(geo1 <= geo0 + 15, `leaving a place frees its shapes from the graphics card (${geo0} before; ${later.join(', ')} after each of three more trips)`);
  // A place that fails to load shows the error screen with a way out, and Try again works.
  await page2.evaluate(() => __wl.go('nowhere')); await page2.waitForTimeout(500);
  const failShown = await page2.evaluate(() => !document.getElementById('failbox').classList.contains('hidden') && document.getElementById('faildetail').textContent.includes('nowhere'));
  await page2.evaluate(() => document.getElementById('btnRetry').click()); await page2.waitForTimeout(3500);
  const recovered = await page2.evaluate(() => document.getElementById('failbox').classList.contains('hidden') && __wl.area?.id === 'town');
  check(failShown && recovered, `a place that fails to load shows the error screen, and Try again recovers (shown: ${failShown}, back in town: ${recovered})`);
};
