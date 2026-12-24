import json, glob, re, sys
import sys
src=(sys.argv[1] if len(sys.argv)>1 else '../gitagyan.github.io/www/assets').rstrip('/')+'/'
out=__import__('os').path.join(__import__('os').path.dirname(__file__),'..','gita')+'/'
def dev2gu(s):
    r=[]
    for ch in s:
        o=ord(ch)
        if 0x0900<=o<=0x097F and o not in (0x0964,0x0965): r.append(chr(o+0x180))
        else: r.append(ch)
    return ''.join(r)
chapters=json.load(open(src+'chapters.json'))
verses=json.load(open(src+'verse.json'))
idx=[]
sum_gu=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__),'gita_summaries_gu.json')))
for c in sorted(chapters,key=lambda x:x['chapter_number']):
    n=c['chapter_number']
    tr={x['sloka']:x['languages'] for x in json.load(open(f'{src}verse_translation/chapter_{n}.json'))}
    vs=sorted([v for v in verses if v['chapter_number']==n],key=lambda v:v['verse_number'])
    rows=[]
    for v in vs:
        L=tr[f"{n}.{v['verse_number']}"]
        sa=re.sub(r'\n\s*\n','\n',v['text']).strip()
        rows.append({'v':v['verse_number'],'sa':sa,'tr':v['transliteration'].strip(),'w':v['word_meanings'].strip(),
          'en':L['english']['description'].strip(),'en_m':L['english']['meaning'].strip(),
          'gu':L['gujarati']['description'].strip(),'gu_m':L['gujarati']['meaning'].strip()})
    assert len(rows)==c['verses_count'],(n,len(rows),c['verses_count'])
    json.dump(rows,open(f'{out}{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    idx.append({'n':n,'sa':c['name'],'gu':dev2gu(c['name']),'en':c['name_translation'],'tl':c['name_transliterated'],'mean':c['name_meaning'],
      'sum_en':c['chapter_summary'].strip(),'sum_hi':c['chapter_summary_hindi'].strip(),'sum_gu':sum_gu[str(n)],'count':c['verses_count']})
json.dump(idx,open(out+'chapters.json','w'),ensure_ascii=False,separators=(',',':'))
print(sum(x['count'] for x in idx),'verses')
import add_gita_kids  # puts the kids' retellings back in
