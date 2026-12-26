# Run after publishing: python3 docs/drafts/after-publishing.py <build> <checks>
import sys
B,N=sys.argv[1:3]
R='/home/claude/wasteland/'
def sub(f,prs):
    s=open(R+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(R+f,'w').write(s)
d=open('/home/claude/wasteland/docs/drafts/D-141.md').read().replace('@BUILD@',B).replace('@N@',N).rstrip()+'\n\n'
sub('DECISIONS.md',[('## Open items',d+'## Open items')])
sub('docs/HANDOFF.md',[
 ('## Next: build B, hand weapons and the wheel, when Matt says go','## Next: build C, guns, when Matt says go'),
 ('**The live build is `78b102f`** (518 checks, none failed): build A, the law and the watch (D-140).',f'**The live build is `{B}`** ({N} checks, none failed): build B, hand weapons, the wheel, wear and mending (D-141).'),
 ('**The order now:** B hand weapons, the wheel, wear, the Pack\'s sections; C guns;','**The order now:** C guns;'),
 ('**Build A\'s pieces:**','''**Build B's pieces:** `src/arms.js` (the table `ARMS`: how each hand weapon is held, swung, heard and worn), `src/data/arms.json` (their shapes, from `tools/make_arms.py`), `src/data/arms.words.json` (their words, from "Phase 4 words", part 9), `src/wear.js` (`WEAR`; the mark `w` on a pack line), `src/wheel.js` (`WHEEL`), `src/torch.js` (`TORCHES`), `src/models/workbench.js`. **A new hand weapon** is a cut in `make_arms.py`, a row in `ARMS`, a row in `WEAPONS` (`src/combat.js`), swings in `src/blows.js`, its words, and a picture from `tools/make_arm_icons.py`; the wheel, the Pack, wear and mending follow by themselves. **Guns go on the wheel already**; give them wear with `wears` in `src/wear.js` (build C). `tools/arms-check.js` tries all of it.
**What each check in the page found** is kept as `/tmp/wl-<check>.json` by the full test: look there first when one fails. **Run nothing else beside the full test:** on Dec 26 three fails came only from other checks running at the same time.

**Build A's pieces:**'''),
 ('Raise `SAVE_VERSION` (7 now)','Raise `SAVE_VERSION` (8 now)'),
 ('- **Phase 4, build A (the law and the watch) is published** (D-140): `78b102f`, 518 checks; benchmark v15, saves version 7.',f'- **Phase 4, build B (hand weapons, the wheel, wear and mending) is published** (D-141): `{B}`, {N} checks; benchmark v15, saves version 8.\n- **Phase 4, build A (the law and the watch) was published** (D-140): `78b102f`, 518 checks.'),
])

a='| **Eli, Beau, Royce and the drifter never tell**'
sub('docs/RULES.md',[(a,"""| **The weapon wheel is one press on the D-pad's right side and stays up** until it is pressed again or something is chosen; a tap brings back the last thing; the game goes slow, never stops (Matt, Dec 25, D-139) | Build (`tools/arms-check.js`) | Passing (D-141) |
| **Weapons wear and never break.** Worn right through they do 65% of their harm (Matt's cards, Dec 25) | Build (`tools/arms-check.js`) | Passing (D-141) |
| **Mending is a kit anywhere, or the workbench for nothing**, and a person who does it for you in phase 5: the Comeaux (Matt's card, Dec 25) | Build (`tools/arms-check.js`) | Kit and bench passing (D-141); the Comeaux wait for phase 5 |
| **Townsfolk have no weapons of their own until phase 5** (Matt's card, Dec 25). They can use any they are given | Build (`tools/arms-check.js`) | Kept (D-141) |
| **The hand weapons' words are the plan doc's**, "Phase 4 words", part 9 | Build (`tools/lint.mjs`) | Passing (D-141) |
"""+a)])
