#!/usr/bin/env python3
"""The words of trading (phase 4, build 6, D-155), taken from docs/STORY.md into src/data/trade.json, so that nobody retypes one.
The copy in docs/STORY.md is the plan document's own ("Phase 4 words", parts 5, 14 and 15). Run it again after a line there has
changed: python3 tools/trade_words.py. The lint holds the two together. The first of a list is always the plainest where one is marked."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
text = (root / 'docs/STORY.md').read_text()
def part(a, b=None): i = text.index(a); j = text.index(b, i) if b else None; return text[i:j]
def sec(T, h): i = T.index(h); j = T.find('\n### ', i + len(h)); return T[i + len(h): j if j > 0 else None]
def bullets(s): return {m.group(1): m.group(2).strip() for m in re.finditer(r'^- \*\*(.+?):\*\* (.*)$', s, re.M)}
def rows(s): return [[c.strip() for c in l.strip().strip('|').split('|')] for l in s.splitlines() if l.startswith('|') and not re.match(r'\|[-| ]+\|$', l)]
alts = lambda s: [x.strip() for x in s.split(' / ')]
five, fourteen, fifteen = part('## Phase 4 words, part 5: haggling', '## Phase 4 words, part 14'), part('## Phase 4 words, part 14', '## Phase 4 words, part 15'), part('## Phase 4 words, part 15')
KEYS = {'You start': 'start', 'Too low': 'low', 'Getting closer': 'closer', 'patience is going': 'going', 'last offer': 'last', 'A deal': 'deal', 'A deal that hurt': 'hurt', 'first price': 'first', 'An insult of an offer': 'insult',
        'Out of patience': 'out', 'You walk away': 'walk', 'You’re selling': 'sell', 'doesn’t want it': 'no', 'can’t afford it': 'poor', 'knows it’s stolen': 'stolen', 'Sold out': 'gone'}
def key(label): return KEYS.get(label) or next(v for k, v in KEYS.items() if label.endswith(k))
def sheet(h): return {key(k): alts(v) for k, v in bullets(sec(five, h)).items()}
amos, lottie = sheet('### Haggling with Amos'), sheet('### Haggling with Lottie (build 6)')
amos['open'] = re.search(r'^Amos: (“.*”)$', sec(five, '### Amos, now that he’s selling (build 6)'), re.M).group(1)
m = re.match(r'(.*) \(For food: “Over (\*stew\.\*)”\)$', lottie['start'][0]); lottie['start'] = [m.group(1)]; lottie['startFood'] = [m.group(1).replace('Over beer.', 'Over ' + m.group(2))]
P = re.search(r'Amos: (“.*?”) (“.*?”) (“.*?”) Lottie: (“.*?”) (“.*?”) (“.*?”)$', five[five.index('**Plain ones for both,**'):], re.M).groups()
amos['plain'], lottie['plain'] = dict(zip(('more', 'deal', 'no'), P[:3])), dict(zip(('more', 'deal', 'no'), P[3:]))
lottie['cold'] = re.search(r'For anything else, Lottie: (“.*?”)$', five, re.M).group(1)
D = bullets(sec(fourteen, '### 1. The drifter, trading')); bare = lambda s: re.sub(r' \(plainest\)$', '', s)
names = {'The first time you trade (once)': 'once', 'You start trading': 'open', 'You’re selling him something': 'sell', 'It’s stolen': 'stolen', 'He doesn’t want it': 'no', 'He can’t afford it': 'poor', 'You walk away': 'walk', 'Sold out': 'gone'}
drifter = {names[k]: [bare(x) for x in alts(v)] for k, v in D.items() if k in names}
a, b, c = [bare(x) for x in alts(D['A deal'])]; drifter['bought'] = [a, re.sub(r'^You’re buying: ', '', b)]; drifter['sold'] = [a, re.sub(r'^You’re selling: ', '', c)]
G = bullets(sec(fourteen, '### 3. Trying to sell somebody the watch’s shotgun')); amos['gun'], lottie['gun'], drifter['gun'] = G['Amos'], G['Lottie'], G['The drifter']
F = rows(sec(fifteen, '### 1. Food and drink')); IDS = {'Saltwheat loaf': 'loaf', 'Fresh fish': 'fresh_fish', 'Salted fish': 'salted_fish', 'Pair of smoked fish': 'smoked_fish', 'Eel pie': 'eel_pie', 'Saltwheat beer': 'beer', 'Bowl of stew': 'stew'}
food = {IDS[r[0]]: {'name': r[0], 'about': r[1]} for r in F if r[0] in IDS}
R = dict(r for r in rows(sec(fifteen, '### 2. The trading page')) if len(r) == 2)
page = {'company': R['Company heading'], 'aside': R['Aside under it'], 'forSale': R['What they have'], 'yours': R['What you have'], 'price': R['The price'], 'offer': R['Your offer'], 'make': R['Making the offer'], 'pay': R['Paying the price as it is'],
        'sell': R['Selling'], 'patience': R['Their patience'], 'theirs': R['The money they have left'], 'money': R['The money you have'], 'leave': R['Leaving'],
        'take': re.search(r'reads “(.*?)\.”', fifteen).group(1), 'buy': re.search(r'the buttons are “(.*?),”', fifteen).group(1)}
S = bullets(sec(fifteen, '### 3. How trading starts'))
m = re.match(r'(“.*?”) → (.*)$', S['Lottie']); lottie['ask'], lottie['open'] = m.group(1).strip('“”'), m.group(2); amos['ask'] = lottie['ask']; drifter['ask'] = re.match(r'“(.*?)”', S['The drifter, to trade']).group(1)
amos['own'] = sec(fifteen, '### 4. Amos, when you try to sell him his own things').strip().splitlines()[0]
out = {'about': 'Trading (phase 4, build 6, D-155). Made by tools/trade_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here.', 'amos': amos, 'lottie': lottie, 'drifter': drifter, 'page': page, 'food': food}
(root / 'src/data/trade.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
