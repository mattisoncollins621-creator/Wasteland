import json, re, sys
story = open(sys.argv[1]).read().split('\n')
def strings(o, out):
    if isinstance(o, str): out.append(o)
    elif isinstance(o, list):
        for x in o: strings(x, out)
    elif isinstance(o, dict):
        for x in o.values(): strings(x, out)
    return out
blob = []
for f in sys.argv[2:]:
    strings(json.load(open(f)), blob)
def norm(s):
    s = s.replace('\u201c', '').replace('\u201d', '').replace('"', '')
    s = s.replace('\u2019', "'").replace('\u2018', "'").replace('\\[', '[').replace('\\]', ']')
    s = re.sub(r'\{[a-zA-Z]+\}', '#', s)
    s = re.sub(r'\s+', ' ', s)
    return s.strip().lower()
hay = norm(' \u00a6 '.join(blob))
def rng(start, end=None):
    a = next(i for i, l in enumerate(story) if l.startswith(start)) + 1
    b = next((i for i, l in enumerate(story) if i >= a and end and l.startswith(end)), len(story))
    return (a, b)
ranges = [rng('## Step 8: everyday conversations (final)', '## Phase 3'), rng('## Phase 1: the pamphlets quest')]
miss = []; n = 0
for a, b in ranges:
    for i in range(a - 1, min(b, len(story))):
        for q in re.findall('\u201c([^\u201d]{4,})\u201d', story[i]):
            n += 1
            k = norm(q)
            k2 = re.sub(r'\b\d+\b', '#', k)
            if k in hay or k2 in re.sub(r'\b\d+\b', '#', hay): continue
            miss.append((i + 1, q))
print('quoted lines', n, 'not found', len(miss))
for i, q in miss: print(i, '|', q[:200])
