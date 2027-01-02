// Sound, first pass (step 5a, D-075): the sounds of a fight, made in the browser with no sound files. A blow that
// lands is a short thud, a heavy one a deeper thud, a guard taking one a knock, a miss a whisper of air, a blow you
// take a duller thud, a counter a sharp knock and a thud. The plan's basic sound for every other system is still to
// come; this exists because a blow that makes no sound never feels as if it landed.
// (Written without ears: Claude cannot hear these. The levels and the character of each are Matt's to judge.)
// Recorded sounds (D-077; Matt, Dec 17: "the punch sound isn't very good"): a kind of sound that has recordings
// listed in public/assets/sounds/sounds.json plays one of them (a different one each time, at a slightly different
// pitch); a kind with none still plays the made-up sound below. The file is
// { "kind": { "gain": 1, "rate": 1, "vary": 0.07, "takes": [{ "file": "...", "spare": true, "gain": 1, "rate": 1 }] }, ...,
//   "ambience": { "day": "file", "dusk": "file", "night": "file" } }
// gain: how loud the kind is. rate: how fast it is played (so one recording can be a deeper or a lighter sound).
// vary: how far the pitch wanders each time (0.07: seven parts in a hundred either way), so one take does not sound
// like a machine. takes: the recordings; the game plays one of those that are not `spare`, a different one each
// time. A spare take is loaded too, and can be listened to and switched in from the sound test room.
// The sound test room (D-082, src/soundroom.js): every kind the game can play is in SOUND_LIST below, and Matt's
// own choices (which takes, how loud, right or not) are kept in this browser and used at once (`sound.choices`).
// Ambience (D-078): the air of the place, by the hour: one long recording at a time, looping, crossfading into the
// next as the day turns, and quieter indoors. These are streamed (two <audio> players a loop, the end of one faded
// into the start of the other), not loaded into memory like the short sounds.
let ctx = null, master = null, noise = null, out = null;       // out: where a made-up sound goes (its own volume each time)
export const sound = { on: true, volume: 0.5, recorded: [], choices: {}, log: [] };     // log: the last few sounds played (for tests)
const kinds = {}, lastPick = {};                                // kind → { gain, rate, vary, takes: [{ file, raw, data, spare, gain, rate }] }

/** Every sound the game can play, for the sound test room: what it is called there and when it is heard. */
export const SOUND_LIST = [
  { kind: 'hit', group: 'Fighting', name: 'Light punch landing', when: 'Your jab lands on someone' },
  { kind: 'heavy', group: 'Fighting', name: 'Heavy punch landing', when: 'A heavy blow, or the last blow of a combination, lands' },
  { kind: 'block', group: 'Fighting', name: 'Punch on a guard', when: 'A blow lands on a raised guard: theirs or yours' },
  { kind: 'miss', group: 'Fighting', name: 'Swing and miss', when: 'A punch meets nothing' },
  { kind: 'hurt', group: 'Fighting', name: 'A blow you take', when: 'You are hit or bitten' },
  { kind: 'counter', group: 'Fighting', name: 'Counter', when: 'You turn a blow aside at the last moment' },
  { kind: 'dodge', group: 'Fighting', name: 'Dodge', when: 'You step out of the way (Q)' },
  { kind: 'fall', group: 'Fighting', name: 'Body hitting the ground', when: 'Someone is knocked off their feet, or a limp body lands' },
  { kind: 'knock', group: 'Fighting', name: 'Fist on wood', when: 'You punch a sign, a crate or a wall' },
  { kind: 'shot', group: 'Guns', name: 'Revolver shot', when: 'You fire, or someone within 30 m of you does' },
  { kind: 'shotFar', group: 'Guns', name: 'Gunshot far off', when: 'Someone fires more than 30 m away' },
  { kind: 'whiz', group: 'Guns', name: 'A round passing you', when: 'A shot at you misses' },
  { kind: 'impact', group: 'Guns', name: 'A round hitting something', when: 'Your shot hits the ground, a wall, a sign or a loose thing' },
  { kind: 'click', group: 'Guns', name: 'Empty click', when: 'You pull the trigger on an empty gun' },
  { kind: 'reload', group: 'Guns', name: 'Revolver reload', when: 'You load the revolver (R): it takes 2.2 seconds' },
  // Matt's Ludo sounds of Dec 18 (D-085): recordings only, nothing made up behind them.
  { kind: 'stepDirt', group: 'Movement', name: 'Footsteps on dirt', when: 'You walk on earth or grass' },
  { kind: 'stepGravel', group: 'Movement', name: 'Footsteps on gravel', when: 'You walk on the beach' },
  { kind: 'stepStone', group: 'Movement', name: 'Footsteps on stone', when: 'You walk on the cobbled street or the quay' },
  { kind: 'stepWood', group: 'Movement', name: 'Footsteps on wooden boards', when: 'You walk on a pier, a porch or a floor indoors' },
  { kind: 'land', group: 'Movement', name: 'Landing from a jump', when: 'You come down from a jump or a drop' },
  { kind: 'splash', group: 'Movement', name: 'Water splash', when: 'You go into the water' },
  { kind: 'swim', group: 'Movement', name: 'Swimming', when: 'Each stroke while you swim' },
  { kind: 'dogGrowl', group: 'The dog', name: 'Dog growl', when: 'The dog squares up to you, now and then' },
  { kind: 'dogBark', group: 'The dog', name: 'Dog bark', when: 'The dog first comes for you, and while it runs you down' },
  { kind: 'dogBite', group: 'The dog', name: 'Dog biting at you', when: 'The dog springs' },
  { kind: 'dogYelp', group: 'The dog', name: 'Dog yelp', when: 'The dog is hit' },
  { kind: 'pickup', group: 'The world', name: 'Picking up a small object', when: 'You take a thing into your pack or your hands' },
  { kind: 'coins', group: 'The world', name: 'Picking up coins', when: 'You take coins' },
  { kind: 'eat', group: 'The world', name: 'A bite of food', when: 'You eat something: once for each bite' },
  { kind: 'chew', group: 'The world', name: 'A spoonful of food', when: 'You eat a pie or a bowl of stew: once for each spoonful' },
  { kind: 'drink', group: 'The world', name: 'Drinking', when: 'You drink a beer: once for each time it is up to your mouth' },
  { kind: 'cork', group: 'The world', name: 'A cork coming out', when: 'You open a beer' },
  { kind: 'chestOpen', group: 'The world', name: 'A chest opening', when: 'You put up the lid of a chest' },
  { kind: 'chestShut', group: 'The world', name: 'A chest shutting', when: 'You let the lid of a chest down' },
  // Phase 4's build 8 (D-159), made the same way (Matt's card, Jan 1: "Go, with up to 8 Ludo credits").
  { kind: 'hicMan', group: 'The world', name: 'A man with the hiccups', when: 'You have had a few, now and then' },
  { kind: 'hicWoman', group: 'The world', name: 'A woman with the hiccups', when: 'You have had a few, now and then' },
  { kind: 'sickMan', group: 'The world', name: 'A man being sick', when: 'You are very drunk or ate something bad, or a drunk on the way home' },
  { kind: 'sickWoman', group: 'The world', name: 'A woman being sick', when: 'You are very drunk or ate something bad, or a drunk on the way home' },
  { kind: 'yawnMan', group: 'The world', name: 'A man yawning', when: 'You have been up too long' },
  { kind: 'yawnWoman', group: 'The world', name: 'A woman yawning', when: 'You have been up too long' },
  { kind: 'stomach', group: 'The world', name: 'Your stomach growling', when: 'You are hungry' },
  // Its second half (D-160), made the same way (Matt's card, Jan 2: "Go, with up to 5 Ludo credits").
  { kind: 'pump', group: 'The world', name: 'The pump in the square', when: 'You wash your hands and face at it' },
  { kind: 'washHands', group: 'The world', name: 'Washing in a basin', when: 'You wash your hands and face at a washstand' },
  { kind: 'bath', group: 'The world', name: 'Sitting in a tub', when: 'You take a bath' },
  { kind: 'scrub', group: 'The world', name: 'Wet clothes being scrubbed', when: 'You wash your clothes in a tub: once for each rub' },
  { kind: 'teeth', group: 'The world', name: 'Your teeth chattering', when: 'You are chilled, now and then' },
  { kind: 'pickTurn', group: 'The world', name: 'A lockpick turning in a lock', when: 'You move the pick, and when it shakes in the wrong spot' },
  // Phase 4's build 9 (D-161), made the same way (Matt's card, Jan 2: "Go, with up to 3 Ludo credits").
  { kind: 'pickNear', group: 'The world', name: 'A faint tick inside a lock', when: 'You have the perk for it, and the pick comes close to the right spot' },
  { kind: 'takeApart', group: 'The world', name: 'A weapon being taken apart', when: 'You take a worn-out weapon to pieces for a repair kit' },
  { kind: 'timeSlow', group: 'Guns', name: 'Time slowing down', when: 'You have the perk for it, and you aim' },
  { kind: 'pickSnap', group: 'The world', name: 'A lockpick breaking', when: 'You force the lock with the pick in the wrong spot' },
  { kind: 'lockOpen', group: 'The world', name: 'A lock giving', when: 'You have picked a door or a chest' },
  { kind: 'padlockOpen', group: 'The world', name: 'A padlock springing open', when: 'You have picked a padlock' },
  { kind: 'doorLocked', group: 'The world', name: 'A locked door tried', when: 'You try a door that is locked' },
  { kind: 'keyTurn', group: 'The world', name: 'A key turned in a lock', when: 'You use a key on a door' },
  { kind: 'doorOpen', group: 'The world', name: 'Wooden door opening', when: 'You go through a door' },
  { kind: 'doorClose', group: 'The world', name: 'Wooden door closing', when: 'The door shuts behind you' },
  { kind: 'boxThud', group: 'The world', name: 'Small thud from a wooden box', when: 'A crate or box comes down lightly' },
  { kind: 'boxFall', group: 'The world', name: 'Wooden box knocked over', when: 'A crate or box comes down hard' },
  { kind: 'breakGlass', group: 'The world', name: 'Glass shattering', when: 'A bottle breaks on a wall or the ground' },
  { kind: 'breakGlassBody', group: 'The world', name: 'Glass shattering on a body', when: 'A bottle breaks on someone' },
  { kind: 'breakMug', group: 'The world', name: 'Mug shattering', when: 'A stoneware mug or a jug breaks' },
  { kind: 'breakPlate', group: 'The world', name: 'Dinner plate shattering', when: 'A plate breaks' },
  { kind: 'breakLantern', group: 'The world', name: 'Oil lantern breaking', when: 'An oil lantern breaks' },
  { kind: 'breakLanternFire', group: 'The world', name: 'Oil lantern breaking, causing a fire', when: 'An oil lantern breaks and its oil catches' },
  // Phase 4's build 1 (D-119), made with Ludo from the build chat's prompts (Matt, Dec 22): recordings only.
  { kind: 'bodyDrag', group: 'The world', name: 'Dragging a body', when: 'You drag someone along the ground: it goes on for as long as you move' },
  { kind: 'cartRoll', group: 'The world', name: 'Handcart wheels', when: 'The Mouton sisters wheel their handcart near you: it goes on while it rolls' },
  { kind: 'search', group: 'The world', name: 'Searching pockets', when: 'You open the search page on someone lying' },
  { kind: 'axeChop', group: 'The world', name: 'An axe splitting a log', when: 'Someone splits firewood near you (Lottie, by the pub in the early morning)' },
  { kind: 'woodFall', group: 'The world', name: 'Split wood knocking down', when: 'Each half of a split log falls, or is laid on the pile' },
  // Phase 4's build 2 (D-125), made the same way (Matt's card, Dec 23: "Yes, all five for 5 credits").
  { kind: 'bodyIn', group: 'Movement', name: 'Somebody falling into the water', when: 'Anyone goes over an edge into the harbor' },
  { kind: 'thrash', group: 'The world', name: 'Struggling in the water', when: 'Somebody too badly hurt to swim beats at the water: it goes on while they do' },
  { kind: 'rung', group: 'Movement', name: 'Ladder rung', when: 'Each rung as you or anyone near you climbs a ladder' },
  { kind: 'waterOff', group: 'Movement', name: 'Water running off someone', when: 'Somebody climbs or wades out of the harbor' },
  { kind: 'goUnder', group: 'The world', name: 'Going under', when: 'Somebody who was floating out cold goes under' },
  { kind: 'signCreak', group: 'The world', name: 'Wooden sign creaking', when: 'A hanging sign swings near you' },
  // Phase 4's build 3 (D-133), made the same way (Matt's card, Dec 24: "Yes, all 8").
  { kind: 'barSwing', group: 'Fighting', name: 'Pry bar swung', when: 'You or anyone near you swings a pry bar' },
  { kind: 'barHit', group: 'Fighting', name: 'Pry bar landing', when: 'A pry bar lands on someone' },
  { kind: 'barBlock', group: 'Fighting', name: 'Pry bar on a pry bar', when: 'A pry bar is stopped by another, or lands on something hard' },
  { kind: 'barDrop', group: 'Fighting', name: 'Pry bar falling', when: 'A pry bar comes down on the ground' },
  // (Made again for D-135: Matt found the first ones acted, and too weak for the hard hits. The old takes are spares.)
  { kind: 'painMan', group: 'Fighting', name: 'A man hit lightly', when: 'A quick blow hurts a man, now and then' },
  { kind: 'painWoman', group: 'Fighting', name: 'A woman hit lightly', when: 'A quick blow hurts a woman, now and then' },
  { kind: 'hurtMan', group: 'Fighting', name: 'A man hit hard', when: 'A heavy blow, a pry bar or a round hurts a man' },
  { kind: 'hurtWoman', group: 'Fighting', name: 'A woman hit hard', when: 'A heavy blow, a pry bar or a round hurts a woman' },
  { kind: 'downMan', group: 'Fighting', name: 'A man going down', when: 'A man is knocked out or killed by a blow' },
  { kind: 'downWoman', group: 'Fighting', name: 'A woman going down', when: 'A woman is knocked out or killed by a blow' },
  { kind: 'groanMan', group: 'The world', name: 'A man bumping his head', when: 'A man walks into a low sign, or comes round' },
  { kind: 'groanWoman', group: 'The world', name: 'A woman bumping her head', when: 'A woman walks into a low sign, or comes round' },
  // Phase 4's build 4 (D-138), made the same way (Matt's card, Dec 25: "Yes, all 8").
  { kind: 'moanMan', group: 'Fighting', name: 'A man badly hurt, moaning', when: 'A man lies bleeding near you, every few seconds' },
  { kind: 'moanWoman', group: 'Fighting', name: 'A woman badly hurt, moaning', when: 'A woman lies bleeding near you, every few seconds' },
  { kind: 'screamMan', group: 'Fighting', name: 'A man screaming', when: 'A man loses an arm or a leg, or catches fire' },
  { kind: 'screamWoman', group: 'Fighting', name: 'A woman screaming', when: 'A woman loses an arm or a leg, or catches fire' },
  { kind: 'bandage', group: 'The world', name: 'A bandage being wrapped', when: 'You bandage somebody or yourself, or a neighbor does' },
  { kind: 'ragLit', group: 'The world', name: 'A rag being lit', when: 'You light a molotov to throw it' },
  { kind: 'fireBomb', group: 'The world', name: 'A molotov bursting', when: 'A molotov breaks and its oil goes up' },
  { kind: 'dogWhimper', group: 'The dog', name: 'Dog whimpering', when: 'The dog lies badly hurt' },
  // Phase 4's build B (D-141), made the same way (Matt's card, Dec 25: "Yes, make them").
  { kind: 'knifeHit', group: 'Fighting', name: 'Knife landing', when: 'A gutting knife lands on someone' },
  { kind: 'woodHit', group: 'Fighting', name: 'Wooden club landing', when: 'A belaying pin, a watch club or a baton lands on someone' },
  { kind: 'pipeHit', group: 'Fighting', name: 'Length of pipe landing', when: 'A pipe lands on someone' },
  { kind: 'shovelHit', group: 'Fighting', name: 'Shovel landing', when: 'A shovel lands on someone' },
  { kind: 'woodBlock', group: 'Fighting', name: 'Wood stopping a blow', when: 'A blow is stopped by a wooden club, or stops one' },
  { kind: 'woodDrop', group: 'Fighting', name: 'Wooden club falling', when: 'A club or a torch comes down on the ground' },
  { kind: 'mend', group: 'The world', name: 'A weapon being fixed', when: 'Each stroke of the stone as you fix a weapon' },
  // Phase 4's build C (D-142), made the same way (Matt's card, Dec 26: "Yes, make them"): twelve recordings, cut into what is heard of each.
  { kind: 'shotgunShot', group: 'Guns', name: 'Shotgun shot', when: 'You fire the shotgun or the sawed-off, or the watch fires theirs' },
  { kind: 'rifleShot', group: 'Guns', name: 'Hunting rifle shot', when: 'You fire the hunting rifle' },
  { kind: 'homemadeShot', group: 'Guns', name: 'Homemade gun shot', when: 'You fire the homemade gun' },
  { kind: 'companyShot', group: 'Guns', name: 'Company pistol shot', when: 'You fire the Company pistol' },
  { kind: 'spearShot', group: 'Guns', name: 'Speargun shot', when: 'You fire the speargun' },
  { kind: 'flareShot', group: 'Guns', name: 'Flare gun shot', when: 'You fire the flare gun' },
  { kind: 'gunOpen', group: 'Guns', name: 'Shotgun breaking open', when: 'You load a shotgun, the sawed-off or the flare gun' },
  { kind: 'shellIn', group: 'Guns', name: 'Shell going in', when: 'Each shell or flare as it goes in' },
  { kind: 'gunShut', group: 'Guns', name: 'Shotgun snapping shut', when: 'The end of loading one' },
  { kind: 'boltOpen', group: 'Guns', name: 'Rifle bolt opened', when: 'After each shot of the hunting rifle, and as you begin to load it' },
  { kind: 'boltShut', group: 'Guns', name: 'Rifle bolt closed', when: 'After each shot of the hunting rifle, and when it is loaded' },
  { kind: 'loadRound', group: 'Guns', name: 'Rifle round going in', when: 'Each round as it goes into a rifle' },
  { kind: 'leverWork', group: 'Guns', name: 'Rifle lever', when: 'After each shot of the lever-action rifle: down, and up' },
  { kind: 'doorBolt', group: 'Guns', name: 'Door bolt slid back', when: 'You load the homemade gun' },
  { kind: 'doorShut', group: 'Guns', name: 'Door bolt slammed home', when: 'You have loaded the homemade gun' },
  { kind: 'plateOut', group: 'Guns', name: 'Pistol plate coming off', when: 'You load the Company pistol' },
  { kind: 'plateIn', group: 'Guns', name: 'Pistol plate going on', when: 'You load the Company pistol' },
  { kind: 'knobPull', group: 'Guns', name: 'Pistol knob pulled back', when: 'You have loaded the Company pistol' },
  { kind: 'spearIn', group: 'Guns', name: 'Spear laid in and caught', when: 'You load the speargun' },
  { kind: 'bandsPull', group: 'Guns', name: 'Speargun bands pulled back', when: 'You load the speargun' },
  { kind: 'spearStick', group: 'Guns', name: 'Spear sticking in something', when: 'A spear goes into a wall or a post' },
  { kind: 'spearPull', group: 'Guns', name: 'Spear pulled out', when: 'You pull one out of a wall' },
  { kind: 'splat', group: 'Gore', name: 'Wet splat', when: 'A round opens a wound' },
  { kind: 'splatCrunch', group: 'Gore', name: 'Wet splat with a crunch', when: 'A head or a limb comes off' },
  // Phase 4's build 5, stealth (D-151), made with Ludo from the build chat's prompts (Dec 28): recordings only.
  { kind: 'snuff', group: 'Sneaking', name: 'Putting out a lamp', when: 'You put out a hanging lantern by hand' },
  { kind: 'whistle', group: 'Sneaking', name: 'Whistling', when: 'You whistle (H)' },
  { kind: 'grass', group: 'Sneaking', name: 'Tall grass', when: 'You move through tall grass' },
  { kind: 'board', group: 'Sneaking', name: 'A loose board', when: 'You step on the loose board on the pier, or the one upstairs in the Pruitt house' },
  { kind: 'snoreMan', group: 'Sneaking', name: 'A man asleep', when: 'A man is asleep near you, or behind the door you listen at' },
  { kind: 'snoreWoman', group: 'Sneaking', name: 'A woman asleep', when: 'A woman is asleep near you, or behind the door you listen at' },
  { kind: 'doorTalk', group: 'Sneaking', name: 'Talk through a door', when: 'You listen at a door with people talking behind it' },
  // And its second half (D-152), three more. (A hand in a pocket is heard as a search is: `search`.)
  { kind: 'grab', group: 'Sneaking', name: 'Taking hold of somebody', when: 'You get an arm round somebody’s neck from behind, and as they struggle' },
  { kind: 'neck', group: 'Sneaking', name: 'A neck going', when: 'You kill somebody from behind with your hands' },
  { kind: 'oil', group: 'Sneaking', name: 'Oil going into a lantern', when: 'You fill a lantern' },
];
export const AMBIENCE_LIST = [
  { kind: 'wind', name: 'East coast wind', when: 'Outdoors from 5:00 to 21:00, and faintly through the walls' },
  { kind: 'windNight', name: 'Wind blowing', when: 'Outdoors from 21:00 to 5:00, and faintly through the walls' },
  { kind: 'waves', name: 'Distant waves', when: 'In town at any hour: louder the nearer the water you are' },
  { kind: 'villageWalk', name: 'Walking through a fishing village', when: 'In town from 7:00 to 12:00' },
  { kind: 'villageVoices', name: 'Low voices in a village', when: 'In town from 12:00 to 18:00' },
  { kind: 'eveningVillage', name: 'Evening fishing village', when: 'In town from 18:00 to 21:00, away from the water' },
  { kind: 'eveningHarbor', name: 'Evening harbor town', when: 'In town from 18:00 to 21:00, near the water' },
  { kind: 'pubOutside', name: 'Muffled tavern noises', when: 'In town within 22 m of the pub door, 11:00 to 1:00' },
  { kind: 'pubCrowd1', name: 'Small crowd in a pub (old fishing village)', when: 'In the pub while anyone is there' },
  { kind: 'pubCrowd2', name: 'Small crowd in a pub', when: 'In the pub with six or more people in it' },
  { kind: 'pubMusic1', name: 'Low instrumental pub music', when: 'In the pub on even hours, 11:00 to 1:00' },
  { kind: 'pubMusic2', name: 'Low instrumental pub music (post-apocalyptic)', when: 'In the pub on odd hours, 11:00 to 1:00' },
  { kind: 'fire', name: 'Fire crackling', when: 'Within 9 m of the pub\'s fire' },
];

// ---- Matt's own choices, kept in this browser (not in the save: deleting a save leaves them) ----
// sound.choices = { kind: { vol: 1.2, use: { "file.ogg": false }, verdict: 'right' | 'wrong', note: '...' }, 'amb:day': { vol, verdict, note } }
const CHOICES_KEY = 'wasteland-sound-choices-v1';
function loadChoices() { try { const c = JSON.parse(localStorage.getItem(CHOICES_KEY) || '{}'); sound.choices = c && typeof c === 'object' ? c : {}; } catch { sound.choices = {}; } }
export function saveChoices() { try { localStorage.setItem(CHOICES_KEY, JSON.stringify(sound.choices)); } catch { /* a browser that keeps nothing: the choices last until the page is closed */ } }
const used = (kind, t) => sound.choices[kind]?.use?.[t.file] ?? !t.spare;
const level = (key) => { const v = sound.choices[key]?.vol; return typeof v === 'number' && v >= 0 ? v : 1; };
/** Fetch the recordings (called once, at load; a missing list or file just leaves the made-up sounds). */
export async function loadSounds(base) {
  loadChoices();
  try {
    const list = await (await fetch(`${base}sounds/sounds.json`)).json();
    for (const [kind, f] of Object.entries(list.ambience || {})) amb.loops[kind] = new Loop(`${base}sounds/${f}`);
    delete list.ambience;
    const got = {}, file = (f) => (got[f] ??= fetch(`${base}sounds/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }));   // one download a file, however many kinds use it
    await Promise.all(Object.entries(list).map(async ([kind, o]) => {
      const takes = (await Promise.all((o.takes || []).map(async (t) => {
        try { return { file: t.file, raw: (await file(t.file)).slice(0), data: null, spare: !!t.spare, gain: t.gain ?? 1, rate: t.rate ?? 1 }; } catch { return null; }   // a missing file is a missing take, no more
      }))).filter(Boolean);
      if (!takes.length) return;
      kinds[kind] = { gain: o.gain ?? 1, rate: o.rate ?? 1, vary: o.vary ?? 0.07, takes };
      if (takes.some((t) => !t.spare)) sound.recorded.push(kind);
    }));
  } catch { /* no recordings: the made-up sounds stay */ }
}
// ---- Ambience ----
/** level: how loud the ambience is beside the fight's sounds (which play at 1). indoors: how much of it comes
 *  through the walls. fade: seconds one pass of a loop is faded into the next. change: seconds to go from one
 *  ambience to another, or from outdoors to indoors. (Written without ears: all four are Matt's to judge.) */
export const AMBIENCE = { level: 0.6, indoors: 0.3, fade: 4, change: 5 };
/**
 * The air is made of layers since D-085 (Matt's own wind, waves, village, pub and fire loops), each as loud as these
 * say before AMBIENCE.level. (All written without ears, and the pub's hours are a guess: Matt's to judge.)
 */
export const AIR = {
  wind: [0.55, 0.7],            // by day and evening, by night
  waves: [0.25, 1],             // at the far end of town, at the water
  village: 0.5,                 // the day's voices in town
  evening: 0.6,                 // the evening's
  pubHours: [11, 1],            // the pub is lively from 11:00 to 1:00
  pubOutside: [0.8, 4, 22],     // through the pub's wall: at most, full within this many metres, gone by this many
  crowd: [0.7, 4, 6],           // in the pub: at most, full with this many people in it; the second crowd joins at this many
  music: 0.4,
  fire: [0.9, 1.5, 9],          // at most, full within, gone by
};
/**
 * What the air is made of for someone standing here now: { loop: 0..1 }.
 * S: { town, pub, indoors, hour, shore (0..1: how near the water, in town), pubDoor (metres to the pub's door, in
 * town), fire (metres to a fire, or null), crowd (people in the room) }.
 */
export function airMix(S) {
  const m = {}, h = S.hour, night = h >= 21 || h < 5, day = h >= 7 && h < 18, evening = h >= 18 && h < 21;
  const out = S.indoors ? AMBIENCE.indoors : 1;
  // (Below a fiftieth of its loudest a layer is not there at all: a loop is not kept running to be played at nothing.)
  const fall = (d, [most, near, far]) => { const v = d == null ? 0 : most * Math.max(0, Math.min(1, (far - d) / (far - near))); return v > most * 0.02 ? v : 0; };
  const [open, shut] = AIR.pubHours, pubOn = open <= shut ? h >= open && h < shut : h >= open || h < shut;
  m[night ? 'windNight' : 'wind'] = AIR.wind[night ? 1 : 0] * out;
  if (S.town) {
    const sh = Math.max(0, Math.min(1, S.shore ?? 0));
    m.waves = AIR.waves[0] + (AIR.waves[1] - AIR.waves[0]) * sh;
    if (day) m[h < 12 ? 'villageWalk' : 'villageVoices'] = AIR.village;
    if (evening) { m.eveningVillage = AIR.evening * (1 - 0.6 * sh); m.eveningHarbor = AIR.evening * sh; }
    if (pubOn) { const v = fall(S.pubDoor, AIR.pubOutside); if (v > 0) m.pubOutside = v; }
  } else m.waves = AIR.waves[0] * out;
  if (S.pub) {
    const n = S.crowd || 0;
    if (n > 0) m.pubCrowd1 = AIR.crowd[0] * Math.min(1, n / AIR.crowd[1]);
    if (n >= AIR.crowd[2]) m.pubCrowd2 = AIR.crowd[0] * 0.6;
    if (pubOn) m[Math.floor(h) % 2 ? 'pubMusic2' : 'pubMusic1'] = AIR.music;
  }
  const f = fall(S.fire, AIR.fire); if (f > 0) m.fire = f;
  return m;
}
const amb = { loops: {}, mix: {}, audition: null, quick: 0 };
class Loop {
  constructor(url) {
    this.url = url; this.els = null; this.i = 0; this.gain = 0; this.retry = 0;
  }
  /** One step: `target` is how loud this loop should be now (0: silent and stopped). */
  tick(dt, target, change = AMBIENCE.change) {
    this.gain += Math.max(-dt / change, Math.min(dt / change, target - this.gain));
    if (this.gain <= 0.001 && target <= 0) { if (this.els) for (const e of this.els) if (!e.paused) e.pause(); return; }
    // (The players are made when the loop is first wanted, so a place nobody visits costs no download.)
    this.els ??= [0, 1].map(() => { const e = new Audio(this.url); e.preload = 'auto'; e.volume = 0; return e; });
    const cur = this.els[this.i], next = this.els[1 - this.i], start = (e) => { e.currentTime = 0; e.play()?.catch?.(() => {}); };
    // (Browsers refuse sound until a click or a key: it is asked for again now and then until it starts.)
    if (cur.paused && (this.retry -= dt) <= 0) { start(cur); this.retry = 0.5; }
    const d = cur.duration || 0, left = d ? d - cur.currentTime : 99;
    let k = 1;
    if (left < AMBIENCE.fade) { if (next.paused) start(next); k = Math.max(0, left / AMBIENCE.fade); }
    // (D-101: a player's volume is set only when it changes, to the nearest thousandth: setting it is the page
    // talking to the browser's sound, and most frames nothing has changed.)
    const v1 = Math.round(Math.min(1, this.gain * Math.sqrt(k)) * 1000) / 1000, v2 = k < 1 ? Math.round(Math.min(1, this.gain * Math.sqrt(1 - k)) * 1000) / 1000 : 0;
    if (cur.volume !== v1) cur.volume = v1; if (next.volume !== v2) next.volume = v2;
    if (cur.ended || left <= 0.03) { cur.pause(); this.i = 1 - this.i; }
  }
  get playing() { return !!this.els?.some((e) => !e.paused && e.currentTime > 0); }
}
/** Say what the air is made of now: { loop: 0..1 } (see airMix). */
export function ambience(mix) { amb.mix = mix || {}; }
/** Each frame: every loop eases toward how loud it should be. */
export function ambienceTick(dt) {
  // (In the sound test room one loop is heard alone and at its full level, whatever the hour or the place, and changes are quick.)
  const loud = sound.on ? sound.volume * AMBIENCE.level : 0;
  if (amb.quick > 0) amb.quick -= dt;
  for (const [kind, L] of Object.entries(amb.loops)) {
    const want = amb.audition ? (amb.audition === kind ? 1 : 0) : (amb.mix[kind] || 0);
    L.tick(dt, Math.min(1, loud * want * level('amb:' + kind)), amb.quick > 0 ? 0.5 : AMBIENCE.change);
  }
}
/** The sound test room: hear one loop now, none of them ('none'), or go back to the place's own air (null). */
export function auditionAmbience(kind) { amb.audition = kind === 'none' || amb.loops[kind] ? kind : null; amb.quick = 3; }
/** Tests: jump a loop's player to `t` seconds (to watch the end of a pass run into the start of the next). */
sound.ambienceSeek = (kind, t) => { const L = amb.loops[kind]; if (L?.els) L.els[L.i].currentTime = t; };
/** For tests and the curious: what is playing. */
sound.ambience = () => ({ mix: { ...amb.mix }, audition: amb.audition, kinds: Object.keys(amb.loops), loops: Object.fromEntries(Object.entries(amb.loops).map(([k, L]) => [k, { gain: Math.round(L.gain * 1000) / 1000, playing: L.playing, t: L.els ? Math.round(L.els[L.i].currentTime * 10) / 10 : 0, length: L.els ? Math.round((L.els[L.i].duration || 0) * 10) / 10 : 0 }])) });

/** Recordings can only be opened once the browser has let sound start: on the first sound after a click or a key. */
function decode(first = null) {
  for (const K of Object.values(kinds)) for (const t of K.takes) if (t.raw && !t.queued) { t.queued = true; waiting.push(t); }
  // (The kind wanted now goes to the front of the queue.)
  if (first && kinds[first]) for (const t of kinds[first].takes) { const i = waiting.indexOf(t); if (i > 0) { waiting.splice(i, 1); waiting.unshift(t); } }
  opening();
}
// Two recordings are opened at a time, not all hundred at once (D-085): opened together they took the processor
// from the game for the first seconds of sound (seen in a test as someone running a sixth as far as they should).
const waiting = []; let open = 0;
function opening() {
  while (open < 2 && waiting.length) {
    const t = waiting.shift(), b = t.raw; if (!b) continue;
    t.raw = null; open++;
    ctx.decodeAudioData(b).then((d) => { t.data = d; }).catch(() => {}).finally(() => { open--; opening(); });
  }
}
/** Play a recording of `kind`: one of the takes in use (never the same twice running, at a slightly different
 *  pitch each time), or exactly the take `only` as it was recorded. False if there is none to play. */
function sample(kind, vol = 1, only = null, pitch = 1) {
  const K = kinds[kind]; if (!K) return false;
  const pool = only ? [only] : K.takes.filter((t) => t.data && used(kind, t)); if (!pool.length || !pool[0].data) return false;
  let i = Math.floor(Math.random() * pool.length); if (pool.length > 1 && pool[i].file === lastPick[kind]) i = (i + 1) % pool.length;
  const t = pool[i]; lastPick[kind] = t.file;
  const src = ctx.createBufferSource(), g = ctx.createGain(), wander = only ? 1 : 1 - K.vary + Math.random() * 2 * K.vary;
  src.buffer = t.data; src.playbackRate.value = wander * K.rate * t.rate * pitch; g.gain.value = K.gain * t.gain * level(kind) * vol;
  src.connect(g); g.connect(master); src.start();
  sound.lastFile = t.file; sound.lastGain = Math.round(g.gain.value * 1000) / 1000;
  return true;
}
/** Play the made-up sound of `kind`, at its own volume. */
function made(kind, vol = 1) {
  out = ctx.createGain(); out.gain.value = level(kind) * vol; out.connect(master);
  sound.lastFile = null; sound.lastGain = Math.round(out.gain.value * 1000) / 1000;
  KINDS[kind]();
}

function ready() {
  if (!sound.on) return false;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    decode();
    if (ctx.state === 'suspended') ctx.resume();            // browsers start it only after a click or a key
    master.gain.value = sound.volume;
    return true;
  } catch { return false; }
}
/** A falling tone: from `f0` to `f1` Hz over `dur` seconds, as loud as `gain`. */
function tone(f0, f1, dur, gain, type = 'sine', at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/** A burst of noise through a filter at `freq` Hz (low: a thump; high: air). */
function burst(freq, q, dur, gain, kind = 'lowpass', at = 0) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = kind; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.3, dur + 0.02);
}

const KINDS = {
  hit() { tone(150, 55, 0.12, 0.7); burst(900, 0.7, 0.07, 0.5); },
  heavy() { tone(110, 38, 0.22, 0.95); burst(600, 0.7, 0.12, 0.7); burst(2400, 0.5, 0.04, 0.25, 'highpass'); },
  block() { tone(320, 160, 0.06, 0.4, 'triangle'); burst(1600, 1.2, 0.05, 0.35, 'bandpass'); },
  miss() { burst(1800, 0.8, 0.13, 0.16, 'bandpass'); },
  hurt() { tone(95, 45, 0.18, 0.85); burst(500, 0.7, 0.1, 0.5); },
  counter() { tone(520, 260, 0.05, 0.4, 'triangle'); burst(2200, 1.5, 0.04, 0.3, 'bandpass'); tone(140, 60, 0.12, 0.5, 'sine', 0.05); },
  dodge() { burst(1100, 0.6, 0.18, 0.14, 'bandpass'); },
  // The revolver (D-080), made up until Matt has picked recordings: a crack and a thump; the same from far off;
  // the hammer on an empty chamber; rounds going in.
  shot() { burst(3200, 0.4, 0.09, 1.0, 'highpass'); burst(700, 0.5, 0.2, 0.9); tone(120, 40, 0.25, 0.9); },
  shotFar() { burst(500, 0.5, 0.3, 0.35); tone(90, 40, 0.3, 0.3); },
  click() { burst(3000, 2, 0.025, 0.3, 'bandpass'); },
  reload() { for (let i = 0; i < 6; i++) burst(2400, 2, 0.03, 0.22, 'bandpass', 0.35 + i * 0.26); burst(1500, 1.5, 0.05, 0.3, 'bandpass', 2.05); },
  fall() { tone(80, 40, 0.2, 0.6); burst(400, 0.6, 0.16, 0.5); },                                // a body hitting the ground
  knock() { tone(220, 120, 0.07, 0.35, 'triangle'); burst(1300, 1, 0.06, 0.3, 'bandpass'); },      // wood: a sign, a crate
  // A round meeting the world, and one going past your head (D-082: recordings of Matt's; these are what is left
  // if they are switched off).
  impact() { burst(1800, 1.2, 0.05, 0.5, 'bandpass'); tone(200, 90, 0.08, 0.4); },
  whiz() { burst(2600, 3, 0.22, 0.35, 'bandpass'); },
};
/** Get sound ready on the first click or key, so the first blow already has its recording. */
export function warm() { ready(); }
/** Play one of the game's sounds by name, `vol` times as loud as it is close by (nothing happens if sound is off or
 *  the browser has none). `pitch`: a recording that much higher or lower (somebody's own voice). A kind with recordings in use plays one; otherwise its made-up sound. */
export function play(kind, vol = 1, pitch = 1) {
  if (!(KINDS[kind] || kinds[kind]) || !ready()) return;
  if (waiting.length) decode(kind);                 // (still being opened: this kind next)
  // (A kind may be a recording with nothing made up behind it: with its takes switched off it is silent.)
  try { sound.last = kind; sound.lastWas = sample(kind, vol, null, pitch) ? 'recorded' : KINDS[kind] ? 'made' : 'none'; if (sound.lastWas === 'made') made(kind, vol); sound.log.push(kind); sound.count = (sound.count || 0) + 1; if (sound.log.length > 24) sound.log.shift(); } catch { /* a sound is never worth an error */ }
}
/** A recording kept going for as long as something lasts (a body dragged, the cart's wheels: D-119). Call it every
 *  frame with how loud it should be now (`vol`, 0: stop); it eases there over HELD.ease seconds, and stops by itself
 *  HELD.left seconds after the last call (the game paused, the place left). Nothing happens for a kind with no
 *  recording in use. */
export const HELD = { ease: 0.12, left: 0.3, out: 0.25 };
const held = {}; let heldWatch = null;
function heldStop(kind) { const H = held[kind]; if (!H) return; delete held[kind]; try { H.g.gain.setTargetAtTime(0, ctx.currentTime, HELD.out / 3); H.src.stop(ctx.currentTime + HELD.out); } catch { /* already stopped */ } }
export function hold(kind, vol = 0) {
  let H = held[kind];
  if (!(vol > 0.004) || !sound.on) { if (H) heldStop(kind); return; }
  try {
    if (!H) {
      if (!kinds[kind] || !ready()) return;
      const K = kinds[kind], t = K.takes.find((x) => x.data && used(kind, x));
      if (!t) { if (waiting.length) decode(kind); return; }
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = t.data; src.loop = true; src.playbackRate.value = K.rate * t.rate; g.gain.value = 0; src.connect(g); g.connect(master); src.start();
      H = held[kind] = { src, g, base: K.gain * t.gain, file: t.file };
      sound.last = kind; sound.lastWas = 'recorded'; sound.lastFile = t.file; sound.log.push(kind); sound.count = (sound.count || 0) + 1; if (sound.log.length > 24) sound.log.shift();
      if (!heldWatch) heldWatch = setInterval(() => { for (const k of Object.keys(held)) if (ctx.currentTime - held[k].at > HELD.left) heldStop(k); }, 100);
    }
    H.at = ctx.currentTime; H.vol = vol;
    H.g.gain.setTargetAtTime(H.base * level(kind) * vol, ctx.currentTime, HELD.ease / 3);
  } catch { /* a sound is never worth an error */ }
}
/** For tests: the kinds being held now, and how loud each was last asked to be. */
sound.held = () => Object.fromEntries(Object.entries(held).map(([k, H]) => [k, Math.round(H.vol * 1000) / 1000]));
/** The sound test room: play take number `which` of a kind exactly as it was recorded, the made-up sound ('made'),
 *  or whatever the game would play now ('game'). False if there was nothing to play. */
export function audition(kind, which = 'game') {
  if (!(KINDS[kind] || kinds[kind]) || !ready()) return false;
  try {
    sound.last = kind;
    if (which === 'game') { play(kind); return true; }
    if (which === 'made') { if (!KINDS[kind]) return false; sound.lastWas = 'made'; made(kind); return true; }
    const t = kinds[kind]?.takes[which]; if (!t?.data) return false;
    sound.lastWas = 'recorded'; return sample(kind, 1, t);
  } catch { return false; }
}
/** For the sound test room and tests: a kind's takes, where each came from, and whether the game uses it now. */
sound.takes = (kind) => (kinds[kind]?.takes || []).map((t, i) => ({ i, file: t.file, spare: t.spare, used: used(kind, t), ready: !!t.data, seconds: t.data ? Math.round(t.data.duration * 1000) / 1000 : 0,
  from: /^ludo_/.test(t.file) ? 'Yours (Ludo)' : /^impact/.test(t.file) ? 'Kenney' : 'Recording' }));
sound.made = (kind) => !!KINDS[kind];
sound.playable = () => [...new Set([...Object.keys(KINDS), ...Object.keys(kinds)])];
sound.gainOf = (kind) => kinds[kind]?.gain ?? 1;
sound.ready = () => Object.values(kinds).every((K) => K.takes.every((t) => t.data));
