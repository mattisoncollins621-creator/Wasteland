#!/bin/sh
# Rebuilds every headless outfit (all the wardrobe except the fisherman, who has his own head and is the figure the
# others are fitted to: `sh tools/make-character.sh fisher`). Run after changing tools/fit_character.py,
# tools/graft_arms.py or tools/outfit_colors.py. The number is the height of the top of each outfit's collar, in
# metres, measured once when its lineup was cut up (docs/ART.md). Outfits that lend a hand or forearm to others
# (see each fit.json's "graft" list) are built first. Builds are repeatable: an unchanged outfit comes out
# byte for byte the same.
# Usage: sh tools/make-all-characters.sh            (prints one summary line per outfit; add -v for everything)
set -e
VERBOSE="$1"
LIST="clinic_nurse:1.58 farmer:1.541
dockhand:1.597 salvager:1.561 council_elder:1.579 mechanic:1.581 trader:1.602
net_mender:1.58 council_member:1.58 crop_grower:1.58 salvage_diver:1.58 pub_cook:1.58
recruiter:1.571 barkeep:1.577 scavenger:1.585 harbor_hand:1.575 watchwoman:1.575 market_seller:1.560"
for item in $LIST; do
  name="${item%%:*}"; top="${item##*:}"
  if [ "$VERBOSE" = "-v" ]; then sh tools/make-character.sh "$name" 1.80 headless "$top"
  else sh tools/make-character.sh "$name" 1.80 headless "$top" 2>&1 | grep -E "^arm .: (touches|clear)|triangles after|rror|Traceback|removed a fused|^cut |sleeve ends|^head:" | sed "s/^/$name: /"; fi
done
python3 -I tools/skin_mask.py      # bare skin on the arms, for every outfit (D-065)
python3 -I tools/make_hand.py      # the jointed hand for the player's body (D-067)
python3 -I tools/hand_fit.py > /dev/null      # where it goes on each outfit, and each outfit's glove colours
