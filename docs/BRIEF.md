> Copy of the "Design brief" tab of the plan doc (revision 5, Dec 16): signed off by Matt on Dec 16; step 1 note added the same day (D-059).
> The living version is https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt#a780e067-11c9 - refresh this copy whenever the tab changes.

# Design brief

Written Dec 16, 2026 from the choices in the Plan tab (“Decided for the design brief”), the Story tab and the Chromebook benchmark runs. It locks what phase 0 decided and what phase 1 builds. **Phase 1 starts only after Matt signs off at the bottom.**

## The game in brief

- **What it is.** A small, deep, first-person RPG in the spirit of Fallout, played in the browser and tuned for an Acer Chromebook 315.
- **The premise.** Two hundred years ago a solar storm set loose Greater Good Growers’ engineered crops and animals, and they remade the coast. The company’s cheerful slogans still hang over the ruins, and that is where the dark humor comes from.
- **The town.** Goodhaven, a company show village living on fishing, a crop only it can grow, salvage and harbor trade. A split Harbor Council runs it, its tidal power plant is failing, and the Cult of the Greater Good offers to fix the plant in return for a foothold.
- **The player.** Comes home for a parent’s funeral, inherits a house and the family’s deciding seat on the council, and decides where the town goes.
- **The first version is act one.** About five hours, ending when a stranger arrives. The full story grows to about 30 hours. The story itself lives in the Story tab, and this brief doesn’t repeat it.

## Goodhaven in act one

| What | Size |
| --- | --- |
| Buildings to enter | About 12: the pub, store, visitor center, council hall, clinic, tidal plant, the player’s inherited house, and five homes or workshops |
| Named people | About 25, each with a home, a job, a routine and things to say. The rest of the 50 in view are background townsfolk |
| Quests | 6 main and 10 side quests: about 3 hours of main story and 2 hours of side quests |
| Outside the town | The beach, the crop fields, the edge of the marsh and one wreck to salvage. Roads lead on but are closed for now |
| People in view at once | At most 50 |
| Loose objects in a room | At most 100 |
| Factions in act one | The Harbor Council and the Cult of the Greater Good |

**Already standing in the test scene:** the pub, inside and out, plus the store, visitor center, tidal plant and five houses as outsides. **Still to build:** the council hall, the clinic, and the insides of everything but the pub. Phase 5 builds them all, and phase 1 builds only the two insides its test needs.

## Design choices

| Choice | Decision |
| --- | --- |
| Aim mode | Slow motion: time slows while a meter drains and the player aims |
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

**The rule behind every choice: no choice that doesn’t matter.** That is Matt’s one “never”. Every quest choice changes something the player can later see or hear: a person, a place’s dressing, a price, a door, or what people say.

## Where the wish list goes

| Phase | Wish-list items |
| --- | --- |
| 1. Foundation | Basic aiming and melee swings, one town job (carrying crates at the harbor), people watching, and the rule that quests must survive a named person’s death |
| 4. Core gameplay | Hack-and-slash melee, the slow-motion aim mode, avoidable fights, pay for jobs, prices and doors that follow standing, and named people gone for good |
| 5. Town and surroundings | The other town jobs, fishing, hunting, the creatures, places that tell a story, gear found nowhere else, strangers with problems, secrets about Greater Good Growers, and people talking about what the player did |
| 6. Main story | The town looking different because of the player’s choices, starting with the council’s vote |
| 7. Second-layer systems | Pub card and dice games, fixing up a home, legendary beasts and Easter egg events |

## Phase 1: the foundation

Phase 1 builds the eight core systems in a test settlement and proves them with one quest.

**The test settlement** is the sample street that already exists, with the pub, the store and a two-story house, and the harbor at the end. Phase 1 adds:

- The store’s and the house’s insides, put together from the parts catalog.
- Six named people with a home, a job, a bed and a visible routine.
- One creature at the edge of town.
- The pamphlets quest.

The other townsfolk stay as background walkers, so the time budget below is tested with 50 people in view.

| System | What phase 1 builds | How it is shown |
| --- | --- | --- |
| 1. World and buildings | The street as one map, the store’s and house’s insides loading at their doors, and navigation through doors and up stairs. Loading what is near in pieces waits until the map reaches past what you can see (Matt, Dec 16) | Walk the street and enter all three buildings |
| 2. Physics and movement | Walking, stairs, jumping and vaulting. Picking up, dropping and throwing loose things. Swimming and splashes, and signs, lanterns and banners that swing. People getting in and out of chairs smoothly and never walking through each other. Coats and aprons no longer split between the legs | Swim off the pier, knock the hanging sign, sit at a table |
| 3. One shared character model | Health, inventory by weight, gear and armour, the core attributes and skills, the same for the player, people and the creature. The player’s own arms and legs in view. The character creator’s screen | The creature, a person and the player fight under the same rules |
| 4. Clock and schedules | Day and night, about an hour. Six full routines made of real actions at spots one person can claim, in place of the test scene’s standing spots. Waiting by sitting, sleeping or the wait menu. A cheap version for people off screen | A test follows each of the six through a full day |
| 5. Senses and memory | Sight and hearing for people and the creature, witnesses, and people remembering the player | Take the pamphlets at night, once seen and once unseen |
| 6. Factions and reputation | Who owns each item and bed, standing with the Council and the Cult, and greetings and prices that follow standing | Steal something and the owner treats you differently |
| 7. Quests and dialogue | Quests and conversations as data files, full written replies, skill checks with the roll set at the start of a conversation, permanent results, and quests that survive a named person’s death | Finish the pamphlets quest two ways |
| 8. Save and load | Save anywhere outside combat, autosaves at doors and on sleeping, versioned saves, and export to a file | Save mid-quest, load, and carry on |

**Built alongside the eight systems:**

- Basic aiming and melee swings.
- Carrying crates at the harbor as the first town job. Pay for jobs comes in phase 4.
- People watching: benches and spots where the player can sit and watch the routines play out.
- The compass.
- The interface in its employee-handbook style.
- Basic sound: footsteps, doors, swings and shots.
- Controller support.
- Enemies following the player through doors.

**The pamphlets quest.** A council member wants the recruiter’s pamphlets gone from the square. The player can:

- Ask the recruiter nicely, which is a skill check.
- Take them at night, which brings in stealth, witnesses and ownership.
- Refuse, and the council member remembers.

Each ending changes what someone says or does afterwards.

**Phase 1 is done when:**

- You can walk the settlement, enter buildings, sit down, talk, fight, finish the quest two ways, save and load.
- The three standards pass: no idle clusters, routines you can see, and quests built only from real things.
- A Chromebook benchmark run holds a steady 30 with every part inside its time budget.

## Time budget per frame

At a steady 30, each frame has 33.3 ms. The Chromebook does two jobs side by side: the game’s own work on the processor, and drawing on the graphics chip. Each gets a ceiling well under 33.3 ms, so spikes, memory clean-ups and the browser’s own work never make a frame late.

**Today,** with 50 people on the street at 75% sharpness, the game’s own work is about 11 to 12 ms a frame. About 10 ms of that is sending the picture to the graphics chip. The graphics chip itself takes about 14 ms with shadows on, and the default of shadows off is cheaper.

**Ceilings:**

- The game’s own work stays under 24 ms a frame.
- The graphics chip stays under 22 ms a frame.

Both ceilings leave about 10 ms spare.

| Part of the game’s work | Today | Phase 1 budget | How it stays inside |
| --- | --- | --- | --- |
| Sending the picture to the graphics chip | 9 to 10 ms | 11 ms | The player’s arms and legs, the new insides and the creature fit within the draw limits: 300 draws in town at the start view, 200 indoors |
| Animation | 0.5 ms | 1.5 ms | Real actions at spots and the player’s body. Far and off-screen people keep the cheaper animation |
| Crowd steering | 0.5 to 0.7 ms | 1 ms | The same method, with more people walking at once |
| Physics and movement | 0.3 to 0.7 ms | 1.5 ms | Loose things go to sleep when still, and swinging signs and banners are a few hinges each. The pub with 202 loose objects already runs at 1.1 to 1.7 ms |
| World and buildings: loading what is near | none yet | 1 ms on average, never over 3 ms in one frame | Insides load behind the loading screen. Loading in small slices comes when the map grows past what you can see (Dec 16) |
| Clock and schedules | 0.1 to 0.2 ms | 1.5 ms | Each person decides at most a few times a second, spread across frames. People off screen run a cheap version in slices, inside this budget |
| Senses and memory | none yet | 1.5 ms | Each person or creature looks about 4 times a second, spread across frames, with at most 30 sight checks a frame |
| Combat basics | none yet | 1 ms | Hits are found with rays, and only a few shots are in the air at once |
| Characters, factions and reputation | none yet | 0.5 ms | They change on events such as a hit, a theft or a sale, not every frame |
| Quests and dialogue | none yet | 0.5 ms | They change on events, and the conversation screen is a page over the game, not 3D |
| Interface and compass | 0.1 ms | 0.7 ms | Text changes at most 4 times a second, and the compass moves as one strip |
| Sound | none yet | 0.5 ms | The browser mixes sound on its own thread, and the game only starts and places sounds |
| Sea, sky and ground details | 0.1 ms | 0.3 ms | Unchanged |
| Save and load | none yet | nothing per frame | Autosaves happen at doors and on sleeping, behind the loading screen or a fade |
| **Total** | **about 12 ms** | **22.5 ms** | **Under the 24 ms ceiling** |

**The rules that go with the budget:**

- **No garbage every frame.** New systems reuse their objects, with at most one big memory clean-up every 10 seconds of play.
- **Spread the work.** Anything that doesn’t need every frame runs a slice per frame. That covers people’s decisions, sight checks, people off screen and loading what is near.
- **Loading.** An inside loads in under 1 second and the town in under 2 on the Chromebook. Today that is 0.2 to 0.3 seconds for the pub and 0.5 to 0.9 seconds for the town.
- **Checked on the Chromebook.** The benchmark’s frame breakdown gets one line per system, and a phase 1 step in the test settlement prints each part against its budget. The automatic tests check that every part is measured, but only the Chromebook can check the times.
- **Stronger computers aren’t budgeted.** “As fast as it can” in the menu just uses whatever room they have.

## Hold on new art

- **No new art until the foundation is in.** From sign-off until phase 1 is done, no new Gemini pictures, Meshy shapes, textures or outfits go into the game.
- **Phase 1 is built from what exists.** That means the 19 outfits, the 12 heads, the parts catalog and the town’s buildings. The store’s and the house’s insides are put together from catalog parts.
- **Still allowed during the hold:** fixes to art already in the game, such as the coat and apron hems, and stand-ins made from existing parts and pictures, such as pamphlets from the Cult’s poster and crates for the harbor job.
- **The phase 1 creature is a stand-in:** a free animal from a CC0 pack, such as a wild dog or a boar, repainted in our style (Matt, Dec 16). It tests a non-human body in the shared character model now, and it is replaced when the creatures are designed for phase 5.
- **Sound isn’t held.** Phase 1’s basic sounds come from licensed libraries or home recordings, as the plan says.
- **Waiting until after phase 1:**
  - The barkeep, town watchman and clinic healer outfits, and colour versions of the outfits.
  - The council hall, the clinic, the player’s house, and the five homes or workshops.
  - Every creature’s real art.

## Risks and open items

- **Shadows off hasn’t been run as a whole.** The run that set the defaults had shadows on, which is the heavier case. The first phase 1 benchmark runs at the defaults.
- **The time budget is an estimate for new systems.** It is set from today’s measurements, and the first Chromebook run in phase 1 confirms or moves it.
- **The story is still being written.** Act one’s main quests, the council’s seats, the named people, the crop, the season and the creatures are needed by the story lock in phase 3, not by phase 1. Phase 1 needs only its six people and the pamphlets quest.
- **Left for later:** the install test and the sound test room.

## Sign-off

- [x] Matt signs off on this brief, and phase 1 can start.

Signed off by Matt on Dec 16, 2026. Phase 1 started the same day.
