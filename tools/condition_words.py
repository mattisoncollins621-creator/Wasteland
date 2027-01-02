#!/usr/bin/env python3
"""The words of how you are (phase 4, build 8, D-159), taken from docs/STORY.md into src/data/condition.json, so that nobody retypes one: what people say of it in
passing, what the fifteen say in place of a greeting (their sheets, part 3), what a drunk says on the way home, what Jonah and Wren mutter (part 6), and all of part 17.
Run it again after a line there has changed: python3 tools/condition_words.py. The lint holds the two together."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
text = (root / 'docs/STORY.md').read_text(); i = text.index('## Phase 4 words, parts 4, 5 and 6: how you are'); T = text[i:]; k = T.find('\n## ', 5); T = T[:k] if k > 0 else T
def sec(h, t=T): a = re.search(rf'^### {h}.*$', t, re.M); b = re.search(r'\n##+ ', t[a.end():]); return t[a.end(): a.end() + b.start() if b else None]
def bare(s): return re.sub(r'\s*\((?:Once the watch|Children|By day|Signs only|They’re talking|Only in the square|Or:|Indoors:|Anything else)[^)]*\)', '', s).strip()
def groups(s):
    out, now = {}, None
    for l in s.splitlines():
        m = re.match(r'^- \*\*(.+?)\*\*', l)
        if m: now = out.setdefault(m.group(1), []); continue
        if l.startswith('  - ') and now is not None: now.append(l[4:].strip())
    return out
def said(s): return {m.group(1): m.group(2).strip() for m in re.finditer(r'^- \*\*(.+?):\*\* (.*)$', s, re.M)}
def folk(L): return [{'text': bare(l), **({'day': True} if '(By day.)' in l else {})} for l in L if not l.startswith('A child')]
P = groups(sec('Filthy, bloody, drunk or worn out')); H = groups(sec('Going home drunk')); S = said(sec('How they feel'))
inside = lambda s, w: re.search(rf'\({w}: (“[^”]*”)', s).group(1)
bump = []
for l in H['They hit their head on a sign or a lantern.']:
    L = {'text': bare(l)}
    if '(Signs only.)' in l: L['only'] = 'sign'
    if '(Or: ' in l: bump.append({**L, 'only': 'sign'}); L = {'text': L['text'].replace('“Oh. You’re a sign.”', inside(l, 'Or')), 'only': 'lamp'}
    bump.append(L)
weave = [{'text': bare(l), **({'betty': True} if 'Only in the square' in l else {})} for l in H['Weaving home.']]
NAMES = {'odessa': 'Odessa Pruitt', 'eli': 'Eli Pruitt', 'lottie': 'Lottie Guidry', 'amos': 'Amos Teague', 'junie': 'Junie Teague', 'faye': 'Faye Calloway', 'drifter': 'The drifter', 'hester': 'Hester Vann', 'royce': 'Royce Delacroix',
         'price': 'Wendell Price', 'corwin': 'Corwin Hale', 'marguerite': 'Marguerite Fontaine', 'beau': 'Beau Landry', 'verna': 'Verna Doucet', 'gus': 'Gus Thibodeaux'}
states = {'bloody': 'Bloody', 'drunk': 'Drunk', 'filthy': 'Filthy', 'worn': 'Worn out'}
own = {}
law = text[text.index('## Phase 4 words: the law'):]
for id, name in NAMES.items():
    G = said(sec(re.escape(name) + r'\s*$', law)); own[id] = {}
    for k, label in states.items():
        t = G[label]; alt = re.search(r'\((?:Outdoors|Away from the (?:market|store)): (“[^”]*”)\)', t); own[id][k] = re.sub(r'\s*\((?:Outdoors|Away from)[^)]*\)', '', t).strip()
        if alt: own[id][k + 'Out'] = alt.group(1)
        elif 'Outdoors, only the second half' in t: own[id][k + 'Out'] = own[id][k][own[id][k].rindex('“'):]
self = {'filthy': S['Feeling filthy'], 'bloody': S['Feeling bloody'], 'clean': S['Clean again'], 'tipsy': S['Tipsy, when talking is easier'], 'drunk': bare(S['Being drunk']), 'drunkIn': inside(S['Being drunk'], 'Indoors'), 'sit': S['About to pass out'],
        'after': S['The morning after'], 'worn': S['Being worn out'], 'nod': S['Nodding off'], 'hungry': S['Hungry'], 'full': S['Ate too much'], 'fish': bare(S['Ate spoiled fish']), 'bad': inside(S['Ate spoiled fish'], 'Anything else spoiled'),
        'chilled': S['Chilled'], 'heavy': S['Carrying too much']}
# Part 17, all of it.
E = text[text.index('## Phase 4 words, part 17'):]; k = E.find('\n## ', 5); E = E[:k] if k > 0 else E
def rows(s): return [[c.strip() for c in l.strip('|').split('|')] for l in s.splitlines() if l.startswith('| ')][1:]
def lines(s): return [re.sub(r'\s*\((?:plainest|Only if they’re close\.)\)', '', x).strip() for x in s.split(' / ')]
YOU = {'well': 'Well fed', 'hungry': 'Hungry', 'over': 'Ate too much', 'queasy': 'Ate something bad', 'rested': 'Well rested', 'tired': 'Tired', 'worn': 'Worn out', 'tipsy': 'Tipsy', 'drunk': 'Drunk', 'hungover': 'Hungover'}
page = {**dict(rows(sec('1\\.', E))), **dict(rows(sec('8\\.', E)))}; you = {k: [v, page[v]] for k, v in {**YOU, 'clean': 'Clean', 'dirty': 'Dirty', 'filthy': 'Filthy', 'bloody': 'Bloody', 'chilled': 'Chilled'}.items()}
T2 = said(sec('2\\.', E)); folkSick = [{'text': lines(x)[0], **({'close': True} if 'Only if they’re close' in x else {})} for x in T2['Townsfolk who see it'].split(' / ')]
sick = {'self': lines(T2['Jonah or Wren, right after']), 'folk': folkSick, 'lottie': T2['Lottie, when it’s her floor'], 'drunk': lines(T2['A drunk townsperson, after they’ve been sick'])}
T3 = sec('3\\.', E); HOMES, GOES = said(T3[:T3.index('**What you can say**')]), said(T3[T3.index('**You go**'):]); WHO = {'any': 'Anybody', 'gus': 'Gus', 'remy': 'Remy', 'nola': 'Nola'}
home = {k: HOMES[v] for k, v in WHO.items()}; first, again = home['gus'].split(' (Part 3’s line.) If he’s already said it that day: '); home['gus'] = first; assert first == own['gus']['drunk'], first
mine = re.findall(r'^\d\. (“[^”]*”)', T3, re.M)
watch = {'home': home, 'again': {'gus': again}, 'go': mine[0], 'wont': mine[1], 'goes': {k: GOES[v] for k, v in WHO.items()}}
slur = [lines(l[2:])[0] for l in sec('4\\.', E).splitlines() if l.startswith('- ')]; assert 'plainest' in sec('4\\.', E).splitlines()[4], 'the plainest comes first'
D5 = dict(rows(sec('5\\.', E))); dark = {'drink': [D5['Out cold drunk, going dark'], D5['Waking up where you fell']], 'sleep': [D5['Nodding off standing up'], D5['Waking up from that']]}
S6 = sec('6\\.', E); R6, SELL = dict(rows(S6)), said(S6); bad = {'word': R6['After its name'].strip('()'), 'names': {'fresh_fish': R6['Fresh fish, once it’s spoiled'].split(' (')[0]}, 'says': R6['What the Pack says, for anything spoiled']}
rot = {'amos': SELL['Amos'], 'lottie': SELL['Lottie'], 'drifter': SELL['The drifter']}; ground = re.search(r'The button: (.*)', sec('7\\.', E)).group(1).strip()
# Dirt, blood and washing (D-160): part 17, sections 9 to 12, and Lottie's bath and laundry (part 5).
S9 = sec('9\\.', E); on = re.findall(r'\(([a-z]+)\)', S9)[:3]; assert on == ['dirty', 'bloody', 'damp'], on
W10 = dict(rows(sec('10\\.', E))); wash = {'pump': W10['The pump'], 'stand': W10['The washstand'], 'home': W10['The tub at home'], 'lottie': W10['The tub at Lottie’s']}
S11 = sec('11\\.', E); R11 = dict(rows(S11)); dry = re.search(r'she says, (“[^”]*”)', S11).group(1)
T12 = said(sec('12\\.', E)); smell = {'any': lines(re.sub(r'\s*\(Part 4’s line\.\)', '', T12['Anybody'])), **{k: T12[v] for k, v in {'gus': 'Gus', 'remy': 'Remy', 'nola': 'Nola'}.items()}}
LB = sec('Lottie’s bath and laundry'); q = '(“[^”]*”)'
def lot(a, b=None): i = LB.index(a) + len(a); m = re.match(r'[^“]*', LB[i:]); r = LB[i:].split('\n')[0]; r = r[:r.index(b)] if b else r; return re.sub(r'^.*?Lottie: ', '', r).strip()
bath = {'ask': re.search(r'1\. ' + q, LB).group(1), 'first': lot('1. “Do you do baths?” → (once)', ' Every time after'), 'again': re.search(r'Every time after, Lottie: ' + q, LB).group(1),
        'yes': re.search(r'\(Betties\) ' + q + r' → \(once\) Lottie: “Boots', LB).group(1), 'boots': lot('“I’ll take one.” → (once)'), 'no': '“Not today.”', 'suit': re.search(r'“Not today\.” → Lottie: ' + q, LB).group(1), 'neighbors': re.search(r'If they’re filthy, once: ' + q, LB).group(1),
        'after': {'filthy': lot('if they went in filthy, (once)'), 'bloody': lot('if they went in bloody, (once)'), 'any': lot('any other time,')}, 'cold': re.search(r'for a bath, Lottie: ' + q, LB).group(1)}
L2 = LB[LB.index('2. “Can you wash'):LB.index('3. “Do you have a room')]
laundry = {'ask': '“Can you wash some clothes?”', 'first': lot('2. “Can you wash some clothes?” → (once)', ' Every time after'), 'again': re.search(r'Every time after, Lottie: ' + q, L2).group(1), 'blood': lot('before the player pays → (once)'),
           'here': '“Here.”', 'basket': lot('“Here.” → (once)'), 'only': re.search(r'the only outfit they’ve got → Lottie: ' + q, L2).group(1), 'clean': re.search(r'nothing’s dirty → Lottie: ' + q, L2).group(1),
           'early': re.search(r'before morning, Lottie: ' + q, L2).group(1), 'dry': dry, 'crab': re.search(r'Picking them up, \(once\) Lottie: ' + q, L2).group(1), 'done': re.search(r'Picking them up.*Every time after, Lottie: ' + q, L2).group(1), 'cold': re.search(r'For anything else, Lottie: ' + q, LB).group(1),
           'page': {'company': R11['Company heading'], 'aside': R11['Aside under it'], 'plain': R11['Plain heading'], 'button': R11['The button'], 'at': R11['After the name of clothes she has'].strip('()')}}
room = {'ask': '“Do you have a room?”', 'says': lot('3. “Do you have a room?” → ')}
for w in (bath['no'], laundry['ask'], laundry['here'], room['ask']): assert w in LB, w
out = {'about': 'How you are (phase 4, build 8, D-159). Made by tools/condition_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here. day: only by day; only: a sign or a lamp; betty: only in the square, going by her.',
       'rest': 3, 'folk': {k: folk(P[v]) for k, v in states.items()}, 'several': folk(P['More than one at once']), 'own': own, 'bump': bump, 'weave': weave, 'self': self, 'you': you, 'sick': sick, 'watch': watch, 'slur': slur, 'dark': dark, 'bad': bad, 'rot': rot, 'ground': ground, 'on': on, 'wash': wash, 'smell': smell, 'bath': bath, 'laundry': laundry, 'room': room}
(root / 'src/data/condition.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
