#!/bin/bash
# usage: wrap.sh <check file> <out wrapper>: makes an evalFile that runs a check alone, with the suite's own waits
python3 -I - "$1" "$2" <<'PY'
import sys
s=open(sys.argv[1]).read()
FR = "window.__frules = 1; __wl.fireRules.on = false; " if any(k in sys.argv[1] for k in ("fire-check","throw-check")) else ""
i=s.index("(async () => {"); body=s[i:].rstrip().rstrip(';')
pre = """window.__slack = 2.5; window.__wait = (ms) => (ms < 250 ? new Promise((r) => setTimeout(r, ms)) : (async () => { const t0 = performance.now(), need = ms * 0.004; let f = 0; while (performance.now() - t0 < ms || (f < need && performance.now() - t0 < ms * 4)) { await new Promise((r) => requestAnimationFrame(r)); f++; } })()); __wl.player.fallRnd = () => 1; __wl.OWN.drawn = 0; { const b = __wl.brawl; b.was = { joins: b.BRAWLS.joins, often: b.BRAWLS.watch.often }; b.BRAWLS.joins = 0; b.BRAWLS.watch.often = 0; } """
open(sys.argv[2],'w').write("(async () => { " + FR + pre + "__wl.hud.menu(false); await new Promise((r) => setTimeout(r, 800)); const __r = await "+body+";\n return __r; })()")
PY
