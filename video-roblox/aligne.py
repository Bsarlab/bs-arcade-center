# Aligne chaque mot du texte sur la voix : voix espeak (instants connus) comparée à la vraie voix par DTW
import ctypes, json, re, numpy as np, espeakng_loader, librosa
T=open('texte.txt').read().split('\n'); txt=' '.join(T)
lib=ctypes.CDLL(espeakng_loader.get_library_path())
class E(ctypes.Structure): _fields_=[('type',ctypes.c_int),('uid',ctypes.c_uint),('tpos',ctypes.c_int),('len',ctypes.c_int),('apos',ctypes.c_int),('sample',ctypes.c_int),('ud',ctypes.c_void_p),('id',ctypes.c_char*8)]
CB=ctypes.CFUNCTYPE(ctypes.c_int,ctypes.POINTER(ctypes.c_short),ctypes.c_int,ctypes.POINTER(E))
buf=[];ev=[]
def cb(w,n,e):
    if n>0 and w: buf.append(np.ctypeslib.as_array(w,(n,)).copy())
    i=0
    while e[i].type: 
        if e[i].type==1: ev.append((e[i].tpos,e[i].apos/1000))
        i+=1
    return 0
c=CB(cb); sr=lib.espeak_Initialize(2,0,espeakng_loader.get_data_path().encode(),0); lib.espeak_SetSynthCallback(c); lib.espeak_SetVoiceByName(b'fr'); lib.espeak_SetParameter(1,200,0)
b=txt.encode(); lib.espeak_Synth(b,len(b)+1,0,1,0,1,None,None); lib.espeak_Synchronize()
a=np.concatenate(buf)/32768.; y,_=librosa.load('voix.wav',sr=sr); h=220
f=lambda x:librosa.feature.mfcc(y=x.astype(np.float32),sr=sr,n_mfcc=16,hop_length=h)[1:]
n=lambda m:(m-m.mean(1,keepdims=True))/(m.std(1,keepdims=True)+1e-6)
D,wp=librosa.sequence.dtw(n(f(a)),n(f(y)),metric='cosine',step_sizes_sigma=np.array([[1,1],[0,1],[1,0]])); wp=wp[::-1]
ta=wp[:,0]*h/sr; ty=wp[:,1]*h/sr
pos=dict(); 
for p,t in ev: pos[p-1]=t
mots=[];
for m in re.finditer(r'\S+',txt):
    if not re.search(r'\w',m[0]): mots[-1]['m']+=' '+m[0]; continue
    k=[t for p,t in pos.items() if m.start()<=p<m.end()]
    t=min(k) if k else None
    mots.append(dict(m=m[0],p=m.start(),e=t))
e=[x['e'] for x in mots]; idx=[i for i,v in enumerate(e) if v is not None]; e=np.interp(range(len(e)),idx,[e[i] for i in idx])
for x,t in zip(mots,e): x['t']=round(float(ty[min(np.searchsorted(ta,t),len(ty)-1)]),2)
# un mot placé dans un silence démarre à la fin de ce silence
import subprocess
s=subprocess.run("ffmpeg -i voix.wav -af silencedetect=n=-38dB:d=0.22 -f null - 2>&1",shell=True,capture_output=True,text=True).stdout
S=list(zip(map(float,re.findall(r'silence_start: ([\d.]+)',s)),map(float,re.findall(r'silence_end: ([\d.]+)',s))))
for a0,b0 in S:
    for x in mots:
        if a0+.03<x['t']<b0: x['t']=round(b0-.03,2)
for i in range(1,len(mots)): mots[i]['t']=max(mots[i]['t'],round(mots[i-1]['t']+.07,2))
print('silences',[(round(a0,2),round(b0,2)) for a0,b0 in S])
o=0
for k,l in enumerate(T):
    for x in mots:
        if o<=x['p']<o+len(l)+1: x['plan']=k
    o+=len(l)+1
print(len(ev),len(mots)); json.dump(mots,open('mots.json','w'),ensure_ascii=False)
for k in range(len(T)): print(k,' '.join(f"{x['m']}@{x['t']}" for x in mots if x['plan']==k))
