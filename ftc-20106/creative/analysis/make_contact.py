from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import math
frames = sorted(Path('creative/analysis/frames').glob('f_*.jpg'))
print('frames', len(frames))
font_path = r'C:\Windows\Fonts\arialbd.ttf'
font = ImageFont.truetype(font_path, 22)
cols, rows = 5, 5
thumb_w, thumb_h = 384, 216
margin, label_h = 10, 32
for page in range(math.ceil(len(frames)/(cols*rows))):
    batch = frames[page*cols*rows:(page+1)*cols*rows]
    sheet = Image.new('RGB', (cols*(thumb_w+margin)+margin, rows*(thumb_h+label_h+margin)+margin), (12,12,14))
    d = ImageDraw.Draw(sheet)
    for i, fp in enumerate(batch):
        idx = page*cols*rows+i
        t = idx/4.0
        im = Image.open(fp).convert('RGB').resize((thumb_w,thumb_h))
        x = margin + (i%cols)*(thumb_w+margin)
        y = margin + (i//cols)*(thumb_h+label_h+margin)
        sheet.paste(im,(x,y))
        d.text((x+4,y+thumb_h+4), f'{t:05.2f}s', fill=(255,255,255), font=font)
    out=f'creative/analysis/contact_{page+1}.jpg'
    sheet.save(out, quality=92)
    print(out, sheet.size)
