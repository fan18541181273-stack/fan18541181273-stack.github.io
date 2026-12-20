import csv
from collections import Counter
p='creative/02_视频与素材资源库.csv'
rows=list(csv.DictReader(open(p,encoding='utf-8-sig')))
print('rows',len(rows),'cols',len(rows[0]))
print('empty urls',[r['title'] for r in rows if not r['url'].startswith('http')])
print('dup urls',[u for u,c in Counter(r['url'] for r in rows).items() if c>1][:10])
print('groups',Counter(r['group'] for r in rows))
print('priorities',Counter(r['priority'] for r in rows))
