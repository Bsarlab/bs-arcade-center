# Usage : python3 montage.py sortie.mp4, dans un dossier avec voix.wav, mots.json (aligne.py) et projet.json (voir LISEZ-MOI.md)
# Bruitages (projet.json, sons : [instant, nom, durée, force]) : alarme sirene zap clang pas grince piston sourd servo bip scan pop vapeur bourdon clic rafale descente explose grave
# Montage réutilisable : films Roblox (au ralenti, départ marqué par un écran vert) + voix.wav + mots.json → vidéo verticale
import json,subprocess as sp,numpy as np,glob,sys
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample_poly
PJ=json.load(open('projet.json')); SEG=PJ['films']; SL=PJ.get('ralenti',.5); FIN=PJ['fin']; CUTS=PJ['coupes']; LIM=PJ.get('fin_musique',FIN)
def flux(p):   # Roblox ajoute parfois une piste d'une seule image : on prend la plus longue
    o=sp.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=index,nb_frames','-of','csv=p=0',p],capture_output=True,text=True).stdout.split()
    return max((l.split(',') for l in o if ',' in l),key=lambda x:int(x[1]))[0]
f=[]; ins=[]
for i,(n,a,b) in enumerate(SEG):
    p=glob.glob(n)[0]; s=flux(p); raw=sp.run(['ffmpeg','-v','error','-i',p,'-map','0:'+s,'-vf','fps=30,crop=40:40,scale=1:1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    g=[raw[k+1]>180 and raw[k]<90 and raw[k+2]<90 for k in range(0,len(raw),3)]; k=0
    while not all(g[k:k+6]): k+=1
    while g[k]: k+=1
    d=k/30+.02; print(n,'départ',round(d,2),'dispo',round((len(g)/30-d)*SL,2),'besoin',round(b-a,2)); ins+=['-ss',str(d),'-i',p]
    f.append(f"[{i}:{s}]setpts=(PTS-STARTPTS)*{SL},fps=30,tpad=stop_mode=clone:stop_duration=1,trim=0:{b-a:.3f},setpts=PTS-STARTPTS,crop=ih*9/16:ih,scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,eq=contrast=1.04:saturation=1.1:gamma=1.14,setsar=1[v{i}]")
# --- sous-titres mot à mot
mots=json.load(open('mots.json')); T=lambda t:f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
grp=[];cur=[]
for i,m in enumerate(mots):
    cur.append(m); nx=mots[i+1] if i+1<len(mots) else None
    if not nx or len(cur)==3 or m['m'][-1] in '.,?!' or len(' '.join(x['m'] for x in cur))+len(nx['m'])>14: grp.append(cur);cur=[]
ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: S,Montserrat Black,108,&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,-1,0,0,0,100,100,0,0,1,9,4,5,70,70,0,1
Style: H,Montserrat Black,84,&H00FFFFFF,&H00FFFFFF,&H002020E0,&H00000000,-1,0,0,0,100,100,0,0,3,22,0,8,60,60,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
E=lambda a,b,s,t,l=0:f"Dialogue: {l},{T(a)},{T(b)},{s},,0,0,0,,{t}\n"
fin=lambda i:min(mots[i+1]['t'] if i+1<len(mots) else FIN-.6,mots[i]['t']+1.1,mots[i].get('f',FIN))
ix=0
for g in grp:
    for k,m in enumerate(g):
        txt=' '.join((r'{\c&H00D7FF&\fscx108\fscy108}'+x['m'].upper()+r'{\c&HFFFFFF&\fscx100\fscy100}') if j==k else x['m'].upper() for j,x in enumerate(g))
        pop=r'\fad(40,0)' if k==0 else ''; L=len(' '.join(x['m'] for x in g)); pop+=(r'\fs%d'%int(108*12/L)) if L>12 else ''
        ass+=E(m['t'],fin(ix),'S',r'{\pos(540,1330)'+pop+'}'+txt); ix+=1
for deb,f_,txt in PJ.get('titres',[]): ass+=E(deb,f_,'H',r"{\fad(90,120)\t(0,120,\fscx110\fscy110)\t(120,220,\fscx100\fscy100)}"+txt,1)
open('st.ass','w').write(ass)
# --- son : voix + nappe, pulsation et bruitages fabriqués ici
sr=48000; N=int(FIN*sr); t=np.arange(N)/sr; rng=np.random.default_rng(4)
r,v=wavfile.read('voix.wav'); v=resample_poly(v/32768.,2,1); voix=np.zeros(N); voix[:min(N,len(v))]=v[:N]
lp=lambda x,c,o=2:sosfilt(butter(o,c,'low',fs=sr,output='sos'),x); hp=lambda x,c:sosfilt(butter(2,c,'high',fs=sr,output='sos'),x)
mus=np.zeros(N); bpm=118; pas=60/bpm/2; notes=[0,0,3,0,-2,0,5,3]
def env(d,a=.005,k=6): q=np.arange(int(d*sr))/sr; return q,np.minimum(q/a,1)*np.exp(-k*q)
def pose(dst,t0,s,g=1):
    i=int(t0*sr); s=s[:max(0,N-i)]; dst[i:i+len(s)]+=s*g
for n in range(int(FIN/pas)):
    t0=n*pas
    if t0>LIM: break
    fr=55*2**(notes[n%8]/12)*(2**(-4/12) if (n//32)%2 else 1); folie=any(a<t0<b for a,b in PJ.get('folie',[]))
    q,e=env(pas*1.1,k=9); pose(mus,t0,lp(sum(np.sin(2*np.pi*fr*h*q)/h for h in range(1,9)),900 if not folie else 1800)*e,.32)
    if n%4==0: q,e=env(.28,k=14); pose(mus,t0,np.sin(2*np.pi*(45*q+30*(1-np.exp(-30*q))/6))*e,.75)
    if n%4==2 and t0>4.9: q,e=env(.14,k=26); pose(mus,t0,hp(rng.standard_normal(len(q)),1800)*e,.12)
    if folie: q,e=env(.16,k=16); pose(mus,t0,np.sign(np.sin(2*np.pi*fr*8*q))*e,.05)
mus+=lp(np.sin(2*np.pi*55*t)+np.sin(2*np.pi*55.4*t)+.5*np.sin(2*np.pi*82.4*t),400)*.07*(t<LIM)
fx=np.zeros(N)
def vent(t0,d=.35,g=.22): q=np.arange(int(d*sr))/sr; pose(fx,t0-d*.6,lp(hp(rng.standard_normal(len(q)),400),5000)*np.sin(np.pi*q/d)**2,g)
def boum(t0,g=.8): q,e=env(1.1,k=4.5); pose(fx,t0,(np.sin(2*np.pi*(38*q+22*(1-np.exp(-18*q))/3))+lp(rng.standard_normal(len(q)),700)*.5*np.exp(-14*q))*e,g)
for c in CUTS: vent(c)
for b0,g0 in PJ.get('boums',[]): boum(b0,g0)
for b0 in PJ.get('bips',[]): q,e=env(.12,k=22); pose(fx,b0,np.sin(2*np.pi*1250*q)*e,.16)
for a0,b0 in PJ.get('bugs',[]):
    for k in range(int((b0-a0)/.095)): q,e=env(.07,k=20); pose(fx,a0+k*.095,np.sign(np.sin(2*np.pi*rng.uniform(200,1800)*q))*e,.10)
def bruit(n,d):
    q=np.arange(int(d*sr))/sr; w=rng.standard_normal(len(q)); S=lambda f:np.sin(2*np.pi*f*q); bord=np.minimum(1,np.minimum(q/.05,(d-q)/.12)); ph=lambda f:np.sin(2*np.pi*np.cumsum(f)/sr)
    if n=='alarme': return lp(np.sign(ph(np.where((q*4).astype(int)%2,980,740))),3500)*bord
    if n=='sirene': return lp(np.sign(ph(620+260*np.sin(2*np.pi*.9*q))),2600)*bord
    if n=='zap': return hp(np.sign(ph(90+60*np.sign(S(37))))*.5+w*.6,900)*np.exp(-9*q)
    if n=='clang': return sum(S(f)*np.exp(-k*q) for f,k in((412,5),(873,7),(1391,9),(2210,12),(3307,16)))*.35+hp(w,2500)*np.exp(-45*q)*.6
    if n=='pas': return (lp(w,500)*2.2*np.exp(-30*q)+S(310)*np.exp(-22*q)*.4+hp(w,3000)*np.exp(-80*q)*.3)
    if n=='grince': return lp(ph(260+120*np.sin(2*np.pi*1.1*q)+70*lp(w,9)*30)*(.6+.4*np.sign(S(31))),2600)*bord
    if n=='piston': return hp(w,1500)*np.exp(-16*q)*.5+np.sin(2*np.pi*70*q)*np.exp(-18*q)
    if n=='sourd': return S(62)*np.exp(-9*q)+lp(w,350)*2*np.exp(-16*q)
    if n=='servo': return lp(np.sign(ph(140+170*q/d)),1500)*bord
    if n=='bip': return S(1560)*bord*np.exp(-6*q)
    if n=='scan': return ph(2600+700*np.sin(2*np.pi*7*q))*bord
    if n=='pop': return ph(260+900*q/d)*np.exp(-18*q)
    if n=='vapeur': return hp(w,2500)*np.exp(-2*q)*bord
    if n=='bourdon': return lp(np.sign(S(100))+np.sign(S(50.4)),420)*bord
    if n=='clic': return hp(w,1800)*np.exp(-70*q)+S(1900)*np.exp(-50*q)
    if n=='rafale': return lp(hp(w,180),900)*(.6+.4*np.sin(2*np.pi*.6*q))*bord*1.6
    if n=='descente': return ph(420*np.exp(-2.2*q))*bord
    if n=='explose': return lp(w,1400)*np.exp(-5*q)*1.4+np.round(S(120)*2)/2*np.exp(-7*q)
    if n=='grave': return (lp(w,120)*5+S(41)*.7)*bord
for t0,n_,d_,g_ in PJ.get('sons',[]): pose(fx,t0,bruit(n_,d_),g_)
for x_ in (mus,fx):
    if 'silence' in PJ: x_[int(PJ['silence']*sr):]=0
pv=lp(np.abs(voix),6,1); duck=1-.55*np.clip(pv/.06,0,1)
mix=voix*1.25+mus*.30*duck+fx*.42; mix/=max(1,np.abs(mix).max()/.97); wavfile.write('mix.wav',sr,(mix*32767).astype(np.int16))
f.append(''.join(f'[v{i}]' for i in range(len(SEG)))+f"concat=n={len(SEG)}:v=1:a=0,ass=st.ass:fontsdir=/usr/share/fonts/truetype/google-fonts[v]")
out=sys.argv[1]; sp.run(['ffmpeg','-v','error','-y',*ins,'-i','mix.wav','-filter_complex',';'.join(f),'-map','[v]','-map',f'{len(SEG)}:a','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','-c:v','libx264','-crf',str(PJ.get('crf',23)),'-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',str(FIN),out],check=True)
