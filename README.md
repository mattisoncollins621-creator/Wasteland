# Wasteland

A small, deep, first-person RPG for the browser, tuned to run on an Acer Chromebook 315.

**Play the current build:** https://mattisoncollins621-creator.github.io/Wasteland/

Right now that build is the **phase 0 test scene**, not the game. It checks that the Chromebook can run
what the game needs: about 50 animated characters, Rapier physics, an interior that loads at its door,
and a save that survives closing the browser. It is also where the art style is settled: a sample street
of Goodhaven built from Matt's Gemini pictures.

## Where things are

| File | What it is |
| --- | --- |
| [docs/PLAN.md](docs/PLAN.md) | The build plan: decisions, phases, standards, world rules |
| [docs/STORY.md](docs/STORY.md) | The story so far: premise, Goodhaven, factions, act one |
| [docs/BRIEF.md](docs/BRIEF.md) | The design brief: Goodhaven's size, design choices, the wish list by phase, phase 1's plan, the time budget per frame and the hold on new art |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is organised and how to build, test and publish it |
| [DECISIONS.md](DECISIONS.md) | Every decision made while building, newest last, with the reason |
| [docs/CATALOG.md](docs/CATALOG.md) | Every part built so far, with pictures: start new buildings and rooms from these |
| [docs/RULES.md](docs/RULES.md) | Every rule the game is built to and how each is checked |
| [docs/ASSETS.md](docs/ASSETS.md) | Every third-party model and library, where it came from and its license |
| [docs/ART.md](docs/ART.md) | The house style, the Gemini prompts, and how people and buildings are made |

A new chat starts by reading ARCHITECTURE.md, DECISIONS.md and docs/RULES.md, then the plan and story.

## Commands

```
npm install
npm run dev      # play locally at http://localhost:5173
npm run build    # build the site into dist/
npm test         # source lint, then a headless-browser check of the built site against the rules
npm run catalog  # re-render docs/CATALOG.md after adding or changing a part
npm run audit    # cost report: triangles, draw calls, texture memory, untextured surfaces, leaks
npm run deploy   # publish dist/ to the gh-pages branch (the live website)
```
