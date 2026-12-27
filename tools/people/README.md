# Making Jonah and Wren (D-130)

The two base people, their clothes, hair and beards are made here from two things: Matt's pictures
(`art/jonah-and-wren/*.jpg`, drawn by the Art chat's prompts) and shapes Meshy made from the same pictures
(`art/jonah-and-wren/shapes/*.glb`, untextured; `docs/ASSETS.md` has the task ids). Nothing is drawn by hand.

`./build.sh` makes everything again (about four minutes; the shapes come out the same to the byte, the pictures but for
rounding). It needs Python 3 with `numpy scipy opencv-python xatlas fast-simplification`, and `gcc`. Working files go in
`/tmp/people` (or `$PEOPLE_WORK`).

| File | What it does |
| --- | --- |
| `where.py` | the folders; builds `rast.c`, the small renderer the rest use |
| `nb.py`, `align.py`, `sect.py`, `pics.py`, `bake.py` | reading shapes, laying one shape on another, slicing, reading pictures, unwrapping |
| `views.py` | where each picture lies on its shape. Its answer is kept in `data/views.json` |
| `base.py` | the light body (6,300 triangles) and head (1,950), cut to meet at the neck; the joints (`JOINTS`), the cut (`CUT`) |
| `paint.py`, `headpaint.py`, `skin.py` | the pictures carried onto the shapes: front, back and side by which way a place faces (`data/headcams.json`) |
| `rig.py` | the skeleton (the game's own, so every clip works) and how much each bone moves each point |
| `clothes.py`, `dress.py` | a garment lifted off its pictures and made on a body: how far it stands off, its hems, cuffs and boots |
| `hair.py` | haircuts and beards, each a shape of its own that fits both heads |
| `export.py` | writes `public/assets/characters/base/`: a file and a folder of pictures for each of them |
| `town.py` | the townsfolk's own things (build D): whose each piece is, and its pictures (`art/people/`) |
| `loose.py` | cloth that hangs: a coat's skirt, a long coat over each leg, an apron; a vest over a shirt; a collar drawn shut |
| `worn.py` | what is made here without Meshy: a cap and wire glasses |
| `marks.py` | tattoos and scars cut out of their sheets, and the shaved head |

`data/*-headfit.npz`: where each head shape sits on its body (laid on by hand once: scale, turn, move).

**A new garment** (from the gear build's pictures): put `top-<name>-front|back|side.jpg` (or `trousers-`) in the art folder drawn over
Jonah's body picture, add the name to `TOPS` or `TROUSERS` in `export.py` and to `TOPS` or `BOTTOMS` in `src/base.js`, and run
`build.sh`. Then look at it close up on both bodies (`tools/dev/step.mjs`), standing, running, crouching and swimming: a garment is
only as right as its outline. Aprons, vests and helmets go over other clothes: `garment(..., under)` takes what is under it.

**Somebody of the town** (build D, D-147): a face is two pictures on the body's own head (`face-<name>-front|side.jpg`, the name in `FACES`),
their clothes go in `WHO`, with how they hang in `SPEC`, all in `town.py`; and the same names in `TOWN` in `src/base.js`. The creator never
offers these. A hat is a shape from Meshy (`HATS` in `hair.py`) or made in `worn.py`; hair that shows below one is cut by `under_hat`.

**A new haircut** needs a shape from Meshy too (three pictures, 20 credits): add it to `HAIR` in `hair.py` and in `src/base.js`.
