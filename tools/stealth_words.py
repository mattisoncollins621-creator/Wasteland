#!/usr/bin/env python3
"""The words of stealth (phase 4, build 5, D-151), taken from docs/STORY.md into src/data/stealth.json, so that nobody retypes one.
The copy in docs/STORY.md is the plan document's own ("Phase 4 words", part 12, and "Looking for you in the dark"). Run it again after a
line there has changed: python3 tools/stealth_words.py. The lint holds the two together. Part 13, the watch's shotgun, goes in with it (D-152)."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
text = (root / 'docs/STORY.md').read_text()
a = text.index('## Phase 4 words, part 12: stealth'); T = text[a:text.index('## Phase 4 words, part 13')]
def sec(n): h = re.search(rf'^### {n}\. .*$', T, re.M); j = re.search(r'\n### ', T[h.end():]); return T[h.end(): h.end() + j.start() if j else None]
def bullets(s): return [b.strip() for b in re.findall(r'^- (.*)$', s, re.M)]
def lab(b): m = re.match(r'\*\*(.+?):?\*\*:?\s*(.*)$', b); return (m.group(1).rstrip(':'), m.group(2)) if m else (None, b)
def rows(s): return {c[0].strip(): c[1].strip() for c in ([x for x in l.strip().strip('|').split('|')] for l in s.splitlines() if l.startswith('|') and not re.match(r'\|[-| ]+\|$', l))}
def alts(s): return [x.strip() for x in re.split(r' / (?=[“*])', s)]
def titled(s): D = re.split(r'^\*\*(.+?)\*\*$', s, flags=re.M); return {D[i]: bullets(D[i + 1]) for i in range(1, len(D), 2)}
WHO = {'Anybody': 'any', 'Gus': 'gus', 'Remy': 'remy', 'Nola': 'nola', 'Odessa': 'odessa', 'Eli': 'eli', 'Lottie': 'lottie', 'Faye': 'faye', 'Amos': 'amos', 'Junie': 'junie'}
by = lambda L: {WHO[lab(b)[0]]: lab(b)[1] for b in L}
out = {'about': 'Stealth (phase 4, build 5, D-151 and D-152). Made by tools/stealth_words.py from docs/STORY.md, which is the plan document word for word: change a line there, never here.'}
L = rows(sec(4)); out['lamp'] = {'lit': L['It’s lit'], 'out': L['It’s out']}
out['heard'] = rows(sec(5))['Somebody has heard you']
W = titled(sec(7)); out['watch'] = {'lampOut': by(W['A lamp goes out near them']), 'broken': by(W['A lamp gets broken']), 'found': by(W['They find you hiding, and there’s nothing they can prove']), 'giveUp': by(W['They give up looking'])}
N = bullets(sec(8)); note = re.compile(r'^(“.*?”)(?: \((.*)\))?$'); out['newLamp'] = [{'text': m.group(1), **({'plain': True} if 'plainest' in (m.group(2) or '') else {}), **({'near': True} if 'close by' in (m.group(2) or '') else {})} for m in map(note.match, N)]
L = rows(sec(12)); out['listen'] = {'hold': re.search(r', (hold E listen)', L['The prompt']).group(1), 'talk': L['People talking'], 'up': L['Somebody up and about'], 'asleep': L['Somebody asleep'], 'more': L['More than one asleep'], 'none': L['Nothing']}
out['mumble'] = by(bullets(sec(13)))
P = titled(sec(14)); pair = lambda L: [[WHO[lab(b)[0]], lab(b)[1]] for b in L]
out['pair'] = {'any': [lab(b)[1] for b in P['Any two']], 'gus+remy': pair(P['Gus and Remy']), 'gus+nola': pair(P['Gus and Nola']), 'remy+nola': pair(P['Remy and Nola'])}
D = titled(sec(15)); out['day'] = {'any': [{'text': m.group(1), **({'plain': True} if 'plainest' in (m.group(2) or '') else {}), **({'watch': True} if 'Only if they were' in (m.group(2) or '') else {})} for m in map(note.match, D['Anybody'])], **by(D['The six'])}
S = T[T.index('### Looking for you in the dark'):]; i, j = S.index('Townsfolk'), S.index('The watch (once'); k = S.index('People who want you dead')
def group(s, names): B = dict(lab(b) for b in bullets(s)); return {v: alts(B[n]) for n, v in names.items()}
F = out['folk'] = group(S[i:j], {'They hear something': 'hear', 'Coming to look': 'come', 'They half saw you': 'half', 'Searching': 'search', 'A lamp goes out': 'lampOut', 'A lamp gets shot': 'lampShot', 'You throw something': 'thrown', 'You whistle': 'whistle', 'Giving up': 'giveUp', 'They find you': 'found'})
m = re.match(r'(“.*?”) A few steps\. (“.*?”)$', F['search'][0]); F['search'][0] = m.group(1); out['folkThen'] = {m.group(1): m.group(2)}
G = group(S[j:k], {'They hear something': 'hear', 'Searching': 'search', 'Gus': 'gus'}); out['watch'].update(hear=G['hear'], search=G['search'], gusSearch=G['gus'])
B = dict(lab(b) for b in bullets(S[k:])); out['foe'] = {'search': alts(B['Searching']), 'lost': alts(B['They’ve lost you'])}
# --- the second half (D-152): lamp oil, clothes, from behind, pockets, waking up ---
R = [[c.strip() for c in l.strip().strip('|').split('|')] for l in sec(1).splitlines() if l.startswith('| Can')]; out['oil'] = {'name': R[0][0], 'about': R[0][1]}
R = [[c.strip() for c in l.strip().strip('|').split('|')] for l in sec(2).splitlines() if l.startswith('|') and not re.match(r'\|[-| ]+\|$', l)][1:]; out['left'] = {'lantern': [r[1] for r in R], 'candle': [r[2] for r in R]}
L = rows(sec(3)); out['fill'] = {'lantern': L['The button on the lantern, in the Pack'], 'can': L['The button on the can'], 'full': L['After filling it'], 'last': L['After filling it, if that used up the can'], 'already': L['It doesn’t need any'], 'none': L['No oil'], 'low': L['It’s running low in your hand'], 'out': L['It goes out'], 'candle': L['A candle burns all the way down']}
R = [[c.strip() for c in l.strip().strip('|').split('|')] for l in sec(6).splitlines() if l.startswith('| Noise') or l.startswith('| In the dark')]; out['worn'] = {'noise': R[0], 'dark': R[1]}
L = rows(sec(9)); out['behind'] = {'any': L['Anybody'], 'spared': L['Somebody the story still needs'], 'gun': L['There’s a gun in your hand']}
L = rows(sec(10)); m = re.match(r'(.*?) \(or (.*?)\)$', L['Money']); bare = lambda s: re.sub(r' \(Part 1’s words\.\)$', '', s)
out['pocket'] = {'prompt': L['The prompt'], 'stop': L['While your hand’s in there'], 'found': L['Each thing you find'], 'money': m.group(1), 'one': m.group(2), 'got': L['You let go with something'], 'soon': L['You let go before you found anything'], 'empty': bare(L['There was nothing']), 'seen': bare(L['Somebody else saw'])}
WHO.update({'The drifter': 'drifter', 'Hester': 'hester', 'Royce': 'royce', 'Price': 'price', 'Beau': 'beau', 'Verna': 'verna'}); S = sec(11); out['wake'] = {**by(bullets(S)), 'any': re.search(r'Anybody without a sheet uses (“.*?”)', S).group(1)}
# --- part 13: the watch's shotgun ---
T = text[text.index('## Phase 4 words, part 13'):]; B = {lab(b)[0]: lab(b)[1] for b in bullets(sec(1))}
m = re.match(r'(“.*?”) \(Or (“.*?”) if Gus is down or dead\.\)$', B['It’s the watch’s shotgun you’ve got']); n = re.search(r'\*\*Gus:\*\* (“.*?”)', B['She doesn’t know yet'])
G = out['gun'] = {'calls': {'gone': B['She knows it’s gone'], 'goneNoGus': B['She knows it’s gone, and Gus is down or dead'], 'yours': m.group(1), 'yoursRemy': m.group(2), 'gusHasnt': n.group(1)}}
N = titled(sec(2)); k = [x for x in re.split(r'^\*\*(They were the one who had it|Somebody else had it)\.\*\*.*$', sec(2), flags=re.M)]; G['own'] = by(bullets(k[2])); G['other'] = by(bullets(k[4])); G['proof'] = by(bullets(sec(3))); G['back'] = by(bullets(sec(4)))
L = rows(sec(5)); G.update(name=L['Its name'], about=L['In the Pack'], word=L['It gets around'])
(root / 'src/data/stealth.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
