import wave, numpy as np
p='creative/analysis/audio.wav'
w=wave.open(p,'rb')
print(w.getparams())
data=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
sr=w.getframerate()
print('dur',len(data)/sr,'peak',np.abs(data).max(),'rms',np.sqrt((data**2).mean()))
# RMS per 0.5s
for i in range(0,len(data),sr//2):
    seg=data[i:i+sr//2]
    print(f'{i/sr:5.1f}s rms_db={20*np.log10(np.sqrt((seg**2).mean())+1e-9):6.1f} peak={np.abs(seg).max():.2f}')
