#!/usr/bin/env python3
"""The words of the law (phase 4, build A, D-140), taken from docs/STORY.md into src/data/law.json, so that nobody retypes one.
The copy in docs/STORY.md is the plan document's own ("Phase 4 words": part 2, the lines of parts 3 and 4 about being caught and
keeping quiet, and part 8). Run it again after a line there has changed: python3 tools/law_words.py. The lint holds the two together."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
text = (root / 'docs/STORY.md').read_text()
A = text.index('## Phase 4 words: the law'); T = text[A:]
def part(head, src=T, upto=r'\n#{2,3} '):
    i = src.index(head); j = re.search(upto, src[i + len(head):]); return src[i + len(head): i + len(head) + j.start() if j else None]
def bullets(s): return [b.strip() for b in re.findall(r'^- (.*)$', s, re.M)]
def lab(b):
    m = re.match(r'\*\*(.+?):?\*\*:?\s*(.*)$', b); return (m.group(1).rstrip(':'), m.group(2)) if m else (None, b)
def rows(s): return [[c.strip() for c in l.strip().strip('|').split('|')] for l in s.splitlines() if l.startswith('|') and not re.match(r'\|[-| ]+\|$', l)]
def alts(s):
    """'“a” / “b” (note)' -> ['“a”', '“b”']: the lines without the notes in brackets."""
    return [re.sub(r'\s*\([^()“]*\)$', '', x).strip() for x in re.split(r' / (?=[“*])', s)]
IDS = {'Odessa Pruitt': 'odessa', 'Eli Pruitt': 'eli', 'Lottie Guidry': 'lottie', 'Amos Teague': 'amos', 'Junie Teague': 'junie', 'Faye Calloway': 'faye', 'The drifter': 'drifter', 'Hester Vann': 'hester',
       'Royce Delacroix': 'royce', 'Wendell Price': 'price', 'Corwin Hale': 'corwin', 'Marguerite Fontaine': 'marguerite', 'Beau Landry': 'beau', 'Verna Doucet': 'verna', 'Gus Thibodeaux': 'gus'}
KEYS = {'Hand in his pocket': 'pocket', 'Hand in her pocket': 'pocket', 'Still there': 'still', 'Caught stealing': 'steal', 'Talked round': 'round', 'Not talked round': 'not', 'Paid': 'paid', 'Given back': 'back', 'Saw you': 'saw', 'Offered money': 'money', 'Threatened': 'scare',
        'Threatened, and it works': 'scareYes', 'Threatened, and it doesn’t': 'scareNo', 'It came out': 'out', 'It came out, after money': 'outMoney', 'It came out, after a threat': 'outScare'}
out = {'about': 'The law and the watch, getting caught and keeping people quiet (phase 4, build A, D-140). Made by tools/law_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here. *word* is slanted: stressed, or what somebody does.', 'rest': 3}
# --- the fifteen, one at a time ---
C = out['caught'] = {}
for name, pid in IDS.items():
    d = C[pid] = {}
    # (The drifter's sheet goes on to what he says once he has heard about the coat, which is phase 5's: only the first of a kind is his now. D-156.)
    for b in bullets(part(f'### {name}\n').split('**Once he’s heard about the coat**')[0]):
        k, v = lab(b)
        if k is None: continue
        if re.match(r'In (her|his|the) ', k): d['room'] = v
        elif k in KEYS: d[KEYS[k]] = v
    # Three lines say something else away from the bar, or of anything but a mug.
if 'lottie' in C:
    L = C['lottie']
    m = re.match(r'(“.*?”) \(For anything else: (“.*?”)\)', L['steal']); L['steal'], L['stealElse'] = m.group(1), m.group(2)
    m = re.match(r'(“.*?”) \(Away from the bar: (“.*?”)\)', L['saw']); L['saw'], L['sawAway'] = m.group(1), m.group(2)
    m = re.match(r'(.*”) \(Away from the bar, it goes in her apron, and she says the same thing\.\)', L['money']); L['money'] = m.group(1)
C['royce']['saw'] = re.sub(r' \(For the build:.*\)$', '', C['royce']['saw'])
# --- the townsfolk ---
F = C['folk'] = {}
for b in bullets(part('### Caught, and keeping quiet\n')):
    k, v = lab(b)
    m = {'In their room': 'room', 'Hand in their pocket': 'pocket', 'Still there': 'still', 'Caught stealing': 'steal', 'Talked round': 'round', 'Not talked round': 'not', 'Paid': 'paid', 'Given back': 'back', 'Saw you': 'saw', 'Offered money, and they take it': 'moneyYes',
         'Offered money, and they don’t': 'moneyNo', 'Threatened, and it works': 'scareYes', 'Threatened, and it doesn’t': 'scareNo', 'It came out, after money': 'outMoney', 'It came out, after a threat': 'outScare'}.get(k)
    if m: F[m] = alts(re.sub(r' \((Built\. Keep it\.|Only after the line about shoes\.)\)', '', v))
# --- what the player says back (part 2) ---
def said(head, want):
    r = {}
    for b in bullets(part(head)):
        for k, s in want.items():
            if s in b: r[k] = s
    assert len(r) == len(want), (head, set(want) - set(r)); return r
out['you'] = {'caught': said('### When an owner catches you\n', {'talk': '“It’s not what it looks like.”', 'pay': '“What do I owe you?”', 'back': 'Put it back.', 'go': 'Say nothing, and go.'}),
              'saw': said('### When somebody saw you\n', {'pay': '“You didn’t see anything.”', 'talk': '“Think about what happens if you tell.”', 'strength': '“You’re not going to tell anybody.”', 'leave': 'Leave it.'})}
# --- part 8 ---
P = lambda n: next(h for h in re.findall(r'^### \d+\. .*$', T, re.M) if h.startswith(f'### {n}. ')) + '\n'
S = part(P(1)); R = rows(S); by = {r[0]: r[1:] for r in R}
kinds = ['steal', 'kill', 'break', 'hurt']
out['page'] = {'name': re.search(r'called \*\*(.+?)\*\*', S).group(1), 'none': by['They have nothing on you'][0], 'suspected': dict(zip(kinds, by['Suspected'][0].split(' / '))), 'under': by['Under any of those'][0], 'fine': by['A fine owed'][0]}
w = by['Wanted'][0].split(' / '); head = w[0].split(': ')[0] + ': '
out['page']['wanted'] = dict(zip(kinds, [w[0]] + [head + x for x in w[1:]])); out['page']['marked'] = by['Marked'][0]
slip = lambda r: {'plain': r[0], 'small': r[1] if len(r) > 1 else ''}
out['slips'] = {'suspect': slip(by['People start to suspect you']), 'faded': slip(by['It fades']), 'fined': slip(by['You’re fined']), 'paid': slip(by['You pay it']), 'wanted': slip(by['You’re wanted'])}
q = {r[0]: r[1:] for r in rows(part('### Notice slips\n'))}
out['slips']['quiet'] = slip(q['Somebody agrees to keep quiet']); out['slips']['talked'] = slip(q['It comes out'])
for k in ('quiet', 'talked'): out['slips'][k]['plain'] = out['slips'][k]['plain'].replace('(Name)', '{Name}')
S = part(P(2)); D = re.split(r'^\*\*(.+?)\*\*$', S, flags=re.M); dark = {D[i]: bullets(D[i + 1]) for i in range(1, len(D), 2)}
out['dark'] = {'night': [{'text': re.sub(r'^\(.*?\) ', '', b), **({'if': 'carried'} if 'knocked out' in b else {'if': 'taken'} if 'stolen things' in b else {})} for b in dark['A night in the lock-up']],
               'three': [{'text': b} for b in dark['Three days']], 'marked': [{'text': b} for b in dark['Being marked']]}
by = {r[0]: r[1] for r in rows(part(P(3)))}
m = re.match(r'(.*?) (“.*”)$', by['Notice slip']); out['slips']['noticed'] = {'plain': m.group(1), 'small': m.group(2)}
out['word'] = {'steal': by['It gets around'], 'break': by['Breaking in'], 'hurt': by['Somebody hurt'], 'kill': by['Somebody killed'], 'you': by['If they think it was you']}
R = rows(part(P(4))); g = {r[0]: r[1:] for r in R}; same = lambda k, i: g[k][0] if g[k][1] == 'The same' else g[k][i]
out['work'] = {k: {f: same(n, i) for f, n in {'title': 'Title', 'tagline': 'Tagline', 'plain': 'Name in the list', 'goal': 'Goal', 'who': 'Who it’s for', 'left': 'What’s left', 'done': 'Done', 'quit': 'You quit'}.items()} for i, k in enumerate(['crates', 'nets'])}
ask = {r[0]: [x.strip() for x in r[1].split(' / ')] for r in rows(part(P(5)))}
bare = lambda s: re.sub(r'^(\[\w+\]|\(Betties\)) ', '', s)
out['you'].update({'light': dict(zip(['forgot', 'talk', 'mine'], map(bare, ask['No light']))), 'creep': dict(zip(['talk', 'leave'], map(bare, ask['Creeping around']))), 'suspect': dict(zip(['talk', 'nothing', 'silent'], map(bare, ask['Suspected']))),
    'pack': dict(zip(['yes', 'no', 'talk'], map(bare, ask['They ask for the pack']))), 'fine': dict(zip(['pay', 'cant', 'wont'], map(bare, ask['A fine']))), 'work': dict(zip(['work', 'lock'], map(bare, ask['Can’t or won’t pay']))), 'come': bare(ask['Caught with proof'][0])})
# (The pack: "Let them look. “Go ahead.”" is what it does, and then what is said.)
WHO = {'Anybody': 'any', 'Gus': 'gus', 'Remy': 'remy', 'Nola': 'nola'}
W = out['watch'] = {}
def moments(n, names):
    S = part(P(n)); D = re.split(r'^\*\*(.+?)\*\*$', S, flags=re.M); D = [D[0]] + D[1:]; got = {D[i]: D[i + 1] for i in range(1, len(D), 2)}
    for title, key in names.items():
        m = W[key] = {}
        for b in bullets(got[title]):
            k, v = lab(b); base = k.split(',')[0]; id_ = WHO[base]
            if k == 'Anybody, to you': m['toYou'] = alts(v)
            elif k == 'Nola, after a killing': m['nolaKill'] = alts(v)
            else: m[id_] = alts(v)
moments(7, {'Out at night with no light': 'light', 'Then they let you go': 'lightGo', 'Creeping around a shop or a stall': 'creep', 'Suspected of stealing or breaking in': 'suspectSteal', 'Suspected of hurting or killing somebody': 'suspectHurt', 'Caught, with proof': 'caught', 'Caught for a killing': 'caughtKill'})
moments(8, {'They ask': 'pack', 'They have proof, so you can’t say no': 'packMust', 'You let them, and it’s clean': 'clean', 'You let them, and it isn’t': 'found', 'You say no': 'refused'})
moments(9, {'There’s a fine': 'fine', 'You pay it': 'paid', 'You can’t': 'cant', 'You won’t': 'wont', 'You still owe it, days later': 'owe', 'You’ll work it off': 'work', 'Off to the lock-up': 'off'})
moments(10, {'Telling you to stop': 'stop', 'Catching you': 'got', 'You take out a gun or a blade': 'drawn'})
moments(11, {'After a night': 'outNight', 'After three days, for a killing': 'outThree'})
moments(13, {'When they get there': 'body', 'Somebody did it': 'bodyDone', 'Nobody did': 'bodyNone'})
M = {lab(b)[0]: lab(b)[1] for b in bullets(part(P(12)))}
strip = lambda v: re.sub(r' (It’s how he’d say it to one of his own\.)$', '', v)
out['mark'] = {'before': M['Gus, before'], 'during': M['Gus, while it happens'], 'after': strip(M['Gus, after']), 'any': M['Anybody, if Gus is dead']}
S = part(P(14)); D = re.split(r'^\*\*(.+?)\*\*$', S, flags=re.M); G = {D[i]: bullets(D[i + 1]) for i in range(1, len(D), 2)}
def folk(title, notes={}):
    L = []
    for b in G[title]:
        m = re.match(r'(.*?”)(?: \((.*?)\))?$', b) if not b.endswith('”') else re.match(r'(.*)()$', b); note = m.group(2) or ''
        L.append({'text': m.group(1), **({'plain': True} if note == 'plainest' else {}), **{v: True for k, v in notes.items() if k in note}})
    return L
out['folk'] = {'suspects': folk('To somebody they suspect', {'been in their house': 'inHouse', 'Somebody hurt or killed': 'blood', 'only outdoors': 'outdoors'}), 'gone': folk('Finding something of theirs gone', {'Only indoors': 'indoors'}),
               'hook': folk('Seeing the hook on your wrist', {'over 40': 'over40', 'stall or a counter': 'counter'}), 'door': folk('Keeping the door shut to somebody the town hates')}
T15 = {lab(b)[0]: lab(b)[1] for b in bullets(part(P(15)))}
out['self'] = {'wake': T15['Waking up in the lock-up'], 'night': T15['Let out after a night'], 'marked': T15['After being marked']}
NAMES = {**{k.split()[0] if not k.startswith('The') else k: v for k, v in IDS.items()}, 'Price': 'price', 'Marguerite': 'marguerite'}
cant = out['cant'] = {'suspects': {}, 'gone': {}, 'hook': {}, 'door': {}}
for r in rows(part('### Who can’t use which shared lines\n'))[1:]:
    pid = NAMES[r[0]]
    for g, c in zip(['suspects', 'gone', 'hook', 'door'], r[1:]):
        n = len(out['folk'][g]); cant[g][pid] = list(range(1, n + 1)) if c == 'All' else [] if c == 'None' else [int(x) for x in c.split(',')]
# --- yourself, when you are caught or have paid or scared somebody (part 6) ---
own = {lab(b)[0]: lab(b)[1] for b in bullets(part('### Yourself, about all of it\n'))}
out['self'].update({'caught': own['Caught stealing, or with a hand in a pocket'], 'bought': own['The first time they pay somebody to keep quiet'], 'scared': own['The first time they scare somebody'], 'scared5': own['The fifth person they scare'], 'told': own['Somebody talked']})
# --- part 8, section 16: the four spots the build chat asked about ---
S = part(P(16)); R = {(r[0], r[1]): r[2] for r in rows(S)}; at = lambda a, b: next(v for (x, y), v in R.items() if x.startswith(a) and b in y)
out['work']['nets']['goalNow'] = at('Section 4', 'Mending nets'); out['work']['whoAny'] = at('Section 4', 'somebody with no name'); out['work']['whoNone'] = at('Section 4', 'done to anybody')
m = re.match(r'(.*?) (“.*”)$', at('Section 3', 'have a name')); out['slips']['noticedAny'] = {'plain': m.group(1), 'small': m.group(2)}
out['wordAny'] = {'steal': at('Section 3', 'robbed'), 'hurt': at('Section 3', 'hurt'), 'kill': at('Section 3', 'killed')}
W['through'] = {WHO[lab(b)[0]]: [re.sub(r' \(If somebody .*\)$', '', lab(b)[1])] for b in bullets(S)}
(root / 'src/data/law.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print('law.json:', len(json.dumps(out)), 'characters')
