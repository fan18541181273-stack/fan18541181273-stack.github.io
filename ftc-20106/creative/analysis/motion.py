import cv2, numpy as np
p='creative/media/robot-demo-12s.mp4'
cap=cv2.VideoCapture(p)
prev=None; i=0; rows=[]
while True:
    ok, fr=cap.read()
    if not ok: break
    t=i/30.0
    g=cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
    small=cv2.resize(g,(160,90))
    mean=float(small.mean()); std=float(small.std())
    if prev is not None:
        diff=float(np.abs(small.astype(np.float32)-prev).mean())
    else: diff=0
    rows.append((i,t,mean,std,diff))
    prev=small.astype(np.float32); i+=1
print('frames',i,'fps',cap.get(cv2.CAP_PROP_FPS),'size',cap.get(cv2.CAP_PROP_FRAME_WIDTH),cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
# print each 0.25s aggregate and top diffs
import statistics
for k in range(0,len(rows),6):
    chunk=rows[k:k+6]
    print(f"{chunk[0][1]:5.2f}s mean={statistics.mean(r[2] for r in chunk):5.1f} diff={max(r[4] for r in chunk):5.1f}")
print('TOP DIFFS')
for r in sorted(rows,key=lambda x:-x[4])[:15]: print(f'frame {r[0]:3d} t={r[1]:5.2f} diff={r[4]:5.1f} mean={r[2]:5.1f}')
