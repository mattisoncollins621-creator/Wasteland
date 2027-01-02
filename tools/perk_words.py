#!/usr/bin/env python3
"""The words of skills, perks and backgrounds (phase 4, build 9, D-161), taken from docs/STORY.md into src/data/perks.json and src/data/backgrounds.json, so that nobody
retypes one: part 7 (the 52 perks, and the three moves people teach), part 18 (picking one, perks in play, the six backgrounds), and the six "as a kid, they say" lines
of Dec 19. Run it again after a line there has changed: python3 tools/perk_words.py. The lint holds them together."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent; text = (root / 'docs/STORY.md').read_text()
def part(h): i = text.index(h); k = text.find('\n## ', i + 5); return text[i:k] if k > 0 else text[i:]
P7, P18 = part('## Phase 4 words, part 7: perks'), part('## Phase 4 words, part 18')
def sec(n, t): a = re.search(rf'^### {n}\. .*$', t, re.M); b = re.search(r'\n### ', t[a.end():]); return t[a.end(): a.end() + b.start() if b else None]
def rows(s): return [[c.strip() for c in l.strip().strip('|').split('|')] for l in s.splitlines() if l.startswith('| ')][1:]
def said(s, k): m = re.search(rf'^- {re.escape(k)}: (.*)$', s, re.M); assert m, k; return m.group(1).strip()
bare = lambda s: s.strip('“”')
# ---- The 52, in the plan's order: what the game calls each (src/perks.js says what it does) ----
IDS = {'guns': ['norush', 'nowaiting', 'seated', 'firstcome', 'moving', 'gentlyused'], 'melee': ['third', 'dessert', 'downfront', 'extended', 'sender', 'solicitors'],
       'sneak': ['quiet', 'finders', 'outofsight', 'shuttle', 'reachout', 'grass'], 'lockpick': ['room', 'handle', 'listen', 'found', 'disturb', 'comein'],
       'speech': ['again', 'moment', 'mistake', 'wise', 'happyhour', 'discount'], 'barter': ['warmer', 'patience', 'pockets', 'noquestions', 'usual', 'vintage'],
       'medicine': ['prompt', 'better', 'waste', 'never', 'kitchen', 'beauty'], 'repair': ['little', 'built', 'buytwo', 'apart'], 'athletics': ['norunning', 'pardon', 'upnatem', 'baggage', 'stairs', 'pool']}
skills = {}
for i, (skill, ids) in enumerate(IDS.items()):
    R = rows(sec(i + 1, P7)); assert len(R) == len(ids), (skill, len(R)); assert re.search(rf'^### {i + 1}\. {skill.capitalize()}', P7, re.M), skill; skills[skill] = {k: [r[1], r[2]] for k, r in zip(ids, R)}
S10 = sec(10, P7); taught = {k: [r[2], r[3]] for k, r in zip(['nola', 'gus', 'royce'], rows(S10))}
def lesson(name):
    a = S10.index(f'\n**{name}**\n'); b = S10.find('\n**', a + len(name) + 6); T = S10[a:b if b > 0 else None]; L = [l[2:] for l in T.splitlines() if l.startswith('- ')]; who = lambda l: re.match(r'\*\*(.+?):\*\* (.*)$', l)
    yes, no = re.search(r'\*\*Player, one:\*\* (“[^”]*”) / \*\*two:\*\* (“[^”]*”)', T).groups(); theirs = [who(l).group(2) for l in L if who(l) and who(l).group(1) == name]
    return {'ask': who(L[0]).group(2), 'offer': theirs[0], 'yes': yes, 'no': no, 'later': next(who(l).group(2) for l in L if l.startswith('**If ')), 'then': theirs[1:]}
lessons = {k: lesson(k.capitalize()) for k in ('nola', 'gus', 'royce')}
# ---- Part 18 ----
S = {n: sec(n, P18) for n in range(1, 18)}; some, many, none = [x.strip() for x in said(S[3], 'Picks').split(' / ')]; take, notyet = said(S[4], 'Buttons').split(' / ')
self = re.findall(r'^- (“[^”]*”)$', S[13], re.M)
perks = {'about': 'Skills and perks (phase 4, build 9, D-161). Made by tools/perk_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here. Each perk: [its name, what it says].',
  'skills': skills, 'taught': taught, 'lessons': lessons,
  'notice': {'company': said(S[1], 'Company'), 'plain': said(S[1], 'Plain')}, 'beside': [said(S[2], 'One waiting'), said(S[2], 'More than one')],
  'page': {'company': bare(said(S[3], 'Company heading')), 'aside': said(S[3], 'Aside'), 'plain': said(S[3], 'Plain heading'), 'picks': [none, some, many], 'next': said(S[3], 'The next one'), 'yours': said(S[3], 'On a perk they already have'), 'take': said(S[3], 'The button')},
  'sure': {'company': bare(said(S[4], 'Company')), 'plain': said(S[4], 'Plain'), 'yes': take, 'no': notyet}, 'empty': {'company': bare(said(S[5], 'Company')), 'plain': said(S[5], 'Plain')},
  'shown': {'heading': said(S[6], 'The heading'), 'notice': said(S[6], 'The notice')}, 'again': said(S[7], 'The reply'),
  'mistake': {'any': re.findall(r'^- Anybody: (.*)$', S[8], re.M), **{k: said(S[8], k.capitalize()) for k in ('gus', 'remy', 'nola', 'lottie', 'amos')}},
  'warmer': said(S[9], 'On the trading page'), 'lock': said(S[10], 'The prompt, for a door or a chest'), 'apart': said(S[11], 'The button in the Pack'), 'keys': {'nola': said(S[12], 'Nola’s Trick'), 'royce': said(S[12], 'Royce’s Shove')}, 'fell': self[:3], 'swim': self[3]}
assert len(self) == 4 and len(perks['mistake']['any']) == 3
(root / 'src/data/perks.json').write_text(json.dumps(perks, ensure_ascii=False, indent=1) + '\n')
# ---- The six ----
BG = {'deckhand': ['Deckhand', 'marlinspike'], 'guard': ['Caravan guard', 'guard_whistle'], 'salvager': ['Salvager', 'dive_slate'], 'medic': ['Medic’s hand', 'clinic_scissors'], 'trapper': ['Trapper', 'snare_wire'], 'gambler': ['Gambler', 'card_deck']}
line = dict(rows(S[14])); home = {r[0]: r[1:] for r in rows(S[15])}; i = text.index('| Background | The ten years | Head start | As a kid, they say |'); table = {r[0]: r for r in rows(text[i:text.index('\n\n', i)])}
WHO = {'Odessa': 'odessa', 'Remy': 'remy', 'Gus': 'gus', 'the drifter': 'drifter', 'The drifter': 'drifter', 'Junie': 'junie', 'Eli': 'eli', 'Faye': 'faye', 'Amos': 'amos', 'Lottie': 'lottie'}
def replies(name):
    a = S[16].index(f'\n**{name}**\n'); b = S[16].find('\n**', a + 4); L = [l[2:] for l in S[16][a:b if b > 0 else None].splitlines() if l.startswith('- ')]; out = []
    for q, r in zip(L[::2], L[1::2]): m, n = re.match(r'To ([^:]+): (.*)$', q), re.match(r'([^:]+): (.*)$', r); assert WHO[m.group(1)] == WHO[n.group(1)], (q, r); out.append({'to': WHO[m.group(1)], 'you': bare(m.group(2)), 'say': n.group(2)})
    assert len(out) == 2, name; return out
old = S[14][S[14].index('For a game that was started'):]
bg = {'about': 'The six backgrounds (phase 4, build 9, D-161). Made by tools/perk_words.py from docs/STORY.md: change a line there, never here. What each gives is src/background.js.',
  'page': {'company': bare(said(S[14], 'Company heading')), 'aside': said(S[14], 'Aside'), 'lead': said(S[14], 'Plain lead')}, 'old': {'company': bare(said(old, 'Company')), 'plain': said(old, 'Plain')},
  'six': {k: {'name': n, 'line': line[n], 'kid': table[n][3], 'thing': thing, 'item': home[n], 'replies': replies(n)} for k, (n, thing) in BG.items()}}
(root / 'src/data/backgrounds.json').write_text(json.dumps(bg, ensure_ascii=False, indent=1) + '\n')
print(sum(len(v) for v in skills.values()), 'perks,', len(bg['six']), 'backgrounds')
