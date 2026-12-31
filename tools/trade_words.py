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
five, fourteen, fifteen = part('## Phase 4 words, part 5: haggling', '## Phase 4 words, part 14'), part('## Phase 4 words, part 14', '## Phase 4 words, part 15'), part('## Phase 4 words, part 15', '## Phase 4 words, part 16')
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
# ---- The second half (D-156): what they say when you cannot pay, how the drifter opens, his jobs, and yelling at people ----
Z = bullets(sec(fifteen, '### 6. The player can’t afford it'))
amos['short'], amos['wayShort'], lottie['short'], lottie['wayShort'], drifter['short'] = Z['Amos, a little short'], Z['Amos, way short'], Z['Lottie, a little short'], Z['Lottie, way short'], Z['The drifter']
H = bullets(sec(fifteen, '### 7. The drifter, when they start talking to him')); drifter['before'], drifter['back'] = H['Before they’ve ever traded'], [bare(x) for x in alts(H['After they’ve traded'])]
J = sec(fourteen, '### 2. The drifter’s jobs'); A = bullets(J.replace('something.** He has', 'something:** He has'))
arrow = lambda s: [x.strip() for x in s.split(' → ')]; q = lambda s: s.strip().strip('“”')
def said(label): return re.search(r'^- \*\*' + label + r':\*\* (.*)$', J, re.M).group(1)
jobs = {'ask': q(re.match(r'“.*?”', S['The drifter, about a job']).group(0)), 'none': re.search(r'He doesn’t: (“.*?”)$', J, re.M).group(1), 'no': [q(arrow(said('You say no'))[0]), arrow(said('You say no'))[1]], 'waiting': said('You come back without it'),
        'late': said('You bring it late'), 'gone': said('You gave it back, or it got taken off you'),
        'give': re.search(r'^- \*\*You hand it back to whoever owns it:\*\* (.+?) →', fourteen, re.M).group(1)}
def job(n, m): i = J.index(f'**Job {n}.'); return J[i:J.index(m, i)]
def numbered(s): return [m.group(1).strip() for m in re.finditer(r'^\d\. (.*)$', s, re.M)]
def say(s): return re.search(r'^(“.*)$', s, re.M).group(1)
j1, j2, j3 = job(1, '**Job 2.'), job(2, '**Job 3.'), job(3, 'If they hang on to it')
def brings(s): return re.search(r'^\*\*You bring it\.\*\* (.*)$', s, re.M).group(1)
def two(s): a, b = numbered(s)[:2]; return arrow(a), arrow(b)
(a1, b1), (a2, b2), (a3, b3) = two(j1), two(j2), two(j3)
m = re.match(r'(\*.*?\*) Jonah or Wren: “(.*?)” (“Huh,”.*)$', brings(j1)); jobs['bottle_opener'] = {'say': say(j1), 'ask': [q(a1[0]), a1[1]], 'yes': [q(b1[0]), b1[1]], 'bring': m.group(1), 'you': m.group(2), 'end': m.group(3)}
# (“What does he want it for?” → “He said hogs.” “Is it for hogs?” → “I didn’t ask.”: two questions, one after the other.)
m = re.match(r'“(.*?)” → (“.*?”) “(.*?)” → (“.*?”)$', numbered(j2)[0]); jobs['lever_rifle'] = {'say': say(j2), 'ask': [m.group(1), m.group(2)], 'then': [m.group(3), m.group(4)], 'yes': [q(b2[0]), b2[1]], 'bring': re.sub(r' (Then: \(Betties\).*|\(It turns up.*\))$', '', brings(j2))}
n3 = [arrow(x) for x in numbered(j3)[2:]]; jobs['catch_tally'] = {'say': say(j3), 'ask': [q(a3[0]), a3[1]], 'yes': [q(b3[0]), b3[1]], 'bring': brings(j3), 'tell': [q(n3[0][0]), n3[0][1]], 'mind': [q(n3[1][0]), n3[1][1]], 'money': [n3[2][0].replace('(Betties) ', ''), n3[2][1]]}
T = dict(r for r in rows(J) if len(r) == 2); closed = sec(fifteen, '### 5. The drifter dies with a job open').strip().splitlines()[0]; end = lambda s: re.match(r'“(.+?)” (.+)$', s).groups(); mk = lambda s: dict(zip(('company', 'plain'), end(s)))
days = re.match(r'(.*?) \(Or: (.*?)\)$', T['Time']).groups()
jobs['sheet'] = {'title': T['Title'], 'tagline': T['Tagline'], 'plain': T['Name in the list'], 'goals': {'bottle_opener': T['Goal, job 1'], 'lever_rifle': T['Goal, job 2'], 'catch_tally': T['Goal, job 3']}, 'then': T['Then'], 'days': list(days),
                 'ends': {'done': mk(T['Done']), 'late': mk(T['Too late']), 'back': mk(T['You gave it back']), 'dead': mk(closed.replace('*Plain:* ', ''))}}
drifter['jobs'] = jobs
# (Getting past his gun: part 3, "With his gun on you".)
g = part('**With his gun on you.**', '### Hester Vann'); G3 = [m.group(1) for m in re.finditer(r'^- (.*)$', g, re.M)]
sp = re.match(r'\[Speech\] “(.*?)” → Passes\. Drifter: (“.*?”) Fails\. Drifter: (“.*?”)$', G3[0]).groups(); mo = re.match(r'\(Betties\) “(.*?)” → Drifter: (“.*?”)$', G3[1]).groups(); st = re.match(r'\[Strength\] “(.*?)” → Passes\. (.*?) (“.*?”) Fails\. Drifter: (“.*?”)$', G3[2]).groups()
drifter['hands'] = {'say': re.search(r'Drifter: (“.*?”)$', g, re.M).group(1), 'speech': [sp[0], sp[1], sp[2]], 'pay': list(mo), 'strength': [st[0], f'*{st[1]}* {st[2]}', st[3]]}
Y = sec(fourteen, '### 4. Yelling at somebody'); you, scared, angry, calm, near, who = [Y[Y.index(a):(Y.index(b) if b else None)] for a, b in zip(['**What the player says**', '**When they’re scared**', '**When they’re angry**', '**When they don’t care**', '**Somebody else nearby**', '**Who does which.**'], ['**When they’re scared**', '**When they’re angry**', '**When they don’t care**', '**Somebody else nearby**', '**Who does which.**', None])]
B = bullets(you); lines = lambda s: [bare(re.sub(r' \((?:Only|Or) .*\)$', '', m.group(1))) for m in re.finditer(r'^- (?!\*\*)(.*)$', s, re.M)]; again = lambda s: re.search(r'^- \*\*Again:\*\* (“.*?”)', s, re.M)
W4 = lambda label: [re.sub(r' \(Only from people who run\.\)$', '', x) for x in alts(re.search(r'^- \*\*' + label + r':\*\* (.*)$', part('### In a fight (Matt, Dec 22'), re.M).group(1))]
names = {'Amos': 'amos', 'Odessa': 'odessa', 'Junie': 'junie', 'Marguerite': 'marguerite', 'Verna': 'verna', 'Lottie': 'lottie', 'Royce': 'royce', 'Beau': 'beau', 'Corwin': 'corwin', 'the drifter': 'drifter', 'Gus': 'gus', 'Remy': 'remy', 'Nola': 'nola', 'Eli': 'eli', 'Faye': 'faye', 'Hester': 'hester', 'Price': 'price'}
temper = {}
for k, v in bullets(who).items():
    for nm, i in names.items():
        if re.search(r'\b' + nm + r'\b', v): temper[i] = {'Scared': 'scared', 'Angry': 'angry', 'Don’t care': 'calm', 'They only look at the player': 'look'}[k]
morning = lines(calm)[2]; yell = {'about': 'Warning somebody off and yelling at them (phase 4, build 6, D-156). Made by tools/trade_words.py from docs/STORY.md, part 14, section 4: change a line there, never here.',
        'buttons': {'warn': R['Warning somebody off'], 'yell': R['Yelling at them']},
        'warn': [bare(x) for x in alts(B['Warning them off'])], 'yell': [bare(x) for x in alts(B['Yelling at them'])], 'again': [bare(x) for x in alts(B['The same person again'])], 'armed': [bare(x) for x in alts(B['With a weapon or a gun out'])],
        'scared': {'say': lines(scared), 'again': W4('They run')}, 'angry': {'say': lines(angry), 'again': again(angry).group(1), 'fight': W4('You start it')[:2]}, 'calm': {'say': lines(calm), 'evening': morning.replace('morning', 'evening'), 'again': again(calm).group(1)},
        'near': lines(near), 'temper': temper}
(root / 'src/data/yell.json').write_text(json.dumps(yell, ensure_ascii=False, indent=1) + '\n')
out = {'about': 'Trading (phase 4, build 6, D-155). Made by tools/trade_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here.', 'amos': amos, 'lottie': lottie, 'drifter': drifter, 'page': page, 'food': food}
(root / 'src/data/trade.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
