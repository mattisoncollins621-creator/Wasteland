> Copy of the "Plan" tab (the build plan) of the plan doc, taken 2026-12-21 (doc revision 385), after the map-limits answer and its reviews (D-118).
> The living version is https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt - refresh this copy at the start of every phase and whenever it falls out of step.

# New game build plan

Dec 14, 2026 · @Matt

**Contents.** Tap a name to jump there. The story is in the Story tab and its sub-tabs.

- **How we plan:** [Build phases](#m6pzs0yj14d.1647) (with the model table, the new-chat rule and the to-do) · [How we work](#m6pzs0yj14d.5562) · [The script rule](#m6pzs0yj14d.190950) · [The quest rule](#m6pzs0yj14d.235756) · [Your side work](#m6pzs0yj14d.4342)
- **Phase 1 now:** [Phase 1 status](#m6pzs0yj14d.56955) · [Step 9: the phase 1 check](#m6pzs0yj14d.243235) · [Step 8: quests and dialogue](#m6pzs0yj14d.184695) · [Notes for step 8](#m6pzs0yj14d.177917) · [Talking mouths](#m6pzs0yj14d.183498)
- **Parked for later:** [Phase 2](#m6pzs0yj14d.203165) · [Phase 4](#m6pzs0yj14d.176768) · [Phase 5](#m6pzs0yj14d.178970)
- **Phase 1 build log:** [Step 4 as built](#m6pzs0yj14d.88654) · [Step 5 decisions](#m6pzs0yj14d.91429) · [Step 5a as built](#m6pzs0yj14d.93890) · [Matt’s notes before step 6](#m6pzs0yj14d.135022) · [Step 5d: throwing](#m6pzs0yj14d.138598) · [Step 6: factions and reputation](#m6pzs0yj14d.148102) · [Step 7: save and load](#m6pzs0yj14d.167996)
- **The design:** [Phase 0 status](#m6pzs0yj14d.29815) · [Decisions so far](#m6pzs0yj14d.31) · [What carries over from Fireteam](#m6pzs0yj14d.843) · [Tools and assets](#m6pzs0yj14d.13598) · [Standards the game must meet](#m6pzs0yj14d.6317) · [Town and building rules](#m6pzs0yj14d.7569) · [World rules](#m6pzs0yj14d.8961) · [Sound and weather](#m6pzs0yj14d.10560) · [Player features](#m6pzs0yj14d.12121) · [Growing the game after the first version](#m6pzs0yj14d.26499) · [Phase 1 sound checklist](#m6pzs0yj14d.109118)

## Phase 1 status

Phase 1 started on Dec 16, 2026, after Matt signed off the design brief. It builds the eight foundation systems in the test settlement in the order below. Each step ends with a published build and a short list of what Matt checks on the Chromebook. The Story chat writes the six named people and the pamphlets quest, which are needed at step 8.

| Step | What gets built | Status |
| --- | --- | --- |
| 1. World and buildings | The store’s and the two-story house’s insides from catalog parts, matching their outsides. Doors and navigation through them and up stairs. The benchmark gets one line per system. Loading what is near in small slices waits until the map grows (Matt, Dec 16): the whole test town is in view and loads in under a second, so it gets built once the map reaches past what you can see, or the town takes over 1.5 s to load | Done Dec 16. The store (with Amos and Junie’s back room) and the house by the pub can be entered. Faye’s table, the pub’s handcart and stump and the quay bench are placed, and Lottie’s view of the table is checked. After Matt’s walk-through: the store is bigger with its back room relaid, the first lived-in set pieces are in, the pub has six more windows, the bench is on the grass, every built shop is checked for its sign, and the house has its stove on the wall and Odessa’s double bed. Then: electric bulbs with warm light, shiny glass and metal, the colour filter, stair handrails, and the women’s arms fixed. The benchmark (v5) prints a line per system against its budget, plus every place’s loading time. Matt ran the benchmark on the Chromebook on Dec 17: the budget is met (The Chromebook run of Dec 17, below). From his answers after it: the sea keeps its fine waves everywhere, and the beach has its wet stones (Wet stones on the beach, below) |
| 2. Physics and movement | Vaulting, picking up, dropping and throwing small things, swimming and splashes off the pier, signs, lanterns and banners that swing, smooth getting in and out of chairs, personal space while walking, and the coat and apron hems. From Matt’s notes of Dec 16: room round the house stairs, cloth banners that ripple, no see-through clothes, solid tidal plant walls, water that reaches the shore unevenly, and lighter clouds | Done Dec 16: picking up, carrying, putting down and throwing small things; vaulting over waist-high things; swinging signs, lanterns and bulbs, and cloth banners that ripple; stepping smoothly in and out of chairs; walkers giving seated people room; coat and apron hems. Swimming: wade in off the beach or drop off the quay or pier, swim and tread water, climb out by one of three ladders or walk up the beach; splashes; crates float and other things sink. Waves roll in unevenly at the shore, and the clouds are lighter. Also fixed from Matt’s notes: room round the house stairs, the see-through clothes, and the tidal plant’s walls |
| 3. One shared character model | Health, inventory by weight, gear and armour, attributes and skills. The player’s own arms and legs, the character creator’s screen and the CC0 animal stand-in. Once the arms are in: swimming strokes, with ripples spreading ahead of you from each stroke as you swim forward, timed to the arms (Matt, Dec 16) | Done Dec 17. Matt made the decisions on Dec 16 (Step 3 decisions, below). Done Dec 16: one character sheet for the player and every townsperson, a tap of E to take things into the pack and holding E to carry them, the pack and sheet screen on Tab, and health and weight on screen. Also done Dec 16, before the creator: every body, head, hat, pair of glasses, scarf, eyepatch and pack was checked and refitted, hands were added to the outfits drawn without them, standing and walking were straightened, and the solid rule was built and checked in every place (People’s bodies and the solid rule, below). Also done Dec 16: the character creator (The character creator, below). Also done Dec 16: your own arms and legs, and every head set over its collar (Your arms and legs, below). Done Dec 17: hands with fingers that bend (Your hands, below). Done Dec 17: fighting by one set of rules for you, townsfolk and the creature, and a wild dog at the edge of town (Fighting and the wild dog, below). Later on Dec 17 the dog got its own shape and moves from Meshy, which finishes the step |
| 4. Clock and schedules | The hour-long day, six full routines, waiting and sleeping, people off screen, people watching and the crate job at the harbor | Built and published Dec 17 (Step 4 as built, below). Waiting on Matt’s Chromebook check |
| 5. Senses, memory and combat basics | In two builds (Step 5 decisions, below). 5a: punches that land, things and people that react to blows, shoves and thrown objects, melee controls (light, heavy, block, dodge, counter) and the Betty icon in the pack. 5b: sight, hearing, witnesses and memory, basic shooting, and enemies following through doors | 5a built and published Dec 17 (Step 5a as built, below), tuned twice from Matt’s play the same day (Tuned from Matt’s play and Second round of tuning, below). Recorded fight sounds and the first ambience added Dec 17 (Sound: recordings and ambience, below). Waiting on Matt’s check of the second round and his ear on the sounds. 5b built and published Dec 17 (Step 5b as built, below). Changed the same day from Matt’s first try: pick-ups that glow, the gun firmly in the hand, limb shots, blood and limbs (After Matt’s first try of step 5b, below). Matt’s twelve Ludo sounds wired and the sound test room built Dec 17 (Matt’s sounds and the sound test room, below). Movement, fighting and pathfinding reviewed overnight Dec 18, with two bugs fixed (The overnight review, below). The freeze on picking things up fixed, 33 more of Matt’s sounds wired and the gore doubled Dec 18 (The freeze, 33 more sounds and more gore, below). The runs remade so feet no longer slide, other people’s steps heard, and music playing, Dec 18 (The runs, other people’s steps and music, below). Waiting on Matt’s Chromebook check and his ear in the sound test room |
| 6. Factions and reputation | Who owns what, standing with the Council and the Cult, and greetings and prices that follow it | Built and published Dec 19 (Step 6, the first build, below). Matt checked its nine points the same day: “they seem to be in working order” |
| 7. Save and load | Autosaves at doors and on sleeping, versioned saves, and export and import to a file | Built and published Dec 19 (Step 7 as built, below). Matt played it the same day: “Everything seems to work as it should.” |
| 8. Quests and dialogue | Quests and conversations as data files, the employee-handbook interface and one clean look for every menu (Matt, Dec 16; see One clean look for every menu, below), skill checks, the compass, and the pamphlets quest | Built and published Dec 19 in two builds (Step 8, build 1 as built and Step 8, build 2 as built, below). Matt played it the same day: “The menu feels good”. The one thing he found, the view jumping when the game is unpaused, is fixed (Step 9, below) |
| 9. The phase 1 check | A Chromebook run in the test settlement against the time budget, the three standards, and the done list in the design brief | Started Dec 19 (Step 9: the phase 1 check, below). Done Dec 20: Matt’s fourth run of benchmark v11 held a steady 30 with every part inside its budget, in the benchmark and in play (D-104). Phase 1 is done |

Basic sound, controller support and the benchmark’s per-system lines are built into each step as it lands.

### Step 3 decisions

Matt chose these on Dec 16. The player, the townsfolk and creatures all use the same rules.

| Choice | Decided |
| --- | --- |
| Attributes | Five: Strength (carrying, melee), Agility (speed, sneaking, steady aim), Endurance (health, stamina), Wits (noticing things, learning faster) and Charm (talking, prices) |
| Skills | Ten that grow with use: Guns, Melee, Sneak, Lockpick, Speech, Barter, Medicine, Repair, Survival (hunting, cooking) and Athletics (swimming, climbing, running) |
| Health | One health bar plus hurt limbs: a badly hurt leg slows you and a hurt arm shakes your aim, until bandages or rest fix them |
| Gear | One whole outfit (some outfits are armour), plus a hat or helmet, glasses or a mask, and a pack |
| Weight | Shown in pounds. Over your limit you can’t run or jump, and you walk slower the further over you are |
| Character creator | Name, body (man or woman, build, and height about 8 cm either way, with eye height following it), face and hair (one of the town’s faces with no hat built in, 5 men’s and 4 women’s, shaped with six sliders: width, height, jaw, chin, nose and brow; hair colour where the hair can be dyed; skin tone), ordinary clothes only (no nurse, council, cook, barkeep or Cult uniforms), and attributes that start at 5 with 5 points to add, where lowering one (down to 1) gives a point back (Matt, Dec 16) |
| Your arms and legs | Arms show while they are busy: carrying, throwing, shoving, reaching to take things, doors, ladders, vaulting and swimming strokes with ripples. A menu switch shows them all the time, swaying as you walk. Also: fists up on a key (a ready stance until step 5 brings swings and aiming), your legs and feet when you look down, walking or sitting, your full shadow when Real shadows is on, and your outfit’s sleeves and gloves on your arms with hands matched to your face’s skin (Matt, Dec 16) |
| Keys | A tap of E takes a thing into your pack; holding E picks it up in your hands to carry or throw. Crates always go in your hands. Tab opens the pack and character sheet |

### People’s bodies and the solid rule

Since Dec 16 every townsperson’s body, head and add-on is fitted to that person, and anything you couldn’t walk through in real life is solid (decision D-064, published as build b21ec09).

**People**

- **Faces:** the same size on every head, measured eye to chin. Builds (slim, heavy) no longer stretch or squash heads and limbs.
- **Posture:** nobody leans or hunches. Standing is a relaxed stand with the arms hanging; the animation library’s fighting stance is kept for fights. Walks are upright.
- **Hands and arms:** every outfit has hands. The five outfits drawn as empty clothes got hands or forearms from the clinic nurse and the farmer. The trader, the farmer and the harbor hand each had an arm fused to their clothes, rebuilt from their other arm.
- **Add-ons:** caps, headscarves, glasses, eyepatches, scarves and packs are built from measurements of the head and body they go on. A scarf is left off where collar and chin leave no room. An eyepatch’s strap hides under a hat.

**The solid rule:** anything you couldn’t just walk through in real life can’t be walked through in the game. The build checks it in the town, the pub, the store and the house, and fails if anything drawn has room for the player’s body inside it.

| Made solid on Dec 16 | How it works now |
| --- | --- |
| House porches | The deck and step stand on the ground. The step is 21 cm and the deck 21 cm more, so you walk up. Leaving a house puts you on its porch. |
| The pub’s porch posts and chimney | You walk round them. |
| The six big bushes | Solid but for the outer 30 cm of leaves. |
| Chairs, stools and benches indoors | Solid to the player. Townsfolk still reach their seats. |
| The pier’s piles, the stepped wall between quay and beach, handcart handles | Solid. |
| The quay and the plant’s apron | Solid down to the sea bed. They were slabs a metre thick, and a swimmer could pass under their edges. |

Not solid, because you do pass them in real life: anything lower than 25 cm (a kerb, a rug), water, grass, a tree’s twigs and leaves (its trunk is solid), ladders, the floating buoy and cloth.

**Still open for people**

- The sides of heads are smeared, because heads are painted from a front and a back picture only. Side pictures in the art pass fix it.
- Packs are plain boxes with a bedroll until the art pass.
- Everyone shares one walk (women have their own version of it). A second walk for variety is not built.

### The character creator

Since Dec 16 a new game opens the character creator, and a Change character button on the menu opens it again while the game is a test scene (decision D-065, published as build f58cf64).

- **Body:** name, man or woman, slim, average or heavy, and height up to 8 cm either way. Your eye height in the game follows your height.
- **Face:** one of the town’s faces with no hat built in (5 men’s, 4 women’s), six shape sliders, a skin shade 3 steps lighter or darker, and hair colour where the hair can be dyed. The camera moves in to the face while you work on it.
- **Clothes:** 6 men’s and 7 women’s ordinary outfits with their colour versions. No uniforms.
- **Attributes:** each starts at 5, with 5 points to add. Lowering one, down to 1, gives its points back. You can’t go on until every point is spent and you have a name. Health, carry weight and your best three skills update as you go.
- **Hands match faces:** bare hands and forearms now take the colour of the face above them, on you and on every townsperson. The outfits with bare skin are the fisherman’s, the farmhand’s, the barkeep’s, the council elder’s and the salvager’s.

Not in it yet: the starting background (what you did while you were away) waits for the Story chat. Hats, glasses and packs are gear you put on, not part of the face.

### Your arms and legs

Since Dec 16 you have a whole body, made from your look in the character creator and seen from its own eyes. It is one person built the way every townsperson is, so the sleeves and hands are your outfit’s, the hands match your face, and the shadow is yours. Matt’s choices are in the Step 3 decisions table above (“Your arms and legs”); the record is D-066 in `DECISIONS.md`.

| What you do | What you see |
| --- | --- |
| Nothing, hands empty | Nothing at eye level. Looking down: your chest, and your legs and feet standing, walking, running or backing up |
| Menu, Your arms: Always in view | Both hands held low in view, swaying with your steps |
| F | Both fists up in front of you. F again lowers them |
| Carry a small thing (hold E) | Your right hand closed round it, as wide as the thing is |
| Carry a crate | A palm flat on each side, near its top |
| Throw (click while carrying) | The arm follows the throw through |
| Shove (click) | Both palms push forward, whether or not anything is there |
| Take a thing (tap E) | Your right hand reaches out to it and back |
| Use a door (E) | A hand goes out to the door, then you go through |
| Climb a ladder out of the water | Hand over hand, each closing on a rung |
| Vault (Space at a low wall) | Both hands press down in front of you as you rise |
| Swim | The arms reach forward, sweep out and come back in, one stroke every 1.5 seconds. A ring spreads from where each hand enters the water, 0.6 m ahead of you. Treading water, the hands scull and leave small rings |
| Sit (E by a free chair, stool or bench) | You sit the way the townsfolk do and can look down at your knees. A move key or E stands you up |
| Turn Real shadows on | Your whole shadow, head included |

**What changed with it**

- The solid body is 1.8 m tall (it was 1.6 m) and the camera is at your body’s own eye height: 1.68 m for a 1.80 m man (it was 1.45 m). Your height in the creator moves it.
- Things are carried within arm’s reach: a mug 0.43 m from your eyes, a crate 0.55 m.
- You swim where the water is deeper than 1.52 m and stand again at 1.3 m.
- The solid rule’s check found two things a taller body walked into. The signpost’s lower board is raised to 1.87 m. The last 2 m of beach under water is now solid.
- Heads sit over their collars. Matt saw in the creator that heads sat too far back on every outfit but the fisherman’s. The fitter now places each head from the collar’s own front and back edges, and all 18 outfits were rebuilt.

**Known limits**

- Your hands are plain coloured shapes beside painted sleeves. Painting them is for the art pass (Your hands, below).
- The outfits’ arms are short (0.38 to 0.47 m from shoulder to wrist; a real arm is about 0.57 m). A shoulder comes forward up to 16 cm to reach.
- Your shadow is as soft as everyone’s, so arms show faintly. With Real shadows off, the Chromebook’s default, you have no shadow.
- Sidestepping plays the forward walk. In the air the legs stand or walk.
- With fists up a click punches (Fighting and the wild dog, below). The punch you see is a plain jab.
- Not built: hurt arms that hang lower and shake. It was offered and not chosen.

**To check on the Chromebook**

- [x] Looking down while standing, walking and running: the legs look right and nothing flickers at the bottom of the screen
- [x] F, a mug, a crate, a shove, a door: each hand lands where it should and none jumps
- [x] Swimming: the rings appear as the hands reach forward, not before or after
- [x] Sitting on the square’s bench and a pub stool, and standing up again
- [x] Low places feel right at the new height: doorways, the pub’s stairs, the house’s upstairs
- [x] The frame rate is no lower than before with your body in view

### Your hands

Since Dec 17 your hands have fingers and thumbs that bend: a fist closes, and fingers go round what you hold. Matt asked for it on Dec 16 (“the hands need to be working”); the record is D-067 in `DECISIONS.md`.

The outfits’ own hands could not be given joints. Each is part of its outfit’s one shape from the image-to-3D tool: about 250 points, fingers fused together and half closed, different on all 19 outfits. So your body wears one new hand, built by the game’s own character tools from measurements: a palm, four fingers of three joints and a thumb of three. Meshy was offered and not needed, and no credits were used.

| On your body | How |
| --- | --- |
| Where it sits | On each wrist in place of the outfit’s drawn hand, which is drawn in to the wrist on your own copy of the outfit. A cuff’s end closes round the new wrist |
| Size | Matched to the drawn hands it replaces, outfit by outfit |
| Colour | Your face’s skin on bare-handed outfits (fisherman, farmhand, barkeep). The outfit’s glove colour on the fourteen gloved ones, in each colour version. Glove with bare finger ends on the council elder and the salvager |
| Poses | Flat, relaxed, cupped, pressed flat, three grips by the width of what is held (a mug, a bottle or rail, a rung), and a fist with the thumb across the fingers |
| Who has it | The player only. Townsfolk keep their drawn hands; the same hand can go on any of them who needs to hold or point |
| Cost | 1,536 triangles and 17 joints a hand, 2 more draws when your body is in view |

**To check on the Chromebook**

- [x] F: both hands close into fists and open again without a jump
- [x] Hold E on a mug: the fingers and thumb are round it, not through it
- [x] A crate, a shove, a door: the palms are flat where they touch
- [x] Looking down at rest: the hands hang half open at your sides, and nothing of the old hands shows at the cuffs
- [x] In the creator, pick a gloved outfit and a fingerless one (the salvager): the hands in the game match

### Step 4 decisions

Matt chose these on Dec 17, before step 4 starts. The six people’s routines are the Story tab’s, hour by hour.

| Question | Decision |
| --- | --- |
| Day length | One real hour a day: a game hour is 2.5 real minutes |
| Night | Moonlit and easy to see: blue-grey and dim, with lit windows and glowing lamps. You can always find your way without a light |
| Everyone else in the test town | Simple days of their own: they work their spots by day, go indoors in the evening and come back in the morning. The night street is nearly empty apart from the six |
| The crate job | Ask Junie for work during her shift, carry crates from the quay stack to the store’s stall, and get paid a little for each one. A full shift is about 10 minutes of real carrying, and its pay is the “day’s pay” the pamphlets quest is compared with |

## Step 4 as built (Dec 17)

Step 4 is built and published, and the Chromebook check is Matt’s. The build’s own test passes 112 checks, 19 of them new for this step. The full record is D-072 in the repository’s `DECISIONS.md`.

| Part | What is in the build |
| --- | --- |
| The clock | One real hour a day. A new game starts at 8:00 on day 1. The time and day show beside your health and are saved |
| The light | Night, dawn, day and dusk blend by the hour. Windows and lamps light at 18:12 and go out at 6:18 |
| Street lamps | Each has a glow and a warm pool on the ground. The three nearest to you cast real light on walls and people |
| Waiting and sleeping | T waits: 1 hour, 3 hours, or until morning, noon or evening. E at a free bed sleeps. You mend as time passes, three times as fast asleep. The pub’s middle bed is the free one |
| The six | Odessa, Faye, Lottie, Amos, Junie and Eli follow their days from the Story tab: 53 steps, each an action at a named spot |
| People off screen | Only the place you are in has bodies. Everyone else is tracked by the clock and is where their day puts them when you walk in |
| Everyone else | Out from early morning until evening, then home through a door. The pub fills from late morning, and the store has customers in shop hours |
| The crate job | Ask Junie on the quay during her unloading (6:45 to 11:30 and 12:15 to 16:00). Carry crates to the chalk square by Amos’s stall. 2 Betties a crate, 20 crates a shift, 40 Betties for a day’s pay. She pays when you next find her |
| People watching | Sit on a bench with E and the town goes about its day in front of you |
| Benchmark | Version 6 adds one step: 50 people at night with the lamps lit |

Keys changed: T waits, K throws a test crate, and L is gone.

Two places differ from the Story tab because the test town lacks them. Faye’s evening tea is at the table by the fire, and Odessa’s catch tally is on the quay bench.

The money is called Betties (Matt and the Story chat, Dec 17; Story tab, Money). The pack shows how many you have. Matt’s pictures of the coin, front and back, are in the repository (art/money) and described in its art guide. No Betty is drawn on screen yet. Stand-ins until decided: the job’s amounts and Junie’s lines. There is no sound yet.

## Step 5 decisions (Dec 17)

Step 5 is split into two published builds, melee first. Nothing is built yet, and Matt says when to start.

| Question | Decision |
| --- | --- |
| Split | 5a: punches that land, things and people that react, melee controls, the Betty icon in the pack. 5b: sight, hearing, witnesses, memory, shooting, enemies following through doors |
| Melee moves | Light attack, heavy attack, block, dodge and counter, all in simple first versions. Phase 4 adds weapons, combos and polish |
| Controls | Melee and shooting have separate control sets, and what is in your hands decides which is live. Mouse and keys for melee: left click light, hold left click heavy, right click block, Q dodge. A counter is a block timed as the blow lands. Matt plays with a mouse and also likes an Xbox controller, so the controller gets the same moves |
| Shooting | Basic, like Call of Duty or Fallout: aim, fire, reload, one test gun |
| Killing | Weapons and guns can kill for good. Fists knock out |

### Matt’s notes from the Chromebook (Dec 17)

- “The punches don’t look like they actually land in the enemy and looks unrealistic.” People and the player should turn at the hip while punching, as someone does in real life.
- “Signs and other moveable objects should react to punches, shooting, and shoves like they real life.”
- “People should react to objects thrown at them as well as being pushed.”

His videos show four things to fix in 5a. The fist passes beside or through the target. A person at low health stands almost still while being hit. The pub sign does not move when punched. Punches pass over the wild dog, because the fist stays at chest height.

The wild dog’s attack is on the 5a list too (Matt, Dec 17): “the dogs head is cocked sideways and does not turn”, and it “doesn’t look like it’s actually hitting me.” Stills from his video show the dog biting while side-on to the player or facing away, with its head bent to one side. Townsfolk’s punches at the player have the same fault as the player’s. All three are fine-tuned together: the player’s blows, people’s blows and creatures’ attacks each have to face their target and visibly reach it.

The animation library already held a guard, a guard knocked aside and a low hook, so no Meshy credits were spent.

## Step 5a as built (Dec 17)

Step 5a is built and published. The build’s own test passes 129 checks, 17 of them new, and they measure where the fist or the teeth are at the moment a blow is counted. How it looks in motion, how it sounds and how the controller feels are Matt’s to judge. The full record is D-075 in the repository’s `DECISIONS.md`.

### Why blows missed

- A blow counted from 1.5 m apart, but a fist reaches 0.6 to 0.8 m.
- The player’s arm went to a fixed point in front of the eyes, never to the other person.
- Townsfolk punched from where they stood, and nothing stepped in.
- Meshy made the dog from a three-quarter picture. Its body stood 22 degrees round from the way the game faced it, and its neck bent back the other way.

### What is in the build

| Part | What is in the build |
| --- | --- |
| The rule | A blow is thrown facing the target, the fist or teeth are on the target’s body when it is counted, and the reaction starts that moment |
| Your blows | The fist goes to where your line of sight meets their body. You step in by what the arm lacks, your shoulders turn into it, and you stoop to something low |
| Townsfolk | They close to an arm’s length and step into the blow. A jab lands 0.2 seconds in, and a heavy cross 0.55 seconds in so it can be seen coming |
| The dog | Turned to face along its spine, neck straightened, head following its target. It keeps a spring’s length off and springs to bite |
| Reactions | Whoever is hit flinches at once and is knocked back: 0.3 m by a light blow, 0.95 m by a heavy one. Your view is knocked, and your aim is never moved |
| Light and heavy | A press is a light blow. Hold, then let go, for a heavy one that does about twice the harm |
| Block | Hold the guard. A light blow does a fifth, a heavy one half. It only stops what comes from in front |
| Counter | Raise the guard within a quarter second before a blow lands. No harm, they reel for a second, and your next blow cannot miss and does half as much again |
| Dodge | About 2 m the way you are moving, or back. Nothing hits you for 0.3 seconds |
| Shoves | Hands down, a click pushes a person back a step, unhurt. Three shoves in 20 seconds and they take it as an attack |
| Thrown things | Something thrown that reaches a person or the dog while still fast is a blow, and they know who threw it |
| Hanging things | A punch or a shove swings a sign, lantern, banner or bulb. Shots come with the gun in 5b |
| Controls | Mouse: left click light, hold and let go heavy, right click block, Q dodge, F fists. Xbox controller: sticks move and look, RB light, RT heavy, LT block, B dodge, A jump, X use, Y fists, D-pad up wait and down pack, Start the menu |
| Sound | The game’s first, made in the browser with no files: blows landing, a guard, a miss, a counter, a dodge, wood. A menu switch turns it off |
| The Betty | The coin’s face beside the count in the pack |

Townsfolk use light and heavy blows and sometimes a guard. They do not dodge or counter, and the dog only bites. Menus, the pack and the character creator still need the mouse when playing with a controller.

Left out on purpose: a knockdown from a clean heavy blow, weapons in the hand, and stamina. Every number here is a first guess, to tune from Matt’s videos.

### Tuned from Matt’s play (Dec 17)

Matt played the first 5a build on the Chromebook with mouse and Xbox controller: “for the most part it’s pretty good … it’s really just small tweaks that I think we should do now since it’s a major part of the gameplay.” The tuned build is published and passes 132 checks. The record is D-076 in `DECISIONS.md`.

| What Matt reported or chose | What changed |
| --- | --- |
| The dog’s head spun after it was knocked out, then “a piece of land began spinning around on the screen” | One bug in the dog’s neck correction: on a dog holding still it was added again every frame, until the shape tore apart. It is now always applied to the clip’s own pose, and the build checks a dead dog’s head |
| Snappier punches | A light blow lands 0.13 seconds in and the next follows after 0.36. A heavy blow lands 0.25 seconds after you let go |
| More weight on impact | A longer held beat on your arm and on whoever is hit, your view jarred as your blow lands, and knockback of 0.4 m and 1.2 m |
| Heavy blows knock people down | A heavy blow that lands clean puts a townsperson on the ground for about a second. They get up and carry on or run |
| Townsfolk fight harder | Less time between their blows, a guard against one light blow in five and nearly half of heavy ones, and one blow in three is heavy |
| Controller felt less reactive: looking, walking, buttons | Smaller dead zone, full speed before the stick’s edge, faster and straighter looking, triggers that count early in the pull, and the controller read on every screen refresh |
| Fleeing people “get into a crouch to run away” and should jog or sprint | The library’s jog and sprint are stood up, with the hips 15 cm higher. Someone fleeing sprints while you are within 9 m and jogs beyond it |
| Menus with a controller | With the menu restyle in step 8 |

Matt has not tried the counter yet.

### Second round of tuning (Dec 17, D-077)

Matt, after the first round: “it definitely feels a lot better on the computer and a controller. I still think that maybe we could fine tune it just a little more … It doesn’t have to be exactly like KCD 2 but I do like how their melee combat feels, especially the fist fighting.” He picked all four of the things offered from Kingdom Come 2, and Kenney’s free pack for sounds. These are first versions, and every number is his to change.

| What | How it works now |
| --- | --- |
| Lock-on | With fists up, hitting someone or being hit holds your view on them, and the move keys circle them. X, a middle click or a click of the right stick takes hold or lets go. Running, lowering your fists, or their being knocked out lets go too. A mark in the middle of the view replaces the dot |
| Punches from different sides | Locked on, the mouse (or the right stick) aims the blow instead of turning you. The middle is a straight one at the head. Left or right is a hook with that hand: a touch slower, a fifth harder, and it knocks them sideways. Down is a body blow: lighter, but it takes their stamina, even through a guard. The aim goes back to the middle after each blow |
| Stamina | Everyone has it: 100 at 5 Endurance. A light blow costs 7, a heavy one 17, a dodge 12, a blow taken on your guard 8 (18 heavy). It comes back after three quarters of a second. Tired, you hit softer; with none you cannot dodge or throw a heavy blow and your guard gives way. A townsperson out of breath stops swinging until half is back. Yellow bars under your health and theirs |
| Combos | Three, as stand-ins: straight, straight, hook (the hook hits much harder); body, body, straight (leaves them open); hook, the other hook, straight (knocks them down). The blows landed so far show as arrows under the mark. A miss, a block, or a blow landing on you ends the run |
| Knockdowns that clipped | Two faults in how the library’s clips were converted. The knockdown was pushed up to 31 cm under the street while the feet were in the air, and the last frame of twelve clips was their first frame again, so a knockdown ended in a crouch and getting up ended lying down. Both fixed. People are also only knocked flat where there is a metre of level ground behind them; against a wall they only reel |
| Controller vibration | It shakes when your blow lands (harder for a heavy one), lightly on a guard, and when a blow lands on you. A menu switch turns it off |
| Punch sounds | The game can now play recordings, and falls back to the made-up sounds where it has none. Kenney’s recordings went in later the same day, once Matt uploaded the pack (Sound: recordings and ambience, below) |

Not done, and where it stands: townsfolk do not aim their blows, use combos, circle you or back away (the animation library has no sidestep or backward walk). Running and jumping cost no stamina. Controller menus still wait for step 8.

The build ran 142 checks. Claude worked from stills of Matt’s two videos, a film of the knockdown taken inside the game, and first-person stills of each blow; motion, sound and the controller’s feel are his to judge.

### Sound: recordings and ambience (Dec 17, D-078)

Matt uploaded Kenney’s Impact Sounds, ten pieces of music and six long ambience recordings, and chose: punches and ambience now, music later. Claude cannot hear, so every sound was picked by its name and measured loudness. Each one is Matt’s to judge by ear.

| What | What is in the game | Where it came from |
| --- | --- | --- |
| Fight sounds | A blow, a heavy blow, a blow on a guard, a blow you take, a body hitting the ground, a counter, and wood (a sign or a crate). Five takes of each, a different one each time. A miss and a dodge are still the made-up whoosh | Kenney, Impact Sounds. Free, no credit needed |
| Ambience | The air of the place by the hour: soft wind by day (7:00 to 18:00), quiet fields with cicadas at dusk and dawn, windy woods at night. It fades from one to the next, is much quieter indoors, and stops with the menu’s Sound switch | Sonniss free GDC bundle. Free for games, no credit needed |
| Music | Playing since Dec 18 (D-089): seven pieces by Kevin MacLeod, by the hour and for a fight, as Claude’s guess from the titles, for Matt to correct once he has heard them (The runs, other people’s steps and music, below) | incompetech.com, free licence (Creative Commons Attribution 4.0). Each piece is credited in the menu, under Music and credits |

Waiting, and why: the two street recordings (Claude cannot hear whether they have cars or voices in them), rain in a gutter (the game has no weather yet), and deep-drums (no title or artist inside the file, so Matt needs to say where it is from).

Still silent: footsteps, doors, voices, the sea and the pub’s room. The ambience does not yet know where in town you are, so the quay sounds like the square.

The build ran 145 checks.

**Matt’s ear, the same evening (D-079).** Neither is right yet. On the ambience: “I get what we are going for, the coastal sound of wind and waves but it sounds more like wind and a light drizzle of rain. If the water noise sounded more like waves in the distance then it could work but right now it’s too much.” He heard it by day and at dusk, and added that it is “a little too clean sounding for the game.” On the punches: “It just doesn’t sound like a punch. The sounds could work for other things but not for a punch or shove.”

- Done now: the day and dusk ambience are a low wind with the hiss taken out and turned down. The cicada recording is out. Night is unchanged.
- Punches: Kenney’s stay until better ones arrive. Matt will search his Sonniss bundle (file names starting FGHT, or Punch or Body) and upload the ones that sound right to him.
- For the later sound pass: distant waves for a harbor town, and an ambience that is less clean. Matt said the sound work can move to a later phase if it fits better there.
- From now on Matt picks sounds by ear, and Claude cuts, levels and wires them.

### Step 5b as built (Dec 17, D-080)

Matt’s choices on his cards: the revolver as the test gun, a hostile drifter with a gun to shoot at, witnesses who run and remember, and an eye that fills to show whether he is seen. These are first versions, and every number is his to change.

| What | How it works |
| --- | --- |
| Seeing and hearing | One rule for townsfolk, the dog and the drifter. They see what is in front of them (or right beside them), near enough for the light, with nothing solid in between: 32 m by day, less at dusk, 13 m at night. Running you are seen from further, crouched from under half as far. A crouched step is heard 1 m off, a step 4 m, running 9 m, a blow 11 m, a shot 70 m, and half as far through a wall. Noticing takes time and fades when they lose you |
| Sneaking | C (D-pad left) crouches: lower, half walking pace, quieter. Creeping near someone trains Sneak. The dog now only reacts once it has noticed you |
| The eye | Shown while crouched, or when someone hostile is noticing you. Shut and “Hidden”, opening and “Noticing”, open and “Seen”, red and “Spotted” when it is someone hostile |
| Witnesses and memory | A crime is attacking or killing someone who meant you no harm. Whoever sees it runs and knows. A witness still on their feet six seconds later has told someone, and then the whole town knows: for 3 game days after a beating, 7 after a killing. Whoever knows wants nothing to do with you, and Junie gives no work. If nobody is left to tell, nobody knows |
| The revolver | One lies outside the pub door with a box of 12 rounds. 2 (D-pad right) draws it or puts it away. Click fires, right click aims, R reloads. Six rounds. The round goes where the barrel points, strayed less when aimed and more on the move. The head takes nearly twice the damage of the body, a leg less. A shot swings a hanging sign, knocks a loose thing, and sends everyone who hears it running |
| Death for good | Whoever a gun takes the last health from is dead, where fists only knock out. The death is saved and that person never comes back. The player still blacks out and wakes outside the pub |
| The drifter | One gunman at a camp of cargo and fence east of town. He notices you by the same senses. Then he gets a clear line, holds his aim on you for about a second (a message warns you), fires two or three shots, runs to somewhere you cannot see him, gets down, reloads, and comes again. He gives up after 14 seconds without seeing you. He follows you through doors. Fists knock him out; a round kills him, he drops his revolver and rounds, and he stays dead |

Controls added: C crouch, 2 draw or holster, R reload; on the controller D-pad left crouch, D-pad right the revolver, then RT fire, LT aim, RB reload.

Not built, and where it stands: the gunshot, the empty click and the reload are made-up sounds until Matt picks recordings by ear. Townsfolk do not react to a gun merely being drawn, and firing in the street is not yet a crime (both fit step 6, with guards). No bullet holes. A dead neighbour’s body is gone when the place is next loaded. There is one hostile and one camp.

The build ran 161 checks. Claude looked at stills of the camp, the drifter aiming and ducking, the gun in the hand, the flash and the eye. It could not judge motion, sound, or how the aim feels on a mouse or a controller.

### After Matt’s first try of step 5b (Dec 17, D-081)

Matt’s notes after playing: the revolver and the box of rounds were hard to find (the box looked like a rock), he wants things on the ground to stand out but with no light beams like Fireteam, the handgun looked like it floated at the hip while walking, and he asked for gore and dismemberment. His choices on the cards: a soft glow when near, blood and limbs, gun damage as it is now, and a little blood from fists.

| What | How it works now |
| --- | --- |
| Things worth picking up | A soft pool of warm light on the ground under the thing, with a small spark over it, slowly breathing. Full within 6 m, gone by 9 m. No beam: all of it stays within 25 cm of the ground. Weapons, rounds, notes, gear and aid glow. Junk such as mugs, plates and bottles does not (Claude’s call, so a pub full of crockery does not light up; Matt’s to change) |
| The box of rounds and the revolver | The box is a red carton with a pale label and two brass rounds on the lid. The revolver’s steel catches the light |
| The gun in the hand | The gun is now drawn where the wrist really is. Measured before: the grip strayed up to 16 cm from the hand walking while looking up. Measured after: the same distance to the millimetre standing, walking, running, stepping sideways and looking up |
| Where a round lands | Arms are a place a round can land now, out to either side of the chest. A leg shot lands on the leg of the side it struck. The damage numbers are unchanged |
| A shot limb | A round through a leg or an arm puts it out of use at once. A leg: three quarters of the pace, no jumping, and townsfolk and the drifter visibly limp. An arm: worse aim and slower fists. The same for Matt as for them, with a message when it is his limb. It mends in about ten minutes, or at once with a bandage |
| Blood | Made in code, no pack needed. A wound throws drops with a red puff, each drop leaves a ragged mark where it lands, and whoever dies lies in a pool that spreads. The dog bleeds too |
| Limbs | A killing round to the head, an arm or a leg can take it off: the head whole, an arm at the elbow, a leg at the knee. The part is cut from that person’s own shape, falls and rolls, and can be carried. Townsfolk and the drifter only: never the dog, never Matt |
| Fists and later weapons | A heavy punch, the last blow of a combination and a bite draw a little blood. Every attack and gun carries its own gore number (revolver 1, bite 0.5, heavy fist 0.35, jab 0), so each melee weapon added later is as bloody as it should be, and the chance of taking a limb off scales with it |
| The switch | “Blood and gore” in the menu (on by default) turns all of it off |

Not built, and where it stands: no blood on bodies, clothes or walls. Marks lie flat on the ground, so on stairs or a steep slope they may sit slightly wrong. Bodies, blood and parts are gone when the place is next loaded. Fists cannot take anything off. Matt does not bleed when hit. None of it has a sound yet (the sound checklist below has the splat and the limb).

The build ran 175 checks. Claude looked at stills of the glow by day and night, the box, the gun at the hip, drops in the air, marks and a pool from above, and a head, an arm and a leg off. It could not judge motion, how the glow’s breathing reads, sound, or the frame rate with blood on the Chromebook.

### Matt’s sounds and the sound test room (Dec 17, D-082)

Matt asked for the sound test room to be built next and uploaded twelve sounds he made with Ludo.ai. Claude cut them, set their levels and wired them in. Nobody has heard them in the game yet: Matt’s ear decides each one.

| Matt’s sound | Plays when |
| --- | --- |
| Light punch | Your jab lands |
| Heavy punch | A heavy blow, or the last blow of a combination, lands |
| Punch on a guard | A blow lands on a raised guard |
| Missed punch | A punch meets nothing |
| Someone falling | Someone is knocked off their feet |
| Revolver gunshot | You fire, or someone within 30 m does |
| Gunshot far off | Someone fires more than 30 m away |
| Bullet impact | New: your round hits the ground, a wall, a sign or a loose thing. Later and quieter the further away it lands |
| Bullet whizzing by, and gunshot passing close | New: a shot at you misses |
| Dry click | You pull the trigger on an empty gun. The file held two clicks, now two takes |
| Reload | You load the revolver |

Kenney’s punch, guard and fall sounds stay in the game as spares, switched off.

**The sound test room** is in the pause menu. It lists every sound the game plays, by group, with when it plays. For each one Matt can play every take as recorded, tick which takes the game uses, set how loud, mark it Right or Not right, and add a note. The three background loops are there too. Choices take effect in his own game at once. “Copy my choices” puts all of it on the clipboard to paste to Claude, who then makes them the game’s own and ticks the checklist below.

What Claude could measure but not hear:

- The reload recording is almost silent, with one click. Its two ticks were raised a good deal. It may still be too thin for a 2.2 second reload: a recording in parts (open, rounds in, shut) would fit better.
- Each punch has one take, so every jab sounds the same. Two or three more versions of each punch would fix that.
- All levels are set from measured loudness, not by ear.

Ludo’s page says sounds you generate are yours to use, including in commercial games. Its full terms could not be opened and are unread. Only the cut pieces the game plays are in the public repo.

The build ran 184 checks.

### The overnight review (Dec 18, D-083)

Matt, going to bed: look over how his character and the people around him move, make punches, shooting and other combat more natural if possible, look at the pathfinding and the thinking, and review the day’s major additions. Claude measured each thing first and changed what a measurement showed to be wrong. None of it was seen in motion or felt.

| What was found | What it does now |
| --- | --- |
| Feet slid. The walk was drawn for 1.0 m/s and played as if for 1.25; the jog was drawn for 4.6 and the sprint for 6.6, far faster than anyone runs here | Every walk and run is played at the pace that keeps the foot where it lands. Measured slide under a walker: none. The jog and sprint have a shorter stride |
| Walkers stood stuck behind someone, some for over 20 seconds | A walker who gets nowhere for 1.6 seconds takes a short way to one side and goes on. Measured with about 50 people in town: the longest anyone stood was 2 to 4 seconds |
| A long walk ended short: after 45 seconds of walking a person was counted as arrived wherever they stood | Counted as arrived only after 30 seconds of covering no ground. Eli’s 61 m walk to Faye’s table now ends at the table |
| People turned as fast as the frame allowed, and snapped to face a new way on arriving | Nobody turns faster than a person can. They turn to face their place over the next moment |
| Nobody looked at you | People within 4.5 m glance at you for a second or three, then away. They keep looking while you are within 1.7 m or have a gun out |
| Running away could mean running past you | The way out is judged by the path it takes. Measured over 24 escapes: 4 came nearer first before, none after |
| You started and stopped in one frame, ran backward as fast as forward, and a jump hung in the air | Pace is gathered and lost over about a sixth of a second. Backing up is slower, and you run only forward. The same jump height in less time. The view moves slightly with your steps and dips on landing (“View moves with your steps” in the menu turns it off) |
| Your fist stopped about 25 cm short of the face | Your head and shoulders lean further into the blow. The wrist now ends 0.34 m from the middle of their head (it was 0.46), and you still end an arm’s length apart. A body with shorter arms leans a little more |
| Loading the revolver happened below the bottom of the view | The gun is held up in front of you, side on. The left hand comes up under it six times, going for a round between |
| The gun was fixed rigidly to the view | It trails the view by up to 2 cm as you turn and rides your steps a little. The round still goes where you look |
| The drifter slid away from his camp. A bug since step 5b: as soon as he was placed he glided across town in his standing pose to a random place | He stays at his camp. Measured: not a centimetre in 30 seconds |
| Below about twelve frames a second, a blow made the view shake harder and harder instead of settling | The view’s springs settle the same at any frame rate |

Looked at and left alone: townsfolk’s own punches (their fist arrives on your chest), people passing through each other (none found), the drifter’s noticing, warning and cover, lock-on, stamina, combinations, witnesses and memory.

Seen and not changed: one standing spot at the north end of the street blocks a walking route, so people step round it. It should move when the town is next laid out. Townsfolk still do not circle or back away in a fight. A slow jog looks a little slow in the legs.

For Matt to judge, since Claude saw only stills: whether starting and stopping feel right or heavy, the view’s bob, the shorter jump, the step into a jab, the new reload, the gun’s lag, heads turning to look (too often, too far, creepy?), and the jog and sprint with a shorter stride.

The build ran 195 checks. Claude looked at stills of the walk, jog and sprint from the side, a head turned to the camera, the jab at full reach, and six moments of the reload. It could not judge any of it in motion, how it feels in the hand, sound, or the frame rate on the Chromebook.

Matt’s choices (Dec 18): the drifter stays at his camp, as first planned. Next, Claude tunes movement, fighting and sound from Matt’s notes and his sound test room choices, and step 6 starts after that.

### The freeze, 33 more sounds and more gore (Dec 18, D-084 to D-086)

**The freeze (D-084).** Matt, from the Chromebook: picking up the revolver froze the game until the page was reloaded, and again for the box of rounds. The cause was Claude’s glow from D-081. A thing taken while it glowed was still on the glow’s list, the glow asked the physics about an object that was gone, and the physics stopped for good. Anything glowing, taken from close by, did it. It is fixed and was published on its own first. The tests had always taken things from across the street, where nothing glows: one now takes a glowing thing from beside it, the way a player does.

**Matt’s 33 Ludo sounds (D-085).** All are cut, levelled and in the sound test room, which now lists 35 sounds and 13 background loops. None has been approved by ear, so nothing on the checklist below is ticked.

| Matt’s sound | Plays when |
| --- | --- |
| Footsteps on dirt, gravel, stone and wooden boards | Each step you take, by what is under it: earth, the beach, the cobbled street and the quay, or a pier, a porch and any floor indoors. Louder running, quiet crouched. Your own steps only |
| Landing from a jump | You come down from a jump or a drop |
| Water splash, swimming | You go into the water; each stroke |
| Dog growl, bark, biting, yelp | It warns you off or stands off in a fight; it comes for you and runs you down; it springs; it is hit |
| Picking up a small object | A thing goes into your pack or your hands |
| Picking up coins | Junie pays you |
| Wooden door open, close | You go through a door; it shuts behind you |
| Small thud from a wooden box, wooden box knocked over | A crate comes down lightly, or hard |
| Wooden sign creaking | A hanging wooden sign swings within 18 m of you: at once if pushed, every few seconds in the wind |
| Wet splat, wet splat with a crunch | A round opens a wound, or a severed part lands; a head or a limb comes off |

The background is layers now, each fading in and out by place and hour:

| Matt’s loop | Plays when |
| --- | --- |
| East coast wind, Wind blowing | Outdoors by day and evening, and at night. Faint indoors |
| Distant waves | In town at any hour, louder the nearer the water |
| Walking through a fishing village, Low voices in a village | In town from 7:00 to 12:00, and from 12:00 to 18:00 |
| Evening fishing village, Evening harbor town | In town from 18:00 to 21:00: away from the water, and near it |
| Muffled tavern noises | Within 22 m of the pub’s door, 11:00 to 1:00 |
| Small crowd in a pub (both) | In the pub, by how many people are there. The second joins at six |
| Low instrumental pub music (both) | In the pub from 11:00 to 1:00, taking turns by the hour |
| Fire crackling | Within 9 m of the pub’s fire |

Claude’s guesses, for Matt to overrule: every level, which village loop plays when, the pub’s hours, and the two pieces of music taking turns. Known: the loops are 10 to 15 seconds long, so they repeat audibly, and some footsteps were much quieter in the recording than others and are raised a lot. The old wind loops are no longer played.

**More gore (D-086).** Matt’s cards: all four additions, about double the blood, parts off more often, guns only. In his words: “The blood splatter needs to look even better. Gore will need to show up on the arms and limbs when they come off too.”

| What | How it works now |
| --- | --- |
| How much | 36 drops to a wound (was 18), 150 marks kept (was 64), 12 pools (was 8) of up to 0.8 m |
| How it looks | Marks are drawn splat shapes: blots with small drops round them, streaks along the way a drop was going, sprays, and runs. Dark, with a wet shine. Drops stretch as they fly |
| Walls and things | A wound sprays whatever is within 3.2 m behind it: marks stand on the wall, door or furniture, some running down. Not on loose things, which move |
| Wounds on the body | Blood where the round went in, and a bigger patch with runs where it came out, laid on the body’s real shape and moving with it. Up to 8 a body |
| How often a part comes off | A killing round takes a head off 8 times in 10 (was 5.5) and an arm or leg 9 in 10 (was 7) |
| Limbs off the living | A round to an arm or leg that does not kill takes it off 4 times in 10. Without a leg they go down and die in 5 to 9 seconds. Without an arm they run, bleeding, and die in 14 to 24 seconds. Dying of it counts as your killing. The drifter cannot shoot with his gun arm gone. Not you, and not the dog |
| Bodies come apart | A dead body can be shot again: it bleeds, is marked, and can lose its head and limbs. A second round to what is left of an arm or leg takes the rest at the shoulder or the hip: nine parts in all |
| Gore on the parts | Both raw ends show flesh, bone and blood on the skin. The stump pumps blood for 4.5 seconds. The part drips as it flies, leaves a trail and lies in a little blood of its own. 12 parts may lie about (was 6) |

Not built: blood on loose things or on you, your own limbs coming off, the dog’s, and a trunk that comes apart.

The build ran 204 checks. Claude looked at stills of the marks on the ground and on a wall, wounds on a body front and back, a leg off someone alive with the stump pumping, a head coming off and where it lay, and a forearm off a dead body. It could not hear any of the sounds, judge the gore in motion, or measure what twice the blood costs the Chromebook’s frame rate.

**The Chromebook benchmark after this build (Matt, Dec 18).** The budget is still met at the Chromebook’s settings: 75% sharpness, shadows off, high detail, steady 30.

| Measure | Dec 17 | Dec 18 |
| --- | --- | --- |
| 50 people at steady 30 | Every frame on the beat. The game’s own work 10.9 ms of 24, the graphics chip 11.3 ms of 22 | Every frame on the beat. The game’s own work 12.9 ms of 24, the graphics chip 12.0 ms of 22 |
| 100 people at steady 30 | Every frame on the beat, worst 34 ms | The same |
| Sending the picture to the graphics chip | 8.6 ms of 11 | 10.1 ms of 11: the tightest line in the budget |
| People’s decisions | 0.1 ms of 1.5 | 0.5 ms of 1.5 (senses, memory and head-turning came in between) |
| People, frame rate uncapped | 25 people 60 a second, 50 people 59.6, 75 people 50, 100 people 42 | 60, 59.9, 47, 40 |
| Whole town in view, uncapped | 9 and 23 buildings 60 a second, 37 buildings 52, 51 buildings 54 | 60, 49, 45, 47 |
| Loading | The pub 239 ms, the store 115, a house 56, the town 602 | The pub 137 ms, the store 135, a house 90, the town 1030 |

What it does not show: the benchmark has no step with blood or sound in it, so it measured the game at rest and not the cost of D-085 or D-086 in a gunfight. The 2 ms of extra work is everything added since Dec 17 taken together. One run against one run: loading times in particular vary by half from run to run on Claude’s test machine.

**A gunfight in the benchmark (D-087, benchmark v7).** Matt’s card: “Yes, add it”. The benchmark has one more step at the game’s own setting, “50 people in a gunfight, steady 30”. Sixteen of the crowd are brought into the middle of the street. Six are shot dead and come apart until twelve parts lie about, and while it is measured a round lands three times a second in one of the other ten, with its blood, its marks on the body and its sound. The report gives the step its own line: the game’s work, how much of it is sending the picture and how much is blood, the graphics chip, how many frames were on the beat, and how much blood there was. Its last line now says whether sound and blood were on. Nobody it kills stays dead and none of its blood is left behind. Marks on bodies are also held to 48 in a place, since each is a thing of its own to draw. The build ran 205 checks. Waiting on Matt’s next benchmark run.

### The runs, other people’s steps and music (Dec 18, D-088 and D-089)

Matt’s card, asked what to work on while his play notes wait: “Why drawing got slower (Recommended)”, “More sound”, and in his own words: “I would also look at the way people run and refine that a little more. Right now it looks like they are gliding or ice skating a little bit. Could we make the run and spring look a little more natural?”

**Whether drawing got slower (D-088).** No sign that it did. His two Chromebook runs do not show a game that draws slower. They show a processor that changes speed. Sending the picture cost the same on both days with 25 people (5.4 and 5.6 ms) and with 75 (14.3 and 14.6), and more only with 50 (7.0 and 10.1). Inside the Dec 17 run the same street cost 7.0 ms and then 10.6 ms with less to draw. On the test machine the Dec 17 build and today’s draw the same, within the noise. Nothing was found to bring down, so nothing was.

**Benchmark v8.** After every step the benchmark times a small fixed sum, a yardstick for how fast the processor is going at that moment, and prints it on the step’s line. The summary says how much the processor slowed during the run. A step measured on a slowed processor can now be told from a step that costs more.

**Why people looked like they were skating (D-088).** When the animation library was converted for the game, every clip had its lower foot pressed onto the ground at every moment. That is right for a walk and wrong for a run: a runner has both feet off the ground between steps. The library’s jog has both feet up in 19 of its 29 frames. All of that was pressed flat, so the foot coming forward skimmed the street. Both runs are remade: the feet and hips are placed and the legs bent to reach them, so a foot on the ground stays where it is, the other lifts behind, and there is a short hop between steps. The shoulders swing less.

| At the speeds people run | Jog before | Jog now | Sprint before | Sprint now |
| --- | --- | --- | --- | --- |
| The foot on the ground slides | 0.24 m/s | 0.06 m/s | 4.0 m/s | 0.13 m/s |
| Both feet off the ground | never | 35% of the time | never | 47% of the time |
| How high a foot lifts | 12 cm | 23 cm | 17 cm | 28 cm |
| The shoulders turn, each way | 41 degrees | 17 degrees | 27 degrees | 15 degrees |
| Two steps take | 0.96 s | 0.74 s | 0.74 s | 0.65 s |

**What else changed with the runs.** Which legs go with which speed is one rule now: the walk under a trot, the jog, and the sprint only flat out. Before, someone setting off played the jog at half speed and then the sprint at two thirds, which floats. With cheaper animation on, far-off people are animated every other frame; someone running is now animated every frame out to 45 m, because legs that move every other frame under a body that moves every frame also look like sliding. Your own legs, seen when you look down, use the same clips.

**Other people’s steps (D-088).** Each person within 16 m is heard as each foot comes down, in view or behind you, by what is under them: the same recordings as your own steps. A walk is heard from up to 9 m, a run louder and from up to 15 m. No more than four start in a quarter of a second, so a crowd is a patter.

**Music (D-089).** Seven of the pieces Matt sent play now. Which goes where is Claude’s guess from the titles, as he chose on Dec 17, for him to correct once he has heard them.

| Piece | When it plays |
| --- | --- |
| Morning | By day, first choice from 6:00 to 11:00 |
| Southern Gothic | By day, first choice from 11:00 to 17:00 |
| Evening | From 17:00 to 21:00 |
| Darkling, SCP-x7x, Baba Yaga | At night, 21:00 to 6:00 |
| Strength of the Titans | While someone is fighting you: fists, the dog, or the drifter with his gun out |

**How the music plays.** The first piece comes 10 to 25 seconds after play begins. After a piece there are one to three minutes of only the air of the place, then another piece. A piece that has begun is left to finish when the hour moves on. A fight’s piece comes in at once, stays 7 seconds after the last blow, then fades and leaves half a minute or more of quiet. It is quieter indoors and with the menu open. Nothing plays in the pub, which has its own music. The pieces are streamed, so they cost almost no memory.

**In the menu.** Music: On, Quiet or Off. Under “Music and credits” each piece has a button to hear it by itself, and the credit its licence asks for: “Title” Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0.

**Not played yet.** Leaving Home and Ancient Mystery Waltz have no place yet. The 17-second drum piece cannot be credited until its title is known, so it is not played.

**What Claude could not test, for Matt to check.** Whether the runs read as running in motion (Claude saw stills only): the hop may be too bouncy or the heel too high, and each is one number. Every sound by ear: how loud other people’s steps are and from how far, how loud the music is beside the air and the effects, whether each piece suits its hour, and whether the fight’s piece joins cleanly where it repeats. The Chromebook’s frame rate with all of this, which a run of benchmark v8 will show.

**The build** ran 211 checks, all passing, and was published Dec 18 (commit 6396fb9). It took three tries, none for the game’s sake: a stray command of Claude’s slowed the test machine through two of them, and the upload was cut off twice now that the site is 60 MB with the music. The publish now sends only the files that changed.

**Matt’s choices after this build (Dec 18).** What next: “Wait for my notes”. Nothing more is built until he has played this build; then it is tuned from what he says. The drum piece’s title: “Deep drums”. Claude looked for a piece of that name by Kevin MacLeod on incompetech.com and did not find one (other people have pieces called that), so it stays unplayed: a credit to the wrong composer would be worse than none. Wanted from Matt: the page he downloaded it from.

## Matt’s notes before step 6 (Dec 18, D-090)

Matt sent ten notes on Dec 18 (“I think after this we can move on”), nine pictures and a drum track for the fights. All ten are built. Published Dec 18 as build `492cb0a`; 217 checks passed.

- **The stutter when running** (“it just feels like you hit a wall for a split second”). Found and measured: on open street the solid world answered about one step in forty with no movement, and the rule that a wall costs you your pace then cut your speed to a fifth for that step. Such a step is now asked again, and pace is only lost after 0.07 s against something. A test dashes the street and the kerb and fails on any stop with nothing in the way.
- **Heads** (“it should actually either explode like it might in real life or cave in”). A killing round to the head bursts it or caves it in; a caved head hit again bursts.
- **Raw ends** (“fleshy and gross like gross ground beef ... Right now it’s just a round circle”). Torn flesh, skin, bone and sinew; the red disc is gone.
- **The sides of heads** (“fill in the sides of peoples heads with what we already know about how they look”). Done for all eleven library heads. A head’s picture was a front view and a back view, and both see the side of a head edge-on, so the side was one column of the outline’s pixels drawn out from temple to ear. The sides and the crown now have views of their own, painted from what the two pictures show and, where that is hair, from the hair of the back of the head.
- **Dyed hair** (“mismatched or shows the original color through it”). The fringe and the temples are dyed with the rest; the shine on curls no longer stays its own colour; the thin undyed lines where parts of the picture meet are gone. Beards keep their own colour.
- **The hand on the mug** (“doesn’t hold the mug around the loop, and it goes through a little”). A mug and a jug are held by the handle with two fingers through it; a bowl, a plate and a candle lie on the open hand; a lantern hangs from the fist; a bottle is held round its body. A test tries each with small and large hands and fails if any finger is inside the thing.
- **The revolver** (“the cylinder rolls as you fire”, “bullets are going into the revolver cylinders as it’s being loaded”). The cylinder turns a chamber with each shot; to load it swings out, the empty cases tip out and each round goes in from the left hand. Loading for other guns comes with those guns (step 9).
- **Punching the dog** (“it doesn’t feel like you’re making an impact”). A light blow knocks it sideways and back; a heavy blow or the last of a combination bowls it over.
- **Fight music.** Matt’s “Deep drums: time to fight” (made with Ludo.ai) plays in a fight, turn about with Strength of the Titans. Which of the two he wants is his to say after hearing them.
- **Also found.** The pale flap under the chin in three of his pictures was the fisherman outfit’s own neck standing out round the head’s: it is pressed down into the collar. The candle stood through its dish and the lantern’s glass hung out of its base: both put right.

Not tested by Claude, for Matt to check on the Chromebook: whether the stutter is gone there; the gore, the loading and the dog in motion; the drums and their level; the frame rate (the heads’ pictures are a fifth bigger, and a benchmark run would say what that costs).

Matt’s choices after this build (Dec 18): fights keep both pieces, turn about (“Both, turn about”); beards keep their own colour under dyed hair (“Keep own colour”); and next, “Wait for my notes”: nothing more is built until he has played this build. Step 6 follows his notes.

## Step 5d: throwing (Matt’s notes of Dec 18, evening; D-091)

One more round from Matt before step 6, with six Ludo sounds (a plate, glass, glass on a body, a mug, an oil lantern breaking, and one breaking with fire). His card: “All now”, as the last part of step 5. Not built yet.

- **Things break.** “Glass objects shatter when thrown at someone or something, same goes for plates and mugs.” Mugs and plates become pottery so that they can (his card: “Let’s make them pottery”); they were tin and enamelled metal.
- **The oil lantern.** “Oil lanterns can be thrown and possibly cause a fire if they break.” His card: a small fire that burns out where it breaks; thrown at a person it sets them alight and they try to put it out; burns may need showing on the body as wounds are. Fire that spreads to buildings is left for later.
- **What a thrown thing does.** “A small amount of damage or a small chance of knocking people down or out. If I throw an object at someone’s legs while they’re running away they should fall and trip.”
- **How it is thrown.** “If I throw a plate it can be like a frisbee toss. If I throw a mug it’s over hand, a bottle is overhand too.”
- **Out of the pack.** “I would need to be able to equip bottles and mugs I pick up.” They go into the pack already; taking one back out into the hand is new.
- **Distraction.** “If I throw a bottle or other object it could distract someone for a minute.” The basic kind now: whoever hears it looks, and the drifter and the dog go and look. The fuller kind comes with guards to sneak past.
- **Falling.** “People should fall in the direction you hit them if they’re knocked down or shot.” There is one backward knockdown and one death fall today: forward and sideways falls have to be made.
- **Stairs.** Matt: “the stairs are fine now. They must have been fixed in your last work.” They were: before build `492cb0a`, in steps the size a Chromebook takes, walking at the pub stairs stuck on the first step, and the tests (which take bigger steps) did not see it. A stairs test in Chromebook-sized steps goes in with this step. Nothing else about the stairs changes.

### Step 5d, build 1: breaking, falls and the ground (D-091)

Built on Dec 18 after Matt’s “Go”, with one more note of his taken in while it was being made (18:20): the lock should follow someone who is knocked down, you should be able to punch them on the ground and they you, and there should be a small chance you are knocked down yourself, getting up by pressing a button over and over, harder the more exhausted you are.

- **Things break.** A bottle, a mug, a plate, a jug and an oil lantern break when thrown, into pieces of their own colours, each with Matt’s own sound (glass on a person has its own). A wooden bowl does not. Put down, dropped from the pack or knocked off a table, nothing breaks. A round breaks them too.
- **Mugs and plates are pottery** (Matt’s choice): a stoneware mug and an earthenware plate.
- **A thrown thing is a small blow** by one rule: a mug about 4 damage, a jug 6, a crate 13 (a punch is 5 to 9). A small chance of a knockdown (a mug 4 in 100, a crate 35), and on the head half of those are a knock-out. On the legs of someone running it trips them. It never kills.
- **Out of the pack.** A “Hold” button on small things puts one in your hand, ready to throw.
- **People fall the way they are hit.** From behind they go forward onto their face; otherwise onto their back, turned so the fall goes away from whoever did it. The same for a knockdown, a knock-out and a death. The forward fall and the way up from it are new, made in code.
- **On the ground.** Locked on, your view follows someone down and you stoop over them; your fists land on them there and keep them down longer; the blow that takes their last health leaves them lying, knocked out.
- **You can be knocked down.** 3 in 100 for a light blow that lands clean, 16 for a heavy one, more with no stamina. Tap Space (or A on the controller) to get up: about 5 taps fresh, about 10 exhausted. While you are down others swing down at you.
- **Stairs.** A new test walks the pub stairs at Chromebook-sized steps (up in 2.2 s, down in 1.7 s).

Not tested, for Matt to judge: how the falls, the shards and getting up look in motion, how the five new sounds sit, and the Chromebook’s frame rate when something breaks. Known rough edges: the forward fall and the rise are a first pass; a blow from the side uses the back fall; you do not see your own body while you are down.

Still to come in build 2: the throw animations (a plate like a frisbee, a mug and a bottle overhand), the lantern’s small fire and people set alight, and thrown things as a distraction.

### Step 5d, build 2: throws, the lantern’s fire and distraction (D-091)

Built on Dec 18 after Matt’s cards on build 1: “Start build 2 now”, and getting up stays on Space and A.

- **Throws look like throws.** A click draws the thing back and lets it go a moment later (about 0.3 s). A bottle or a mug goes overhand, up beside your head, and tumbles end over end. A plate or a bowl is flicked like a frisbee from across your body and spins flat. A crate is heaved as before.
- **The lantern’s fire.** A lantern that breaks catches 9 times in 10, with Matt’s sixth sound. The fire is small (0.75 m across), burns for 9 s and goes out, leaving a scorch. It does not spread. Standing in it costs 7 health a second.
- **People alight.** A lantern that breaks on someone, or walking into the fire, sets them alight. They drop, roll over and over until it is out, and get up. Burning costs about 14 health and can kill. People near a new fire run from it.
- **Burns shown.** Someone who has burned stays darkened towards black.
- **A crash as a distraction.** Whoever hears something break learns where it was, not where you are. A townsperson turns their head. The drifter leaves his camp to look and goes back after about 45 s. The dog trots over, noses about and wanders back.

Not tested, for Matt to judge: the throws, the flames and the roll in motion; how the sixth sound sits; the Chromebook’s frame rate with a fire burning; whether 9 in 10 is too often. Known rough edges: nobody flails or runs before they drop; the roll is the lying body turned like a log; only people are scorched; you are hurt by fire but never set alight.

Left for later, as agreed: fire that spreads, and the fuller kind of distraction once there are guards to sneak past. Next is step 6, factions and reputation.

### Step 5d, build 3: fire that engulfs, and benchmark v9 (D-091)

Built on Dec 18 from Matt’s notes after playing build 2: the fire on people looked like “multiple little fireballs”; it should engulf them, or slowly start to if they can’t get it out; people should run for water or try other ways; and a body that burns should show “fleshy, gross, burn damage”. He also asked for fire and breaking to be added to the benchmark.

- **Flames redrawn.** Sheets of flame that lick upwards and merge into one fire, with smoke, sparks and a warm glow on the ground. The same for fires on the ground.
- **Fire spreads over a person.** It catches where the oil landed (the feet, for someone who walks into a fire) and climbs over them in about 11 seconds unless it is put out.
- **What they do.** With water within about 34 m they run for it and are out once they are in. Otherwise they run about in panic, throw themselves down and roll. The roll works about 7 times in 10 early on and less as the fire spreads; if it fails they are up and running again.
- **Engulfed.** Whoever the fire gets all over dies, and the body burns on for a while. Roughly one in four people set alight away from water dies.
- **Burned flesh.** Patches of raw, wet, burned flesh appear on the body where it burned, up to 28 on one body, and the skin and clothes darken.
- **Sound.** The fire crackle Matt recorded for the pub’s hearth is heard near anything burning.
- **Benchmark v9.** A new step with three fires, three burning bodies, people set alight one after another and things breaking, all at their limits, with its own line in the report.

Not tested, for Matt to judge: all of it in motion, and the Chromebook’s numbers from benchmark v9. Known rough edges: the dog is hurt by fire but does not catch; you are hurt and never set alight; nobody helps someone who is burning; indoors there is no water to run to.

### Fire-damage table: stored, switched off

Matt’s table of fire chances (Dec 18) is in the game’s code but switched off. Since Dec 19 the rules that read it are built as well (see “Fire-damage table: built and measured” below), behind the same switch, so with the switch off fire behaves exactly as in build 3. It is turned on only when Matt says so.

| What starts the fire | Direct hit (body, head) | Splash (legs, beside them, burning oil) | Reaches water | No water, rolls |
| --- | --- | --- | --- | --- |
| Molotov cocktail | 0.90 ignite, 0.50 engulfed | 0.35 ignite, 0.10 engulfed | 0.25 die (heavy health loss) | 0.70 die |
| Oil lantern | 0.60 ignite, 0.25 engulfed | 0.20 ignite, 0.05 engulfed | 0.15 die (moderate health loss) | 0.45 die |

Matt’s intent for when it is on: direct hits reliably set alight, to reward accuracy. “Engulfed” is a worse burn: more health lost each second, and rolling is slower to put it out. The two death rates are targets to tune toward through health lost each second and the time it takes to put the fire out, not a coin toss.

To settle when it is turned on (as listed on Dec 18; the next section says how each was settled):

- There is no molotov in the game yet; its row waits for the item.
- What “engulfed” means beside today’s rule, where the fire is all over anyone who does not get it out in 11 seconds.
- Whether a lantern that fails to set someone alight still leaves a fire on the ground.
- The tuning: many burns run and counted on the test machine until the death rates match the table.

### Fire-damage table: built and measured (Dec 19), still off

Matt, Dec 19: “while you’re waiting on me could you work on the fire damage stuff from last night?” The table’s rules are now built behind the switch (D-093). The switch stays off, and the build fails if anyone sets it on in the code. Published as d08ad2b on Dec 19.

**What changes when it is on**

- A lantern that breaks on someone’s body, head or arm is a direct hit. One that breaks at their legs or within 1.5 m of them, or burning oil they step into, is a splash. Each person gets one chance with each fire.
- Someone who catches burns one of two ways: plainly, or engulfed. Engulfed costs far more health a second and is slower to roll out.
- Nobody dies just because the fire has spread all over them. They die when their health runs out, so who lives comes from how fast they burn and how long it takes them to put it out.
- A lantern that sets nobody alight still leaves its fire on the ground. With the table on, a broken lantern always lights (today 9 in 10 do).

**Measured against the table** (8,000 burns run inside the game on the test machine, people set alight where they stand)

| Thrown | Water? | Table says should die | Measured |
| --- | --- | --- | --- |
| Oil lantern | None in reach | 45% | 48.1% |
| Oil lantern | Reaches water | 15% | 14.4% |
| Molotov | None in reach | 70% | 68.6% |
| Molotov | Reaches water | 25% | 24.6% |

On paper, those who reach water and live have lost about 28% of their health with a lantern and 46% with a molotov, which fits the table’s “moderate” and “heavy”.

For comparison, with today’s rules about 36 in 100 people set alight away from water die. On Dec 18 Claude told Matt “about one in four”. That was wrong.

**How to try it.** In the menu, “Fire damage table (testing)”. It is off by default and changes fire only while it is on.

**How the Dec 18 questions were settled**

- The molotov’s row is built and measured, but there is still no molotov to throw. It waits for the item.
- “Engulfed” is a worse way of burning from the start, as the table’s intent says: more health lost a second, slower to roll out.
- A lantern that fails to set someone alight leaves its fire on the ground at their feet.
- The tuning was done twice: on paper (300,000 burns a row), then in the game (6,000 burns, then 8,000 after the dials were set).

**Readings Claude took, Matt’s to overrule**

- “Within reach of water” was tuned for water anywhere from 4 to 34 m away.
- The death rates were tuned for direct hits.
- A hit on an arm counts as a direct hit.

**Not tested**

- How it feels in play. Nobody has played with the switch on.
- The blow of the lantern itself when it is thrown is in the paper sums only. The in-game count set people alight where they stood.

## Step 6: factions and reputation

Step 6 gives the player a standing with three groups, on top of what each person personally remembers. These choices were made by Matt on Dec 19 with question cards.

### What reputation is

- **Three groups keep a standing.** The Harbor Council, the Cult of the Greater Good, and the townsfolk of Goodhaven. The drifter and the creatures keep none and react only to what they see.
- **Standing plus personal memory.** Each group has one standing. Each person also keeps what they personally saw and remember, which step 5 already built. How a person treats the player is the two together.
- **The step 5 rule becomes a standing drop.** A crime that a witness has told now lowers standing with the victim’s group and with the townsfolk, in place of the all-or-nothing 3 and 7 days of being shunned. The people who saw it remember it longer than the town does.
- **Who belongs where.** Odessa is Council and Faye is Cult. Lottie, Amos, Junie and Eli are townsfolk, and their personal views on the Cult come from the Story tab.
- **The six get looks of their own.** Each named person gets one fixed look made from parts that already exist (outfit, head, hair, hat and accessories), and no background townsperson is given the same combination, so they are easy to find. New art for them waits until the art hold ends at step 9.

### What moves standing

- **Work and favors.** Finishing a job or a favor for a group raises standing with it. Quitting or failing one lowers it a little. The crate job is the first: a full shift raises townsfolk standing.
- **Theft.** Things of value have an owner: goods on a stall, money, weapons, tools, and anything in a private room. Cups, bottles and other junk are free to take anywhere. Taking an owned thing, if someone sees, lowers standing with the owner’s group and the owner remembers it personally. A theft nobody saw has no consequence in step 6.
- **Trespassing.** Private rooms are off limits to the player: the bedrooms upstairs in the pub, the store’s back room and the two-story house. Being caught in one lowers standing a little with the owner’s group, and the owner tells the player to leave first.
- **Witnessed crimes.** Assault and killing lower standing as described above.
- **Firing a gun in town.** It’s a small crime that lowers townsfolk standing if someone sees.
- **Conversation choices.** The data can already raise or lower standing from a reply, but nothing uses it until dialogue arrives in step 8.

### What standing changes

- **Greetings.** People greet the player warmly, neutrally or coldly, depending on their group’s standing and what they personally remember.
- **Refusals.** At the low end, people refuse to talk. Junie still refuses work to anyone she personally saw commit a crime, as in step 5.
- **A drawn gun scares people.** Nearby people back away and complain, but it isn’t a crime.
- **Guards, fines and jail wait for phase 4.** The test town has no guards, so in step 6 a bad name costs goodwill and work.

* **Prices wait for phase 4.** Nothing is bought or sold yet. Step 6 keeps standing where phase 4’s trading and haggling can read it.

### Council against Cult

The two pull against each other only on actions marked that way. Helping the Cult costs a little with the Council, and helping the Council costs a little with the Cult. Ordinary work, theft and crimes don’t move the other side.

### Forgiving

Group standing creeps back toward neutral over game days. What a person saw stays with them: someone who watched the player kill never forgets it, and someone who saw a theft or an assault remembers it much longer than the town does.

### Seeing your standing

- **On the sheet.** Each of the three groups shows a word on the Tab sheet: Trusted, Liked, Neutral, Wary or Hated. There are no numbers.
- **When it changes.** A short note appears, such as “The Council thinks less of you.”
- **How people act.** Greetings and refusals carry the rest. The handbook styling of the sheet comes with step 8.

### The content that proves it

- **The Cult’s favor: hand out pamphlets.** Faye gives the player three pamphlets to hand to three townsfolk by talking to them. It raises Cult standing and lowers Council standing a little. It uses the pamphlets that step 8’s quest is about, so it also leads into that quest.
- **The Council’s favor: take down a Cult banner.** Odessa asks the player to pull down one of the Cult banners already hanging in town. It raises Council standing and lowers Cult standing a little. If Faye sees it, she takes it personally.
- **The theft test: goods on Amos’s stall.** A few small owned items sit on his stall in the square. The goods are out from 7:00 until he carries his crate home at 18:00. Amos is at the store counter for most of that time, so the witnesses are whoever is in the square: Faye at her table, Odessa at the stalls from 13:00, Eli on the bench.
- **The crate job** raises townsfolk standing for a full shift.

**A scripted check** runs with the build’s automated tests. It plays out both favors, a seen and an unseen theft from the stall, being caught in a private room, a fired gun, and standing fading over a few game days. It checks the words on the sheet and the greetings each time.

Until step 8’s dialogue, the favors are offered and finished with the simple talk prompts the crate job already uses.

### Rules filled in on review

Matt settled these on Dec 19 after the design was checked against the game.

- **Day one.** Standing starts at Neutral with all three groups.
- **Breaking things.** Smashing something owned (a lantern, a window, stall goods) is a small offence if seen, and lowers standing a little with the owner’s group. Breaking junk, or anything nobody owns, is free.
- **Killing a group’s member** is the largest drop with that group, on top of the townsfolk drop. A knockout with fists counts as assault.
- **How a person treats the player.** They use whichever is worse: their group’s standing, or what they personally remember.
- **Private rooms.** The pub’s common room is always open, and its unowned bed stays usable. The store’s front is open from 7:00 to 18:00. The store’s back room, the pub’s owned bedrooms and the two-story house are private at all hours. The owner warns the player once, and standing drops if the player stays or comes back.
- **The crate job.** Crates carried during the job are not theft. Walking off with one is.
- **Each favor is offered once.** Faye offers hers at her table, and Odessa offers hers anywhere in her day. Neither is offered by someone who is Wary or worse, or dead. If the giver dies partway, the favor ends with a note and no change in standing.
- **The banner.** It is the Cult banner nearest the square. The player takes it down with the pick-up key and carries it to Odessa. Council standing rises when she has it. Cult standing drops only if Faye or a townsperson sees it taken.
- **The pamphlets.** The player hands one to each of three people. Background townsfolk and Eli take one, Amos takes one politely, and Lottie takes one for the fire. Junie refuses. Odessa refuses and remembers it. Cult standing rises when Faye is told, and Council standing drops a little.
- **Stall goods.** Three small items of value, chosen from items that already exist.
- **Numbers.** How far each action moves standing and how fast it fades are the build’s first guesses, for Matt to tune by play.

### Words for step 6

Greetings are said when the player first looks at someone close by, at most once a game hour each.

**Revised Dec 19:** the favors’ lines were rewritten in the Story tab under “Step 8: everyday conversations”. Where a line there differs from one below, the Story tab’s is the one to use.

| Who | Warm | Neutral | Cold |
| --- | --- | --- | --- |
| Odessa | “There you are. Walk with me a minute.” | “Morning. Watch the tide.” | “I’ve got nothing for you today.” |
| Faye | “My favorite associate! Have a Greater Good day.” | “Welcome! Have you had your guide?” | “I forgive you. I’m sure you had your reasons.” |
| Lottie | “Your stool’s free. I kept it that way.” | “If you’re staying, sit.” | “I count the mugs when you leave.” |
| Amos | “Good to see a friendly face. Come in, come in.” | “Looking’s free.” | “Hands where I can see them, please.” |
| Junie | “Here’s trouble! Grab a crate.” | “You working or watching?” | “Not today. Not you.” |
| Eli | “Sit a while. The nets can wait.” | “Tide’s turning.” | “I’d rather be left alone.” |
| Townsfolk | “Good to have you home.” / “Morning to you!” / “Heard good things.” | “Morning.” / “Watch yourself.” / “Tide’s coming.” | “Keep walking.” / “We know what you did.” / “Not near my door.” |

**Refusing to talk (Hated, or a serious crime remembered):** “I’ve nothing to say to you.”

**A drawn gun:** “Put that away!” / “Not in the square, for pity’s sake.”

**Caught in a private room:** “This isn’t your room. Out.” Then, if the player stays: “I asked you once.”

**Faye’s favor**

- Asking: “Could you do me the tiniest favor? Three guides, three neighbors. People take them so much better from one of their own.”
- Background townsperson: “From you? All right, then.”
- Eli: “Another? I’ll keep it with the first.”
- Amos: “Very kind. I’ll read it tonight.”
- Lottie: “The fire thanks you.”
- Junie: “Hand me that and you’ll be wearing it.”
- Odessa: “You’re carrying her paper now? I’ll remember that.”
- Done: “Three guides placed! I’ve put a star by your name.”

**Odessa’s favor**

- Asking: “See that rag by the square? It went up in the night and nobody voted for it. Bring it to me.”
- Done: “Good. It’ll make a fine net patch.”
- Faye, if she saw: “That banner was hand-stitched. I’m not angry. I’m noting it.”

**Notes on screen:** “The Council thinks better of you.” / “The Council thinks less of you.” The same two for the Cult, and “Goodhaven thinks better of you.” / “Goodhaven thinks less of you.” for the townsfolk.

### In the first build

- Standing with the Council, the Cult and the townsfolk, beside each person’s own memory.
- Owners for things of value and for beds, seen theft, breaking owned things, and the private rooms.
- Standing moved by work and favors, seen theft, trespass, witnessed crimes and a fired gun, with the Council and the Cult pulling against each other on marked actions.
- A drawn gun scaring people.
- Greetings and refusals that follow standing and memory.
- Standing fading slowly, while personal memories of serious crimes stay.
- The five words on the Tab sheet, and a short note when standing changes.
- The two favors, the stall, and the scripted check.
- Fixed looks for the six from existing parts.
- Standing saved with the game, as step 5’s memories already are.

### Later

- **Step 7:** standing in the versioned saves, with old saves converted.
- **Step 8:** conversation choices that move standing, the pamphlets quest’s standing changes, and the handbook look for the sheet.
- **Phase 4:** prices, trading and haggling, jobs offered by standing and pay for jobs, guards, fines, jail and bounties, paying off a bad name, being attacked on sight when Hated, and doors that open or close by standing.
- **Phase 5:** people spreading news of what the player did around town.
- **After the art hold ends at step 9:** new art for the six named people.
- **Later acts:** the Marsh Folk, the Rangers and the Gator Gang.

### Step 6, the first build (Dec 19)

Published on Dec 19 as build `323aeb8`. All 259 automated checks passed, 21 of them new for this step. Everything under “In the first build” is built, and nothing under “Later” is.

**How the build read the design.** These are the places where the design left room. Matt can overrule any of them.

- **The pub’s bedrooms.** Upstairs in the pub is one open room with three beds, so a “bedroom” is the space around Faye’s bed and around Lottie’s. The free bed between them stays open.
- **Which banner.** The only two Cult banners both hang at the square’s corners, so either one counts.
- **Faye can’t see either banner from her chair.** In play it is townsfolk who see one taken, or Faye when she is walking.
- **Small offences count the moment they are seen.** Theft, breaking, trespass and a fired gun need no witness to run and tell. A beating or a killing still does, as in step 5.
- **Carrying isn’t stealing until you walk off.** An owned thing in your hands becomes theft once you have carried it 4 m from where it lay. Into your pack, it is theft at once. The prompt says “steal” for an owned thing.
- **A shot back at the drifter** while he is shooting at you is no offence.
- **Odessa’s own favor comes first.** She asks hers before you can offer her a pamphlet, so nobody has to insult her to get it.
- **Junie gives no work** to someone she remembers anything against, or when Goodhaven hates you.
- **Failing the crate job** means taking it and carrying nothing before the unloading stops. Walking off with a crate means carrying it 14 m off the way to the stall.
- **The stall’s three goods** are a bandage, a box of .38 rounds and an oil lantern.

**The numbers.** These are first guesses, for Matt to tune by play.

| What happens | How far standing moves |
| --- | --- |
| A favor done | +30 with that group, and −8 with the other side when the favor takes a side |
| A full shift of crates | +10 with Goodhaven |
| Work taken and none done | −3 with Goodhaven |
| A killing that is told | −70 with the victim’s group, and −40 with Goodhaven when the victim wasn’t a townsperson |
| A beating that is told | −30 with the victim’s group, and −15 with Goodhaven |
| A theft that is seen | −12 with the owner’s group |
| Breaking an owned thing, seen | −6 with the owner’s group |
| Staying in a private room when told to go | −6 with the owner’s group |
| A gun fired where someone sees | −5 with Goodhaven |
| Each game day | 3 back toward Neutral |

The words change at these points: Liked from +20, Trusted from +60, Wary from −20, Hated from −60. People remember a killing for good, a beating for 20 game days, a theft for 12, and a slight for 3.

**The six’s looks.** Odessa wears the council member’s outfit with a silver bun and glasses. Faye wears the recruiter’s outfit and has auburn hair. Lottie wears the barkeep’s outfit and has black braids. Amos wears the trader’s coat, with grey curls and glasses. Junie wears the harbor hand’s outfit and a grey beanie. Eli wears the fisherman’s coat, with an older face and a navy cap.

**Not tested.** How any of it feels in play, whether the numbers are right, and whether greetings come too often in a crowd. The benchmark ran on the test machine only, so the Chromebook’s numbers are still Matt’s to run.

**Known rough edges.**

- Someone scared by a drawn gun comes back and is scared again while it is out.
- People’s lines are text only until step 8.
- By day in the square a theft is nearly always seen, because anyone in view counts.
- The stall’s bandage is a plain bundle until there is art for it.

**Check on the Chromebook**

- [x] Press Tab: the sheet shows Harbor Council, Cult of the Greater Good and Goodhaven, each Neutral
- [x] Walk up to people in the square: each greets you once, and the six each have their own line
- [x] Find the six by their looks: Odessa, Faye, Lottie, Amos, Junie and Eli
- [x] Talk to Faye at her table, hand out three pamphlets (try Junie and Odessa too), then tell Faye
- [x] Talk to Odessa, pull down a Cult banner at a corner of the square, and bring it to her
- [x] Take something from Amos’s stall with people watching, then again crouched or when the square is empty
- [x] Walk into the two-story house while Odessa or Eli is home and awake, and stay
- [x] Draw the revolver near people, then fire it where someone can see
- [x] Wait a few game days and watch a word on the sheet drift back
- [x] Run the benchmark and paste it; the frame counter should stay at 30 in the square

**Checked by Matt on Dec 19.** He went through every point on the Chromebook and found them in working order, then ran the benchmark (v9) on the step 6 build.

| Measure | Result on the Chromebook, Dec 19 |
| --- | --- |
| Every steady-30 step | 100% of frames on the 33 ms beat: 50 people, 100 people, 50 at night, the gunfight, and the fire and breakage step |
| 50 people, steady 30 | The game’s own work is 12.3 ms of 24 (13.2 before step 6). The graphics chip takes 12.4 ms of 22 |
| Fire and breakage step, its first run on the Chromebook | Work 11.0 ms of 24, graphics chip 14.6 ms of 22 |
| Gunfight | Work 15.1 ms of 24, graphics chip 13.2 ms of 22 |
| Sending the picture to the graphics chip | 9.5 ms of 11, with the slowest frames at 11.5. This is the line to keep watching |
| Loading | The pub 272 ms, the store 117, the house 82, the town 751 |

Step 6 cost nothing that can be measured. The processor slowed to 43% of full speed during the run, so the uncapped steps look worse than they are.

### Matt’s notes, Dec 19: sneaking, people who are shot, and how fire looks

Sent after he checked step 6, with: “If there is a phase in the plan to improve that kind of stuff we can leave it for then.” The notes on sneaking and on people who are shot are filed under the phase they fit, and nothing is built from them until he says.

**Sneaking (phase 4, with stealth, crime and law).** His notes, in his words:

- “When in the shadows it’s harder to spot you.”
- “If walking under a light it’s easier to spot you.”
- “If you bump into things in someone’s house they are more likely to notice you and wake up, which can give you a skill check. If you have high enough speech you may be able to talk them out of calling a guard. If you fail the check they call the guards”
- “There is also a chance you can the person off and they’ll ignore that you trespassed or stole.” A word is missing before “the person off”. Matt’s card (Dec 19): “Pay them off”.
- “The higher your sneak skill the slower it is for people to notice that you’re there. You still have to watch out in people’s houses and stuff but it decreases the likelihood that they notice you or wake up.”

| Note | What the game does today | What the note adds | What it waits for |
| --- | --- | --- | --- |
| Shadow and light | One light level for a whole place, set by the hour (day, dusk, night), with a share for indoors | The light where you stand: harder to see in shadow, easier under a lamp | Nothing. Lamps are already in the game |
| Bumping into things | People who are awake hear a thing knocked over. A sleeper notices nothing | A knock near a sleeper can wake them, the louder the likelier | Nothing |
| Talking your way out | The owner of a room warns you once, then it counts against your standing | Caught, you get a Speech check: pass and they let it go, fail and they call the guards | Conversation choices (step 8) and guards (phase 4) |
| Paying them off | Nothing | A chance to pay the person to overlook a trespass or a theft | Money to spend (phase 4) |
| Sneak slows noticing | Sneak shortens the distance you are seen at while crouched | Sneak also slows how fast you are noticed, and makes a sleeper less likely to wake | Nothing |

**People who are shot (phase 4, with fuller combat).** “Make it so that some people drop down after being shot screaming in pain.” “Keep it that some people try to run away and get help.” Today someone shot and left alive may be knocked down for a moment, then gets up and fights or runs. This adds a third outcome for some of them: they fall and stay down, crying out. It needs a clip of someone hurt on the ground, and screams, which are Matt’s to pick by ear.

**How fire looks (this one mends work already published).** “The fire animation is still just kind of corny and doesn’t match the game environment well. I don’t need photorealistic but it needs to be believable.” He sent a picture of what he wants in four parts: impact and ignition, the spread, fully engulfed, and how it is put together. What it asks for that the game lacks:

- Flame that wraps the body as one skin and follows the limbs, where the game has separate sheets of flame standing near the body.
- A solid, bright core that is see-through only at the tips.
- A glow on the body itself where the oil burns.
- Dark smoke in chunky, faceted puffs.
- Burning oil on the ground where the lantern broke, with embers rising.
- Three stages that read at a glance: the hit, the spread, engulfed.

### Fire redrawn to Matt’s picture (Dec 19, D-094)

Built the same day, from his picture, and published as d08ad2b (268 checks passed, none failed). The rules of fire are untouched: only how it is drawn changed. The same build carries the fire-damage table behind its switch, and a fix to step 6: a gunshot fired in front of people who were sitting or at work was sometimes counted as “Nobody saw”.

**What it is now**

- **Tongues of flame.** Each flame is a small solid pointed shape that stands on its foot, twists and throws its tip about. It is painted in four hard-edged colours (a pale heart, yellow, orange, a red edge), solid at the heart and thin at the tip. On the ground they stand in the oil. On a person they stand along the trunk, head, arms and legs, bigger as the fire takes hold, and lean back from the way someone runs.
- **A skin of fire.** The person’s own body is drawn once more over itself, pushed out a little and drawn up into points, wherever the fire has reached. It follows every limb, and gives someone burning an outline of fire.
- **Embers under it.** Once most of a body burns it glows a dull red, so what shows through the tears in the fire is not black.
- **Smoke** in dark lumps with flat sides, rising and thinning away.
- **Burning oil** on the ground: a pool the shape of a splash, with drops thrown out round it.
- **A flash** where a fire catches, with sparks thrown out.

**Also mended.** The flames used to stand where the body had been one frame earlier, so someone who threw themselves down left their flames behind for a moment. They now stay on the body.

**What it costs, on the test machine** (the benchmark’s fire scene: three fires, three bodies burning, one person alight, 50 people)

|  | Old fire | New fire |
| --- | --- | --- |
| Frames a second | 5.1 | 5.4 to 6.0 |
| Pieces of fire drawn | 155 | 396 |
| Draws | 212 | 218 to 234 |

The test machine has no graphics chip, so this says only that the new fire is no heavier there. It says nothing certain about the Chromebook. The benchmark is now v10: its fire step is the same step with the new fire, so its figures are not to be set beside v9’s.

**Readings Claude took, Matt’s to overrule**

- At the last stage the figure is fire all over with tears in it, as in the picture, not a body with flames on it.
- The body glows only once most of it burns. Glowing from the start made unburned legs look bare.
- A pack on someone’s back is not covered by the skin of fire and shows as a dark box among the flames.

**Not tested**

- How it moves. Only stills could be looked at.
- How it looks and runs on the Chromebook.

**For Matt to check by playing**

- [ ] Throw a lantern at the ground: a flash, a pool of burning oil, flames standing in it, smoke above.
- [ ] Throw one at a person: the flash is where it lands, and the fire climbs over them from there.
- [ ] Watch them run and roll: the flames stay on the body and trail behind.
- [ ] Let one burn to the end: fire all over them, and the body burns on where it falls.
- [ ] Look at a fire at night.
- [ ] Notice whether the game pauses the first time a fire starts.
- [x] Run the benchmark (it will say v10) on the Chromebook and paste it.

**Matt’s cards after the build (Dec 19)**

- **Next:** “Wait for my fire notes”. Nothing more is built until he has played the new fire and sent notes.
- **The fire-damage table:** “I’ll try it from the menu first”. It stays off. He turns on “Fire damage table (testing)” himself and says what he thinks.
- **A molotov:** “Later, with crafting”. Its row in the table waits until there is a way to make or buy one.
- **The missing word in his sneak note:** “Pay them off”.

**Matt’s benchmark v10 on the Chromebook (Dec 19, 12:46)**

This run had “Real shadows” on. Every run since Dec 17 had them off, the v9 run that morning included. Shadows draw the scene a second time, so every step slowed, and this run measures shadows more than it measures the new fire.

|  | v9, shadows off | v10, shadows on |
| --- | --- | --- |
| 50 people, steady 30: draws | 267 | 396 |
| 50 people: sending the picture (budget 11 ms) | 9.5 ms | 13.3 ms, over |
| 50 people: graphics chip (budget 22 ms) | 12.4 ms | 17.9 ms |
| Gunfight: graphics chip | 13.2 ms | 23.9 ms |
| Gunfight: frames late | 0% | 29% |
| Fire: graphics chip | 14.6 ms | 24.2 ms |
| Fire: frames late | 0% | 13% |

What it does say about the fire:

- The gunfight has no new fire in it and slowed more than the fire step did. Within each run the fire step sits about level with the gunfight on the graphics chip (14.6 against 13.2 before, 24.2 against 23.9 now). That suggests the new fire costs about what the old one did. It is a suggestion, not a measurement.
- Laying out the fire each frame costs 0.8 ms of the game’s own work, for 405 pieces and 4 skins of fire. It was 0.3 ms for 158 sheets, with the processor running faster.
- The game did not turn shadows on. The new menu switch does not touch them, and a reset would turn them off. They were changed in the menu.

To settle it: the same benchmark with “Real shadows” off. And a finding on the side: with shadows on, the Chromebook does not hold a steady 30 in a gunfight or a fire.

**Settled: the same benchmark with shadows off (Dec 19, 13:01)**

The new fire holds a steady 30 on the Chromebook at its limit: 100% of frames on the beat, none late, worst frame 34 ms. The processor was running at the same speed in both runs (yardstick 11.6 ms then, 11.3 now), so these compare like for like.

| The fire step (3 fires, 4 people alight, 50 people) | v9, old fire | v10, new fire | Budget |
| --- | --- | --- | --- |
| Pieces of fire drawn | 158 sheets | 405 pieces and 4 skins of fire |  |
| Graphics chip | 14.6 ms | 14.5 ms | 22 |
| The game’s own work | 11.0 ms | 12.2 ms | 24 |
| Of it, sending the picture | 7.4 ms | 8.5 ms | 11 |
| Of it, laying out the fire | 0.3 ms | 0.6 ms |  |
| Draws | 162 | 175 |  |
| Frames late | 0% | 0% |  |

So the new fire costs about 1.2 ms more of the game’s own work a frame at its worst, and nothing more on the graphics chip. Both have room to spare.

Nothing else moved beyond what one run differs from the next. Every steady-30 step is 100% on the beat (50 people, 100 people, night, the gunfight, the fire). With 50 people, sending the picture is 10.4 ms of its 11, which is still the line with least room (10.0 and 10.1 in the two v8 runs, 9.5 in v9). The town loaded in 1,080 ms; earlier runs ranged from 602 to 1,030, so that is one to watch and not yet a finding.

**Matt on the look, after playing (Dec 19, 13:05)**

“We will just leave the fire for now, I think maybe you need to be able to see through it a little more. We can edit it more in a later step.”

- **The fire stays as it is for now.**
- **Saved for phase 2 (the slice test), with the fixes found by playing:** make the fire easier to see through. His card: “Phase 2, play-test fixes”. It is a small change, to how solid the skin of fire and the tongues of flame are, and any other fire notes from play go in the same pass.
- **Next:** step 7, standing in saves. His card: “I have a prompt for step 7 before starting.” He sent it the same day, and step 7 is built (see Step 7 as built).

## Step 7: save and load

Step 7 turns the game’s single save into named saves, a quicksave and rotating autosaves, with export and import to a file. Matt made these choices on Dec 19 with question cards.

- **Saves kept.** As many named manual saves as the player likes, one quicksave, and the last three autosaves in rotation.
- **Autosaves.** At doors and on sleeping, behind the loading screen or a fade, as the brief says.
- **What the world remembers.** Items the player dropped or moved, broken things, who is dead, standing, memories, the clock and the player’s character all stay as they were left. Blood and bodies still clear when the player leaves a place.
- **Broken things come back over time.** Plates, lanterns, windows and the like are replaced after a few game days, while the player is away from the place, as if their owner had replaced them. Three game days is the first guess, for Matt to tune.
- **Dying.** Death loads the last save. A knockout in a fistfight still has the player come to where they fell.
- **When saving is blocked.** While anyone hostile is attacking or hunting the player, and for a few seconds after. It is allowed everywhere else, including in a conversation.
- **Old saves.** Every save carries a version and is converted on loading, never thrown away. Matt’s current save has to load in the new build.
- **File backup.** Any save can be exported to a file and imported again.

**Details for the build** (Claude’s recommendations, for Matt to overrule):

- **Quicksave keys.** Not F5, which reloads the page in a browser, and a Chromebook has no labelled F keys. Use keys the Chromebook has, with a controller button too.
- **Ask the browser to keep the saves.** Chrome can clear a site’s storage when the disk runs low, which a 4 GB Chromebook may do. The game asks for persistent storage, and says so plainly if the browser refuses.
- **Save when the tab is hidden or closed.** A browser can close without warning, so an autosave is made when the tab loses focus, if saving isn’t blocked.
- **Saves belong to one browser on one device.** Export and import are how a save moves between the Chromebook and another computer, and how saves survive if the game’s address ever changes.
- **Settings stay with the device, not the save.** Graphics settings and the sound test room’s choices don’t change when a save is loaded.
- **New game.** Starting a new game keeps the existing saves. Each save shows its name, the character, the place, the game day and when it was made.
- **The step’s test.** With no quest until step 8, the check is: save partway through one of step 6’s favors, load, and finish it. It also loads a save from before step 7.

**Later:** the handbook look for the save screen comes with step 8. Bodies that stay, and stolen goods being marked in a save, come with phase 4.

### Step 7 as built (Dec 19, D-095)

Published on Dec 19 as build `de318ab`. All 283 automated checks passed, 15 of them new for this step. Every choice above is built, and nothing under “Later” is.

**How it works in play.**

- **Save and load** is a button in the menu. It lists every save, newest first, with its name, whose game it is, the place, the game day and hour, and when it was made. Each has Load, Export and Delete, and your own named saves have Save over. Loading, saving over and deleting each ask twice.
- **A named save** is made from the box at the top of that screen. The box is filled in with the place, day and hour, and you can type any name.
- **P quicksaves.** Pressing L twice within three seconds loads the quicksave; the first press says what will be lost. On a controller the View button quicksaves, and loading is from the menu.
- **The game saves itself** at a door, on sleeping, and when the tab is hidden or closed. It keeps the last three of these. It no longer saves every 30 seconds or after waiting.
- **Saving is refused** while someone is fighting you, an animal is at you, or the drifter has his gun out or is following you, and for five seconds after. The message is “You can’t save while someone is after you.”
- **Dying** shows “You died.”, what killed you and the name of the save, then loads your last save. That is the one you last saved or loaded, whatever kind it is. Opening the game again starts from the same one.
- **A knockout** by a person’s fists is not a death. You come to where you fell with 30% of your health, in the same place.
- **Loading** takes about half a second on the test machine and doesn’t restart the page.
- **Broken things** are back when you next come into a place, once three game days have passed since they broke. Things you took are not replaced.
- **Export** writes a save out as a file named `wasteland-` and the save’s name. **Import** reads one in and adds it as a new named save, never over another.
- **Your game from before this step** is kept as a named save called “Your game before named saves”, and it is the one the game opens with the first time.
- **New game** is a menu button that asks twice. It opens the character creator and keeps every save.
- **Settings** stay with the device. Loading a save doesn’t change the graphics settings, the sound choices, or the last benchmark.
- **The browser’s promise.** The bottom of the save screen says whether the browser has promised to keep the saves when the disk runs low.

**How the build read the design.** These are the places where the design left room. Matt can overrule any of them.

- **The keys** are P and L, and the View button on a controller. F5 reloads the page, so it isn’t used.
- **What kills and what knocks out.** Only a person’s bare fists knock you out. A dog’s bite, any weapon, a gun and fire kill. Standing in fire used to leave you at no health with nothing following; it is a death now.
- **“The last save”** is the one last written or loaded, not the newest by the clock. If you load an older save and play on, dying takes you back to that one and not to a later save from the game you left.
- **“A few seconds after”** is five seconds.
- **Leaving the tab twice within two minutes** writes one autosave, not two, so flicking between tabs doesn’t push the door saves out of the three.
- **Everything breakable that belonged to a place comes back**, whoever owned it.
- **Saves stay in the browser’s own small store.** A save written as the tab closes has to be written at once, and that store does it. A save is a few thousand characters, of about five million allowed.
- **Three things are still forgotten** when you leave a place or load: a knocked-out person, a hurt or dead dog, and a fight under way. The step 5 notes said saving them belonged with step 7, but they weren’t among this step’s choices, so they were asked of Matt as a card. His answer: phase 4, with bodies that stay.

**Not tested.** How saving and loading feel in play. The file leaving the Chromebook and coming back through Chrome’s own download and file picker. What Chrome on the Chromebook answers about keeping the saves (the test browser had not promised). The View button on a real controller. Matt’s own save from before this step (the check uses one made here with the same build). Saving and loading make no sound.

**Check on the Chromebook**

- [ ] Open the game: the menu says “Save found” and your game is as you left it
- [ ] Menu, Save and load: your old game is listed as “Your game before named saves”
- [ ] Save under a name, walk off and drop something, then load that save: you are back and the thing isn’t dropped
- [ ] Press P somewhere calm, move, then press L twice: you are back where you quicksaved
- [ ] On the controller, press the View button: it quicksaves
- [ ] Go through a door and sleep: each adds an autosave, and the list never holds more than three
- [ ] Get in a fight and press P: it refuses, then works about five seconds after the fight is over
- [ ] Let the dog kill you: “You died.”, then your last save loads
- [ ] Load an older save, play a minute without saving, and die: you come back to that older save
- [ ] Lose a fistfight with a townsperson: you come to where you fell, not at the pub
- [ ] Export a save, delete it, then import the file: it is back in the list and loads
- [ ] Change a graphics setting, then load an older save: the setting stays as you set it
- [ ] Break a mug in the pub, stay away three game days, come back: it has been replaced
- [ ] Close the tab while playing, open the game again: you are where you were
- [ ] Menu, New game, click twice: the creator opens and your saves are still listed
- [x] Read the last line of the save screen and tell Claude what the browser promised

**Matt’s cards after the build (Dec 19).**

- **What kills and what knocks out:** “Keep it as built”. Only a person’s bare fists knock you out; a dog’s bite, weapons, guns and fire kill.
- **The knocked-out person, the hurt or dead dog and a fight under way:** “Phase 4, with bodies”. They stay forgotten until then.
- **The fire-damage table:** “Phase 2, with the look fix”. It stays off until that pass.
- **Next:** “Wait for my notes”. Nothing more is built until Matt has played step 7.

**Matt after playing (Dec 19).** “Everything seems to work as it should.” He isn’t worried about saving making a sound yet. He finds the pause menu “kind of a jumble” and is fine with that for now, since step 8 reorganizes it with the one look for every menu.

- **The browser’s promise on the Chromebook:** it has promised to keep the saves (Matt’s card, Dec 19). Export is still the only way to move a save to another computer.
- **Next:** “I’ll send a step 8 prompt”. Step 8 isn’t started until he sends it.
- The other points on the checklist above are Matt’s to tick.

## Step 8: quests and dialogue

**Writing for step 8: all final (Matt’s sign-off, Dec 19).** Three scripts in the Story tab are marked final and can go into the game as written:

- “Step 8: everyday conversations (final)”: the crate job, the two favors, talking with the six, and background townsfolk.
- “The conversations (final)” under “Phase 1: the pamphlets quest.”
- “Step 8: the handbook’s words (final)”: tabs, assignment sheets, notice slips and the visitor map’s place names. Its four rules apply to any handbook text added later.

Where the handbook’s words give a time, a price or a place, they were checked against the game on Dec 19 (2 Betties a crate, 20 crates a shift, Junie’s hours, Faye packing up at 7 pm, Lottie’s empties at 11:30 pm, the banner at the corner of the square). Times are written as “7 pm”; if the game’s clock shows them another way, match the clock.

**Menu art ready (Matt, Dec 19).** Matt made these with Gemini from the Story chat’s prompts, and the Story chat checked them. None has any lettering, so the game draws all text. They are extras: step 8 still builds the handbook from type, colour and layout first, and art stays on hold until step 9. **In the repo since Dec 19 (commit dfa2328), at Matt’s request:** the source files are in `art/menu/` (handbook-cover, page-fancy, page-plain, tab-pictures, you-woman, stamps, betty-poses) and listed in `docs/ASSETS.md`. Nothing is wired into the game yet; the sheets still need cutting out and shrinking. The stamps sheet is the second version, with the green tick, red cross and fish-scale seal.

| Piece | What it is for |
| --- | --- |
| Handbook cover | The handbook’s front: green cloth, brass corners, Betty in a gold emblem. Clear bands above and below the emblem for the title |
| Fancy page | Cream paper with a green and gold border and small corner pictures. For the cover page and assignment sheets |
| Plain page | The same paper with only the border lines. For busy pages such as the pack list |
| Seven tab pictures | Backpack (Pack), worker in a cap (You), clipboard (Assignments), handshake (Standing), folded map (Map), filing cabinet (Saves), coffee cup (Settings and pause) |
| Woman worker | A second “You” picture, to show when the player’s character is a woman |
| Six stamps and seals | Star, empty rectangle, green tick, red cross, fish-scale seal, wheat-sheaf seal. For finished assignments and notice slips |
| Four Betty poses | Waving, thumbs up, finger to lips, pointing. For asides and empty pages |

Still to make: the visitor map. It has to match the town as built, so it waits for a top-down screenshot of the town, and the Story chat writes its prompt then.

Not checked: how these read at menu size on the Chromebook. The Betty poses and stamps have fine detail that may blur when small.

Step 8 builds conversations, the quest log, the handbook interface and the pamphlets quest. Matt made these choices on Dec 19 with question cards. The quest itself is written in the Story tab under “Phase 1: the pamphlets quest”.

### Conversations

- **Time stops.** The clock and everyone else pause while a conversation is open.
- **The camera turns and leans in a little.** The view turns to face the person and narrows slightly, and stays first person.
- **Full written replies,** as decided in the brief.
- **Skill checks show a word.** A reply is marked with its skill and its odds, such as \[Speech: Likely\], Even, Unlikely or Slim. The roll is set when the conversation starts.
- **What sets the odds.** The Speech skill and the Charm attribute, with the person’s standing and personal memory pushing them up or down. Having read a pamphlet lifts the marked reply by one word.
- **Leaving.** A reply to walk away is always there. A few moments note that the player left.
- **Standing moves from replies,** using what step 6 built.

* **Existing lines move over.** The crate job and step 6’s two favors become proper conversations with replies to pick, in place of their simple prompts. Greetings stay as short spoken lines. Every line people say, old and new, is kept in the data files so wording can change without touching code.

### The quest log

- **Handbook task sheets.** Each quest is an “assignment” page in cheerful company language, with what the player knows so far in plain words underneath.
- **The goal and what’s been learned.** The log gives the goal and adds facts as the player finds them, such as when Faye packs up. It never lists the ways through.
- **Notices.** A small handbook slip slides in at the corner for a new assignment, a change or a finish. It is the same slip step 6 uses for standing.

### The handbook look

- **Built from type, colour and layout.** Cream paper, company green and red, friendly old lettering, stamps and ruled lines drawn in code. No new pictures while the art hold is on. Betty and other art join after step 9.
- **One shared style.** The pause menu, the pack and sheet, the health bar, the character creator’s panel, the save screen, waiting and sleeping, the quest log and conversations all move onto it, with controller support built in.

### The interface, screen by screen

Matt made these choices on Dec 19 with question cards.

**The handbook**

- **One handbook with tabbed sections.** Tab opens it, with page tabs along the edge: Pack, You, Assignments, Standing and Map. Pausing and saves are its last pages.
- **The voice.** Headings and small asides are cheerful company-speak, such as “Your Belongings!” The facts the player needs are always in plain words underneath.
- **The pack is a sorted list with groups.** Weapons, Clothing, Food and medicine, Junk and Notes. Each line shows weight and worth, with a description of the selected item at the side. Item pictures join after the art hold.
- **The map is a company visitor map.** Goodhaven drawn as a cheerful Greater Good tourist map, made in code from the town’s real layout, with named places, the player’s position, and marks added as the player finds things.
- **Text is large by default,** sized to read comfortably on the Chromebook, with small, medium and large in the menu. Interface text is drawn at full sharpness even when the 3D view is at 75%.

**The play screen**

- **Light, and it fades when idle.** The compass sits at the top, health and stamina in a corner, and ammo shows when a gun is out. Bars fade away when they are full and nothing is happening.
- **Plain and quiet, but well made.** Thin, clean bars and small text that match the world, so the town stays the focus. Matt: even plain and quiet, they need to look nice. They take their colours from the world’s own worn brass, cream and sea green, as on the Betty coin. The cream paper and stamps are for the menus.
- **Pointing at things.** A small line near the crosshair gives the name and the action, such as “Mug: E take, hold E carry.” An owned thing shows “Steal” in red, so theft is never an accident.

### The pamphlets quest, matched to what is built

The quest was written before steps 4 to 6 were built. Where the two differ, the game as built wins, and the quest is read this way.

- **Routines.** The six people’s days in the game are the ones to use. They differ from the Story tab in small ways, such as where Faye drinks her tea.
- **Pay.** A day’s pay is 40 Betties, as the crate job pays. Full pay is 40 and half pay is 20.
- **Background townsfolk are witnesses too.** They are out from about 5:45 until between 18:30 and 21:00. One who sees the box taken tells, and the town knows, the same as if Lottie had seen. The fully safe hours are 23:45 to 5:45.
- **Standing.** The quest’s “up”, “down” and “a little” use step 6’s standing. A seen theft of the box also lowers townsfolk standing a little, as any seen theft does. Eli tells nobody, so his seeing it changes only his own memory.
- **The box is Faye’s.** It counts as a thing of value, so taking it is theft under step 6’s rules.
- **Killing and knockouts.** Fists knock out and weapons kill, so “if someone dies” applies to weapon and fire deaths. Someone knocked out can’t witness until they come round.
- **The step 6 favors.** If the player handed out pamphlets for Faye, Odessa opens with “You carried her paper. Now carry it the other way.” If the player took down the banner, she opens warmly, and Faye is on her guard: her asking check is one word harder.
- **Who offers.** Odessa doesn’t give the quest to a player she is Wary of or worse.

### Also in step 8

- The compass, showing quest markers and undiscovered places but no enemies.
- The two sneaking additions and mouths that move while people talk, from “Notes for step 8”.
- The step’s test: save partway through the pamphlets quest, load, and finish it each of the three ways.

### Later

- **After step 9:** handbook pictures, and new art for the six.
- **Phase 4:** bartering in conversation, bribes and threats, the starting background’s lines, and guards called by a failed check.
- **Phase 5:** voiced greetings and real lip sync.

### Step 8, build 1 as built (Dec 19, D-096)

Published on Dec 19 as build `13a7894`. All 310 automated checks passed, 27 of them new for this build. This is the first of two builds: conversations, the quest log, notice slips and the pamphlets quest, with the two sneaking additions and mouths that move. The second build moves the older screens onto the handbook: one handbook with tabs, the pack in groups, the visitor map, the play screen, the compass, text sizes and a controller in menus.

**How it works in play.**

- **Talking.** Look at someone and press E. Time stops, the view turns to their face and narrows a little, and their mouth moves while a line is on screen. Replies are numbered: press 1 to 9, click one, or use the arrows and E. After an answer, “Back” returns to the list. Q or Esc goes back or walks away, and walking away is always the last line.
- **Skill checks.** A reply with a check shows its skill and its odds, such as \[Speech: Likely\]. The roll is made once when the conversation opens.
- **The six** each open with their greeting for how they treat you, then their own subjects from the script. Someone cold answers only the first, shortly. Background townsfolk each have one exchange, always the same one.
- **The crate job and the two favors** are conversations now, with the final script’s words. Each has its sheet in the handbook.
- **Assignments.** Press J. Each piece of work is listed under its plain name with the company’s title and tagline, the goal, and what you know so far. Facts are added as you see or hear them.
- **Slips** slide in at the top right for a new assignment, a fact added, a finish, standing going up or down, a crime seen, a skill rising and the game saving.
- **The pamphlets.** By day a stack sits on Faye’s table, and anyone may take one. Read it from your pack. The box is under the table, and the stack goes into it at night. E on the box steals it into your pack; from the pack, Hold puts it in your hands to throw.
- **Odessa’s job** can be done by asking Faye, by taking the box, or by refusing, as the Story tab wrote it. Every ending pays, moves standing, closes the sheet with its own line, gives each of the six a line of their own, and changes someone’s day.
- **Sneaking.** Crouched, a higher Sneak makes people slower to notice you. Knocking a loose thing while crouched makes a noise that turns a head and can wake a sleeper.

**How the build read the design.** These are the places where the design left room. Matt can overrule any of them.

- **“Shortly.”** A cold person’s short answer is the first sentence or two of the written one.
- **“Good morning.”** Faye says it at any hour, as written.
- **Times on the sheets** are in the clock’s own form, 19:00 and 23:30, as the plan asked.
- **The stack and the box need a square look.** Faye sits just behind them, so they are only offered when you look right at them.
- **The bench by Betty.** Whoever sits there sees the table, whichever way the bench faces. It faces the statue, and the table is out to one side.
- **Favors wait for the quest.** While Odessa’s job is in hand, neither she nor Faye brings up her favor. Faye doesn’t ask hers when she has no pamphlets.
- **Taking the box by day** in front of Faye means she knows at once and says so.
- **With Eli dead,** Odessa’s asking line leaves out the sentence about her brother walking up each morning.
- **The J key** opens Assignments until the handbook has its tabs in build 2.

**The numbers.** These are first guesses, for Matt to tune by play.

| What | Value |
| --- | --- |
| Odds words | Likely from 65%, Even from 45%, Unlikely from 25%, Slim below that |
| What moves the odds | The skill against the check’s difficulty, 3% for each point of Charm over 5, 10% from someone warm, 15% off from someone cold, 10% either way for what they remember of you |
| “One word” easier or harder | 20% |
| Standing: up, up a little | +30, +10 |
| Standing: down, down a little, sharply | −15, −8, −45 |
| Sneak 100, crouched | 2.5 times as long to be noticed |
| A knocked thing | Heard to 7 m; a sleeper lies awake for 25 seconds |
| The mouth | The chin drops up to 12 mm |

**Not built, and why.**

- Overhearing the 18:30 argument, and Faye thanking Odessa in the square after a warning. Neither has written words.
- Odessa greeting you by name after the asking ending.
- Chairs and other fixed furniture as things to bump. Only loose things make the noise.
- Three endings have no words from the Story tab, so they use plain stand-in lines: Faye killed by the player, Faye dead some other way, and Odessa dead with the box given to Eli.

**Fixed on the way.** The pub’s fire was being heard from the middle of the floor, and is now heard from the fireplace.

**Not tested.** How conversations feel and read on the Chromebook. The mouth and the turning view, which were only looked at in stills. Whether the odds feel fair. A controller in a conversation. The quest at the clock’s own pace, since the check sets the hour. No sound was added, so conversations, slips and pages are silent.

**Check on the Chromebook**

- [ ] Look at Faye and press E: time stops, the view turns to her, her mouth moves, and replies are numbered
- [ ] Pick replies with a number key, with the arrows and E, and with a click; Q goes back and then walks away
- [ ] Find a reply marked \[Speech\] or \[Barter\] and try it
- [ ] Talk to each of the six and to two townsfolk: each sounds like themselves
- [ ] Take the crate job from Junie, then tell her “I’m done for today”
- [ ] Press J: the assignment sheets read clearly and facts appear as you find them
- [ ] Watch the slips at the top right when something starts, changes or ends
- [ ] Take a pamphlet from the stack and read it from your pack
- [ ] Take Odessa’s job and ask Faye to put the pamphlets away
- [ ] Load a save from before asking, and take the box at night instead; try it seen and unseen
- [ ] Load again and refuse Odessa; try warning Faye
- [ ] Crouch and knock a mug near someone asleep
- [ ] Run the benchmark and paste it; the frame counter should stay at 30 in the square

### Step 8, build 2 as built (Dec 19, D-097)

Published on Dec 19 as build `76b6005`. All 329 automated checks passed, 19 of them new for this build. This is the second of step 8’s two builds: the older screens moved onto the handbook, the play screen, and the six pieces of writing the Story tab gained on Dec 19 (“Step 8: lines the build found missing (final)”).

**How it works in play.**

- **One handbook.** Tab opens it at Pack. Page tabs run down its left edge: Pack, You, Assignments, Standing, Map, Saves, and Settings and pause. Click a tab, or press 1 to 7. J opens it at Assignments and M at Settings and pause. Tab, Esc or M shuts it.
- **It pauses the game.** While the handbook is open, the clock and everyone in town stand still, as they do in a conversation.
- **The cover.** When the game loads, the handbook lies shut: green cloth, brass corners, the title, and “Property of” with your name. Play opens the game. Its small print ends with the build’s number, so you can see which build your browser has.
- **Pack.** A sorted list in five groups, each line with its weight and worth. The thing you pick is described beside the list, with its buttons: wear, use, read, hold or drop.
- **You and Standing** are pages of their own. Standing shows one plain word for the Council, the Cult and the townsfolk.
- **Map.** The company’s visitor map, drawn from the town as built. Every place carries its company name. What people call it appears under that in handwriting once you’ve been there, or once an assignment names it. A red star is you. A red pennant marks where an open assignment points.
- **Settings and pause** is in order now: Back to the game, then Playing, Sound, Your game, Picture and Testing.
- **The play screen.** A compass at the top with the clock under it. Rings on it are places nearby you haven’t found; a red pennant is an open assignment. Health and stamina are two thin bars at the bottom left that fade when both are full.
- **Pointing.** A small line under the middle of the view names the thing and what E does, such as “Mug: E take, hold E carry.” Anything that is someone’s says Steal in red.
- **Finding places.** The first time you reach a place, a slip says “Found:” with its local name.
- **Text size.** Large unless changed. Small and medium are in Settings.
- **A controller in menus.** The D-pad or left stick moves a red ring, A chooses, B goes back, and LB and RB turn the handbook’s pages. It works in the handbook, waiting and sleeping, and the character creator, which can now suggest a name.

**The six pieces from the Story tab, and how to see each.**

- **Closing lines on Odessa’s sheet** for the three deaths. They show on the Assignments page and the slip when the job ends that way.
- **The 18:30 argument.** Be in Lottie’s near the corner table between 18:30 and 19:30, before you take or refuse Odessa’s job. The six lines show one after another at the bottom of the screen.
- **Faye thanks Odessa.** Warn Faye, then be in the square the next afternoon when Odessa comes to the bench by Betty, about 15:00.
- **Faye forgives Odessa.** Refuse Odessa, wait two evenings for her to take the box, then be in the square the next afternoon. A townsperson has the last word if one is near.
- **Lottie’s warning.** Kill Faye, then be near Lottie’s bar any evening from 17:00.
- **Odessa greets you by name** after the asking ending, one of three lines each time.
- **Cold answers.** Each of the six has their own when they are cold with you.

**How the build read the design.** Matt can overrule any of these.

- **The handbook pauses the game.** Before this build the world carried on behind the menu and the pack.
- **North follows the sun.** The sun rises over the land and sets over the sea, so east is up the street and west is the water. The map keeps the sea at the bottom, as the town is walked, with a rose showing north.
- **Odessa’s by-name greetings** are used when she is neutral or warm. The script says “as long as she isn’t cold.”
- **The argument stops** once the job is taken or refused, and isn’t played if Eli or Faye is dead, since its lines speak of both.
- **A day late, the square scenes are gone.** Each plays only the day after, the first time Odessa passes Faye’s table with you in earshot.
- **The banner’s pointing line** says “pull down (Steal).”
- **The frame counter** shows only its number unless Settings says otherwise.

**Still the build chat’s own words.** The Story chat rewrote the descriptions, the favor closing lines and the names on Dec 19 (D-098, below). Only item worth and the small labels are still the build chat’s.

- What each item is worth, and its one-line description on the Pack page.
- The closing line on each favor’s sheet for when its giver dies.
- Twelve names the creator can suggest.
- Small plain labels such as “Carrying,” “Weight” and “Worth.”

**Written but not used yet.** The script’s notes give Faye two startled sayings (“Oh, sugar beets!” and “Sweet corn alive!”) and Amos an “oh dear.” Amos’s is in the argument. Nothing in the game makes Faye say hers yet.

**Not tested.** How any of it looks or reads on the Chromebook. A real controller: the ring was driven by sent button presses only. Whether large text fits every page on the Chromebook’s screen. The map’s small print at that size. The scenes at the game’s own pace. No sound was added.

**Check on the Chromebook**

- [ ] The game opens on the handbook’s cover, its small print says build `76b6005`, and Play starts it
- [ ] Tab opens the handbook at Pack; people in the street stop moving while it is open
- [ ] Turn through all seven pages with the tabs and with 1 to 7
- [ ] On Pack, pick a few things: each shows a description, a weight and a worth
- [ ] The Map shows the town as you know it, with a red star where you stand
- [ ] Walk somewhere new and watch for a “Found:” slip, then find its handwritten name on the Map
- [ ] The compass turns as you turn; with Junie’s crate job on, its pennant points at the crates
- [ ] Health and stamina bars fade when full and come back when you are hurt or tired
- [ ] Point at a mug, then at something on Amos’s stall: the second says Steal in red
- [ ] Try text size small, medium and large in Settings
- [ ] With the Xbox controller: open the handbook with D-pad down, move the ring, turn pages with LB and RB, change a setting, and wait with D-pad up
- [ ] Be in Lottie’s at 18:30 before taking Odessa’s job, and hear the argument
- [ ] Run the benchmark and paste it

**Matt’s cards after build 2 (Dec 19).**

- **Next:** Matt played it on Dec 19 and found one thing, the view jumping when the game is unpaused. That is fixed, and step 9 started the same evening on his word (Step 9: the phase 1 check, below).
- **The handbook pauses the game:** keep it paused.
- **North:** yes, the sea is west. The compass and the map stay as built.
- **Stand-in words:** the Story chat rewrites three of them: the item descriptions on the Pack page, the two favors’ closing lines for when their giver dies, and the names the character creator suggests. They are in `src/items.js` (each item’s `about`), `src/data/quests.json` (the `over` ending of the two favor sheets) and `src/creator.js` (`SUGGESTED`). The build chat puts the new words in when they are final in the Story tab.

**The rewritten words and the family name (Dec 19, D-098).** Published the same evening as build `cee68af`. All 329 automated checks passed.

- **The Story tab’s words are in, as written:** the 28 item descriptions on the Pack page, the closing line on each favor’s sheet for when its giver dies, and the twelve names the creator suggests. They come from “Step 8 build 2: stand-in words rewritten (final).”
- **The family name is Marlowe.** The creator asks for a first name and shows the whole name under the box as you type. The handbook’s cover, the You page and the Saves page use the whole name. People who greet you by name use the first.
- **Older saves keep the name as it was typed.** A two-word name from before reads as “(both words) Marlowe” until you change it with Change character on Settings and pause.
- **Still the build chat’s own:** what each item is worth in Betties, and small plain labels such as “Carrying,” “Weight” and “Worth.”
- **Seen and left alone:** the Story tab’s act one has the creator also asking which parent died. That is part of the phase 3 story lock and is not built.

**Check on the Chromebook**

- [ ] The cover’s small print says build `cee68af`
- [ ] Settings and pause, Change character: the box is “First name,” and the whole name with Marlowe shows under it
- [ ] Suggest a name offers one of the new names
- [ ] The cover says “Property of:” with your first name and Marlowe
- [ ] On Pack, the descriptions read the way the Story tab has them

## Step 9: the phase 1 check

Started Dec 19 on Matt’s word: “Could we start with that and then move on to step 9?” Nothing new is built in this step. It proves phase 1 is done, by the design brief’s three lines.

**What the plan held for it.** Matt asked the build chat to check the plan for the choices he made with the planning chat. There was no section for step 9: only its row in the table at the top, Matt’s choice that phase 2 is a short pass (Build phases), and the fixes under Parked for phase 2. The build chat went by those, and asked Matt whether anything is missing.

### First, Matt’s note from playing step 8 (D-099)

“The menu feels good the only thing I noticed is that when I unpause the game will either spin around or my player will look down or up, so that needs fixed.”

- **Why.** When the game takes the mouse back, the browser’s first report of movement is the hidden cursor jumping from where it was to the middle of the screen, not the hand. A cursor left to one side turned the view; one left high or low tipped it up or down.
- **The fix.** The first two reports after the game takes the mouse back are let go by, with anything in the moment after, and one report no hand could make is never believed.
- **Not seen on the Chromebook.** The test browser makes no jump of its own, so the check sends the reports a browser would. If the view still moves, which way the handbook was shut (Tab, Esc, the button, B on the controller) is what finds the cause.

### The brief’s three lines

| The design brief says phase 1 is done when | Where it stands |
| --- | --- |
| You can walk the settlement, enter buildings, sit down, talk, fight, finish the quest two ways, save and load | The build plays every one of these on each run, and they pass (build `b83a10f`, 331 checks, none failed). Matt’s own play on the Chromebook is in the list below |
| The three standards pass | They pass. The largest group of idle people is 1 (the limit is three). Each of the six was followed through a full day: all 53 steps reached in time at a real, named spot, and no two of them at one spot. The build refuses any conversation, assignment sheet or scene that names a person, place, thing, fact or ending the game does not have |
| A Chromebook benchmark run holds a steady 30 with every part inside its time budget | Matt’s to run. The benchmark could not answer this before (below) |

### Benchmark v11 (D-100)

- **A figure for every row of the time budget.** The old report had seven lines and said factions and quests were “not built yet”. Senses, combat, standing and quests are now timed on their own, so the report has every row of the brief’s table.
- **Play is timed too.** In the benchmark nobody is playing: nobody is watched for theft, no assignment is followed, nothing is pointed at and the compass does not turn. So the game now times itself all the while it is played, and the report sets the play before the run (up to the last minute or two) against the same budget, under “Per system in play”. Paused time is not counted.
- **It answers the brief’s line itself.** The report ends with “Phase 1 check”: whether 50 people held a steady 30, and whether every part was inside its budget in the benchmark and in play, naming any that was over.
- **A reading, Matt’s to overrule.** “Held” is taken as 98% or more of frames on the beat. The brief gives no figure, and every run of Matt’s so far has been 100%.
- **Still not built:** loading what is near in small slices, which waits until the map grows (Matt, Dec 16).
- **Not verified:** any figure on the Chromebook. On the build chat’s test machine every frame is late, so its own report says “NOT HELD”; only that the report is made correctly was checked.

### Matt’s part, on the Chromebook

- [ ] Reload once, and see that the cover’s small print says build b83a10f.
- [ ] Shut the handbook with the cursor left far to one side, then with it left high and low: with Tab, with Esc, with the button, and with B on the controller. The view stays where it was.
- [ ] Finish the pamphlets quest one way, then load a save from before and finish it another way.
- [ ] Play for two minutes or more in the square with an assignment open, then run the benchmark from Settings and pause, and paste it in the build chat. Its last lines are the “Phase 1 check”.
- [ ] Anything on the step 8 list (Step 8, build 2 as built) not looked at yet: large text on every page, the controller’s ring, the 18:30 argument.

### Matt’s first run of benchmark v11 (D-101)

Matt’s run of Dec 19 held a steady 30 (100% of frames on the beat), with every part inside its budget in the benchmark. In 81 seconds of play two parts were over, so phase 1 was not yet done. His run is in the repo, `docs/bench/2026-12-19-chromebook-v11.txt`.

| Part, in play | Budget | Matt’s run | What was done |
| --- | --- | --- | --- |
| Physics and movement | 1.5 ms | 2.3 ms | Sound and the player’s own body were being counted here. The brief gives them rows of their own (Sound, Animation), and now they are timed there. Standing still, the physics engine is asked where you are one frame in six instead of every frame. People’s, the dog’s and your solid bodies are moved in the physics world only when they have moved |
| Interface and compass | 0.7 ms | 1.0 ms | The frame counter no longer sorts 2,400 frame times four times a second. The pointing line is written only when it changes. The compass no longer makes the page lay itself out every other frame |
| Sound | 0.5 ms | not timed before | Now a row of its own, as in the brief. The air’s mix is worked out four times a second, and the loops and music are eased ten times a second |

- **The results screen.** With the results up, the game took the mouse straight back, so the view turned behind them and there was no cursor to scroll with. The mouse now stays free while they are up.
- **The menu art** is in the repo (`art/menu/`) and goes into the game in phase 2, once step 9 passes.
- **Still Matt’s:** a second run of benchmark v11 after a couple of minutes of play, the same way as before. Phase 1 is done when its “Phase 1 check” says every part is inside its budget.
- **Published** as build `fb16288`, with 332 checks and none failed. The cover’s small print shows that number.

**Matt’s second run (Dec 20, D-102).** The fixes all work on the Chromebook. The steady 30 held again. Play was not timed: only 66 frames of play came before the run, and the report needs 300. Sending the picture came in at 11.2 ms of 11, against 10.3 on the first run. Nothing in D-101 touched drawing, and the processor slowed during this run. Matt’s choice: run again after two minutes or more of play in the square. If sending the picture is over again, the build chat trims the drawing work. The run is in the repo, `docs/bench/2026-12-20-chromebook-v11-run2.txt`.

**Matt’s third run (Dec 20, D-103).** After 80 seconds of play, every part was inside its budget in play: physics and movement 1.0 ms of 1.5, the interface 0.3 of 0.7, sound 0.2 of 0.5. The steady 30 held. Sending the picture was just over in the benchmark, at 11.0 ms of 11. As Matt chose, the build chat cut drawing work:

- Each hanging street lantern took 13 draws (chain links, handle and lamp parts, each separately). Now it takes 2, and it still swings.
- A revolver lying about took 8 draws. Now it takes 3. An ammo box’s two rounds are one draw.
- Over the town from above, about 300 draws are now about 255. People’s heads are left as they are, for the mouth shapes.
- **Published** as build `ffeaf71`, with 332 checks and none failed.
- **Still Matt’s:** a fourth run after two minutes or more of play. Phase 1 is done when its “Phase 1 check” says every part is inside its budget. The run is in the repo, `docs/bench/2026-12-20-chromebook-v11-run3.txt`.

### Phase 1 is done (Dec 20, D-104)

Matt’s fourth run of benchmark v11, on build `ffeaf71`, answered the brief’s line: a steady 30 with 50 people held (100% of frames on the beat), and every part was inside its budget in the benchmark and in 81 seconds of play. The run is in the repo, `docs/bench/2026-12-20-chromebook-v11-run4.txt`.

| Part | Budget | In the benchmark | In play |
| --- | --- | --- | --- |
| Sending the picture to the graphics chip | 11 ms | 10.8 ms | 6.6 ms |
| Physics and movement | 1.5 ms | 0.6 ms | 1.2 ms |
| Animation | 1.5 ms | 0.8 ms | 1.1 ms |
| Interface and compass | 0.7 ms | 0.1 ms | 0.3 ms |
| Sound | 0.5 ms | 0.2 ms | 0.2 ms |
| The game’s own work in all | 24 ms | 14.0 ms | 10.7 ms |
| Graphics chip | 22 ms | 12.5 ms | timed only in the benchmark |

- **Thin margin on drawing.** Sending the picture is 10.8 ms of 11 in the 50-person step, and 11.2 in the gunfight step (the gunfight is not part of the brief’s line). New things drawn in phase 2 and later should keep draws down, and a later benchmark should watch this line.
- **The art hold ends.** Matt’s menu art is in the repo (`art/menu/`) and goes into the game in phase 2, cut and shrunk into `public/assets/ui/`.
- **Phase 2 starts:** the short pass, with the fixes under Parked for phase 2, in a new build chat (Build phases, “When to start a new chat”). Opus at medium thinking, high for the body-fall stopgap, climbing out of the water and the ladder.
- **The Plan tab’s split by phase** (Build phases, “To do after step 9 is published”) can go ahead now. It is the Story chat’s job.

### When it passes

- **The art hold ends.** Matt’s menu art (Menu art ready, above) can go in once he adds the files to the repo, and the six can get art of their own.
- **Phase 2 starts:** the short pass, with the fixes under Parked for phase 2.

### For the next build chat

By Matt’s new-chat rule (Build phases, “When to start a new chat”), what lived only in the build chat is now written down. This chat had been summarized several times because it ran long.

- **How the repo is worked on** is in the repo, in `docs/HANDOFF.md`: how to publish, what the test machine can and cannot show, the limits still in force (Meshy credits, the network, sound files, art, the fire-damage switch, the mouths), how to write to this doc, and where things stand. A new build chat reads it first.
- **The build chat’s helper scripts** are in the repo too, under `tools/dev/`.
- **Step 9 goes on in a new chat,** on Opus at high thinking (the model table in Build phases). It needs Matt’s benchmark paste and his notes from the list above.

## Notes for step 8

Small additions to build with step 8, quests and dialogue, because the pamphlets quest uses them.

- **Sneak slows how fast the player is noticed (Matt, Dec 19).** The higher the Sneak skill, the longer someone takes to go from Noticing to Seen. Taking the pamphlet box at night is the first place it matters.
- **Bumping into things makes noise (Matt, Dec 19).** Knocking a chair, a bottle or a crate while sneaking makes a sound that the senses system hears, and it can wake a sleeper or turn a head.

The rest of Matt’s sneaking notes wait for phase 4: shadow and light, and talking or paying a way out.

## Talking mouths

Noted by Matt on Dec 19 so it is not forgotten. Nothing is built for it yet.

- **Step 8 (conversations):** mouths move while people talk. The mouth opens and closes with the loudness of a voice clip, or in a loose rhythm while a text line is on screen.
- **Phase 5 (voiced greetings) and phase 8 (full voices):** real lip sync. Rhubarb Lip Sync (MIT) runs once per voice line on Matt’s computer and writes mouth-shape timings, using the line’s written text too. The game plays them back.
- **The heads:** each head in the shared library will need about six to nine mouth-shape morphs, made the same way the creator’s face morphs are, using the mouth marks the tools already have.
- **Until then:** the heads are not changed in a way that would make adding mouth shapes harder.

What that last line means for the build, as things stand: every head keeps its mouth and chin marks, its face morphs stay made in code from those marks, and the far-off version of a head keeps carrying the same morphs. Rhubarb’s licence gets checked against its own page and entered in the assets list when it is first used.

**No AI runs in the game for this (Matt asked, Dec 20).** The player’s choices (which parent died, so which one left, and the character’s body) are saved and read back like any other choice, and the scripts’ marks, (Name), (Mother), (she), (Brother), are filled in from them when a line shows. Voiced lines are all made ahead of time: every line with a parent mark is voiced twice, once for each parent; the player’s first name follows the body, Jonah or Wren (below), so each voiced line that says it is made twice, once with each name; and the scripts keep away from words that depend on the player’s own sex, so those need no second version. Lip sync stays as above: Rhubarb works out each clip’s mouth shapes once, ahead of time, and the game only plays them back, which costs the Chromebook almost nothing.

**The player’s own voice (Matt’s card, Dec 21).** “I enjoyed the comments Henry made in KCD 2 and hearing him talk. I didn’t like the character talking in Fallout 4 very much. I also enjoyed the silent protagonist role in the other Bethesda games.” Silent in conversations, voiced outside them. In conversations the player reads and picks full lines, as in Skyrim, and nothing is spoken, so replies stay as many and as long as a scene needs. Outside them, Jonah or Wren says short lines to themself, as Henry does: on finding things, at the quest’s key moments, when hurt or out of breath, in fights, and the odd dry comment on something looked at. A few hundred lines across the game, each made twice (Jonah and Wren, and per parent where one is named), with no lip sync since the player never sees their own face. Voiced in phase 8 with the rest; the lines are written from quest 4 on as part of each script (the quest rule’s step 6), and quests 1 to 3 get theirs added in one pass before phase 6, without changing their final lines.

**The player’s first name is fixed: Jonah for a man, Wren for a woman (Matt, Dec 20).** Like Henry in Kingdom Come, the Marlowe heir has a set name, so every voice can say it. The creator asks for no name; the name follows the body chosen. Each voiced line that says “(Name)” is made twice, once with each name, and four times if it also has a parent mark. This replaces the list of twelve names chosen earlier the same day. The change to the character creator is parked for phase 2.

**Nicknames (Matt, Dec 20).** People also call the player Marlowe, or a nickname earned by what the player does: Goodhaven gives one from the player’s early choices in the village, and later each faction may give its own from how the player deals with them. The story side is in the Story lock sub-tab. Each nickname a line could say is one more recording of that line, so nicknames go in short greetings and barks, and each group has only a few to give.

## Phase 2: the short pass

Phase 2 runs as four builds, each published and checked on the Chromebook before the next (Matt’s cards, Dec 20, D-105). The fixes are the ones listed under Parked for phase 2, plus Matt’s menu art.

| Build | What it holds | Model and thinking |
| --- | --- | --- |
| 1. Menus and controller | The menu art in the handbook; the game noticing a controller; menus with a controller; the on-screen keyboard; no jump when A closes a screen | Opus, medium |
| 2. World fixes | The rowboats floating; blood and glass over water and edges; shelf bottles that can be knocked down or shot; the quest timer; the lantern grip | Opus, medium |
| 3. Bodies and movement | The body-fall stopgap; pulling yourself up out of the water; the ladder climb | Opus, high (Fable only if a piece fails twice) |
| 4. Fire | The fireplace look on people, with the fire-damage table switched on at the same time; the benchmark’s fire step run again | Opus, medium |

- **Order:** menus and controller first, fire last (Matt: “Menus and controller first (Recommended)”).
- **Fire:** the fire-damage table is switched on in build 4, together with the fire look, and not before (Matt: “Yes, as the last build (Recommended)”).
- **Menu art:** all seven pieces go in, as the Menu art ready table lists them (Matt: “All of it (Recommended)”).
- **Drawing budget:** sending the picture is 10.8 ms of 11. The menu art is page pictures, not part of the 3D scene, so it adds no draws. Shelf bottles stay merged until something touches them. Only build 4 can cost drawing time.
- **Model:** the chat opened on Fable; Matt switched it to Opus (Dec 20, 14:06) after Claude’s answer that Fable is worth its usage only for build 3.

* **Added to build 2:** the fixed name (Jonah or Wren, Matt, Dec 20, parked above): the creator’s First name box and Suggest a name go, the whole name follows the body, and an older save takes the name that fits its body.
* **Also fixed: the parents’ first names (Matt, Dec 20).** Adeline Marlowe, the mother, and Gideon Marlowe, the father, so the player types no names at all. The scripts’ (Parent) mark is the dead parent’s name, filled in from which parent the player picks. If the creator asks for a parent’s name anywhere, that box goes too. Lines that say it are voiced once per parent, like every parent line.

- **Also added to build 2 (Matt, Dec 20, D-107):** older paper and red and green bars.
  - The paper is too bright. Everything on paper (the handbook, conversations, slips, the creator, the smaller boxes and the on-screen keyboard) moves to tone C, “Old paper”: yellowed and a little dimmer, with the text still easy to read.
  - Health is red and stamina is green, as in most games, with a small border around the bars that fits the game, in the style of KCD 2. Matt picked design B, “Brass plate”, from a picture of three: both bars on one dark plate with a brass edge, each bar framed, at the size shown, still fading when both are full.

### Build 3: decided (Dec 20, D-109)

All three faults were reproduced in build `7d911ad` before anything was built, and Matt chose from question cards. Nothing here adds draws.

- **Reproduced.** A man knocked out 0.7 m from the pub wall ended with head, neck and chest inside it; a man shot beside the barrels ended with chest and hips in the wall and a hand in a barrel. Space while swimming beside the work boat did nothing. On the pier ladder the eyes went from the water to above the deck in 1.0 s, the fists hung beside the rails and never touched a rung, and the view skimmed the plank edge at the top.
- **Heights above the water:** rowboat floor 0.19 m, work boat deck 0.56 m, pier and quay 1.7 m along their whole length (there is no low stretch).
- **Bodies.** Before a knock-out or death fall, test for room the way a knockdown does. Fall the way the blow goes if clear; otherwise turn to the clearest side; otherwise slide the body to the nearest open floor as it lands. Walls, posts, furniture, crates and barrels all count. Bodies do not shove crates or barrels (Matt: “Slide it clear (Recommended)”). The test for which way is clear is the part kept for phase 4’s ragdolls.
- **Pulling up out of the water.** Space beside an edge up to about 0.8 m above the water hauls you up and over: both rowboats and the work boat. The pier and quay still need a ladder or the beach (Matt: “Boats only (Recommended)”).
- **Ladders you control** (Matt: “You control it (Recommended)”, replacing the one automatic movement). One ladder system for every ladder, now and later: a prompt to climb up or down, forward climbs, back descends, letting go hangs, and from the top the player turns around and steps onto the rungs. Matt: “Later on if there are more ladders it would be nice for the player to be able to control their descent and ascent. We should make sure that there is a prompt to climb up and down ladders and that the player actually turns around to climb down a ladder.” Each hand closes on a real rung, the view rises a rung per pull, the hands go flat on the planks at the top, and the view stays clear of the edge.
- **Model:** Fable for build 3 only (Matt: “I’ll use Fable for this one”), back to Opus for build 4.

### Build 1 as built (Dec 20, D-106)

Published as build `48335dd`: 338 checks passed, none failed, 6 of them new. It took three full runs: the first found two faults (below), the second stopped on a test-machine timeout that did not happen again.

- **Menu art.** The cover is Matt’s picture of the shut book, standing beside the tabs, with the title above Betty’s emblem and Play below it. Every open page lies on the plain page, and Assignments on the fancy one, each laid out wide by repeating its own plain border (nothing stretched). The seven tab pictures are on the tabs. The You page shows the man or the woman by the player’s body.
- **Stamps and Betty (readings taken, Matt’s to overrule).** An open assignment carries the star, a closed one the tick. Slips carry a star for new work, a tick for finished work and the wheat sheaf for the rest. On Standing: fish scales by the Council, wheat by the Cult, the star by the townsfolk. Betty waves on an empty pack, points on an empty Assignments page, and holds a finger to her lips on the map indoors. The empty frame and the red cross are not used yet.
- **Drawing cost:** none. The art is page pictures, not part of the 3D scene.
- **The game notices a controller.** Plugging one in, or using a button or stick, switches to controller mode. A real key, a click or a real mouse movement switches back, and so does unplugging it. In controller mode the prompts show Xbox buttons (X for E, A for Space), and the corner help and the handbook’s foot name the buttons.
- **Menus with a controller.** Walking every menu the way a controller does found three real faults, now fixed: in the creator, right from a ◀ skipped its ▶ for a button in the row above; in the sound test room, the buttons past each slider could not be reached; and with the creator scrolled part way, rows hid behind its pinned Cancel and Done bar. Left and right now stay on the row. A slider or list pushed past its end moves on. Moving left into the tabs lands on the open tab, and choosing a tab with A keeps the ring there, so up and down go tab to tab. Down past the last thing scrolls a long page, and the right stick scrolls. The stick works from its first push. In a conversation the stick moves through the replies.
- **On-screen keyboard.** Choosing a name box with a controller opens it under the box. The stick or D-pad moves, A types (a capital first), B deletes, Menu finishes, Y is shift and X is a space. It works for a save’s name, and for the creator’s name box until build 2 removes that box.
- **No jump when a screen closes.** The A or Space press that closes a conversation, the handbook or any menu does nothing in the world until it is let go.
- **Checks:** every menu walked with nothing out of reach or skipped (the handbook’s eight pages, the settings with both folds open, waiting, the creator at three scroll positions, the sound test room); the tabs; the prompts in both modes; the keyboard; and no jump after closing a conversation with A or Space, or the handbook with A.

**Matt’s part, on the Chromebook with the Xbox controller:**

- [x] Plug the controller in: the prompts change to X and A. Touch the mouse or a key: they change back.
- [x] In the handbook: D-pad left from a page lands on the open tab; up and down then go one tab at a time; A opens a tab; LB and RB turn pages; the right stick scrolls Settings.
- [x] Character creator: every button and colour can be reached with the D-pad, including Cancel and Done at the bottom.
- [x] Saves page: choose the name box with A, type with the on-screen keyboard, finish with Menu.
- [x] Close a conversation with A on “walk away”: no jump. Close the handbook with A: no jump.
- [x] How the art looks at Chromebook size: the cover, the tab pictures, the stamps and Betty’s poses.
- [x] Whether the mode flips back to keys when the mouse is only nudged.

### Build 2 as built (Dec 20, D-108)

Published as build `7d911ad`: 345 checks passed, none failed, 7 of them new. It took five full runs. The runs before found a fault in the saves list (now fixed), checks that still expected typed names, and two known chance failures.

- **Rowboats.** The floorboards were 13 cm under the waterline. They now sit 24 cm above the keel and the boats float 13 cm higher, so the floor stays at least 11 cm clear of the swell. The work boat was checked and needs nothing.
- **Blood and glass off an edge.** Drops that fly past the pier’s edge now fall into the water and leave no mark. Off a ledge onto lower ground, they fall to that ground. Broken glass does the same.
- **Shelf bottles and mugs** (pub, store and houses; 71 in the pub). They are still drawn three draws to a room (green glass, brown glass, stoneware), so they cost nothing extra. A shot breaks one. A punch or shove knocks one off the front of the shelf. A thrown crate knocks off what it hits. None come off in a room already holding its 100 loose things. The save remembers which came off and which broke, and broken ones are replaced in time, like the bar’s bottles.
- **Quest timer** (for the pacing budget; players never see it). For each assignment it records minutes of play from start to finish, when each thing on its sheet was learned, the game minutes skipped by waiting or sleeping, and any optional parts done (none are marked in the quest data yet). It counts only play, not the handbook or menus. It shows on the frame counter when set to “Everything”. To send a log to the Story chat: Settings and pause, Testing, **Copy playtest log**.
- **Lantern.** The grip measured right: knuckles over the wire, fingers curled back under it, fist centred over the lantern. The torn, stretched hand did not appear in any pose here, still or turning. What did appear was the hand and lantern coming apart on quick turns. A one-handed thing now stays in the hand every frame, stopping short of walls.
- **Fixed name.** The character creator shows Jonah Marlowe or Wren Marlowe and changes it when the body changes. There is no name box. A save with a body takes the matching name when it loads. The on-screen keyboard is still used for naming saves.
- **Older paper and the bars** (D-107). Tone C is on everything printed on paper, the visitor map included. Health is red and stamina green, on the brass plate, still fading when both are full.
- The Story chat also fixed the parents’ names (Adeline and Gideon). The creator never asked for them, so nothing changed there.

**Matt’s part, on the Chromebook:**

- [x] How the older paper and the new bars look on your screen.
- [x] Pub shelves: shoot a bottle, punch one, throw something at them, and watch the frame rate with many knocked off.
- [x] Carry the lantern, turn fast and look down: does the hand stay right, and is the torn hand gone?
- [x] Look down into the rowboats from the pier: no water inside.
- [x] Shoot someone at the pier’s edge: no blood hanging in the air.
- [x] Character creator: Jonah or Wren, changing with the body.
- [ ] Play the pamphlets quest, then Settings and pause, Testing, Copy playtest log, and paste it to the Story chat.

### Build 3 as built (Dec 20, D-110)

Published as build `762d662`: 354 checks passed, none failed, 9 of them new. It took three full runs. The first found one real fault (on a body with shorter arms, a hand sat 10 cm off its rung; each hand’s reach is now fitted to its own arm). The second failed one older fight check by chance.

- **Bodies.** Someone knocked out or shot now falls where there is room for a body. They fall the way the blow goes if that is clear. If not, the fall turns to the nearest clear side. If there is no room where they stood, the body is eased over the floor, up to 1.6 m, to the nearest open floor as it lands. Walls, posts, furniture, doors, crates and barrels all count; bottles and mugs do not. Nothing is shoved. In the open a fall is exactly as before.
- **For the ragdolls (phase 4).** The test for which way is clear is the part that stays. The turn and the slide are the stopgap and go when ragdolls arrive.
- **Pulling up out of the water.** Space while swimming at a boat’s side hauls you up and over, in about 1.4 seconds, with both hands flat on the edge: the work boat’s deck and both rowboats. The play screen shows “Space pull yourself up” only where it works. The pier and the quay are too high (1.7 m against a reach of 0.8 m) and still need a ladder or the beach.
- **Ladders you control.** One ladder system, used by all three ladders now and by any ladder added later.
  - From the water or the foot: “Ladder: E climb up”. Swimming into a ladder still takes hold of it without E.
  - From the top: “Ladder: E climb down”. You turn your back to the water, step down over the edge and take the rails.
  - On it: forward climbs, back goes down, letting go of both hangs where you are, Space lets go. Shift climbs faster.
  - Climbing on past the top takes you over the edge with your hands flat on the planks. Going down past the last rung drops you into the water.
  - You can look about 70 degrees to either side. Your body stays facing the ladder.
  - What you carry is put down and a drawn gun is put away. You cannot save on a ladder.
  - With a controller: X takes hold, the left stick climbs, A lets go.
- **Hands.** Each hand closes on a real rung, stays on it as you pass, then moves to the next but one, one hand at a time. Above the top rung the hands hold the rails. In the check a held hand is never more than 7 cm from its rung, and there is no moment with neither hand held. Tried with a tall man’s arms and a small woman’s.
- **Pace.** 0.9 m a second, 1.3 with Shift. The pier ladder takes about 3.3 seconds from the water at the slower pace.
- **Drawing cost:** none. Nothing new is drawn.

**Readings taken, Matt’s to overrule:** the climbing pace; how far you can look round; that swimming into a ladder grabs it; that Space lets go; that neither climbing nor hauling out costs stamina; the prompts’ words; how far a body may slide (1.6 m).

**Not tested here:** how any of it looks moving (only still pictures were seen); the Chromebook’s frame rate; a real controller; sound. The ladder and the haul have no sounds of their own yet: hauling out borrows the swimming stroke, and climbing is silent. On a ladder the legs play the walk and are not placed on the rungs; that shows only if you look down.

**Matt’s part, on the Chromebook:**

- [x] In the pub, knock out or shoot someone standing close to a wall, a post or the barrels. The body should lie clear. Does the turn or the slide look wrong anywhere?
- [x] The same in the street beside a crate.
- [x] Swim to the work boat and to each rowboat: the prompt shows, Space pulls you up, the hands are on the edge.
- [x] Try Space at the side of the pier and at the quay wall: nothing should happen.
- [x] Pier ladder from the water: E (or swim into it), then climb. Are the hands on the rungs? Is the pace right?
- [x] Stop half way, look around, go back down, and press Space to let go.
- [x] From the top of the pier: E to climb down. Does the turn-around feel right?
- [x] The two ladders on the quay wall, up and down.
- [x] With the Xbox controller: X takes hold, the stick climbs, A lets go.
- [x] The frame rate in town is unchanged.

**Checked by Matt on the Chromebook (Dec 20):** “Everything looks good! I checked it all out and it seems to be in working order.” Build 3 is signed off. The readings stand as built: the climbing pace, the look, the prompts and the slide distance.

### Build 4 as built (Dec 20, D-113)

Published as build `e782f17`: 358 checks passed, none failed, 4 of them new, at the first full run. This is the last of phase 2’s four builds.

- **The fire on people now looks like the fireplace (Matt’s card: “B: skin plus flames”).** It uses the same flame program as the pub’s fire: a pale-yellow heart, orange at the edge, soft with no hard outline, flickering and licking upward, added to what is behind it. Matt picked B from stills of three versions.
  - **The skin of fire** still follows every limb, now soft and in the fireplace’s colours, so the body shows through it.
  - **Soft flames on the limbs**, up to about 35 on someone engulfed. Each is two crossed cards standing on the limb, never turned to face you. Every flame on every burning person is sent as one draw.
  - **The old solid flames** are gone from people. Burning oil on the ground keeps its own flames (Matt’s card: “Replace on people only”).
- **Cheaper far off (Matt’s card: “Fewer flames far off”).** Past 15 m, half the flames; past 30 m, only the glowing skin.
- **A bit dimmer in full sun (Matt’s card: “A bit less in daylight”).** About a third less bright at noon outdoors. At dusk, at night and indoors it is as bright as the fireplace.
- **The fire-damage table is on (Matt’s card, Dec 20: “Yes, as the last build”).** Who catches, who is engulfed and how many die now follow Matt’s table. The menu’s “Fire damage table (testing)” switch is gone, since it is always on. The older fire checks still test the old rules by turning the table off while they run.
- **Drawing cost.** One draw for all the flames on people, where the old ones shared the ground fire’s draw: one more draw only while a ground fire and a burning person are both on screen. About 35 flames replace about 100 solid pieces per engulfed person, but each soft flame covers more of the screen.

**Not tested here:** the fire moving (only stills were seen); how it looks on the Chromebook’s screen; the frame rate with several people burning. That last one matters most: soft see-through flames can cost the graphics chip more than solid ones when they fill the view.

**Matt’s part, on the Chromebook:**

- [x] Throw a lantern at someone in daylight and at dusk. Does it look like the pub’s fire? Too bright, too dim, too big?
- [x] Watch them run and roll: the flames stay on the body and trail behind.
- [x] Burning oil on the ground still looks as before.
- [x] Several lanterns: some people catch and some don’t; some put it out and live, some die. Does it feel fair?
- [x] Run the benchmark from Settings and pause (shadows off), and paste it in the build chat. Its fire step is the number that matters for this build.

**Matt’s benchmark after build 4 (Dec 21, v11):** the new fire holds a steady 30 on the Chromebook at its limit (3 fires, 4 people alight, 50 people): 100% of frames on the beat, none late, worst frame 34 ms. It costs about what the old fire did.

| The fire step | Before (Dec 19 and 20, four runs) | Build 4 | Budget |
| --- | --- | --- | --- |
| Graphics chip | 14.1 to 14.8 ms | 14.6 ms | 22 |
| Sending the picture | 8.0 to 9.4 ms | 8.9 ms | 11 |
| The game’s own work |  | 12.4 ms | 24 |
| Pieces of fire | 405 | 309 |  |

One to watch, not from this build: in the gunfight step, sending the picture was 11.5 ms against its 11 (it was 10.7 to 11.6 in the four runs before, with no fire in it). The gunfight still held 100% on the beat.

**Checked by Matt on the Chromebook (Dec 21):** the fire in play is “Yes, all good”. Build 4 is signed off, and with it **phase 2 is done.** The next phase starts in a new chat, by the model table, and reads that phase’s rows in the Game needs tab first.

## Phase 3 status

Phase 3 is the story and map lock, done in the Story chat. It is done when the full main story, factions, key people, creatures, and every place in the town and surroundings are written down and agreed. Matt paused quest 4 on Dec 21 to work through it in this order: what phase 4 needs from the story first, while the build chat plans phase 4, then down the list, with quests 4 to 6 last. Decisions go in Story lock, and every object, place or mechanic a decision adds goes in Game needs.

| # | Part | Status |
| --- | --- | --- |
| 1 | **What phase 4 needs from the story:** who keeps the law in Goodhaven (the guard who comes over in the sneaking note); who the fences are and where they work; the gear and weapons found or bought in act one | Done Dec 21: the town watch under Gus Thibodeaux, four punishments, the lock-up in the visitor center, four fences, guns common but old, act one’s weapons and armour (Story lock, “Lore: law, fences and gear”) |
| 2 | **The other three factions:** what the Marsh Folk, the Rangers and the Gator Gang want; where the Cult comes from; which group has the second person who could fix the plant. The Marsh Folk are done (Dec 21): their lore is in the Story lock and their needs in the “Marsh Folk build list” sub-tab. The Rangers are done too (Dec 21), with the “Rangers build list” sub-tab, and a table of what each group calls the others is in the Story lock. The Gator Gang are done (Dec 21), with the “Gator Gang build list” sub-tab; the gators are a Company meat turtle gone wrong. The Cult is done too (Dec 21), with the “Cult build list” sub-tab. All five groups now have their lore and a build list; the hole check is done (seven holes fixed; Story lock, “Hole check of the factions”), and every build list has its player-side rows. Each place now has a daily rhythm and its own activities, checked for holes (Story lock, “Lore: life in the four other places”). The 200-year timeline and where each of the ten pairs stands are in the Story lock (“Lore: the 200 years, and the ties between the five”). Part 2 is complete; next is part 3, the act outlines | Done Dec 21 |
| 3 | **Acts two to five:** one paragraph each, so the 30-hour story is outlined end to end; how the parent’s death was meant to go. First draft written Dec 21 (Story lock, “The act outlines”), on Matt’s four cards: the vault needs pieces held by different groups, act two ends on the accusation, act three ends in open war, and the death was a confrontation gone wrong. Hole-checked and revised after outside reviews from ChatGPT and Gemini (Dec 21); and Storyflow’s review folded in the same evening. Part 3 is done | Done Dec 21 |
| 4 | **Creatures:** act one’s marsh and shore creatures, Company products gone wrong, pack hunters, a few legendary beasts (land and water), and where each lives. Drafted Dec 21 (Story lock, “Lore: the creatures”; the “Creatures build list” sub-tab): six kinds in act one, eight more and three plant hazards later, five legendary beasts, and watch hounds guarding the vault. Where each lives waits for part 5 | Next |
| 5 | **The map lock:** where every place in town stands (the house far from the pub, the schoolhouse, the plant road, the second hatch), and the surroundings (beach, crop fields, marsh edge, the wreck, the roads), as a top-down layout on the Storyflow board with distances | To do |
| 6 | **Act one’s side quests:** about ten, including the early combat side quest, Tully’s plots and Odessa’s pamphlets | To do |
| 7 | **Quests 4 to 6** through the quest rule | To do |

**Already locked:** the spine, the endings sketch, the Council and its secrets, the killer; act one’s six quests outlined, with quests 1 to 3 final; key people (well past ten); the six backgrounds; the humor and tone; romance; the player’s names and voice; the crop, the season and how long the player was away; the town lore (households, trade and money, the calendar and customs, the story behind each of the 23 places); Goodhaven’s law, faith and culture (Dec 21). After them, quests 1 to 3 and the Story lock were checked against everything new and fixed where they clashed (Dec 21: the funeral words, the drowned names, Royce’s dive the day after a giving, why the player left “in trouble,” blackmail as a crime). Goodhaven’s last pieces (Dec 21): the clinic and its healer, Celeste Boudreaux; the Comeaux workshop; the granary; the smokehouse; the teacher, Pearl Landry. Goodhaven is complete except for where things stand, which is part 5. Everything the town needs built (buildings and what’s inside, people and their days, outfits, routine actions, sounds and town events) is in the Plan’s “Goodhaven build list” sub-tab (Matt, Dec 21); each faction and place gets a build list the same way.

## Parked for phase 2

Fixes Matt has found by playing, saved for the short phase 2 round. Nothing here is built until phase 2.

- **The fire look fix and the fire-damage rules.** Make the fire easier to see through, and switch on the fire-damage table at the same time, so both are judged together by play (Matt’s cards, Dec 18 and 19).
  - **Make the fire on people look like the fireplace fire (Matt, Dec 19, with a video of the pub’s fire).** “For the fire on people’s bodies when I throw an object at them, I want it to look more like the fire in the fireplace. That fire is really good.” What he likes in the fireplace: a bright pale-yellow heart fading to orange at the edges, soft glowing edges with no hard outline, and flames that flicker and lick upward all the time. The fireplace fire is `makeFire` in src/models/furniture.js (a soft, glowing, moving flame); the fire on people is drawn separately in src/fire.js, as solid flame shapes painted in hard bands of colour plus the skin of fire. The fix brings the fireplace’s look to the fire on people, while keeping what Matt asked for before: fire that wraps the body, follows every limb and spreads over them, never flat sheets that turn to face you. Glowing see-through flames on many burning people at once may cost the Chromebook more, so the fire step of the benchmark (50 people with fire) is run again after the change.
  - These go in the same pass as making the fire easier to see through.
- **How the hand holds the lantern (Matt, Dec 19, with a video).** Matt likes that one hand now carries the lantern by its handle, but the hand doesn’t hold it right. From his video:
  - The hand sits as a closed fist beside the handle instead of wrapping around the top of it. The fingers should close over the top of the wire handle, with the lantern hanging straight down from the fist.
  - When he looks down or turns, the hand stretches into large torn, jagged shapes, with a long spike reaching off to one side. This looks like the hand’s skin coming loose from its bones in that pose rather than a grip problem. It is worth checking whether it happens with anything else held in that hand.
  - Near the end of the clip the hand is close to right, near the top of the handle.

  Claude read this from a phone video of the Chromebook screen, so the build chat should reproduce it in the game before fixing.
- **Bodies fall through walls and crates (Matt, Dec 19, with a picture).** “People’s bodies go through walls when knocked out or shot close by one. Same with other objects. If they’re standing close to a crate and get knocked out or shot and they fall their heads or bodies will go through it.” His picture shows a man shot dead in the pub, lying across a wall post, with his chest and head through it and his legs on the other side. Why, from the code: a knockdown already checks for room to fall (src/npc.js: against a wall they stay up), but being knocked out or killed does not. Those falls play the same way wherever the person stands. The fix for phase 2: before a knock-out or death fall, look for room the way the knockdown does. Fall the way the blow sends them if there is room; otherwise turn the fall to the side that is clear, or slide the body out from the wall or crate as it lands. Crates, barrels and other loose things count, as well as walls, posts and furniture. Phase 4’s ragdolls (Parked for phase 4) make bodies land against what is really there, so this is the stopgap until then, and the ragdolls must keep bodies out of walls too.
- **The rowboats look sunk (Matt, Dec 19, with a picture).** “Is this boat meant to be sunk or actually floating in the water?” They are meant to float. Looking down from the pier, the sea shows inside the rowboat between the seats, so it looks swamped. Why, from the code: each rowboat is placed with its middle at the waterline (src/areas/town.js `float`), and its floorboards sit about 13 cm below that (src/models/boats.js), so the sea’s surface is drawn across the inside of the boat. The fix: raise both rowboats until the floorboards sit clear of the water as they bob (about 20 cm), or stop the sea being drawn inside a hull. Raise the invisible boxes that let a swimmer stand in them by the same amount. Check the work boat too.
- **Pulling yourself up out of the water (Matt, Dec 19, with a picture; his card: phase 2).** “I would also like the ability to pull myself up onto objects like that if they’re low enough to the water.” His picture is from the water beside the work boat’s riveted hull. Today the only ways out of the water are the beach and the ladders. Space while swimming beside an edge low enough to reach (a boat’s side, the work boat’s deck, the pier or quay edge where it is low, a float) pulls you up and over onto it, like the vault does for waist-high things on land. Too high to reach, nothing happens. Both rowboats and the work boat can be climbed into this way, once they sit at the right height (the rowboat item above).
- **Climbing a ladder out of the water (Matt, Dec 19, with a video).** “The ladder climbing animation needs updated.” From his video, swimming up to the pier ladder:
  - The hands never touch the ladder. The sleeves swing in big and close from the sides, and the fists stay beside the rails instead of closing on rungs. Why, from the code (src/body.js): the hands are placed at fixed spots in front of the eyes, not on the ladder’s own rungs, so they can’t line up with them.
  - The climb is over too fast to read: about one second from the water to standing on the pier, and the hand-over-hand part takes only the first half of it.
  - At the top the view passes through the edge of the pier’s planks, and the ladder’s rails show see-through for a moment, before you pop up standing on the deck.

  What it should be, as the plan already says (“hand over hand, each closing on a rung”): each hand reaches up to the next rung of the real ladder and closes on it, the view rises a rung at a time with each pull, and at the top the hands go flat on the planks and you climb over the edge and stand, without the view passing through anything. Slower than now, about 2 to 3 seconds for the pier ladder. Claude read this from a phone video of the screen, so the build chat should watch it in the game first.
- **Blood hangs in the air over the water (Matt, Dec 19, with a picture).** “Shooting someone near the water leaves their blood floating in the air.” His picture: a man shot dead at the edge of the pier, with blood marks lying flat in mid-air out over the water, at the height of the pier’s planks. Why, from the code (src/gore.js `burst`): every drop from a wound is given the height of the floor under the wound, so a drop that flies past the edge stops and leaves its mark at the pier’s height, over nothing. The fix: each drop finds the ground where it actually comes down. Over water it falls to the surface and is gone (at most a faint red stain on the water that fades in a few seconds). Off a pier onto lower ground, it falls to that ground. The same check for broken glass and other pieces thrown off an edge (src/shards.js uses the same ground).
- **Shelf bottles can’t be knocked down or shot (Matt, Dec 19).** “The bottles on the bar’s shelf and in people’s houses can’t be knocked down or shot.” Why, from the code: the bottles and mugs on wall shelves are part of the shelf itself (src/models/furniture.js `makeShelves`), drawn as one piece with it, while the bottles on the bar top are loose things you can pick up, throw and break. The fix: make what stands on shelves loose too, so a shot or a shove knocks it off and glass breaks, the same as the bar-top bottles. Keep each room inside its limit of 100 loose things (the standard), and leave them asleep and cheap until something touches them.
- **A quest timer for the pacing budget (Matt, Dec 19).** The Story tab now has a pacing budget (“The pacing budget” under Phase 3): each act and each quest has a target time, measured by play. The game logs, for each quest and each objective: real minutes from start to finish, minutes skipped with T, and whether optional parts were done. It shows on the developer overlay and goes into a playtest log Matt can export and send to the Story chat. Nothing a player sees. The pamphlets quest is its first test.
- **Typing a name with a controller (Matt, Dec 20).** “When using the controller on the character creator screen I can’t type in my name using it. We will need a keyboard to pop up so people can use the controller to type if that’s what they’re using.” The fix for phase 2: an on-screen keyboard that opens when the name box is picked with a controller. The stick or d-pad moves across the keys, A types, B deletes and Start finishes. Anything later that asks for typing, such as a save name, uses the same keyboard.
- **The name is fixed, not typed (Matt, Dec 20).** The character creator’s First name box and its Suggest a name button go, and the twelve suggested names are no longer used. The creator shows the whole name, Jonah Marlowe or Wren Marlowe, and it changes when man or woman is picked; Change character on Settings and pause does the same. That leaves nothing to type in the creator, so a controller needs no keyboard there. A save from before this takes the name that fits its body. The on-screen keyboard above is now needed only for typing a save’s name with a controller, and a save’s name is already filled in for you.
- **The game notices a controller (Matt, Dec 20).** “We may also want the game to recognize that there is a controller connected and the game adjusts to that.” The game switches to controller mode when a controller is connected or one of its buttons is pressed, and back when the mouse or keyboard is used. In controller mode, on-screen prompts show the Xbox buttons instead of keys, every menu and the handbook can be moved through with the stick, and typing uses the on-screen keyboard. Matt plays with an Xbox controller. Claude can’t test a real controller, so Matt checks both on the Chromebook.
- **Menus with a controller (Matt, Dec 20).** “When using a controller the menus don’t adapt as well. They’re much better than they were but could still use some work reacting to the controller. Examples such as scrolling down the menu or trying to click a tab and the controller just won’t go to that one and goes to the one below it.” The fix for phase 2: the stick and d-pad move to the item in the direction pushed, never skipping one; a list scrolls to keep the highlighted item in view; the bumpers switch the handbook’s tabs; and every menu, the character creator and the handbook get the same rules. A build test walks each menu with simulated controller presses and fails on a skipped or unreachable item. Matt checks it with his Xbox controller, since Claude can’t test a real one.
- **Jumping when a conversation closes (Matt, Dec 20).** “After starting a conversation and then selecting walk away on the controller (the A button) the character will jump as the screen goes away. That button is also used to jump. I want it to stay for jumping and selecting a conversation choice but I don’t want the guy to jump when leaving a conversation.” A stays both jump and select. The fix for phase 2: the press that closes a conversation or any menu is used up by it, and A does nothing in the world until it has been let go. The same goes for closing the handbook, the character creator and any other screen, and for the keyboard’s Space and Enter. A build test closes a conversation with a simulated A press and fails if the player jumps. Matt checks it with his controller.

## Phase 4, first half: the plan (Matt’s cards, Dec 21, D-116)

Nine builds, the Fable ones first. Ragdolls lead, and skills and perks come last so each perk is written for a system that exists. Builds 1 to 6 run in a fresh chat on Fable, high; builds 7 to 9 in another on Opus, high.

| Build | Model | What it holds |
| --- | --- | --- |
| 1. Ragdolls and bodies | Fable, high | Limp falls for the knocked out and the dead, started the way `fallRoom` finds clear; the knocked out get up from where they land. The dog too. A thrown crate knocks people flat, and bodies tumble down stairs. Fire, blood and lost limbs follow the ragdoll. A cap on how many move at once, and a benchmark step with bodies. Three cheap tests from the map-limits reviews go in its benchmark too (Matt, Dec 21, D-118): the drawing range trimmed to where the fog ends (things past it are drawn but can’t be seen), a second run straight after the first while the Chromebook is hot, and the memory read out while going in and out of doors 50 times. Bodies that stay, and a knocked-out person, the dog and a fight under way remembered across doors and saves. Dragging a body by holding E, at a slow walk. Looting the dead and the knocked out: what they really own, free from enemies, and theft under step 6’s rule if seen. Items get marks of their own (stolen, how fresh, how dirty): the pack stops being only counts, and older saves are converted. In town, a collector with the handcart takes the dead to a stand-in spot; once the ice house is built (phase 5) they go there, and the tide funerals come with the tides. Outside town the dead are cleared after a few days. |
| 2. Into the water | Fable, high | A push, blow, throw or shot past the edge of the pier, the quay or a boat sends someone in, with a splash. Townsfolk swim to a ladder or the beach and climb out with their own mover over `area.ladders` (D-112). The knocked out or badly hurt can drown, which counts as a killing. Someone on fire who goes in is put out, and burning townsfolk near water run into it. |
| 3 and 4. Fuller combat | Fable, high | Two builds. Wounded states (down but alive, a lost limb, on fire): they fall, clutch, crawl or flail, then bleed out or burn; you can bandage them (Medicine), finish them, or leave them. Pain sounds (Matt picks them by ear), bystanders who react, and a cap on the wounded. Townsfolk who aim their blows, use combinations, circle and back away. Enemies who give up or run when hurt or outmatched. Melee weapons in the same KCD2-style fighting as the fists (lock-on, light and heavy, block, dodge, counter, combinations), with one weapon to test it and a drifter who carries one; the real weapons come with gear (Matt, Dec 21). Limbs as weapons and the fear they cause. The molotov to throw. Bullet holes, blood on bodies, clothes and walls, the player bleeding, the dog losing limbs. Stamina for running and jumping. Fire that spreads to loose things and scorches walls. A switch for protected people, who are knocked out but never killed; the Story chat names them. Your own knockout: a dark screen, then waking where you fell an hour later, robbed of some Betties if they were after money; a quest can set its own waking place. |
| 5. Stealth | Fable, high | Lamp light counts: a lit pool gets you seen, the dark hides you, and your own lantern lights you up. The lantern burns oil: a full one lasts a few game nights, dims as it runs low, and is refilled from oil in the pack; candles burn down too. Lamps shot out (heard, looked into, replaced in days) or snuffed by hand. A takedown from behind, and more harm to anyone who hasn’t seen you. Throwing things and whistling to lure people. Hiding in bushes and tall grass. People who lose you search where they last saw you. The ground you walk on makes its own noise; bumping into things and moving fast make noise, and you can see when you’re heard. Outfits change how loud and how easy to see you are. Pickpocketing, a Sneak check; caught, it is theft under step 6’s rule. |
| 6. Trading and haggling | Fable, high | Amos’s store, and Lottie’s bar for drinks and meals, each with a page for buying and selling. One price rule from worth, standing, haggling and stolen marks; the player’s condition joins it in build 8. KCD2 haggling: you name a price, the trader counters, and their patience shows and wears down. Stock that runs out and refills, which a quest can also set (Amos out of oil from quest 2); a purse for each trader that refills in days. Stolen goods hard to sell in the town they came from. A starter list of food and drink from the Story lock’s lore (salted and smoked fish, saltwheat bread and beer), lamp oil and lockpicks; the goods each place trades wait for phase 3, and every price is the build chat’s guess for Matt to check. Getting out of trouble: bribing or scaring someone in conversation (a price, or a Speech or Strength check), and an owner who catches you trespassing or stealing offering a Speech check or a price; failing counts as it does today. The Story chat writes the lines. |
| 7. Lockpicking | Opus, high | Find the sweet spot: turn the pick until the lock gives; forcing it breaks the pick. Mouse and stick both. Lockpick widens the spot. Locks on doors and containers in the test town. Seen, it counts as trespass or theft under step 6’s rule. |
| 8. The player’s condition | Opus, high | The needs below. |
| 9. Skills and perks | Opus, high | Every skill tuned to grow with its own uses. Per-skill perks, KCD2 style: every 10 points in a skill gives one pick from that skill’s own list. Slow-motion aiming is a Guns perk you earn (Matt, Dec 21), not something everyone has. Repair’s and Survival’s lists wait for gear and for hunting and cooking. The Story chat names each perk and writes its line in the handbook’s voice, from the effects the build chat gives it. |

### The player’s condition

KCD2 style: you notice it, and it never kills. Matt’s cards, Dec 21.

- **Fed:** one state, filled by food and drink. Fresh fish and bread spoil in days; salted and dried food keeps. Spoiled food makes you queasy. Overeating leaves you a little slower and shorter of breath for a while.
- **Sleep:** your own bed (full rest, and it saves), a paid room at Lottie’s (full rest), rough outdoors on a bedroll or the ground (half rest, chilled at night), or anyone’s bed (full rest; seen, it is trespass). Badly tired, your view dims; pushed far enough, you fall asleep where you stand.
- **Clean:** your body and each outfit you own get dirty on their own. Your body: a pump or basin (hands and face: blood and some dirt), the tub at home (a full wash, which takes a while), the sea (blood and half the dirt, and it chills you), or a hot bath paid for at Lottie’s. Clothes: washed at Lottie’s for pay, by hand at the tub (free, an hour, then worn damp and chilled for a while), or rinsed in the sea (the blood comes out, half the dirt). Someone who reeks can be smelled by people nearby, which counts in stealth.
- **Drunk:** tipsy, drunk, then out cold. The plan’s sway, blur and weave grow with each drink, and aim and sneaking get worse. Speech rises while tipsy, then falls once drunk, because you start talking nonsense (Matt). Out cold, you sleep where you are. A hangover comes the next morning.
- **Chilled:** a short state from sleeping rough at night, the sea in late fall and damp clothes. Stamina comes back slower until you warm up by a fire, indoors or in dry clothes. No meter. Weather uses it in phase 5.
- **What it does:** well fed heals faster; hungry means less stamina and no healing. Rested learns faster; tired means slow stamina and shaky aim. Clean helps talk and prices; filthy or bloody hurts them.
- **Shown:** in words on the handbook’s You page (“Hungry”, “Bloody clothes”), and a small icon on the play screen only once a need starts to cost you. No draining bar.
- **Said out loud:** townsfolk comment on someone filthy, bloody, drunk or worn out, in passing lines and as openers in conversations. The Story chat writes the words, by the script rule.

### Waiting until phase 3 locks, and for the Story chat

By D-115 these wait: suspicion, guards and fines; being attacked on sight when Hated, and doors that open or close by standing (Matt, Dec 21: with crime and law); fences; being followed (Price’s watcher); the weekly payment; the protected people’s names; the Company candle as an item; taking clothes from bodies and disguises (with gear: taking clothes needs underclothes shapes from Meshy). For the Story chat: who collects the dead; what each named person carries, for looting and pickpocketing; the lines on the player’s condition, bribes, threats and being caught; the perks’ names and lines; and whether Lottie’s can rent a room, give a bath or wash clothes, since her guest rooms still go to Company guests.

Every build converts older saves, puts its new pages into the controller check, adds a benchmark step where it costs frame time, and lists the sounds it needs for Matt to pick. Missing animations (crawling, writhing, stepping sideways and back, the takedown, townsfolk swimming, eating, washing) come from free packs first: the KayKit pack not yet inspected and the free library’s swim clips. Where the workspace can’t download one, Matt uploads it. Meshy only with his OK on the credits (Matt, Dec 21).

To watch: sending the picture in the gunfight is 11.5 ms of 11 (D-114). Ragdolls cost the processor, not draws. The lamp light for stealth is worked out for sight only and adds no lights to the picture.

## Parked for phase 4

**To plan before phase 4 starts: the player’s condition (Matt, Dec 19).** Sleep, food and drink, and staying clean are in the plan as Kingdom Come-style effects (World rules, “The player’s condition”), but none of the detail is decided. The Story chat runs a design session with Matt, as it did for steps 6, 7 and 8, before the build chat starts phase 4. Planned instead in the build chat with Matt on Dec 21: see “Phase 4, first half: the plan”. To settle:

- Whether thirst is separate from hunger or one “fed” state.
- How the player gets clean: basins, the bathtub, the sea, or paying at Lottie’s.
- What being well rested, well fed and clean gives the player, as well as what being tired, hungry, dirty or bloody costs.
- How it changes standing, prices and persuasion, and whether townsfolk say so out loud.
- How it is shown in the handbook without a draining bar.

This does not conflict with “Survival meters for hunger and thirst” on the Not in this game list. That line rules out bars that drain toward death. The player’s condition never kills.

**Being drunk (Matt, Dec 19; part of the player’s condition).** “We will have to add some kind of drunk mechanic to the game to add to the immersion.” Drinking makes the player drunk by degrees: the view sways and blurs a little, walking weaves, and aim and sneaking get worse, while talk in a bar gets easier. Enough of it brings a hangover the next morning. Act one’s first quest uses it: an optional drink with an old friend the night before the funeral, and waking hungover (Story tab, “Act one, main quest 1: Home”). The details are settled in the phase 4 design session on the player’s condition.

**Counting a terrible player, and talking your way out of it (Matt, Dec 19; for the crime and law design session).** The endings (Story tab, “The endings”) need the game to know when a player has been terrible throughout: people leave for good, some endings close, and the town hunts, exiles or prices the player mid-game. Matt’s rule: a player with high enough Speech can stand up in the square and convince Goodhaven it was all done for the town’s good, the way some politicians do, and be let off; a player without it is hunted. So the session has to settle what is counted (killings, thefts, betrayals, broken promises), how it differs from ordinary standing, where the thresholds are, and how the Speech defense works and how often it can be used.

**Key people are protected until their part ends (Matt, Dec 21; for phase 4’s combat and the main quests).** The story’s key people (Royce, Corwin, Hester, Rourke, Petra, Price, the other parent and others the act outlines name) can be knocked down but not killed until the story is done with them, as in Skyrim; after their part ends they can die like anyone, and the world reacts. Children are never harmed, as before. The Story lock’s act outlines (“After Storyflow’s review”) set when each one’s part ends.

**Pushing people into the water (Matt, Dec 19; his cards: phase 4, with ragdolls).** “I want the ability to push people into the water. Right now if I push them to the edge of the dock they don’t fall in. There’s an invisible wall behind them, even though I can freely jump in.” Why, from the code: a push or a knock moves someone only over ground people can walk on (src/npc.js `slideAlong`: “never off a pier”), and a knockdown is refused at a drop. That was on purpose while nobody but the player could swim. Matt’s choices:

- **Off the edge:** a push, blow, throw or shot that carries someone past the edge of the pier, quay or a boat sends them over and into the water, with the ragdoll’s fall and a splash.
- **In the water:** they swim to the nearest ladder or the beach, climb out, and then come after you or remember it, the way they would after a punch.
- **Drowning:** someone knocked out, or too badly hurt to swim, can drown. That counts as a killing.
- **A crime:** shoving someone in where it’s seen counts the same as hitting someone who meant you no harm: witnesses and standing. A drowning that’s seen counts as a killing.

This needs townsfolk who can swim and climb out, so it goes with the ladder climb and pulling-out-of-the-water work from phase 2. Someone on fire who is pushed in is put out, as if they had run in.

**Shooting out lights (Matt, Dec 19; his cards: phase 4, with stealth).** “I want hanging lanterns and light posts to be able to be shot out. This could help later in stealth missions if you have a silencer. You would need to do it when an enemy or person isn’t close by otherwise they’ll either sound the alarm or investigate or both.”

- **Any lamp can be shot out:** hanging lanterns, lamp posts and wall lanterns. The glass breaks, the flame goes out, and its glow and the pool of light under it go with it.
- **The dark has to matter.** Today how far someone can see you depends only on the hour (src/senses.js), not on the lamps near you. For this to help stealth, each lamp’s light has to count: standing in a lamp’s pool at night makes you easy to see, and a dark patch makes you hard to see.
- **Heard and seen:** a shot without a silencer is heard as gunfire. With a silencer, someone close by still hears the glass break. Whoever hears or sees it either raises the alarm, comes to look, or both, depending on who they are.
- **Fixed later:** someone from the town replaces it after a few days, like other broken things (the step 7 rule), and notices it on their rounds.
- **Counts against you only if you’re caught or suspected,** in Matt’s words: “The only time it should count against you is if you’re caught or people suspect you.” See the next item.

**Suspicion (Matt, Dec 19, for crime and law in phase 4).** Matt wants crimes to count against the player when they are caught **or suspected**, not only when seen. His examples: someone saw you close by when it happened, or someone saw you go into a person’s house and that person later reports things missing. So a crime nobody saw can still come back to you if someone saw you near it at the time. Today a theft nobody saw has no consequence at all (src/owners.js). How strong a suspicion is, and what it costs you compared with being caught in the act, is decided in the phase 4 design session for crime and law.

**Looting and pickpocketing (Matt, Dec 19; his cards: phase 4).** “I want the ability to loot bodies at some point.”

- **Who:** the dead, the knocked out, and the living by pickpocketing. Pickpocketing someone awake is a Sneak check, and failing it means they notice.
- **What they carry is what they really own:** their own clothes, weapon, a few Betties and things from their day (Junie’s work gloves, Faye’s pamphlets). No random loot tables, in keeping with the standard that everything in the game is a real thing.
- **A crime if caught or suspected,** under the suspicion rule above: a townsperson’s things still belong to them, or to their family once they’re dead. **Except enemies:** taking from someone who was trying to kill you (a raider, a hostile gang member, anyone who attacked you first) never counts against you.
- **Needs bodies that stay,** which phase 4 already has (Matt’s card after step 7), so a body you come back to still has its things.

**Clothes (Matt’s cards, Dec 20: phase 4).** “I think at some point we should probably update the screen so you can choose different clothing to wear on your legs and upper body.”

- **Changing clothes:** the player wears any whole outfit they own and changes it from the Pack page at any time, not only in the creator. Each outfit stays one whole shape, as every person is built today. Tops and bottoms come later (Parked for phase 5).
- **Taking clothes, as in Skyrim:** an outfit can be taken from the dead and the knocked out, never by pickpocketing. The person is left in plain underclothes, an undershirt and long drawers and nothing less. That takes two new shapes, a man’s and a woman’s, made the way the other outfits were. The looting rules above apply: a crime with townsfolk if caught or suspected, free with enemies. Children are never undressed or looted.
- **Disguises:** wearing a group’s uniform, such as a Cult robe or a watchman’s coat, lets the player pass as one of them. It can be seen through: people who know the player, or who look closely, may spot them. This builds on the plan’s rule that clothing changes how people respond. What happens when someone sees through it is settled when phase 4 is planned.

**Selling stolen goods is hard (Matt, Dec 19, for trading and crime in phase 4).** “It should be difficult to sell stolen loot, especially if it’s in the same town you stole it from.” Stolen things are marked as stolen (already planned for phase 4 saves). In the town they were taken from, traders won’t buy them, or pay very little, and a trader who recognizes a neighbor’s things may report it, which counts as suspicion under the rule above. Further away it gets easier but never pays full price.

**Fences (Matt, Dec 19).** “Let’s add fences to the game. They could also give quests for items they want and would pay more for.” A fence buys stolen goods without asking questions or reporting you, for less than an honest trader pays for clean goods. Fences also give jobs: a fence wants a particular thing (a named item from a named place or person) and pays well above its price for it, so stealing to order is a reason to sneak, pick locks and pickpocket. Who the fences are and where they work (likely somewhere out of sight: a back room, a boat, the Gator Gang) is story work for phase 3. The fence’s trade and their jobs are built here in phase 4, with trading and crime.

**How the phase 4 notes connect (Story chat, Dec 19).** Read these together before the phase 4 design sessions:

- **Crime and suspicion is the hub.** Shooting out lamps, looting, pickpocketing, selling stolen goods, fences, pushing people into the water and drowning all depend on one rule for being caught or suspected. Design it once, before any of them. Goodhaven’s own law is now written (Matt’s cards, Dec 21; Story lock, “Lore: Goodhaven’s law”): three tiers of crime and their punishments, the public shamings, the hand and wrist marks, the boat sentence with an escape and a save made at arrest, proof, trials with the player’s own witnesses, the night light rule and torches. The design session builds the system to fit that code, and other groups get their own codes later.
- **Appearance can be evidence.** The player’s condition (dirty, bloody) feeds suspicion: walking into town covered in blood after a killing makes people suspicious. The same condition changes prices, so it touches trading too.
- **Sneaking around a shop or stall is suspicious (Matt, Dec 20).** “People become suspicious of you if you are sneaking around their shop or stalls. This could later place you as a suspect and a guard will approach you.” A shopkeeper or stall holder who sees the player creeping about their counter or stall grows suspicious, even if nothing is taken. That counts under the suspicion rule above: if something of theirs goes missing later, the player is a suspect, and a guard comes over to them. What the guard does then (asks questions, wants to search the pack, takes a fine) is settled in the phase 4 design session for crime and law.
- **Light cuts both ways.** If lamps make you easier to see, the lantern you carry does too. Carrying one at night lights you up; shooting out lamps and putting your own lantern away are both stealth choices.
- **Water needs townsfolk who can swim.** Pushing people in, drowning, burning people running into the sea, ladders, climbing out by boat sides and rowing all rely on it. Phase 2’s ladder and climb-out work should be built so townsfolk can use it later.
- **Bodies are one system.** Falling through walls, ragdolls, bodies that stay, looting and falls off the pier all touch the same bodies. Phase 2’s stopgap for falls should be easy to replace with the ragdolls.
- **Shelf bottles are owned things.** Once they break, knocking them off counts as breaking owned things (step 6) and they are replaced after a few days (step 7).
- **Prices have several inputs:** standing, the player’s condition, haggling, stolen marks, fences and the ships’ stock. One pricing design covers them all.

**Trading ships (Matt, Dec 19).** “We will need props in the ships for that as well as different ships that specialize in specific things.” Trading itself (prices, haggling, limited stock) is built here in phase 4, with the store as the first trader. The ships come later: which ships call at Goodhaven and what each one deals in is story and map work for phase 3, and the ships themselves, their cargo and their comings and goings are built in phase 5 (see Parked for phase 5).

**Limbs as weapons, and the fear they cause (Matt, Dec 20).** “It’s kind of silly that you can pick up people’s arms and legs off they’ve been shot off. I think it would be cool to be able to use them as weapons, like someone’s leg or arm can be a melee weapons. Normal people should also get scared if you throw a limb in the middle of town. Enemies have a small chance of being frightened of you if you come running at them with their friends arm or leg.” It belongs here, with phase 4’s melee weapons and fuller combat. Claude’s reading, for Matt to change:

- A limb picked up is a light club in the melee system: weak, slow and clumsy, with light and heavy swings like any other club.
- A thrown limb is a small blow like any thrown thing, and townsfolk who see one thrown, or see someone swinging one, are frightened: they back away, flee or shout for help, the same as for a drawn gun, and it lowers standing with the town.
- Enemies charged by someone holding a limb from one of their own group roll a small chance to break and run. The chance is higher if they’re hurt or alone, and creatures don’t care.
- **Carried, never packed (Matt, Dec 20).** “I don’t want the ability to place it in my inventory, just the ability to run around with it and smack people around.” A limb is only ever held in the hands, like carrying a crate: it can’t go in the pack, and it’s dropped when the player puts it down, swaps to another weapon or goes through a door that loads a new place.
- **Blood on both (Matt, Dec 20).** “Blood would need to come out on the player and the person being hit.” Each hit with a limb splashes blood on the person struck and spatters the player’s arms, hands and clothes, and the limb drips as it’s carried. It stays on the player until they wash, which fits the cleaning planned with the player’s condition.

Ideas for combat and physics that wait for phase 4, so the foundation can be finished first. Nothing here is built before then.

- **Ragdolls.** Limp bodies that react to the shot, the stairs or whatever they land on. A thrown crate that knocks someone flat is the goal (Matt, Dec 18: throwing things at people is the most fun part so far).
- **Wounded people who panic (Matt, Dec 19).** People drop when shot, and scream and panic when they lose a limb or are on fire, in the spirit of The Last of Us.
  - Wounded states, each with its own behavior: down but alive, a lost arm or leg, and on fire. They fall, clutch the wound, crawl or flail, then bleed out or burn.
  - Check what the free animation library already has for writhing and crawling before anything new is made.
  - Screams and panic lines are per person and tie into the voice work. A few pain sounds per voice type do until full voices in phase 8.
  - Friends and bystanders react to seeing it.
  - A limit on how many people can be wounded at once, for the Chromebook.
  - To decide then: how long someone suffers, whether the player can help or finish them, and how the town judges each.

* **Loose ends from phase 1, placed here on Dec 19.** Each was noted as “later” or “not built” during steps 3 to 5 without a phase.
  - Townsfolk who aim their blows, use combinations, circle and back away in a fight.
  - Bullet holes, blood on bodies, clothes and walls, the player bleeding when hit, and the dog losing limbs.
  - The molotov as an item to throw. Its fire rules are already built and measured.
  - Stamina costs for running and jumping.

- **Fire that spreads, in a small way (Matt, Dec 19).** Fire can spread to nearby loose things and scorch walls. Buildings don’t burn down.
- **The fire-damage rules are switched on with the fire look fix (Matt, Dec 19),** not in phase 4, so both are judged together by play. The look fix is saved for phase 2, and Matt’s card after step 7 (Dec 19) confirms the table goes on then.

* **Remembering a knocked-out person, a hurt or dead dog and a fight under way** across doors and saves, with bodies that stay (Matt’s card after step 7, Dec 19).

## Parked for phase 5

Loose ends that fit the town build and its art pass, placed here on Dec 19.

- Side pictures for heads, so the sides stop looking smeared, and proper packs in place of the plain boxes.
- A second walk, so not everyone moves the same way.
- The signs still to make, listed under “Signs still to make”.
- Background sound that knows where in town the player is, so the quay doesn’t sound like the square.
- **Rowing a boat (Matt, Dec 19; his cards: rowboats only, phase 5).** “Eventually we will want the ability to row a boat.” Get into a rowboat, take the oars and row it around the harbor, with the boat built with the harbor and fishing. Only rowboats: the plan’s “no vehicles” still rules out anything with an engine. Climbing into a boat from the water comes earlier, in phase 2.
- **Trading ships that specialize (Matt, Dec 19).** Ships that call at the harbor, each dealing in its own trade, with their cargo on board as real things you can see: crates, barrels, nets, sacks and the like. They are the sea’s version of the plan’s traders who restock by really travelling: a ship arrives, trades for a few days and sails, and what it carries changes the store’s stock. Which ships there are and what each deals in is decided in phase 3; trading itself comes in phase 4.
- **A look of their own for every named person (Matt, Dec 19).** About 25 people: the seven Council members, the six from phase 1, Beau, Verna, Wendell Price, the found parent, and the minor named people such as Tully Broom and Nell Hebert. Each should be recognizable by outline alone (Royce’s bulk, Hester’s cane, Price’s neat coat). Background townsfolk keep sharing parts. This extends the plan’s “the six get looks of their own,” and the art waits until the art hold ends at step 9; the Story chat writes a one-line look for each person when their quest is written. The build chat benchmarks 25 unique models on the Chromebook before committing.
- **Tops and bottoms (Matt’s card, Dec 20).** The character creator and the Pack let the player wear a top and bottoms separately. Every outfit is remade as two pieces that fit one shared body, done together with the new art for named people above, which mixed pieces also help. More pieces per person cost drawing time, so the build chat works out how to keep it down (for example joining each person’s pieces into one shape as they load) and benchmarks it on the Chromebook first. Until then, outfits are whole (phase 4, Clothes).
- **Children (Matt, Dec 20).** “Once we start adding more people and more customizations we should probably add children. As a rule of thumb you can’t hurt them. We will do what they do in RDR2, kids can’t be shot, hurt, or anything. They do run in fear like everyone else. Their routines can be playing in the square.” The rule: nothing harms a child: shots, blows, thrown things, fire and falls pass them by, aim and lock-on never settle on them, and they can’t be picked up or knocked down. They do see and hear like everyone else and run in fear. Their routines: school or chores in the morning, play in the square in the afternoon, home by dark, and they stay indoors during a dark. Their four games are in the Story lock tab (“Lore: the town’s children”). Bodies and heads come from the same Meshy pipeline as the adults, at child size, with their own walk, run and play clips. Claude can’t check how they look in motion on the Chromebook, so Matt does.
- **A schoolhouse (Matt, Dec 20).** “We will also want to build a schoolhouse into the village as well.” It goes in with the children. On the visitor map it is the Little Sprouts Learning Center; the town calls it the schoolhouse. It has a teacher, a new named person with a routine of their own. Where it stands is set when the map is locked in phase 3, and it counts toward the town’s enterable buildings.

**Diving and the water (Matt’s cards, Dec 20).** “Need diving equipment. Need other fun water related activities since this world has a lot of marshes and stuff. Diving and looking for salvage should be a job but you could also find cool things to trade down there or things you need to upgrade your equipment. Maybe there are creatures in certain areas of the water that you have to worry about. There could even be legendary creatures to kill.”

- **Where the gear comes from.** For the story dives in quests 2 and 3, Royce’s crew lends the player a mask, weight belt and fins, and hands out its sealed old-world lamps. After quest 3, Beau gives the player an old kit of their own and says Royce pays for anything worth bringing up. That opens the salvage diving job.
- **Gear the player owns and upgrades.** A mask (see farther in murky water; better masks see farther). A lamp (sealed old-world lamps light the dark and scare off some creatures; better lamps reach farther). A weight belt and fins (sink fast, swim faster). Old-world air: a rare rebreather or tank for much longer dives, found late and never sold.
- **The diving job.** Salvage runs as a paid town job, with the other town jobs: dive wrecks and the harbor bottom and bring up what’s worth selling to Royce. Down there are also things to trade and parts for upgrading gear.
- **Creatures in the water.** Some waters have creatures to watch for, like quest 2’s eel-thing that backs off from a light. They go in with the creatures.
- **On the marsh.** Traps for crabs and eels, set and checked later, with the catch sold or cooked. Spearfishing on a dive. A flatboat pushed with a pole through marsh channels where rowboats can’t go (still no engines). Breath-hold dares at the pub, for bets.
- **Phase 7, with the legendary beasts and crafting.** Legendary water beasts to hunt, and upgrading dive gear at a workbench from what’s found.
- **Before that.** Quests 2 and 3 are built in phase 6, after diving, so the crew’s loan and Beau’s gift use the phase 5 gear.

**Fat for lamp fuel (Matt’s card, Dec 21).** “People should also be able to use the fat from animals for oil lamp fuel too.” Fat from hunted animals, and fish oil, rendered at a hearth into lamp fuel: smokier and dimmer than bought oil, but it burns. It goes in with hunting and cooking (Survival). The trading ships that call are set in the Story lock’s “Lore: trade and money”: the Port Sable trader (last stop before winter), an oil barge, a Company supply ship and a doctor’s boat.

### Fighting and the wild dog

Since Dec 17 you, a townsperson and the creature take and give blows by one sum, on the same character sheet. Matt chose simple fighting now (Dec 17); swings with weapons, aiming and blocking stay in step 5.

| Part | How it works |
| --- | --- |
| One sum for every blow | A blow lands 75% of the time, more with the attacker’s Melee, less with the target’s Agility. How hard: the attack’s own damage (a punch 5 to 9, a bite 8 to 13), times the attacker’s Strength and Melee, less with hurt arms. Armour takes its share. Nearly half the blows that land are on an arm or a leg. Each blow thrown trains Melee |
| You | F puts your fists up. A click punches, left then right, about two a second. The punch lands on whoever your crosshair is on within reach, so you look down at a dog to hit it. Fists down, a click still shoves |
| What you see | A panel at the top shows who you are fighting, their health and what the last blow did. A blow that lands on you jolts your view and flashes the edges red. There is no sound yet. Nobody lands a blow while the menu or your pack is open |
| At no health | You black out and come to outside the pub with 30% of your health. Nothing is taken. Changed in step 7 (D-095): what kills you loads your last save, and a knockout by a person’s fists has you come to where you fell |
| Townsfolk | Hit, a person flinches. About half then stand and hit back, slower than you; the rest run, and anyone under 35% health runs. At no health a person is knocked out for about half a minute, then gets up with a third of their health. Townsfolk never start a fight |
| The wild dog | It lives on the wet ground west of the lane to the beach and wanders within 7 m of home. From 10 m it watches you. From 5 m it lowers its head and growls, and a line of text says so. If you stay within 2.4 m for more than a second, or hit it, it bites about every two seconds. It chases up to 20 m from home, runs when under 35% health, and dies at no health |
| Not saved yet | A knocked-out person, a hurt or dead dog and a fight under way are forgotten when you leave the place. A new dog is there when the town loads again. Step 7 didn’t include them (see Step 7 as built), and Matt’s card of Dec 19 puts them in phase 4, with bodies that stay |

**The dog’s shape.** Matt asked for a mutated wild dog (Dec 17), made by Meshy with its game character set: a picture in the game’s style, a low-triangle shape painted from the picture, a four-legged skeleton and about eight moves. It is in the game since Dec 17, with its own walk, run, idle, alert, growl, sniff, howl, a pounce for the bite, and a death. It cost 54 Meshy credits in all.

**Numbers are a first pass,** to be tuned in play: the dog has 70 health and you have 100, a punch takes about 6 and a bite about 10.

**Check on the Chromebook**

- [x] Walk west from the lane to the beach: the dog is on the wet ground, wandering and sniffing
- [x] Walk towards it: it watches you from about 10 m and growls, with a line of text, from about 5 m
- [x] Stand next to it: it bites within a couple of seconds, and your view jolts and flashes red
- [x] Press F, look at the dog and click: the panel at the top shows its health going down
- [x] Hurt it badly and it runs; finish it and it falls and stays
- [x] Punch a townsperson: they flinch, then hit back or run
- [x] Let the dog take all your health: you black out and come to outside the pub
- [x] The frame counter stays at 30 during a fight

**Open question for Matt:** the design brief says anyone can die for good. With fists, people are knocked out instead. Whether a beating can kill, and what the town does about it, waits for witnesses and the law in step 5.

### One clean look for every menu

Matt asked on Dec 16 for the interface to be cleaned up and one look used across the game’s menus: the pause menu, the pack, the health bar and the character creator’s side panel, and every screen added later. It is not urgent. It is planned for step 8, where the employee-handbook interface is built: one shared style is made there and those four are moved onto it. Until then a new screen reuses the styles the game already has and adds none of its own.

Menus that work with a controller are part of this (Matt, Dec 17: “I have no ability to navigate menus while using a controller … we should include it at some point”). The shared menu style is built once with controller support in it: the pause menu, the pack, waiting and sleeping, and the character creator. Until step 8 those screens need the mouse.

Matt, Dec 19, after playing step 7: “Right now the pause menu is kind of a jumble, which I’m okay with for now since it will get updated and more organized soon.” Putting the pause menu in order is part of this work in step 8.

### Lived-in set pieces

Matt asked for homes and living quarters that feel lived in, with stoves, washbasins, a toilet, bathtubs and the like. Some are used and some are only there to look at. They are built in code from textures the game already has, so they don’t break the art hold.

- **Built Dec 16:** a cast-iron stove with a kettle, against a wall under each building’s real chimney or pipe (people use it); a dry sink with a tin basin, pump and plate rack (people use it); a tin bathtub with a bucket; a privy with a moon cut in its door; a double bed for two. In the house by the pub, the stove, sink and Eli’s bed are downstairs. Odessa’s room upstairs has the double bed, a washstand and the tub. The store’s back room has the stove and sink. Three privies stand behind the house by the pub, the pub and the store. Every house’s chimney now comes up at the back wall, so the stove can stand against it.
- **Still wanted:** a washstand with a jug in every bedroom, including the pub’s upstairs and the store’s back room; a chamber pot under the beds; pegs with coats and boots by the door; firewood by each stove; curtains, rugs and pictures on the walls; jars and tins on shelves; a wash line outside the houses. Most can be built the same way. Cloth that looks right (curtains, clothes on pegs) may need new pictures after the art hold.
- **Bedrooms (Matt, Dec 16):** in two-storey houses, the bedrooms are upstairs. A bed goes downstairs only where the story puts someone there (like Eli) or the home has one floor. A couple shares a double bed, with a sleeping place on each side.
- **Art pass after phase 1 (Matt, Dec 16):** props on the back walls of shops and other buildings that match what each sells or what the place is, and the fish a little more detailed (a shape of their own if that works better).

### Signs still to make

Every building with a trade shows its sign, and houses carry none. The build fails if a built shop is missing its sign (`src/models/trade-signs.json`). The pub (fish and tankard), the store (scales) and the tidal plant (anchor) have theirs. The clinic (mortar) and a mechanic’s workshop (gear) are drawn and wait for their buildings. These still need drawing after the art hold, for Matt to confirm then:

- **Council hall:** a name board for the Harbor Council.
- **Visitor center:** a name board over the porch. It has the company sun and Betty’s poster but no name.
- **The Cult’s office** in the visitor center: a door sign or painted board, for when the Council grants it.
- **The store’s gable board** and **the tidal plant’s roof board:** both are blank now and could take lettering.
- **The other workshops:** one sign for each trade, once the five homes or workshops have their trades.
- **Goodhaven welcome sign** at the edge of town, in the company’s cheerful style.
- **Signposts** in the square pointing to the harbor, the plant, the pub and the store.

### Light and the colour filter

Matt asked for better lamps, warmer light, a shine on glass and a filter (Dec 16). Decided by card:

- **Electric bulbs on the tidal plant.** The ceiling lights inside are bulbs under green enamel shades, and each gives a real warm light. A place has at most 4 lights, counting the fire, because each one costs drawing time. All bulbs follow the plant’s power. Now and then they sag and flicker for a moment, and the story’s blackout can turn them off. Oil lamps and candles are the backup for the blackout, still to make. Street lamps aren’t on the plant’s power yet.
- **Shine:** bottles, glass panes and the window panes catch each lamp and faintly reflect the room. The stove, tub, kettle, pots and pewter have a dull sheen. Outside, tin roofs and rusted iron stay matte.
- **Goodhaven grade:** a colour filter that is on by default and can be switched off in the menu. It adds a little less colour, an amber warmth (warmer inside), softer bright lamps, a touch more contrast and dark screen edges. It costs almost nothing. Glow that bleeds off lights (bloom) was left out because it’s too costly on the Chromebook. It could be offered on the stronger-computer setting later.

### The Chromebook run of Dec 17

Matt’s benchmark run of Dec 17 meets the budget at the Chromebook’s default settings: 75% sharpness, shadows off, high detail, steady 30.

| Measure | Result |
| --- | --- |
| 50 people at steady 30 | Every frame on the 33 ms beat. The game’s own work takes 10.9 ms of its 24, the graphics chip 11.3 ms of its 22 |
| 100 people at steady 30 | Every frame on the beat; the worst frame took 34 ms |
| People, frame rate uncapped | 25 people 60 a second, 50 people 59.6, 75 people 50, 100 people 42 |
| Town size, 50 people | 9 and 23 buildings in view 60 a second, 37 buildings 52, 51 buildings 54 |
| The pub | With its own 27 loose things 51 a second. With 52, 102 and 202 a flat 30, every frame on the beat |
| Loading | The pub 239 ms, the store 115, a house 56, the town 602 |

Two decisions followed (Matt, Dec 17):

- **The sea keeps its fine waves everywhere.** The real sea and sky cost about 0.8 ms of the graphics chip’s 22, so trimming them by distance is not built.
- **At most 100 loose things in a room.** At 102 the game’s work is 15.3 ms of 24; at 202 it is 21.2. No place is built with more, and at the limit the game refuses to put one more thing down, with a line saying why.

A town much bigger than today’s 51 buildings needs the loading-in-pieces work that step 1 holds for when the map grows.

### Wet stones on the beach

Since Dec 17 the beach’s stones are darker where a wave has just been, and dry off in patches over 3 to 7 seconds as the water pulls back (Matt, Dec 16). The game works it out from the waves themselves, so nothing is stored. It costs a little drawing work on a strip about 2.5 m wide along the water and nothing anywhere else. Only the ground darkens, not the sea wall or the rocks.

**Check on the Chromebook**

- [ ] Stand at the waterline and watch a few waves: is the dark strip too faint, too strong or about right?
- [ ] The frame counter stays at 30 while you look along the waterline

### Saved for later: the shore

Matt asked for these on Dec 16, to be done later. No step is chosen for them yet.

- **Sea wall meets the beach:** the gap where the sea wall along the beach’s east side doesn’t meet the beach is closed.
- **A beach that slopes into the water:** the beach runs down into the sea unevenly, the way a real one does, instead of one flat ramp with a straight edge at the water.

**How big the map can be, and loading by region (Dec 21, D-118).** The Story chat asked for the engine’s limits before the map lock; the build chat answered, and two outside reviews checked it. What holds: the limit is what is in view, not the map’s size. The “sending the picture” line times all of three.js’s work on the processor (every object, people’s skeletons, what is in view, sorting fire), so it has no fixed cost per draw call (0.028 to 0.053 ms in the Dec 21 benchmark). About one Goodhaven of busy things fits in any view; sparse land between can be large. Regions can join seamlessly (the plan’s system 1; 2 to 4 builds) or with a short load at narrow places (about 1 build); Matt chooses in phase 5 after a stutter test, and the map puts region edges at narrow places either way. Before loading by region is built, phase 5 runs the rest of the reviews’ tests on the Chromebook: a stretch of marsh with reeds, lamps and fire together; far landmarks drawn in a pass of their own; a stutter test across a region edge; people kept off screen; and a first download with nothing cached (56 MB today). Risks to design for: 4 GB of memory shared with the graphics, heat slowing the processor over a long session, and stutters while loading on 2 cores.

## Phase 0 status

Phase 0 is finished: Matt signed off the design brief on Dec 16. The test scene is live at [mattisoncollins621-creator.github.io/Wasteland](https://mattisoncollins621-creator.github.io/Wasteland/) and holds a steady 30 frames per second on the Chromebook with 50 people in view.

| Step | Status on Dec 16, 2026 |
| --- | --- |
| Plan, story, architecture file and decisions log in the repository | Done |
| GitHub Pages | On, published from the `gh-pages` branch |
| Navigation library | Chosen: recast-navigation-js |
| People and buildings | Done. People are Meshy shapes painted with Gemini pictures, and buildings are built in code from Gemini pictures. The town has nineteen outfits and twelve heads |
| Test scene | Published: a sample street with 50 people, from the square and visitor center down the main street to the harbor and tidal plant. Physics, a loading pub interior and a save that survives closing the browser are all in it |
| Chromebook benchmark | Done. Steady 30 with 50 people at 75% sharpness (that run had shadows on; the default, shadows off, is cheaper) |
| Design brief | Signed off by Matt on Dec 16: Design brief |

### Decided in phase 0

- **How people are made.** A shape from Meshy, painted with the character's Gemini front and back pictures, with a skeleton fitted by the repository's tools. The steps are in `docs/ART.md`.
- **Outfits and heads are separate.** Each outfit is its own body, and every person draws a head from a shared library. Small changes to the face, a slim, average or heavy build, hair colours and accessories make a few outfits look like many people.
- **Animations.** The free Quaternius Universal Animation Library (CC0) supplies walking, sitting, eating, drinking, talking, farming, chopping and carrying.
- **The house style.** A hand-painted low-poly look, with one shared style paragraph starting every picture prompt.
- **No flat surfaces.** Everything has to look like it fits in, so every surface is textured.
- **Interiors match exteriors.** A building's outside is built from its inside's floor plan. The pub is done.
- **Reuse first.** Every part built so far is in the parts catalog, `docs/CATALOG.md`, and the build fails if a new part isn't added to it.
- **Rules check themselves.** Every rule in `docs/RULES.md` has an automatic check on every build, covering flat surfaces, overlapping objects, flicker, leftovers on the graphics card and the four art rules.
- **Chromebook defaults.** 75% sharpness, shadows off and a steady 30. A graphics choice in the menu raises them on stronger computers.
- **Limits.** 50 people in view and 100 loose objects in a room.
- **Only freely redistributable assets.** The repository is public, which rules out Mixamo animations.
- **Ownership.** Every Meshy shape was made on the paid plan, so they are owned outright with no credit line. AI-made art has to be declared on Steam.
- **The character creator is a shell for now.** Every person, and later the player, is one saved look. Its screen comes later.
- **No skirts or dresses for now.** The skeleton splits anything between the legs when walking.

### Still open

- The design brief: signed off by Matt on Dec 16.
- Known flicker: done Dec 16. All 59 spots in town are fixed and the build fails on any new one (D-052).
- The trader's coat and the pub cook's apron still split between the legs when walking. This is fixed in phase 1 with the movement work.
- Men's outfits still to make: barkeep, town watchman and clinic healer.
- An install test and a sound test, both left for later.

### Decided for the design brief

These choices were made on Dec 16 and are what the brief is written from.

**Goodhaven in act one**

- **About 12 buildings to enter.** The pub, store, visitor center, council hall, clinic, tidal plant, the player’s inherited house, and five homes or workshops.
- **About 25 named people.** Each has a home, a job, a routine and things to say. The rest of the 50 in view are background townsfolk.
- **6 main quests and 10 side quests.** That is about three hours of main story and two of side quests. These numbers cover act one only.
- **The near edges outside town.** The beach, the crop fields, the edge of the marsh and one wreck to salvage. Roads lead on but are closed for now.

**Where the wish list goes**

- **Phase 1.** Basic aiming and melee swings, one town job (carrying crates at the harbor), people watching, and the rule that quests must survive a named person’s death.
- **Phase 4.** Hack-and-slash melee, the slow-motion aim mode, avoidable fights, pay for jobs, prices and doors that follow standing, and named people gone for good.
- **Phase 5.** The other town jobs, fishing, hunting, the creatures, places that tell a story, gear found nowhere else, strangers with problems, secrets about Greater Good Growers, and people talking about what the player did.
- **Phase 6.** The town looking different because of the player’s choices, starting with the council’s vote.
- **Phase 7.** Pub card and dice games, fixing up a home, legendary beasts and Easter egg events.

**Design choices**

| Choice | Decision |
| --- | --- |
| Aim mode | Slow motion: time slows while a meter drains and the player aims. Since Dec 21 (Matt), a Guns perk earned as the skill grows |
| Permanent death | Anyone can die for good, except a few people who are protected until their part in the main story is finished |
| Town changes | Dressing and people: banners, signs, lights, the Cult’s office, who stands where and what they say |
| Weapons | Guns are everywhere, as in Fallout |
| Enemies in act one | Marsh and shore creatures, rival salvagers and outlaws on the roads |
| Day length | One day and night lasts about an hour |
| Interface | Styled as a Greater Good Growers employee handbook |
| Inventory | Limited by weight |
| Passing time | Sit on a chair or bench or sleep in a bed to wait, and a wait menu anywhere the player is safe |
| Stats | A few core attributes plus about ten skills that grow with use, with perks on top |
| Skill checks | A chance to succeed, shown or hinted. The roll is set when a conversation starts, so reloading inside it gives the same result. Loading a save made before the conversation rolls again |
| Healing | Slow healing from food, rest and bandages, plus a rare old-world product that heals at once |
| Compass | Shows quest markers and undiscovered places nearby. Enemies are not shown |
| Phase 1 test quest | The pamphlets: a council member wants the recruiter’s pamphlets gone from the square. The player can ask nicely, take them at night, or refuse |

### Saved for phase 1

- People getting in and out of chairs smoothly instead of popping through them.
- People never walking through each other.
- Real actions in place of the test scene's plain standing spots.
- The player's own arms and legs in view.
- Swimming and splashes, and things that move when bumped.
- Armour, with inventory and combat.
- The character creator's screen.
- Controller support, sound, enemies following through doors, people carrying on off screen, and file export of saves.

The full history of phase 0 is in the repository's `DECISIONS.md`. The details are in `ARCHITECTURE.md`, `docs/RULES.md`, `docs/ART.md`, `docs/CATALOG.md` and `docs/ASSETS.md`.

## Decisions so far

The game is a small, deep, first-person RPG in the spirit of Fallout, built for the browser and tuned to run on an Acer Chromebook 315.

| Choice | Decision |
| --- | --- |
| Setting | A brand new world with no ties to Fireteam Arena 3D |
| Threats | Hostile people and mutated creatures. Zombies are not planned |
| Tone | Gritty with dark humor |
| Size of first version | One town and its surroundings, about 5 hours, built small to test the game. It then grows into a much longer story with faction quest lines |
| Depth | Every building can be entered, every person has a home, job and routine, quests have several solutions and change the town for good |
| View | First person only |
| Platform | Browser first, hosted as a website on GitHub Pages and installable. A Steam download can wrap the same game later |
| Loading screens | Every building loads at its door, along with caves and dungeons. Enemies can follow the player through, and people inside keep living their day |
| Saving | Save anywhere outside combat, with autosaves at doors and on sleeping |
| Dialogue | A list of full written replies to choose from, with skill checks shown |
| Fireteam | Stays a separate game and keeps getting played and updated |

## What carries over from Fireteam

The foundation is new, and Fireteam is the parts bin for everything above it.

**Comes along**

- Proven rules to draw on: reputation, witnesses, settlement behavior and trading
- The interface style, with one shared design across every screen and controller support
- Sounds and the gun handling that already feels right
- Self-contained code such as inventory logic and weapon behavior, after a check of the source
- The Chromebook limits already measured: 50 people in view and 100 loose objects in a room
- The habit of planning each phase before building it

**Stays behind**

- The single-file layout
- The flat pathfinding grid and hand-built collision
- Separate outdoor maps. The outdoors here is one continuous map, and only interiors load
- Top-down view and touch controls
- Zombies, and Fireteam's story and places

## Tools and assets

The game is built on the current Three.js with the Rapier physics engine, uses people and buildings made from Gemini pictures, is kept in a GitHub repository, and is played as a GitHub Pages website.

| Area | Choice |
| --- | --- |
| 3D engine | The current release of Three.js, using its standard WebGL renderer. Fireteam runs on a 2021 release |
| Physics | Rapier, including its built-in character controller for walking, stairs and slopes, plus loose objects and ragdolls |
| Navigation | recast-navigation-js (MIT license), chosen in phase 0. It builds a navigation mesh that handles multiple floors and steers crowds |
| Characters and animation | Each person is a shape from Meshy, painted with the character's Gemini front and back pictures, with a skeleton fitted by the repository's tools. Animations come from the free Quaternius Universal Animation Library (CC0), converted onto our skeleton |
| Buildings, furniture and props | Built in code from Gemini pictures and textured with Gemini textures, in the same hand-painted style as the people. Since Dec 15 nothing ready-made is left in the game except a few free nature props (trees, bushes, rocks), repainted with our textures |
| Project files | A GitHub repository holding every version, split into many small files and data files, with an architecture file and a decisions log |
| Hosting | A GitHub Pages website published from the repository. On a free GitHub account the repository has to be public, and a site can be up to 1 GB ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) |
| Saves | Stored in the browser, with export to and import from a file as a backup |
| Voices | A few voiced greetings per character from phase 5, full voices in phase 8 once dialogue is locked |
| Controls | Keyboard and mouse, plus controller |

### Performance budget

These are starting targets for the Chromebook, confirmed or adjusted by a test scene during the design brief.

- A steady 30 frames per second on the Chromebook, every frame on the 33 ms beat, at its default settings: 75% sharpness, shadows off (Matt, Dec 16). A menu choice raises the graphics on stronger computers
- No more than 50 people in view at once (Matt, Dec 16)
- No more than 100 loose objects in a room (Matt, Dec 16, kept after the Dec 17 run). The game refuses a 101st
- One interior or one outdoor area drawn at a time

### Not in this game

- Multiplayer
- Touch controls
- Zombies
- Vehicles (cars and trucks; rowboats you row by hand are allowed, Matt, Dec 19)
- Survival meters for hunger and thirst
- Top-down view
- See-through windows between inside and outside
- Seasons, which stay possible for later

## Build phases

Ten phases run in order, and each one ends with something playable or a locked decision.

| Phase | What gets built | Done when |
| --- | --- | --- |
| 0. Design brief | The premise, the town and the player written up. The town's size in numbers: buildings, people and quests. The navigation library and model packs chosen. A test scene on the hosted site that checks the performance budget and that models, animation, physics and saves all work | You sign off on the brief, and the test scene holds 30 frames per second on the Chromebook |
| 1. Foundation | The eight core systems below, in a test settlement: a short street with a pub, a shop and a two-story house, six people with full routines, one creature and one quest. Animated characters, basic sound and the compass are included | You can walk the settlement, enter buildings, sit down, talk, fight, finish the quest two ways, save and load, and the three standards pass |
| 2. Slice test | A short round of play on the Chromebook, then fixes. Matt has played and fixed a lot while building phase 1, so this is a short pass, not several nights (Matt, Dec 19). Already saved for it: the fire look fix and switching on the fire-damage rules | It holds a smooth frame rate and nothing feels clumsy |
| 3. Story and map lock | Full main story, factions, key people, creatures, and every place in the town and surroundings | The story and map are written down and agreed |
| 4. Core gameplay | Fuller combat with ragdolls, stealth, crime and law, skills, perks and backgrounds, gear, trading and haggling, lockpicking, and the player's condition | The minute-to-minute play is fun without any story |
| 5. Town and surroundings | Every building, person, routine and side quest. Weather, creatures and hunting, travelers on the roads, notes and scenes, trainers, fast travel, and voiced greetings | The whole map is filled in and tested area by area |
| 6. Main story | The main questline with its choices and endings, and the companion | The game can be finished from a fresh save |
| 7. Second-layer systems | A home to decorate, workbenches, deeper crafting, base building, random world events, pub games and the radio station, one release each | Each works with saves and holds frame rate |
| 8. Polish | Full voices, music, the sound mix, weather effects, menus, a tutorial and difficulty settings | A new player can start with no help |
| 9. Final test and release | Full playthrough from a fresh save, bug sweep, Chromebook check and install check | It is live on the website and installs on the Chromebook |

**Which model to use for each part (Matt, Dec 19).** Fable is saved for the core systems, where a subtle mistake spreads into everything built after it. Opus does the rest. These are starting points: step up one level, or to Fable, when a task has failed twice on the recommended setting, and step down for routine work such as adding finished lines or small fixes. A fresh chat for each phase also saves usage, because a long chat is re-read with every message.

| Part | Model and thinking | Why |
| --- | --- | --- |
| Phase 1, step 9: the phase check | Opus, high (the run in progress on Fable, extra, can finish) | Mostly running the Chromebook check, reading the time budget and ticking the done list. Little new code |
| Phase 2: slice fixes | Opus, medium. Opus, high for the body-fall stopgap, climbing out of the water and the ladder animation | Small, separate fixes with causes already found in the code. The three named ones touch bodies and movement, which later systems build on |
| Phase 3: story and map lock (the Story chat) | Opus, medium. Opus, high for hole checks and marking each act final | Planning, question cards, scripts and doc updates |
| Phase 4: core gameplay | Fable, high for crime and law with suspicion, stealth, ragdolls and trading. Opus, high for skills, perks, backgrounds, gear, lockpicking and the player’s condition | The first four are connected systems that everything later relies on. The rest is mostly data and rules on top of them |
| Phase 5: town and surroundings | Opus, high. Fable, high for anything that affects frame rate (loading areas, weather, travelers on the roads) | Mostly filling in places and people on patterns already built. Holding 30 fps on the Chromebook is the hard part |
| Phase 6: main story | Opus, high. Fable, high for tracking choices across the whole game and the endings | The scripts are final before building. Choices that must carry across 30 hours and nine endings are easy to break |
| Phase 7: second-layer systems | Opus, high. Fable, high for base building | One release each, built on finished systems. Base building touches physics, saves and frame rate at once |
| Phase 8: polish | Opus, medium. Opus, high for the sound mix, the tutorial and difficulty settings | Mostly adding finished work and tuning |
| Phase 9: final test and release | Fable, high for the full bug sweep. Opus, medium for the install check and publishing | A bug missed here ships to players |

**When to start a new chat (Matt, Dec 19).** Claude, in the Story chat or the build chat, tells Matt at the end of a reply when it is time for a fresh chat, and gives him a starter message to paste in. Fresh chats save usage and keep Claude from working from a shortened memory of a long chat.

Claude recommends a new chat:

- when a phase ends, or a step of phase 1 ends in the build chat;
- when a story act is marked final in the Story chat;
- when the chat has been summarized because it ran long (Claude can tell, and says so);
- before switching models for a different kind of work, such as moving to Fable for a core system.

Before recommending one, Claude writes everything decided in the old chat into this doc, so nothing lives only in the old chat. The starter message then carries:

- which chat it is (the Story chat or the build chat) and its standing jobs;
- the link to this doc, which tabs and sections to read first, and for the Story chat, the Storyflow project;
- for the build chat, the repo and the last published commit with its check count;
- where things stand: the phase and step, what was just finished, and what comes next;
- the standing rules that apply (the script rule, the quest rule, reviewers give notes only, and anything Matt has told that chat not to touch);
- the recommended model and thinking level for the next piece of work, from the table above.

**To do after step 9 is published: reorganize this doc by phase (Matt, Dec 19).** The Story chat splits this Plan tab into tabs, without condensing anything: a Plan tab (the brief, the phases table, the rules, the model table and this new-chat rule), a Phase 0–1 log tab (the finished build records, in order), and one tab each for Phase 2, Phase 4 and Phase 5 holding their parked notes. Each later phase gets a tab once it has notes. The Story tab is not part of this: it was split into sub-tabs on Dec 20 (Matt). It waits until step 9 is done so nothing the build chat is writing gets cut or lost; after it, the build chat re-reads the doc before its next write.

**Phases 3 and 4 overlap (Matt, Dec 21, D-115).** Phase 4 starts while the Story chat does phase 3, but only its half that needs no story: ragdolls, stealth, lockpicking, how trading and haggling work (prices, limited stock, selling stolen goods), how skills and perks grow and work, and the player’s condition (after Matt’s planning session for the KCD2-style needs). The rest of phase 4 waits until phase 3 is locked: backgrounds, crime and law with guards and suspicion, and gear and the goods each place trades, because they depend on the story, the factions and the map. Matt’s card: “Yes, start that half now (Recommended)”. Phase 4 is done only when both halves are.

Phases 5 to 7 are the long stretch, roughly three quarters of the work.

### The eight foundation systems

They are built in this order because each depends on the ones before it. Saving comes before quests so the first quest can be tested by saving partway through and loading.

1. **World and buildings.** One continuous outdoor map that loads what is near, laid out roads first. Each building is an outdoor shell with a door, plus a separate interior with floors, stairs and furniture spots that loads on entry. Navigation understands height, and people and enemies can pass through doors.
2. **Physics and movement.** Rapier handles walking, stairs, jumping, vaulting and collisions, plus loose objects that can be picked up, dropped, knocked over and thrown. Swimming and splashes come here too (Matt, Dec 15): wade in, swim, tread water. The free animation library already has the swim clips, and the water level set up in phase 0 is the one they use. Anything that would move in real life moves (Matt, Dec 15): a sign you walk into swings, hanging lanterns and banners sway, gates open, and small things like bottles, buckets and mugs can be knocked over. Until then, every part that will move is built as its own piece of its model so it can be hinged later.
3. **One shared character model.** Player, people, creatures and followers all use the same health, inventory, gear and stats, and are animated from the first build.
4. **Clock and schedules.** Day and night, with every person given a home, a job, a bed and a routine made of visible actions at spots one person can claim. The player can use those spots too. A cheap version runs for anyone not on screen, including people inside buildings the player is not in.
5. **Senses and memory.** People and creatures see, hear and remember, which drives stealth, witnesses and combat awareness.
6. **Factions and reputation.** Who owns what, down to items and beds, who likes the player, and how that changes prices, guards and hostility.
7. **Save and load.** Save anywhere outside combat, autosaves at doors and on sleeping, versioned saves from the first release, and export to a file.
8. **Quests and dialogue.** Quests built from real people and objects, with choices, skill checks and permanent results. Conversations offer full written replies. All of it is stored as data files.

Basic shooting and melee arrive with systems 2, 3 and 5 and are deepened in phase 4. The shared interface design and basic sound are built alongside the eight systems.

## Standards the game must meet

Three problems from Fireteam are treated as rules of the engine, each with a check that runs on every build.

| Problem in Fireteam | Rule in this game | How it is checked |
| --- | --- | --- |
| People cluster together | Every activity happens at a spot only one person can claim: a chair, a workbench, a guard post, a place at the bar. People keep personal space while walking, and only a few enemies attack at once while the rest take cover or flank | A test fails if more than three people stand idle within a few meters of each other |
| Routines exist but can't be seen | No routine step is "stand here". Each step is a visible action at a real object: hammering at a bench, cooking at a stove, carrying a crate, eating at a table, sleeping in a bed. Routines run along the streets the player uses | A test follows each person through a full day and fails on any step with no action or object |
| Quest objects are missing or imagined | A quest can only be written by pointing at people and objects that exist in the world. Those objects can be carried, stolen, broken or moved, and the quest reacts | The build refuses any quest that names something not placed in the world |

The test settlement in phase 1 has to pass all three before phase 2 starts.

## Town and building rules

The town is laid out from its roads, and every building is a loaded interior with an owner and a purpose.

- **Roads first.** The road network is drawn before anything else and has to make sense: a main street, side streets, and roads that lead somewhere.
- **Buildings on lots.** Each building sits on its own lot facing a road, with its door on that side. The build rejects any building that overlaps a road or another lot.
- **Interiors load at the door.** Loading keeps the town from being drawn while the player is inside, so interiors can be fuller and busier. Windows are not see-through between inside and outside.
- **Doors don't stop the world.** Enemies chasing the player follow through a few seconds later, and people who walk inside carry on with their routines.
- **Lived in.** Every building has an owner, a use, and furniture and belongings that match who lives or works there.
- **Places have a life.** In a pub, people drink, eat, talk in pairs, play cards and tend bar, each at a real spot.
- **The player can use what people use.** Any chair, stool or bed a person can use, the player can too.
- **Peace by default.** Most townspeople are not fighters and spend their day working, resting and talking. Combat is an event, not the normal state.

## World rules

The game is an RPG about living in and changing a town, not a survival game, and everything in it has a cause.

**Economy**

- **A reason to exist.** The town's water, food and power come from places the player can see, and those can be threatened.
- **Limited shop stock.** Traders have finite goods and money, restocked by caravans that really travel.
- **Everything is owned.** Items and beds belong to someone, and taking them is theft if a witness sees it.

**People**

- **They react to the player.** A drawn weapon, trespassing, clothing and reputation all change how people respond.
- **They know each other.** Families, friendships and grudges exist, and people talk about things that happened.
- **Law and guards.** Crimes bring fines, jail or a bounty, not the whole town attacking.

**World**

- **Creatures with habits.** They have nests and territory, and they hunt, sleep and flee.
- **Travelers on the roads.** Wanderers, traders and strangers travel the roads with somewhere to go, and the player can run into them.
- **Loot fits the place.** Medicine is in the clinic and tools are in the workshop.
- **Clutter can be picked up.** Cups, plates, bottles and other everyday junk can be taken, carried and dropped, useful or not.
- **A small glow on things worth taking, and nothing more.** Weapons, rounds, notes, gear and aid have the soft pool of warm light under them built in step 5, because it makes them easier to see (Matt, Dec 19). No beams, outlines or bright markers, and everyday junk has no glow.
- **Time matters.** Shops keep hours, wounds take time, and urgent quests don't wait forever.

**The player's condition**

- **It works like Kingdom Come: Deliverance.** Sleep, food, cleanliness and clothing affect how people treat the player: prices, persuasion, and whether guards and strangers trust them.
- **It is not a survival meter.** Being tired, hungry, dirty or bloody makes things harder and people colder, without a constant fight to stay alive.

## Sound and weather

Sound is built from real recordings and judged by ear in a test room, and weather is driven by a climate table that matches the setting.

**Sound**

- **Real recordings.** Sounds come from licensed sound libraries or from recordings made at home, not from tones generated in code.
- **Variation.** Each common sound has several versions and slight pitch changes, so footsteps and gunshots never repeat exactly.
- **Position and space.** Sounds come from where they happen, get quieter with distance, and are muffled through walls. Interiors sound different from the street.
- **Surfaces.** Footsteps change on wood, dirt, metal and gravel.
- **Ambient layers.** Each place has its own background by time of day: wind and insects outside, murmur and glasses in the pub, rain on the roof indoors.
- **Music.** Tracks come from royalty-free or licensed sources and are chosen in phase 8, along with the radio station's playlist.
- **A sound test room.** One screen plays every sound in the game on demand, so each can be approved, swapped or turned down by ear.

**Weather**

- **A climate table.** The setting decides which weather exists and how often: clear, overcast, rain, storm, fog, wind, and anything special to this world.
- **Gradual change.** Weather builds and clears over time, with light, sky and sound changing together.
- **It affects the world.** People head indoors in rain, visibility drops in fog, and storms cover the sound of footsteps.
- **Cheap by design.** Effects are built for the Chromebook from the start, with most of the look coming from light, fog and sound.
- **Seasons are optional.** A season would only change the climate table, day length and colors, so it can be added later without rebuilding anything. Update (Matt’s card, Dec 21): seasons are now set by the story. Each act or stretch of quests sets the season (climate table, day length, colors, routines and the store’s stock), with no running yearly cycle: act one is late fall, its end and act two are the Surge season and winter. The seasons and holidays are in the Story lock’s “Lore: the calendar and customs” and the Game needs list. Built in phase 5 with the weather.

## Player features

These features come from Bethesda games, Kingdom Come: Deliverance and Fireteam, and each is assigned to the phase where it gets built.

| Feature | What it is | Phase |
| --- | --- | --- |
| Compass | A compass bar at the top of the screen that shows quest markers and undiscovered places nearby, without enemies | 1 |
| Starting background | A choice of who the player was before, setting starting stats and some dialogue | 4 |
| Learn by doing | Skills rise as they are used | 4 |
| Perks on level-up | One special ability chosen each level | 4 |
| Lockpicking | A short skill-based minigame for doors and containers | 4 |
| Haggling | Bargaining over prices, shaped by reputation and appearance | 4 |
| Stolen goods | Pickpocketing, items marked as stolen, guard searches, a fence | 4 |
| Trainers and skill books | People who teach for pay, and books that raise a skill | 5 |
| Hunting | Different animals give different rewards: meat, hides and parts worth selling or crafting with | 5 |
| Travelers on the roads | Wanderers, traders and strangers who travel the roads with somewhere to go and can be run into | 5 |
| Notes and terminals | Journals, letters and old computers with small stories and clues | 5 |
| Scenes without words | Rooms arranged to show what happened there | 5 |
| Fast travel | Travel to places already discovered | 5 |
| Diving | Swimming under the water (Matt, Dec 16): murky water you see a few metres into, a low-detail bottom that loads only when your head goes under, and things that sank can be found again. Shallow water such as streams and ponds is partly see-through over the ground that is already there. Quests 2 and 3 need diving, and act one’s main quests are built in phase 6, so phase 5’s diving is ready before them; the diving job, owned gear and finds are phase 5 too (Matt, Dec 20; see Diving and the water, under Parked for phase 5) | 5 |
| A companion with opinions | One follower who comments on places and reacts to choices | 6 |
| A home to decorate | An owned place where collected items can be set out | 7 |
| Workbenches | Real stations for modifying weapons, repairing gear and cooking | 7 |
| Deeper crafting | Making gear from gathered materials, beyond workbench mods and repairs | 7 |
| Base building | Building walls and structures, beyond the home | 7 |
| Random world events | Things that happen without the player: a caravan is attacked, a stranger arrives, a creature wanders into town | 7 |
| Pub games | Dice or cards against townspeople for money | 7 |
| A radio station | Music and a host who reports on what the player has done | 7 |

## Growing the game after the first version

The first version is act one of a much longer story, and the full game adds faction quest lines that decide the ending.

**Where the story is headed**

- **A much longer main story.** The finished main story runs about 30 hours, not counting faction and side quests. Each part is played before the next is written, so quests can be added where the story feels thin.
- **Joinable factions.** There are five: the Harbor Council, the Cult of the Greater Good, the Marsh Folk, the Rangers and the Gator Gang. Each has its own long quest line that fits who they are and what they want, and the player is free to join, betray or ignore any of them. The first version needs only the Harbor Council and the Cult.
- **Factions shape the ending.** Joining a faction changes how the main story ends, the way siding with a faction does in Fallout.
- **An ending without a faction.** The player can finish the story on their own terms.
- **Side quests worth doing.** Every side quest has its own story and at least one real choice, and no two share the same task pattern. There are no repeating fetch or kill jobs.

**What the first version does to prepare**

- The full story is outlined at the story lock in phase 3, so the first five hours are written as its opening act.
- The factions appear in the first version as groups with people, places and opinions, before their quest lines exist.
- The quest system tracks faction membership, standing with each group and the choices that feed the ending from the first release.
- The map leaves roads leading out of the town's surroundings toward places added later.
- Saves carry forward, so a first-version character continues into the longer story.

**Assumed for now, confirmed at the story lock**

- The no-faction ending stays possible in every act.
- The map grows by adding a smaller home for each faction in the land around the town.
- The longer story arrives act by act.

## Phase 1 sound checklist

These are the sounds phase 1 needs, added over time and ticked off once each is approved by ear in the sound test room. Search terms are in brackets. Every sound has to be licensed for a public repository.

### Fighting and guns (most needed)

- [ ] Punch: fist on face or body, light (FGHT, Punch, Hit)
- [ ] Heavy punch: a deeper body thud
- [ ] Punch on a guard: fist on a forearm, or a muffled slap
- [ ] Swing and miss: a short whoosh (WHSH, SWSH, Swish)
- [ ] Body falling: a person hitting dirt (FGHTBf, Bodyfall)
- [ ] Revolver shot, close (GUN, Pistol, Revolver)
- [ ] Gunshot far away: the same kind of gun at a distance, with an echo
- [ ] Bullet passing by (BLLT, Whiz, Flyby)
- [ ] Bullet hitting wood (Bullet Impact, Ricochet)
- [ ] Bullet hitting dirt
- [ ] Bullet hitting stone
- [ ] Bullet hitting metal
- [ ] Bullet hitting a body (Flesh, GORE)
- [ ] Empty click: the hammer on an empty chamber (Dry Fire)
- [ ] Reload: cylinder open, rounds going in, cylinder shut
- [ ] Blood: a wet splat (GORE, Splat)
- [ ] A limb dropping

### Movement

- [ ] Footsteps on dirt or gravel (FEET, Footstep)
- [ ] Footsteps on wooden boards
- [ ] Footsteps on stone
- [ ] Landing from a jump
- [ ] Splash going into water (WATR, Splash)
- [ ] Swimming strokes

### The dog

- [ ] Growl (ANML, Dog)
- [ ] Bark
- [ ] Snap or bite
- [ ] Yelp

### The world

- [ ] Wooden door opening
- [ ] Wooden door closing
- [ ] Hanging sign creaking (Wood Creak)
- [ ] Crate set down
- [ ] Crate knocked over
- [ ] Picking up a small thing
- [ ] Coins, for getting paid
- [ ] Chair scraping

### Background

- [ ] Distant waves (WATR, Waves)
- [ ] Water lapping at a quay (Lapping)
- [ ] Wind, lower and rougher than the current one
- [ ] Pub room: a quiet murmur of a few people (Walla, Crowd Small)
- [ ] Stove or fire crackling
- [ ] Night in a worn harbor town, chosen by ear

## Your side work

Four setup steps come before anything is built. The story and the wish list are yours to write alongside the build, and rough notes are enough for both.

### Setup

- [x] Pick a working title: Wasteland.
- [x] Create a new public GitHub repository named Wasteland on your existing GitHub account.
- [x] Make sure Claude's GitHub connection can reach the new repository.
- [x] Turn on GitHub Pages for the repository, done together at the start of phase 0.

### Story

The first three items are needed for the design brief in phase 0. The rest are needed by the story lock in phase 3. Everything decided so far is written up in the Story tab.

- [x] **The premise.** What ended the old world, how long ago, and what the world is like now.
- [x] **The town.** Its name, who runs it, what it lives on and what it is afraid of.
- [x] **The player.** Who they are and why they arrive in this town.
- [ ] **Factions.** Five groups, what each wants, and why they can't all have it. All five are named, and the Harbor Council and the Cult are described.
- [ ] **The main conflict.** The problem the player gets pulled into and the ways it could end. The opening and the end of act one are decided.
- [ ] **Key people.** About ten characters with a line each on who they are and what they want.
- [ ] **Creatures.** What mutated, what it looks like and where it lives.
- [ ] **The humor.** A few examples of the dark humor you have in mind, from games, shows or your own ideas.

### Wish list

- [ ] A running list of things you want to see or do in the game, in any order.
- [ ] A mark on each one: must have, nice to have, or someday.
- [ ] Moments from other games you'd like this one to match, with what made them work.

Each wish-list item gets placed into a phase, or parked with a reason, when the brief is written.

**Matt's wish list so far (Dec 16, from question cards; each item now has a phase, listed under Phase 0 status):**

- **Downtime in town:** pub nights (drinks, card and dice games, gossip), working a town job for pay (nets, unloading boats, salvage runs), fishing and hunting, fixing up a home. Also small things to do: people watching, and the choice to just go and explore, things that make you feel like you're making up your own quest.
- **Fights:** real-time aiming, plus a pause-and-aim mode like Fallout's V.A.T.S. Melee should be hack and slash like Oblivion or Skyrim. Many fights should be avoidable (talk, sneak, bribe or scare your way out).
- **Exploring:** places that tell a story through what's left behind, gear found nowhere else, strangers whose problems turn into quests, secrets about Greater Good Growers, and random Easter egg events (aliens or similar).
- **The town reacts:** people talk about what you did, the town looks different because of your choices, doors and prices open or close with your standing, and named people can be gone for good.
- **Creatures:** company products gone wrong, pack hunters, a few legendary beasts, and animals that mostly leave you alone unless you get close.
- **Never:** choices that don't feel like they matter.
- **Moments to match:** when Kingdom Come turned out not scary or hard but fun and rewarding: the story, the environment, a world that felt alive. Oblivion, one of his first RPGs: choices that changed the world around him, and the sandbox feeling.

### Voices

These are needed by phase 5, when voiced greetings go in.

- [ ] Decide whose voices will be used.
- [ ] Get each person's permission to have their voice cloned and used in the game.

**How the lines get voiced** (Matt, Dec 20). Matt uses Ludo.ai for voices, and nobody types or reads every line. The build chat writes a tool that pulls every spoken line out of the final scripts with an ID, the speaker and any delivery note (“whispering”), sends them to Ludo in a batch, and saves each clip under its ID for the game to find. A changed line is the only one redone. Cloned voices come from a sample recording uploaded once; Matt reads lines himself only where he wants his real voice, one line at a time on screen with nothing typed.

- Ludo’s API, MCP server and command-line tool come with its Pro and Studio plans, not Indie. Matt moved up from Indie for this project on Dec 20. Without them, lines go in one at a time through Ludo’s site. [Ludo voice generator](https://ludo.ai/tools/ai-voice-generator-for-games), checked Dec 20.
- A cloned voice costs 10 Ludo credits per 1,000 characters (a preset voice 5), at least 0.5 per line. Lines take up to 1,000 characters.
- Before voicing: every voiced line that says the player’s first name is generated twice, once as Jonah and once as Wren (Matt, Dec 20), and every “(mother)” line is generated twice, once for each parent.

## How we work

Every phase is planned before it is built and checked on the Chromebook before the next one starts.

- **Plan first.** Each phase opens with a short plan, and open choices come to you as a questionnaire in chat.
- **Model and thinking mode.** Each phase plan names which to use. Planning runs on Opus at extra, building on Opus at high, and small fixes on Sonnet at medium.
- **A fresh chat per phase.** Each phase starts in a new chat that opens the repository and this plan. The repository's architecture file and decisions log carry everything forward, so nothing depends on chat history.
- **Test every release.** Automated tests run with each build, and a short play check follows each release.
- **Every release goes live.** Each release is saved to the repository and published to the website, so the game being played is the game in the repository.
- **Chromebook is the target.** Frame rate is checked there every release. Nicer graphics are an optional extra for stronger computers.
- **Content lives in data files.** Quests, items, people and dialogue sit apart from the engine, so new content can't break it.
- **Saves never break.** Every save carries a version, and each update converts older saves.
- **Finish before adding.** A system or area is finished and tested before the next one begins.
- **Push back first (Matt, Dec 20).** Before building or writing anything Matt asks for, Claude checks it against this plan. If it disagrees with the plan, or it is work a later phase will replace, Claude says so before starting: which part of the plan, what would be thrown away, and what it would do instead. Then Matt decides. This goes for every chat: planning, story and build. Matt: “I can always push back of course but I also don’t always know for sure if what I’m asking for goes against the plan.”

### The script rule

Every piece of dialogue goes through the same steps before the build chat uses it (Matt, Dec 19).

1. **Draft.** The Story chat writes it in the Story tab, with who is speaking, the replies, the skill checks and the directions for the game.
2. **Check against the game.** The draft is checked against what is built and what is already decided, so nobody contradicts the world, the routines or an earlier line.
3. **Outside review.** Matt gives it to two other AI reviewers with the review prompt, in fresh chats. They give notes only and never rewrite.
4. **Revise.** The Story chat revises from the notes Matt agrees with. Notes that more than one reviewer raises count most.
5. **Read aloud.** Matt reads it aloud and flags any line that is awkward to say.
6. **Mark it final.** The script is marked final in the Story tab. The build chat only uses scripts marked final.

### The quest rule

Matt set this on Dec 19, after planning act one’s first quest this way. Every quest is planned in this order, in the Story chat, before the build chat builds it. Steps 6 to 8 are the script rule above, applied to the quest’s words.

1. **Background.** The stakes, factions and motives this quest needs, and nothing it doesn’t.
2. **Outcomes.** How the quest can end, and what each ending changes afterwards. The game’s own endings are sketched once, before the quests that lead to them.
3. **Beats and gameplay.** Each beat set beside what the player is actually doing in it (walking somewhere new, searching, sneaking, a fight, a choice). The minutes are added up against the quest’s budget, and the optional parts are marked (Story tab, “Story lock” sub-tab, “The pacing budget”).
4. **Hole check.** The timeline, who knows what, and anything a player could skip or break by accident, checked before any dialogue is written. Then outside reviewers (ChatGPT, Gemini and Storyflow’s AI) look at the plan and the hole check, notes only, and Matt picks the fixes before step 5 starts (Matt, Dec 20, from quest 3 on).
5. **Lore and continuity.** What has to be planted now so later payoffs feel earned, and what this quest must stay consistent with.
6. **Dialogue and barks.** The conversations, scene by scene, plus barks: the short lines people say in fights and while the player is passing, which carry lore without stopping play. Plus the player’s asides: the short lines Jonah or Wren says to themself outside conversations (Matt, Dec 21; see Talking mouths).
7. **Review.** The Story chat’s own check against the plan, then two outside reviewers who give notes only, then a revision.
8. **Read-aloud and trim.** Matt reads it aloud. Long speeches are cut hard, toward a third shorter, because players skip what runs long; short lines are left alone. Then it is marked final.
9. **Hand-off.** The assignment sheet, new names for the visitor map, what the quest needs from the game and the map, and what it leaves open for the next quest. The Storyflow map is brought up to date. The Storyflow rule (Matt, Dec 20): the board is updated at every quest’s hand-off and after any lore decision; at the end of each act the whole board is checked before the outside reviewers read it over; and a quest’s temporary review cards are removed once it is final. The needs check (Matt, Dec 20): every hand-off has a table of what the quest needs from the game, in six groups (equipment, quest items, mechanics, places and set pieces, animations and sounds, people and their states), and each row also goes into the Game needs sub-tab of the Plan, with where it is first needed, where it is used again, its phase and whether it is built. Side activities add their rows the same way, so pieces are reused. When the build chat starts a phase, it reads that phase’s rows.

The voice rules that every script follows are at the top of “Step 8: everyday conversations” section, in the Story tab’s “Phase 1 and step 8 scripts (final)” sub-tab: how each person sounds, the accent, and the swearing.
