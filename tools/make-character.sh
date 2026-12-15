#!/bin/sh
# Builds one game character from its folder in art/characters/<name>/:
#   front.jpg, back.jpg  the Gemini pictures (front, and the same character from behind, A-pose, plain white background)
#   shape.glb            the shape from the image-to-3D tool, untextured is fine (run tools/shrink.mjs on it first)
# Writes public/assets/characters/<name>.glb. Needs: pip install numpy opencv-python-headless scipy
# Usage: sh tools/make-character.sh fisher [height in metres, default 1.80]
set -e
NAME="$1"; HEIGHT="${2:-1.80}"
DIR="art/characters/$NAME"; WORK="$(mktemp -d)"
python3 -I tools/picture_landmarks.py "$DIR/front.jpg" "$DIR/back.jpg" "$WORK"
python3 -I tools/fit_character.py "$DIR/shape.glb" "$WORK" "public/assets/characters/$NAME.glb" "$HEIGHT"
echo "Check $WORK/landmarks.jpg: the red dots should sit on the shoulders, elbows, wrists and fingertips."
