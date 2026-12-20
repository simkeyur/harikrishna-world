"""Build Shrimad Bhagvatam (Dasham Skandh) data for Harikrishna World.

Usage: python3 scripts/build_bhagvatam.py [path/to/gitagyan.github.io/www/bhagvatam]

Reads assets/data/bhagvatam.db and images/timeline from the gitagyan site, plus the
kids' retellings in scripts/bhag_kids/ch<N>.json, and writes:
  bhag/index.json   the 15 phases with their chapters (a chapter is live when its kids file exists)
  bhag/<N>.json     verses for live chapters: Sanskrit, translations, kids' line
  bhag/img/*.webp   phase pictures
"""
import json, os, re, sqlite3, sys
from PIL import Image

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = (sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, '..', 'gitagyan.github.io', 'www', 'bhagvatam')).rstrip('/')
out = os.path.join(root, 'bhag')
os.makedirs(os.path.join(out, 'img'), exist_ok=True)
db = sqlite3.connect(os.path.join(src, 'assets', 'data', 'bhagvatam.db'))
DEV = '०१२३४५६७८९'

def end_number(text, fallback):
    m = re.findall(r'([०-९]+)\s*॥\s*$', text.strip())
    return int(''.join(str(DEV.index(c)) for c in m[0])) if m else fallback

timeline = json.loads(db.execute("select value from metadata where key='timeline'").fetchone()[0])
chapters = {r[0]: r for r in db.execute('select chapter_number, name, name_translation, name_meaning_gujarati, chapter_summary, chapter_summary_gujarati from chapters')}
live = set()
for n in sorted(chapters):
    path = os.path.join(root, 'scripts', 'bhag_kids', f'ch{n}.json')
    if not os.path.exists(path):
        continue
    kids = json.load(open(path, encoding='utf-8'))
    rows = db.execute('select id, verse_number, text from verses where chapter_number=? order by verse_order', (n,)).fetchall()
    missing = [str(v) for _, v, _ in rows if str(v) not in kids]
    extra = set(kids) - {str(v) for _, v, _ in rows} - {'talk'}
    assert not missing and not extra, (n, 'missing', missing, 'extra', sorted(extra))
    verses = []
    for i, (vid, v, text) in enumerate(rows):
        tr = dict(db.execute('select lang, description from translations where verse_id=?', (vid,)).fetchall())
        nxt = rows[i + 1][1] if i + 1 < len(rows) else None
        last = max(v, end_number(text, (nxt - 1) if nxt else v))
        sa = re.sub(r'॥\s*\n\s*([०-९]+(?:-[०-९]+)?)\s*॥', r'॥\1॥', text.strip()).replace('\u200d', '')
        # The source DB omits the Sanskrit for 10.42.22. Restore it from
        # SrimadBhagvatam/output/chapters/skandh_10/adhyay_042.json.
        if not sa and (n, v) == (42, 22):
            sa = 'तयोस्तदद्भुतं वीर्यं निशाम्य पुरवासिनः।\nतेजः प्रागल्भ्यं रूपं च मेनिरे विबुधोत्तमौ॥२२॥'
        if not sa:
            raise ValueError(f'Missing Sanskrit for 10.{n}.{v}')
        verses.append({'v': v, 'to': last, 'sa': sa, 'en': tr['english'].strip(), 'gu': tr['gujarati'].strip(),
                       'kids_en': kids[str(v)][0].strip(), 'kids_gu': kids[str(v)][1].strip()})
    c = chapters[n]
    json.dump({'n': n, 'sum_en': c[4].strip(), 'sum_gu': c[5].strip(), 'talk': kids['talk'], 'verses': verses},
              open(os.path.join(out, f'{n}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    live.add(n)

phases = []
for p in timeline['phases']:
    img_path = os.path.join(src, 'images', 'timeline', p['id'] + '.webp')
    if os.path.exists(img_path):
        img = Image.open(img_path).convert('RGB')
        img.thumbnail((900, 900))
        img.save(os.path.join(out, 'img', p['id'] + '.webp'), quality=80)
    a, b = p['range']
    phases.append({'id': p['id'], 'en': p['title'], 'gu': p['title_gujarati'], 'img': 'bhag/img/' + p['id'] + '.webp',
                   'chapters': [{'n': n, 'sa': chapters[n][1], 'en': chapters[n][2], 'gu': chapters[n][3], 'live': n in live} for n in range(a, b + 1)]})
hero_path = os.path.join(src, 'images', 'bhagvatam.jpg')
if os.path.exists(hero_path):
    hero = Image.open(hero_path).convert('RGB'); hero.thumbnail((1000, 1000))
    hero.save(os.path.join(out, 'img', 'hero.webp'), quality=80)
json.dump(phases, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('live chapters:', sorted(live))
