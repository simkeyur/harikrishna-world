"""Build Vachanamrut data for Harikrishna World.

Usage: python3 scripts/build_vachanamrut.py [path/to/vachanamrutapp.github.io/www]

Reads the vachanamrutapp site (assets/data/vachanamrut.db, assets/chapter-mappings.json,
images/) and the kids' teachings in scripts/vach_kids/*.json, then writes:
  vach/sections.json        all 11 sections with their Vachanamrut titles
  vach/v/<id>.json          full text + kids' teaching, for Vachanamruts that have a teaching
  vach/quiz-<section>.json  study quiz questions, for sections whose teachings are complete
  vach/img/<n>.webp         section pictures
"""
import glob, json, os, sqlite3, sys
from PIL import Image

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = (sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, '..', 'vachanamrutapp.github.io', 'www')).rstrip('/')
out = os.path.join(root, 'vach')
for d in ('', 'v', 'img'):
    os.makedirs(os.path.join(out, d), exist_ok=True)

kids = {}
for f in sorted(glob.glob(os.path.join(root, 'scripts', 'vach_kids', '*.json'))):
    for k, v in json.load(open(f, encoding='utf-8')).items():
        assert k not in kids, ('duplicate teaching', k)
        for field in ('en', 'gu', 'talk_en', 'talk_gu'):
            assert v.get(field, '').strip(), (k, field)
        kids[int(k)] = v

db = sqlite3.connect(os.path.join(src, 'assets', 'data', 'vachanamrut.db'))
def row(i, lang):
    return db.execute('select vachanamrut, title, setting, text from scriptures where id=? and language=?', (i, lang)).fetchone()

sections = []
for n, s in enumerate(json.load(open(os.path.join(src, 'assets', 'chapter-mappings.json'), encoding='utf-8')), 1):
    img_src = os.path.join(src, s['image'])
    if os.path.exists(img_src):
        img = Image.open(img_src).convert('RGB')
        img.thumbnail((900, 900))
        img.save(os.path.join(out, 'img', f'{n}.webp'), quality=78)
    items = []
    for i in s['vachanamruts']:
        en, gu = row(i, 'english'), row(i, 'gujarati')
        items.append({'id': i, 'name_en': en[0], 'name_gu': gu[0], 'title_en': en[1], 'title_gu': gu[1]})
        if i in kids:
            k = kids[i]
            json.dump({'id': i, 'sec': n, 'name_en': en[0], 'name_gu': gu[0], 'title_en': en[1], 'title_gu': gu[1],
                       'setting_en': (en[2] or '').strip(), 'setting_gu': (gu[2] or '').strip(),
                       'text_en': en[3].strip(), 'text_gu': gu[3].strip(),
                       'kids_en': k['en'].strip(), 'kids_gu': k['gu'].strip(),
                       'talk_en': k['talk_en'].strip(), 'talk_gu': k['talk_gu'].strip()},
                      open(os.path.join(out, 'v', f'{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    live = all(i in kids for i in s['vachanamruts'])
    if live:
        qs = []
        for i in s['vachanamruts']:
            for q in db.execute('''select e.question_order, e.question, e.options, e.answer_index, e.why, g.question, g.options, g.answer_index, g.why
                                     from study_quizzes e join study_quizzes g on g.vachanamrut_id=e.vachanamrut_id
                                      and g.question_order=e.question_order and g.language='gu'
                                    where e.vachanamrut_id=? and e.language='en' order by e.question_order''', (i,)):
                order, q_en, o_en, a, why_en, q_gu, o_gu, a_gu, why_gu = q
                o_en, o_gu = json.loads(o_en), json.loads(o_gu)
                assert a == a_gu and len(o_en) == len(o_gu), (i, order)
                qs.append({'v': i, 'n': order, 'q_en': q_en, 'q_gu': q_gu, 'o_en': o_en, 'o_gu': o_gu, 'a': a, 'why_en': why_en, 'why_gu': why_gu})
        json.dump(qs, open(os.path.join(out, f'quiz-{n}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    sections.append({'n': n, 'en': s['nameEn'], 'gu': s['name'], 'desc_en': s['descriptionEn'], 'desc_gu': s['description'],
                     'img': f'vach/img/{n}.webp', 'live': live, 'items': items})

json.dump(sections, open(os.path.join(out, 'sections.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(kids), 'teachings;', [s['en'] for s in sections if s['live']], 'live')
