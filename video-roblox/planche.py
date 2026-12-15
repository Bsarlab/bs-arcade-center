# python3 planche.py film vitesse sortie t1 t2 ... : vignettes 9:16 aux temps du film
import sys,subprocess as sp,glob,cv2,numpy as np
p=glob.glob(sys.argv[1])[0]; v=float(sys.argv[2]); out=sys.argv[3]; t0=float(sys.argv[4]); T=[float(x) for x in sys.argv[5:]]
o=sp.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=index,nb_frames,width,height','-of','csv=p=0',p],capture_output=True,text=True).stdout.split(); print(o)
s=max((l.split(',') for l in o),key=lambda x:int(x[3]))[0]
raw=sp.run(['ffmpeg','-v','error','-i',p,'-map','0:'+s,'-vf','fps=30,crop=ih*9/16:ih,scale=236:420','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
A=np.frombuffer(raw,np.uint8).reshape(-1,420,236,3); m=A[:,200:220,108:128].mean((1,2)); g=(m[:,1]>180)&(m[:,0]<90)&(m[:,2]<90)
k=np.where(g)[0]; d=next((i for i in range(k[0],len(g)) if not g[i]),0) if len(k) else 0; print(len(A),'depart',d)
L=[]
for t in T:
    i=min(len(A)-1,int(round(d+(t-t0)/v*30))); f=A[i].copy(); cv2.putText(f,f'{t:.1f}',(6,24),0,.7,(0,0,0),4); cv2.putText(f,f'{t:.1f}',(6,24),0,.7,(255,255,255),2); L.append(f)
n=7
while len(L)%n: L.append(np.zeros_like(L[0]))
cv2.imwrite(out,np.vstack([np.hstack(L[i:i+n]) for i in range(0,len(L),n)]),[1,88])
