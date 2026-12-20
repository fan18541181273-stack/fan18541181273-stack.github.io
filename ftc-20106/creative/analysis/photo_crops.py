from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
root=Path('.')
files=[('169','creative/media/robot-front-three-quarter.jpg',(560,0,1279,1279),(0,150,1706,1110)),
       ('170','creative/media/robot-front-top.jpg',(160,0,1120,1706),(0,500,1279,1219)),
       ('171','creative/media/robot-top.jpg',(480,0,1199,1279),(0,150,1706,1110)),
       ('172','creative/media/robot-rear-gears.jpg',(650,0,1369,1279),(0,100,1706,1060))]
font=ImageFont.truetype(r'C:\Windows\Fonts\arialbd.ttf',26)
for name,f,vbox,hbox in files:
    im=Image.open(f)
    im.crop(vbox).resize((405,720)).save(f'creative/analysis/crop_v_{name}.jpg',quality=92)
    im.crop(hbox).resize((800,450)).save(f'creative/analysis/crop_h_{name}.jpg',quality=92)
# make contact sheet verticals
sheet=Image.new('RGB',(4*405+5*10, 720+50),(15,15,15)); d=ImageDraw.Draw(sheet)
for i,(name,_,_,_) in enumerate(files):
    im=Image.open(f'creative/analysis/crop_v_{name}.jpg'); x=10+i*415; sheet.paste(im,(x,10)); d.text((x+8,738),name,font=font,fill=(255,255,255))
sheet.save('creative/analysis/photo_crops_v.jpg',quality=92)
sheet2=Image.new('RGB',(2*800+3*10, 2*(450+40)+10),(15,15,15)); d2=ImageDraw.Draw(sheet2)
for i,(name,_,_,_) in enumerate(files):
    im=Image.open(f'creative/analysis/crop_h_{name}.jpg'); x=10+(i%2)*810; y=10+(i//2)*490; sheet2.paste(im,(x,y)); d2.text((x+8,y+455),name,font=font,fill=(255,255,255))
sheet2.save('creative/analysis/photo_crops_h.jpg',quality=92)
print('ok')

