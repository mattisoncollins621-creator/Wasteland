#!/usr/bin/env python3
"""The words of how you are (phase 4, build 8, D-159), taken from docs/STORY.md into src/data/condition.json, so that nobody retypes one: what people say of it in
passing, what the fifteen say in place of a greeting (their sheets, part 3), what a drunk says on the way home, and what Jonah and Wren mutter (part 6).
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
out = {'about': 'How you are (phase 4, build 8, D-159). Made by tools/condition_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here. day: only by day; only: a sign or a lamp; betty: only in the square, going by her.',
       'rest': 3, 'folk': {k: folk(P[v]) for k, v in states.items()}, 'several': folk(P['More than one at once']), 'own': own, 'bump': bump, 'weave': weave, 'self': self}
(root / 'src/data/condition.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
