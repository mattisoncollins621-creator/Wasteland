#!/usr/bin/env python3
"""The words of lockpicking (phase 4, build 7, D-158), taken from docs/STORY.md into src/data/locks.json, so that nobody retypes one.
The copy in docs/STORY.md is the plan document's own ("Phase 4 words", part 16; "Picking a lock (build 7)" is part 4's and "A lockpick breaks" is
part 6's). Run it again after a line there has changed: python3 tools/lock_words.py. The lint holds the two together."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
text = (root / 'docs/STORY.md').read_text(); T = text[text.index('## Phase 4 words, part 16: lockpicking'):]; k = T.find('\n## ', 5); T = T[:k] if k > 0 else T
def sec(n): h = re.search(rf'^### {n}\. .*$', T, re.M); j = re.search(r'\n### ', T[h.end():]); return T[h.end(): h.end() + j.start() if j else None]
def rows(s): return {c[0]: c[1] for c in ([x.strip() for x in l.strip().strip('|').split('|')] for l in s.splitlines() if l.startswith('|') and not re.match(r'\|[-| ]+\|$', l))}
def said(s): return {m.group(1): m.group(2).strip() for m in re.finditer(r'^- \*\*(.+?):\*\* (.*)$', s, re.M)}
def line(label): return re.search(r'^- \*\*' + re.escape(label) + r':\*\* (.*)$', text, re.M).group(1).strip()
A, P, W, O = rows(sec(2)), rows(sec(3)), rows(sec(4)), said(sec(5))
watch, nothing = sec(6).split('**Suspected of breaking in, and nothing’s missing**'); G = said(watch); seven = [l[2:] for l in sec(7).splitlines() if l.startswith('- ')]
out = {'about': 'Lockpicking (phase 4, build 7, D-158). Made by tools/lock_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here. *word* is slanted: stressed, or what somebody does.',
       'door': {'pick': A['Locked door, with a lockpick'], 'key': A['Locked door, with its key'], 'none': A['Locked door, with neither']},
       'chest': {'pick': A['Locked chest, with a lockpick'], 'none': A['Locked chest, without one']},
       'padlock': {'pick': A['The padlock, with a lockpick'], 'none': A['The padlock, without one']},
       'move': P['Turning the pick'], 'turn': P['Turning the lock'], 'stop': P['Stopping'], 'left': P['How many are left'], 'hard': P['How hard it is'].split(' / '),
       'open': P['It opens'], 'broke': P['The pick breaks'], 'last': P['The last one breaks (instead of the line above)'], 'seen': W['Somebody saw'], 'unseen': W['Nobody saw'],
       'owner': {'odessa': O['Odessa'], 'eli': O['Eli'], 'lottie': O['Lottie'], 'amos': O['Amos'], 'junie': O['Junie']}, 'sold': O['Amos, if they’ve ever bought a lockpick from him'],
       'folk': [x.strip() for x in line('Picking a lock (build 7)').split(' / ')], 'aside': line('A lockpick breaks'),
       'watch': {'any': G['Anybody'], 'gus': G['Gus'], 'remy': G['Remy'], 'nola': G['Nola']}, 'nothing': {'gus': said(nothing)['Gus']},
       'first': seven[0], 'firstNoJunie': re.sub(r'^\*\*If Junie’s dead:\*\* ', '', seven[1])}
(root / 'src/data/locks.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
