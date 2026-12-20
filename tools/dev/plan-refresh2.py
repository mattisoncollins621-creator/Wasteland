import sys
src, dst, first = sys.argv[1], sys.argv[2], sys.argv[3]
old = open(dst).read().split('\n')
assert old[0].startswith('> Copy of the "Plan" tab') and old[1].startswith('> The living version is'), old[:2]
body = open(src).read()
open(dst, 'w').write('> ' + first + '\n' + old[1] + '\n\n' + body.lstrip('\n'))
print('has step 6 build:', 'Step 6, the first build (Dec 19)' in body, len(body))
