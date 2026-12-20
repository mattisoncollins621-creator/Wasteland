#!/bin/bash
# usage: run.sh <script.js> [part names] : runs a check-style script alone on the built game and prints each part
cd /home/claude/wasteland && node --check "$1" && /tmp/rev/wrap.sh "$1" /tmp/rev/s8/sc.js && node tools/view-shots.mjs /tmp/rev/s8/out '{"evalFile":"/tmp/rev/s8/sc.js"}' 2>&1 | grep -v "accounts.google\|data:image\|agent-proxy\|Allowed domains\|If a host\|Use the Read\|While this command\|Don't test\|on a paid" > /tmp/rev/s8/sc.txt
shift
python3 -I - "$@" <<'PY'
import json, sys
t=open('/tmp/rev/s8/sc.txt').read(); i=t.find('evalFile:')
print(t[:i][:1800])
want=set(sys.argv[1:])
try:
    o=json.loads(t[i+9:])
    for k,v in o.items():
        if not want or k in want or k in ('stage','error','cleanup'): print(k, '=>', json.dumps(v, ensure_ascii=False)[:1500])
except Exception as e: print('parse', e, t[i:i+2500])
PY
