#!/bin/bash
# usage: runchk.sh <check name without .js> -> runs tools/<name>.js alone on the built game and judges it by the suite's lines
cd /home/claude/wasteland && node --check tools/$1.js && /tmp/rev/wrap.sh tools/$1.js /tmp/rev/chk_$1.js && node tools/view-shots.mjs /tmp/rev/out/fd "{\"evalFile\":\"/tmp/rev/chk_$1.js\"}" 2>&1 | grep -v "accounts.google\|data:image\|agent-proxy\|Allowed domains\|If a host\|Use the Read\|While this command\|Don't test\|on a paid" > /tmp/rev/out/fd/$1.txt
grep "PAGE ERROR" /tmp/rev/out/fd/$1.txt | head -3
node /tmp/rev/tools/offline.mjs tools/smoke-test.mjs /tmp/rev/out/fd/$1.txt $1.js
