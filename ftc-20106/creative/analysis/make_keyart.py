from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
import numpy as np, math, random
random.seed(7); np.random.seed(7)
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
FB=r'C:\Windows\Fonts\bahnschrift.ttf'
FSC=r'C:\Windows\Fonts\NotoSansSC-VF.ttf'
FMONO=r'C:\Windows\Fonts\consolab.ttf'
def font(path,size,var=None):
    f=ImageFont.truetype(path,size)
    if var:
        try: f.set_variation_by_name(var)
        except Exception as e: pass
    return f
def display(size,var='Bold Condensed'):
    return font(FB,size,var)
def cn(size,var='Bold'):
    return font(FSC,size,var)
def mono(size):
    return font(FMONO,size)
POLLEN=(255,210,31); BLUE=(47,107,255); INK=(245,242,232); MUTED=(160,170,175)
def grade(im, desat=0.35, contrast=1.22, brightness=0.72, cool=0.16, warm=0.05):
    im=ImageEnhance.Color(im).enhance(1-desat)
    im=ImageEnhance.Contrast(im).enhance(contrast)
    im=ImageEnhance.Brightness(im).enhance(brightness)
    a=np.asarray(im).astype(np.float32)/255.0
    # cool shadows / warm highlights
    lum=a.mean(axis=2,keepdims=True)
    a[:,:,2]+= cool*(1-lum[:,:,0])*0.55
    a[:,:,0]+= warm*lum[:,:,0]*0.35
    a[:,:,0]+= 0.04*(1-lum[:,:,0])*0.2
    a=np.clip(a,0,1)
    return Image.fromarray((a*255).astype(np.uint8))
def add_hex_pattern(img, opacity=0.06, size=42, color=(80,120,160)):
    W,H=img.size
    layer=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
    # hex grid
    h=size*math.sqrt(3)
    for row in range(-1, int(H/h)+2):
        for col in range(-1, int(W/(size*1.5))+2):
            cx=col*size*1.5
            cy=row*h + (h/2 if col%2 else 0)
            pts=[(cx+size*math.cos(math.radians(a)), cy+size*math.sin(math.radians(a))) for a in range(0,360,60)]
            d.line(pts+[pts[0]], fill=color+(int(255*opacity),), width=1)
    img.alpha_composite(layer) if img.mode=='RGBA' else img.paste(layer,(0,0),layer)
    return img
def add_glow(img, center, radius, color, strength=1.0):
    W,H=img.size
    yy,xx=np.mgrid[0:H,0:W]
    cx,cy=center
    dist=np.sqrt((xx-cx)**2+(yy-cy)**2)
    fall=np.clip(1-dist/radius,0,1)**2 * strength
    arr=np.asarray(img).astype(np.float32)
    for c in range(3):
        arr[:,:,c]=arr[:,:,c]*(1-0.55*fall)+color[c]*0.55*fall
    return Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
def vignette(img, amount=0.75, power=2.2):
    W,H=img.size
    yy,xx=np.mgrid[0:H,0:W]
    nx=(xx-W/2)/(W/2); ny=(yy-H/2)/(H/2)
    d=np.sqrt(nx*nx+ny*ny)/1.414
    mask=1-amount*(d**power)
    mask=np.clip(mask,0,1)
    arr=np.asarray(img).astype(np.float32)*mask[:,:,None]
    return Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
def grain(img, strength=8):
    arr=np.asarray(img).astype(np.float32)
    noise=np.random.normal(0,strength,(img.height,img.width,1))
    arr=np.clip(arr+noise,0,255)
    return Image.fromarray(arr.astype(np.uint8))
def text_spaced(draw, xy, text, fnt, fill, spacing=0):
    x,y=xy
    if spacing==0:
        draw.text((x,y),text,font=fnt,fill=fill); return
    for ch in text:
        draw.text((x,y),ch,font=fnt,fill=fill)
        x += draw.textlength(ch,font=fnt)+spacing

def make_vertical():
    W,H=1080,1920
    src=Image.open(f'{ROOT}/media/robot-front-three-quarter.jpg').convert('RGB')
    # 9:16 crop 719x1279 around front + 20106
    crop=src.crop((560,0,1279,1279)).resize((W,H),Image.LANCZOS)
    im=grade(crop, desat=0.25, contrast=1.28, brightness=0.72, cool=0.2)
    im=add_hex_pattern(im, opacity=0.05, size=46, color=(110,140,170))
    im=add_glow(im,(150,1450),750,(40,90,255),0.55)
    im=add_glow(im,(930,1550),650,(255,190,30),0.35)
    im=vignette(im,0.7,1.9)
    # dark gradients top and bottom
    arr=np.asarray(im).astype(np.float32)
    yy=np.arange(H)[:,None]
    top=np.clip((yy-60)/520,0,1)  # 0 at top -> 1 from 580
    top=np.clip((yy-610)/390,0,1)
    # darken top strongly
    topdark=0.12+0.88*top
    bottom=np.clip((yy-1480)/430,0,1)
    bottomdark=1-0.85*bottom
    arr=arr*(topdark*bottomdark)[:,:,None]
    im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
    im=im.convert('RGBA')
    overlay=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(overlay)
    # top small header
    d.text((72,84),'HDKWA / 20106',font=mono(27),fill=INK+(235,))
    t2='BIOBUZZ 2026–27'
    w2=d.textlength(t2,font=mono(27))
    d.text((W-72-w2,84),t2,font=mono(27),fill=INK+(235,))
    d.line([(72,136),(W-72,136)],fill=(255,255,255,70),width=1)
    # title
    d.text((64,208),'APEX',font=display(235),fill=POLLEN+(255,))
    d.text((64,400),'POLLINATOR',font=display(172),fill=INK+(255,))
    # tagline
    d.text((72,640),'BEES HAVE WINGS.',font=mono(38),fill=INK+(235,))
    d.text((72,694),'THIS ONE HAS 3,500 RPM.',font=mono(38),fill=POLLEN+(255,))
    # thin rule and chinese
    d.line([(72,792),(560,792)],fill=(255,210,31,220),width=3)
    d.text((72,822),'蜂忙不息 · 20106',font=cn(38,'Bold'),fill=INK+(235,))
    # bottom footer
    d.text((72,1746),'TIP THE HIVE.',font=display(84),fill=INK+(255,))
    d.text((72,1838),'20106 / HDKWA  ·  FIRST TECH CHALLENGE  ·  BIOBUZZ 2026–27',font=mono(20),fill=INK+(190,))
    # right bottom index
    d.text((W-150,1730),'01',font=display(130),fill=(255,255,255,40))
    im=Image.alpha_composite(im,overlay).convert('RGB')
    im=grain(im,7)
    im.save(f'{ROOT}/assets/keyart_9x16.jpg',quality=94)
    print('saved vertical')

def make_wide():
    W,H=1920,1080
    canvas=Image.new('RGB',(W,H),(7,9,11))
    src=Image.open(f'{ROOT}/media/robot-front-three-quarter.jpg').convert('RGB')
    # right panel crop: 9:10 area; use x 650..1650 y 0..1279 then fit height
    crop=src.crop((760,0,1706,1279)).resize((int(946*H/1279),H),Image.LANCZOS)
    crop=grade(crop,desat=0.28,contrast=1.28,brightness=0.72,cool=0.2)
    crop=add_glow(crop,(int(crop.width*0.55),int(H*0.6)),700,(40,90,255),0.4)
    canvas.paste(crop,(W-crop.width,0))
    # soft blend left edge
    arr=np.asarray(canvas).astype(np.float32)
    xx=np.arange(W)[None,:]
    blend=np.clip((xx-(W-crop.width-40))/420,0,1)
    bg=np.array([7,9,11],dtype=np.float32)[None,None,:]
    arr=arr*blend[:,:,None]+bg*(1-blend[:,:,None])
    canvas=Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
    canvas=add_hex_pattern(canvas,opacity=0.045,size=44,color=(100,130,150))
    canvas=vignette(canvas,0.55,1.9)
    canvas=canvas.convert('RGBA')
    overlay=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(overlay)
    d.text((92,78),'HDKWA / 20106',font=mono(25),fill=INK+(230,))
    d.text((92,116),'BIOBUZZ 2026–27',font=mono(25),fill=(160,170,175,220))
    d.line([(92,170),(860,170)],fill=(255,255,255,65),width=1)
    d.text((82,236),'APEX',font=display(250),fill=POLLEN+(255,))
    d.text((82,446),'POLLINATOR',font=display(182),fill=INK+(255,))
    d.line([(92,682),(700,682)],fill=(255,210,31,220),width=3)
    d.text((94,716),'BEES HAVE WINGS.',font=mono(37),fill=INK+(235,))
    d.text((94,768),'THIS ONE HAS 3,500 RPM.',font=mono(37),fill=POLLEN+(255,))
    d.text((94,850),'蜂忙不息 · 20106',font=cn(38,'Bold'),fill=INK+(235,))
    d.text((94,958),'TIP THE HIVE.',font=display(72),fill=INK+(255,))
    d.text((94,1030),'CONCEPT KEY ART  /  NOT FINAL FOOTAGE',font=mono(17),fill=(150,160,165,190))
    im=Image.alpha_composite(canvas,overlay).convert('RGB')
    im=grain(im,6)
    im.save(f'{ROOT}/assets/keyart_16x9.jpg',quality=94)
    print('saved wide')
make_vertical(); make_wide()

