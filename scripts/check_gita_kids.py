"""Checks the kids' Gita verses in scripts/gita_kids/. It finds gaps and slips; a person still checks the meaning.
Usage: python3 scripts/check_gita_kids.py          every chapter
       python3 scripts/check_gita_kids.py ch12     one chapter or one file (ch2 or ch2_a)"""
import collections, glob, json, os, re, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
folder = os.path.join(root, 'scripts', 'gita_kids')
JOBS = {'ch1_a': (1, 24), 'ch1_b': (25, 47), 'ch2_a': (1, 24), 'ch2_b': (25, 48), 'ch2_c': (49, 72), 'ch3_a': (1, 22), 'ch3_b': (23, 43),
        'ch4_a': (1, 21), 'ch4_b': (22, 42), 'ch5': (1, 29), 'ch6_a': (1, 24), 'ch6_b': (25, 47), 'ch7': (1, 30), 'ch8': (1, 28), 'ch9': (1, 34),
        'ch10_a': (1, 21), 'ch10_b': (22, 42), 'ch11_a': (1, 28), 'ch11_b': (29, 55), 'ch12': (1, 20), 'ch13': (1, 35), 'ch14': (1, 27),
        'ch15': (1, 20), 'ch16': (1, 24), 'ch17': (1, 28), 'ch18_a': (1, 26), 'ch18_b': (27, 52), 'ch18_c': (53, 78)}
chapter = lambda name: int(re.match(r'ch(\d+)', name)[1])
HARD = re.compile(r'\b(transcend\w*|equanimity|equipois\w*|sense objects?|material nature|attachments?|austerit\w*|renunciat\w*|lust\w*|sex\w*|womb|castes?|slay\w*|slain|blood\w*|sinners?)\b', re.I)
VAGUE = re.compile(r'\bthis verse\b|આ શ્લોક', re.I)

errors, seen, done = [], {}, 0
want = sys.argv[1] if len(sys.argv) > 1 else ''
jobs = [n for n in JOBS if not want or n == want or n.split('_')[0] == want]
if not jobs:
    sys.exit(f'No such chapter or file: {want}')
for path in glob.glob(os.path.join(folder, '*')):
    if os.path.basename(path).removesuffix('.json') not in JOBS:
        errors.append(f'{os.path.basename(path)}: not in the job list')

for name in jobs:
    first, last = JOBS[name]
    path = os.path.join(folder, name + '.json')
    if not os.path.exists(path):
        errors.append(f'{name}: file missing')
        continue
    try:
        pairs = json.load(open(path, encoding='utf-8'), object_pairs_hook=list)
        assert isinstance(pairs, list) and all(isinstance(p, tuple) for p in pairs), 'must be one JSON object'
    except (ValueError, AssertionError) as e:
        errors.append(f'{name}: {e}')
        continue
    expected = [str(v) for v in range(first, last + 1)]
    counts = collections.Counter(k for k, _ in pairs)
    errors += [f'{name}: verse {k} missing' for k in expected if k not in counts]
    errors += [f'{name}: "{k}" does not belong here' for k in counts if k not in expected]
    errors += [f'{name}: verse {k} appears twice' for k, n in counts.items() if n > 1]
    openings = []
    for key, value in pairs:
        at = f'{chapter(name)}.{key}'
        if not (isinstance(value, list) and len(value) == 2 and all(isinstance(x, str) and x.strip() for x in value)):
            errors.append(f'{at}: must be [English, Gujarati]')
            continue
        en, gu = value
        problems = []
        for lang, text, low, high in (('English', en, 8, 38), ('Gujarati', gu, 6, 38)):
            n = len(text.split())
            if not low <= n <= high: problems.append(f'{lang} has {n} words')
            longest = max(len(part.split()) for part in re.split(r'[.!?]+["”’\']?\s', text))
            if longest > 23: problems.append(f'{lang} has a sentence of {longest} words; split it')
            if re.search(r'[*_#`<>\n]|[\U0001F000-\U0001FAFF]', text): problems.append(f'{lang} has formatting or emoji')
            if not re.search(r'[.!?]["”’\']?$', text.strip()): problems.append(f'{lang} does not end like a sentence')
            if text in seen: problems.append(f'{lang} is the same as {seen[text]}')
            seen[text] = at
        if re.search(r'[\u0900-\u0963\u0966-\u097F\u0A80-\u0AFF]', en): problems.append('English has Indian letters')
        if re.search(r'[A-Za-z0-9\u0900-\u0963\u0966-\u097F]', gu): problems.append('Gujarati has English or Devanagari letters or digits')
        if re.search('દ્રઢ|તત્વ|મારા તરફ|જેમના મન', gu): problems.append('Gujarati spelling: ' + re.search('દ્રઢ|તત્વ|મારા તરફ|જેમના મન', gu)[0])
        if HARD.search(en): problems.append(f'hard word "{HARD.search(en)[0]}"')
        if VAGUE.search(en + ' ' + gu): problems.append('talks about "this verse" instead of saying it')
        if re.search(r'\bMaharaj\b', en) or 'મહારાજ' in gu: problems.append('names Maharaj; name the speaker as the verse does')
        errors += [f'{at}: {p}' for p in problems]
        openings.append((at, ' '.join(en.split()[:3]).lower()))
        done += not problems and key in expected
    for a, b, c in zip(openings, openings[1:], openings[2:]):
        if a[1] == b[1] == c[1]: errors.append(f'{a[0]} to {c[0]}: three verses in a row start "{a[1]}"')

total = sum(JOBS[n][1] - JOBS[n][0] + 1 for n in jobs)
print('\n'.join(errors))
print(f'{done} of {total} verses ready, {len(errors)} problems')
sys.exit(bool(errors))
