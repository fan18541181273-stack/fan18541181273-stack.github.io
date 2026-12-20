from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
FB=r'C:\Windows\Fonts\bahnschrift.ttf'; FMONO=r'C:\Windows\Fonts\consolab.ttf'
INK=(245,242,232); POLLEN=(255,210,31)
def F(path,size,var=None):
    f=ImageFont.truetype(path,size)
    if var:
        try: f.set_variation_by_name(var)
        except: pass
    return f
def disp(s): return F(FB,s,'Bold Condensed')
def mono(s): return F(FMONO,s)
def grade(im, desat=0.38, contrast=1.32, brightness=0.62, cool=0.25):
    im=ImageEnhance.Color(im).enhance(1-desat); im=ImageEnhance.Contrast(im).enhance(contrast); im=ImageEnhance.Brightness(im).enhance(brightness)
    a=np.asarray(im).astype(np.float32)/255.0; lum=a.mean(axis=2)
    a[:,:,2]+=cool*(1-lum)*0.6; a[:,:,0]+=0.3*lum*0.28
    return Image.fromarray(np.clip(a*255,0,255).astype(np.uint8))
def vignette(img,amount=0.65):
    W,H=img.size; yy,xx=np.mgrid[0:H,0:W]; nx=(xx-W/2)/(W/2); ny=(yy-H/2)/(H/2); d=np.sqrt(nx*nx+ny*ny)/1.414
    mask=np.clip(1-amount*(d**2),0,1); arr=np.asarray(img).astype(np.float32)*mask[:,:,None]
    return Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
def grain(img,s=6):
    arr=np.asarray(img).astype(np.float32); arr=np.clip(arr+np.random.normal(0,s,(img.height,img.width,1)),0,255)
    return Image.fromarray(arr.astype(np.uint8))
src=Image.open(f'{ROOT}/media/robot-front-three-quarter.jpg').convert('RGB').crop((0,150,1706,1110)).resize((960,540),Image.LANCZOS)
after=grade(src); after=vignette(after,0.6); after=grain(after,7)
W,H=1920,1080
out=Image.new('RGB',(W,H),(7,8,9))
out.paste(src,(0,120)); out.paste(after,(960,120))
# seam line
ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
d.rectangle([0,120,960,660],fill=(0,0,0,0))
d.line([(960,120),(960,660)],fill=(255,210,31,180),width=2)
d.rectangle([40,160,310,206],fill=(20,20,22,220)); d.text((58,169),'BEFORE / RAW',font=mono(26),fill=(240,240,240,235))
d.rectangle([1000,160,1290,206],fill=(255,210,31,240)); d.text((1018,169),'AFTER / 30 MIN',font=mono(26),fill=(10,10,10,255))
d.text((70,740),'SAME ROBOT.',font=disp(112),fill=INK+(255,))
d.text((70,862),'SAME AFTERNOON. DIFFERENT EYES.',font=mono(31),fill=(235,235,235,235))
d.text((1190,760),'0 BUDGET. 0 MOTION. 0 STUDIO.',font=mono(28),fill=POLLEN+(255,))
d.text((1190,814),'BLACK. LIGHT. SOUND.',font=mono(28),fill=INK+(230,))
d.text((1190,868),'同 一 台 机 器 人 ， 换 一 种 看 法 。',font=F(r'C:\Windows\Fonts\NotoSansSC-VF.ttf',30,'Bold'),fill=(220,220,220,235))
d.line([(70,980),(1850,980)],fill=(255,255,255,45),width=1)
d.text((70,1000),'CONCEPT COMPARISON  /  COLOR + LIGHT + TYPE  —  NOT FINAL FOOTAGE',font=mono(18),fill=(160,168,172,215))
d.text((1850-d.textlength('20106 / BIOBUZZ',font=mono(18)),1000),'20106 / BIOBUZZ',font=mono(18),fill=(160,168,172,215))
out=Image.alpha_composite(out.convert('RGBA'),ov).convert('RGB'); out=grain(out,5)
out.save(f'{ROOT}/assets/before_after.jpg',quality=94)
print('fixed')
