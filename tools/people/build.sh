#!/bin/bash
# Jonah and Wren, from Matt's pictures and Meshy's shapes to the game's files (about six minutes). See README.md here.
set -e; cd "$(dirname "$0")"
python3 base.py; python3 skin.py; python3 export.py; python3 marks.py
