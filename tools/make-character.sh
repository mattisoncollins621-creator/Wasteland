#!/bin/sh
# Builds one game character (an outfit body, plus its own head for the head library) from art/characters/<name>/:
#   front.jpg, back.jpg  the Gemini pictures (front, and the same character from behind, A-pose, plain white background)
#   shape.glb            the shape from the image-to-3D tool, untextured is fine (run tools/shrink.mjs on it first)
#   colors.json          optional: which garment colour to shift and the colour versions (see tools/outfit_colors.py)
#   fit.json             optional: what each arm of the shape ends in when it isn't a hand (see tools/fit_character.py)
# Writes public/assets/characters/<name>.glb and <name>_colors/. Needs: pip install numpy opencv-python-headless scipy
# Usage: sh tools/make-character.sh fisher [height in metres, default 1.80]
#        sh tools/make-character.sh salvager 1.80 headless 1.56
#   headless: the outfit was made without a head (pictures start at the top of the collar); the last number is
#   the height of the top of its collar, in metres
set -e
NAME="$1"; HEIGHT="${2:-1.80}"; MODE="${3:-}"; TOP="${4:-}"
DIR="art/characters/$NAME"; WORK="$(mktemp -d)"
python3 -I tools/picture_landmarks.py "$DIR/front.jpg" "$DIR/back.jpg" "$WORK" $MODE
[ -f "$DIR/fit.json" ] && cp "$DIR/fit.json" "$WORK/"      # notes for the fitter (what each arm ends in)
python3 -I tools/fit_character.py "$DIR/shape.glb" "$WORK" "public/assets/characters/$NAME.glb" "$HEIGHT" $TOP
# Hands or forearms the shape lacks, from another outfit (fit.json's "graft" list; see tools/graft_arms.py).
[ -f "$WORK/fit.json" ] && python3 -I tools/graft_arms.py "public/assets/characters/$NAME.glb" "$WORK"
python3 -I tools/outfit_colors.py "$WORK" "$NAME" "$DIR/colors.json"
# Where its hands and forearms are bare skin, so the game can colour them to match the head (D-065).
python3 -I tools/skin_mask.py > /dev/null
# Where the jointed hand goes on this outfit, its size and its glove colours (D-067).
[ -f public/assets/characters/hand.glb ] || python3 -I tools/make_hand.py
python3 -I tools/hand_fit.py > /dev/null
cp "$WORK/atlas.jpg" "$WORK/landmarks.json" "$WORK/landmarks.jpg" "$DIR/" 2>/dev/null || true
echo "Check $DIR/landmarks.jpg: the red dots should sit on the shoulders, elbows, wrists and fingertips."
