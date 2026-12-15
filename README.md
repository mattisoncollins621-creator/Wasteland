# Wasteland

A small, deep, first-person RPG for the browser, tuned to run on an Acer Chromebook 315.

**Play the current build:** https://mattisoncollins621-creator.github.io/Wasteland/

Right now that build is the **phase 0 test scene**, not the game. It checks that the Chromebook can run
what the game needs: about 50 animated characters, Rapier physics, an interior that loads at its door,
and a save that survives closing the browser.

## Where things are

| File | What it is |
| --- | --- |
| [docs/PLAN.md](docs/PLAN.md) | The build plan: decisions, phases, standards, world rules |
| [docs/STORY.md](docs/STORY.md) | The story so far: premise, Goodhaven, factions, act one |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is organised and how to build, test and publish it |
| [DECISIONS.md](DECISIONS.md) | Every decision made while building, newest last, with the reason |
| [docs/ASSETS.md](docs/ASSETS.md) | Every third-party model and library, where it came from and its license |
| [docs/ART.md](docs/ART.md) | The house style, the Gemini prompts, and how people and buildings are made |

A new chat starts by reading ARCHITECTURE.md and DECISIONS.md, then the plan and story.

## Commands

```
npm install
npm run dev      # play locally at http://localhost:5173
npm run build    # build the site into dist/
npm test         # headless-browser check of the built site
npm run deploy   # publish dist/ to the gh-pages branch (the live website)
```
