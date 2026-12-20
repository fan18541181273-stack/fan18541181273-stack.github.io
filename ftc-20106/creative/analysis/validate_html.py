import re,json
from pathlib import Path
from lxml import html
p=Path('creative/创意手册.html'); s=p.read_text(encoding='utf-8')
print('size',len(s))
for ph in ['__RESOURCE_JSON__','__CUTS__','__PALETTE__','__COPY__','__HOOKS__','__DATA__','__SHOTS__','__WATCH__','__PLATFORMS__','__QUERIES__','__STATS__','__GC__','__GROUPBTNS__']:
    if ph in s: print('UNRESOLVED',ph)
tree=html.fromstring(s)
print('title',tree.xpath('//title/text()'))
print('cut panels',len(tree.xpath('//div[contains(@class,"cut-panel")]')))
print('tabs',len(tree.xpath('//button[contains(@class,"tab")]')))
print('beats',len(tree.xpath('//div[@class="beat"]')))
m=re.findall(r'<script>(.*?)</script>',s,re.S)
print('scripts',len(m),'len',len(m[0]) if m else 0)
Path('creative/analysis/_check.js').write_text(m[0],encoding='utf-8')
mm=re.search(r'const RES = (\[.*?\]);\nconst state',m[0],re.S)
data=json.loads(mm.group(1)); print('res rows',len(data))
missing=[]
for u in re.findall(r'(?:src|href)="([^"]+)"',s):
    if u.startswith(('http','#','mailto:','javascript:')): continue
    if u.endswith(('.jpg','.jpeg','.png','.mp4','.md','.csv','.srt','.html','.pdf')):
        path=Path('creative')/u.split('#')[0]
        if not path.exists(): missing.append(u)
print('missing local',missing[:30], 'count',len(missing))
