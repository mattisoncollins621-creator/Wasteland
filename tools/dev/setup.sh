#!/bin/bash
# The build chat's helper scripts, kept outside the repo folder while they are used (they write scratch files, and
# nothing may be built or run inside the repo folder while a test or a deploy is running there). This puts them
# where they expect to be: /tmp/rev. Run once in a new workspace: bash tools/dev/setup.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p /tmp/rev/tools /tmp/rev/out/fd /tmp/rev/s8/out /tmp/rev/s8/chk /tmp/aud
cp "$here/runchk.sh" "$here/wrap.sh" "$here/plan-refresh2.py" /tmp/rev/
cp "$here/offline.mjs" /tmp/rev/tools/
cp "$here/run.sh" "$here/shot.mjs" /tmp/rev/s8/
cp "$here/words.py" /tmp/rev/s8/chk/
chmod +x /tmp/rev/runchk.sh /tmp/rev/wrap.sh /tmp/rev/s8/run.sh
echo "helpers are in /tmp/rev (see docs/HANDOFF.md)"
