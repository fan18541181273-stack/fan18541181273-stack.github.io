from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import numpy as np, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
FB=r'C:\Windows\Fonts\bahnschrift.ttf'; FSC=r'C:\Windows\Fonts\NotoSansSC-VF.ttf'; FMONO=r'C:\Windows\Fonts\consolab.ttf'
INK=(245,242,232); MUTED=(165,172,178); POLLEN=(255,210,31); BLUE=(47,107,255)
def F(path,size,var=None):
    f=ImageFont.truetype(path,size)
    if var:
        try: f.set_variation_by_name(var)
        except: pass
    return f
def disp(s): return F(FB,s,'Bold Condensed')
def cn(s): return F(FSC,s,'Bold')
def mono(s): return F(FMONO,s)
def grade(im, desat=0.3, contrast=1.25, brightness=0.68, cool=0.2):
    im=ImageEnhance.Color(im).enhance(1-desat); im=ImageEnhance.Contrast(im).enhance(contrast); im=ImageEnhance.Brightness(im).enhance(brightness)
    a=np.asarray(im).astype(np.float32)/255.0; lum=a.mean(axis=2)
    a[:,:,2]+=cool*(1-lum)*0.55; a[:,:,0]+=0.32*lum*0.3
    return Image.fromarray(np.clip(a*255,0,255).astype(np.uint8))
def vignette(img,amount=0.55):
    W,H=img.size; yy,xx=np.mgrid[0:H,0:W]; nx=(xx-W/2)/(W/2); ny=(yy-H/2)/(H/2); d=np.sqrt(nx*nx+ny*ny)/1.414
    mask=np.clip(1-amount*(d**2),0,1); arr=np.asarray(img).astype(np.float32)*mask[:,:,None]
    return Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
def grain(img,s=6):
    arr=np.asarray(img).astype(np.float32); arr=np.clip(arr+np.random.normal(0,s,(img.height,img.width,1)),0,255)
    return Image.fromarray(arr.astype(np.uint8))
# BEFORE/AFTER
src=Image.open(f'{ROOT}/media/robot-front-three-quarter.jpg').convert('RGB').crop((0,150,1706,1110)).resize((960,540),Image.LANCZOS)
after=grade(src,desat=0.35,contrast=1.3,brightness=0.62,cool=0.24)
after=vignette(after,0.65); after=grain(after,7)
W,H=1920,1080
out=Image.new('RGB',(W,H),(8,9,10))
out.paste(src.resize((960,540),Image.LANCZOS),(0,270))
# scale after to 960x540 full panel; add glow
after_big=after.resize((1080,608),Image.LANCZOS)
out.paste(after_big,(840,236))
# dark blend left of after
arr=np.asarray(out).astype(np.float32)
xx=np.arange(W)[None,:]
blend=np.clip((xx-820)/200,0,1)
bg=np.array([8,9,10],dtype=np.float32)[None,None,:]
arr=arr*blend[:,:,None]+bg*(1-blend[:,:,None])
out=Image.fromarray(np.clip(arr,0,255).astype(np.uint8)).convert('RGBA')
ov=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
# labels and text
d.rectangle([40,60,300,104],fill=(255,255,255,18)); d.text((58,68),'BEFORE / RAW',font=mono(26),fill=(240,240,240,235))
d.rectangle([1000,60,1270,104],fill=(255,210,31,235)); d.text((1018,68),'AFTER / 30 MIN',font=mono(26),fill=(10,10,10,255))
d.text((80,880),'SAME ROBOT.',font=disp(94),fill=INK+(255,))
d.text((80,970),'SAME AFTERNOON. DIFFERENT EYES.',font=mono(28),fill=(235,235,235,235))
d.text((1440,880),'0 BUDGET. 0 MOTION. 0 STUDIO.',font=mono(22),fill=POLLEN+(255,))
d.text((1440,925),'BLACK. LIGHT. SOUND.',font=mono(22),fill=INK+(230,))
d.text((80,1020),'CONCEPT COMPARISON  /  COLOR + LIGHT + TYPE — NOT FINAL FOOTAGE',font=mono(17),fill=(160,168,172,210))
out=Image.alpha_composite(out,ov).convert('RGB'); out=grain(out,5)
out.save(f'{ROOT}/assets/before_after.jpg',quality=94)
print('before/after saved')

# END CARD 9:16 and 16:9
def make_endcard(w,h,path,vertical=True):
    im=Image.new('RGB',(w,h),(7,9,11)); ov=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(ov)
    # subtle hex grid
    layer=Image.new('RGBA',(w,h),(0,0,0,0)); ld=ImageDraw.Draw(layer)
    size=48 if vertical else 44; hh=size*math.sqrt(3)
    for row in range(-1,int(h/hh)+2):
        for col in range(-1,int(w/(size*1.5))+2):
            cx=col*size*1.5; cy=row*hh+(hh/2 if col%2 else 0)
            pts=[(cx+size*math.cos(math.radians(a)),cy+size*math.sin(math.radians(a))) for a in range(0,360,60)]
            ld.line(pts+[pts[0]],fill=(90,120,150,22),width=1)
    im=Image.alpha_composite(im.convert('RGBA'),layer)
    ov=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(ov)
    if vertical:
        d.text((80,90),'HDKWA / 20106',font=mono(28),fill=INK+(240,))
        t='BIOBUZZ 2026–27'; d.text((w-80-d.textlength(t,font=mono(28)),90),t,font=mono(28),fill=INK+(240,))
        d.line([(80,146),(w-80,146)],fill=(255,255,255,65),width=1)
        d.text((74,230),'APEX',font=disp(220),fill=POLLEN+(255,))
        d.text((74,410),'POLLINATOR',font=disp(160),fill=INK+(255,))
        d.line([(80,660),(620,660)],fill=(255,210,31,230),width=3)
        d.text((82,700),'STILL. 3,500 RPM.',font=mono(42),fill=INK+(240,))
        d.text((82,760),'蜂忙不息 · 20106',font=cn(40),fill=INK+(240,))
        d.text((80,1470),'TIP THE HIVE.',font=disp(110),fill=INK+(255,))
        d.text((82,1600),'FOLLOW 20106. WATCH IT MOVE FOR REAL.',font=mono(28),fill=POLLEN+(255,))
        d.text((82,1650),'关注 20106，看它真正动起来。',font=cn(30),fill=INK+(230,))
        d.line([(80,1740),(w-80,1740)],fill=(255,255,255,45),width=1)
        d.text((80,1770),'Shot at rest. Sound designed. Specs: team bench-tested (8 feeds, 12-07).',font=mono(18),fill=(160,168,172,220))
        d.text((80,1802),'队伍自制概念片；风格致敬 F1 发布片与 Apple 产品片，与相关品牌无关联。',font=cn(20),fill=(160,168,172,220))
        d.text((w-220,1740),'01',font=disp(130),fill=(255,255,255,26))
    else:
        d.text((92,80),'HDKWA / 20106',font=mono(26),fill=INK+(240,))
        t='BIOBUZZ 2026–27'; d.text((w-92-d.textlength(t,font=mono(26)),80),t,font=mono(26),fill=INK+(240,))
        d.line([(92,132),(w-92,132)],fill=(255,255,255,60),width=1)
        d.text((84,200),'APEX',font=disp(240),fill=POLLEN+(255,))
        d.text((84,420),'POLLINATOR',font=disp(175),fill=INK+(255,))
        d.line([(92,660),(720,660)],fill=(255,210,31,230),width=3)
        d.text((94,700),'STILL. 3,500 RPM.',font=mono(44),fill=INK+(240,))
        d.text((94,762),'蜂忙不息 · 20106',font=cn(40),fill=INK+(240,))
        d.text((925,700),'TIP THE HIVE.',font=disp(110),fill=INK+(255,))
        d.text((928,830),'FOLLOW 20106. WATCH IT MOVE FOR REAL.',font=mono(26),fill=POLLEN+(255,))
        d.text((928,872),'关注 20106，看它真正动起来。',font=cn(28),fill=INK+(230,))
        d.line([(925,940),(w-92,940)],fill=(255,255,255,45),width=1)
        d.text((925,960),'Shot at rest. Sound designed. Specs: team bench-tested (8 feeds, 12-07).',font=mono(17),fill=(160,168,172,220))
        d.text((925,988),'队伍自制概念片；风格致敬 F1 发布片与 Apple 产品片，与相关品牌无关联。',font=cn(18),fill=(160,168,172,220))
    im=Image.alpha_composite(im,ov).convert('RGB'); im=grain(im,4)
    im.save(path,quality=94)
make_endcard(1080,1920,f'{ROOT}/assets/endcard_9x16.jpg',True)
make_endcard(1920,1080,f'{ROOT}/assets/endcard_16x9.jpg',False)
print('endcards saved')
