"""Puts the kids' retellings from scripts/gita_kids/ into gita/<N>.json as kids_en and kids_gu.
Run after changing a retelling: python3 scripts/add_gita_kids.py  (build_gita.py also runs it).
Check first with scripts/check_gita_kids.py, and run scripts/update_offline.cjs afterwards."""
import glob, json, os, re

here = os.path.dirname(os.path.abspath(__file__))
kids = {}
for path in glob.glob(os.path.join(here, 'gita_kids', 'ch*.json')):
    chapter = int(re.match(r'ch(\d+)', os.path.basename(path))[1])
    for verse, text in json.load(open(path, encoding='utf-8')).items():
        assert (chapter, int(verse)) not in kids, ('written twice', chapter, verse)
        kids[chapter, int(verse)] = text
used = 0
for chapter in range(1, 19):
    path = os.path.join(here, '..', 'gita', f'{chapter}.json')
    rows = json.load(open(path, encoding='utf-8'))
    for row in rows:
        row['kids_en'], row['kids_gu'] = (s.strip() for s in kids[chapter, row['v']])
        used += 1
    json.dump(rows, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
assert used == len(kids), 'some retellings match no verse'
print(used, 'kids’ verses added')
