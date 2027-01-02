// Phase 0 test scene. Proves the risky parts on the Chromebook: ~50 animated characters, Rapier physics,
// an interior that loads at its door, and a save that survives closing the browser.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { makeOverboard, ONLOOK, WATER_SOUNDS } from './overboard.js';
import { BARKS, BARK_WORDS } from './barks.js';
import { Swim, SWIMMER, LADDER, ASHORE, NEVER_FIGHT } from './swim.js';
import { Bout, BOUT, plead } from './bout.js';
import { DUCK } from './duck.js';
import { makeBrawl } from './brawl.js';
import { WaterMap, brinkAlong } from './watermap.js';
import { init as initRecast } from 'recast-navigation';
import { hud } from './hud.js';
import { SWAY as BLOWSWAY, SNEAK, Player, thingName, MOVE, BOB, MELEE as REACH, twoHanded, FALL, REEL, GROUND, THROW, throwStyle, LOOK_GUARD, CLIMB, HAUL, DRAG, TOW, BREATH, BARHAND } from './player.js';
import { Benchmark } from './bench.js';
import { makeReady } from './ready.js';
import { makeFreezes } from './freezes.js';
import { SAVES, blank, migrate, tooOld, oldSaves, OLD_SAVE, loadDevice, writeDevice, takeBoot, setBoot, readSave, newestSave, listSaves, storeSave, deleteSave, exportSave, importSave, keepSaves, roomUsed, ago } from './save.js';
import { makeSaveScreen } from './savescreen.js';
import { buildTown, HOUSES_WITH_INSIDES, PUB_EXIT, DRIFTER_CAMP, CAMP, FAYE_TABLE, AMOS_STALL, TOWN_MAP, TOWN_PLACES, TOWN_DOORS, TOWN_SPOTS, TOWN_TURNS, HALL_EXIT, LAW_PLACES, MEND_AT, HOME_DOORS, BETTY_AT } from './areas/town.js';
import { NPC, nerveOf, CARRIED, GUNMAN, WITNESS, GAIT, LOOK, BRAWL, FALLS, LIE, LIMP_FALL, BURN, DISTRACT, WOKEN, PROTECT, TAKES, YIELDS, NERVE, SLIP, DRIFTER_BAR } from './npc.js';
import { makeWitness, MEMORY, keyOf } from './witness.js';
import { makeStanding, STANDING, GROUPS, MEMBERS, groupOf } from './standing.js';
import { makeLaw, OWN, STALL } from './owners.js';
import { makeFavors, FAVORS } from './favors.js';
import { makeTalk, LINES, TALK, spoken, mouthFor } from './talk.js';
import { MOUTH, PICTURES, headKinds } from './assets.js';
import { makeQuests } from './quests.js';
import { makePamphlets } from './pamphlets.js';
import { makeTalkRules } from './talkrules.js';
const DRAWN_GUN = LINES.drawnGun;
import { SENSES, light as senseLight, lightAtHour, sees, seenFrom } from './senses.js';
import { makeDark, DARK, skyAt } from './dark.js';
import { makeSnuff } from './snuff.js';
import { makeHush, HUSH } from './hush.js';
import { makeStealth, STEALTH } from './stealth.js';
import { makeListen } from './listen.js';
import { loadGun, gunInfo } from './gun.js';
import { GUN_KINDS, HELD, gunParts, gunWhole, holdOf, isGun, longGun, placesOn, spotsOn, workGun } from './guns.js';
import GUN_WORDS from './data/guns.words.json';
import LOCK_WORDS from './data/locks.json';
import { makeSpears } from './spears.js';
import { makeFlares } from './flare.js';
import { makeRound } from './models/ammo.js';
import { buildPub } from './areas/pub.js';
import { buildStore } from './areas/store.js';
import { buildHouse } from './areas/house.js';
import { validLook, DEFAULT_PLAYER_LOOK, warmPeople, holeReport, lookHeight, loadCharacters, makePerson, PACE, RUN, STEPS, hairReport, clips, lookFor, lookKey, headNames, headInfo, headHairs, toBase, CREATOR, outfitInfo, dressCrowd } from './assets.js';
import { paintWith, painted, baseInfo, MARKS, PLACES as MARK_PLACES, SKINS, markSize } from './base.js';
import { makeCreator } from './creator.js';
import { PlayerBody, WAIST, flashReady, SWAY, CLIMB_HANDS } from './body.js';
import { handsInfo, handReady, makeHand, HAND_POSES } from './hands.js';
import { lightAt, lightLamps, lateWindows, dayness } from './daylight.js';
import { clock } from './clock.js';
import { makeWait, REST } from './wait.js';
import { makeFullScreen } from './fullscreen.js';
import { Director } from './routines.js';
import { makeJob, CRATE_JOB, DAYS_PAY, MONEY, cash } from './job.js';
import { sound, play as playSound, hold as holdSound, loadSounds, warm as warmSound, ambience, ambienceTick, airMix, AIR, AMBIENCE, SOUND_LIST, AMBIENCE_LIST } from './sound.js';
import { PIECES, MUSIC, music, musicFor, musicTick, auditionMusic, creditLines, musicLevels, pick as pickMusic } from './music.js';
import { makeSoundRoom } from './soundroom.js';
for (const ev of ['keydown', 'mousedown']) addEventListener(ev, warmSound, { once: true });
loadSounds(import.meta.env.BASE_URL + 'assets/');        // recordings, where there are any (src/sound.js)
import { pollPad, rumble, rumbling, input, useController } from './gamepad.js';
import { makePadKeys } from './padkeys.js';
import { makeQuestTimer } from './questtimer.js';
import { makeGore, GORE } from './gore.js';
import { GLOW, glowReady } from './area.js';
import { power, powerTick, applyPower, setPlant } from './power.js';
import { applyFilter, gradePlace } from './grade.js';
import { prof, summarise } from './prof.js';
import { Character, clothe, newPlayer, fullName, nameFor, onArmorHit } from './character.js';
import { makeFigure } from './figure.js';
import { FOLDED, foldedClothes } from './models/clothes.js';
import CLOTHES_WORDS from './data/clothes.words.json';
import { FOOD, foodPaint, spoon } from './models/food.js';
import { makeTrade, TRADE, TRADERS } from './trade.js';
import { spokenHtml, makeTradePage } from './tradepage.js';
import { makeEat, EAT } from './eat.js';
import { makeBind, BIND } from './bindup.js';
import { makeNoRush } from './norush.js';
import { makeLearned } from './learned.js';
import { makeLessons, LESSON } from './lessons.js';
import { PERK, PERK_WORDS, PICKS, GROW, HOUR, SHOWN, earned, listOf, waiting, takePerk } from './perks.js';
import { makePerkPage } from './perkpage.js';
import { makeBackgroundPage } from './bgpage.js';
import { SIX, begin as beganAs } from './background.js';
import { makeCondition, COND, CONDITION_WORDS, goneBad } from './condition.js';
import { makeClean, CLEAN, clothWord as onClothes, onCloth } from './clean.js';
import { makeWashing, WASH } from './washing.js';
import { makeLaundry, LAUNDRY } from './laundry.js';
import { makeSick, SICK } from './sick.js';
import { makeEyes, EYES } from './eyes.js';
import { makeDrunks, DRUNKS, Reeling } from './drunks.js';
import { makeChests, CHEST } from './chests.js';
import { makeLocks, LOCKS, PICK } from './locks.js';
import { makeOrders, ORDERS } from './orders.js';
import { makeHoldup, HOLDUP } from './holdup.js';
import { makeYell, YELL } from './yell.js';
import { item, inWords, kindOf, kindOfKey, lookOf, PLACES as WORN_AT, TOWN_ID, stackKey, marksOf, markWords, foodWord, clothWord } from './items.js';
import { makeBodies, BODIES, POCKETS, SISTERS, whoOf } from './bodies.js';
import { WORK } from './sisters.js';
import { TASKS, LOAD } from './work.js';
import { WOOD, SPLIT } from './firewood.js';
import { STANCE } from './stance.js';
import { BAR, barMesh, barInHand, looseBar, weaponMesh, LOOSE_WEAPONS } from './bar.js';
import { makeTorches, TORCHES } from './torch.js';
import { makeTakedown, TAKE, unaware } from './takedown.js';
import { makePocket, POCKET } from './pocket.js';
import { makeWatchGun, WATCHGUN } from './watchgun.js';
import { makeOil, OIL, litKey, outGlass, burningWax } from './oil.js';
import { makeWheel, WHEEL, WHEELED, iconAt } from './wheel.js';
import { makeWear, WEAR, isArmor, usedKey, wornOf, stateOf, keenOf } from './wear.js';
import ARM_WORDS from './data/arms.words.json';
import { ARMS, HAND_WEAPONS, TORCH, armOf, bothHands, landSound, stopSound } from './arms.js';
import { makeCrimes, LAW, LAW_WORDS, ON_WATCH, familyOf } from './crimes.js';
import { makeCaught, CAUGHT } from './caught.js';
import { HUNT, makeWatch, WATCH } from './watch.js';
import { makeLockup, LOCKUP } from './lockup.js';
import { makeAmends, AMENDS } from './amends.js';
import { makeRumour, RUMOUR } from './rumour.js';
import { watchShapes } from './gear.js';
import { makeSearch, SEARCH_WORDS } from './search.js';
import { RAG, HUMAN, DOG } from './ragdoll.js';
import { makePack } from './pack.js';
import { makeHandbook, betty } from './handbook.js';
import { makeNav } from './menunav.js';
import { makePlaces, PLACES } from './places.js';
import { makeAid, AID } from './aid.js';
import { makeBlaze, BLAZE } from './blaze.js';
import { Hurt, WOUNDED } from './hurt.js';
import { drawVisitorMap } from './visitormap.js';
import BOOK from './data/handbook.json';
import { makeShards, BREAKS, breaks } from './shards.js';
import { makeSparks } from './sparks.js';
import { struckMarks, markBody, bloodTick, washed, soil, readyBlood, bleedOn, marksOf as bloodOf, marksOn, bodyParts, HURT, MARKS as BLOODMARKS } from './blood.js';
import { makeFire, FIRE, FIRE_LOOK, char, fireRules, FIRE_SOURCES, FIRE_TUNING, FIRE_DAMAGE_TABLE, ENABLE_FIRE_DAMAGE_TABLE } from './fire.js';
import { burnRules, burnRate, burnOdds, BURN_MODEL } from './burn.js';
import { swingPose } from './blows.js';
import { BEAT, PARRY, WEAPONS, blowOf, finish, GUNS, shoot, shotChance, strike, ATTACKS, FIGHT, SIDES, COMBOS, COMBO, STAMINA, comboFor, hitChance, hitPower, targetAlong, inReach, partAt, THROWN, thrownStrike, thrownHard } from './combat.js';
import { creatureInfo, LAID } from './creature.js';
import { GRAPHICS_PRESETS, LIMITS, PLAYER, REPLACED } from './config.js';

const builders = { town: buildTown, pub: buildPub, store: buildStore };
for (const i of HOUSES_WITH_INSIDES) builders[`house-${i}`] = () => buildHouse(i);
const canvas = document.getElementById('game');
// Saves (src/save.js, D-095). What this device keeps whatever game is loaded: the settings, the count of visits
// and the last benchmark. (Saves from an earlier build are not played: a new game is started, and it says so. D-132.)
const device = loadDevice();
// The game this page starts from: the one chosen before a reload, else the game being played, else a new game.
// "The game being played" is the save last written or loaded on this device (`device.last`), and only if that is
// gone the newest by the clock: someone who loads an older save and plays on from it has left the later saves
// behind, and neither opening the game again nor dying should throw them back into those.
const bootId = takeBoot();
const lastUsed = () => (device.last && readSave(device.last)) || newestSave();
const first = bootId === 'new' ? null : (bootId && readSave(bootId)) || lastUsed();
if (first) device.last = first.meta.id;
const save = first ? first.data : blank(), found = !!first, tooOldNow = !first && bootId !== 'new' && oldSaves() > 0;
const firstSavedAt = first?.meta.at ?? null, firstArea = save.area, firstName = first?.meta.name ?? null;
device.launches++;
// (The game's parts were written when these three were in the save, and still find them there while it runs. They
// are the device's: `snapshot` leaves them out of every save that is written, and a save that is loaded brings none.)
save.settings = device.settings; save.launches = device.launches; save.lastBench = device.lastBench;
const settings = save.settings;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
paintWith(renderer);                              // (people on Jonah's and Wren's bodies are painted on the graphics card: src/base.js)
prof.attach(renderer.getContext());
renderer.shadowMap.type = THREE.PCFShadowMap;
applyFilter(renderer, settings.filter);
const scene = new THREE.Scene(), ready = makeReady(renderer, scene);      // (every paint's program made while a place loads, not in the middle of play: D-144)
scene.fog = new THREE.Fog(0xaab7b0, 30, 110);
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);
const hemi = new THREE.HemisphereLight(0xdfe8ee, 0x5a5346, 1);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });
sun.shadow.bias = -0.002;
scene.add(hemi, sun, sun.target);

const player = new Player(camera, canvas);
// The player's character sheet (src/character.js, D-063): attributes, skills, health and limbs, pack and gear.
/** Your sheet as it was saved, or a new one, dressed: what you were made in, where a save says nothing of clothes (D-148). */
const sheetOf = () => { const s = save.character ? Character.fromJSON(save.character) : newPlayer('', {}, save.look); if (s.bare) { delete s.bare; clothe(s, save.look?.base ? save.look : null); } return s; };
player.sheet = sheetOf();
/** The player's name follows the body chosen (D-108: Jonah or Wren); a save from before this takes the one that fits. */
const fixName = () => { if (save.look) player.sheet.name = nameFor(save.look.set); };
fixName();
const figure = makeFigure({ renderer, look: () => playerLook(), paint: (p) => { if (!condition.on) return; const v = clean.seen(); soil(p.body, v.top, v.bottom, { waist: WAIST * p.scale, scale: p.scale }); soil(p.headMesh, v.skin); } });      // (you, turning, in the Pack and on the You page: D-148)
const pack = makePack({ player, hud, figure });
// The player's own body (src/body.js, D-066): made from the look once the people have loaded, and again whenever the
// character creator changes it. The arms' short actions (reaching, throwing, shoving) start from what the player does.
const body = new PlayerBody(scene); body.onCue = (kind) => playSound(kind);      // (what is heard of a gun being loaded or worked, as it happens: src/gunhold.js)
let naked = false, undressed = false, dressedIn = '';      // (something was put on or taken off since your body was made: by you, or by whoever took it back, src/watch.js)
const wearing = () => WORN_AT.map((k) => kindOfKey(player.sheet.gear[k] || '')).join();
const makeBody = () => { undressed = false; dressedIn = wearing(); body.make(playerLook()); player.setEyeHeight(body.eyeHeight, body.scale, body.armLength); body.always = settings.arms === 'always'; };
/** You have put something on, or taken it off: heard at once, and seen on you as soon as the book is shut. */
pack.onWear = () => { undressed = true; playSound('bandage', 0.7); };
// (What lands on armor wears it: src/wear.js. Only yours, so far.)
onArmorHit((sheet, key, amount) => { if (sheet === player.sheet) wear.struck(key, amount); });
const _spark = new THREE.Vector3();
/** What a weapon sounds like coming down on the ground. */
const landDrop = (kind) => armOf(kind)?.sound?.[2] || 'barDrop';
/** Steel off steel, an arm's length in front of you: to your right (1), your left (-1), or the middle. */
function sparkAt(side) { const c = camera.position, sx = -Math.sin(player.yaw), sz = -Math.cos(player.yaw), rx = -sz, rz = sx; sparks.burst(_spark.set(c.x + sx * 0.6 + rx * side * 0.16, c.y - 0.02, c.z + sz * 0.6 + rz * side * 0.16), rx * side * 0.7 + sx * 0.3, rz * side * 0.7 + sz * 0.3); }
player.onAct = (kind, arg) => {
  if (kind === 'punch') {
    body.play('punch', arg.at, arg.side, { heavy: arg.heavy, windup: arg.windup, swing: arg.swing, bar: arg.bar });
    if (arg.bar) setTimeout(() => playSound('barSwing', arg.heavy ? 1 : 0.75), arg.windup * 450); else if (!arg.at) setTimeout(() => playSound('miss'), arg.windup * 700);
  }
  else if (kind === 'mark') { const A = body.act; if (A?.kind === 'punch' && A.t < A.peak) (A.at ??= arg.clone()).copy(arg); }
  // (A blow of theirs turned aside: the arm goes out to it, and steel throws sparks off steel. D-136.)
  else if (kind === 'turned') body.play('turned', null, arg.side, { swing: arg.way, bar: !!player.wields });
  else if (kind === 'parry') {
    body.play('parry', null, arg.side); hud.parry(true, true);
    if (arg.steel) sparkAt(arg.side);
  }
  else if (kind === 'dodge') playSound('dodge');
  // What your feet and the water sound like (D-085, Matt's recordings): a step by what is under it, a landing, going
  // in, each stroke. `arg` is how loud beside a running step, a hard landing, a fast dive, a full stroke.
  else if (kind === 'step') playSound(STEP_SOUND[underfoot()] || 'stepDirt', arg);
  else if (kind === 'land') { playSound('land', Math.min(1, 0.4 + arg / 10)); }
  else if (kind === 'splash') playSound('splash', 0.5 + 0.5 * arg);
  else if (kind === 'stroke') playSound('swim', arg);
  else if (kind === 'rung') playSound('rung', arg);
  else if (kind === 'pick') playSound('pickup', 0.7);
  else if (kind === 'throw') body.play('throw', null, 1, { windup: arg.wind, swing: arg.style });     // (drawn back, brought forward, let go: D-091)
  else if (kind === 'threw') playSound('miss', arg.style === 'heave' ? 0.7 : 0.45);                 // the swish of it leaving the hand
  else if (kind === 'stumble') playSound(STEP_SOUND[underfoot()] || 'stepDirt', 0.9);      // (a misstep, with drink in you: D-159)
  else if (kind === 'struggle' || kind === 'getUp') { /* (no sound of their own yet) */ }
  // (Nola's Trick; and what was in their hand knocked out of it, as Gus showed you: D-161.)
  else if (kind === 'trip') playSound('miss', 0.6);
  else if (kind === 'disarm') { playSound('counter', 0.8); rumble('counter'); setTimeout(() => playSound(landDrop(arg.kind), 0.8), 380); }
  else body.play(kind, arg);
};
const AIR_SHORE = 70;     // metres back from the water over which the waves fall to their quietest
const STEP_SOUND = { dirt: 'stepDirt', gravel: 'stepGravel', stone: 'stepStone', wood: 'stepWood' };
/** What you are standing on: the place says (the town knows its street, beach and boards); indoors it is boards. */
const underfoot = () => (area?.surfaceAt ? area.surfaceAt(player.pos.x, player.pos.z, player.pos.y - PLAYER.halfHeight - PLAYER.radius) : 'wood');
/** A sound made somewhere in the place (the dog, a sign, a crate, a wound): quieter the further off it is, and not at all past `reach` metres. */
const soundAt = (kind, pos, vol = 1, reach = 40, pitch = 1) => {
  const d = Math.hypot(pos.x - player.pos.x, pos.z - player.pos.z); if (d > reach) return;
  playSound(kind, vol * heardAt(d) * Math.max(0, 1 - d / reach), pitch);
};
// Other people's steps (D-088): heard near you, by what is under them, a run louder and from further off than a
// walk. walk, run: how loud beside you, and from how many metres at all. most, within: no more than `most` of
// them start in any `within` seconds (a crowd's feet are a patter, and each is a sound to start).
// (watch: the watch's boots in the quiet of the night, so that you hear them before they see you: D-151.)
const OTHERS_STEPS = { walk: [0.3, 9], run: [0.6, 15], watch: [0.5, 15], most: 4, within: 0.25 };
const stepsHeard = [];
const stepOf = (who) => {
  const now = performance.now() / 1000; while (stepsHeard.length && now - stepsHeard[0] > OTHERS_STEPS.within) stepsHeard.shift();
  if (stepsHeard.length >= OTHERS_STEPS.most) return;
  const p = who.obj.position, [vol, reach] = who.currentName === 'Jog_Fwd_Loop' || who.currentName === 'Sprint_Loop' ? OTHERS_STEPS.run : who.gear && dayness(clock.hour) < 0.3 ? OTHERS_STEPS.watch : OTHERS_STEPS.walk;
  if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > reach) return;
  stepsHeard.push(now);
  soundAt(STEP_SOUND[area.surfaceAt ? area.surfaceAt(p.x, p.z, p.y) : 'wood'] || 'stepDirt', p, vol, reach);
};
/** A man's or a woman's recording of a kind of sound (`what`: 'pain' a light blow, 'hurt' a hard one, 'down' going down, 'groan'). */
const voiceOf = (n, what) => what + (n.walk === 'Walk_F_Loop' ? 'Woman' : 'Man');
/** How high somebody's own voice is, the same every time: 0.92 to 1.08 of the recording's (D-135). */
const pitchOf = (n) => 0.92 + ((Math.abs(n.index | 0) * 7) % 17) / 100;
// A blow of yours has arrived on someone or something: the arm holds for a beat and it is heard.
// (And felt: a controller shakes with it, D-077.)
/** What you just did to `who` was a crime if they meant you no harm: an attack, or a killing (src/witness.js). */
function wronged(who, res, saw = null) {
  if (!who?.agent || !who.sheet || who.kindName || !res?.hit || res.corpse || res.attack === 'shove') return;
  // (Fighting the drifter is nobody's business. Killing him on his knees is: whoever sees it thinks the less of you. D-137.)
  if (who.gunman) { if ((res.begging || res.onHurt) && res.down && res.lethal) witness.outlaw(who); return; }
  // (Somebody who came at you to help a neighbor asked for it: that is no crime of yours. And some of those who see a
  // fistfight stay to watch it: src/brawl.js, D-133.)
  const kills = res.down && res.lethal; if (who.helps && !kills) return;
  witness.crime(kills ? 'killing' : 'assault', who, saw, kills || res.shot ? false : (n) => brawl.stays(n, who, res), res.begging ? 'knees' : res.onHurt ? 'hurt' : res.bled ? 'bled' : false);
}
/** A blow of something in the hand, landing: a bar's thud, or a blade's or a limb's wet one (D-137). */
function blowSound(res, big, at = null, met = null) {
  const v = res.blocked && !res.clash ? 0.6 : big || res.finish ? 1 : 0.85, say = (k, x) => (at ? soundAt(k, at, x, 24) : playSound(k, x)), own = landSound(res.weapon);
  // (Each has its own from build B on: src/arms.js, D-141.)
  if (res.clash) say(stopSound(res.weapon, met), v); else if (own === 'knifeHit') { say(own, v); if (big || res.stab) say('splat', v * 0.6); } else if (res.blade || res.soft) { say('splat', v); say(big ? 'heavy' : 'hit', v * 0.6); } else say(own, v);
}
player.onImpact = (res, who, kind) => {
  wronged(who, res); if (kind !== 'shove') wear.landed(res, kind === 'heavy');
  if (res) area.noise(player.pos, SENSES.noise.blow, player, 'blow');
  if (kind !== 'shove') body.impact(kind === 'heavy' || !!res?.combo);
  const landed = res && res.hit && !res.parried && !res.dodged, big = kind === 'heavy' || !!res?.combo;
  // (The pry bar has its own: steel on steel, on an arm, or home. A swing of it that misses has been heard already. D-133.)
  if (res?.parried) { const steel = !!res.weapon && !!who?.wields; playSound(steel ? stopSound(res.weapon, who.wields) : 'block', 1); if (!steel) playSound('counter', 0.6); rumble('blocked'); if (steel) sparkAt(res.side === 'left' ? -1 : res.side === 'right' ? 1 : 0); }
  else if (res?.weapon) { if (landed) blowSound(res, big, null, who?.wields); }
  else playSound(!res ? 'knock' : !landed ? 'miss' : res.blocked ? 'block' : big ? 'heavy' : 'hit');
  if (!res) rumble('knock'); else if (landed) rumble(res.blocked ? 'blocked' : res.combo ? 'combo' : big ? 'heavy' : 'hit');
  // (What has bled has bled on you too: src/body.js, stain.)
  if (gore.on && landed && who && !who.kindName && !res.clash && (res.weapon ? !res.blocked && !res.soft : (who._took?.head || 0) > HURT.nose && res.side !== 'body')) body.stain(res, player.punchSide);
  // (They hit the ground a moment after the blow. Someone gone limp makes the sound when they really land: D-119.)
  if (res?.floored && !who?.rag?.active) setTimeout(() => playSound('fall'), 380);
};
// The revolver (D-080): what a shot does on screen and in your ears, and the counter of rounds.
const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8cdb8, transparent: true, opacity: 0, depthWrite: false }));
puff.visible = false; scene.add(puff); let puffT = 0;
let gunTold = false, gunLast = 'revolver';
// Blood and what a killing round takes off (D-081; src/gore.js). A wound bleeds by what made it (`gore` on the
// attack or the gun); a person or a dog that dies of it lies in a pool; a killing round to the head, an arm or a
// leg of a person can take it off, and one to a dog's leg (D-138). Never the player.
const gore = makeGore(scene); gore.eye = camera.position;
// Things that break (D-091; src/shards.js): the pieces, the sound of it (Matt's own, made with Ludo.ai: one for
// each kind of thing, and another for glass that breaks on a person), and the crash for whoever is listening.
// (The crash is nobody's: those who hear it look to where it was, not to you.)
const shards = makeShards(scene), sparks = makeSparks(scene);
const broke = (kind, at, vel, on, by, d = null) => {
  const K = BREAKS[kind]; if (!K) return;
  law.broke(d, by);                                         // (somebody's, and you broke it: src/owners.js)
  const floor = area.floorAt(at.x, at.y + 0.1, at.z);
  shards.burst(kind, at, vel, floor);
  // A lantern's oil catches more often than not (FIRE.chance): a small fire where it broke; on a person, they are alight.
  // With the fire-damage table on (D-093) the thing's own entry decides who it sets alight, and it always lights:
  // the entry's chances are the whole of it. Off, FIRE.chance is how often the oil catches at all.
  const rules = K.fire && fireRules.on ? burnRules(FIRE_SOURCES[kind]) : null;
  // (A molotov whose rag nobody has lit is a bottle of oil: it breaks, and that is all, unless it breaks in a fire. And nothing burns on the water. D-138.)
  const inFire = fire.fires.some((F) => Math.hypot(F.at.x - at.x, F.at.z - at.z) < F.r + 0.3 && Math.abs(F.floor - floor) < 0.8), sunk = !!area.landAt(at.x, at.y + 0.1, at.z)?.wet;
  const lit = !!K.fire && !sunk && (kind !== 'molotov' || !!d?.lit || !d || inFire) && (!!rules || (fireDice || Math.random)() < FIRE.chance);
  soundAt(lit ? K.fireSound : on && K.onBody ? K.onBody : K.sound, at, 1, 45);
  area.noise(at, K.loud, null, 'crash');
  if (lit) { setFire(at, floor, by, on, rules, kind === 'molotov' ? BLAZE.molotov : null); if (kind === 'molotov' && !on) wildfire.struck(at, vel); }
};
// Fire (D-091; src/fire.js). A fire on the ground hurts whoever stands in it and sets alight people who walk into it,
// from the feet up. On a person the fire spreads until it is all over them, unless they get it out in water or by
// rolling (src/npc.js `ignite`); it burns them as it goes, more the more of them is alight, and what it has burned
// shows: darkened, with patches of burned flesh. People near a new fire, or near someone alight, run from it. Fire
// kills: whoever it takes the last health from, or gets all over, is dead, not knocked out.
const fire = makeFire(scene);
const wildfire = makeBlaze({ area: () => area, fire, gore, player, shards, law: { broke: (d, by) => law.broke(d, by) }, soundAt: (...a) => soundAt(...a), on: () => !bench.active });
fire.leaves = (F) => wildfire.leaves(F);
// A torch (D-141, src/torch.js). Whoever one lands on may catch, by the lantern's row of the table: there is less to burn, and none of it is splashed about.
const torches = makeTorches({ player, area: () => area, fire, soundAt: (...a) => soundAt(...a), hush: () => bench.active, oil: () => oil, carries: () => carriesLight(), tell: () => hud.toast(ARM_WORDS.burnt.now, 2600),
  setAlight: (who, part) => { if (fire.full || !who.ignite(player, part, { rules: fireRules.on ? burnRules('oil_lantern') : null, engulfed: false })) return false; fire.ignite(who); wronged(who, { hit: true }); return true; } });
// The fire-damage table (D-093, src/fire.js) is off unless its flag is set in the code or Matt turns it on in the menu.
fireRules.on = ENABLE_FIRE_DAMAGE_TABLE;
let fireDice = null, fireAcc = 0, fireTold = 0;
const firePlace = (at) => ({ sheet: { alive: true }, fightPos: (o) => o.set(at.x, at.y + 0.9, at.z) });       // (somewhere to run from, as a person is)
function setFire(at, floor, by, on = null, rules = null, size = null) {
  if (typeof rules === 'string') rules = burnRules(rules);            // (a test names the entry: 'molotov')
  const toss = fireDice || Math.random;
  // (On a person the oil is on them, where it landed: they burn, and the ground under them does not.)
  // By the table (D-093) a hit on the body, the head or an arm is a direct hit and one at the legs a splash, and
  // each has its chance of setting them alight; someone it fails to set alight has the fire at their feet instead.
  let caught = false, spared = null;
  if (on?.ignite && !fire.full) {
    const part = partAt(at.y - on.obj.position.y, 1.75 * (on.scale || 1));
    if (!rules) caught = on.ignite(by, part);
    else { const odds = rules.row[/Leg$/.test(part) ? 'splash' : 'direct']; if (toss() < odds.ignite) caught = on.ignite(by, part, { rules, engulfed: toss() < odds.engulfed }); else spared = on; }
  }
  if (caught) { fire.ignite(on); if (by === player) wronged(on, { hit: true }); }
  // (A molotov has oil enough for the one it lands on and the ground they stand on.)
  const F = caught && !size ? { at: new THREE.Vector3(at.x, floor, at.z) } : fire.start(at, floor, by, size?.life, size ? { r: size.r } : {});
  if ((!caught || size) && rules) {
    // The fire on the ground keeps its entry, and who has had their chance with it: each person is tried once,
    // when it breaks beside them (a splash) or when they first step in it, and not again.
    F.rules = rules; F.tried = new Set(spared ? [spared] : caught ? [on] : []);
    for (const n of area.npcs) {
      if (n === on || !n.sheet?.alive || n.burning || n.left || Math.abs(n.obj.position.y - floor) > 1.2 || Math.hypot(n.obj.position.x - at.x, n.obj.position.z - at.z) > Math.max(FIRE_TUNING.splash, size ? size.r + 0.7 : 0)) continue;
      if (fire.full) break;
      F.tried.add(n);
      if (toss() < rules.row.splash.ignite && n.ignite?.(by, 'feet', { rules, engulfed: toss() < rules.row.splash.engulfed })) { fire.ignite(n); if (by === player) wronged(n, { hit: true }); }
    }
  }
  // (Whoever is near and awake wants no part of it.)
  for (const n of area.npcs) if (n !== on && n.senses && !n.gunman && n.sheet?.alive && Math.hypot(n.obj.position.x - at.x, n.obj.position.z - at.z) < FIRE.scare) n.scare(firePlace(F.at), FIRE.calm);
  return F;
}
/** Every frame the flames are drawn; a few times a second: who is standing in a fire, and what burning does to who is alight. */
function fireTick(dt) {
  wildfire.tick(dt); torches.tick(dt); spears.tick(dt); flares.tick(dt); fire.tick(dt, camera.position);
  if (!fire.burning || (fireAcc += dt) < FIRE.every) return;
  const step = fireAcc; fireAcc = 0; wildfire.warm(step);
  for (const F of fire.fires) {
    if (F.t < 0.2 || F.t > F.life - 0.8) continue;
    const feet = player.pos.y - PLAYER.halfHeight - PLAYER.radius;
    if (!player.gone && player.sheet.alive && !bench.active && Math.hypot(player.pos.x - F.at.x, player.pos.z - F.at.z) < F.r && Math.abs(feet - F.floor) < 1.2) {
      player.sheet.hurt(FIRE.hurt * step); hud.hurt(); playSound('hurt', 0.4);
      if (!player.sheet.alive) die(null, { fire: true });
      if (performance.now() - fireTold > 6000) { fireTold = performance.now(); hud.toast('You are standing in fire.', 1800); }
    }
    for (const n of area.npcs) {
      if (!n.sheet?.alive || n.burning || n.left || (n.burnedAt && performance.now() - n.burnedAt < FIRE.spare * 1000) || Math.abs(n.obj.position.y - F.floor) > 1.2 || Math.hypot(n.obj.position.x - F.at.x, n.obj.position.z - F.at.z) > F.r) continue;
      if (fire.full) continue;
      // (By the table, D-093, stepping in burning oil is a splash: one chance for each person with each fire.)
      if (F.rules) {
        if (F.tried.has(n)) continue;
        F.tried.add(n);
        const toss = fireDice || Math.random, odds = F.rules.row.splash;
        if (toss() < odds.ignite && n.ignite?.(F.by, 'feet', { rules: F.rules, engulfed: toss() < odds.engulfed })) fire.ignite(n);
      } else if (n.ignite?.(F.by, 'feet')) fire.ignite(n);
    }
    for (const c of area.creatures) {
      if (!c.sheet.alive || Math.hypot(c.obj.position.x - F.at.x, c.obj.position.z - F.at.z) > F.r) continue;
      const dmg = FIRE.hurt * step; c.sheet.hurt(dmg, null, { fire: true }); c.onStruck?.({ hit: true, damage: dmg, lethal: true, down: !c.sheet.alive, attack: 'fire', push: 0, stagger: 0.2 }, F.by || player);
    }
  }
  for (const P of fire.people) {
    const n = P.npc, B = n.burning;
    if (!B || B.out || n.gone) continue;
    // What the fire has done shows, on the living and on a body that burns on: darker, and burned flesh where it is well alight.
    char(n, B.mean * 0.95); fire.scar(n, B.level);
    if (!n.sheet?.alive) continue;
    // (What burning costs each second: more the further it has spread; by the table, D-093, more for a hotter fire
    // and for someone engulfed. src/burn.js has the sum.)
    n.sheet.hurt(burnRate(B.spread, B.rules, B.engulfed) * step, null, { fire: true });
    if (!n.sheet.alive) { const dies = !n.spared; n.die(B.by); if (B.by === player) wronged(n, { hit: true, down: true, lethal: dies }); }
  }
}
// What glows when you are near it: what goes in a pack and is more than junk (a weapon, rounds, a note, gear, aid).
const worth = (d) => { const it = item(kindOf(d.id)); return !it.handsOnly && it.kind !== 'junk' && !d.job; };
/**
 * What a weapon in the hand takes off or breaks (D-137). A blade: Matt, Dec 24: "we should do it by health so the fights aren't so easy. I don't want it to be to
 * easy to take off a limb": only a heavy swing at somebody with less than `under` of their health left takes an arm or a leg off the living, `living` of the time; a
 * head only as it kills, or afterwards. kill, dead: how often a part goes as they die of it and once they are dead, [a light one, a heavy one]. A blunt one caves the
 * head in as it kills (his card: "Caves in at the end"), and a little further with each blow after that.
 */
const BLADE = { under: 0.25, living: 0.6, kill: [0.25, 0.8], dead: [0.35, 0.9] };
function blowCuts(who, res, at, dir, floor) {
  const h = res.heavy || res.finish ? 1 : 0, side = res.side, fatal = res.down && res.lethal, dead = !!res.corpse;
  if (res.blade && !res.chop) return null;                   // (a point, or something too light to take anything off: D-141)
  if (!res.blade) { if (!res.soft && side !== 'body' && (fatal || dead) && gore.head(who, at, dir, 0, floor, { blunt: true })) soundAt('splatCrunch', at, dead ? 0.7 : 1, 26); return null; }
  const S = who.severed || {}, left = !S.leftArm, right = !S.rightArm, arm = side === 'right' ? (left ? 'leftArm' : null) : side === 'left' ? (right ? 'rightArm' : null) : left && (!right || Math.random() < 0.5) ? 'leftArm' : right ? 'rightArm' : null;      // (a swing from your right meets their left side)
  const leg = !S.leftLeg && (S.rightLeg || Math.random() < 0.5) ? 'leftLeg' : !S.rightLeg ? 'rightLeg' : null;
  let part = null;
  if (fatal || dead) { if (Math.random() < (dead ? BLADE.dead : BLADE.kill)[h]) part = side === 'body' ? leg || arm : side === 'head' && Math.random() < 0.5 ? arm : S.head ? arm : 'head'; }
  else if (!res.down && h && !res.blocked && who.sheet.health <= who.sheet.maxHealth * BLADE.under && Math.random() < BLADE.living) part = side === 'body' ? leg : arm;
  if (!part || !gore.sever(who, part, dir, area)) return null;
  gore.burst(at, dir, GORE.drops, floor); soundAt('splatCrunch', at, 1, 30); return !fatal && !dead ? part : null;
}
/**
 * The dog (D-138): a round in a leg, or a heavy swing of a blade when it is nearly done, can take that leg off, as often as a person's; as it dies, or afterwards, its
 * head too, to a blade. `at` is where it was struck: with no leg named, the nearest one to that.
 */
function dogCuts(who, res, at, dir, floor) {
  if (!who.body?.skeleton || !(res.shot || res.chop)) return null;
  const g = res.gore || 0, S = who.severed || {}, over = !!res.corpse || (res.down && res.lethal), h = res.heavy ? 1 : 0; let part = res.leg || (/Left|Right/.test(res.part || '') ? res.part : null);
  if (res.shot) { if (!part || (res.pellets && !(res.near && over)) || Math.random() >= (over ? GORE.sever.limb : GORE.sever.living) * g) return null; }
  else {
    const odds = over || res.hurt ? BLADE[res.corpse ? 'dead' : 'kill'][h] : h && who.sheet.health <= who.sheet.maxHealth * BLADE.under ? BLADE.living : 0; if (Math.random() >= odds) return null;
    if (over && res.side !== 'body' && !S.head && Math.random() < 0.5) part = 'head';
    else { let near = Infinity; for (const [p, n] of [['frontLeft', 'frontLwrL'], ['frontRight', 'frontLwrR'], ['rearLeft', 'rearLwrL'], ['rearRight', 'rearLwrR']]) { if (S[p]) continue; const b = who.obj.getObjectByName(n); if (!b) continue; const q = b.getWorldPosition(new THREE.Vector3()), d = Math.hypot(q.x - at.x, q.z - at.z); if (d < near) { near = d; part = p; } } }
  }
  if (!part || !gore.sever(who, part, dir, area)) return null;
  gore.burst(at, dir, GORE.drops, floor); soundAt('splatCrunch', at, 1, 30); return part;
}
/** Where a blow in the hand met them: the near side of the head, on the side it came from, or the ribs. */
function struckAt(who, res, dx, dz) {
  if (who.kindName || !who.headAt || !who.lieLine) return null; const [H, P] = who.lieLine(), k = who.scale || 1, body = res.side === 'body', o = body ? H.clone().lerp(P, 0.5) : H.clone();
  const sg = res.side === 'left' ? -1 : res.side === 'right' ? 1 : 0, r = (body ? 0.13 : 0.095) * k, a = sg ? 0.7 : 1, b = sg ? 0.72 : 0;       // (a swing from your right meets the side of them that is to your right: the cheek and the temple)
  if (who.lying) { o.y += r; return o; }
  o.x += (-dx * a - dz * sg * b) * r; o.z += (-dz * a + dx * sg * b) * r; if (!body) o.y += (res.weapon ? (sg ? 0.045 : 0.1) : sg ? 0.02 : 0.01) * k; return o;
}
function wound(who, res, by) {
  // (A light fist draws no blood that flies, but it bruises.)
  const g = res.gore || 0; if (!res.hit || !gore.on || (!g && (res.shot || res.harmless || res.attack === 'shove' || res.attack === 'fire' || res.thrown || who.kindName))) return;
  const p = who.obj.position, from = by?.obj?.position || by?.pos || player.pos, tall = who.kindName ? 0.7 : 1.75 * (who.scale || 1);
  let dx = p.x - from.x, dz = p.z - from.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  // Where: the round's own landing place, or the face or the belly a fist went for.
  // (A blow in the hand: on their own head, wherever it is, or their chest: D-137.)
  const at = res.at || struckAt(who, res, dx, dz) || { x: p.x - dx * 0.16, y: p.y + tall * (res.side === 'body' ? 0.62 : 0.88), z: p.z - dz * 0.16 }, dir = { x: dx, z: dz };
  // (A charge of shot, close enough to take something off (Matt's card, Dec 26: "Yes, close up", GUNS.close): whichever of an arm, a leg or the head had any of it. D-142.)
  const over = res.corpse || (res.down && res.lethal), nearly = !over && !!res.near && who.sheet.health < who.sheet.maxHealth * WOUNDED.low, some = res.near && (over || nearly) ? Object.keys(res.parts).filter((k) => k !== 'body' && !(who.severed || {})[k] && (over || k !== 'head')) : [], floor = area.floorAt(p.x, p.y, p.z), part = some.length ? some.sort((a, b) => res.parts[b] - res.parts[a])[0] : res.part, human = !who.kindName && !!who.mesh && !who.spared, limb = !!part && part !== 'body';
  gore.burst(at, dir, GORE.drops * g, floor);                 // drops, and the wall behind (src/gore.js)
  if (!res.shot && who.headAt && !who.kindName) struckMarks(who, res, at, dx, dz);      // what it leaves on them (src/blood.js, D-137)
  // A round leaves its mark on the body it went through, and is heard going in (D-085, D-086).
  if (res.shot) { for (const q of res.points ? res.points.slice(0, 3) : [at]) gore.wound(who, q, dir, q.part || part || 'body'); soundAt('splat', at, 0.5 + 0.5 * Math.min(1, g), 25); if (condition.on && !who.kindName && Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < CLEAN.spill.near[0]) clean.bloody(CLEAN.spill.near[1] * 0.3, CLEAN.spill.near[1]); }      // (that near, some of it is on you: D-160)
  /** The part comes off: more blood, and the sound of it. */
  // (A head does not come off whole to a round: it bursts or caves in, D-090.)
  const cut = () => {
    if (part === 'head') { const how = gore.head(who, at, dir, Math.hypot(p.x - from.x, p.z - from.z), floor); if (how) soundAt('splatCrunch', at, 1, 30); return how; }
    const piece = gore.sever(who, part, dir, area); if (piece) { gore.burst(at, dir, GORE.drops, floor); soundAt('splatCrunch', at, 1, 30); } return piece;
  };
  if (who.kindName) { const cut = dogCuts(who, res, at, dir, floor); if (cut) res.maimed = cut; }
  if (res.weapon && !res.shot && human) { const cut = blowCuts(who, res, at, dir, floor); if (cut) res.maimed = cut; }
  const odds = res.pellets ? (res.near ? 0.92 : 0) : (part === 'head' ? GORE.sever.head : GORE.sever.limb) * g;      // (further off than that, or not killed by it, shot takes nothing off)
  // A body already dead: it bleeds again, and a round to its head, an arm or a leg can take that off.
  if (res.corpse) { if (limb && human && Math.random() < odds) cut(); return; }
  if (!res.down) {
    // Alive: a round to an arm or a leg can take it off all the same, and they bleed to death of it (src/npc.js maim).
    // (By shot, only from close, and only somebody it has all but finished.)
    if (res.shot && limb && part !== 'head' && human && Math.random() < (res.pellets ? (nearly ? odds : 0) : GORE.sever.living * g) && cut()) res.maimed = part;
    return;
  }
  // (The blood pools under them where they come to rest, not where they stood when it happened: D-119, src/bodies.js.)
  if (who.limp) who.poolOwed = true; else gore.pool(p.x + dx * 0.45, area.floorAt(p.x + dx * 0.45, p.y, p.z + dz * 0.45), p.z + dz * 0.45);
  if (res.shot && limb && human && Math.random() < odds) cut();
}
/** Someone bleeding from a lost limb: a mark on the ground where they are now and then, and a pool where it ends. */
function bleeds(who, last, by = null) {
  // (Dying of a wound you gave is your killing, as much as if the round had done it at once: whoever sees it knows.)
  // (And whoever saw you do it knows it too, though you are long gone: D-138.)
  if (last && by === player) { const saw = who.crimeRec?.by || [], now = area.witnesses(who); wronged(who, { hit: true, down: true, lethal: true, bled: true }, saw.length ? [...new Set([...saw, ...now])] : now); if (Math.hypot(who.obj.position.x - player.pos.x, who.obj.position.z - player.pos.z) < 40) hud.foe(who, whoIs(who), 'has bled to death'); }
  if (!gore.on) return;
  const p = who.hurt?.at || who.obj.position, w = who.hurt ? 0.24 : 0.5, x = p.x + (Math.random() - 0.5) * w, z = p.z + (Math.random() - 0.5) * w, floor = area.floorAt(x, p.y, z);
  if (last) gore.pool(x, floor, z); else gore.stain(x, floor, z, 0.03 + Math.random() * 0.05);
}

/** The hole a round makes in whatever still thing it meets, along a line (D-138; src/gore.js `hole`). None in the sea. */
function holeAt(from, dir, reach, size = 1) {
  const hit = area.wallAt(from, dir, reach), W = area.water; if (!hit) return null;
  // (Into the water: a splash where it goes in, and no mark on the bottom.)
  if (W && hit.point.y < W.level - 0.1) { const t = Math.max(0, Math.min(hit.dist, (from.y - W.level) / Math.max(1e-3, -dir.y))); area.splash?.(from.x + dir.x * t, from.z + dir.z * t, 0.2); return null; }
  gore.hole(hit.point, hit.normal, (hit.normal.y > 0.8 ? 0.055 : 0.056) * size); return hit; }
/** How loud something `d` metres away is beside the same thing in your hand. */
const heardAt = (d) => Math.max(0.12, 1 / (1 + d / 14));
/** What the first shot of a gun found, and whoever else its shot did (D-142): what is said of it, and what comes of it. */
function shotSaid(m, saw, name) {
  const res = m.res, part = m.part === 'head' ? 'in the head' : m.part === 'body' ? '' : m.part.endsWith('Arm') ? 'in the arm' : 'in the leg';
  hud.foe(m.who, whoIs(m.who), `shot ${part}: ${Math.round(res.damage)}${res.down ? (m.who.kindName ? ': it is dead' : res.lethal === false ? ': knocked out' : ': dead') : m.who.kindName && res.maimed ? ': its leg is off' : res.hurt ? ': badly hurt' : m.who.kindName ? '' : res.maimed ? (m.part.endsWith('Leg') ? ': their leg is off' : ': their arm is off') : m.part.endsWith('Leg') ? ': they limp' : m.part.endsWith('Arm') ? ': their arm is useless' : ''}`.replace('shot :', 'shot:'));
  wronged(m.who, res, saw);
}
const EMPTY = GUN_WORDS.empty, gunOf = () => GUNS[player.gun.kind];
player.onGun = (what, arg) => {
  const kind = player.gun.kind, R = GUNS[kind];
  if (what === 'fire') {
    body.shot(); playSound(R.sound); rumble(R.loud < 20 ? 'knock' : 'heavy'); wear.used(1, kind);
    const from = body.muzzle(new THREE.Vector3()) || camera.position.clone(), hits = [arg, ...(arg.also || [])].filter((m) => m.who);
    for (const m of hits) {
      if (!m.corpse) shotSaid(m, arg.saw);
      // (A round into a body lying there moves it, D-119.)
      else { const d = m.dir; m.who.limpKnock?.(m.part || 'body', { x: d.x * RAG.push.shot * 0.45, y: 0.25, z: d.z * RAG.push.shot * 0.45 }); }
    }
    if (!arg.who && !arg.sky && !R.burns) { puff.position.copy(arg.point); puff.visible = true; puffT = 0.25; }
    // (The holes it makes: one for a round, one for each pellet that found nobody; a spear stays where it went in, and a flare burns there.)
    const gone = (m) => m.dist >= R.range - 0.5, c = camera.position; let struck = null;
    for (const m of arg.all) if (!m.who && !m.knocked && !m.broke && !gone(m)) { struck = struck == null ? m.dist : Math.min(struck, m.dist); if (!R.keeps && !R.burns) holeAt(c, m.dir, m.dist + 0.2, R.pellets ? 0.6 : 1); }
    // (What it struck is heard from where it struck: later and quieter the further off. Nothing, if it met nothing.)
    if (struck != null && !R.keeps && !R.burns) setTimeout(() => playSound('impact', heardAt(struck)), Math.min(300, struck / 340 * 1000));
    if (R.keeps) spears.fired(arg, from); if (R.burns) flares.fired(arg, from);
    // Everyone who hears it runs (src/npc.js onHeard). In Goodhaven a shot is a small offence if someone sees it
    // fired (D-092, src/owners.js); a round that hits a person is the larger crime above, and is not counted twice. (A flare sent up is neither.)
    if (!arg.sky && !hits.some((m) => !m.corpse && m.who.agent && !m.who.gunman)) law.shot(arg.saw);
    if (!arg.sky) brawl.fired();
  } else if (what === 'empty') { playSound('click'); if (player.sheet.count(R.rounds)) hud.toast(EMPTY.more, 1500); else { hud.toast(EMPTY.none, 1800); brawl.empty(); } }
  else if (what === 'dud') { playSound('click'); hud.toast(GUN_WORDS.clicked, 1600); }
  else if (what === 'reload') { body.loading(arg, player.gun.reloading); if (kind === 'revolver') playSound('reload'); }
  else if (what === 'norounds') hud.toast(player.gun.loaded ? 'No rounds to load.' : EMPTY.none, 1500);
  else if (what === 'draw') {
    body.fists = false; if (player.held) { if (longGun(kind)) player.putDown(); else player.toLeft(); }      // (one that takes both hands: whatever light you carry is set down first, still lit)
    const name = item(kind).name; if (!gunTold) { gunTold = true; hud.toast(`${name} out: click to fire, hold right click to aim, R to reload, 2 to put it away.`, 5200); } else if (gunLast !== kind) hud.toast(`${name}.`, 1400); gunLast = kind;
    if (player.gun.loaded === 0) player.reload(); brawl.drew();
  }
  else if (what === 'aimedAt') hud.toast('The drifter has his gun on you.', 1200);
};
// Locked on (D-077): the mark in the middle of the view shows where your next blow goes.
let lockTold = false;
player.onLock = (who) => {
  if (who && !lockTold) { lockTold = true; hud.toast('Locked on. Flick the mouse (or the right stick) left, right or down and your blows come from there until you flick another way; up is straight again. X or a middle click lets go.', 6400); }
};
player.onTired = (what) => what === 'swim' ? sceneLine(null, PERK_WORDS.swim, 2600) : hud.toast({ dodge: 'Too tired to dodge.', run: 'Out of breath. Walk until you have some back.', jump: 'Too tired to jump.' }[what] || 'Too tired for a heavy blow.', what === 'run' ? 2200 : 1400);
player.onThrownHit = (res, who, d) => {
  wronged(who, res); torches.hit(res, who, d);
  const then = res.down || res.out ? (who.kindName ? ': it is dead' : ': knocked out') : res.tripped ? ': tripped' : res.floored ? ': down they go' : '';
  hud.foe(who, whoIs(who), res.hit ? `your ${thingName(d.id)} hit for ${Math.round(res.damage)}${then}` : `your ${thingName(d.id)} missed`);
  playSound('hit');
  if ((res.floored || res.out) && !who.rag?.active) setTimeout(() => soundAt('fall', who.obj?.position || player.pos, 1, 30), 380);
};
// Knocked down (D-091): the thud of it, what to do about it (said once), and the bar that fills as you get up.
let downTold = false, downShown = -1;
player.onDown = (down) => {
  downShown = -1;
  if (!down) return;
  setTimeout(() => playSound('fall'), 120); rumble('hurtHeavy');
  if (!downTold) { downTold = true; hud.toast('Knocked down. Tap Space (or A on a controller) to get up. It takes more the more tired you are.', 5200); }
};
/** How far through bandaging somebody you are. */
const sharePrompt = (k) => `<span style="display:block;width:11em;height:.4em;margin:.2em auto;background:#0009;border-radius:.2em"><i style="display:block;width:${Math.round(k * 40) * 2.5}%;height:100%;background:#d8c9a0;border-radius:.2em"></i></span>`;
const tendPrompt = () => sharePrompt(aid.share);
/** What the prompt says while you are down: the key to tap and how far up you are (redrawn only when that changes). */
const downPrompt = () => {
  const D = player.down, pct = D.rising ? 100 : Math.round(D.up * 20) * 5;
  if (pct === downShown) return null;
  downShown = pct;
  return D.rising ? 'Getting up…' : `Tap <kbd>Space</kbd> to get up<span style="display:block;width:11em;height:.4em;margin:.45em auto 0;background:#0009;border-radius:.2em"><i style="display:block;width:${pct}%;height:100%;background:#d8c9a0;border-radius:.2em"></i></span>`;
};
// Fighting (src/combat.js, D-070): who you hit and what it did shows at the top of the screen; a blow that lands on
// you jolts your view and flashes red; at no health you black out and come to outside the pub.
const whoIs = (f) => f?.name || f?.sheet?.name || 'Townsperson';
player.onBlow = (res, who) => {
  if (res.finish) { hud.foe(who, whoIs(who), res.lethal ? 'killed' : 'still out cold'); return; }
  if (res.attack === 'trip') { hud.foe(who, whoIs(who), res.floored ? 'down they go' : ''); return; }      // (Nola's Trick: D-161)
  const W = res.weapon ? WEAPONS[res.weapon] : null;
  const what = res.combo ? `${res.combo}!` : res.blocked ? 'blocked: only' : res.broke ? 'through their guard:' : res.side && (W || res.side !== 'head') ? `${W ? W.sides[res.side] : SIDES[res.side].label}:` : res.heavy ? 'a heavy blow:' : 'you hit for';
  hud.foe(who, whoIs(who), res.hit ? `${what} ${Math.round(res.damage)}${who.kindName && res.maimed && !res.down ? ': its leg is off' : res.hurt ? ': badly hurt' : res.down ? (who.kindName ? ': it is dead' : res.lethal ? ': dead' : ': knocked out') : res.floored ? ': down they go' : res.opened ? ': they are open' : ''}` : res.parried ? 'they parried you' : res.dodged ? 'they got out of its way' : 'you missed');
};
player.onHurt = (res, by) => {
  if (res.hit || res.blocked) { takedown.stop(); washing.stop(); if (pocket.on) pocket.stop(); }      // (nobody goes on with any of it while somebody hits them)
  aid.hit(res, by);                                         // (you bleed of a bad one: src/aid.js, D-138)
  if (res.hit && !res.blocked && condition.on) clean.hurt(res.damage || 0, by?.kindName ? 'teeth' : res.shot ? 'shot' : res.blade ? 'blade' : 'blow');      // (and some of it is on what you have on: D-160)
  const how = by?.kindName ? 'bit' : 'hit';
  const limb = res.limb ? ' (' + res.limb.replace(/([A-Z])/, ' $1').toLowerCase() + ')' : '';
  hud.foe(by, whoIs(by), res.parried ? 'parried: they are open' : res.dodged ? 'you dodged it' : res.blocked ? `you blocked it: ${Math.round(res.damage)}${limb}` : res.hit ? `${res.broke ? 'through your guard: ' : ''}${how} you for ${Math.round(res.damage)}${limb}` : 'missed you');
  if (res.hit && !res.blocked) hud.hurt();                 // (the view is knocked by player.onStruck; your aim is never moved)
  playSound(res.weapon && res.hit ? (res.clash ? stopSound(res.weapon, player.wields) : landSound(res.weapon)) : res.parried ? 'counter' : res.dodged ? 'miss' : res.blocked ? 'block' : res.hit ? 'hurt' : 'miss', res.weapon && res.blocked && !res.clash ? 0.6 : 1);
  if (res.weapon && player.wields && (res.parried || res.blocked)) wear.used(WEAR.guard);      // (what stops a blow takes some of it: D-141)
  if (res.parried && res.weapon && player.wields) playSound(stopSound(res.weapon, player.wields));
  if (res.parried) rumble('counter'); else if (res.hit) rumble(res.blocked ? 'guard' : res.heavy ? 'hurtHeavy' : 'hurt');
  if (res.broke) hud.toast('Too tired to hold your guard.', 1400);
  // (A round through a limb puts it out of use: D-081.)
  if (res.shot && res.hit && res.limb && player.sheet.alive) hud.toast(res.limb.endsWith('Leg') ? 'Shot in the leg: you limp until it mends, or you bandage it.' : 'Shot in the arm: your aim shakes until it mends, or you bandage it.', 3600);
  // Matt's choices (Dec 19, D-095): "Death loads the last save. A knockout in a fistfight still has the player
  // come to where they fell." Someone's fists knock you out; a round, an animal's teeth or fire kill you.
  // (The drifter's pry bar knocks you out too, and he robs you: Matt's card, Dec 24. His gun kills.)
  // (Whatever the watch put you down with, they wanted you down, not dead: it is the lock-up. D-140.)
  if (!player.sheet.alive) { if ((!res.shot || by?.gear) && by?.agent && !by.kindName) blackOut(by); else die(by, res); }
};
/**
 * Knocked out (D-095, D-133): the dark, and you come round where you fell an hour later, sore, with the fight over
 * (the place is as it is by then: whoever was in it has gone back to their day, and blood has been cleared as on leaving).
 * The drifter goes through your pockets first (Matt's card, Dec 24: "Knocked out and robbed"): about a third of your
 * Betties, which are on him until you take them back. A quest may have you wake somewhere else, or later: `wakeAt(by)`
 * returns { area, pos, yaw, mins } or nothing.
 */
const KNOCKED = { mins: 60, dark: 2.6, health: 0.3, robbed: 1 / 3 };
let wakeAt = null;
/** Down from a long way up (D-161; Matt's cards, Jan 2): the thump of it, and what you say of it, if you can still say anything. */
player.onFell = (res) => {
  playSound('fall', Math.min(1, 0.55 + res.share * 0.6)); playSound('hurt' + myVoice(), Math.min(1, 0.5 + res.share * 0.5)); hud.hurt(); rumble(res.share > 0.4 ? 'hurtHeavy' : 'hurt'); lessons.stop(); wear.stop(); eat.stop(); binder.stop();
  if (!player.sheet.alive) { die(null, null); return; } const t = fresh_(PERK_WORDS.fell) || PERK_WORDS.fell[Math.floor(Math.random() * PERK_WORDS.fell.length)]; overboard.barks.put(null, { text: t }, { after: 0.7, late: 6 });
};
/** Somebody you have tripped: a fight, if it was not one already. */
player.onTrip = (res, n) => { playSound('hit', 0.6); rumble('hit'); if (!n.lesson) { wronged(n, res); area.noise(player.pos, SENSES.noise.blow, player, 'blow'); } setTimeout(() => playSound('fall', 0.8), 380); };
async function blackOut(by) {
  if (player.gone) return;
  if (bench.active) { player.sheet.health = player.sheet.maxHealth; return; }
  player.gone = true; body.fists = false; player.fistsUp = false; eHold = null;
  if (by?.gear) {
    const t = watch.line('got', by); hud.loading(true, 'You black out.', spoken(t)); await new Promise((r) => setTimeout(r, KNOCKED.dark * 1000)); player.sheet.health = 1;
    blackOut.last = { by: whoIs(by), lost: 0, watch: true, said: t }; await lockup.in(by, { carried: true }); return;
  }
  const said = brawl.beat(by), lost = by?.gunman ? Math.ceil((player.sheet.money || 0) * KNOCKED.robbed) : 0, else_ = wakeAt?.(by) || null, mins = else_?.mins ?? KNOCKED.mins;
  hud.loading(true, 'You black out.', said ? said.replace(/\*/g, '') : `${by?.person ? whoIs(by) : 'The ' + whoIs(by).toLowerCase()} got the better of you.`);
  await new Promise((r) => setTimeout(r, KNOCKED.dark * 1000));
  player.sheet.health = Math.round(player.sheet.maxHealth * KNOCKED.health); player.sheet.stamina = player.sheet.maxStamina * 0.5; player.puffed = false;       // you come round sore, not mended
  if (lost) { player.sheet.money -= lost; drifter.took = (drifter.took || 0) + lost; }
  clock.skip(mins); timer.skipped(mins); overboard.passed(mins); director.resync();
  const f = player.feet(), to = else_ || (area ? { area: area.id, pos: [f[0], f[1], f[2]], yaw: player.yaw } : { area: 'town', ...PUB_EXIT });
  await go(to.area || area?.id || 'town', { pos: to.pos, yaw: to.yaw || 0 });
  player.gone = false; blackOut.last = { by: whoIs(by), lost, mins, said };
  hud.toast(`${else_ ? 'You come to' : 'You come to where you fell'}, ${mins >= 60 ? (Math.round(mins / 60) === 1 ? 'an hour' : Math.round(mins / 60) + ' hours') + ' later, ' : ''}sore all over.${lost ? ` ${cash(lost)} of yours ${lost === 1 ? 'is' : 'are'} gone.` : ''}`, 6000);
}
/** Killed: the screen says so, and the last save loads: the one last written or loaded (`lastUsed`). With no save to load (a game not yet saved once), it is
 *  as a knockout: you come round outside the pub. */
let deaths = 0;
async function die(by, res) {
  if (player.gone) return;
  if (bench.active) { player.sheet.health = player.sheet.maxHealth; return; }        // (nobody dies of the benchmark)
  player.gone = true; body.fists = false; eHold = null; deaths++;
  const how = res?.fire ? 'You burned to death.' : res?.shot ? `${whoIs(by) === 'Townsperson' ? 'Someone' : 'The ' + whoIs(by).toLowerCase()} shot you dead.` : by ? `The ${whoIs(by).toLowerCase()} killed you.` : 'You are dead.';
  const last = lastUsed();
  hud.loading(true, 'You died.', last ? `${how} Loading your last save: ${last.meta.name}.` : how);
  await new Promise((r) => setTimeout(r, SAVES.dead * 1000));
  if (last && await restore(last.meta.id, 'You died. ')) return;
  player.sheet.health = Math.round(player.sheet.maxHealth * 0.3);
  await go('town', PUB_EXIT);
  player.gone = false;
  hud.toast('There was no save to go back to. You come to outside the pub, sore all over.', 6000);
}
// The player's look (the character creator, D-065). Saves from before the creator have none: the creator opens.
/** How you look: as you were made, in what you have on (src/items.js lookOf: nothing at all is an undershirt and drawers). */
const playerLook = () => { const l = { ...toBase(save.look || DEFAULT_PLAYER_LOOK), ...lookOf(naked ? {} : player.sheet.gear) }; return save.memory?.law?.marked ? { ...l, law: 'thief' } : l; };       // once the people have loaded (a look from before Jonah and Wren is moved over: D-130)
player.setLook(lookHeight(save.look || DEFAULT_PLAYER_LOOK));
// Tests and tools that load the game with an empty save add ?skipcreator to start with the default look instead.
const SKIP_CREATOR = new URLSearchParams(location.search).has('skipcreator');
const creator = makeCreator({ hud, canvas, onDone: (r) => {
  if (r) {
    save.look = r.look;
    if (r.mode === 'new') { player.sheet = newPlayer(r.name, r.attributes, r.look); beganAs(player.sheet, r.background, true); testPicks(); }
    else {
      // From the menu: the new name and attributes; skills keep what they have grown by since they started.
      const s = player.sheet, grown = Object.fromEntries(Object.keys(s.skills).map((k) => [k, s.skills[k] - s.startingSkill(k)]));
      s.name = r.name; Object.assign(s.attributes, r.attributes);
      for (const k of Object.keys(s.skills)) s.skills[k] = s.startingSkill(k) + Math.max(0, grown[k]);
      s.health = Math.min(s.health, s.maxHealth); clothe(s, r.look);
    }
    player.setLook(lookHeight(r.look));
    makeBody();
    doSave(r.mode === 'new' ? 'at the start' : 'on changing your character');
    hud.toast(r.mode === 'new' ? `Welcome home, ${r.name}.` : 'Character changed.');
  }
  resize();
  if (r?.mode === 'new') play(); else hud.menu(true);
} });
creator.onStep = (el) => { nav.enter(hud.$('cpanel')); if (el) nav.put(el); };
player.onSnag = (body) => hud.toast(body ? 'Something’s in the way. You lost your grip.' : 'It caught on something, so you let go.');
const bench = new Benchmark();
const freezes = makeFreezes({ renderer, prof, where: () => `${area?.label || '-'} ${clock.time()}, ${area?.npcs.length || 0} people${musicFight ? ', a fight' : ''}${talk.open ? ', talking' : ''}` });      // (what it was doing each time it stood still: D-144)
prof.start();      // play is timed all the while, for the benchmark's report (D-100; see playTiming)
const frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
let area = null, busy = true, frame = 0, loadMs = 0, lastSaveAt = firstSavedAt, saveNote = found ? 'loaded' : 'none yet', restoring = false;
// The benchmark's gunfight (v7, D-086): the game's own setting with blood at its limits. Six of the crowd nearest the
// middle of the street are shot dead (nobody is told: nothing of it reaches the save or anyone's memory), and come
// apart until as many parts lie about as may; while it is measured a round lands three times a second in one of the
// ten living nearest them, with its blood, the wall behind, its marks on the body and its sounds.
const gunfight = {
  begin() {
    gore.clear(); this.t = 0; this.cutT = 0; this.cuts = 0; this.rounds = 0;
    const mid = { x: 0, z: -12 }, near = area.npcs.filter((n) => !n.person && !n.gunman && n.mesh).sort((a, b) => Math.hypot(a.obj.position.x - mid.x, a.obj.position.z - mid.z) - Math.hypot(b.obj.position.x - mid.x, b.obj.position.z - mid.z));
    // (Sixteen of those on their feet are brought into the middle of the street, the six who die inside the ten who
    // do not, so that the fight is one place a camera can stand beside.)
    const up = near.filter((n) => n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot && n.spot.type !== 'sit' && n.spot.type !== 'sleep')).slice(0, 16);
    const ring = (n, i, count, r) => {
      const a = i / count * 6.283, q = area.onNav(mid.x + Math.sin(a) * r, 0, mid.z + Math.cos(a) * r * 1.6), yaw = Math.atan2(mid.x - q.x, mid.z - q.z);
      if (n.spot && !n.spot.temp) n.spot.claimedBy = null;
      n.agent.teleport({ x: q.x, y: q.y, z: q.z }); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.target = null; n.going = null;
      n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 60; n.play('Idle_Loop', { fade: 0 });
    };
    this.dead = up.slice(0, 6); this.live = up.slice(6);
    this.dead.forEach((n, i) => ring(n, i, this.dead.length, 1.3)); this.live.forEach((n, i) => ring(n, i + 0.5, this.live.length, 2.9));
    const told = area.onDeath; area.onDeath = null;
    for (const n of this.dead) { n.sheet.health = 0; n.die(); const p = n.obj.position; gore.pool(p.x, area.floorAt(p.x, p.y, p.z), p.z); }
    area.onDeath = told;
  },
  tick(dt) {
    if (!this.live) return;
    const PARTS = ['head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'];
    if ((this.cutT -= dt) <= 0 && gore.lying < GORE.pieces && this.cuts < 54) { this.cutT = 0.12; const n = this.dead[this.cuts % this.dead.length], a = Math.random() * 6.283; gore.sever(n, PARTS[Math.floor(this.cuts / this.dead.length) % PARTS.length], { x: Math.sin(a), z: Math.cos(a) }, area); this.cuts++; }
    if ((this.t -= dt) > 0 || !this.live.length) return;
    this.t = 0.33;
    const n = this.live[this.rounds++ % this.live.length], p = n.obj.position, a = Math.random() * 6.283, from = { x: p.x + Math.sin(a) * 6, y: 1.6, z: p.z + Math.cos(a) * 6 };
    const at = { x: p.x + Math.sin(a) * 0.25, y: p.y + (0.95 + Math.random() * 0.45) * (n.scale || 1), z: p.z + Math.cos(a) * 0.25 };
    wound(n, { hit: true, shot: true, gore: 1, part: 'body', at }, { pos: from });
    playSound('shot', 0.3);
  },
  /** How much blood there is now, for the benchmark's report. */
  count() { return { marks: gore.marks, parts: gore.lying, wounds: gore.wounds, flying: gore.flying }; },
  end() { this.live = null; this.dead = null; for (const d of [...area.dynamics]) if (d.gore) area.removeLoose(d); gore.clear(); },
};
// The benchmark's fire (v9, D-091): fire and breakage at their limits, in the middle of the street. Three fires on
// the ground that do not burn out; three bodies the fire is all over, held burning, with all their burned flesh;
// one after another of the living set alight, who run, roll and are put out or are not; and something breaking a
// few times a second, so that the pieces are at their limit too.
const blaze = {
  begin() {
    gore.clear(); shards.clear(); fire.clear(); this.t = 0; this.next = 0; this.breakT = 0; this.broken = 0; this.lit = 0;
    const mid = { x: 0, z: -12 }, near = area.npcs.filter((n) => !n.person && !n.gunman && n.mesh).sort((a, b) => Math.hypot(a.obj.position.x - mid.x, a.obj.position.z - mid.z) - Math.hypot(b.obj.position.x - mid.x, b.obj.position.z - mid.z));
    const up = near.filter((n) => n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot && n.spot.type !== 'sit' && n.spot.type !== 'sleep')).slice(0, 13);
    const ring = (n, i, count, r) => {
      const a = i / count * 6.283, q = area.onNav(mid.x + Math.sin(a) * r, 0, mid.z + Math.cos(a) * r * 1.6), yaw = Math.atan2(mid.x - q.x, mid.z - q.z);
      if (n.spot && !n.spot.temp) n.spot.claimedBy = null;
      n.agent.teleport({ x: q.x, y: q.y, z: q.z }); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.target = null; n.going = null;
      n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 60; n.play('Idle_Loop', { fade: 0 });
    };
    this.dead = up.slice(0, 3); this.live = up.slice(3);
    this.dead.forEach((n, i) => ring(n, i, this.dead.length, 1.5)); this.live.forEach((n, i) => ring(n, i + 0.5, this.live.length, 3.1));
    // (Nobody who dies in it is told to the town: `end` puts that back.)
    this.told = area.onDeath; this.place = area; area.onDeath = null;
    // (The three bodies have all their burned flesh from the start, and the broken pieces are at their limit.)
    for (const n of this.dead) { n.ignite(null, 'body'); n.burning.spread = 1; n.burning.hold = true; n.burning.level.fill(1); n.burning.mean = 1; fire.ignite(n); n.sheet.health = 0; n.die(); char(n, 0.95); for (let k = 0; k < 24; k++) fire.scar(n, n.burning.level); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, at = { x: Math.sin(a) * 2.4, y: 0.6, z: -12 + Math.cos(a) * 3.4 }; shards.burst(['bottle', 'plate', 'mug', 'jug'][i % 4], at, { x: Math.sin(a) * 2, y: -1, z: Math.cos(a) * 2 }, area.floorAt(at.x, at.y, at.z)); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5, x = mid.x + Math.sin(a) * 2.2, z = mid.z + Math.cos(a) * 3.4; fire.start({ x, y: 0, z }, area.floorAt(x, 0.5, z), null, 1e9); }
  },
  tick(dt) {
    if (!this.live) return;
    // something breaks in the middle of it, by turns a bottle, a plate, a mug and a lantern
    if ((this.breakT -= dt) <= 0) {
      this.breakT = 0.3; const kind = ['bottle', 'plate', 'mug', 'lantern'][this.broken++ % 4], a = Math.random() * 6.283, at = { x: Math.sin(a) * 2.6, y: 0.9, z: -12 + Math.cos(a) * 3.6 };
      shards.burst(kind, at, { x: Math.sin(a) * 3, y: -2, z: Math.cos(a) * 3 }, area.floorAt(at.x, at.y, at.z)); playSound(BREAKS[kind].sound, 0.3);
    }
    // one of the living alight at a time: when nobody is, the next catches
    if ((this.t -= dt) > 0 || !this.live.length) return;
    this.t = 0.5;
    if (this.live.some((n) => n.burning && !n.burning.out && n.sheet.alive)) return;
    for (let k = 0; k < this.live.length; k++) { const n = this.live[this.next++ % this.live.length]; if (n.sheet.alive && !n.burning && n.state !== 'dead') { n.sheet.health = n.sheet.maxHealth; n.burnedAt = 0; if (!fire.full && n.ignite(null, ['body', 'head', 'leftLeg', 'rightArm'][this.lit++ % 4])) { fire.ignite(n); break; } } }
  },
  /** How much is burning and broken now, for the benchmark's report. */
  count() { return { cards: fire.cards, skins: fire.skins, fires: fire.fires.length, alight: fire.people.length, burns: this.dead ? this.dead.reduce((t, n) => t + (n._burns?.n || 0), 0) : 0, shards: shards.count }; },
  end() {
    if (this.place) { for (const n of this.place.npcs) if (n.burning) { n.burning.hold = false; n.burning.out = true; } this.place.onDeath = this.told; }
    this.live = null; this.dead = null; this.place = null; this.told = null; fire.clear(); shards.clear(); gore.clear();
  },
};
// The benchmark's bodies (v12, D-119): limp bodies at their limits, in the middle of the street. Ten lie dead and
// at rest; of the living round them one after another is knocked limp, so that as many ragdolls are moving as may
// (RAG.most) all the while it is measured, each frozen where it ends as the next falls. Nobody is told: nothing of
// it reaches the save or anyone's memory.
const limpBench = {
  begin() {
    gore.clear(); this.t = 0; this.next = 0; this.fell = 0;
    const mid = { x: 0, z: -12 }, near = area.npcs.filter((n) => !n.person && !n.gunman && n.mesh).sort((a, b) => Math.hypot(a.obj.position.x - mid.x, a.obj.position.z - mid.z) - Math.hypot(b.obj.position.x - mid.x, b.obj.position.z - mid.z));
    const up = near.filter((n) => n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot && n.spot.type !== 'sit' && n.spot.type !== 'sleep')).slice(0, 26);
    const ring = (n, i, count, r) => {
      const a = i / count * 6.283, q = area.onNav(mid.x + Math.sin(a) * r, 0, mid.z + Math.cos(a) * r * 1.6), yaw = Math.atan2(mid.x - q.x, mid.z - q.z);
      if (n.spot && !n.spot.temp) n.spot.claimedBy = null;
      n.agent.teleport({ x: q.x, y: q.y, z: q.z }); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.target = null; n.going = null;
      n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 60; n.play('Idle_Loop', { fade: 0 });
    };
    this.dead = up.slice(0, 10); this.live = up.slice(10);
    this.dead.forEach((n, i) => ring(n, i, this.dead.length, 1.6)); this.live.forEach((n, i) => ring(n, i + 0.5, this.live.length, 3.3));
    this.place = area; this.hooks = [area.onDeath, area.onLimp, area.onLimpRest, area.onComeRound];
    area.onDeath = area.onLimp = area.onLimpRest = area.onComeRound = area.onLimpLand = null;
    for (const n of this.dead) { n.sheet.health = 0; n.die(); }
  },
  tick(dt) {
    if (!this.live?.length) return;
    // (One down every 0.8 s, and up again 3.5 s later: with RAG.most moving at once the oldest is frozen for each new one.)
    for (const n of this.live) if (n.state === 'down' && !n.rising && n.limpAt != null && this.t - n.limpAt > 3.5 && n.timer > 0.2) n.timer = 0.01;
    this.t += dt;
    if (this.t < (this.nextAt || 0)) return;
    this.nextAt = this.t + 0.8;
    for (let k = 0; k < this.live.length; k++) {
      const n = this.live[this.next++ % this.live.length];
      if (n.state === 'down' || n.state === 'dead' || n.gone || n.rising) continue;
      const a = Math.random() * 6.283, p = n.obj.position;
      n.goDown({ fightPos: (o) => o.set(p.x + Math.sin(a) * 1.2, p.y + 1, p.z + Math.cos(a) * 1.2) }); n.limpAt = this.t; this.fell++;
      break;
    }
  },
  /** How many lie limp and how many of them are moving, for the benchmark's report. */
  count() { const A = this.place || area; return { lying: A.npcs.filter((n) => n.limpNow).length, moving: A.rags.size, fell: this.fell || 0 }; },
  end() { if (this.place) { [this.place.onDeath, this.place.onLimp, this.place.onLimpRest, this.place.onComeRound] = this.hooks; } this.live = null; this.dead = null; this.place = null; gore.clear(); },
};
// People in the harbor (v13, D-125): eight of the town's, sent over the pier's edge one after another, who swim, climb out
// and are sent over again, so that there are always some falling, some swimming and some on the ladders. Nothing is said
// or heard of it, and nobody remembers it.
const WATER_HOOKS = ['onOver', 'onIntoWater', 'onSurfaced', 'onStroke', 'onThrash', 'onRung', 'onOutOfWater', 'onAshore', 'onGoingUnder', 'onDrowned', 'onLeap', 'onSaved', 'onLimp', 'onLimpRest'];
const waterBench = {
  begin() {
    this.place = area; this.t = 0; this.nextAt = 0; this.over = 0; this.hooks = WATER_HOOKS.map((k) => area[k]); for (const k of WATER_HOOKS) area[k] = null;
    this.live = area.npcs.filter((n) => !n.person && !n.gunman && n.agent && (n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot && n.spot.type !== 'sit' && n.spot.type !== 'sleep'))).slice(0, 8);
    this.live.forEach((n, i) => { if (i < 6) { this.put(n, i); n.swim.all = i; } });
  },
  put(n, i) {
    const west = i % 2 === 0, z = 27.5 + (i * 1.7) % 11, q = area.onNav(west ? -7.4 : -4.6, 0.1, z), yaw = west ? -Math.PI / 2 : Math.PI / 2;
    if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.leaving = false; n.dest = null; n.target = null; n.going = null; area.changing?.delete(n.index); n.setCarry(false);
    n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.play('Idle_Loop', { fade: 0 });
    n.goOver({ fightPos: (o) => o.set(q.x + (west ? 1 : -1), q.y + 1, q.z) }, { hit: true }, { ux: west ? -1 : 1, uz: 0, d: 0.6 }); this.over++;
  },
  tick(dt) {
    if (!this.live?.length) return; this.t += dt; if (this.t < this.nextAt) return; this.nextAt = this.t + 1.3;
    const i = this.live.findIndex((n) => !n.gone && !n.swim && n.sheet.alive && n.state !== 'down'); if (i >= 0) this.put(this.live[i], i + this.over);
  },
  /** How many are in it and on the ladders, for the benchmark's report. */
  count() { const L = (this.live || []).filter((n) => n.swim); return { swimming: L.filter((n) => n.swim.afloat).length, climbing: L.filter((n) => /mount|climb|over/.test(n.swim.phase)).length, in: L.length, over: this.over || 0 }; },
  end() {
    for (const n of this.live || []) if (n.swim && !n.gone) { n.swim.putOut(); n.swim?.end(); n.state = 'act'; n.spot = n.constructor.point(n.obj.position, 'stand', n.yaw); n.timer = 0; }
    for (const n of this.live || []) if (!n.gone) { n.leaving = false; n.dest = null; area.changing?.delete(n.index); if (n.state === 'walk' && n.spot?.type === 'exit') { n.agent.resetMoveTarget(); n.state = 'act'; n.spot = n.constructor.point(n.obj.position, 'stand', n.yaw); n.timer = 0; } n.dryT = 0.01; }
    if (this.place) WATER_HOOKS.forEach((k, i) => { this.place[k] = this.hooks[i]; }); this.live = null; this.place = null;
  },
};
// A brawl (v15, D-133): twelve of the crowd in six pairs in the middle of the street, half of the pairs with pry bars, who fight as
// anybody does and are kept from ever being beaten; those round them stand and watch. Nothing of it is said, heard or remembered.
const BRAWL_HOOKS = ['onHit', 'onSwung', 'onBarSwing', 'onLose', 'onWinded', 'onWound', 'onLimp', 'onLimpRest', 'onComeRound', 'onDeath', 'onBarOut', 'onParted', 'onFall'];
const brawlBench = {
  begin() {
    gore.clear(); this.place = area; this.hooks = BRAWL_HOOKS.map((k) => area[k]); for (const k of BRAWL_HOOKS) area[k] = null; this.thrown = 0;
    const mid = { x: 0, z: -12 }, d = (n) => Math.hypot(n.obj.position.x - mid.x, n.obj.position.z - mid.z);
    const up = area.npcs.filter((n) => !n.person && !n.gunman && n.agent && (n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot && n.spot.type !== 'sit' && n.spot.type !== 'sleep'))).sort((a, b) => d(a) - d(b)).slice(0, 18);
    this.live = up.slice(0, 12); this.round = up.slice(12);
    const put = (n, x, z, yaw) => { const q = area.onNav(x, 0, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.setCarry(false); n.dest = null; n.target = null; n.going = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 60; n.play('Idle_Loop', { fade: 0 }); };
    this.live.forEach((n, i) => { const p = i >> 1, x = p % 2 ? 1.7 : -1.7, z = mid.z - 3.4 + (p >> 1) * 3.4, s = i % 2 ? 0.55 : -0.55; put(n, x, z + s, s < 0 ? 0 : Math.PI); });
    this.round.forEach((n, i) => { const a = i / this.round.length * 6.283; put(n, mid.x + Math.sin(a) * 4.2, mid.z + Math.cos(a) * 7, a + Math.PI); });
    this.live.forEach((n, i) => { n.brave = true; if ((i >> 1) % 2) { n.sheet.add('pry_bar', 1); n.takeUp('pry_bar'); } n.startFight(this.live[i ^ 1]); });
  },
  tick() {
    if (!this.live) return;
    this.live.forEach((n, i) => {
      if (n.gone) return; const o = this.live[i ^ 1]; n.sheet.health = n.sheet.maxHealth; n.calm = 14; if (n.blow && n.blow !== n.blowSeen) { n.blowSeen = n.blow; this.thrown++; }
      if (n.state === 'flee' || n.state === 'yield' || n.state === 'stroll' || n.state === 'walk' || n.state === 'act') { if (o && !o.gone && n.state !== 'down') { n.gaveUp = false; n.startFight(o); } }
    });
  },
  count() { const L = this.live || []; return { fighting: L.filter((n) => n.state === 'fight' || n.state === 'hit').length, bars: L.filter((n) => n.wields).length, thrown: this.thrown }; },
  end() {
    for (const n of this.live || []) if (!n.gone && n.state !== 'down') { n.takeUp(null); n.sheet.remove('pry_bar', n.sheet.count('pry_bar') || 0); n.settle(area); }
    if (this.place) BRAWL_HOOKS.forEach((k, i) => { this.place[k] = this.hooks[i]; }); this.live = null; this.round = null; this.place = null; gore.clear();
  },
};
/** The crowd on the new bodies for one benchmark step (v14, D-130); what it returns puts them back. */
function newBodies() {
  const looks = Array.from({ length: 25 }, (_, i) => { let a = i * 7919 + 17; return creator.randomLook(i % 2 ? 'f' : 'm', () => { a = (a * 16807) % 2147483647; return a / 2147483647; }); });
  dressCrowd((i) => looks[i % looks.length]);
  return () => { dressCrowd(null); };
}
const ctx = { newBodies, painted, renderer, settings, get area() { return area; }, onBenchDone, gunfight, blaze, limpBench, waterBench, brawlBench, camera, fogFar: () => scene.fog.far, heap: () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null), go: (id, spawn) => go(id, spawn), player, get loadMs() { return loadMs; }, resize: () => resize(),
  setHour: (h) => { clock.held = h * 60; clock.advance(0); applyLight(); } };

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * settings.resolution);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  creator?.resize();
}
addEventListener('resize', resize);
// The graphics can stop (the browser takes WebGL away when the machine is short of memory): say so, don't freeze.
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hud.fail('The graphics stopped', new Error('WebGL context lost: the browser took the graphics away, usually when the computer is short of memory. Reload the page to carry on from your last save.'), null); });
addEventListener('unhandledrejection', (e) => { if (!hud.failing()) hud.fail('Something went wrong', e.reason, null); });

function applyShadows() {
  renderer.shadowMap.enabled = settings.shadows;
  sun.castShadow = settings.shadows;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  if (area?.blobs) area.blobs.visible = !settings.shadows;
}

// Time of day (clock.js, daylight.js): places open to the sky take their light from the hour; inside places keep
// their own warm light, with less coming through the windows at night.
clock.load(save.clock);
// ?hour=9 holds the clock at that hour (tests and pictures that need the same light and the same people every time).
{ const h = new URLSearchParams(location.search).get('hour'); if (h != null && isFinite(+h)) clock.held = +h * 60; }
const director = new Director();     // the six people's days (src/routines.js)
save.job ??= { day: 0, done: 0, owed: 0, on: false };
// (Junie gives no work to someone she saw commit a crime, as in step 5, or to someone the town will not speak to.)
save.memory ??= {};
// The handbook's assignment sheets and notice slips (src/quests.js, step 8, D-096).
const quests = makeQuests({ memory: save.memory, now: () => clock.total, name: () => fullName(player.sheet.name), $: hud.$ });
// The places of the town as you come to know them (src/places.js, D-097): finding one is a slip, and the map then
// carries what people call it. An assignment that names a place puts its name on the map too.
const places = makePlaces({ memory: save.memory, layout: TOWN_PLACES, doors: TOWN_DOORS, onFound: (id, local) => quests.slip('found', { place: local }) });
// The quest timer (D-108): minutes of play for each assignment and each thing learned on it, for the pacing budget.
const timer = makeQuestTimer({ memory: save.memory, quests });
quests.onStart = (id) => { timer.start(id); for (const p of quests.data.sheets[id]?.places || []) places.name(p); };
quests.onFact = (id, fact) => { timer.fact(id, fact); for (const p of quests.data.sheets[id]?.factPlaces?.[fact] || []) places.name(p); };
quests.onEnd = (id, how) => timer.end(id, how);
hud.questLine = () => timer.overlay();
const job = makeJob({ state: save.job, director, player, say: (text) => hud.toast(text, 6500), area: () => area, heard: (kind) => playSound(kind), quests,
  minds: (n) => witness.minds(n) || (witness.attitude(n) === 'refuse' ? 'hated' : null),
  result: (how) => standing.move('town', how === 'full' ? STANDING.moves.job : STANDING.moves.jobFail),
  tally: (crates, paid) => timer.tally('crates', { crates, paid }) });
// Standing with the Council, the Cult and the townsfolk (src/standing.js, D-092), and beside it witnesses and
// memory (src/witness.js, D-080): who saw what you did, who has been told, who is dead for good.
save.memory ??= {};
const standing = makeStanding({ memory: save.memory, note: (text) => hud.note(text), slip: (g, up) => { quests.standing(g, up); (hud.notes ??= []).push(quests.slips.at(-1).plain); if (hud.notes.length > 40) hud.notes.shift(); }, changed: (g) => witness.moved(g) });
const narrate = (text, ms) => { if (text) hud.toast(text, ms || 3200); };
const witness = makeWitness({ save, say: narrate, area: () => area, standing, seen: () => quests.slip('crime') });
director.dead = new Set(witness.state.dead.named);
/** Someone says a line (shown as text until there are voices, step 8). */
const speak = (n, line) => { const who = n.person ? n.person.name.split(' ')[0] : 'Townsperson'; hud.toast(`${who}: “${line}”`, 5200); n.say?.(mouthFor(line)); speak.last = { who: n.person?.id || null, line }; };
/** A line of a scene people play out between themselves (src/pamphlets.js), said near you: who, and the line with
 *  its directions in italics. With no one named it is a direction alone. */
const sceneLine = (n, text, ms = 5600) => {
  const who = n ? (n.person ? n.person.name.split(' ')[0] : n.gunman ? 'The drifter' : 'Townsperson') : '';
  const html = String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\*([^*]+)\*/g, '<i>$1</i>');
  hud.toast((who ? `${who}: ` : '') + html, ms, true); n?.say?.(mouthFor(text)); speak.last = { who: n?.person?.id || null, line: text };
};
// The law (phase 4, build A, D-140): the record of what you have done and who saw it (src/crimes.js), being caught and keeping people quiet
// (src/caught.js), the watch (src/watch.js), the lock-up (src/lockup.js) and working off a fine (src/amends.js).
const firstOf = (key) => { const p = director.byId[key]; return p ? p.name.split(' ')[0] : null; };
/** Something you say to yourself, once whatever is being said to you is over. */
const selfSay = (which, wait = 1600) => { const t = LAW_WORDS.self[which]; if (t) setTimeout(() => { if (!talk.open) sceneLine(null, t); }, wait); };
const crimes = makeCrimes({ save, slip: (kind, vars) => quests.slip(kind, vars), say: narrate, standing, nameOf: firstOf, self: selfSay, perk: (id) => player.sheet.perk(id),
  alive: (key) => (director.byId[key] ? !director.dead.has(key) : /^f\d/.test(key) ? !witness.state.dead.fillers.includes(+key.slice(1)) : true),
  awake: (key) => { const p = director.byId[key]; return p ? !director.out.has(key) && !/^bed/.test(p.steps[p.step]?.spot || '') : clock.hour >= LAW.awake[0] && clock.hour < LAW.awake[1]; } });
const canSpeak = (n) => favors.can(n) && !n.kindName && !!n.agent && !busy && !passing && !player.down && !player.gone && !book.open && !reader.open && !wait.open && !player.ladder && !player.swimming;
const talkLater = { start: (n, node) => talk.start(n, node), get open() { return talk.open; } };
const caught = makeCaught({ player, area: () => area, crimes, witness, standing, talk: talkLater, barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) },
  ready: () => !talk.open && !busy && !passing && !player.down && !player.gone && !player.sick && !player.slump && !book.open && !reader.open && !wait.open && !player.ladder && !player.swimming, free: (n) => canSpeak(n), returned: (n, got, money) => bodies.giveBack(n, got, money),
  unstall: (kind) => law.unstall(kind), went: (kinds) => orders.gaveBack(kinds), parent: () => save.memory.parent || 'mother', heard: (kind) => playSound(kind), self: selfSay,
  forgive: (n) => learned.forgive(n), crossed: (n, c) => holdup.cross(n, c?.worth || 0) });      // (you took something of the drifter's, and would not answer for it: D-155, D-156)
/** A light in your hand: a lantern or a candle that is lit. */
const carriesLight = () => !!player.held && (/^(lantern|candle)/.test(player.held.id) ? !player.held.out : !!player.held.lit && /^torch/.test(player.held.id));
const learned = makeLearned({ player, memory: () => save.memory, slip: (kind, vars) => quests.slip(kind, vars), nameOf: (k) => SKILL_WORDS[k] || k, tone: (n) => witness.attitude(n),
  // (Your own words to somebody are about what is in front of the two of you.)
  fits: (n, g) => { const id = n.person?.id; if (g === 'salvager') return id === 'eli' ? /drying-rack/.test(n.spot?.name || '') : !director.dead.has('amos'); if (id === 'amos') return area.id === 'store'; if (id === 'lottie') return area.id === 'pub'; if (n.gunman) return !n.hostile && !n.leaving && area.id === 'town'; return true; } });
const watch = makeWatch({ player, area: () => area, director, crimes, standing, talk: talkLater, barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L), today: (t) => overboard.barks.today(t) },
  dead: (id) => director.dead.has(id), ready: () => !talk.open && !busy && !passing && !player.down && !player.gone && !player.sick && !player.slump && !book.open && !reader.open && !wait.open && !player.ladder && !player.swimming && !player.dragging && !pq?.scene,
  light: carriesLight, dark: () => area.id === 'town' && lightAt(clock.hour, {}).lamps > 0.3, places: () => LAW_PLACES, say: (n, t) => sceneLine(n, t), lockUp: (n, how) => lockup.in(n, how),
  burns: (p) => fire.fires.some((F) => !F.flare && Math.hypot(F.at.x - p.x, F.at.z - p.z) < 11),
  visitor: () => TOWN_MAP.buildings.find((b) => b.place === 'visitor'), workOff: (kind) => { amends.start(kind); if (area?.id === 'town') job.sync(area); }, working: () => amends.open, heard: (kind) => playSound(kind),
  shot: (n, foe, res) => { area.onShot(n, foe, res); const m = n.gear.muzzle(new THREE.Vector3()); puff.position.copy(m); puff.visible = true; puffT = 0.25; } });
// The dark, the lamps, your noise, and whoever thinks that somebody is there (phase 4, build 5, D-151): src/dark.js, src/snuff.js, src/hush.js, src/stealth.js, src/listen.js.
const dark = makeDark({ area: () => area, player, fires: () => fire.fires, flare: () => (flares.light || 0) * (1 - dayness(clock.hour)), carries: carriesLight, onRoom: () => { applyPower(area); applyLight(); }, glim: () => oil.hand, lying: () => { const d = oil.lying(), p = d?.mesh.position; return p ? { x: p.x, y: p.y + 0.1, z: p.z, k: oil.strength(d) } : null; } });
// What a lantern and a candle burn, and filling one (D-152, src/oil.js).
const oil = makeOil({ player, area: () => area, say: (t, ms) => hud.toast(t, ms), sound: (k, v) => playSound(k, v), onChange: () => { if (book?.is?.('pack')) pack.render(); }, hush: () => bench.active });
pack.oil = (key) => { if (body.fists) raise(false); if (player.armed) player.holster(); return oil.fill(key) === true; };
const snuff = makeSnuff({ save, area: () => area, player, dark, shards, soundAt: (...a) => soundAt(...a), done: (...a) => stealth.lamp(...a) });
const hush = makeHush({ player, area: () => area, underfoot, playSound: (...a) => playSound(...a), soundAt: (...a) => soundAt(...a) });
const quiet_ = () => !talk.open && !busy && !passing && !player.down && !player.sick && !player.slump && !book.open && !reader.open && !wait.open && !bench.active;
const stealth = makeStealth({ player, area: () => area, director, watch, crimes, witness, law: { roomAt: (A) => law.roomAt(A) }, snuff, hush, dark, barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) },
  carries: carriesLight, say: (n, t, o) => overboard.barks.put(n, { text: t }, o), soundAt: (...a) => soundAt(...a), playSound: (...a) => playSound(...a), ready: quiet_, household: (id, other) => !director.dead.has(other) && !director.out.has(other) });
stealth.stall = AMOS_STALL.pos; stealth.onWoke = (n, by) => area.onWoke?.(n, by); watch.wary = (n) => stealth.of(n) > 0; crimes.sawCreeping = (key, t) => stealth.sawCreeping(key, t);
const listen = makeListen({ player, area: () => area, director, playSound: (...a) => playSound(...a), tell: (t) => hud.toast(t, 3600), places: () => ({ people: settings.characters, dead: witness.state.dead.fillers }) });
// From behind (D-152): an arm round the neck of somebody who has not seen you (src/takedown.js), or a hand in their pocket (src/pocket.js).
const upClose = () => playing() && !still_() && !bench.active && !lockup.dark, still_ = () => talk.open || book.open || reader.open;
const takedown = makeTakedown({ player, area: () => area, body, witness, gore, soundAt: (...a) => soundAt(...a), ready: upClose, cut: (n, weapon, at) => { if (gore.on) { struckMarks(n, { hit: true, weapon, blade: true, heavy: true, side: 'right', gore: 0.9, damage: 40, down: true, lethal: true }, at, -Math.sin(player.yaw), -Math.cos(player.yaw)); body.stain({ weapon, blade: true, heavy: true }, 1); } }, done: (n, how) => {
  // (They got loose, and turned round to see who it was: that is a beating like any other.)
  if (how.loose) { wronged(n, { hit: true }); return; }
  hud.foe(n, whoIs(n), how.kill ? 'dead' : 'knocked out'); rumble('knock');
  if (n.gunman) return; const did = witness.crime(how.kill ? 'killing' : 'assault', n, how.seen, how.kill ? false : (m) => !m.gear), c = crimes.byId(did?.rec?.law);
  // (Put to sleep, with nobody looking: they never saw who. They know that somebody did it, though, from when they come round.)
  if (!how.kill && c && !c.told.length) c.wakeAt = Math.round(clock.total + n.timer / clock.secondsPerMinute + 2);
} });
player.takedownHold = (dt) => takedown.hold(dt);
const pocket = makePocket({ player, area: () => area, take: takedown, bodies: { loot: (n) => bodies.loot(n), take: (n, k, c) => bodies.take(n, k, c) }, soundAt: (...a) => soundAt(...a), found: (t, ms) => hud.toast(t, ms), over: (P, how) => {
  const { n } = P, key = keyOf(n), any = P.got.length > 0 || P.money > 0, felt = how === 'felt', worth = P.got.reduce((m, x) => m + (item(x.key).worth || 0), 0) + P.money; if (!any && !felt) return;
  // (The drifter feels it: that is robbing him, and he goes for his gun once he has said so. D-155.)
  if (bodies.free(n)) { if (felt) { overboard.barks.put(n, { text: pocket.line(n) }, { late: 4 }); area.noise(player.pos, SENSES.noise.bump, player, 'bump'); if (n.gunman && !n.hostile) setTimeout(() => { if (n.sheet.alive && !n.gone) n.alarm(player); }, 900); } return; }
  const own = pocket.line(n), say = Array.isArray(own) ? null : own.replace('the player’s', 'your'), r = caught.theft({ whose: key, group: groupOf(n) || 'town', worth, what: P.got.map((x) => x.kind), owner: false, seen: [...P.saw].filter((m) => !m.gone && m.sheet.alive), pocket: { n, got: P.got, money: P.money, felt, say } });
  if (r.said) sceneLine(n, r.said); if (!felt) { if (r.seen) witness.sawYou(); else r.crime.noticeAt = Math.round(clock.total + LAW.notice[0] + Math.random() * (LAW.notice[1] - LAW.notice[0])); }
} });
// A spear stays where it went in (src/spears.js), and a flare burns over the town, or where it comes down (src/flare.js): build C, D-142.
const spears = makeSpears({ player, area: () => area, scene, soundAt: (...a) => soundAt(...a), lies: (n) => (n.kindName ? !n.sheet.alive || !!n.hurt : n.state === 'down' || n.state === 'dead') });
const flares = makeFlares({ scene, player, area: () => area, fire, soundAt: (...a) => soundAt(...a), watch, barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) }, say: (n, t) => sceneLine(n, t), dark: () => 1 - dayness(clock.hour),
  setAlight: (who, part) => { if (fire.full || !who.ignite(player, part, { rules: fireRules.on ? burnRules('oil_lantern') : null, engulfed: false })) return false; fire.ignite(who); return true; } });
watch.forgive = (n) => learned.forgive(n); watch.on = !SKIP_CREATOR && !new URLSearchParams(location.search).has('hour');        // (a test's page: they keep to themselves until it is their turn, tools/law-check.js: a talk stops the world)
stealth.on = watch.on;                                     // (in a test's page nobody wonders about noises until it is their turn either: tools/checks/stealth.mjs)
// Their shotgun, once somebody has taken it from them (D-152, src/watchgun.js).
const watchgun = watch.gun = makeWatchGun({ player, area: () => area, crimes, watch: () => watch, director, barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) }, say: (n, t, o) => overboard.barks.put(n, { text: t }, o), now: (n, t) => sceneLine(n, t), tell: (t) => narrate(t, 6000) });
const lockup = makeLockup({ player, crimes, watch, hud, director, dead: (id) => director.dead.has(id), first: firstOf, exit: HALL_EXIT, door: TOWN_DOORS.hall, heard: (kind) => playSound(kind), self: (which) => selfSay(which, 0),
  skip: (mins) => { clock.skip(mins); timer.skipped(mins); overboard.passed(mins); director.resync(); crimes.passed(); player.sheet.rest(mins, sleepHeals()); condition.pass(mins / 60, 'rough', true); condition.caughtUp(); }, go: async (id, spawn) => { if (save.memory.law?.marked && body.look?.law !== 'thief') makeBody(); await go(id, spawn); }, say: (n, t) => sceneLine(n, t, 7000), save: (why) => autosave(why) });
const amends = makeAmends({ crimes, quests, player, area: () => area, at: MEND_AT, turn: 0, nameOf: firstOf, heard: (kind) => playSound(kind), pass: (mins) => { clock.skip(mins); timer.skipped(mins); } });
// (What people say to you about it as you go by, and the doors they keep shut: src/rumour.js.)
const rumour = makeRumour({ worn: () => body.look, player, area: () => area, crimes, witness, director, dead: (id) => director.dead.has(id), barks: { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) }, keyOf, say: (n, t) => sceneLine(n, t),
  sayAs: (name, t) => hud.toast(`${name}: ${t}`, 5200), visited: (place) => !!crimes.state.been?.[place], ready: () => !talk.open && !book.open && !player.down && !player.fistsUp && !watch.after_you && !watch.job && performance.now() - hud.toastAt > 2600 });
crimes.onNoticed = (c) => { if (!bench.active) rumour.gone(c); };
job.amends = () => (amends.kind === 'crates' ? amends : null);
// A beating and a killing go on the record as they are done, and the town hears of them from it (src/witness.js keeps what they cost and the words for it).
const violent = new Map(), watchGear = watchShapes();             // (their paint is sent for now, not when one of them first draws it)
witness.onCrime = (kind, victim, rec, seers) => {
  if (bench.active) return null; const key = keyOf(victim), kill = kind === 'killing';
  // (Killed after being beaten: one crime, and the worse of the two.)
  if (kill) for (const c of crimes.open) if (c.kind === 'hurt' && c.whose === key) crimes.settle(c, 'worse');
  const c = crimes.record(kill ? 'kill' : 'hurt', { whose: key, group: rec.group, place: area.id, at: [victim.obj.position.x, victim.obj.position.z], seen: seers.map(keyOf), weapon: !!(player.wields || player.armed) });
  violent.set(c.id, rec); while (violent.size > 30) violent.delete(violent.keys().next().value); rec.law = c.id; crimes.hold(c); if (kill && seers.some((n) => !n.gear)) watch.heard(victim.obj.position, HUNT.cry, null, false); return c.id;       // (those who saw it cry out as they run)
};
crimes.onWanted = (c) => { if (!bench.active) watch.wanted(c); };
witness.onTeller = (rec, key) => { const c = crimes.byId(rec.law); return !!c && !(c.wait[key] != null && clock.total >= c.wait[key] && (crimes.told(c, key), true)) || !!c; };
witness.onSmall = (what, keys, owner) => { if (!bench.active) crimes.small(what, keys, owner); };
crimes.onViolent = (c) => witness.broadcast(violent.get(c.id) || { kind: c.kind === 'kill' ? 'killing' : 'assault', group: c.group, told: false });
crimes.onTold = (c, key, first) => { if (c.kind !== 'steal' && c.kind !== 'break') return; const what = c.kind === 'steal' ? 'theft' : 'trespass'; if (!ON_WATCH.has(key)) witness.note(key, what); if (first && c.whose) witness.note(c.whose, what); };
// Owners, theft, private rooms and a gun in town (src/owners.js); the two favors and greetings (src/favors.js).
const law = makeLaw({ caught, kept: (id) => locks.kept(id), player, area: () => area, witness, memory: save.memory, dead: () => director.dead, say: narrate, speak, worth, crateJob: CRATE_JOB,
  hostile: () => !!area?.npcs.some((n) => n.gunman && n.state === 'gun' && n.sheet.alive), drifter: () => witness.state.drifter });
const favors = makeFavors({ memory: save.memory, player, area: () => area, witness, standing, dead: () => director.dead, table: FAYE_TABLE, quests, say: narrate, speak, heard: (kind) => playSound(kind) });
// Bodies that stay, what people carry, and the sisters who collect the dead (src/bodies.js, D-119). (`lightAt`: the light where one lies, src/dark.js: D-152.)
const bodies = makeBodies({ save, player, area: () => area, witness, director, gore, say: narrate, slip: (name) => quests.slip(name ? 'bodyNamed' : 'body', { name }),
  spared: (who) => who[0] === 'p' && PROTECT.ids.has(who.slice(2)) && !PROTECT.over(who.slice(2)) });
// Somebody in the water, and everybody else (src/overboard.js, D-125); a line of it is shown as any line is (your own, to yourself, with no name).
const overboard = makeOverboard({ save, player, area: () => area, witness, bodies, soundAt, hold: holdSound, on: () => !bench.active, show: (n, text, ms) => sceneLine(n, text, ms),
  busy: (ours) => hud.toastAt > ours + 1 && performance.now() - hud.toastAt < Math.min(2400, hud.toastFor) });
NPC.onMade = (n) => bodies.fill(n);
// (Their pockets: whoever is about sees it, or they miss it when they wake.)
bodies.gun = watchgun; bodies.lightAt = (p) => dark.on({ x: p.x, y: p.y + 0.6, z: p.z }); watch.sees = (m, n) => bodies.sees(m, n);
bodies.onTheft = (n) => { if (bench.active) return null; const key = keyOf(n), r = caught.theft({ whose: key, group: groupOf(n) || 'town', owner: false }), gun = watchgun.gone && !crimes.state.gun.crime && crimes.state.gun.from === key; if (gun) { watchgun.theft(r.crime); if (!r.seen) return r; } if (!r.seen && n.sheet.alive) r.crime.noticeAt = Math.round(clock.total + LAW.notice[0] + Math.random() * (LAW.notice[1] - LAW.notice[0])); return r; };
// A fight, and everybody else (src/brawl.js, D-133): it says its lines in turn with the water's and the fire's.
const brawl = makeBrawl({ save, player, area: () => area, barks: overboard.barks, soundAt, voiceOf, pitchOf, book: () => talk.open || book.open || reader.open, on: () => !bench.active }); brawl.gun = watchgun;
// The badly hurt, bandages, your own bleeding, and coming on a body (src/aid.js, D-138).
// Wear and mending (D-141, src/wear.js). What is said of it is the Story chat's (src/data/arms.words.json).
const wear = makeWear({ player, area: () => area, heard: (kind, vol) => playSound(kind, vol), pass: (mins) => { clock.skip(mins); timer.skipped(mins); }, onChange: () => { if (book?.is?.('pack')) pack.render(); }, onDress: () => { undressed = true; } });
wear.onState = (kind, state, name) => narrate(isArmor(kind) ? CLOTHES_WORDS.worn[state - 1].replace('{armor}', name) : (isGun(kind) ? GUN_WORDS : ARM_WORDS).nowWorn[state - 1].replace('{weapon}', name)); pack.apart = (key) => { if (player.club) player.clubDown(false); if (player.armed) player.holster(); if (body.fists) { body.fists = false; player.fistsUp = false; } if (player.held) freeHand(); play(); return wear.takeApart(key); };
wear.onApart = () => { const it = item('mending_kit'); playSound('pickup', 0.7); hud.toast(`Took the ${inWords('mending_kit')} (${it.lb} lb). Carrying ${player.sheet.weight} of ${player.sheet.carryLimit} lb.`, 2600); };
wear.onMended = (key, bench) => narrate(ARM_WORDS.mended[bench ? 'bench' : 'kit'].replace('{weapon}', inWords(key)));
const aid = makeAid({ save, player, area: () => area, bodies, barks: overboard.barks, witness, standing, soundAt, playSound, voiceOf, pitchOf, gore, tell: narrate, dead: (id) => director.dead.has(id), on: () => !bench.active });
/** Who cannot be killed until their story is done with them (PROTECT in src/npc.js): a quest ends it for one of the six with `mayDie(id)`. */
PROTECT.over = (id) => !!save.memory?.mayDie?.[id];
const mayDie = (id, on = true) => { (save.memory.mayDie ??= {})[id] = !!on; };
// The pamphlets quest (src/pamphlets.js) and conversations (src/talk.js; what the data's names mean: src/talkrules.js).
/** The six's days as they now are: what the quest's ending has changed, and what a death has (the Story tab, "If
 *  someone dies": with Amos gone, Junie leaves the harbor and serves at the store counter, and the crate job stops). */
const habits = () => {
  const v = pq.variants();
  if (director.dead.has('amos') && !director.dead.has('junie')) v.push({ who: 'junie', at: '6:45', to: 'store:counter' }, { who: 'junie', at: '11:30', drop: true }, { who: 'junie', at: '12:15', drop: true });
  return v;
};
const applyHabits = () => director.vary(habits());
const pq = makePamphlets({ memory: save.memory, player, area: () => area, director, quests, standing, witness, table: FAYE_TABLE, say: narrate, speak, heard: (kind) => playSound(kind),
  fx: (kind, t) => { if (kind === 'burn') { fire.burst?.(new THREE.Vector3(t.x, t.y, t.z)); soundAt('breakLanternFire', t, 0.7, 20); } else soundAt('splash', t, 0.5, 25); },
  vary: () => applyHabits(), line: sceneLine });
pq.fireNear = (t) => fire.nearest(t);
favors.own = (id, tone) => pq.greeting(id, tone); favors.dress = (n) => (bench.active ? null : (condition.on && condition.greeting(n, saidLately)) || rumour.dress(n) || stealth.day(n)); favors.recalls = (n, tone) => (bench.active || tone === 'cold' || tone === 'refuse' ? null : learned.remembers(n)); favors.sayLine = (n, t) => sceneLine(n, t);
const talkRules = makeTalkRules({ job, favors, pq, witness, director, player, quests, memory: save.memory, trade: () => trade }); talkRules.fond = (n) => learned.fond(n);
/** Take the mouse again for looking round (after a screen that needed the cursor). Asking twice, or being refused, is no error. */
const lockMouse = () => { try { if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* the browser says not now */ } };
// ---------- the handbook (src/handbook.js, D-097): every menu is a page of it ----------
const nav = makeNav();
/** The ring is at work in `root` (a menu that is up); asked every time, entered once. */
const ring = (root) => { if (nav.root !== root) nav.enter(root); return nav; };
// The on-screen keyboard (D-106): a name box chosen with a controller opens it.
const padKeys = makePadKeys({ nav });
nav.onText = (el) => (input.pad ? padKeys.open(el) : false);
let mapShown = null;
/** Where the open assignments point: [{ area, at: [x, z] }], `area` being the place those numbers are in. */
function questMarks() {
  const out = [], gone = (id) => director.dead.has(id);
  const person = (id) => {
    const p = director.byId[id]; if (!p || gone(id)) return null;
    if (p.npc && !p.npc.gone) return { area: area.id, at: [p.npc.obj.position.x, p.npc.obj.position.z] };
    if (p.place !== 'town') return { area: p.place, at: null };
    const spot = TOWN_SPOTS[p.steps[p.step]?.spot]; return spot ? { area: 'town', at: [spot.pos[0], spot.pos[2]] } : null;
  };
  const add = (m) => { if (m) out.push(m); };
  const s = pq.state;
  if (s.state === 'on') {
    if (gone('odessa')) add(player.sheet.count('pamphlet_box') ? person('eli') : s.box === 'table' ? { area: 'town', at: FAYE_TABLE } : null);
    else add(s.box === 'table' && s.asked !== 'pass' && !gone('faye') ? { area: 'town', at: FAYE_TABLE } : person('odessa'));
  }
  if (job.state.on) add({ area: 'town', at: player.held && /^crate/.test(player.held.id) ? [CRATE_JOB.drop[0], CRATE_JOB.drop[2]] : [CRATE_JOB.stack[0], CRATE_JOB.stack[2]] });
  if (amends.kind === 'crates') add({ area: 'town', at: player.held && /^crate/.test(player.held.id) ? [CRATE_JOB.drop[0], CRATE_JOB.drop[2]] : [CRATE_JOB.stack[0], CRATE_JOB.stack[2]] }); else if (amends.kind === 'nets') add({ area: 'town', at: [MEND_AT[0], MEND_AT[2]] });
  const J = orders.mark; if (J) add(J.have ? (drifter.away || area.id === 'town' && gunmanHere()?.leaving ? null : { area: 'town', at: [DRIFTER_CAMP.pos[0], DRIFTER_CAMP.pos[2]] }) : J.kind === 'lever_rifle' ? { area: 'store', at: area.id === 'store' && area.chests[0] ? [area.chests[0].pos[0], area.chests[0].pos[2]] : null } : person(J.whose));
  const F = favors.state;
  if (favors.pamphletsReady) add(person('faye'));
  if (F.banner?.state === 'on') { if (F.banner.taken == null) for (const b of [[-13, -25.2], [13, -25.2]]) add({ area: 'town', at: b }); else add(person('odessa')); }
  return out;
}
/** A mark as a point in the place you are in (the compass): itself if it is here, else the door on the way to it. */
const markHere = (m) => {
  if (m.area === area.id && m.at) return m.at;
  if (area.id === 'town') { const d = TOWN_DOORS[m.area]; return d ? [d[0], d[2]] : null; }
  const out = area.doors.find((d) => d.to === 'town') || area.doors[0]; return out ? [out.pos.x, out.pos.z] : null;
};
/** A mark as a point on the town's map. */
const markOnMap = (m) => (m.area === 'town' ? m.at : ((d) => (d ? [d[0], d[2]] : null))(TOWN_DOORS[m.area]));
function drawMap() {
  const holder = hud.$('bookpages'), f = new THREE.Vector3(); player.forward(f);
  const [x0, z0, x1, z1] = TOWN_MAP.bounds, px = Math.round(Math.max(300, Math.min(holder.clientWidth - 24, (holder.clientHeight - 34) * (x1 - x0) / (z1 - z0))));
  mapShown = drawVisitorMap(hud.$('mapcanvas'), { map: TOWN_MAP, places: places.list(), here: places.onMap(area.id, player.pos.x, player.pos.z), facing: area.id === 'town' ? [f.x, f.z] : null,
    marks: questMarks().map(markOnMap).filter(Boolean).map((at) => ({ at })), words: BOOK.map, px });
  const note = hud.$('mapnote'), inside = area.id !== 'town';
  note.classList.toggle('bettyline', inside);
  note.innerHTML = inside ? `${betty('hush')}<small>${BOOK.plain.noMap}</small>` : '<small></small>';
}
const book = makeHandbook({ $: hud.$, nav, name: () => fullName(player.sheet.name), pad: () => input.pad,
  pages: { cover: {}, pack: { render: () => pack.renderPack(), turn: (by) => pack.turn(by), leave: () => figure.hide() }, you: { render: () => pack.renderYou(), leave: () => figure.hide() }, assignments: { render: () => quests.render() },
    standing: { render: () => pack.renderStanding() }, search: { render: () => search.render(), leave: () => search.left() }, perks: { render: () => perkPage.render() }, background: { render: () => bgPage.render() }, trade: { render: () => tradePage.render(), leave: () => tradePage.left() }, laundry: { render: () => laundry.render(), leave: () => laundry.left() }, map: { render: drawMap }, saves: { enter: () => saveScreen.enter(), render: () => saveScreen.render() }, settings: { render: fillMenu } },
  onOpen: () => { hud.prompt(''); player.keys.clear(); eHold = null; guardUp(); attackHeld = 0; wheel.close(); wear.stop(); },
  onClose: () => {} });
hud.book = pack.book = quests.book = book; book.nav = nav;
// What you can do (D-161): one skill's page, off the You page; and who you were, asked once of a game begun before anybody asked.
const perkPage = makePerkPage({ $: hud.$, player, book, nameOf: (k) => SKILL_WORDS[k] || k, heard: (kind) => playSound(kind, 0.8), onTake: (id) => { if (id === 'baggage') pack.render?.(); } }); pack.perks = (skill) => perkPage.show(skill);
const bgPage = makeBackgroundPage({ $: hud.$, player, book, play: () => play(), chosen: () => doSave('on saying who you were'), heard: (kind) => playSound(kind) });
/** For trying them out: `?picks=3` in the address gives every skill that many picks (Matt's test link). */
const TEST_PICKS = Math.max(0, Math.min(8, Math.floor(+new URLSearchParams(location.search).get('picks')) || 0));
function testPicks() { if (TEST_PICKS) for (const k of Object.keys(player.sheet.skills)) player.sheet.skills[k] = Math.max(player.sheet.skills[k], PICKS.from + PICKS.every * (TEST_PICKS - 1)); }
// Searching a body (src/search.js, D-119): a page of the handbook that is not on its tabs.
/** What a body is called: one of the six by name, the drifter, anyone else a townsperson. */
const bodyName = (n) => (n.kindName ? `The ${n.name.toLowerCase()}` : n.person ? n.person.name : n.gunman ? 'The drifter' : n.sister ? n.name : 'Townsperson');
// The sounds that go on for as long as something does (D-119): a body dragged, while you move; the sisters' handcart,
// while it rolls, by how near it is.
const HELD_SOUNDS = { drag: { from: 0.2, full: 1.0 }, cart: { from: 0.25, reach: 40 } };
const cartWas = new THREE.Vector3(); let cartHad = false;
function heldSounds(dt) {
  if (!bench.active) { brawl.tick(dt); aid.tick(dt); overboard.tick(dt); }                    // (what is said and heard of whoever is in the water: D-125)
  const D = HELD_SOUNDS.drag;
  holdSound('bodyDrag', player.dragging && !player.tow?.sea && player.speed > D.from ? Math.min(1, player.speed / D.full) * (player.sheet.perk('shuttle') ? PERK.shuttle.noise : 1) : 0);
  const g = bodies.collecting?.cart?.g; let roll = 0;
  if (g) {
    const p = g.position, went = cartHad && dt > 0 ? Math.hypot(p.x - cartWas.x, p.z - cartWas.z) / dt : 0, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (went > HELD_SOUNDS.cart.from && went < 8) roll = heardAt(d) * Math.max(0, 1 - d / HELD_SOUNDS.cart.reach);
    cartWas.copy(p);
  }
  cartHad = !!g;
  holdSound('cartRoll', roll);
}
// Buying, selling and eating (phase 4, build 6, D-155): the rules are src/trade.js, the page src/tradepage.js, and what your hands do with food src/eat.js.
const saidLately = { resting: (t) => overboard.barks.resting(t), heard: (L) => overboard.barks.heard(L) };
const trade = makeTrade({ player, area: () => area, memory: () => save.memory, tone: (n) => witness.attitude(n), barks: saidLately, owned: (d) => law.owned(d), peaceful: (n) => !n.hostile && !n.leaving && !drifterCross(n), asked: (key) => orders.price(key) });
const tradePage = makeTradePage({ $: hud.$, player, book, trade, nameOf: (id) => (id === 'drifter' ? 'The drifter' : firstOf(id)), heard: (kind) => playSound(kind), ownOf: (n, key) => caught.theirs(n, key),
  onStolen: (n, line, x) => { play(); caught.offered(n, { key: x.key, n: x.lot }, line); }, onOwn: (n, line, x) => { play(); caught.offered(n, { key: x.key, n: x.lot }, line); }, onEat: (kind, n) => { play(); eatAtBar(kind); }, onHis: (n) => { play(); talk.start(n, orders.bring(n)); }, onSale: (id, side, got) => soldPick(id, side, got),
  onClose: (n, line) => { n.talkEnd?.(); if (line) sceneLine(n, line, 4200); } });
tradePage.close = () => play();
trade.show = (n, line) => { talk.close(); return tradePage.show(n, line); };
/** The drifter, spoken to: he waits to be asked, and what he has is on his table. (Part 14, section 1.) */
const drifterNode = (n, say = null) => (n.hostile ? null : { say: say ?? (condition.on ? condition.greeting(n, saidLately) : null) ?? (trade.S('drifter').deals ? trade.line('drifter', 'back') : trade.WORDS.drifter.before),
  replies: trade.open(n) ? [{ you: trade.WORDS.drifter.ask, goto: () => { const s = trade.S('drifter'), first = !s.met; s.met = true; talk.close(); tradePage.show(n, trade.line('drifter', first ? 'once' : 'open')); return null; } }, orders.reply(n), ...learned.replies(n)] : [] });
/** His three jobs (D-156, src/orders.js). A thing that goes back, by your hand or the watch's, is where it was: in their pocket, or (Amos's rifle) in its chest the next time you come in. */
const thingBack = (j) => {
  if (j.kind === 'lever_rifle') { const id = 'lever_rifle-2'; if (area.id === 'store') { area.taken?.delete(id); area.brokenAt?.delete(id); } else if (save.bodies.store) save.bodies.store = save.bodies.store.filter((s) => s.id !== id); return; }
  const P = save.memory.pockets?.['p:' + j.whose], i = P ? P.gone.indexOf(j.kind) : -1; if (i < 0) return; P.gone.splice(i, 1); const n = director.byId[j.whose]?.npc; if (n && !n.gone) n.sheet.add(j.kind, 1);
};
const orders = makeOrders({ player, memory: () => save.memory, quests, heard: (kind) => playSound(kind), dead: () => !!drifter.dead, lost: (id) => director.dead.has(id), anybody: (key) => trade.paysFor('drifter', key), hub: (n, say) => drifterNode(n, say),
  paid: () => { const s = trade.S('drifter'); s.deals = (s.deals || 0) + 1; s.met = true; }, settled: (whose, kind) => { for (const c of crimes.open) if (c.kind === 'steal' && !c.proof && c.what?.includes(kind) && c.whose && familyOf(c.whose).includes(whose)) crimes.settle(c, 'back'); },
  back: thingBack, line: (id) => LAW_WORDS.caught[id].back });
/** What was on you has been taken off you, or put back: whether it was one of those. */
const goodsBack = (kinds) => { for (const j of ORDERS.list) if (kinds.includes(j.kind)) thingBack(j); orders.gaveBack(kinds); };
crimes.onTaken = goodsBack;
const eat = makeEat({ player, free: () => playing() && !player.swimming && !player.ladder && !player.sitting && !player.dragging && !player.down && !player.gone && !wear.job && !oil.job && !binder.job, sound: (k, v) => playSound(k, v), onChange: () => { if (book.is('pack')) pack.render(); }, bad: (key) => condition.on && goneBad(key), bit: (key, share, left) => { if (condition.on) condition.bite(key, share, left); }, done: (kind, bites, key) => { if (condition.on && bites >= EAT.bites && !goneBad(key)) condition.ate(key); } });
/** A bandage on yourself, with your own hands (src/bindup.js, D-161): begun from the Pack, which shuts for it. */
const binder = makeBind({ player, body, free: () => playing() && !player.swimming && !player.ladder && !player.sitting && !player.dragging && !player.down && !player.gone && !player.slump && !player.sick && !wear.job && !oil.job && !eat.job && !washing.job && !locks.on && !chests.job && !player.blow, sound: (k, v) => playSound(k, v),
  onChange: () => { if (book.is('pack')) pack.render(); }, done: () => { aid.staunch(); aid.toYourself(); } });
pack.bind = (kind) => { if (body.fists) raise(false); if (player.armed) player.holster(); if (player.wields) takeUp(null); play(); return binder.start(kind); };
/** Time, while you aim (src/norush.js). */
const norush = makeNoRush({ player, free: () => playing() && !bench.active, sound: (k, v) => playSound(k, v), shade: (k) => { const el = hud.$('slow'); if (el) el.style.opacity = k; } });
/** What Nola and Gus show you (src/lessons.js). */
const lessons = makeLessons({ player, area: () => area, director, body, say: (n, t) => sceneLine(n, t, 6200), sound: (k, v) => playSound(k, v), rumble: (k) => rumble(k), learn: (id) => { learned.shown(id); autosave('on learning something'); },
  clear: () => !crimes.wanted().length && !crimes.state.fine && !watch.after_you && !player.slump && !player.sick,
  arm: (kind) => { if (kind) { if (player.held) freeHand(); player.wield = kind; hadBar = player.arms.slice(); raise(true); } else { if (body.act && body.act.kind !== 'reach') body.act = null; player.blow = null; if (body.fists || player.club) raise(false); guardUp(); if (player.armed) player.holster(); if (player.held) freeHand(); } }, how: () => hud.toast(RAISED.fists, 5200) });
/** Whether somebody on the watch has anything to say to you that is not the law's. */
const withWatch = (n) => lessons.ready(n) || (!crimes.wanted().length && learned.replies(n).length > 0);
/**
 * How you are (phase 4, build 8, D-159): hunger, sleep and drink (src/condition.js), being sick (src/sick.js), your eyelids and the blur (src/eyes.js), and the drunks who go home from Lottie's
 * (src/drunks.js). `condition.on`: off in the benchmark and in most of the tests, which are about something else.
 */
const myVoice = () => (body.person?.set === 'f' || save.look?.set === 'f' ? 'Woman' : 'Man');
const condition = makeCondition({ player, memory: () => save.memory, area: () => area, playing: () => playing() && !player.gone && !player.slump, mutter: (t) => overboard.barks.put(null, { text: t }, { late: 9 }),
  sound: (kind, v) => playSound(kind === 'stomach' ? 'stomach' : kind + myVoice(), v), busy: (why) => player.swimming || !!player.ladder || !!player.vaulting || !player.grounded || !!player.takedown || !!player.down || !!player.sitting || !!player.eating || (why === 'sleep' && (hunted() || !!player.dragging || !!locks.on)),
  passOut: () => sinkDown('drink'), nodOff: () => sinkDown('sleep'), beSick: (why) => throwUp(why), dead: (id) => director.dead.has(id) });
/**
 * Dirt, blood, washing and the cold (phase 4, build 8's second half, D-160): what is on you and your clothes (src/clean.js), how it shows (body.soil, src/blood.js soil), the pump, the basins
 * and the tubs (src/washing.js), and what Lottie sells (src/laundry.js). It goes with `condition.on`.
 */
const clean = condition.clean = makeClean({ player, S: () => condition.S(), area: () => area, gore: () => gore.on, mutter: (k, t) => condition.mutter(k, t), shown: () => { dirtT = 0; }, bloodOf: (n) => !!bloodOf(n),
  fires: () => (area.id === 'town' ? (drifter.dead ? [] : [[CAMP.fire[0], 0, CAMP.fire[1]]]) : area.warm || []) });
let dirtT = 0, teethT = 5;
{ const stain = body.stain.bind(body); body.stain = (res, side) => { stain(res, side); if (condition.on) clean.spill(res); }; }
/** Some of the game's time goes by at once, with you at something: everybody is where their day has them by then. */
function hourGoes(mins) { condition.pass(mins / 60, 'up'); clock.skip(mins); timer.skipped(mins); overboard.passed(mins); crimes.passed(); amends.late(); condition.caughtUp(); player.sheet.rest(mins, 1); director.resync(); populate(); applyLight(); }
const washing = makeWashing({ scene, player, area: () => area, clean, sound: (k, v) => playSound(k, v), hot: () => area.id === 'pub' && laundry.hot, pass: hourGoes, changed: () => { undressed = true; },
  free: () => playing() && !player.swimming && !player.ladder && !player.sitting && !player.dragging && !player.down && !player.gone && !player.slump && !player.sick && !wear.job && !oil.job && !eat.job && !player.blow,
  undress: (on) => { naked = on; makeBody(); }, remake: () => makeBody(), dark: async (on) => { if (on) return hud.veil(true); const at = performance.now(), M = body.person?.body?.material; while (M && !(M.userData.canvas?.ready ?? true) && performance.now() - at < 1500) await nextFrame(); await nextFrame(); await nextFrame(); hud.veil(false); },
  // (Clean again: the blood that was put on you blow by blow goes too, and you say so if you are.)
  done: (how, before, where) => { washed(how === 'basin' ? [body.arm.l.jointed?.mesh, body.arm.r.jointed?.mesh] : null); dirtT = 0; if (where === 'lottie') laundry.bathed(before); if (clean.states().includes('clean') && !before.includes('clean')) condition.mutter('clean', 0.8); } });
player.washer = washing; player.onWashed = () => washing.stop();
const laundry = makeLaundry({ $: hud.$, player, book, clean, memory: () => save.memory, open: (n) => n?.person?.id === 'lottie' && condition.on && trade.open(n), tone: (n) => witness.attitude(n), barks: saidLately, close: () => talk.close(), play: () => play(), heard: (k) => playSound(k), spoken: spokenHtml, words: { ...trade.WORDS.page, on: CLOTHES_WORDS.on },
  say: (n, t) => sceneLine(n, t, 4200), mine: (t) => overboard.barks.put(null, { text: t }, { late: 5 }), changed: () => { undressed = true; washed([body.person?.body]); } });
aid.onDressed = () => { if (condition.on) clean.bloody(CLEAN.spill.wrap, CLEAN.spill.wrap * 0.35); };      // (your hands, from seeing to somebody)
pack.away = () => (condition.on ? laundry.away() : []);
/** A tub that has been pressed E at: let go of, in you get; held, it is your clothes. */
let tubHold = null;
const washAt_ = (b) => { emptyHands(); if (b.kind === 'pump' || b.kind === 'stand') return washing.basin(b); if (b.kind === 'lottie' || !clean.dirty().length) return washing.bath(b); tubHold = { b, timer: setTimeout(() => { const T = tubHold; tubHold = null; if (T && playing()) washing.clothes(T.b); }, HOLD_E * 1000) }; return true; };
/** What people do about the state you are in, a few times a second: a hand over their nose, a step of fear, and the watch, who want to know whose blood it is. */
const noses = new Map(), _nose = new THREE.Vector3();
const holdNose = (n, secs = 3.2) => { if (n.gone || !n.sheet.alive || n.carried || (n.handsFor && n.handsFor !== 'nose')) return; noses.set(n, { t: 0, secs, g: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true } }); };
function nosesTick(dt) {
  for (const [n, N] of noses) {
    N.t += dt; if (N.t > N.secs || n.gone || !n.sheet.alive || n.limpNow || n.state === 'fight' || n.state === 'flee' || (n.handsFor && n.handsFor !== 'nose')) { noses.delete(n); if (n.handsFor === 'nose') n.handsOn(null); continue; }
    const k = n.scale || 1, s = Math.sin(n.yaw), c = Math.cos(n.yaw), h = n.headPoint(_nose), g = N.g; g.p.set(h.x + s * 0.118 * k - c * 0.012 * k, h.y - 0.026 * k, h.z + c * 0.118 * k + s * 0.012 * k); g.n.set(-s, 0.1, -c).normalize(); g.f.set(c * 0.62 - s * 0.12, 0.76, -s * 0.62 - c * 0.12).normalize(); n.handsOn(null, g, 0, 'nose');
  }
}
/** The watch see blood on you: somebody hurt or killed lately, and nobody had for it, is put down to you; and if that comes out later, they remember (src/crimes.js foundOut). */
function bloodSeen() {
  if (!condition.is('bloody') || watch.after_you || player.gone) return; const p = player.pos, n = watch.members?.().find((m) => m.seesHero > 0 && m.aware >= 0.9 && !m.asleep && Math.hypot(m.obj.position.x - p.x, m.obj.position.z - p.z) < CLEAN.sees); if (!n) return;
  n.eyes = { who: player, t: 3 }; const s = crimes.state, now = Math.round(clock.total); s.red = now; const c = crimes.open.find((x) => (x.kind === 'kill' || x.kind === 'hurt') && x.known && !x.proof && !x.sus && Math.abs(now - x.t) < CLEAN.asks * 60); if (c) { crimes.suspect(c); clean.put = c.id; }
}
crimes.sawBloody = (t) => { const r = crimes.state.red; return r != null && r - t > -5 && r - t < CLEAN.asks * 60; };
stealth.reeks = () => condition.on && !player.swimming && condition.is('filthy'); stealth.onSmell = (n) => { if (!n.person?.watch || n.person.id === 'nola') holdNose(n); };
/** How you look with it on, and your hands as you wash them. */
function soilMe() { const v = clean.seen(), k = 1 - washing.rinse, h = { d: v.hands.d * k, g: v.hands.g * k }, u = { d: v.under.d * k, g: v.under.g * k }; body.soil(naked ? { top: u, bottom: u, hands: h } : { ...v, hands: h }); }
/** Each frame of play. */
function cleanTick(dt) {
  if ((dirtT -= dt) <= 0) { dirtT = 0.5; soilMe(); bloodSeen(); if (area.id === 'pub' && !washing.job) {
    // (Lottie dead, and your clothes still with her: they are in the basket by the bath room door, to be taken.)
    const W = laundry.S().wash; if (W && director.dead.has('lottie')) { laundry.S().wash = null; W.keys.forEach((k, i) => area.drop(kindOfKey(k), [4.45 + 0.05 * (i % 2), 0.5 + 0.13 * i, -4.62])); }
     const n = director.byId.lottie?.npc; if (n && !n.gone && n.seesHero > 0 && Math.hypot(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z) < 7 && laundry.S().after) { const t = laundry.after(); if (t) overboard.barks.put(n, { text: t }, { late: 8 }); } } }
  if (condition.S().chilled && (teethT -= dt) <= 0) { teethT = 14 + Math.random() * 22; playSound('teeth', 0.5); player.kick.vr += (Math.random() - 0.5) * 0.25; } nosesTick(dt); washing.tick(dt); if (washing.job) soilMe();
}
condition.on = true; clothWord.of = (key) => (condition.on ? onClothes(key, CONDITION_WORDS.on) : ''); foodWord.of = (key) => { const f = marksOf(key).f; return f == null || !condition.on ? '' : goneBad(key) ? CONDITION_WORDS.bad.word : +f >= clock.day && kindOfKey(key) !== 'fresh_fish' ? 'fresh' : ''; }; foodWord.bad = (key) => condition.on && goneBad(key); foodWord.words = CONDITION_WORDS.bad;
const sick = makeSick({ scene, player, area: () => area, sound: (k, v) => playSound(k, v), soundAt: (...a) => soundAt(...a), voice: (n) => (n ? (n.walk === 'Walk_F_Loop' ? 'Woman' : 'Man') : myVoice()), rumble: (k) => rumble(k),
  // (Heard: heads turn. Nobody comes to see about it.)
  heard: (p, n) => { for (const m of area.npcs) { const q = m.obj.position; if (m === n || m.kindName || !m.sheet.alive || Math.hypot(q.x - p.x, q.z - p.z) > 9 || m.state === 'fight' || m.asleep) continue; if (n) { if (Math.hypot(q.x - p.x, q.z - p.z) < 6) m.eyes = { who: n, t: 2.6 }; } else { m.eyes = { who: player, t: 3.5 }; condition.bother(); } } },
  over: (n, J) => { if (n) drunks.onward(n); else condition.wasSick(J.why); saidOfSick(n); } });
/** What is said once somebody has been sick: by them, and when it was you, by one of those who had to watch (Lottie, when it is her floor). */
const fresh_ = (L) => { const up = L.filter((t) => !saidLately.resting(t)); return up.length ? up[Math.floor(Math.random() * up.length)] : null; };
function saidOfSick(n) {
  const W = CONDITION_WORDS.sick; if (bench.active) return; const p = (n ? n.obj.position : player.pos), far = (m) => Math.hypot(m.obj.position.x - p.x, m.obj.position.z - p.z); { const t = fresh_(n ? W.drunk : W.self); if (t) overboard.barks.put(n, { text: t }, { after: 0.5, late: 6, alive: n ? () => !n.gone : undefined }); } if (n) return;
  const near = area.npcs.filter((m) => !m.kindName && !m.sister && m.sheet.alive && !m.asleep && m.seesHero > 0 && m.state !== 'fight' && far(m) < 7).sort((a, b) => far(a) - far(b)), lottie = area.id === 'pub' && near.find((m) => m.person?.id === 'lottie'), who = lottie || near.find((m) => !m.person && !m.gunman);
  const t = who && fresh_(lottie ? [W.lottie] : W.folk.filter((x) => !x.close || far(who) < 2.6).map((x) => x.text)); if (t) overboard.barks.put(who, { text: t }, { after: 2.4, late: 6, alive: () => !who.gone });
}
const throwUp = (why) => { if (player.swimming || player.ladder || player.vaulting || player.down || player.slump || player.sitting || player.takedown || !player.grounded || player.dragging) return false; emptyHands(); return sick.begin(null, why); };
const drunks = makeDrunks({ area: () => area, barks: { put: (...a) => overboard.barks.put(...a), resting: (t) => overboard.barks.resting(t) }, sick, door: PUB_EXIT.pos, homes: HOME_DOORS, betty: BETTY_AT, ready: () => condition.on && !bench.active && settings.characters > 0 && director.enabled });
const saidGreeting = talkRules.greeting; talkRules.greeting = (n, tone) => (condition.on && !bench.active ? condition.greeting(n, saidLately) : null) || saidGreeting(n, tone);
/** Too drunk to say what you meant to (Matt, Dec 21: "you start talking nonsense"): what comes out instead, none of it twice in three days. */
// (In a quest its own lines stand as they are written: a reply that moves one on, or says `quest`. About somebody dead or badly hurt, `grave`, it is only ever the plainest. Part 17.)
talkRules.slur = (r = {}) => {
  if (player.sheet.perk('happyhour') || !condition.on || !condition.is('drunk') || r.quest || [...(r.passDo || []), ...(r.failDo || [])].some((x) => typeof x === 'string' && /^pq:/.test(x))) return null;
  const L = CONDITION_WORDS.slur; if (r.grave) return L[0]; const up = L.filter((t) => !saidLately.resting(t)), t = (up.length ? up : L)[Math.floor(Math.random() * (up.length || L.length))]; saidLately.heard({ text: t }); return t;
};
trade.rot = (id, key) => (condition.on && goneBad(key) ? CONDITION_WORDS.rot[id] || null : null);
/** What the You page says of it: [[name, what it does], ...]. */
pack.condition = () => (condition.on ? condition.states().map((k) => CONDITION_WORDS.you[k]).filter(Boolean) : []);
watch.drunkWords = CONDITION_WORDS.watch; watch.drunk = (n) => condition.on && area.id === 'town' && condition.is('drunk') && clock.total - condition.bothered < 4 && n.seesHero > 0; watch.drunkTold = () => { condition.bothered = -1e9; };      // (said once for each time you bother somebody)
brawl.onBumped = () => condition.bother();
/** Settings: how much the view sways and blurs when you are drunk. */
const SWAYS = { full: 1, less: 0.5, off: 0 };
const eyes = makeEyes({ canvas, player, condition, sway: () => SWAYS[settings.sway] ?? 1 });
/** How many times the ordinary healing you have asleep (src/wait.js; twice that with Beauty Sleep, D-161). */
const sleepHeals = () => REST.sleepHeals * (player.sheet.perk('beauty') ? PERK.beauty : 1);
/** Whatever you have in your hands is put away or let go of, before they are wanted for something else or your legs go. */
const emptyHands = () => { eat.stop(); binder.stop(); lessons.stop(); washing.stop(); locks.stop(); pocket.stop?.(); if (body.fists) raise(false); if (player.armed) player.holster(); if (player.wields) takeUp(null); if (player.held && !player.stow()) player.putDown(); if (player.crouched) player.crouch(); eHold = null; };
/** Too much to drink, or too long awake: your legs go, your eyes shut, and the hours go by. In Goodhaven's streets, drunk, the watch picks you up and you wake in the lock-up (Matt's card, Jan 1). */
function sinkDown(why) { if (player.slump || player.gone || passing || busy || bench.active) return false; emptyHands(); player.slump = { t: 0, side: Math.random() < 0.5 ? -1 : 1, why, on: false }; setTimeout(() => { playSound('fall', 0.6); rumble('hit'); }, 1300); return true; }
/** What people say of how you are as you go by, once a day each and no oftener than COND.passing: somebody near who can see you, and has nothing better to do. */
let passingT = 6, halfT = 0; const remarked = new Map();
function inPassing(dt) {
  if ((passingT -= dt) > 0 || !playing() || player.crouched || body.fists || player.armed || watch.after_you || overboard.barks.waiting || !condition.seen().length) return; passingT = 2;
  const p = player.pos, near = area.npcs.filter((n) => !n.kindName && !n.sister && n.sheet.alive && n.seesHero > 0 && ['walk', 'stroll', 'act'].includes(n.state) && !n.asleep && !n.drunk && !n.hostile && remarked.get(n.index) !== clock.day && Math.hypot(n.obj.position.x - p.x, n.obj.position.z - p.z) < COND.passing[0]);
  if (!near.length || Math.random() > COND.passing[2]) return; const n = near[Math.floor(Math.random() * near.length)], t = condition.greeting(n, { resting: saidLately.resting, heard: () => {} }); remarked.set(n.index, clock.day);      // (a line rests once it has been said, which it may not be)
  if (!t) return;
  n.eyes = { who: player, t: 4 }; overboard.barks.put(n, { text: t }, { late: 3 }); passingT = COND.passing[1];
  const worst = condition.seen()[0]; if (worst === 'bloody') n.mood = { kind: 'fear', t: 4 }; else if (worst === 'filthy') holdNose(n);      // (D-160)
}
/** Who of the watch would come on you lying there: somebody alive, and a place they go by. */
const pickedUp = () => { if (area.id !== 'town' || crimes.wanted().length) return null; const p = player.pos, near = Object.entries(area.named || {}).some(([k, s]) => /^watch-/.test(k) && Math.hypot((s.approach || s.seat).x - p.x, (s.approach || s.seat).z - p.z) < 17); return near ? [...ON_WATCH].find((id) => !director.dead.has(id)) || null : null; };
async function sunk() {
  const Z = player.slump; Z.on = true; player.gone = true; const why = Z.why, by = why === 'drink' ? pickedUp() : null, [went, woke] = CONDITION_WORDS.dark[why]; sunk.shown = []; hud.prompt('');
  // (A line of the dark stays long enough to be read, and a key goes on past it, as in the lock-up.)
  const show = (t) => { sunk.shown.push(t); hud.dark(t); return new Promise((r) => { const id = setTimeout(() => sunk.next?.(), sunk.quick ? 30 : LOCKUP.line[0] * 1000 + t.length * LOCKUP.line[1] * 1000); sunk.next = () => { clearTimeout(id); sunk.next = null; r(); }; }); };
  sunk.last = { why, by, from: clock.total }; await show(went);
  if (by) { player.slump = null; eyes.clear(); await lockup.in(director.byId[by]?.npc || null, { carried: true, drunk: true }); sunk.last.to = clock.total; eyes.wake(); return; }
  const mins = why === 'drink' ? 60 * (6.5 + Math.random()) : 60 * 5; passing = true; condition.pass(mins / 60, 'rough'); clock.skip(mins); timer.skipped(mins); overboard.passed(mins); crimes.passed(); amends.late(); condition.caughtUp(); director.resync(); populate(); player.sheet.rest(mins, sleepHeals()); applyLight();
  await show(woke); await nextFrame(); await nextFrame(); player.slump = null; player.rousing = 2.6; eyes.wake(); hud.loading(false); player.gone = false; passing = false; sunk.last.to = clock.total; autosave('on sleeping');
}
/** Chests that open (D-156, src/chests.js): both hands to it, so whatever is in them is put away first. */
const chests = makeChests({ player, area: () => area, free: () => playing() && !player.swimming && !player.ladder && !player.sitting && !player.dragging && !player.down && !player.gone && !wear.job && !oil.job && !eat.job && !binder.job && !player.blow, sound: (k, v) => playSound(k, v), noise: (p, r) => area.noise(new THREE.Vector3(p[0], p[1] + 0.4, p[2]), r * hush.covered(), player, 'creak') });
player.chests = chests; const useChest = (c) => { if (body.fists) raise(false); if (player.armed) player.holster(); return chests.use(c); };
/**
 * Locks, and picking them (D-158, src/locks.js). Who sees you at one: its owner has you, as with a theft; somebody on the watch tells you to leave it, once a day, and if you do, that is the
 * end of it; anybody else says something, or nothing, and tells of it later. Nobody sees, and it is found open in time: then word goes round that somebody broke in.
 */
const lockWarn = 3.5;      // (seconds the watch give you to leave it alone)
const sayOwn = (own, plain) => { const t = saidLately.resting(own) ? plain : own; saidLately.heard({ text: t }); return t; };
const locks = makeLocks({ player, area: () => area, memory: () => save.memory, director, scene, free: () => playing() && !player.swimming && !player.ladder && !player.sitting && !player.dragging && !player.held && !player.down && !player.gone && !wear.job && !oil.job && !eat.job && !binder.job && !player.blow && !chests.job,
  // (A padlock to put back: one lying by, or in your pack. D-161.)
  spare: (take) => { const p = player.pos, d = area.dynamics.find((x) => kindOf(x.id) === 'padlock' && !x.gone && Math.hypot(x.body.translation().x - p.x, x.body.translation().z - p.z) < 2.2); if (!d && !player.sheet.count('padlock')) return false; if (take) { if (d) area.removeLoose(d); else player.sheet.remove('padlock', 1); } return true; },
  sound: (k, v) => playSound(k, v), noise: (p, r) => area.noise(new THREE.Vector3(...p), r * hush.covered(), player, 'creak'), say: (t, ms) => hud.toast(t, ms), rumble, self: (t) => setTimeout(() => { if (!talk.open && locks.on) sceneLine(null, t, 2600); }, 1500),
  drop: (at, out) => { const d = area.drop('padlock', [at.x + out.x * 0.05, at.y - 0.05, at.z + out.z * 0.05]); if (d) { d.owner = 'amos'; d.body.setLinvel({ x: out.x * 0.7, y: 0.2, z: out.z * 0.7 }, true); } },
  seen: (n, J, first) => {
    const id = n.person?.id || null, c = J.crime == null ? null : crimes.byId(J.crime), whose = J.L.owner; if (['flee', 'fight', 'attack', 'hit'].includes(n.state) || bench.active) return;
    if (J.L.who.includes(id)) { const W = LOCK_WORDS; J.crime = caught.atLock(n, { whose, crime: c, say: id === 'amos' && locks.state().bought ? W.sold : W.owner[id] }).id; locks.stop(); return; }
    if (ON_WATCH.has(id)) {
      // (Told once, you have a moment to leave it alone. Told already today, or still at it, you were seen breaking in.)
      const S = locks.state(); if (!J.warned) { J.warned = { n, again: S.told === clock.day }; J.warnT = 0; sceneLine(n, sayOwn(LOCK_WORDS.watch[id], LOCK_WORDS.watch.any)); n.eyes = { who: player, t: 8 }; if (n.canBeSent?.()) { const o = n.obj.position, d = Math.hypot(o.x - player.pos.x, o.z - player.pos.z) || 1, k = 1.7 / d, to = area.onNav(player.pos.x + (o.x - player.pos.x) * k, player.feet()[1], player.pos.z + (o.z - player.pos.z) * k); if (d > 2.2 && to) { n.sendTo(NPC.point(to, 'stand', Math.atan2(player.pos.x - to.x, player.pos.z - to.z)), { run: true }); n.timer = 30; lockCame = { n, t: 0 }; } } S.told = clock.day; return; }
      if (J.warned.n === n) J.warnT += 0.25; if (J.warnT > (J.warned.again ? 0.5 : lockWarn)) { J.crime = caught.atLock(n, { whose, crime: c }).id; locks.stop(); } return;
    }
    if (!first) return; J.crime = caught.atLock(n, { whose, crime: c }).id;
    if (!id && !n.sister) { const L = J.kind === 'door' ? LOCK_WORDS.folk : LOCK_WORDS.folk.slice(0, 1), up = L.filter((t) => !saidLately.resting(t)); if (up.length) { const t = up[Math.floor(Math.random() * up.length)]; saidLately.heard({ text: t }); sceneLine(n, t); return; } } hud.toast(LOCK_WORDS.seen, 2600);
  },
  opened: (J, rec) => {
    // (Told to leave it, and you got it open under their eyes.)
    if (J.warned && J.warned.n.senses && area.witnesses().includes(J.warned.n)) J.crime = caught.atLock(J.warned.n, { whose: J.L.owner, crime: J.crime == null ? null : crimes.byId(J.crime) }).id;
    if (bench.active) return; const c = (J.crime == null ? null : crimes.byId(J.crime)) || caught.brokeIn(J.L.owner); rec.c = c.id; hud.toast(`${LOCK_WORDS.open} ${c.seen.length ? LOCK_WORDS.seen : LOCK_WORDS.unseen}`, 3600);
  },
  found: (id, L, who, rec) => { const c = crimes.byId(rec.c); if (!c || c.known || c.done) return; if (director.dead.has(c.whose)) c.whose = who; c.noticeAt = Math.round(clock.total); } });
/** Whoever on the watch came over about it goes back to their rounds a few seconds after you have left it alone. */
let lockCame = null; const lockDone = (dt) => { if (!lockCame || locks.on || (lockCame.t += dt) < 3.5) return; const { n } = lockCame; lockCame = null; if (!n.gone && n.sheet.alive && !crimes.wanted().length) n.onFree?.(); };
player.locks = locks; player.onLockMouse = (dx, dy) => locks.push(dx, dy, PICK.mouse * player.mouseSpeed);
/** Down to a lock: whatever is in your hands is put away first. Returns false if you have nothing to open it with. */
const atLock = (id, lock, c = null) => { if (body.fists) raise(false); if (player.armed) player.holster(); if (player.wields) takeUp(null); return locks.begin(id, lock, c); };
/** You have bought something: whether it was a lockpick of Amos's, and the first (part 16, section 7). */
function soldPick(id, side, got) { if (side !== 'buy' || id !== 'amos' || got.key !== 'lockpick') return null; const S = locks.state(), first = !S.bought; S.bought = true; return first ? (director.dead.has('junie') ? LOCK_WORDS.firstNoJunie : LOCK_WORDS.first) : null; }
/** The keys, the mouse and the controller while you are at one: what stops it (E, Q, or B), and what turns the lock (Space, as well as a click). */
const lockKey_ = (e) => { if (e.code === 'KeyE' || e.code === 'KeyQ') locks.stop(); else if (e.code === 'Space' || e.code === 'Enter') locks.turn(true); };
const lockStick = () => { const k = player.keys, s = player.stick, r = PICK.key / PICK.stick, x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), z = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0); return x || z ? { x: x * r, z: z * r } : { x: s.x || s.lookX, z: s.z || s.lookY }; };
const lockPrompt = () => { const [top, does] = locks.hint() || ['', []]; return top ? `${top}<br>${does.map(([k, t]) => `<kbd>${k}</kbd> ${t}`).join(', ')}` : ''; };
/** Food out of the Pack: the book has to be shut first, so that your hands are free for it. */
pack.eat = (key) => { if (body.fists) raise(false); if (player.armed) player.holster(); if (player.wields) takeUp(null); if (!player.sheet.stack(key)) return false; play(); return eat.start(key); };
/** A bowl set down on Lottie's bar in front of you, where there is room for one: you stand up to the bar for it. */
function eatAtBar(kind) {
  const B = area.barFront; if (!B) return false; if (body.fists) raise(false); if (player.armed) player.holster(); if (player.wields) takeUp(null); if (player.held && !player.stow()) player.putDown();
  const stools = area.spots.filter((s) => /^stool/.test(s.name || '')).map((s) => s.seat.x), near = (x) => stools.some((q) => Math.abs(q - x) < 0.44) || B.clear.some((q) => Math.abs(q - x) < 0.24) || area.dynamics.some((d) => { const t = d.body.translation(); return Math.abs(t.y - B.top) < 0.4 && Math.hypot(t.x - x, t.z - B.z) < 0.15 + Math.max(d.half[0], d.half[2]); }) || area.npcs.some((n) => Math.hypot(n.obj.position.x - x, n.obj.position.z - B.stand) < 0.5);
  let best = null; for (let x = B.x[0]; x <= B.x[1]; x += 0.08) if (!near(x) && (best == null || Math.abs(x - player.pos.x) < Math.abs(best - player.pos.x))) best = x; best ??= player.pos.x;
  if (Math.abs(player.pos.x - best) > 0.12 || Math.abs(player.pos.z - B.stand) > 0.12) { player.pos.x = best; player.pos.z = B.stand; player.body.setTranslation(player.pos, true); } player.yaw = 0; player.pitch = -0.42; player.syncCamera(); return eat.start(kind, { x: best, y: B.top + 0.002, z: B.z });
}
const search = makeSearch({ $: hud.$, player, bodies, book, name: bodyName, heard: (kind) => playSound(kind) });
search.close = () => play();
input.onChange = () => { if (book.open) book.foot(); };
// (The ring coming onto a line of the pack picks that thing, so what it is shows beside the list.)
nav.onMove = (el) => { if (el?.dataset?.bg && creator.isOpen) creator.lookAt(el.dataset.bg); if (el?.classList?.contains('it') && el.dataset.kind) { if (el.closest('#searchbody')) search.pick(el.dataset.kind); else if (el.dataset.side) tradePage.pick(el.dataset.side, el.dataset.kind); else pack.pick(el.dataset.kind); } };
const talk = makeTalk({ $: hud.$, player, rules: talkRules, tone: (n) => witness.attitude(n), regard: (n) => witness.regard(n),
  canTalk: (n) => !!n && (n.gunman ? n.holdsUp || (favors.can(n) && !n.leaving) : favors.can(n)) && !n.kindName && !!n.agent && !busy && !passing && !player.down && !player.gone,
  first: (n) => watch.first(n) || (n.gunman ? drifterNode(n) : caught.first(n)) || (n.gear && withWatch(n) ? { say: '', replies: [lessons.reply(n, talk), ...learned.replies(n)].filter(Boolean) } : null), again: learned.again,
  extra: (n) => [...(orders.giveBack(n) || []), ...laundry.replies(n), ...learned.replies(n)].filter(Boolean),
  onOpen: () => { hud.prompt(''); player.keys.clear(); eHold = null; },
  onClose: (n) => { if (!book.open) lockMouse(); caught.closed(); watch.closed(n); },
  // (Junie shows you where: "up the hill to Dad's stall", and her arm goes up that way. Matt, Dec 23.)
  onSay: (n, text) => { if (n.person?.id === CRATE_JOB.giver && /up the hill/i.test(text)) n.pointAt(CRATE_JOB.drop[0], CRATE_JOB.drop[2]); },
  speak });
applyHabits();
/** Warning somebody off, and yelling (D-156, src/yell.js): G, tapped or held; on a controller the D-pad's left held a moment for the one, and longer for the other (tapped, it is still crouching). */
const yell = makeYell({ player, area: () => area, barks: { resting: saidLately.resting, heard: saidLately.heard, put: (n, L, o) => overboard.barks.put(n, L, o) }, say: (n, t, ms) => sceneLine(n, t, ms), parent: () => save.memory.parent || 'mother',
  free: () => playing() && !talk.open && !busy && !passing && !player.down && !player.gone && !player.swimming && !player.ladder && !player.takedown && !bench.active });
{ const go_ = yell.go; yell.go = (...a) => { const r = go_(...a); if (r) condition.bother(); return r; }; }      // (drunk, it is one of the things the watch minds: D-159)
let yellHold = null; const YELL_AFTER = [0.35, 0.95];
const yellPress = (pad) => { const n = yell.target(1); if (!n) return false; clearTimeout(yellHold?.timer); const H = (yellHold = { n, pad, kind: pad ? null : 'warn' }), yells = () => { if (yellHold !== H) return; yellHold = null; if (playing()) yell.go('yell', yell.target(1) || n); }; H.timer = pad ? setTimeout(() => { H.kind = 'warn'; H.timer = setTimeout(yells, (YELL_AFTER[1] - YELL_AFTER[0]) * 1000); }, YELL_AFTER[0] * 1000) : setTimeout(yells, YELL_AFTER[0] * 1000); return true; };
/** Let go: true if it was a warning. */
const yellUp = () => { const H = yellHold; if (!H) return false; clearTimeout(H.timer); yellHold = null; if (H.kind && playing()) yell.go('warn', yell.target(0) || (yell.target(1) === H.n ? H.n : null) || undefined); return !!H.kind; };
const crouchKey = () => hud.toast(player.crouch() ? 'Crouched: you move quietly and are harder to see. The eye shows who has noticed you.' : 'Standing.', 2200);
/** A note you can read (a pamphlet): its pages, on paper. Reading the pamphlet is something the quest knows. */
const reader = {
  open: false,
  show(kind) {
    if (kind !== 'pamphlet') return false;
    const p = pq.pamphlet, esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    hud.$('readerbody').innerHTML = `<h2>${esc(p.title)}</h2><p class="company">${esc(p.sub)}</p>${p.pages.map(([h, t]) => `<p><i>${esc(h)}</i> ${esc(t)}</p>`).join('')}<p class="foot"><small>${input.pad ? 'A or B to close' : '<kbd>E</kbd> or <kbd>Esc</kbd> to close'}</small></p>`;
    hud.$('reader').classList.remove('hidden'); reader.open = true; pq.read();
    return true;
  },
  hide() { hud.$('reader').classList.add('hidden'); reader.open = false; if (!book.open) lockMouse(); },
};
pack.read = (kind) => reader.show(kind);
/** A skill has gone up a whole point: the handbook says so (a slip). Worked out a few times a second. */
let skillsSeen = null;
const SKILL_WORDS = { guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter', medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics' };
function skillTick() {
  const s = player.sheet.skills, was = skillsSeen;
  skillsSeen = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.floor(v)]));
  if (was && was.__of === player.sheet) for (const k of Object.keys(s)) if (skillsSeen[k] > was[k]) quests.slip('skill', { skill: SKILL_WORDS[k] || k });
  hud.$('keyTrip')?.classList.toggle('hidden', !player.sheet.perk('nola'));
  Object.defineProperty(skillsSeen, '__of', { value: player.sheet, enumerable: false }); if (!bench.active && playing()) learned.tick();
}
/** Sneaking, you knocked something loose (step 8, D-096; Matt, Dec 19): it makes a noise that turns a head or wakes a sleeper. */
function bumpTick() {
  if (!player.crouched || player.gone) return;
  const p = player.pos, now = performance.now();
  for (const d of area.dynamics) {
    if (d === player.held || d.flying || now - (d.bumpedAt || -1e9) < 2000) continue;
    const t = d.body.translation(); if (Math.hypot(t.x - p.x, t.z - p.z) > 0.95 || Math.abs(t.y - p.y) > 1.2) continue;
    const v = d.body.linvel(); if (Math.hypot(v.x, v.y, v.z) < 0.45) continue;
    d.bumpedAt = now; bumpTick.last = { id: d.id, at: now };
    area.noise(t, SENSES.noise.bump, player, 'bump'); soundAt('knock', t, 0.5, 12);
  }
}
pack.standing = () => standing.rows(); pack.lawLines = () => crimes.lines(); pack.lawName = LAW_WORDS.page.name;
/** A gun in your hand (D-092): whoever is near and sees it backs away, and someone says so. Not a crime. */
let gunSaid = 0;
function gunTick() {
  if (!player.armed || player.gone) return;
  for (const n of area.npcs) {
    if (n.gunman || !n.senses || n.state === 'flee' || !(n.seesHero > 0)) continue;
    if (Math.hypot(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z) > OWN.drawn) continue;
    if (n.scare(player, OWN.calm) && performance.now() - gunSaid > OWN.complain * 1000) { gunSaid = performance.now(); const L = DRAWN_GUN.filter((x) => area.id === 'town' || !/square|going inside/.test(x)); speak(n, L[(n.index + clock.day) % L.length]); }
  }
}
/** The guns as a save has them: which was out last, and what is loaded in each. (Before build C there was one.) */
const gunsFrom = (g) => { const G = player.gun; G.kind = isGun(g?.kind) ? g.kind : 'revolver'; for (const k in G.in) delete G.in[k]; Object.assign(G.in, g?.in || { revolver: g?.loaded || 0 }); G.cool = G.reloading = 0; G.load = null; };
gunsFrom(save.gun); player.wield = save.hands?.wield || null;
// The drifter (D-080): one hostile gunman. He lives at his camp in the town until he is killed, and while he is
// after you he follows you through doors: `pursuit` is him on his way to the place you have just gone into.
const drifter = witness.state.drifter; drifter.place ??= 'town';
let pursuit = null;
const gunmanHere = () => area?.npcs.find((n) => n.gunman && !n.gone) || null;
/** His gun has been taken off him: he has another in a few days (a first guess). */
const GUNLESS = 3, gunless = () => drifter.gunAt != null && clock.total - drifter.gunAt < GUNLESS * 1440;
function placeDrifter(at = null, chasing = false) {
  if (!area || drifter.dead || gunmanHere() || benchClock) return null; if (drifter.away && !chasing) { if (clock.total < drifter.away.until) return null; backAgain(); }
  if (!at && (area.id !== 'town' || drifter.place !== 'town' || pursuit)) return null;
  const spot = at || DRIFTER_CAMP;
  const n = new NPC(GUNMAN.look, area, { at: spot.pos, yaw: spot.yaw || 0, gunman: { loaded: drifter.loaded ?? 6, health: drifter.health, armed: !gunless(), angry: chasing || drifterCross(), hands: drifter.hands !== false } });
  area.npcs.push(n); if (!n.hostile && area.named['camp-table']) { n.actAnim = null; n.sendTo(area.named['camp-table']); }
  if (chasing) { n.gunman.exit = true; n.alarm(player); }
  return n;
}
/** He has a reason to shoot at you, and has not let go of it yet: a game day, or three if you hurt him or took his gun. (D-155) */
const CAMP_RULES = { cross: [1, 3], near: 7.5, warn: 3, again: 25, moves: [35, 80], comes: 10, hears: 5.5, off: [57, 0, -14] };
const drifterCross = () => { if (drifter.cross == null) return false; const days = (clock.total - drifter.cross) / 1440, hurt = gunless() || (drifter.health != null && drifter.health < 70); if (days < CAMP_RULES.cross[hurt ? 1 : 0]) return true; drifter.cross = null; drifter.hands = true; const n = gunmanHere(); if (n && n.state !== 'gun') { n.gunman.angry = false; n.gunman.hands = true; n.actAnim = null; } return false; };
/** His gun on you, and the ways past it (D-156, src/holdup.js). Scared off, he is gone from his camp for a few hours, and what was on his table is as he left it; if some of it is not, he knows who by. */
const holdup = makeHoldup({ player, talk, ready: () => !busy && !passing && !player.down && !player.gone && !player.sick && !player.slump && !book.open && !reader.open && !wait.open && !player.ladder && !player.swimming && !player.takedown, say: (n, t) => sceneLine(n, t), heard: (kind) => playSound(kind),
  settle: (n) => { drifter.cross = null; drifter.hands = true; n.gunman.angry = false; n.gunman.hands = true; n.actAnim = null; }, leaves: (n) => { drifter.away = { until: Math.round(clock.total + HOLDUP.away * 60), had: hisTable() }; n.goHome(CAMP_RULES.off); } });
const hisTable = () => (area.id === 'town' ? area.dynamics.filter((d) => d.sale === 'drifter' && !d.gone && !d.free).length : null);
function backAgain() { const had = drifter.away?.had; drifter.away = null; if (had != null && hisTable() < had) { drifter.cross = Math.round(clock.total); drifter.hands = true; } }

/** A few times a second: the drifter in his camp with nothing against you. He is at his table when you come, and by his fire or seeing to it when you do not; and a weapon in
 *  your hand in there gets you his two lines (part 3: "In his camp"), and then his own. */
let campT = 0, campWarn = null;
function campTick(dt) {
  if (drifter.away && area.id === 'town' && !gunmanHere() && clock.total >= drifter.away.until && Math.hypot(DRIFTER_CAMP.pos[0] - player.pos.x, DRIFTER_CAMP.pos[2] - player.pos.z) > 30) placeDrifter();
  const n = gunmanHere(); holdup.tick(n); if (n?.leaving) return; if (!n || !GUNMAN.peace || area.id !== 'town') { campWarn = null; return; } drifterCross(); if (n.hostile || !n.sheet.alive) { campWarn = null; return; }
  if (n.state === 'down' && n.downBy === player) { n.gunman.angry = true; return; }
  const p = n.obj.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z), weapon = !player.gone && (player.armed || !!player.wields || !!player.held?.lit && /^molotov/.test(player.held.id));
  if (weapon && d < CAMP_RULES.near && n.senses && n.seesHero > 0) {
    if (!campWarn || campWarn.done) { if (!campWarn || clock.total - campWarn.at > CAMP_RULES.again) { campWarn = { t: 0, at: clock.total, done: false }; sceneLine(n, LAW_WORDS.caught.drifter.room); } } else if ((campWarn.t += dt) > CAMP_RULES.warn) { campWarn = null; sceneLine(n, LAW_WORDS.caught.drifter.still); holdup.cross(n); return; }
  } else if (campWarn && !weapon) campWarn.done = true;
  if (talk.open || book.open || !n.canBeSent() || n.curious || caught.pending?.n === n) return; const N = area.named, table = N['camp-table']; if (!table) return;
  if ((d < CAMP_RULES.comes && n.seesHero > 0 || d < CAMP_RULES.hears) && !player.gone) { campT = 12; if (n.spot !== table && n.dest !== table) { n.actAnim = null; n.sendTo(table); } return; }
  if (n.state !== 'act' || (campT -= dt) > 0) return; campT = CAMP_RULES.moves[0] + Math.random() * (CAMP_RULES.moves[1] - CAMP_RULES.moves[0]); const night = clock.hour < 6 || clock.hour > 21, to = [N['camp-seat'], N['camp-fire'], night ? N['camp-seat'] : table].filter((s) => s && s !== n.spot); n.sendTo(to[Math.floor(Math.random() * to.length)]);
}
/** You are going through a door with the drifter after you: he will come through it too, as long after you as
 *  it takes him to reach it. */
function notePursuit(to) {
  const n = gunmanHere(), now = performance.now();
  if (n && n.state === 'gun' && !n.holdsUp && n.sheet.alive) {
    const d = Math.hypot(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z);
    drifter.health = n.sheet.health; drifter.loaded = n.gunman.loaded; drifter.place = to;
    pursuit = { to, eta: now + (d / 3.2 + 1.5) * 1000 };
  } else if (pursuit) pursuit = { to, eta: Math.max(pursuit.eta, now) + 2500 };
}
/** Each frame: he arrives through the door you came in by; and once he has given up indoors he goes back to his camp. */
function drifterTick() {
  if (pursuit && area.id === pursuit.to && performance.now() >= pursuit.eta && !player.gone) {
    const at = area.arrivedAt || area.spawn;
    // (If you are standing in the doorway he waits a few seconds for you to move, then comes in anyway.)
    if (Math.hypot(at.pos[0] - player.pos.x, at.pos[2] - player.pos.z) < 1.3 && (pursuit.waited = (pursuit.waited || 0) + 1) < 10) { pursuit.eta = performance.now() + 500; return; }
    pursuit = null;
    if (placeDrifter({ pos: at.pos, yaw: at.yaw }, true)) hud.toast(area.id === 'town' ? 'The drifter comes out after you.' : 'The drifter comes through the door after you.', 3500);
  }
  const n = gunmanHere();
  if (n) { drifter.health = n.sheet.health; drifter.loaded = n.gunman.loaded; if (n.gunman.angry && !n.gunman.hands) drifter.hands = false; if (n.gunman.angry && n.sheet.alive && (drifter.cross == null || n.state === 'gun')) drifter.cross = Math.round(clock.total); }
  else if (!pursuit && !drifter.dead && drifter.place !== 'town' && area.id === drifter.place) drifter.place = 'town';
}
const sunDir = new THREE.Vector3(30, 60, 20), light = {}, bgColor = new THREE.Color();
const PLACE_NAMES = { town: 'the town', pub: 'the pub', store: 'the store' };
/** The light for this moment. Cheap (a few colours set); called a few times a second as the clock runs. */
function applyLight() {
  const e = area.env, hour = clock.hour;
  scene.background = bgColor;
  if (e.daylight) {
    const L = lightAt(hour, light);
    bgColor.setHex(L.horizon);
    scene.fog.color.setHex(L.horizon); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
    hemi.color.setHex(L.hemiSky); hemi.groundColor.setHex(L.hemiGround); hemi.intensity = L.hemiI;
    sun.color.setHex(L.sun); sun.intensity = L.sunI; sunDir.set(...L.sunDir);
    area.setLight?.(L); fire.sunlit = dayness(hour);
  } else {
    fire.sunlit = 0;
    bgColor.setHex(e.bg);
    scene.fog.color.setHex(e.bg); scene.fog.near = e.fogNear; scene.fog.far = e.fogFar;
    // Inside, the room light is warm (D-058, Matt: "I want the light cast to be slightly yellow"); the bulbs add
    // their own pools of light on top (interior.js ceilingBulb). The light through the windows goes with the day.
    const d = dayness(hour);
    hemi.color.set(e.hemiSky ?? 0xffecd2); hemi.groundColor.set(e.hemiGround ?? 0x5a4a3a); hemi.intensity = e.hemi * (0.82 + 0.18 * d);
    sun.color.set(0xffe9c8); sun.intensity = e.sun * (0.15 + 0.85 * d); sunDir.set(30, 60, 20);
    // (Everybody in bed and the lights out: what there is comes in at the windows, blue and dim, and you can still find your way. D-151, src/dark.js.)
    if (!dark.room) { hemi.color.set(0x8ea2cf); hemi.groundColor.set(0x2a2c36); hemi.intensity = e.hemi * (0.52 + 0.4 * d); sun.color.set(0x9db4e6); sun.intensity = e.sun * 1.2; }
  }
  lightLamps(lightAt(hour, light).lamps > 0, e.daylight ? lateWindows(hour) : dark.room);
}
/** Everything about a place's look that is set once on arriving, then the light for the hour. */
function applyEnv() {
  gradePlace(renderer, !area.env.daylight);
  applyPower(area);
  applyLight();
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// Waiting and sleeping (src/wait.js): hours skipped at once. The world catches up and you rest.
const wait = makeWait({
  canRest: () => (!area || busy || bench.active ? 'Not now.'
    : player.swimming ? 'You can\'t rest in the water.'
    : player.held ? 'Put that down first.'
    : watch.after_you ? 'You can\'t rest with the watch after you.'
    : area.fighters().some((f) => f.foe === player && (f.state === 'attack' || f.state === 'fight')) ? 'You can\'t rest while someone is fighting you.' : null),
  onPass: (mins, asleep) => passTime(mins, asleep), lie: () => (condition.on && area.id === 'town' && player.grounded ? CONDITION_WORDS.ground : ''),
});
/** Everyone for the place you are in: `count` people, the six named ones among them. A count of 0 empties the place
 *  (tests), and while the benchmark counts heads the six are away so that 50 people is exactly 50. */
function populate(count = settings.characters) {
  director.setEnabled(count > 0 && !benchClock);
  area.setFillers(count, !director.enabled);
  if (director.enabled) placeDrifter();                    // (not for a head count, or an emptied place)
}
let passing = false;
/** Minutes until whoever's bed it is comes up to it (src/routines.js), or null: you are up and out of it as they do. */
const ownerBack = (spot) => {
  const p = spot?.owner && !director.dead.has(spot.owner) && !director.out.has(spot.owner) ? director.byId[spot.owner] : null; if (!p) return null;
  const at = p.steps.filter((s) => s.place === area.id && s.spot === spot.name).map((s) => (s.t - clock.minutes + 1440) % 1440); return at.length ? Math.min(...at) : null;
};
async function passTime(mins, asleep = false) {
  if (passing) return false;
  { const bed = asleep && asleep !== 'rough' ? player.bedNear() : null, back = bed?.owner && director.enabled ? ownerBack(bed) : null; if (back != null && back < mins + 20) mins = Math.max(5, back - 3); }
  passing = true; player.gone = true;                     // nobody lands a blow or minds you while the hours go by
  hud.loading(true, asleep ? 'You sleep.' : 'You wait.', '');
  await new Promise((r) => setTimeout(r, 700));
  clock.skip(mins); timer.skipped(mins); overboard.passed(mins);
  crimes.passed(); amends.late();
  if (condition.on) { condition.pass(mins / 60, asleep ? (asleep === 'rough' ? 'rough' : 'bed') : 'up'); condition.caughtUp(); }
  director.resync(); populate();                          // people go to where their day puts them now
  player.sheet.rest(mins, asleep ? sleepHeals() : 1);
  if (asleep) player.sheet.mendLimbs(mins / 480);         // a full night mends a limb from nothing
  applyLight();
  await nextFrame(); await nextFrame();
  hud.loading(false);
  player.gone = false; passing = false;
  if (asleep) autosave('on sleeping');                    // (Matt's choice, D-095: autosaves at doors and on sleeping)
  hud.toast(`${asleep ? 'You slept' : 'You waited'}. It is ${clock.time()} on day ${clock.day}.`, 4000);
  return true;
}

/** Door transition: throw away the current place, load and build the next one behind a loading screen. */
// A place that fails to load shows the error screen (with Try again) instead of hanging on the loading screen.
/** The sun goes with you: its shadows reach only so far. */
function sunHere() {
  if (settings.shadows) {
    sun.target.position.set(camera.position.x, 0, camera.position.z);
    sun.position.set(camera.position.x + sunDir.x, sunDir.y, camera.position.z + sunDir.z);
  } else sun.position.copy(sunDir);
}
/**
 * The insides of the town's places made ready while the handbook is open (D-148): what the first time through each door used to wait for. One at a time, and never while you play:
 * each is built (a twentieth of a second), its paints' programs are asked for, and it is thrown away. A place you have been in, or a new kind of light, needs none of it.
 */
let aheadDone = false;
async function ahead() {
  const rest = (ms = 60) => new Promise((r) => { setTimeout(r, ms); }), clear = () => area && !busy && !restoring && !bench.active && !creator.isOpen && (book.open || ahead.now);
  for (const id of Object.keys(builders)) {
    if (id === 'town') continue; while (!clear()) await rest(250); if (area.id === id) continue;
    let A = null; try { A = await builders[id](settings); while (!clear()) await rest(250); await ready.ahead(id, A, camera, () => area.group, rest); } catch (e) { console.warn('ahead', id, e); } finally { A?.dispose(); } await rest(200);
  }
  aheadDone = true;
}
async function go(id, spawn) {
  try { await goNow(id, spawn); } catch (e) {
    console.warn(e);
    busy = true; area = null;
    hud.fail(`Couldn't load ${builders[id] ? (id === 'town' ? 'the town' : id === 'pub' ? 'the pub' : id === 'store' ? 'the store' : 'the house') : `"${id}"`}`, e, () => go(builders[id] ? id : 'town', builders[id] ? spawn : null));
  }
}
async function goNow(id, spawn) {
  busy = true;
  hud.prompt('');
  // (Through a door it is dark for a blink, D-148; the loading screen is for starting the game and for a save.)
  const words = `Loading ${PLACE_NAMES[id] || (id.startsWith('house') ? 'the house' : 'the town')}…`; if (area && !restoring) await hud.veil(true, words); else hud.loading(true, words);
  await nextFrame(); await nextFrame();
  const t0 = performance.now();
  if (area) {
    gore.clear(); shards.clear(); fire.clear(); wildfire.clear(); torches.clear(); flares.out(); if (restoring) spears.load([]); else { spears.leave(); save.spears = []; }
    if (!restoring) { save.bodies[area.id] = area.dynamicState(); bodies.snapshot(true); }      // (a save being loaded already says how this place was left)
    stealth.leaving(); listen.stop(); binder.stop(); lessons.stop(); norush.clear(); if (!restoring) { caught.left(); watch.leaving(id); } else watch.reset(true); amends.stop();
    bodies.leave();
    director.detach();
    scene.remove(area.group);
    player.leave();
    area.dispose();
  }
  if (!builders[id]) throw new Error(`There is no place called "${id}".`);
  const tBuild = performance.now();
  area = await builders[id](settings);
  area.now = () => clock.total;                             // (when a thing broke, and how long ago: src/area.js, REPLACED)
  witness.sync(area);                                       // who is dead stays dead; what it sees is remembered
  area.lampAlong = snuff.along; area.lampHit = snuff.thrown; area.onLamp = (L, by, dir) => snuff.smash(L, by, dir, 'shot'); area.onNoise = (pos, loud, by, kind) => { if (!bench.active) stealth.heard(pos, loud, by, kind); };
  area.onThud = (d, p, by) => { if (!breaks(kindOf(d.id))) area.noise({ x: p.x, y: p.y, z: p.z }, STEALTH.thud * hush.covered(p), null, 'thud'); };
  bodies.told(area);                                        // who lies knocked out somewhere is given no second body here
  // (Not in a benchmark, whose crowd is nobody's neighbours: nothing of it is kept.)
  area.onLimp = (n) => { if (player.lock === n) player.lockNext(); if (!bench.active) bodies.note(n); };
  // A limp body lands (src/ragdoll.js): its thud, louder the harder it came down, a dog's lighter.
  area.onLimpLand = (R, hard) => { const p = R.parts[0]?.body.translation(); if (p) soundAt('fall', p, Math.min(1, Math.max(0.45, hard / 3.5)) * (R.spec === DOG ? 0.55 : 1), 30); };
  area.onLimpRest = (n) => { if (!bench.active) bodies.rested(n); else n.poolOwed = false; };
  area.onComeRound = (n) => { if (player.dragging === n) player.letGo(); bodies.cameRound(n); };
  area.collect ??= null;
  area.onDeath = (n) => {
    witness.death(n); if (n.person) { director.dead.add(n.person.id); applyHabits(); }
    if (!bench.active) { if (n.drowned) bodies.lost(n); else bodies.died(n); }
    if (n.gunman && !n.drowned) {                                         // his revolver and what rounds he had left lie where he fell
      const p = n.obj.position; if (!n.gunTaken) area.drop('revolver', [p.x + 0.3, p.y + 0.3, p.z + 0.2]); n.gunTaken = true;
      area.drop('ammo_box', [p.x - 0.2, p.y + 0.3, p.z + 0.3]);
    }
  };
  overboard.attach(area);                                   // (somebody in the water, or alight: src/overboard.js, D-125)
  area.onWrong = mistake;
  area.onAlarm = (n, bar) => { hud.toast(bar ? 'The drifter is coming at you with a pry bar.' : drifter.cross != null || !GUNMAN.peace ? 'The drifter has seen you. He is going for his gun.' : 'The drifter is going for his gun.', bar ? 2600 : 3800); };
  area.onLimbBack = (d) => gore.adopt(d, area); area.onWound = wound; gore.ground = (x, y, z) => area.floorAt(x, y, z); gore.land = (x, y, z) => area.landAt(x, y, z);
  area.onBurnDeath = (n, by) => { if (by === player) wronged(n, { hit: true, down: true, lethal: true }); };
  // (Into the water alight: a hiss of steam and a splash.)
  area.onBurnedOut = (n, how) => { if (!bench.active) overboard.doused(n, how); if (how !== 'water') return; const q = n.obj.position; fire.steam({ x: q.x, y: (area.water?.surface(q.x, q.z) ?? q.y) + 0.2, z: q.z }); soundAt('splash', q, 0.9, 35); };
  void area.waterMap; area.wetSpots?.();                                      // (where someone alight can run to: found now, not when it is first needed)
  area.onBreak = broke; shards.ground = gore.ground; shards.land = gore.land; shards.wall = (from, dir, reach) => area.wallAt(from, dir, reach);
  // (Someone has walked into a hanging sign with their head: src/duck.js, D-133.)
  // (What is seen and heard of a fight that is not yours, or is: D-133.)
  area.onBarSwing = (n, heavy) => soundAt('barSwing', n.obj.position, heavy ? 0.9 : 0.7, 20);
  area.onSwung = (n, foe, res) => { if (foe === player) return; soundAt(!res?.hit ? 'miss' : res.weapon ? (res.clash ? stopSound(res.weapon, foe.wields) : landSound(res.weapon)) : res.blocked ? 'block' : res.heavy ? 'heavy' : 'hit', n.obj.position, res?.hit ? 0.9 : 0.4, 25); };
  area.onParted = (n, kind, gone) => bodies.parted(n, kind, gone);
  area.onGroan = (n) => { if (!bench.active) { soundAt(voiceOf(n, 'groan'), n.obj.position, 0.8, 16, pitchOf(n)); drunks.bumped(n); } };
  brawl.attach(area); aid.attach(area); { const f = area.onFound; area.onFound = (n, who) => { f?.(n, who); if (!bench.active) watch.found(n, who); }; } (crimes.state.been ??= {})[id] = 1;                     // (last: they go on from what is above)
  area.onSound = soundAt; area.onStep = stepOf; gore.heard = soundAt; area.onBleed = bleeds;
  gore.wall = (from, dir, reach) => area.wallAt(from, dir, reach);
  area.onBang = (pos, loud, by) => { if (!bench.active) watch.heard(pos, loud, by); };
  area.onShot = (by, foe, res) => {
    const d = Math.hypot(by.obj.position.x - player.pos.x, by.obj.position.z - player.pos.z);
    playSound(d < 30 ? (by.gear ? 'shotgunShot' : 'shot') : 'shotFar', d < 30 ? Math.max(0.5, 1 / (1 + d / 30)) : Math.max(0.4, 1 - (d - 30) / 120));
    // (And what it went into, behind you: D-138.)
    if (foe === player && res && !res.hit) { const p = player.pos, a = by.obj.position, l = Math.hypot(p.x - a.x, p.z - a.z) || 1, off = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.4), ux = (p.x - a.x) / l, uz = (p.z - a.z) / l, hit = holeAt({ x: p.x - uz * off, y: p.y + 0.2 + Math.random() * 0.6, z: p.z + ux * off }, { x: ux, y: -0.03 + Math.random() * 0.05, z: uz }, 26); if (hit) { puff.position.set(hit.point.x, hit.point.y, hit.point.z); puff.visible = true; puffT = 0.25; setTimeout(() => soundAt('impact', hit.point, 0.8, 30), 60); } }
    if (foe === player && res && !res.hit) setTimeout(() => playSound('whiz'), 30 + Math.random() * 50);      // it missed you: you hear it go by
  };
  director.reserve(area);                                   // the six's spots are kept for them before anyone else sits down
  area.populate = populate; populate();
  const tBuilt = performance.now();
  law.claim(area);                                          // whose each loose thing is (before the save moves any)
  area.applyDynamicState(save.bodies[id]);
  scene.add(area.group);
  applyEnv(); applyShadows();
  PICTURES.town = settings.resolution < 1 ? 512 : 1024; warmPeople(renderer);
  spawn = spawn || area.spawn;
  player.enter(area, spawn.pos, spawn.yaw);
  area.arrivedAt = { pos: [...spawn.pos], yaw: (spawn.yaw || 0) + Math.PI };   // where whoever follows you in will appear
  if (spawn.pitch) { player.pitch = spawn.pitch; player.syncCamera(); }
  applyHabits();                                            // (their days as the quest and any deaths have left them)
  // (The crates people carry about stand at their errands' ends, D-122: there before anyone is.)
  area.onErrandCrate = () => law.claim(area);                // (whose it is, if it stands in somebody's private room)
  area.errandsWant = bench.active ? null : (name) => director.crateAt(area.id, name); area.errandTick(true);
  director.attach(area);                                    // the six who are in this place right now (src/routines.js)
  job.sync(area);
  pq.sync(area);
  if (save.spears?.length) { spears.load(save.spears); save.spears = []; }      // (any that were sticking in something when this was saved)
  dark.enter(); snuff.enter(); stealth.enter(); oil.enter(); chests.enter(); locks.enter(); yell.enter(); eat.clear(); washing.clear(); noses.clear(); sick.clear(); drunks.out.clear(); pocket.clear(); watchgun.enter();              // (whether there is a light on, which lamps are out, and nobody has heard a thing)
  if (!benchClock) bodies.restore(area);                    // whoever lay here lies here still (or has been seen to)
  area.onWoke = (n, by) => { if (by === player) hud.toast('You woke someone.', 2600); };
  favors.sync(area); if (!benchClock) law.stall(area);       // a banner taken down stays down; Amos's goods are out in his hours
  // A creature that is warning you off says so in words too (there is no sound yet), at most every 8 seconds.
  for (const c of area.creatures) c.onWarn = () => { const now = performance.now(); if (now - (c.saidAt || -1e9) > 8000) { c.saidAt = now; hud.toast(`The ${c.name.toLowerCase()} lowers its head and growls. Back away, or put your fists up (F).`, 4200); } };
  const tCompile = performance.now();
  readyBlood(ready.stand, area.npcs, [weaponMesh('pry_bar'), weaponMesh('machete'), weaponMesh('gutting_knife'), body.arm.r.jointed?.mesh, body.person?.body, ...headKinds()]); gore.ready(ready.stand); washing.stand(ready.stand); flashReady(ready.stand); glowReady(ready); handReady(ready.stand); for (const p of [outGlass(), burningWax()]) ready.stand(p, new THREE.CylinderGeometry(0.04, 0.045, 0.1, 8)); for (const p of foodPaint()) ready.stand(p, new THREE.BoxGeometry(0.05, 0.05, 0.05));      // (the paints of the hurt with them: D-137)
  for (const o of [...watchGear, gunWhole('shotgun'), gunWhole('sawed_off'), makeRound('shells')]) ready.like(o);       // (and what the watch carry: D-140)
  sunHere(); ready.place(area.id, camera, area.streetLights?.lights || []);
  loadMs = Math.round(performance.now() - t0);
  // Where the load went (D-059): building (parts, merging, the walking map, people), shaders.
  area.loadParts = { total: loadMs, build: Math.round(tBuilt - tBuild - (area.bakeMs || 0) - (area.navMs || 0)), merge: Math.round(area.bakeMs || 0), nav: Math.round(area.navMs || 0), shaders: Math.round(performance.now() - tCompile) };
  if (restoring) hud.loading(false); else hud.veil(false);
  hud.reset(); freezes.pass(3);
  busy = false;
}

// ---------- saving and loading (src/save.js, D-095) ----------
/** The game as it stands, as a save holds it: where you are, the place as you leave it, your character, the clock,
 *  and everything the game keeps in `save` as it goes (memories, standing, the favors, the job, other places). */
function snapshot() {
  save.area = area.id;
  save.bodies[area.id] = area.dynamicState(); bodies.snapshot();
  save.player = { p: player.feet().map((n) => Math.round(n * 100) / 100), yaw: player.yaw, pitch: player.pitch };
  save.character = player.sheet.toJSON();
  save.clock = clock.toJSON();
  save.gun = { kind: player.gun.kind, in: { ...player.gun.in } }; save.spears = spears.toJSON(); save.hands = { wield: player.wield, wheel: wheel.toJSON(), wear: wear.save() };
  const { settings: _s, launches: _l, lastBench: _b, ...game } = save;
  return JSON.parse(JSON.stringify(game));
}
/** Whether anyone hostile is attacking or hunting you: someone fighting you, an animal at you, the drifter with
 *  his gun out or coming through a door after you. */
const hunted = () => !!pursuit || watch.after_you || (!!area && (area.fighters().some((f) => f.foe === player && (f.state === 'attack' || f.state === 'fight' || f.state === 'gun'))
  || area.npcs.some((n) => n.gunman && n.sheet.alive && n.state === 'gun')));
let dangerAt = -1e9;
/** Why the game cannot be saved just now, or '' (Matt's choice: not while anyone hostile is attacking or hunting
 *  you, nor for a few seconds after; anywhere else, always). */
function saveBlocked() {
  if (!area || busy || restoring || passing || bench.active || creator.isOpen || player.gone || !player.sheet.alive || player.ladder || player.vaulting) return 'Not just now.';      // (nor half way up a ladder or over a wall: you would come back in mid air)
  if (hunted()) dangerAt = performance.now();
  return performance.now() - dangerAt < SAVES.calm * 1000 ? 'You can\'t save while someone is after you.' : '';
}
const FULL = 'The browser has no room left for saves. Delete or export some (Save and load, in the menu).';
/** Keep the game as a save: an autosave unless `kind` says 'quick' or 'manual' (then `opts.name`, and `opts.id`
 *  to write over one). It does not ask whether saving is blocked: `autosave`, `quicksave` and the save screen do. */
function doSave(reason, kind = 'auto', opts = {}) {
  if (!area || busy || restoring) return false;
  const r = storeSave(kind, snapshot(), { reason, ...opts }); freezes.did('saved');
  doSave.last = r;
  if (r.ok) quests.slip('saved');
  if (r.ok) { device.last = r.meta.id; lastSaveAt = r.meta.at; saveNote = `${kind === 'auto' ? 'autosave' : kind === 'quick' ? 'quicksave' : 'saved'} ${kind === 'manual' ? '' : reason || ''}`.trim(); }
  else saveNote = r.why === 'full' ? 'FAILED: no room' : 'FAILED';
  writeDevice(device);
  return r.ok;
}
/** An autosave, unless saving is blocked. */
const autosave = (reason) => !saveBlocked() && doSave(reason, 'auto');
function quicksave() {
  const why = saveBlocked();
  if (why) { hud.toast(why, 2400); return false; }
  const ok = doSave('', 'quick');
  if (!ok) hud.toast(doSave.last?.why === 'full' ? FULL : 'The quicksave failed.', 5000);      // (saved: the handbook's slip says so)
  return ok;
}
let loadAsked = -1e9;
/** L, twice within three seconds: the quicksave is loaded. */
function quickload() {
  const Q = listSaves().find((m) => m.id === 'quick');
  if (!Q || tooOld(Q)) { hud.toast(Q ? OLD_SAVE : 'There is no quicksave yet. P makes one.', 2600); return false; }
  if (performance.now() - loadAsked > 3000) { loadAsked = performance.now(); hud.toast('Press L again to load your quicksave. What you have done since is lost.', 3000); return false; }
  loadAsked = -1e9; restore('quick');
  return true;
}
/** What a save holds takes the place of what `into` holds, part by part, so that every part of the game that was
 *  handed a piece of the save when the page started (the job's state, people's memories, the drifter) still holds
 *  the same piece, now with the loaded game in it. */
function replaceInto(into, from) {
  for (const k of Object.keys(into)) if (!(k in from)) delete into[k];
  for (const [k, v] of Object.entries(from)) {
    const t = into[k];
    if (v && t && v !== t && typeof v === 'object' && typeof t === 'object' && !Array.isArray(v) && !Array.isArray(t)) replaceInto(t, v); else into[k] = v;
  }
  return into;
}
/**
 * Load a save where the game stands: the game becomes what the save says, behind the loading screen, and you are
 * standing where you saved. Returns whether it did. Should anything go wrong on the way, the page is started
 * again from that save instead, which always works (it is how the game starts).
 */
async function restore(id, said = '') {
  const s = readSave(id);
  if (!s) { hud.toast(listSaves().some((m) => m.id === id && tooOld(m)) ? OLD_SAVE : 'That save could not be read.', 4000); return false; }
  if (busy || restoring || bench.active) return false;
  restoring = true;
  try {
    hud.menu(false); if (pack.open) pack.toggle(false); wait.hide(); eHold = null; pursuit = null; loadAsked = -1e9; dangerAt = -1e9;
    hud.loading(true, `Loading ${s.meta.name}…`);
    await nextFrame();
    // The pieces of a save that the game's parts expect to find, as a new game has them.
    const d = s.data; d.bodies ??= {}; d.job ??= { day: 0, done: 0, owed: 0, on: false };
    const M = (d.memory ??= {}); M.word = null; M.knows ??= {}; M.dead ??= { named: [], fillers: [] }; M.drifter ??= { dead: false, health: null, loaded: 6 }; M.drifter.place ??= 'town';
    d.settings = save.settings; d.launches = save.launches; d.lastBench = save.lastBench;       // the device's own, untouched
    replaceInto(save, d);
    player.sheet = sheetOf(); fixName(); testPicks(); binder.clear(); bgPage.asked = false;
    player.setLook(lookHeight(save.look || DEFAULT_PLAYER_LOOK)); makeBody();
    if (player.armed) player.holster(); body.fists = false; if (player.crouched) player.crouch();
    gunsFrom(save.gun); player.wield = save.hands?.wield || null; hadBar = null; wheel.load(save.hands?.wheel); wear.load(save.hands?.wear);
    clock.load(save.clock); condition.clear(); eyes.clear(); player.slump = null; player.sick = null;
    director.dead = new Set(witness.state.dead.named); bodies.reload();
    talk.close(); quests.toggle(false); skillsSeen = null;
    applyHabits(); director.resync(); favors.forgetGreetings();
    const p = save.player;
    await goNow(save.area in builders ? save.area : 'town', p ? { pos: p.p, yaw: p.yaw, pitch: p.pitch } : null);
    applyLight();
    player.gone = false; passing = false;
    device.last = id; writeDevice(device);
    lastSaveAt = s.meta.at; saveNote = `loaded ${s.meta.name}`;
    hud.toast(`${said}Loaded “${s.meta.name}”: day ${clock.day}, ${clock.time()}.`, 4200);
    restore.last = { id, at: performance.now() };
    return true;
  } catch (e) {
    console.warn('Loading in place failed: the page starts again from the save', e);
    setBoot(id); location.reload();
    return false;
  } finally { restoring = false; }
}

/**
 * Play, timed (D-100, step 9). The benchmark flies a camera over a counted crowd with nobody playing, so the parts
 * of the game that only work while you play (standing, assignments and conversations, the pointing line and the
 * compass) do next to nothing in it. So the same timer runs all the while you play, keeping the newest frames
 * (prof.keep; a paused frame is not kept), and a benchmark's report sets them against the design brief's budget
 * beside its own figures. least: the frames of play there must be for the figures to mean anything; gap: a frame
 * that took longer than this (ms) was the browser away or a place loading, and is left out.
 */
const PLAY_TIMING = { least: 300, gap: 1000 };
function playTiming() {
  const rows = prof.on && !bench.active ? prof.rows.filter((r) => r.gap < PLAY_TIMING.gap) : [];
  if (rows.length < PLAY_TIMING.least) return { frames: rows.length, sum: null };
  return { frames: rows.length, seconds: rows.reduce((n, r) => n + r.gap, 0) / 1000, sum: summarise(rows), people: area?.npcs.length ?? 0, place: area?.label ?? '' };
}
function onBenchDone(results, text) {
  save.lastBench = device.lastBench = { at: Date.now(), results, text };
  prof.start();      // (play is timed again)
  player.enabled = true; player.syncCamera();
  if (benchClock) { clock.held = benchClock.held; clock.load(benchClock); benchClock = null; director.setEnabled(true); director.resync(); populate(); }
  writeDevice(device);                                      // (the benchmark is the device's: no save is written for it)
}

let benchClock = null;
async function startBench(opts) {
  if (bench.active || busy) return;
  bench.play = playTiming();      // (the play before this run, as timed: the report sets it against the budget too)
  hud.menu(false);
  if (area.id !== 'town') await go('town');
  player.enabled = false;
  law.stall(area, true);
  bodies.snapshot(); if (player.dragging) player.letGo();      // (whoever lies about is kept, and lies there again afterwards)
  for (const n of [...area.npcs]) if (n.limpNow && (n.person || n.sister)) area.removeNpc(n);
  bodies.leave();
  benchClock = { ...clock.toJSON(), held: clock.held }; clock.held = 12 * 60; director.setEnabled(false);   // only the counted crowd is measured      // every run is measured at noon; the time is put back after
  bench.start(ctx, opts && !(opts instanceof Event) ? opts : {});
}

// ---------- menu ----------
// Full screen (D-124). Left with the browser's own key, the setting follows, in the menu too.
const full = makeFullScreen({ settings, busy: () => bench.active, changed: () => { writeDevice(device); if (book.open) fillMenu(); } });
/** Which graphics preset the current settings match, or 'custom'. */
function presetName() {
  for (const [name, p] of Object.entries(GRAPHICS_PRESETS)) {
    if (p.resolution === settings.resolution && p.shadows === !!settings.shadows && p.fps === (settings.fps || 0) && p.detail === (settings.detail || 'high')) return name;
  }
  return 'custom';
}
/** What the start of a new game says when the saves here are from an earlier build (D-132). */
const OLD_NOTE = 'Your saves are from an earlier build and can’t be played in this one, so this is a new game. Your settings are kept.';
function fillMenu() {
  const where = firstArea === 'pub' ? 'in Lottie’s' : firstArea === 'store' ? 'in Amos’s store' : firstArea === 'house-0' ? 'in the Pruitt house' : firstArea?.startsWith('house') ? 'inside a house' : 'in the town';
  const kept = listSaves().length, name = String(firstName ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  hud.$('savebox').innerHTML = found
    ? `<b>Save found.</b> This is visit ${save.launches}. You are playing “${name}”, saved ${ago(firstSavedAt)}, ${where}. ${kept} save${kept === 1 ? '' : 's'} kept, on the Saves page.`
    : tooOldNow ? `<b>New game.</b> This is visit ${save.launches}. ${OLD_NOTE}`
    : kept ? `<b>New game.</b> This is visit ${save.launches}. Your ${kept} save${kept === 1 ? ' is' : 's are'} kept, on the Saves page.`
      : `<b>No save yet.</b> This is visit ${save.launches}. The game saves itself at doors and when you sleep, <kbd>P</kbd> quicksaves, and the Saves page keeps as many named saves as you like.`;
  hud.$('setChars').value = settings.characters;
  hud.$('setRes').value = settings.resolution;
  hud.$('setShadows').value = settings.shadows ? 1 : 0;
  hud.$('setDetail').value = settings.detail || 'high';
  hud.$('setLod').value = settings.animLod ? 1 : 0;
  hud.$('setFps').value = settings.fps || 0;
  hud.$('setFull').value = settings.full ? 'on' : 'off'; hud.$('rowFull').classList.toggle('hidden', !full.able);
  hud.$('setFilter').value = settings.filter ? 1 : 0;
  hud.$('setArms').value = settings.arms || 'busy';
  hud.$('setSound').value = settings.sound === false ? 'off' : 'on'; sound.on = settings.sound !== false;
  hud.$('setMusic').value = ['quiet', 'off'].includes(settings.music) ? settings.music : 'on';
  hud.$('setRumble').value = settings.rumble === false ? 'off' : 'on'; rumbling.on = settings.rumble !== false;
  hud.$('setGore').value = settings.gore === false ? 'off' : 'on'; gore.on = settings.gore !== false;
  // (How far your view goes with your steps: D-137. Whoever had it off keeps it off.)
  { const k = Math.round(100 * Math.max(0, Math.min(1.5, settings.steps ?? (settings.bob === false ? 0 : 1)))); hud.$('setBob').value = k; hud.$('bobNow').textContent = k + '%'; player.bob.k = k / 100; player.bob.on = k > 0; }
  hud.$('setSway').value = settings.sway in SWAYS ? settings.sway : 'full'; player.swayK = SWAYS[settings.sway] ?? 1;      // (D-159)
  { const k = Math.round(100 * Math.max(0.2, Math.min(3, settings.mouse ?? 1))); hud.$('setMouse').value = k; hud.$('mouseNow').textContent = k + '%'; player.mouseSpeed = k / 100; }      // (D-153; Matt, Dec 28)
  hud.$('setParry').value = settings.parry === false ? 'off' : 'on';
  { const k = Math.round(100 * Math.max(0, Math.min(1, settings.sway ?? 1))); hud.$('setSway').value = k; hud.$('swayNow').textContent = k + '%'; player.sway = k / 100; }      // (how far your view goes with your own blows: D-136)
  hud.$('setPreset').value = presetName();
  hud.$('setText').value = textSize(); hud.$('setStats').value = settings.stats || 'small';
}
/** The size of the handbook's words: large unless changed (Matt's choice of Dec 19). */
const textSize = () => (['small', 'medium', 'large'].includes(settings.text) ? settings.text : 'large');
const applyText = () => { const b = document.body.classList; b.remove('ui-small', 'ui-medium', 'ui-large'); b.add('ui-' + textSize()); };
applyText(); hud.setStats(settings.stats || 'small');
function play() {
  // (A game begun before there were any backgrounds is asked for one, once each time it is gone on with. D-161.)
  if (!SKIP_CREATOR && save.look && bgPage.wanted && !bgPage.asked && !busy && area) { bgPage.show(); return; }
  hud.menu(false); if (music.audition) { auditionMusic(null); music.marks?.(); } lockMouse(); }
hud.$('btnPlay').onclick = play; hud.$('btnOpen').onclick = play;
hud.$('coverbuild').textContent += ` · build ${__BUILD__}`;      // (which build this is: vite.config.js)
hud.$('setText').onchange = (e) => { settings.text = e.target.value; applyText(); book.render(); };
hud.$('setStats').onchange = (e) => { settings.stats = e.target.value; hud.setStats(settings.stats); };
hud.$('btnBench').onclick = startBench;
// The playtest log (D-108): what the quest timer has written down, to paste to the Story chat.
hud.$('btnTimer').onclick = async () => {
  const text = timer.log((hud.$('coverbuild').textContent.match(/build (\w+)/) || [])[1] || '');
  try { await navigator.clipboard.writeText(text); hud.toast('Playtest log copied. Paste it to the Story chat.'); }
  catch { hud.toast('Could not copy the playtest log.'); }
  hud.$('timerText').textContent = text; hud.$('timerText').classList.remove('hidden');
};
// The freeze log (D-144): what the game was doing each time it stood still, to paste to Claude.
hud.$('btnFreezes').onclick = async () => {
  const text = freezes.log((hud.$('coverbuild').textContent.match(/build (\w+)/) || [])[1] || '');
  try { await navigator.clipboard.writeText(text); hud.toast('Freeze log copied. Paste it to Claude.'); }
  catch { hud.toast('Could not copy the freeze log.'); }
  hud.$('timerText').textContent = text; hud.$('timerText').classList.remove('hidden');
};
// The sound test room (D-082): from the menu, and back to it.
const soundRoom = makeSoundRoom({ $: hud.$, onClose: () => hud.menu(true) });
hud.$('btnSounds').onclick = () => { hud.menu(false); warmSound(); soundRoom.show(); };
// The save screen (src/savescreen.js): from the menu, and back to it.
let keeps = null;
// (In the handbook the bar is Lottie's, the store is Amos's and the house is the Pruitts': the Story tab's "Words to keep the same everywhere".)
const placeName = (id) => (id === 'town' ? 'Goodhaven' : id === 'pub' ? places.local('pub') : id === 'store' ? places.local('store') : id === 'house-0' ? places.local('house') : String(id).startsWith('house') ? 'A house' : id);
const saveScreen = makeSaveScreen({ $: hud.$, list: listSaves, blocked: saveBlocked, placeName,
  suggest: () => `${placeName(area?.id || 'town')}, day ${clock.day}, ${clock.time()}`,
  save: (name, id) => (saveBlocked() || (doSave('', 'manual', { name, id }) ? '' : doSave.last?.why === 'full' ? FULL : 'The save failed.')),
  load: (id) => restore(id).then((ok) => { if (ok) play(); else if (!restoring) hud.menu(true); }),
  remove: deleteSave, out: exportSave, read: importSave, keeps: () => keeps, room: roomUsed, onClose: () => play() });
saveScreen.book = book;
hud.$('btnSave').onclick = () => saveScreen.show();
hud.$('btnCreator').onclick = () => { hud.menu(false); creator.open('edit', { look: { ...save.look, ...(player.sheet.gear.top && player.sheet.gear.bottom ? { top: playerLook().top, bottom: playerLook().bottom } : {}) }, name: player.sheet.name, attributes: player.sheet.attributes }); };
// A new game: the page starts again with no game loaded. Every save is kept. Asked twice.
{ let asked = 0; const b = hud.$('btnReset');
  b.onclick = () => {
    if (performance.now() - asked > 4000) { asked = performance.now(); b.textContent = 'Start a new game? Click again'; setTimeout(() => { b.textContent = 'New game'; }, 4000); return; }
    removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onHide); writeDevice(device); setBoot('new'); location.reload();
  }; }
// (Settings are the device's: kept the moment one is changed, whatever save is loaded or made.)
hud.$('menu').addEventListener('change', () => writeDevice(device));
hud.$('setChars').onchange = (e) => { settings.characters = +e.target.value; area.populate(settings.characters); hud.reset(); };
hud.$('setRes').onchange = (e) => { settings.resolution = +e.target.value; resize(); hud.reset(); };
hud.$('setDetail').onchange = (e) => { settings.detail = e.target.value; area.setDetail?.(settings.detail); hud.reset(); };
hud.$('setShadows').onchange = (e) => { settings.shadows = e.target.value === '1'; applyShadows(); if (area && !busy) ready.place(area.id, camera, area.streetLights?.lights || []); hud.reset(); };
hud.$('setLod').onchange = (e) => { settings.animLod = e.target.value === '1'; hud.reset(); };
hud.$('setFull').onchange = (e) => { full.set(e.target.value === 'on'); };
hud.$('setFps').onchange = (e) => { settings.fps = +e.target.value; hud.reset(); };
hud.$('setArms').onchange = (e) => { settings.arms = e.target.value; body.always = settings.arms === 'always'; };
hud.$('setParry').onchange = (e) => { settings.parry = e.target.value === 'on'; };
hud.$('setSway').oninput = (e) => { settings.sway = +e.target.value / 100; player.sway = settings.sway; hud.$('swayNow').textContent = e.target.value + '%'; };
hud.$('setSway').onchange = (e) => { settings.sway = e.target.value; player.swayK = SWAYS[settings.sway] ?? 1; };
hud.$('setMouse').oninput = (e) => { settings.mouse = +e.target.value / 100; player.mouseSpeed = settings.mouse; hud.$('mouseNow').textContent = e.target.value + '%'; };
hud.$('setBob').oninput = (e) => { settings.steps = +e.target.value / 100; settings.bob = settings.steps > 0; player.bob.k = settings.steps; player.bob.on = settings.bob; hud.$('bobNow').textContent = e.target.value + '%'; };
hud.$('setGore').onchange = (e) => { settings.gore = e.target.value === 'on'; gore.on = settings.gore; if (!gore.on) { gore.clear(); washed(); for (const n of area.npcs) n._marks?.forEach((M) => M.clear()); } };
hud.$('setRumble').onchange = (e) => { settings.rumble = e.target.value === 'on'; rumbling.on = settings.rumble; if (rumbling.on) rumble('heavy'); };
hud.$('setSound').onchange = (e) => { settings.sound = e.target.value === 'on'; sound.on = settings.sound; if (sound.on) playSound('knock'); };
hud.$('setMusic').onchange = (e) => { settings.music = e.target.value; };
// The menu's list of the music (D-089): every piece the game can play, with a button to hear it by itself (so Matt
// can say which belongs where), and the credit its licence asks for.
{ const rows = hud.$('musicrows'), mark = () => { for (const k of Object.keys(PIECES)) { const b = hud.$('mus_' + k); if (b) b.textContent = music.audition === k ? '\u25A0' : '\u25B6'; } };
  rows.innerHTML = Object.entries(PIECES).map(([k, p]) => `<div class="row"><span><button class="small" id="mus_${k}" title="Hear it">\u25B6</button> <b>${p.title}</b></span><span>${p.when}</span></div>`).join('');
  for (const k of Object.keys(PIECES)) hud.$('mus_' + k).onclick = () => { auditionMusic(k); mark(); };
  hud.$('musiccredit').innerHTML = creditLines().map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>');
  music.marks = mark; }
hud.$('setFilter').onchange = (e) => { settings.filter = e.target.value === '1'; applyFilter(renderer, settings.filter); hud.reset(); };
hud.$('setPreset').onchange = (e) => {
  const p = GRAPHICS_PRESETS[e.target.value];
  if (!p) return;
  Object.assign(settings, { resolution: p.resolution, shadows: p.shadows, fps: p.fps, detail: p.detail });
  resize(); applyShadows(); area?.setDetail?.(settings.detail); hud.reset(); fillMenu();
};
// Changing a single graphics setting by hand shows "Custom" (or the preset it now matches).
for (const id of ['setRes', 'setShadows', 'setFps', 'setDetail']) hud.$(id).addEventListener('change', () => { hud.$('setPreset').value = presetName(); });
hud.$('btnBenchClose').onclick = () => { hud.$('bench').classList.add('hidden'); hud.menu(true); };
hud.$('btnCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(hud.$('benchtext').textContent); hud.toast('Copied.'); }
  catch { hud.toast('Could not copy - select the text in the box instead.'); }
};
// (The game lets the mouse go itself when a screen needs the cursor: that is no reason to pause. Only the mouse
// being taken from the game, as Esc does, opens the handbook at Settings and pause.)
let freedAt = -1e9;
{ const exit = document.exitPointerLock?.bind(document); if (exit) document.exitPointerLock = () => { freedAt = performance.now(); return exit(); }; }
document.addEventListener('pointerlockchange', () => {
  if (!player.locked && performance.now() - freedAt < 700) { if (playing() && !fixedView) lockMouse(); return; }
  if (!player.locked && !bench.active && !busy && !book.open && !creator.isOpen && !soundRoom.open && !talk.open && !reader.open && !wait.open && !passing && hud.$('bench').classList.contains('hidden')) hud.menu(true);
});
// Melee controls (step 5a, D-075). The attack button (left mouse; RB on a controller): with something in your hands
// it throws it; with hands down it shoves; with fists up a press is a light blow at once, and holding it on draws
// back a heavy blow that goes when you let go. The guard button (right mouse; LT): fists up and guard raised while
// it is held; a blow that arrives just after it goes up is turned aside (the counter). Q (B): dodge.
const CHARGE = { after: 0.24, full: 0.5, auto: 1.3 };       // seconds held before it counts as a heavy blow; drawn right back; let go by itself
let attackHeld = 0, wantHeavy = 0;
// (D-101: the benchmark's results are a screen too. Left out, the game took the mouse straight back when they came up:
// the view turned behind them and there was no cursor to scroll them with.)
const playing = () => !(!!player.slump || !!player.sick || book.open || soundRoom.open || talk.open || reader.open || bench.active || benchShown() || creator.isOpen || wait.open || passing || busy);
function attackDown(kill = false) {
  if (!playing() || player.takedown) return; if (locks.on) { locks.turn(true); return; }
  // (Behind somebody who has not seen you: an arm round their neck, whatever is in your hands. src/takedown.js, D-152.)
  if (!player.armed) { const n = takedown.near(); if (n) { pocket.stop(); eHold = null; takedown.begin(n, kill); return; } }
  // (What is in your left hand while the right fights stays there: D-133.)
  if (!(player.leftHeld && (body.fists || player.armed)) && player.throwHeld()) return;
  if (player.armed) { player.fire(); return; }
  if (!body.fists) { player.shove(); return; }
  player.attack('light'); attackHeld = performance.now();
}
function attackUp() {
  if (locks.on) { locks.turn(false); return; }
  if (!attackHeld) return;
  const held = (performance.now() - attackHeld) / 1000; attackHeld = 0; player.charging = false; body.charge = 0;
  if (held >= CHARGE.after && playing()) wantHeavy = performance.now();          // goes as soon as the arm is free (meleeTick)
}
function guardDown() { if (playing() && locks.on) { locks.stop(); return; } if (!playing() || (player.held && !player.leftHeld && !player.toLeft())) return; if (player.armed) { aimWanted = true; return; } body.fists = true; attackHeld = 0; wantHeavy = 0; player.charging = false; body.charge = 0; guardWanted = true; }
function guardUp() { guardWanted = false; aimWanted = false; }
let guardWanted = false, aimWanted = false;
/**
 * F, and Y on a controller (D-133; Matt's card, Dec 24: "Tap F raises it, hold F swaps"). A tap raises what you last had
 * up, the pry bar or your fists, or lowers it; held, it changes from one to the other and has it up. A lantern you are
 * carrying goes into your left hand.
 */
const HOLD_F = 0.35; let fHold = null, handsTold = {};
const HOW = 'click to swing, hold for a heavy blow, right click to block, Q to dodge, X to lock on.', ARM = Object.fromEntries(HAND_WEAPONS.map((k) => [k, item(k).name]));
const RAISED = { fists: 'Fists up: click to punch, hold for a heavy blow, right click to block, Q to dodge, X to lock on. F lowers them.', ...Object.fromEntries(HAND_WEAPONS.map((k) => [k, `${ARM[k]} up: ${HOW} Hold F for the wheel.`])), limb: `Up it goes: ${HOW} F brings it down again.` };
function raise(on = !body.fists) {
  if (player.armed) player.holster();
  // (An arm or a leg in your hand is what goes up, and comes down again: D-137.)
  if (on && !player.club) player.clubUp(); else if (!on && player.club) player.clubDown();
  body.fists = !!on; player.fistsUp = body.fists || body.guard;
  // (One that takes both hands: whatever light you carry is set down first, still lit. D-141.)
  if (on && player.held && !player.club && bothHands(player.wield) && player.arms.includes(player.wield)) player.putDown();
  if (on) { if (player.held && !player.leftHeld) player.toLeft(); } else player.toLeft(false);
  // (What to do with them is said in full the first time, and the first time after that you are only told which it is.)
  const what = player.club ? 'limb' : player.arms.includes(player.wield) ? player.wield : 'fists', short = what === 'limb' ? '' : what === 'fists' ? 'Fists.' : ARM[what] + '.';
  hud.toast(!on ? 'Hands down: click to shove.' : handsTold[what] ? short : RAISED[what], !on || handsTold[what] ? 1400 : 5200); if (on) handsTold[what] = true; wheel.tick();
}
// (The spears stuck in things, src/spears.js, and the flare, src/flare.js, are made further up, with the watch.)
// The weapon wheel (D-141, src/wheel.js): a tap of 2, or of the D-pad's right side, is the gun, as it was; held, it opens the wheel, and so does F.
const wheel = makeWheel({ player, hud, words: ARM_WORDS.worn, gun: (k) => `${player.gun.in[k] || 0} of ${GUNS[k].chamber}, ${player.sheet.count(GUNS[k].rounds)} more`, onStep: () => { playSound('knock', 0.25); rumble('knock'); },
  held: () => (player.armed ? player.gun.kind : player.held && !player.leftHeld && kindOf(player.held.id) === 'molotov' ? 'molotov' : body.fists && !player.club ? (player.arms.includes(player.wield) ? player.wield : 'fists') : null),
  onOpen: (on) => { if (on) { guardUp(); attackHeld = 0; wantHeavy = 0; player.charging = false; body.charge = 0; } }, take: (kind) => takeUp(kind) });
wheel.load(save.hands?.wheel); wear.load(save.hands?.wear); pack.wheel = wheel; pack.wear = wear;
/** Mended with a kit, from the Pack: whatever is in your hands is put away first. */
pack.mend = (key) => { if (player.club) player.clubDown(false); if (player.armed) player.holster(); if (body.fists) { body.fists = false; player.fistsUp = false; } if (player.held) freeHand(); const r = wear.withKit(key); if (r !== true) hud.toast(r === 'none' ? 'You have no repair kit.' : 'Not just now.', 1800); return r === true; };
player.onWheelMouse = (dx, dy) => wheel.mouse(dx, dy); player.onWheelStick = (x, y) => wheel.point(x, y);
/** Whatever is in your right hand is out of it: back in your pack, or on the ground if it is not yours or will not go. */
const freeHand = () => { const d = player.held; if (!d) return; if (law.owned(d) || !player.stow()) player.putDown(); };
/** Chosen on the wheel: it is in your hand. A light you already have there goes back into your pack. */
function takeUp(kind) {
  if (!playing() || !player.area || player.down || player.gone) return; const d = player.held, light = kind === 'lantern' || kind === 'torch';
  if (light || kind === 'molotov') {
    if (d && kindOf(d.id) === kind) { freeHand(); playSound('pickup', 0.6); return; }
    if (d) freeHand(); if (kind === 'molotov' || bothHands(player.wields)) { if (player.armed) player.holster(); body.fists = false; player.fistsUp = false; }
    const r = player.holdFromPack(kind === 'lantern' ? litKey(player.sheet, kind) : usedKey(player.sheet, kind)); if (r !== true) { hud.toast(r === 'full' ? 'Too many loose things here already.' : 'Not just now.', 1800); return; }
    if (light && (body.fists || player.armed)) player.toLeft(); playSound('pickup', 0.6); return;
  }
  if (d && !(d.mesh?.userData.hold?.lefty || d.mesh?.userData.hold?.pose === 'hook')) freeHand(); if (player.club) player.clubDown(false);
  if (isGun(kind)) { if (!(player.armed && player.gun.kind === kind)) drawGun(kind); return; }
  player.wield = kind === 'fists' ? null : kind; raise(true); playSound('pickup', 0.5);
}
/** 2 tapped: the gun you had out last, or away with it; with no gun, whatever you last had up. kind: that one, off the wheel. */
function drawGun(kind = null) {
  if (!player.armed && !player.guns.length) { if (player.arms.length) raise(); else hud.toast('You have no gun.', 1500); return; }
  if (!player.armed && player.held && !player.leftHeld) player.toLeft(); if (kind) player.draw(true, kind); else player.draw(); if (!player.armed && !body.fists) player.toLeft(false); wheel.tick();
}
let wHold = null, fWas = false;
const canWheel = () => playing() && !player.down && !player.gone && !player.swimming && !player.ladder && !player.sitting && !player.vaulting && !player.dragging && !player.tending && !player.mending;
/** 2 or F held. (F has raised or lowered your hands the moment it was pressed: that is taken back.) */
function openWheel(byF = false) { fHold = wHold = null; if (!canWheel() || (player.held && player.throwing)) return; if (byF && body.fists !== fWas) { if (player.club) player.clubDown(); body.fists = fWas; player.fistsUp = fWas; hud.toast('', 1); } wear.stop(); wheel.show(); }
/** A weapon that has just gone into your pack is what F raises from then on. */
let hadBar = null;
function barTick() {
  wheel.tick(); const has = player.arms; if (hadBar) for (const k of has) if (!hadBar.includes(k)) { if (body.fists) { hud.toast(`You have a ${inWords(k)}. Hold F for the wheel.`, 4200); continue; } player.wield = k; hud.toast(`You have a ${inWords(k)}. F raises it. Hold F for the wheel.`, 5200); }
  if (!hadBar || hadBar.length !== has.length) hadBar = has.slice();
  if (player.club && (player.down || player.gone || player.swimming || player.ladder || (!body.fists && !body.guard))) player.clubDown(false);
}
/** Each frame: the heavy blow being drawn back, one waiting for the arm, and the guard following its button. */
function meleeTick() {
  const now = performance.now();
  player.fistsUp = body.fists || body.guard;
  if (attackHeld) {
    const held = (now - attackHeld) / 1000;
    if (held >= CHARGE.after && player.canFight) { player.charging = true; body.charge = Math.min(1, (held - CHARGE.after) / CHARGE.full); }
    if (held > CHARGE.auto) attackUp();
  }
  if (wantHeavy) { if (now - wantHeavy > 500 || !playing()) wantHeavy = 0; else if (player.attack('heavy')) wantHeavy = 0; }
  body.guard = player.guard(guardWanted && playing());
  player.aimGun(aimWanted && playing());
}
canvas.addEventListener('mousedown', (e) => {
  if (hud.menuOpen() || soundRoom.open || bench.active || creator.isOpen || wait.open || passing) return;
  if (!player.locked) { lockMouse(); return; }
  if (wheel.open) { if (e.button === 0) wheel.pick(); e.preventDefault(); return; }
  // (Behind somebody who has not seen you the right button kills them, as RT does: D-153.)
  if (e.button === 2) { if (playing() && !player.armed && !player.takedown && takedown.near()) attackDown(true); else guardDown(); } else if (e.button === 0) attackDown(); else if (e.button === 1) { e.preventDefault(); lockKey(); }
});
/** The lock key (X, a middle click, a click of the right stick): take hold of whoever you look at, or let go. */
function lockKey() {
  if (!playing()) return;
  if (player.lock) { player.unlock(true); return; }
  if (!body.fists) { body.fists = true; player.fistsUp = true; }
  if (!player.toggleLock()) hud.toast('Nobody in front of you to lock on to.', 1400);
}
addEventListener('mouseup', (e) => { if (e.button === 2) guardUp(); else if (e.button === 0) attackUp(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (wheel.open && e.deltaY) wheel.step(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('blur', () => { guardUp(); attackHeld = 0; wantHeavy = 0; player.charging = false; body.charge = 0; });
// A controller's buttons are the game's own actions: most by sending the key they stand for, so every rule about
// when a key works holds for the button too.
const padKey = (code, type) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
const PAD_KEYS = { X: 'KeyE', Y: 'KeyF', B: 'KeyQ', UP: 'KeyT', DOWN: 'Tab', START: 'KeyM', RS: 'KeyX', LEFT: 'KeyC', RIGHT: 'Digit2', BACK: 'KeyP' };      // (BACK, the View button: quicksave, D-095)
// In a menu (D-097) the buttons work the ring instead: the D-pad moves it, A presses, B goes back, LB and RB turn
// the handbook's pages, Menu shuts the book.
const PAD_MENU = { UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight', A: 'Enter', B: 'Escape', LB: 'PageUp', RB: 'PageDown', LT: 'KeyQ', RT: 'KeyE', START: 'KeyM' };
const benchShown = () => !hud.$('bench').classList.contains('hidden');
/** The menu that is up, as the element the ring works in (D-106: the stick moves the ring before any button has). */
const menuRoot = () => (padKeys.isOpen ? padKeys.el : book.open ? hud.$('menu') : hud.failing() ? hud.$('failbox') : creator.isOpen ? hud.$('cpanel')
  : soundRoom.open ? hud.$('soundroom') : wait.open ? hud.$('wait') : benchShown() ? hud.$('bench') : null);
const inMenu = () => book.open || wait.open || reader.open || creator.isOpen || soundRoom.open || benchShown() || hud.failing();
const padButtons = {
  down(b) {
    if (padKeys.isOpen) { padKeys.button(b); return; }
    if (b === 'A' && talk.open) { padKey('Enter', 'keydown'); return; }
    if (inMenu() && !talk.open) { if (PAD_MENU[b]) padKey(PAD_MENU[b], 'keydown'); return; }
    if (wheel.open) { wheel.button(b); return; }
    if (player.armed && (b === 'RB' || b === 'RT')) { if (!playing()) return; if (b === 'RB') player.reload(); else player.fire(); return; }
    if (locks.on && playing() && (b === 'RT' || b === 'A')) { locks.turn(true); return; }
    if (b === 'RB') attackDown(false); else if (b === 'RT') { if (takedown.near() && !player.armed) attackDown(true); else if (playing() && body.fists && (!player.held || player.leftHeld)) { attackHeld = 0; wantHeavy = performance.now(); } else attackDown(); }
    else if (b === 'LT') guardDown(); else if (PAD_KEYS[b]) padKey(PAD_KEYS[b], 'keydown');
  },
  up(b) { if (inMenu() && !talk.open) return; if (b === 'RB' || (locks.on && (b === 'RT' || b === 'A'))) attackUp(); else if (b === 'LT') guardUp(); else if (PAD_KEYS[b]) padKey(PAD_KEYS[b], 'keyup'); },
};
// E (D-063): put down what you carry; else a tap takes what you look at into your pack and holding it picks it up
// in your hands (to carry or throw; crates always go in your hands); else use the door.
const HOLD_E = 0.35;
let eHold = null, purseAt = null;
/** Their name inside a sentence, and before a prompt. */
const inName = (n) => (n.person ? firstOf(n.person.id) || n.person.name.split(' ')[0] : n.gunman ? 'the drifter' : 'the townsperson'), beforeName = (n) => (n.person ? n.person.name.split(' ')[0] : n.gunman ? 'The drifter' : 'Townsperson');
const takeNow = (d) => {
  const owner = law.owned(d);
  if (owner && owner !== 'drifter') d.marks = { ...(d.marks || {}), s: TOWN_ID };      // (somebody's: it is stolen goods from here on, seen or not: D-119)
  // (What it was and where it lay, so that it can be put back: src/caught.js.)
  const lay0 = d.body.translation(), turn0 = d.body.rotation(), kind0 = kindOf(d.id), gives0 = item(kind0).gives, from = owner && { id: d.id, kind: kind0, stall: !!d.stall, sale: d.sale, lay: { x: lay0.x, y: lay0.y, z: lay0.z }, turn: { x: turn0.x, y: turn0.y, z: turn0.z, w: turn0.w }, items: [gives0 ? { key: stackKey(gives0[0], d.marks), kind: gives0[0], n: gives0[1] } : { key: stackKey(kind0, d.marks), kind: kind0, n: 1 }] };
  const what = player.takeIntoPack(d);
  if (what !== 'took') return;
  playSound('pickup'); const it = item(player.lastTaken);
  const theft = law.took(d, owner, from || null);                         // (somebody's: that was theft, if anyone saw. src/owners.js)
  hud.toast(theft ? `Stole the ${inWords(player.lastTaken)} (${it.lb} lb).${theft.seen ? '' : ' Nobody saw.'}`
    : `Took the ${inWords(player.lastTaken)} (${it.lb} lb). Carrying ${player.sheet.weight} of ${player.sheet.carryLimit} lb.`, theft ? 4200 : 2600);
};
/** What you can do behind somebody, in one line (D-153; Matt, Dec 28: "To many prompts show up on screen at the same time"). The words are the Story chat's: only the names of the buttons are put in, and theirs is said once. */
const behindPrompt = (back, purse) => {
  const does = back && takedown.prompt(back).replace('hold to', '<kbd>right click</kbd> to').replace('click knock', '<kbd>click</kbd> knock'), pick = purse && kbd(pocket.WORDS.prompt);
  if (does && !does.startsWith('(Name)')) return does;
  return [does?.replace('(Name)', beforeName(back)), pick && (does ? pick.replace('(Name): ', '') : pick.replace('(Name)', beforeName(purse)))].filter(Boolean).join(', ');
};
const eHeld = () => {
  if (!eHold) return;
  const { d, n } = eHold; eHold = null;
  // (Held on a body: you take hold of it, to drag. D-119.)
  if (n) { if (bodies.lies(n) || (n.kindName && n.limpNow)) { if (player.drag(n)) { playSound('pickup'); brawl.dragged(n); if (player.tow?.sea) { if (!towTold) { towTold = true; hud.toast(TOW_HINT, 5200); } } else if (!dragTold) { dragTold = true; hud.toast(DRAG_HINT, 4600); } } else hud.toast('You can’t get hold of them from here.', 1800); } return; }
  if (item(kindOf(d.id)).big) takeNow(d); else player.pickUp(d);
};
/** The lock of a door you picked open, if you can lock it again from where you are (src/perks.js, Leave It the Way You Found It); from inside it is only the latch. */
const lockBack = (d) => { if (!d) return null; const id = area.id === 'town' ? locks.door(d) : d.to === 'town' ? `door:${area.id}` : null; return id && player.sheet.perk('found') && locks.state().open[id] && (area.id !== 'town' || locks.canShut(id)) ? id : null; };
let chestHold = null;
/** Through a door: a hand out to it first. */
function throughDoor(d) {
  // (Somebody behind it who will have nothing to do with you keeps it shut: src/rumour.js, D-140.)
  // (Locked: a key of yours, a pick, or only the handle rattled. Picked open, nobody behind it can keep it shut. D-158.)
  const lock = locks.door(d); let keyed = false;
  if (lock && locks.locked(lock)) { if (locks.keyed(lock)) { keyed = true; playSound('keyTurn'); } else { if (!atLock(lock, d.lock)) locks.tried(d); return; } }
  else if (area.id === 'town' && !(lock && locks.state().open[lock]) && rumour.shut(d.to)) { playSound('knock'); return; }
  body.play('door'); busyDoor = true; if (keyed) setTimeout(() => playSound('doorOpen'), 650); else playSound('doorOpen');
  notePursuit(d.to);
  // (Whoever you are dragging comes through with you: Matt's card, Dec 21. A creature does not.)
  const hauled = player.dragging && !player.dragging.kindName ? bodies.carry(player.dragging) : null; player.letGo();
  setTimeout(() => { busyDoor = false; go(d.to, d.spawn).then(() => {
    if (hauled) { const n = bodies.bring(area, d.spawn || area.spawn); if (n) player.drag(n); }
    playSound('doorClose'); autosave('at a door'); }); }, keyed ? 900 : 230);
}
addEventListener('keyup', (e) => {
  if (locks.on && (e.code === 'Space' || e.code === 'Enter')) locks.turn(false);
  if (e.code === 'KeyE' && tubHold) { clearTimeout(tubHold.timer); const { b } = tubHold; tubHold = null; if (playing()) washing.bath(b); return; }
  if (e.code === 'KeyE' && washing.job?.kind === 'clothes') washing.stop();
  if (e.code === 'KeyE' && doorHold) { clearTimeout(doorHold.timer); const { d } = doorHold; doorHold = null; if (nearDoor === d && playing() && !busyDoor) throughDoor(d); }
  if (e.code === 'KeyE' && chestHold) { clearTimeout(chestHold.timer); const { c } = chestHold; chestHold = null; if (chestNear === c && playing()) useChest(c); }
  if (e.code === 'KeyE') { listen.stop(); pocket.stop(); }
  if (e.code === 'KeyG') yellUp(); if (e.code === 'KeyC' && yellHold?.pad && !yellUp() && playing() && !talk.open) crouchKey();
  if (e.code === 'KeyT' && upHold) { clearTimeout(upHold); upHold = null; if (playing() && !talk.open) { if (!wait.show('wait')) hud.toast(wait.why); } }
  if (e.code === 'KeyE' && amends.mending) amends.stop();
  if (e.code === 'KeyE' && wear.job?.bench) wear.stop();
  if (e.code === 'Digit2' && wHold) { clearTimeout(wHold); wHold = null; if (playing()) drawGun(); }
  if (e.code === 'KeyF' && fHold) { clearTimeout(fHold); fHold = null; }
  if (e.code === 'KeyE' && eHold) { clearTimeout(eHold.timer); const { d, n } = eHold; eHold = null; if (n) { if (!n.kindName && bodies.lies(n) && playing()) { if (player.swimming) hud.toast('Not while you’re both in the water.', 1800); else { search.show(n); brawl.searched(n); aid.pockets(n); } } } else takeNow(d); }
});
addEventListener('keydown', (e) => {
  // The on-screen keyboard is up: a real key puts it away and types in the box itself (D-106).
  if (padKeys.isOpen) { if (!e.isTrusted) { e.preventDefault(); return; } const b = padKeys.value != null && nav.current; padKeys.close(); if (b?.tagName === 'INPUT') b.focus(); }
  const typing = document.activeElement?.tagName === 'INPUT' && document.activeElement.type !== 'range';
  if (soundRoom.open) { if (e.code === 'Escape') soundRoom.hide(); else if (!typing && ring(hud.$('soundroom')).key(e)) e.preventDefault(); return; }      // (its note boxes take every other key)
  if (e.code === 'Tab') e.preventDefault();          // Tab opens the handbook, never moves the browser's focus
  if (hud.failing()) { if (ring(hud.$('failbox')).key(e)) e.preventDefault(); return; }
  // A conversation takes every key (1 to 9, the arrows, E or Enter, Q or Esc); saving is still allowed in one (D-095).
  if (talk.open) { e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyP') quicksave(); else talk.key(e.code); } return; }
  if (reader.open) { if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'KeyQ')) reader.hide(); e.preventDefault(); return; }
  // The handbook (D-097): the ring and the page tabs first; Tab, Esc or M shuts it; J turns to Assignments.
  if (book.open) {
    if (book.key(e)) { e.preventDefault(); return; }
    if (typing || e.repeat || busy || restoring) return;
    if (book.is('perks') && (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyM')) { perkPage.back(); return; }
    if (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyM') { play(); return; }
    if (e.code === 'KeyJ') { if (book.is('assignments')) play(); else book.show('assignments'); return; }
    if (e.code === 'KeyP' && !book.is('cover')) { quicksave(); book.render(); }
    return;
  }
  if (benchShown() && !bench.active) { if (e.code === 'Escape') hud.$('btnBenchClose').click(); else if (ring(hud.$('bench')).key(e)) e.preventDefault(); return; }
  if (creator.isOpen) { if (!busy && ring(hud.$('cpanel')).key(e)) e.preventDefault(); return; }
  if (e.repeat && wait.open) { if (ring(hud.$('wait')).key(e)) e.preventDefault(); return; }
  if (e.repeat || busy || busyDoor || bench.active) return;
  if (wait.open) { if (e.code === 'Escape' || e.code === 'KeyT') wait.hide(); else if (ring(hud.$('wait')).key(e)) e.preventDefault(); return; }
  if (wheel.open) {
    if (e.code === 'Digit2') { wheel.close(); return; } if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { wheel.pick(); return; }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { wheel.step(e.code === 'ArrowLeft' ? -1 : 1); return; }
    if (e.code !== 'Tab' && e.code !== 'KeyM' && e.code !== 'Escape') return; wheel.close();
  }
  if (e.code === 'Tab') { book.show('pack'); return; }
  if (sunk.next) { sunk.next(); return; }      // (on past a line of the dark)
  if (passing) return;
  // (Esc comes here only in full screen, where it is lent to the game: src/fullscreen.js. Elsewhere the browser keeps it to let
  // the mouse go, which opens the same page.)
  if (e.code === 'KeyM' || e.code === 'Escape') { book.show('settings'); return; }
  if (player.takedown) return;                              // (both arms round somebody's neck: nothing else until that is over)
  if (locks.on) { lockKey_(e); return; }                    // (both hands at a lock: D-158)
  if (washing.job) { if (e.code === 'KeyE' && !e.repeat && washing.job.kind === 'bath') washing.stop(); return; }      // (your hands are wet: D-160)
  if (e.code === 'KeyE' && player.sitting) { player.stand(); return; }
  // (On a ladder both hands are on it: nothing is drawn, taken, waited for or dodged until you are off it, D-110.)
  if (player.ladder && LADDER_KEYS.has(e.code)) return;
  if (e.code === 'KeyQ') { player.dodgeNow(); return; }
  if (e.code === 'KeyX') { lockKey(); return; }
  // Sneaking and the gun (D-080): C crouches; 2 draws the revolver or puts it away; R loads it.
  if (e.code === 'KeyC') { if (!e.isTrusted && input.pad && yellPress(true)) return; crouchKey(); return; }
  if (e.code === 'KeyG') { yellPress(false); return; }
  if (e.code === 'Digit2') { clearTimeout(wHold); wHold = setTimeout(openWheel, WHEEL.hold * 1000); return; }      // (tapped, the gun: when it comes up again)
  if (e.code === 'KeyR') { player.reload(); return; }
  if (e.code === 'KeyF') { fWas = body.fists; raise(); clearTimeout(fHold); fHold = setTimeout(openWheel, HOLD_F * 1000, true); return; }
  if (lockup.dark) { lockup.next(); return; }
  if (e.code === 'KeyE' && aid.tending) { aid.stop(); return; }
  if (e.code === 'KeyE' && binder.job) { binder.stop(); return; }
  if (e.code === 'KeyE' && playing() && player.tripAt(lessons.hint() ? lessons.on.n : null)) { player.trip(lessons.hint() ? lessons.on.n : null); return; }      // (Nola's Trick: D-161)
  if (e.code === 'KeyE' && wear.job) { wear.stop(); return; }
  if (e.code === 'KeyE' && !e.repeat && playing() && !talk.open && !book.open && amends.near()) { amends.begin(); return; }
  if (e.code === 'KeyE' && playing() && wear.bench && !talkTo && !bodyAt && !lookAt) { if (wear.worn().length) { if (body.fists) raise(false); if (player.armed) player.holster(); wear.atBench(); } else narrate(ARM_WORDS.nothing); return; }
  if (e.code === 'KeyE' && spearAt && playing()) { const at = spears.pull(spearAt); if (at) { body.play('reach', at); hud.toast('Took your spear.', 1400); } return; }      // (D-142)
  if (e.code === 'KeyE' && hurtAt && playing()) { aid.start(hurtAt); return; }      // (somebody badly hurt: a bandage, if you have one. D-138)
  if (e.code === 'KeyE' && begAt && playing() && begAt.spare()) return;      // (they are on their knees: you let them go, D-137)
  // (Behind somebody who has not seen you E is a hand in their pocket and nothing else, from the moment it is pressed: to speak to them, stand up. Matt's card, Dec 28, D-153: let go too soon it
  // used to begin a conversation.)
  if (e.code === 'KeyE' && purseAt && playing()) { if (player.held) player.toLeft(); pocket.begin(purseAt); pocket.called(inName(purseAt)); return; }
  if (e.code === 'KeyE' && player.putDown()) return;
  // Dragging a body (D-119): E lets go of it; at a door, E takes it through with you.
  if (e.code === 'KeyE' && player.dragging && !nearDoor) { player.letGo(); return; }
  if (e.code === 'KeyE' && !player.dragging && bodyAt) { eHold = { n: bodyAt, timer: setTimeout(eHeld, HOLD_E * 1000) }; return; }
  if (e.code === 'KeyE' && paperAt === 'stack' && pq.takeGuide()) { hud.toast('Took a pamphlet. Read it from your pack.', 2600); return; }
  if (e.code === 'KeyE' && paperAt === 'box' && pq.takeBox()) { hud.toast(`${pq.boxOwned ? 'Stole' : 'Took'} the pamphlet box (${item('pamphlet_box').lb} lb).`, 3200); return; }
  if (e.code === 'KeyE' && talkTo && talk.start(talkTo)) return;
  if (e.code === 'KeyE') {
    const look = player.lookAtLoose();
    if (look) { eHold = { d: look, timer: setTimeout(eHeld, HOLD_E * 1000) }; return; }
  }
  if (e.code === 'KeyE' && chestNear && playing()) { const id = locks.chest(chestNear); if (id && chestNear.u < 0.02 && locks.locked(id)) { atLock(id, chestNear.lock, chestNear); return; } if (chestNear.u < 0.02 && locks.canShut(id)) { const c = chestNear; chestHold = { c, timer: setTimeout(() => { chestHold = null; if (chestNear === c && playing()) { emptyHands(); locks.shutIt(id, c.lock, c); } }, HOLD_E * 1000) }; return; } useChest(chestNear); return; }      // (D-156; its lock first, D-158)
  if (e.code === 'KeyE' && washNear && playing()) { if (!e.repeat && !tubHold) washAt_(washNear); return; }      // (a pump, a basin or a tub: D-160)
  // (A hanging lantern: a hand up to it, its little door, a breath. D-151.)
  if (e.code === 'KeyE' && lampNear && playing()) { if (snuff.press(lampNear)) { body.play('lamp', lampNear.at); if (lampNear.how === 'on') playSound('snuff', 0.8); } return; }
  if (e.code === 'KeyE' && favors.pull()) return;
  if (e.code === 'KeyE') { const l = player.held || talkTo ? null : player.ladderNear(); if (l && player.grabLadder(l.L, l.way)) return; }
  if (e.code === 'KeyE' && nearDoor) {
    // (Held, you put your ear to it and listen; let go of at once, you go in: D-151. With somebody in tow there is no listening.)
    // (And one that you picked open, you lock again, once you have learned how: D-161.)
    const back = lockBack(nearDoor); if ((back || listen.can(nearDoor)) && !player.dragging) { const d = nearDoor; doorHold = { d, timer: setTimeout(() => { doorHold = null; if (nearDoor !== d || !playing()) return; if (!back) listen.start(d); else if (area.id === 'town') { emptyHands(); locks.shutIt(back, d.lock); } else { body.play('door'); locks.latch(back); } }, HOLD_E * 1000) }; return; }
    throughDoor(nearDoor);
    return;
  }
  if (e.code === 'KeyE') { const seat = player.seatNear(); if (seat && player.sit(seat)) return; }
  if (e.code === 'KeyE' && !player.sitting && player.bedNear()) { if (!wait.show('sleep')) hud.toast(wait.why); return; }
  // Whistling (D-151): H, or the D-pad's up held down, which tapped is still the wait.
  if (e.code === 'KeyH') { if (playing()) stealth.whistle(); return; }
  if (e.code === 'KeyT') { if (!e.isTrusted && input.pad) { clearTimeout(upHold); upHold = setTimeout(() => { upHold = null; if (playing()) stealth.whistle(); }, HOLD_E * 1000); return; } if (!wait.show('wait')) hud.toast(wait.why); return; }
  // Quicksave and quickload (D-095): keys a Chromebook has (F5 would reload the page, and it has no F keys).
  if (e.code === 'KeyP') { quicksave(); return; }
  if (e.code === 'KeyL') { quickload(); return; }
  // J opens the handbook at its Assignments page.
  if (e.code === 'KeyJ') { book.show('assignments'); return; }
  if (e.code === 'KeyB') startBench();
  if (e.code === 'KeyK' && !player.throwCrate()) hud.toast(area.full ? 'Too many loose things here already.' : 'Crate limit reached for this place.');
});
// The screen stays awake while you play (D-125; Matt's phone went to sleep during a benchmark, and a Chromebook played with a
// controller may too): held while the game runs or the benchmark does, let go in the handbook and its menus, and asked for again when you come back to the tab (the
// browser takes it away whenever the tab is hidden). A browser that has no such thing, or refuses, is left alone.
const awakeScreen = {
  held: null, asking: false, refused: 0, asks: 0,
  tick() {
    const want = document.visibilityState === 'visible' && (!hud.menuOpen() || bench.active) && !busy, api = navigator.wakeLock;
    if (!want) { if (this.held) { const h = this.held; this.held = null; h.release().catch(() => {}); } return; }
    if (this.held || this.asking || !api || performance.now() < this.refused) return;
    this.asking = true; this.asks++;
    api.request('screen').then((h) => { this.held = h; h.addEventListener('release', () => { if (this.held === h) this.held = null; }); }, () => { this.refused = performance.now() + 30000; }).finally(() => { this.asking = false; });
  },
};
// A browser can close without warning: an autosave when the tab is hidden or closed, if saving is not blocked.
const onHide = (e) => { if (document.visibilityState === 'hidden' || e?.type === 'pagehide') { autosave('on leaving'); writeDevice(device); } };
document.addEventListener('visibilitychange', onHide);
addEventListener('pagehide', onHide);

// ---------- main loop ----------
let padOn = false;
let mindsMe = null;
// What the play screen says at a ladder, on one, and in the water at a boat's side (D-110; Matt, Dec 20: "We should
// make sure that there is a prompt to climb up and down ladders"). The build chat's own words.
const LADDER_PROMPT = { up: 'Ladder: <kbd>E</kbd> climb up', down: 'Ladder: <kbd>E</kbd> climb down', on: 'Ladder: forward climbs, back goes down, <kbd>Space</kbd> lets go', haul: '<kbd>Space</kbd> pull yourself up' };
/** Said the first time you drag someone (D-120): the build chat's own words. */
const DRAG_HINT = 'You’ve got hold with both hands. Look back to see where you’re going.'; let dragTold = false;
/** And the first time you have hold of them in the water (D-125). */
const TOW_HINT = 'You’ve got them by the shoulders, face up. Swim for the beach: nobody can be got up a ladder like this.'; let towTold = false;
/** What the play screen says at a body, and while you drag one (D-119). The build chat's own words. */
const BODY_PROMPT = { search: '{who}: <kbd>E</kbd> search, hold <kbd>E</kbd> drag', creature: '{who}: hold <kbd>E</kbd> drag', sea: '{who}: hold <kbd>E</kbd> take hold', tow: '{who}, held up in the water: <kbd>E</kbd> let go', dragging: 'Dragging {who}: <kbd>E</kbd> let go', door: '<kbd>E</kbd> {door}, and bring them with you' };
/** The words' own `E`, as the key it is. */
const kbd = (t) => t.replace(/\bE\b/, '<kbd>E</kbd>');
const LADDER_KEYS = new Set(['KeyE', 'KeyQ', 'KeyC', 'Digit2', 'KeyR', 'KeyF', 'KeyX', 'KeyT', 'KeyG']);
let last = performance.now(), nearDoor = null, talkTo = null, lookAt = null, chestNear = null, paperAt = null, awake = 0, busyDoor = false, bodyAt = null, begAt = null, hurtAt = null, spearAt = null;
let wasAtLock = false;
let lastMarks = [], washNear = null, lampNear = null, doorHold = null, upHold = null; let compassMarks = [], compassPlaces = []; const _fwd = new THREE.Vector3();
const info = { people: 0, animated: 0, calls: 0, tris: 0, dynamics: 0, awake: 0, place: '', loadMs: 0, save: '' };

let fixedView = null;   // tests only (__wl.view): hold the camera at a position, looking at a point
let pace = 1;     // tests only (`__wl.pace`): how fast the game's time runs against the clock, so a film can be made of a quick movement
let airFor = null, airDt = 0, musicDt = 0;      // the place the air's mix was last worked out for, and the time since the loops and the music were last eased (D-101)
let musicFight = false;
/**
 * One part of a frame, by itself (D-150): if the program makes a mistake in it, that is noted (the freeze log, and once on the screen) and the rest goes on.
 * Before this a mistake anywhere ended the frame before it was drawn, and the next one, for as long as whatever set it off was there: the picture stood still
 * and the gun still fired, since a click is not part of the frame (Matt, Dec 27: "the game still freezes up during gun fights").
 */
function mistake(what, e) {
  if (!freezes.wrong(what, e)) return; console.error(`${what}:`, e);
  if (freezes.wrongs.size <= 3) hud.toast('Something went wrong, and the game carried on. “Copy freeze log” in the menu has it, for Claude.', 6000);
}
const part = (what, f) => { try { return f(); } catch (e) { mistake(what, e); return undefined; } };
function tick(now) {
  requestAnimationFrame(tick);
  try { turn(now); } catch (e) { mistake('a frame', e); if (area && !busy && !creator.isOpen) part('the picture', () => { camera.updateMatrixWorld(); renderer.render(scene, camera); }); }
}
function turn(now) {
  // Steady 30 (Matt, Dec 16, D-048): the Chromebook's graphics chip needs about 24 ms for a town frame, more than one
  // 60 Hz refresh, so frames came 17, 33 or 50 ms apart. Drawing on every other refresh shows each for the same 33 ms.
  // The 4 ms margin lets a refresh that arrives a touch early count. The benchmark sets its own cap per step.
  // (The controller is read on every screen refresh, before the steady 30 below, so a press never waits for a frame.)
  if (!bench.active && area && !busy) {
    padOn = pollPad(player.stick, padButtons);
    const padDt = Math.min(0.1, (now - (tick.padAt || now)) / 1000);
    if (padOn && inMenu() && !talk.open) {
      const root = menuRoot(); if (root && nav.root !== root) ring(root);
      nav.stick(player.stick.x, player.stick.z, padDt); nav.scrollStick(player.stick.lookY, padDt);
    } else if (padOn && talk.open) { const d = nav.stickDir(0, player.stick.z, padDt); if (d) talk.key(d === 'up' ? 'ArrowUp' : 'ArrowDown'); }
    tick.padAt = now;
    if (!creator.isOpen) meleeTick();
  }
  // A screen has just shut (a conversation, the handbook, any menu): the press that shut it is used up, so holding A
  // or Space from it does not jump (D-106; Matt, Dec 20: "I don't want the guy to jump when leaving a conversation").
  { const up = inMenu() || talk.open; if (tick.up && !up) player.spend(); tick.up = up; }
  const cap = bench.active ? bench.cap : settings.fps;
  if (cap && now - last < 1000 / cap - 4) return;
  const ms = now - last; last = now;
  if (!creator.isOpen && !busy && area) norush.tick(Math.min(ms / 1000, 0.1));
  const dt = Math.min(ms / 1000, 0.1) * pace * wheel.slow * norush.slow;      // (the weapon wheel up: time all but stops)
  if (creator.isOpen) { creator.frame(dt); renderer.render(creator.scene, creator.camera); hud.frame(ms); return; }
  if (busy || !area) return;
  timer.tick(ms, !passing && !inMenu() && !player.gone);        // (the quest timer counts play only; a conversation is play)
  frame++;
  hud.frame(ms);
  if (!bench.active) freezes.frame(ms, now);
  prof.begin(ms);

  if (bench.active) bench.update(dt, camera, info);
  else if (fixedView) { if (fixedView.live) player.update(dt); camera.position.set(...fixedView.pos); camera.lookAt(...fixedView.look); }   // tests: a set view
  // (safe: nobody lands a blow on you while a menu is up)
  // (With the handbook open, or something being read, the game is paused and you with it: nothing moves you, not
  // even your own weight. A place that has only just loaded has not had its first moment of physics yet.)
  else if (book.open || reader.open) { player.safe = true; player.enabled = false; }
  else { player.safe = soundRoom.open || wait.open || talk.open || benchShown(); player.enabled = !player.safe && !player.gone && !player.slump && !player.sick; part('you', () => player.update(dt)); const f = player.feet(); area.avoid(f[0], f[1], f[2]); }
  prof.mark(bench.active ? bench.doing : 'input');
  // Your own body: where you stand, doing what you do; seen from its eyes (or from outside, in a test's view).
  // (Timed as animation, D-101: the brief's budget puts "the player's body" there.)
  part('your body', () => body.update(dt, player, camera, { view: fixedView ? 'outside' : 'own', shadows: settings.shadows, visible: !bench.active && !player.down && !player.slump }));
  prof.mark('anim');
  if (player.sitting && !fixedView && !bench.active) camera.position.copy(body.eyeAt);
  if (!((talk.open || book.open || reader.open) && !bench.active)) player.sheet.tick(dt);      // (paused: no rest is had, no wound mends)
  if (!area || busy) return;   // the benchmark may have just finished
  // A conversation (src/talk.js, D-096): time stops. The clock and everyone else stand still; the one you are
  // talking to turns to you, and the view comes round to their face.
  // The handbook (src/handbook.js, D-097) pauses the game the same way: "Take A Moment".
  const still = (talk.open || book.open || reader.open) && !bench.active;
  // (Timing, D-100: each row of the design brief's time budget is its own part. What a benchmark step sets going
  // itself, a gunfight or a fire, is counted as that.)
  prof.mark(bench.active ? bench.doing : 'input');
  if (talk.open && still) part('talk', () => talk.frame(dt));
  part('quests', () => quests.tick());
  if (!still && !bench.active) { part('the dark', () => { dark.tick(dt); snuff.tick(dt); }); part('your noise', () => hush.tick(dt)); part('who is wary', () => stealth.tick(dt)); part('a hand in a pocket', () => pocket.tick(dt)); part('lamp oil', () => oil.tick(dt)); part('eating', () => eat.tick(dt)); part('a bandage', () => binder.tick(dt)); part('a lesson', () => lessons.tick(dt)); part('how you are', () => { if (condition.on) { condition.tick(dt); eyes.tick(dt); cleanTick(dt); if ((halfT += dt) > 0.5) { condition.dates(); inPassing(halfT); halfT = 0; } } sick.tick(dt); if (player.slump && player.down) { player.slump = null; eyes.clear(); } if (player.slump && !player.slump.on && player.slump.t > EYES.shut[0] + 0.25) sunk().catch((e) => mistake('coming round', e)); }); part('the drunks', () => drunks.tick(dt)); part('a chest', () => chests.tick(dt)); part('a lock', () => { locks.tick(dt, locks.on ? lockStick() : null); lockDone(dt); }); part('the watch’s gun', () => watchgun.tick(dt)); part('listening', () => listen.tick(dt)); }
  prof.mark('quests');
  // The clock runs with the world (D-071); the light follows it four times a second.
  if (!still) clock.advance(dt);
  if (frame % 32 === 0) awakeScreen.tick();
  if (frame % 8 === 4 || frame % 8 === 2 || frame % 8 === 6) if (flares.light && !still) { applyLight(); flares.shine({ hemi, sun, fog: scene.fog, back: bgColor }); }      // (it gutters: oftener, while there is one up)
  if (frame % 8 === 0 && !still) part('the day', () => {
    applyLight(); if (flares.light) flares.shine({ hemi, sun, fog: scene.fog, back: bgColor }); prof.mark('scene'); director.update();
    senseLight.now = area.id === 'town' ? lightAtHour(clock.minutes / 60) : SENSES.indoors;      // how far anyone can see (src/senses.js)
    prof.mark('people');
    if (frame % 64 === 32 && !bench.active) snuff.due();
    if (frame % 64 === 0) { witness.tick(); favors.tick(); if (!bench.active) { const who = area.npcs.filter((n) => n.seesHero > 0 && n.senses && !n.gunman); if (who.length) { crimes.sighted(who.map(keyOf), area.id, player.pos.x, player.pos.z); watch.sighted(who); } crimes.tick(); amends.late(); } prof.mark('standing'); }
    if (frame % 16 === 0 && !bench.active) { gunTick(); campTick(16 / 60); skillTick(); barTick(); prof.mark('combat'); }
  });
  prof.mark('people');
  if (!still) { part('the drifter', drifterTick); prof.mark('combat'); if (player.crouched && !bench.active) { part('a knock', bumpTick); prof.mark('senses'); } if (!bench.active) { part('a scene', () => pq.sceneTick(dt)); prof.mark('quests'); } }      // (a knock lasts a moment: looked for every frame, and only while creeping)
  if (puffT > 0) { puffT -= dt; puff.material.opacity = Math.max(0, puffT * 3); puff.scale.setScalar(1 + (0.25 - puffT) * 6); if (puffT <= 0) puff.visible = false; }
  { const fov = talk.open && still ? TALK.fov : locks.on && locks.on.phase !== 'out' ? PICK[locks.on.kind].fov : player.armed && player.gun.aiming ? holdOf(player.gun.kind).fov : 70; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 12); camera.updateProjectionMatrix(); } }
  prof.mark('input');
  // The air of the place (src/sound.js, D-078, in layers since D-085): by the hour, how near the water, the pub's door
  // and a fire you are, and how many people are in the room.
  // (D-101: worked out four times a second, not every frame: where you stand and the hour change slowly, and a new
  // mix every frame was garbage every frame. The loops still ease toward it every frame.)
  if (frame % 8 === 0 || airFor !== area) { airFor = area; const S = area.sounds || {}, p = player.pos, town = area.id === 'town';
    ambience(airMix({ town, pub: area.id === 'pub', indoors: !town, hour: clock.minutes / 60,
      shore: town && S.shore != null ? 1 - (S.shore - p.z) / AIR_SHORE : 0,
      pubDoor: S.pubDoor ? Math.hypot(p.x - S.pubDoor[0], p.z - S.pubDoor[1]) : null,
      // (a hearth, or anything burning: that is heard from twice as far)
      fire: ((d) => (d < 1e8 ? d : null))(Math.min(S.fire ? Math.hypot(p.x - S.fire[0], p.z - S.fire[2]) : Infinity, fire.nearest(p) * 0.5)),
      crowd: town ? 0 : area.npcs.reduce((n, m) => n + (m.dead ? 0 : 1), 0) })); }
  // (D-101: the loops and the music are eased toward what is wanted ten times a second, with the time since, not
  // every frame: each step speaks to every player the browser has, and nobody hears the difference.)
  airDt += dt; musicDt += Math.min(ms / 1000, 0.1);
  if (frame % 3 === 0) { ambienceTick(airDt); airDt = 0; }
  // Music (src/music.js, D-089): a piece for the hour now and then; a fight's own while someone is fighting you.
  if (frame % 16 === 0) musicFight = area.fighters().some((f) => (f.foe === player && (f.state === 'attack' || f.state === 'fight')) || (f.gunman && f.state === 'gun'));
  if (frame % 3 === 0) { const md = musicDt; musicDt = 0; musicTick(md, { on: sound.on && settings.music !== 'off' && !bench.active && !soundRoom.open, level: settings.music === 'quiet' ? MUSIC.quiet : 1, fight: musicFight,
    hour: clock.minutes / 60, place: area.id, indoors: area.id !== 'town', menu: hud.menuOpen() }); }
  prof.mark('sound');
  if (!still) {
    part('the crate job', () => job.update(dt)); prof.mark('quests');
    if (!bench.active) {
      part('the law', () => law.tick(dt)); part('being caught', () => caught.tick(dt)); if (frame % 30 === 4) part('his jobs', () => orders.tick()); part('yelling', () => yell.tick(dt)); part('wear', () => wear.tick(dt)); part('the watch', () => watch.tick(dt)); if (watch.on) part('talk going round', () => rumour.tick(dt)); part('amends', () => amends.tick(dt)); prof.mark('standing');
      part('the pamphlets', () => pq.tick(dt)); prof.mark('quests');
    }
  }

  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  power.dips = !bench.active && !fixedView;     // the plant's flickers stay out of the benchmark and test views
  if (!still) {
    part('the power', () => { powerTick(dt); applyPower(area); });
    part('the place', () => area.update(dt, camera, frustum, frame, settings.animLod));
    part('blood', () => gore.tick(dt)); prof.mark('blood'); part('shards', () => shards.tick(dt)); part('fire', () => fireTick(dt)); prof.mark('fire'); part('the glow', () => area.glowTick(dt, frame, (d) => worth(d) && !d.sale));
    if (!bench.active) { part('bodies', () => bodies.tick(dt)); part('what the watch carry', () => watch.gear()); prof.mark('people'); }
    part('sounds held on', () => heldSounds(dt));
  }

  sunHere();

  prof.mark('scene');
  if (bench.active) prof.gpuBegin();      // (the graphics chip is timed only in the benchmark: in play nothing extra is asked of it)
  if ((undressed || dressedIn !== wearing()) && !book.open && !player.held && !player.dragging && !player.ladder) makeBody();
  if (figure.shown) figure.draw(now, dt, padOn ? player.stick.lookX : 0);      // (first, in a corner of the canvas: the world is drawn over it)
  renderer.render(scene, camera);
  prof.gpuEnd(); if (!bench.active) ready.tick();
  prof.mark('draw');

  // doors
  nearDoor = null;
  if (!bench.active) {
    const f = player.feet();
    for (const d of area.doors) if (Math.hypot(f[0] - d.pos.x, f[2] - d.pos.z) < d.radius && Math.abs(f[1] - d.pos.y) < 1.5) nearDoor = d;
    // Someone you can speak to comes before a loose thing behind them.
    // (Faye's stack and her box, looked at squarely, come before her: she sits just behind them.)
    paperAt = player.held || book.open || player.sitting || still ? null : pq.stackNear() ? 'stack' : pq.boxNear() ? 'box' : null;
    // (Someone lying dead or knocked out, or the dead dog: to search or to drag, before anything behind them. D-119.)
    bodyAt = (player.lock && body.fists) || player.held || player.dragging || book.open || player.sitting || paperAt || still || player.down ? null : bodies.near();
    begAt = book.open || still || player.down || player.sitting ? null : area.npcs.find((n) => n.begs && n.foe === player && player.facing(n, 2.6, 0.7)) || null;
    hurtAt = book.open || still || player.dragging || (player.lock && body.fists) ? null : aid.near();
    spearAt = !spears.list.length || book.open || still || player.dragging || player.sitting || player.down || (player.lock && body.fists) ? null : spears.near();
    const fighting = !!player.lock && body.fists;            // (nothing is asked or offered in the middle of a fight: D-135)
    const whom = fighting || player.held || player.dragging || book.open || player.sitting || paperAt || bodyAt ? null : player.personNear(), who = whom && player.crouched && unaware(whom) && !whom.lying ? null : whom, tone = !who ? null : who.gunman && !who.hostile ? 'neutral' : witness.attitude(who);
    const talks = !!who && !!tone && (who.gear ? watch.business() || withWatch(who) : tone !== 'refuse' || caught.knows(who)) && favors.can(who) && !body.fists && !player.armed && !who.lying;
    talkTo = talks ? who : null;
    // (At somebody's back, and they have no idea: what the attack button does there, and E held. D-152.)
    const backAt = still || book.open || player.dragging || bodyAt || fighting ? null : takedown.near(); purseAt = still || book.open || player.dragging || bodyAt || fighting ? null : pocket.near();
    mindsMe = !talks && who && who.state !== 'down' && who.state !== 'dead' && tone === 'refuse' ? who : null;
    if (who && !passing && !body.fists && !player.down && !still && !(player.crouched && unaware(who)) && !who.gunman) favors.greet(who);     // the first look at someone close by: they say something (D-092), if they know you are there
    const look = fighting || talks || paperAt || player.held || book.open || player.sitting || bodyAt || player.dragging ? null : player.lookAtLoose();
    const theirs = look && law.owned(look) ? 'steal' : 'take';
    lampNear = fighting || look || talks || paperAt || player.held || book.open || bodyAt || player.dragging || still || player.down ? null : snuff.near();
    const banner = look || talks || paperAt || lampNear || book.open ? null : favors.bannerNear();
    const ladderAt = look || talks || paperAt || player.held || book.open || player.sitting ? null : player.ladderNear();
    const benchAt = look || nearDoor || talks || paperAt || ladderAt || player.sitting ? null : wear.bench; lookAt = look; chestNear = look || talks || paperAt || bodyAt || player.dragging || fighting || book.open ? null : chests.near();
    washNear = look || nearDoor || talks || paperAt || bodyAt || ladderAt || benchAt || chestNear || lampNear || fighting || still || book.open || player.down || !condition.on ? null : washing.near();
    const seat = look || nearDoor || talks || paperAt || ladderAt || benchAt || washNear ? null : player.seatNear();
    const big = look && item(kindOf(look.id)).handsOnly, only = look && item(kindOf(look.id)).big;
    if (!player.down || book.open) downShown = -1;
    // Pointing at something (D-097): its name, then what E does. Taking what is someone's says Steal, in red.
    const Name = (id) => { const t = thingName(id); return t[0].toUpperCase() + t.slice(1); }, STEAL = '<b class="steal">Steal</b>';
    if (!!locks.on !== wasAtLock) document.body.classList.toggle('atlock', wasAtLock = !!locks.on);      // (what the hands do goes to the foot of the screen, clear of the lock)
    if (player.down && !book.open) { const t = downPrompt(); if (t != null) hud.prompt(t); }
    else if (takedown.on) hud.prompt('');
    else if (locks.on) hud.prompt(talk.open || book.open ? '' : lockPrompt());
    else if (yellHold?.kind && !talk.open && !book.open) hud.prompt(`${beforeName(yellHold.n)}: ${yellHold.pad ? '<kbd>C</kbd>' : '<kbd>G</kbd>'} ${yell.WORDS.buttons.warn}`);
    else if (washing.job && !talk.open && !book.open) hud.prompt(washing.job.kind === 'clothes' ? sharePrompt(washing.share) : washing.job.phase === 'wash' ? '<kbd>E</kbd> stand up' : '');
    else if (pocket.on) hud.prompt(kbd(pocket.WORDS.stop));
    else if ((backAt || purseAt) && !talk.open && !reader.open) hud.prompt(behindPrompt(backAt, purseAt));
    else if (aid.tending) hud.prompt(tendPrompt());
    else if (binder.job && !talk.open && !book.open) hud.prompt(sharePrompt(binder.share));
    else if (lessons.hint() && !talk.open && !book.open) hud.prompt(`<kbd>E</kbd> ${lessons.hint()}`);
    else if (!still && !book.open && player.sheet.perk('nola') && player.tripAt()) hud.prompt(`<kbd>E</kbd> ${PERK_WORDS.keys.nola}`);
    else if (amends.near() && !talk.open && !book.open) hud.prompt(amends.mending ? sharePrompt(amends.share) : 'Net: hold <kbd>E</kbd> to mend it');
    else if (wear.job && !talk.open && !book.open) hud.prompt(sharePrompt(wear.share));
    else if (spearAt && !reader.open) hud.prompt(`<kbd>E</kbd> ${GUN_WORDS.pull}`);
    else if (hurtAt && !reader.open) hud.prompt(aid.stocked ? `${bodyName(hurtAt)}: <kbd>E</kbd> bandage them` : `${bodyName(hurtAt)}: badly hurt. You have no bandage.`);
    else if (begAt && !reader.open) hud.prompt(`${bodyName(begAt)}: <kbd>E</kbd> let them go`);
    else hud.prompt(book.open || still || reader.open || fighting ? '' : player.ladder ? (player.ladder.mode === 'on' ? LADDER_PROMPT.on : '') : player.held ? (player.leftHeld ? `${Name(player.held.id)}: <kbd>E</kbd> put down` : `${Name(player.held.id)}: <kbd>Click</kbd> throw, <kbd>E</kbd> put down`)
      : player.dragging ? (nearDoor && !player.dragging.kindName ? BODY_PROMPT.door.replace('{door}', nearDoor.label) : (player.tow?.sea ? BODY_PROMPT.tow : BODY_PROMPT.dragging).replace('{who}', bodyName(player.dragging)))
      : bodyAt ? (bodyAt.kindName ? BODY_PROMPT.creature : player.swimming ? BODY_PROMPT.sea : bodies.free(bodyAt) ? BODY_PROMPT.search : BODY_PROMPT.search).replace('{who}', bodyName(bodyAt))
      : look ? (big ? `${Name(look.id)}: <kbd>E</kbd> pick up` : `${Name(look.id)}: <kbd>E</kbd> ${theirs === 'steal' ? STEAL : 'take'}${only ? '' : ', hold <kbd>E</kbd> carry'}`)
      : chestNear && chestNear.u < 0.02 && locks.locked(locks.chest(chestNear)) ? kbd(locks.prompt(locks.chest(chestNear)))
      : chestNear ? `Chest: <kbd>E</kbd> ${chestNear.u > 0.5 ? 'close' : 'open'}${chestNear.u < 0.02 && locks.canShut(locks.chest(chestNear)) ? `, hold <kbd>E</kbd> ${PERK_WORDS.lock}` : ''}`
      : paperAt === 'stack' ? 'Pamphlets: <kbd>E</kbd> take one'
      : paperAt === 'box' ? `Pamphlet box: <kbd>E</kbd> ${pq.boxOwned ? STEAL : 'take'}`
      : talks ? `${beforeName(who)}: <kbd>E</kbd> talk`
      : lampNear ? kbd(snuff.prompt(lampNear))
      : washNear ? CONDITION_WORDS.wash[washNear.kind].replace(/\bE\b/g, '<kbd>E</kbd>')
      : banner ? `Cult banner: <kbd>E</kbd> pull down (${STEAL})`
      : mindsMe ? `${whoIs(mindsMe) === 'Townsperson' ? 'They want' : whoIs(mindsMe) + ' wants'} nothing to do with you.`
      : player.sitting ? '<kbd>E</kbd> stand up'
      : ladderAt ? LADDER_PROMPT[ladderAt.way]
      : player.swimming && player.haulAt ? LADDER_PROMPT.haul
      : benchAt ? (wear.worn().length ? `Workbench: hold <kbd>E</kbd> to fix your ${inWords(wear.worn()[0])}` : 'Workbench: nothing of yours to fix')
      : nearDoor && listen.on ? ''
      : nearDoor ? `${locks.door(nearDoor) && locks.locked(locks.door(nearDoor)) ? kbd(locks.prompt(locks.door(nearDoor))) : `<kbd>E</kbd> ${nearDoor.label}`}${lockBack(nearDoor) ? `, hold <kbd>E</kbd> ${PERK_WORDS.lock}` : listen.can(nearDoor) ? `, ${kbd(listen.WORDS.hold)}` : ''}` : seat ? 'Seat: <kbd>E</kbd> sit' : player.bedNear() ? 'Bed: <kbd>E</kbd> sleep' : '');
    // The compass (D-097): places near and not yet found, and where the open assignments point. Places are found by going to them.
    if (frame % 2 === 0 && !still) {
      player.forward(_fwd); const p = player.pos;
      if (frame % 16 === 0) { places.tick(area.id, p.x, p.z); compassMarks = questMarks().map(markHere).filter(Boolean); compassPlaces = area.id === 'town' ? places.unfound().filter((q) => Math.hypot(q.at[0] - p.x, q.at[1] - p.z) < PLACES.near).map((q) => q.at) : []; }
      // (Indoors the place is turned as its building is, so north is the same way in as out.)
      const th = TOWN_TURNS[area.id] || 0, c = Math.cos(th), sn = Math.sin(th), turn = th ? ([x, z]) => [x * c + z * sn, -x * sn + z * c] : (q) => q;
      hud.compass(turn([_fwd.x, _fwd.z]), turn([p.x, p.z]), compassPlaces.map(turn), compassMarks.map(turn));
    }
  }

  save.playSeconds += dt;
  if (frame % 8 === 0 && hunted()) dangerAt = performance.now();      // (saving stays blocked for a few seconds after: saveBlocked)

  if (frame % 15 === 0) { awake = 0; for (const d of area.dynamics) if (!d.body.isSleeping()) awake++; }
  info.people = area.npcs.length; info.animated = area.animated;
  info.calls = renderer.info.render.calls; info.tris = renderer.info.render.triangles;
  info.dynamics = area.dynamics.length; info.awake = awake;
  info.place = area.label; info.loadMs = loadMs;
  info.save = `${saveNote}, ${ago(lastSaveAt)} (visit ${save.launches})`;
  hud.update(now, info);
  hud.clockText = () => clock.label();
  hud.vitals(player.sheet, body.fists || body.guard || player.armed || musicFight || !!player.down, !!aid.bleeding, condition.on ? condition.states() : []);
  hud.fight(player, body.fists || body.guard); hud.parry(player.cue && settings.parry !== false && !book.open && !talk.open); sparks.tick(dt); bloodTick(dt); if (player.swimming) washed();
  hud.senses(area.watched(), player.crouched, player.armed ? { loaded: player.gun.loaded, of: gunOf().chamber, spare: player.sheet.count(gunOf().rounds), reloading: player.gun.reloading > 0 } : null, bench.active ? undefined : { lit: player.lit, heard: stealth.justHeard, marks: player.crouched || stealth.justHeard || frame % 4 === 0 ? (lastMarks = stealth.marks()) : lastMarks });
  prof.mark('hud');
  if (still) prof.drop(); else prof.end();      // (paused, the game does nothing: such a frame is not counted as play)
}

// ---------- boot ----------
(async () => {
  try {
    hud.loading(true, 'Loading…', 'Starting physics and navigation');
    await Promise.all([RAPIER.init(), initRecast(), loadGun(import.meta.env.BASE_URL + 'assets/')]);
    resize(); fillMenu();
    const p = save.player;
    await go(save.area in builders ? save.area : 'town', p ? { pos: p.p, yaw: p.yaw, pitch: p.pitch } : null);
    if (!save.look && SKIP_CREATOR) { save.look = validLook(DEFAULT_PLAYER_LOOK); fixName(); }
    await loadCharacters();
    makeBody(); await painted();
    testPicks(); if (!save.look) creator.open('new', { attributes: player.sheet.attributes, note: tooOldNow ? OLD_NOTE : '' }); else book.show('cover');
    writeDevice(device);                             // records the visit count straight away
    // (Chrome can clear a site's storage when the disk runs low, as a 4 GB Chromebook's may: it is asked to keep
    // the saves, and the save screen says plainly what it answered.)
    keepSaves().then((k) => { keeps = k; });
    // The player's own body (arms and legs in view) comes next in step 3, made from playerLook() with makePerson().
    // Tests hold the clock at a time: 'day' (noon), 'dusk', 'night', an hour as a number, or null to let it run.
    const setTime = (t) => { clock.held = t == null ? null : ({ day: 12, dusk: 18.8, night: 23, dawn: 5.9 }[t] ?? t) * 60; clock.advance(0); applyLight(); };
    // Tests move the clock and put everyone where that time has them (the clock keeps running from there).
    const timeTo = (hour, day = clock.day) => { clock.held = null; clock.set(hour, day); director.resync(); populate(); applyLight(); };
    window.__wl = { comboFor, binder, BIND, norush, learned, lessons, LESSON, PERK, PERK_WORDS, PICKS, GROW, HOUR, SHOWN, earned, listOf, waiting, takePerk, perkPage, bgPage, SIX, beganAs, lockBack, creator, clothWord, clean, CLEAN, onCloth, washing, WASH, laundry, LAUNDRY, holdNose, noses, cleanTick, bloodSeen, washNear: () => washNear, talkRules, condition, COND, CONDITION_WORDS, goneBad, sick, SICK, eyes, EYES, drunks, DRUNKS, Reeling, sinkDown, sunk, throwUp, inPassing, REEL, foodWord, freezes, locks, LOCKS, PICK, LOCK_WORDS, atLock, throughDoor, padButtons, chests, CHEST, useChest, orders, ORDERS, holdup, HOLDUP, yell, YELL, drifterNode, backAgain, FOOD, spoon, takeNow, trade, tradePage, TRADE, TRADERS, eat, EAT, GUNMAN, eatAtBar, campTick, watchgun, WATCHGUN, oil, OIL, takedown, TAKE, pocket, POCKET, unaware, attackDown, attackUp, seenFrom, dark, DARK, skyAt, snuff, hush, HUSH, stealth, STEALTH, listen, FOLDED, foldedClothes, CLOTHES_WORDS, ahead: () => { ahead.now = true; return ahead(); }, get aheadDone() { return aheadDone; }, figure, playerLook, ready, freezes, scene, spears, flares, wound, makeRound, spotsOn, item, kindOf, hemi, gunsFrom, gunWhole, gunParts, workGun, HELD, GUN_KINDS, makeHand, HAND_POSES, blowOf, LOOSE: LOOSE_WEAPONS, rumour, RUMOUR, crimes, caught, watch, lockup, amends, LAW, LAW_WORDS, CAUGHT, WATCH, LOCKUP, AMENDS, HALL_EXIT, MEND_AT, LAID, wildfire, BLAZE, aid, AID, Hurt, WOUNDED, gore, standing, begging: () => area.npcs.find((n) => n.begs && n.foe === player && player.facing(n, 2.6, 0.7)) || null, blood: { struckMarks, markBody, marksOf: bloodOf, marksOn, bodyParts, HURT, MARKS: BLOODMARKS }, painted, nerveOf, swingPose, BEAT, PARRY, BLOWSWAY, sparks, bar: { BAR, weaponMesh, armOf, barMesh, barInHand, looseBar }, WEAPONS, finish, BREATH, BARHAND, Bout, BOUT, plead, DUCK, brawl, mayDie, blackOut, KNOCKED, raise, get wakeAt() { return wakeAt; }, set wakeAt(f) { wakeAt = f; }, PROTECT, TAKES, YIELDS, NERVE, SLIP, DRIFTER_BAR, raise, openWheel, takeUp, drawGun, torches, TORCHES, wheel, WHEEL, WHEELED, iconAt, wear, WEAR, usedKey, wornOf, stateOf, keenOf, ARM_WORDS, newBodies, full, awakeScreen, waterBench, Swim, overboard, ONLOOK, WATER_SOUNDS, BARKS, BARK_WORDS, SWIMMER, LADDER, ASHORE, NEVER_FIGHT, WaterMap, brinkAlong, TOW, WORK, WOOD, SPLIT, STANCE, TASKS, LOAD, CARRIED, THREE, holdSound, warmSound, HELD_SOUNDS, bodies, search, BODIES, POCKETS, SISTERS, whoOf, RAG, HUMAN, DOG, DRAG, LIMP_FALL, BODY_PROMPT, SEARCH_WORDS, bodyName, items: { stackKey, marksOf, markWords, TOWN_ID }, get bodyAt() { return bodyAt; }, NPC, timer, input, useController, padKeys, menuRoot, LOOK_GUARD, prof, playTiming, talk, quests, pq, LINES, TALK, MOUTH, WOKEN, reader, habits, book, nav, mapPlaces: places, questMarks, get mapShown() { return mapShown; }, padButtons, TOWN_MAP, TOWN_PLACES, sceneLine, get area() { return area; }, get pace() { return pace; }, set pace(v) { pace = v > 0 ? v : 1; }, places: Object.keys(builders), LIMITS, REPLACED, combat: { shoot, GUNS, strike, THROWN, thrownStrike, thrownHard, ATTACKS, FIGHT, SIDES, COMBOS, COMBO, STAMINA, comboFor, hitChance, hitPower, targetAlong, inReach, partAt }, rumbling, lockKey, AMBIENCE, airMix, AIR, gore, GORE, GLOW, wound, soundRoom, SOUND_LIST, AMBIENCE_LIST, heardAt, MOVE, BOB, REACH, GAIT, LOOK, PACE, RUN, STEPS, OTHERS_STEPS, makePerson, validLook, gunInfo, twoHanded, hairReport, get clips() { return clips; }, shards, BREAKS, FALL, FALLS, LIE, CLIMB, HAUL, CLIMB_HANDS, LADDER_PROMPT, GROUND, THROW, throwStyle, blaze, fire, FIRE, FIRE_LOOK, BURN, DISTRACT, setFire, set fireDice(v) { fireDice = v; }, fireRules, FIRE_TUNING, FIRE_DAMAGE_TABLE, FIRE_SOURCES, burnRules, burnRate, burnOdds, BURN_MODEL, step: (dt) => { frame++; area.update(dt, camera, frustum, frame, false); fireTick(dt); }, PIECES, MUSIC, music, musicFor, musicTick, auditionMusic, creditLines, musicLevels, pickMusic, SWAY, PLAYER, BRAWL, witness, drifter, placeDrifter, gunmanHere, notePursuit, wronged, GUNS, GUNMAN, WITNESS, MEMORY, standing, law, favors, speak, STANDING, GROUPS, MEMBERS, OWN, STALL, FAVORS, AMOS_STALL, FAYE_TABLE, SENSES, SNEAK, senseLight, sees, shoot, shotChance, DRIFTER_CAMP, get pursuit() { return pursuit; }, creatureInfo, pubExit: PUB_EXIT, clock, lightAt, wait, passTime, director, timeTo, job, CRATE_JOB, DAYS_PAY, MONEY, sound, melee: { attackDown, attackUp, guardDown, guardUp, padButtons }, player, save, pack, Character, settings, go, doSave, saves: { SAVES, migrate, list: listSaves, read: readSave, newest: newestSave, remove: deleteSave, exportSave, importSave, store: storeSave, restore, blocked: saveBlocked, hunted, quicksave, quickload, autosave, snapshot, screen: saveScreen, device, playing: lastUsed, get deaths() { return deaths; }, get keeps() { return keeps; }, get last() { return doSave.last; }, calmNow() { dangerAt = -1e9; } }, bench, startBench, hud, renderer, camera, playerLook, creator, body, handsFit: (outfit) => handsInfo()?.outfits?.[outfit] || null, people: { PICTURES, toBase, CREATOR, painted, baseInfo, MARKS, MARK_PLACES, SKINS, markSize, makePerson, validLook, lookFor, lookKey, headNames, headInfo, headHairs }, setTime, prof, RAPIER, holes: holeReport, solid: async () => (await import('./solidcheck.js')).walkThroughs(area, player.feet()), power: { get level() { return power.level; }, setPlant, tick: powerTick, apply: applyPower }, view: (pos, look, live = false) => { fixedView = pos ? { pos, look, live } : null; } };
    requestAnimationFrame(tick); if (!SKIP_CREATOR) ahead();
  } catch (e) {
    console.error(e);
    hud.loading(true, 'The test scene failed to start.', String(e?.message || e));
  }
})();
