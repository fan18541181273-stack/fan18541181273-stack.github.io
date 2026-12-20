import wave, numpy as np
from PIL import Image, ImageDraw
w=wave.open('creative/analysis/audio.wav','rb'); sr=w.getframerate(); data=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
# waveform + spectrogram
W,H=1600,420
img=Image.new('RGB',(W,H),(10,10,12)); d=ImageDraw.Draw(img)
for x in range(W):
    seg=data[int(x/W*len(data)):int((x+1)/W*len(data))]
    peak=float(np.abs(seg).max()) if len(seg) else 0
    h=int(peak*160)
    d.line([(x,170-h),(x,170+h)], fill=(80,220,255))
# spectrogram rough
import math
nfft=1024; hop=len(data)//(W)
for x in range(W):
    s=data[x*hop:x*hop+nfft]
    if len(s)<nfft: continue
    sp=np.abs(np.fft.rfft(s*np.hanning(nfft)))
    for y in range(220):
        v=sp[int(y/220*len(sp))]
        db=20*math.log10(v+1e-6)
        c=max(0,min(255,int((db+20)*5)))
        d.point((x,230+220-y), fill=(c//2,c,c//3))
img.save('creative/analysis/audio_wave.png')
print('saved')
