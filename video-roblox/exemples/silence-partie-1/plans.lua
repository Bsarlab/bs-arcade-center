-- La règle du silence total, partie 1 : décors et plans
return function(F)
local V,CN,AN,C,R=Vector3.new,CFrame.new,CFrame.Angles,Color3.fromRGB,math.rad
local s,max,min,abs,exp=math.sin,math.max,math.min,math.abs,math.exp
local RS=game.ReplicatedStorage local Acteur,X,P_=require(RS.acteurs),require(RS.formes),require(RS.persos)
local G={} _G.G=G local k=F.doux local function L(a,b,x) return a+(b-a)*x end
pcall(function() game:GetService("StarterGui"):SetCoreGuiEnabled(Enum.CoreGuiType.All,false) end)
for _,n in {"Leo","Marc","Passant"} do F.acteurs[n]=Acteur(F.dossier,P_[n]) end
local Le,Ma,Pa=F.acteurs.Leo,F.acteurs.Marc,F.acteurs.Passant
G.O={Rue=V(0,1000,0),AppLeo=V(600,1000,0),AppMarc=V(1200,1000,0)}
local function pt(d) return function(x,y,z) return G.O[d]+V(x,y,z) end end
local Ru,A,M=pt("Rue"),pt("AppLeo"),pt("AppMarc")
local function decor(n) local f=Instance.new("Folder") f.Name=n f.Parent=workspace F.decors[n]=f return f end
local function B(p,sz,cf,col,mat) local b=Instance.new("Part") b.Anchored=true b.CanCollide=false b.CastShadow=false b.Size=sz b.CFrame=cf b.Color=col b.Material=mat and Enum.Material[mat] or Enum.Material.SmoothPlastic b.TopSurface=0 b.BottomSurface=0 b.Parent=p return b end
local function m(p,sz,cf,col,o,mat) local b=X.bloc(sz,o) b.CastShadow=false b.CFrame=cf b.Color=col if mat then b.Material=Enum.Material[mat] end b.Parent=p return b end
local function ombre(p,cf,sx,sz,f) local o=X.ombre(p,sx,sz,f or 1) o.CFrame=cf return o end
local function ecran(p,face,pps,col) local g=Instance.new("SurfaceGui") g.Face=Enum.NormalId[face] g.SizingMode=Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud=pps g.LightInfluence=0 g.Parent=p local l=Instance.new("TextLabel") l.BackgroundTransparency=1 l.Size=UDim2.fromScale(1,1) l.Font=Enum.Font.GothamBlack l.TextScaled=true l.TextColor3=col l.Text="" l.Parent=g return l end
local function hasard(i,j) return (math.noise(i*1.713+.31,j*2.37+.77,.5)*1.7+.5)%1 end
local function secoue(t,t0,a) return t>t0 and a*exp(-6*(t-t0)) or 0 end
local loin=CN(0,-300,0)
local function J(a,t,d,x,z,deg,q,y) q=q or {} q.sol=q.sol or G.O[d].Y a.joue(t,CN(G.O[d]+V(x,3+(y or 0),z))*AN(0,R(deg),0),q) end
local function eclats(parent,n,col,mat,taille) local l={} for i=1,n do l[i]=B(parent,V(taille,taille,taille),loin,col,mat) end return function(t,t0,o,dir,force,vie) local u=t-t0 for i,b in l do if u<0 or u>(vie or 1.1) then b.CFrame=loin else local a,c=hasard(i,1)*6.28,hasard(i,2) local v=dir*force*(.5+c)+V(math.cos(a),.5+c,s(a))*force*.5 b.CFrame=CN(o+v*u+V(0,-12*u*u,0))*AN(u*9+i,u*7,0) end end end end

-- PIERRE : transforme un acteur, des pieds (0) à la tête (1)
local function gris(c) local l=(c.R+c.G+c.B)/3 return C(112,114,120):Lerp(C(176,178,184),min(1,l*1.1)) end
local function pierre(a,x) if a.px==x then return end a.px=x
 if not a.orig then a.orig={} for i,p in a.pieces do a.orig[i]=p.Color end a.gui={} for _,d in a.modele:GetDescendants() do if (d:IsA("Frame") or d:IsA("CanvasGroup")) and d:FindFirstAncestor("Visage") then a.gui[d]=d.BackgroundColor3 end end end
 local function kk(y) return math.clamp((x*7.2-y)/.9,0,1) end
 for i,p in a.pieces do if p.Name~="ombre" then local q=kk(p.Position.Y-1000-(a.solY or 0)) p.Color=a.orig[i]:Lerp(gris(a.orig[i]),q) p.Material=q>.6 and Enum.Material.Concrete or Enum.Material.SmoothPlastic end end
 local q=kk(4.6) for d,c in a.gui do d.BackgroundColor3=c:Lerp(gris(c):Lerp(C(0,0,0),(1-(c.R+c.G+c.B)/3)*.5),q) end end
G.pierre=pierre

-- CAPTEUR SONORE : pied, dôme rouge, afficheur
local function capteur(p,cf,h) m(p,V(1.1,.25,1.1),cf*CN(0,.12,0),C(58,60,70),{c=.2}) m(p,V(.28,h,.28),cf*CN(0,h/2,0),C(74,78,90),{h=0,b=0}) m(p,V(1.25,.85,.5),cf*CN(0,h+.35,0),C(44,46,56),{c=.1})
 local d=m(p,V(.7,.5,.7),cf*CN(0,h+1,0),C(255,44,54),{h=.3,b=.05,c=.34},"Neon") local e=B(p,V(1.1,.6,.04),cf*CN(0,h+.35,-.26),C(16,16,20)) return {d=d,l=ecran(e,"Front",70,C(255,90,90))} end

-- RUE
local ru=decor("Rue")
B(ru,V(60,1,220),CN(Ru(0,-.5,60)),C(118,122,132)) B(ru,V(500,400,1),CN(Ru(0,0,150)),C(168,176,192)) B(ru,V(500,1,400),CN(Ru(0,70,100)),C(168,176,192)) for _,x in {-1,1} do m(ru,V(5,.5,220),CN(Ru(x*7.6,.0,60)),C(164,168,178),{h=.1,b=0,c=.05}) for i=-4,26 do B(ru,V(5,.02,.1),CN(Ru(x*7.6,.26,i*6)),C(132,136,146)) end end
for i=-5,26 do B(ru,V(.35,.03,2.4),CN(Ru(0,.01,i*6)),C(196,198,206)) end
for i=-1,10 do for _,x in {-1,1} do local h=15+hasard(i,x+2)*15 local n=i*13+(x>0 and 4 or 0) local g=188-hasard(i+3,x)*46 m(ru,V(14,h,12),CN(Ru(x*17.6,h/2,n)),C(g,g+3,g+10),{h=.35,b=0,c=.35}) m(ru,V(14.4,.5,12.4),CN(Ru(x*17.6,h,n)),C(g-26,g-24,g-16),{c=.35}) for y=4,h-3,4.5 do B(ru,V(.06,.12,11.2),CN(Ru(x*10.58,y,n)),C(g-30,g-28,g-20)) end end end
for i=0,6 do for _,x in {-1,1} do local z=i*16+4+(x>0 and 7 or 0) m(ru,V(.3,9,.3),CN(Ru(x*5.6,4.5,z)),C(52,54,64),{c=.1}) m(ru,V(1.9,.25,.4),CN(Ru(x*4.9,9,z)),C(52,54,64),{c=.1}) B(ru,V(1,.1,.3),CN(Ru(x*4.6,8.85,z)),C(226,236,255),"Neon") end end
G.cap={capteur(ru,CN(Ru(1.7,0,-2))*AN(0,R(12),0),1.7)} for i=1,5 do G.cap[i+1]=capteur(ru,CN(Ru((i%2==0 and -1 or 1)*5.5,.25,i*13+1)),2) end
local function rueson(t,txt,al) for i,c in G.cap do c.l.Text=i==1 and txt or ("%d dB"):format(21+hasard(i,math.floor(t*4))*9) local b=al and (t*8)%1<.5 c.d.Color=b and C(255,220,220) or C(255,44,54):Lerp(C(150,20,30),.5+.5*s(t*4+i)) end end
-- statues : anciens voisins pétrifiés
local function statue(x,z,deg,o,q,y) o.peau=C(248,200,112) local a=Acteur(ru,o) q.sol=1000+(y or 0) for i=0,50 do a.joue(i/30,CN(Ru(x,3+(y or 0),z))*AN(0,R(deg),0),q) end a.solY=y or 0 pierre(a,1.3) return a end
local function cheveux(n,st) return function(T) local p,d=X.coiffure(n,st) T(p,d,C(90,70,60)) end end
G.voisin=statue(-2.7,-.6,-24,{nom="Voisin",haut=C(200,90,60),bas=C(70,70,90),graine=8,tenue=cheveux("v1",{graine=5,desordre=.5,n=16,pics=10})},{emo="peur",regarde=Ru(-1.6,.2,-3),pose={RS={58,0,10},RE={34},LS={64,0,-26},LE={30},W={-10,0,0}}})
statue(-6.8,9,-50,{nom="S2",haut=C(90,160,90),bas=C(60,60,70),graine=2,tenue=cheveux("v2",{graine=9,desordre=.8,pics=10,cote=-.4,dos=-.7})},{emo="surprise",pose={RS={150,0,20},RE={40},LS={20,0,-30}}},.25)
statue(6.6,5.5,40,{nom="S3",haut=C(210,200,90),bas=C(90,60,50),graine=6,tenue=cheveux("v3",{graine=12,desordre=.4,pics=9})},{emo="peur",regarde=Ru(0,8,0),pose={RS={125,0,-14},RE={60},LS={125,0,14},LE={60}}},.25)
statue(6.9,17,20,{nom="S4",haut=C(120,120,220),bas=C(60,60,70),graine=7,tenue=cheveux("v2")},{emo="malaise",pose={RS={62,0,-10},RE={90}}},.25)
statue(-6.4,23,-20,{nom="S5",haut=C(220,120,160),bas=C(60,60,70),graine=4,tenue=cheveux("v1")},{emo="peur",pose={RS={95,0,50},LS={30,0,-40}}},.25)
local fo=C(222,226,236) for i=-1,1 do m(ru,V(.07,.06,.5),CN(Ru(-1.75+i*.12,.1,-3.1)),fo,{h=.02,b=.02,c=.02}) end m(ru,V(.34,.07,.16),CN(Ru(-1.75,.1,-2.82)),fo,{h=.02,b=.02,c=.03}) m(ru,V(.11,.07,1),CN(Ru(-1.75,.1,-2.3)),fo,{h=.02,b=.02,c=.04}) ombre(ru,CN(Ru(-1.75,.03,-2.6)),.8,1.9,1)
for _,q in {{-2.7,-.6,0},{-6.8,9,.25},{6.6,5.5,.25},{6.9,17,.25},{-6.4,23,.25}} do ombre(ru,CN(Ru(q[1],q[3]+.06,q[2])),5,4,1) end
local poussR=eclats(ru,22,C(190,192,200),"Concrete",.22)

-- APPARTEMENTS
local function horloge(p,cf) m(p,V(2.7,.3,2.7),cf*AN(R(90),0,0),C(40,42,52),{h=.08,b=.02,c=1.35}) m(p,V(2.35,.3,2.35),cf*CN(0,0,.06)*AN(R(90),0,0),C(246,246,242),{h=.04,b=.02,c=1.17}) for i=0,11 do B(p,V(i%3==0 and .12 or .07,i%3==0 and .3 or .18,.04),cf*AN(0,0,R(i*30))*CN(0,.95,.22),C(40,42,52)) end
 local h,mi,se=B(p,V(.13,.6,.05),cf,C(30,32,40)),B(p,V(.1,.88,.05),cf,C(30,32,40)),B(p,V(.05,1,.05),cf,C(230,40,50)) m(p,V(.2,.1,.2),cf*CN(0,0,.3)*AN(R(90),0,0),C(230,40,50),{h=.03,b=.03,c=.1})
 return function(t) local x=math.floor(t*2)+k((t*2)%1,0,.25) h.CFrame=cf*AN(0,0,R(-310))*CN(0,.26,.24) mi.CFrame=cf*AN(0,0,R(-48-t*.2))*CN(0,.4,.26) se.CFrame=cf*AN(0,0,R(-x*12))*CN(0,.38,.29) end end
local function appart(n,o) local f=decor(n) local P=pt(n) local mur,cl=o.mur,o.mur:Lerp(C(255,255,255),.35)
 B(f,V(20,1,18.6),CN(P(0,-.5,0)),o.sol,o.matsol) if not o.matsol then for i=-4,4 do B(f,V(.05,.02,18),CN(P(i*2.4,.005,0)),o.sol:Lerp(C(0,0,0),.18)) B(f,V(20,.02,.05),CN(P(0,.005,i*2.2)),o.sol:Lerp(C(0,0,0),.18)) end end
 B(f,V(20.6,1,18.6),CN(P(0,11.5,0)),cl) for i=-3,3 do B(f,V(19.4,.12,.12),CN(P(0,10.96,i*2.8)),mur) end
 B(f,V(20.6,11,.6),CN(P(0,5.5,-9.3)),mur)
 B(f,V(20.6,1.4,.6),CN(P(0,.7,9.3)),mur) B(f,V(20.6,1.4,.6),CN(P(0,10.3,9.3)),mur) for _,x in {-1,1} do B(f,V(2.3,8.2,.6),CN(P(x*9.15,5.5,9.3)),mur) end
 for x=-8,8,3.2 do m(f,V(.28,8.2,.5),CN(P(x,5.5,9.2)),C(58,62,74),{h=0,b=0,c=.06}) end m(f,V(16.4,.35,.9),CN(P(0,1.45,9)),cl,{c=.06})
 for _,x in {-1,1} do local fente=x==o.fente if not fente then B(f,V(.6,11,18.6),CN(P(x*10,5.5,0)),mur) else B(f,V(.6,11,7.95),CN(P(x*10,5.5,-5.325)),mur) B(f,V(.6,11,9.95),CN(P(x*10,5.5,4.325)),mur) B(f,V(.6,2.2,.7),CN(P(x*10,1.1,-1)),mur) B(f,V(.6,3.4,.7),CN(P(x*10,9.3,-1)),mur)
   for q=0,9 do local y=2.2+q*.6 for _,z in {-1,1} do local e=hasard(q,z+4)*.16 B(f,V(.64,.6,e+.02),CN(P(x*10,y,-1+z*(.35-e/2))),mur:Lerp(C(0,0,0),.12)) end end
   for _,q in {{-5.4,7.8},{4.4,9.8}} do B(f,V(.1,11,q[2]),CN(P(x*10.36,5.5,q[1])),C(12,12,18)) end B(f,V(.1,2.2,1),CN(P(x*10.36,1.1,-1)),C(12,12,18)) B(f,V(.1,3.4,1),CN(P(x*10.36,9.3,-1)),C(12,12,18)) end end
 for _,x in {-1,1} do B(f,V(.12,.5,18),CN(P(x*9.66,.25,0)),cl) end B(f,V(19.4,.5,.12),CN(P(0,.25,-8.96)),cl)
 G["tic"..n]=horloge(f,CN(P(3.6,7.4,-8.75)))
 -- chaise et table basse
 local cx,cz=o.chaise[1],o.chaise[2] m(f,V(2.1,.28,2),CN(P(cx,1.28,cz)),o.bois,{c=.16}) m(f,V(2.1,1.5,.24),CN(P(cx,3,cz+1)),o.bois,{c=.1,h=.1,b=.1}) for _,x in {-1,1} do m(f,V(.2,1.2,.2),CN(P(cx+x*.85,.6,cz-.8)),C(58,60,70),{c=.06}) m(f,V(.2,2.6,.2),CN(P(cx+x*.85,1.3,cz+1)),C(58,60,70),{c=.06}) end ombre(f,CN(P(cx,.04,cz)),3.6,3.4,1)
 local tx,tz=o.table[1],o.table[2] m(f,V(4.2,.3,2.6),CN(P(tx,1.55,tz)),o.plateau,{c=.3}) for _,x in {-1,1} do for _,z in {-1,1} do m(f,V(.24,1.4,.24),CN(P(tx+x*1.7,.7,tz+z*.95)),C(58,60,70),{c=.07}) end end ombre(f,CN(P(tx,.04,tz)),5.6,4.2,1)
 -- capteur mural au-dessus de la fenêtre
 m(f,V(1.5,.8,.3),CN(P(1.6,10,8.85)),C(44,46,56),{c=.08}) local e=B(f,V(1.1,.5,.04),CN(P(1.6,10,8.68)),C(16,16,20)) G["db"..n]=ecran(e,"Front",70,C(255,90,90)) local d=m(f,V(.5,.35,.5),CN(P(2.7,10,8.7))*AN(R(-90),0,0),C(255,44,54),{h=.2,b=.02,c=.24},"Neon")
 -- ville
 B(f,V(260,1,160),CN(P(0,-30,100)),C(110,114,126)) for i=1,26 do local x,z,h=-62+(i*37)%124,24+hasard(i,3)*70,20+hasard(i,5)*34 local g=170-hasard(i,7)*50 m(f,V(11,h,11),CN(P(x,h/2-30,z)),C(g,g+3,g+10),{h=.3,b=0,c=.3}) if i%3==0 then B(f,V(.8,.8,.8),CN(P(x,h-29.4,z-4)),C(255,44,54),"Neon") end end
 B(f,V(400,300,1),CN(P(0,0,130)),C(140,146,160)) return f,P end
local al=appart("AppLeo",{mur=C(198,203,213),sol=C(170,175,186),bois=C(226,230,238),plateau=C(240,242,248),fente=-1,chaise={-2,3.4},table={4.5,-1}})
local am=appart("AppMarc",{mur=C(168,156,134),sol=C(142,98,64),matsol="WoodPlanks",bois=C(150,96,56),plateau=C(176,118,70),fente=1,chaise={-.6,2.4},table={4,1.4}})
-- chez Léo : cuisine, canapé, tapis, porte, lueur derrière la fente
for i=0,3 do m(al,V(2.1,3,1.6),CN(A(-8.3+i*2.15,1.5,-8)),C(232,236,242),{c=.06,h=.04,b=.04}) B(al,V(.9,.1,.1),CN(A(-8.3+i*2.15,2.6,-7.15)),C(96,100,114)) m(al,V(2.1,2.2,1.1),CN(A(-8.3+i*2.15,7.6,-8.3)),C(210,215,224),{c=.06,h=.04,b=.04}) end m(al,V(8.8,.25,1.9),CN(A(-5.1,3.1,-7.95)),C(76,82,96),{c=.08}) m(al,V(.16,1.2,.16),CN(A(-6.2,3.8,-8.4)),C(190,196,208),{c=.07}) m(al,V(.16,.16,.8),CN(A(-6.2,4.35,-8.1)),C(190,196,208),{c=.07}) ombre(al,CN(A(-5.1,.04,-7.2)),10,2.6,1)
m(al,V(6,1.3,2.6),CN(A(6.4,.85,6.6)),C(92,108,140),{c=.3,h=.2}) m(al,V(6,2,.8),CN(A(6.4,2,7.7)),C(80,96,128),{c=.3,h=.25}) for _,x in {-1,1} do m(al,V(.8,1.9,2.6),CN(A(6.4+x*3,1.1,6.6)),C(80,96,128),{c=.25,h=.25}) end ombre(al,CN(A(6.4,.04,6.3)),8.4,4.6,1)
m(al,V(8,.08,5.4),CN(A(1.2,.03,.6)),C(120,140,176),{h=.03,b=0,c=.5}) m(al,V(7.2,.09,4.6),CN(A(1.2,.035,.6)),C(146,166,200),{h=.03,b=0,c=.4})
G.lueur=B(al,V(.1,7,2.4),CN(A(-11.2,4.6,-1)),C(255,214,130),"Neon") local lu0=G.lueur.CFrame G.raie=B(al,V(3.4,.02,.6),CN(A(-7.9,.09,-1)),C(255,214,130),"Neon") G.raie.Transparency=.6
-- chez Marc : bunker, mousse acoustique, volets d'acier, porte blindée, conserves
for i=0,4 do for j=0,3 do if not (j<3 and (i==2 or i==1)) then for q=-1,1 do m(am,V(.5,.5,1.7),CN(M(-9.5,1.9+j*2.2+q*.62,-6.6+i*3.3)),C(74,72,82),{c=.14,h=.14,b=.14}) end end end end
m(am,V(.5,7.6,4.6),CN(M(-9.6,3.8,-1.8)),C(86,92,104),{c=.12}) for _,y in {1.2,3.8,6.4} do m(am,V(.3,.5,4.8),CN(M(-9.3,y,-1.8)),C(62,66,78),{c=.06}) end m(am,V(1.5,.2,1.5),CN(M(-9.15,4.4,-1.8))*AN(0,0,R(90)),C(214,60,56),{c=.75}) m(am,V(.6,.3,.6),CN(M(-9.05,4.4,-1.8))*AN(0,0,R(90)),C(236,236,240),{c=.3})
for y=1.9,9.4,.62 do m(am,V(16,.5,.2),CN(M(0,y,8.75))*AN(R(22),0,0),C(122,122,130),{c=.06,h=.05,b=.05}) end
for _,y in {2.6,4.8} do m(am,V(6,.2,1.4),CN(M(-5.6,y,-8.2)),C(150,96,56),{c=.06}) for i=0,6 do m(am,V(.62,.9,.62),CN(M(-8.1+i*.85,y+.55,-8.2)),({C(214,60,56),C(240,180,60),C(80,150,210)})[i%3+1],{c=.3,h=.05,b=.05}) end end
m(am,V(2.4,1.2,2.4),CN(M(0,9.6,1)),C(60,62,74),{h=.3,b=.02,c=1.1,eh=.5}) m(am,V(1.5,.2,1.5),CN(M(0,8.95,1)),C(255,222,150),{c=.7},"Neon")
-- verre de Marc
local vt=M(2.5,2.06,.9) local verre=m(am,V(.5,.72,.5),CN(vt),C(176,226,255),{h=.03,b=.05,c=.24}) verre.Transparency=.35 local eau=m(am,V(.42,.4,.42),CN(vt),C(70,170,240),{h=.02,b=.04,c=.2}) eau.Transparency=.2
local mc={} for i=1,15 do local w=Instance.new("WedgePart") w.Anchored=true w.CanCollide=false w.CastShadow=false w.Size=V(.08,.16+hasard(i,4)*.26,.14+hasard(i,6)*.24) w.Color=C(186,232,255) w.Material=Enum.Material.SmoothPlastic w.Transparency=.15 w.Parent=am mc[i]=w end
local flaque=m(am,V(1.9,.03,1.5),loin,C(120,170,200),{h=.01,b=0,c=.7}) flaque.Transparency=.45 local vs=M(1.4,0,.2) local tv0,tv1=28.2,28.98
function G.verre(t) local bris=t>tv1 local u=t-tv0 if bris then verre.CFrame=loin eau.CFrame=loin else local g=k(u,-.45,0) local x=L(0,-.86,g) local ch=max(0,u) local cf=CN(vt+V(x-ch*.45,-max(0,(ch*1.62)^2*1.02),-ch*.6))*AN(R(-90*ch),0,R(8*g+150*ch)) verre.CFrame=cf eau.CFrame=cf*CN(0,-.1,0) end
 flaque.CFrame=bris and CN(vs+V(0,.02,0)) or loin for i,w in mc do if not bris then w.CFrame=loin else local a,d=i*2.4,.3+hasard(i,1)*1.2 local p=k(t,tv1,tv1+.35) local y=.07+max(0,s(math.clamp((t-tv1)/.45,0,1)*3.14))*(.4+hasard(i,2)) if t>46 then y=1+hasard(i,2)*4.4+.25*s(t*1.3+i) d=d*1.1+1.7 a=a+t*.12 w.CFrame=CN(M(.2+math.cos(a)*d*1.1,y,.2+s(a)*d))*AN(t*.5+i,t*.4,i) else w.CFrame=CN(vs+V(math.cos(a)*d*p,y,s(a)*d*p))*AN(R(80),i*1.3,0) end end end end
-- halo d'apesanteur : anneaux lumineux au sol et poussières qui montent
local hal={} for i=1,3 do hal[i]=m(am,V(1,.03,1),loin,C(150,230,255),{h=.01,b=0,c=.5},"Neon") hal[i].Transparency=.55 end local pou={} for i=1,26 do pou[i]=B(am,V(.07,.07,.07),loin,C(190,240,255),"Neon") end
function G.halo(t,x,z) for i,h in hal do if x then local u=(t*.5+i/3)%1 local q=1.4+u*4.4 h.Size=V(q,.02,q) h.Transparency=.62+.38*u h.CFrame=CN(M(x,.03+i*.004,z)) else h.CFrame=loin end end for i,p in pou do if x then local a,u=i*2.4,(t*.16+hasard(i,9))%1 p.CFrame=CN(M(x+math.cos(a)*(.8+hasard(i,3)*3),u*9,z+s(a)*(.8+hasard(i,3)*3))) else p.CFrame=loin end end end
-- LAMPE en métal : pied, tige, abat-jour (origine sous le pied)
local lam={} local function piL(sz,cf,col,o,mat) lam[#lam+1]={m(al,sz,loin,col,o,mat),cf} end piL(V(1.3,.35,1.3),CN(0,.18,0),C(112,118,134),{c=.64,h=.12}) piL(V(.34,1.9,.34),CN(0,1.2,0),C(168,176,194),{c=.16,h=0,b=0}) piL(V(.6,.25,.6),CN(0,.5,0),C(88,94,110),{c=.29}) piL(V(1.7,1.15,1.7),CN(0,2.4,0),C(112,118,134),{c=.82,h=.14,b=.03,eh=.62}) piL(V(1.45,.1,1.45),CN(0,1.83,0),C(255,232,170),{c=.7,h=.02,b=.02},"Neon")
function G.lampe(cf) G.lcf=cf for _,q in lam do q[1].CFrame=cf*q[2] end end G.bar={} for i=1,3 do G.bar[i]=m(al,V(.2,8.2,.2),loin,C(58,62,74),{c=.06,h=0,b=0}) end local lt=CN(A(5.45,1.7,-1)) local omL,omR=X.ombre(al,2.6,2.4,1)
F.avant=function() pierre(Pa,0) pierre(Le,0) G.lampe(lt) G.lueur.CFrame=lu0 for _,b in G.bar do b.CFrame=loin end omL.CFrame=loin end

-- LUMIÈRES (sens : où regardent les visages)
local SUN={[-1]={14.4,-35},[1]={14.4,62},x={15.9,-12},X={8.1,-12}}
local LUM={froide={C(128,134,152),2,-.12,C(238,243,255),.08,.04},blanche={C(142,146,156),2.1,-.1,C(255,255,255),.05,.1},tamisee={C(112,108,122),1.7,-.16,C(255,240,222),.08,.08},jaune={C(124,108,82),2,-.14,C(255,232,188),.1,.12},sombre={C(104,104,122),1.15,-.2,C(226,232,255),.14,.04},rouge={C(150,92,98),1.7,-.14,C(255,212,206),.12,.06},halo={C(120,136,150),1.7,-.06,C(232,246,255),.1,.14}}
local function lum(n,sens,o) local q,u=LUM[n],SUN[sens or -1] o=o or {} local nuit=o.nuit F.studio{amb=q[1],force=q[2],expo=q[3]+(o.expo or 0),teinte=q[4],contraste=q[5],sat=q[6]+(o.sat or 0),heure=u[1],lat=u[2],brume={o.b0 or 24,o.b1 or 120,nuit and C(44,52,84) or C(168,176,192)}} end
local function tete(a,x,y,z) return (a.tc or CN())*V(x,y,z) end
local function oreilles(a,q) q.mainD=tete(a,.74,-.02,-.05) q.mainG=tete(a,-.74,-.02,-.05) return q end
local function casque(a) return a.hip and a.hip*V(.5,1.95,-.75) end
local function dbL(t,v) G.dbAppLeo.Text=("%d dB"):format(v or 17+hasard(3,math.floor(t*4))*8) end local function dbM(t,v) G.dbAppMarc.Text=("%d dB"):format(v or 19+hasard(5,math.floor(t*4))*8) end

-- 1 : la règle (accroche)
F.plan(0,1.85,"Rue",function(u,t) lum("froide",-1,{sat=-.16,b0=16,b1=110}) rueson(t,("%d dB"):format(33+3*s(t*9))) poussR(0,9,V(),V(),1) local z=3.1-1.25*t
 J(Le,t,"Rue",.35,z,-6,{emo="peur",pointe=1,regarde=t<.75 and Ru(1.6,2.4,-2) or t<1.3 and Ru(-6,5,1) or Ru(1.2,3,-5),parle=true,pose={RS={34,0,42},RE={46},LS={34,0,-42},LE={46},W={-9,0,0}}})
 F.cam(Ru(1.2,4.5,-5.6+.25*u)+F.tremble(t,.02),Ru(.55,4.15,1),50,-2) end)
F.plan(1.85,3.5,"Rue",function(u,t) lum("froide",-1,{sat=-.1,b0=16,b1=110,expo=.5*exp(-9*abs(t-2.12))}) local al_=t>2.06 rueson(t,al_ and "41 dB" or "39 dB",al_) local g=k(t,2.12,2.75) local tt=min(t,2.2) poussR(t,2.35,Ru(.3,2.4,.2),V(0,.5,-1),3.2)
 J(Pa,tt,"Rue",.6,1.1-2.2*(tt-1.85),0,{emo=t<2.06 and "surprise" or "peur",regarde=Ru(1.7,2.6,-2),parle=false,pose={RS={84,0,16},RE={50},LS={64,0,-40},LE={44}}}) pierre(Pa,g*1.15)
 J(Le,t,"Rue",-2.2,8,-18,{emo="peur",regarde=Ru(.1,4,.4),pose=t>2.3 and {RS={92,0,-14},RE={96},LS={92,0,14},LE={96},W={8,0,0}} or nil}) F.cam(Ru(1.3,4.8,-7.1+.5*u)+F.tremble(t,secoue(t,2.12,.3)),Ru(.45,4,1),52,2) end)
-- 2 : parler par signes
F.plan(3.5,5.05,"AppLeo",function(u,t) lum("blanche",-1) dbL(t) G.ticAppLeo(t) local g=k(t,3.75,4.05)
 J(Le,t,"AppLeo",-.3,1,-8,{emo="neutre",regarde=t<4.5 and A(0,4.8,-7) or A(5,4.6,-5),mainD=t>3.7 and t<4.85 and tete(Le,.1,-.74,-.85) or nil,pose={LS={12,0,-10},LE={30},N={0,0,4*g}}}) F.cam(A(.4,5,-6.6+.3*u),A(-.15,4.1,1),54) end)
F.plan(5.05,6.6,"AppLeo",function(u,t) lum("blanche",-1) dbL(t) G.ticAppLeo(t) local a=s(t*7) local ph=t<5.75
 J(Le,t,"AppLeo",.2,.6,24,{emo="neutre",regarde=t<5.8 and A(-5,4.6,-6) or A(4,1,-3),pose=ph and {RS={78+10*a,0,-14},RE={74-16*a},LS={78-10*a,0,14},LE={74+16*a}} or {RS={72,0,24+8*a},RE={58},LS={72,0,-24-8*a},LE={58},W={-3,0,0}}}) F.cam(A(-3.2+.3*u,5.1,-6),A(.1,4,.6),54,-1) end)
-- 3 : les statues
F.plan(6.6,8.35,"Rue",function(u,t) lum("froide",-1,{b0=20,b1=120}) rueson(t,"28 dB") poussR(0,9,V(),V(),1) J(Le,t,"Rue",1.9,-.2,18,{emo="peur",regarde=t<7.3 and Ru(1,4.6,-9) or Ru(-2.6,4,-1),parle=true,mainG=t>7.15 and Ru(-1,4.1,-1.3) or nil,pose={RS={10,0,14},RE={26}}}) F.cam(Ru(.4+.25*u,6.4,-12.6+.5*u),Ru(-.25,4.2,2),56) end)
F.plan(8.35,9.95,"Rue",function(u,t) lum("froide",-1,{b0=20,b1=120}) rueson(t,"28 dB") J(Le,t,"Rue",2.6,5.6+.7*k(t,8.7,9.6),16,{emo="peur",regarde=Ru(-2.7,4,-.6),mainD=t>8.9 and casque(Le) or nil}) local x=k(t,8.35,9.3) F.cam(Ru(-1.5-.5*u,1.4+2.2*x,-5.9+.2*u),Ru(-2.35,1.2+3.1*x,-.8),48,3-2*u) end)
F.plan(9.95,11.3,"Rue",function(u,t) lum("froide",-1,{b0=20,b1=120}) rueson(t,t>10.2 and "37 dB" or "28 dB") local r=k(t,10.15,10.55) J(Le,t,"Rue",.9,-.4+2.4*k(t,10.2,11.1),t<10.2 and 14 or 2,{emo=t<10.12 and "malaise" or "peur",regarde=t<10.12 and Ru(-3,4,-1) or Ru(5,6,-9),pose=r>0 and {RS={70,0,30},RE={84},LS={70,0,-30},LE={84},W={12*r,0,0}} or nil},.55*s(math.clamp((t-10.14)/.26,0,1)*3.14)) F.cam(Ru(1.1,5,-5.4+.5*u)+F.tremble(t,.02),Ru(.8,4.3,1),54) end)
-- 4 : vivre comme des ombres
F.plan(11.3,13.2,"AppLeo",function(u,t) lum("tamisee",-1) dbL(t) G.ticAppLeo(t) J(Le,t,"AppLeo",-3.9+.5*u,-5.4+2.5*u,188,{emo="malaise",pointe=1,regarde=A(-2,3,9),pose={RS={26,0,40},RE={30},LS={26,0,-40},LE={30},W={-6,0,0}}}) F.cam(A(-3.2+.3*u,5.5,-8.6+1.4*u),A(-2.9,4,4),62) end)
F.plan(13.2,15.4,"AppLeo",function(u,t) lum("tamisee",-1) dbL(t) G.ticAppLeo(t) local a=k(t,13.25,14.25) local so=k(t,14.5,14.9)*(1-k(t,15,15.4)) J(Le,t,"AppLeo",-2,3.1,0,{emo=t<14.3 and "malaise" or "tristesse",assis=a,assise=1.42,regarde=t<14.2 and A(-2,.5,-1) or A(1,4,-6),parle=false,pose={RS={34,0,6},RE={36},LS={34,0,-6},LE={36},W={-9-5*so,0,0},N={-4*so,0,0}}}) F.cam(A(-.1,3.9,-4.6+.25*u),A(-2,3.4,3),56,-1) end)
-- 5 : Marc
local function marcassis(t,q) q.assis=1 q.assise=1.42 q.jambe=q.jambe or 1 J(Ma,t,"AppMarc",-.6,2.1,0,q) end
F.plan(15.4,17.6,"AppMarc",function(u,t) lum("jaune",-1) dbM(t) G.ticAppMarc(t) G.verre(0) G.halo(t) marcassis(t,{emo="peur",regarde=t<16.4 and M(3.6,7.4,-8.7) or t<16.8 and M(-6,4,-4) or M(3.6,7.4,-8.7),pose={RS={34,0,2},RE={40},LS={34,0,-2},LE={40},W={-7,0,0}}}) F.cam(M(1.2-.3*u,1.25,-4.6)+F.tremble(t,.035),M(-.1,3.2,2),62,3) end)
F.plan(17.6,19.55,"AppMarc",function(u,t) lum("jaune",-1) dbM(t) G.ticAppMarc(t) G.verre(0) G.halo(t) local no=k(t,17.7,17.9)*(1-k(t,19.2,19.5)) marcassis(t,{emo="peur",regarde=M(0,4.4,-6),mainD=t>18.3 and tete(Ma,.1,-.76,-.85) or nil,pose={RS={34,0,2},RE={40},LS={34,0,-2},LE={40},W={-7,0,0},N={0,16*s(t*10)*no,0}}}) F.cam(M(-.3,4.1,-3.3+.35*u)+F.tremble(t,.02),M(-.55,3.95,2),46) end)
-- 6 : l'horloge
F.plan(19.55,21.1,"AppMarc",function(u,t) lum("jaune",1) dbM(t) G.ticAppMarc(t) G.verre(0) G.halo(t) J(Ma,t,"AppMarc",1.5,-4.2,-16,{emo="peur",regarde=M(3.6,7.4,-8.7),pose={RS={10,0,12},LS={10,0,-12}}}) F.cam(M(2.7+.1*u,5,1.8-1.1*u),M(3.1,6.1,-8.7),50,-2) end)
F.plan(21.1,23.85,"AppMarc",function(u,t) lum("jaune",-1) dbM(t) G.ticAppMarc(t) G.verre(0) G.halo(t) local b=k(t,22,22.9) marcassis(t,oreilles(Ma,{emo=t<22.6 and "peur" or "ferme",regarde=t<22 and M(3.6,7.4,-8.7) or M(-.6,1,-3),pose={W={-8-10*b,0,0},N={7*b,0,0},RS={80,0,30},LS={80,0,-30},RE={120},LE={120}}})) F.cam(M(.5-.2*u,4.1-.2*b,-3.3-.3*b),M(-.5,3.7-.5*b,1.6),50,-2+2*u) end)
-- 7 : le fracas
F.plan(23.85,26.05,"AppLeo",function(u,t) lum("sombre",-1,{nuit=true,expo=.1}) dbL(t) G.ticAppLeo(t) J(Le,t,"AppLeo",-4.6,1.6,-10,{emo=t<25 and "neutre" or "confiance",regarde=t<24.8 and A(-4,3,-6) or A(-2,5,-6),parle=true,mainD=t>24.3 and t<25.5 and casque(Le) or nil,pose={LS={8,0,-10},LE={20}}}) F.cam(A(-3.7,5,-5.4+.35*u),A(-4.5,4.25,2),50,1) end)
F.plan(26.05,27.75,"AppLeo",function(u,t) local f=exp(-8*u) lum("sombre",-1,{nuit=true,expo=.1+.5*f}) dbL(t,t<26.6 and 88 or 24) G.ticAppLeo(t) local a=k(t,26.1,26.6) J(Le,t,"AppLeo",L(-4.6,-8.35,a),L(1.6,2,a),L(-10,58,k(t,26.08,26.4)),{emo=t<26.5 and "surprise" or "peur",regarde=a<.8 and A(-9.6,4.5,1.5) or A(-7,4.6,-6),mainG=a>.6 and A(-9.62,4.6,2.9) or nil,pose=a>.5 and {W={-13,0,0},N={0,-16,-10},RS={-12,0,10},RE={20}} or {RS={40,0,40},LS={40,0,-40},RE={40},LE={40}}}) local zo=k(t,26.3,26.62) F.cam(A(L(-6,-7.3,zo),5,L(-5.4,-4,zo))+F.tremble(t,.03+.4*f),A(L(-6.4,-8.5,zo),4.35,2),L(60,44,zo),-3*f) end)
-- 8 : le verre
F.plan(27.75,29.2,"AppMarc",function(u,t) local f=t>tv1 and exp(-7*(t-tv1)) or 0 lum("jaune",-1,{nuit=true,expo=1.1*f}) dbM(t,t>tv1 and 92 or nil) G.ticAppMarc(t) G.verre(t) G.halo(t) local y=L(2.2,.5,k(t,28.2,28.95)) J(Ma,t,"AppMarc",4.4,4.6,20,{emo=t<28.3 and "malaise" or "peur",regarde=M(1.6,1.5,.4),mainG=t>28.1 and t<28.9 and M(2.5,2.6,2.4) or nil,pose={RS={60,0,20},RE={60}}}) F.cam(M(.9,y+1,-3.7)+F.tremble(t,.4*f),M(1.6,y,.6),48,-4) end)
F.plan(29.2,31.75,"AppMarc",function(u,t) local f=.9*exp(-9*abs(t-30.5)) lum("jaune",-1,{nuit=true,expo=f}) dbM(t,t<29.8 and 92 or 23) G.ticAppMarc(t) G.verre(t) G.halo(t) J(Ma,t,"AppMarc",-.5,.6+.4*k(t,29.2,29.5),-30,{emo=t<30.15 and "peur" or "ferme",regarde=t<30.1 and M(1.5,0,-1.2) or M(1.6,4,-4),pose={W={4,0,0},RS={44,0,46},RE={58},LS={44,0,-46},LE={58}}}) F.cam(M(2.4-.2*u,7.9,-5.6+.3*u)+F.tremble(t,.02),M(.35,2.7,.5),54,4-2*u) end)
-- 9 : par la fente
F.plan(31.75,34.75,"AppLeo",function(u,t) lum("sombre","x",{nuit=true,expo=.32}) dbL(t) G.lueur.CFrame=loin G.ticAppLeo(t) J(Le,t,"AppLeo",-8.35,-1,90,{emo=t<33.1 and "surprise" or "peur",regarde=t<33.9 and A(-12,4.5,-1) or A(-12,4.2,-1.8),parle=t<32.9,mainD=A(-9.6,4.3,-2.2),mainG=A(-9.6,4.5,.2)}) F.cam(A(-11.75+.12*u,4.75,-1)+F.tremble(t*1.3,.05),A(-8.5,4.6,-1),46) end)
F.plan(34.75,37.05,"AppLeo",function(u,t) lum("sombre",-1,{nuit=true,expo=.16}) dbL(t) G.ticAppLeo(t) local g=t>35.1 and t<36.6 J(Le,t,"AppLeo",-7.9,-.8,62,{emo=t<36 and "peur" or "surprise",regarde=A(-10,4.6,-1),mainG=A(-9.6,4.3,.4),mainD=g and casque(Le)-V(0,.3*k(t,35.6,36.2),0) or nil,pose={W={-4,0,0}}}) F.cam(A(-9.1,5,-5.9+.3*u)+F.tremble(t,.06),A(-8,4.3,-.8),50,-2) end)
-- 10 : rien
local function tour(t) local a=R(L(212,330,(t-37.05)/6.35)) local d=L(6.2,4.9,k(t,39,43)) return A(-4+math.cos(a)*d,4.9,-.6+s(a)*d) end
local function leo10(t,q) J(Le,t,"AppLeo",-5.6+1.7*k(t,37.2,38.1),-.6,L(90,20,k(t,39.4,40.4)),q) end
F.plan(37.05,39.55,"AppLeo",function(u,t) lum("froide","x",{nuit=true}) dbL(t) G.ticAppLeo(t) leo10(t,t>37.7 and oreilles(Le,{emo="malaise",regarde=A(-10,4.6,-1),parle=t>38.1,pose={RS={90,0,30},RE={120},LS={90,0,-30},LE={120}}}) or {emo="surprise",regarde=A(-10,4.6,-1)}) F.cam(tour(t),A(-4.1,4.1,-.6),52) end)
F.plan(39.55,43.4,"AppLeo",function(u,t) lum("froide",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) local p=t>41.9 local q={emo=p and "peur" or "malaise",regarde=t<40.3 and A(-9,6,-4) or t<41 and A(1,7,-8) or t<41.8 and A(-9,3,-5) or A(-1.5,4.7,-5),parle=t>41.4,pose={RS={20,0,20},LS={20,0,-20},RE={40},LE={40},W={p and 6 or 0,0,0}}} if p then q=oreilles(Le,q) end leo10(t,q) local a=R(L(262,296,k(t,39.5,43.4))) F.cam(A(-3.9+math.cos(a)*(5.6-.35*u),4.9,-.6+s(a)*(5.6-.35*u))+F.tremble(t,.03),A(-3.9,4.3,-.6),50,2-u) end)
-- 11 : il flotte
F.plan(43.4,46.2,"AppLeo",function(u,t) lum("sombre","x",{nuit=true,expo=.16}) dbL(t) local b=.5+.5*s(t*5) G.lueur.Color=C(255,214,130):Lerp(C(150,232,255),k(t,44.6,45.6)) G.raie.Color=G.lueur.Color G.ticAppLeo(t) local a=k(t,43.3,45) J(Le,t,"AppLeo",L(-5,-8.2,a),-1+.1,92,{emo="malaise",pointe=1-a,regarde=A(-10.4,4.7,-1),mainD=a>.75 and A(-9.62,4.6,-2) or nil,pose={LS={14,0,-20},LE={30}}}) F.cam(A(L(0,-3.9,k(t,43.4,46)),5.6,-4.2),A(-9.6,4.5,-.5),48,1) end)
local function flot(t,q,x,z,y,deg) q.nage=q.nage or 1 J(Ma,t,"AppMarc",x,z,deg or 0,q,y) G.halo(t,x,z) end
F.plan(46.2,48.85,"AppMarc",function(u,t) lum("halo","X",{expo=.1}) dbM(t) G.ticAppMarc(t) G.verre(t) local y=L(.05,1.15,k(t,46.3,48.6))+.12*s(t*2.4) local b=t*6 flot(t,{emo=t<47.2 and "surprise" or "peur",regarde=t<47.5 and M(1,0,-1) or M(9,4.5,-1),incline={-6+6*s(t*1.7),8*s(t*1.3)},pose={RS={40+30*s(b),0,62},RE={26},LS={40-30*s(b),0,-62},LE={26}}},-1.4,-1,y,-90) F.cam(M(L(12.3,6.2,k(t,46.2,48.7)),4.5,-1),M(-1.4,3.7+.35*y,-1),50) end)
-- 12 : vingt centimètres
F.plan(48.85,50.25,"AppMarc",function(u,t) lum("halo",-1,{expo=.05}) dbM(t) G.ticAppMarc(t) G.verre(t) flot(t,{emo="peur",regarde=M(0,0,-1),nage=.6,pose={RS={20,0,50},LS={20,0,-50}}},0,0,.85+.14*s(t*3),0) F.cam(M(1.2-.2*u,.8,-7.4),M(0,1.75,0),44,-2) end)
F.plan(50.25,52.95,"AppMarc",function(u,t) lum("halo",-1) dbM(t) G.ticAppMarc(t) G.verre(t) local g=t<51.5 local ti=k(t,50.4,50.9)*(1-k(t,51.4,51.7)) local q={emo="peur",regarde=g and M(2.6,2.4,-1.6) or t<52.3 and tete(Ma,0,-.6,-1.2) or M(0,4,-7),incline={g and -6 or 4*s(t*2),-13*ti},mainD=g and M(2.1-.1*s(t*13),1.8,1) or nil,pose=g and {N={16,0,8},LS={60+30*s(t*8),0,-70},LE={20}} or {RS={48,0,16},RE={84},LS={48,0,-16},LE={84}}} flot(t,q,L(.2,-.2,k(t,51.4,52.2)),.9,1.1+.45*k(t,51.4,52.8)+.1*s(t*3),0) F.cam(M(.4,4.4,-7.2+.25*u),M(.45,3.9,1),58,1.5) end)
-- 13 : vers le plafond
F.plan(52.95,55,"AppMarc",function(u,t) lum("blanche",-1) dbM(t) G.ticAppMarc(t) G.verre(t) local b=t*5.6 local o=.5+.5*s(b) flot(t,{emo="peur",regarde=t<54 and M(1,2,-6) or M(1.8,5.4,-8),nage=1.6,incline={-34+7*s(b),6*s(t*2)},pose={RS={96-50*o,0,52+38*o},LS={96-50*o,0,-52-38*o},RE={20},LE={20}}},.1,.6,1.7+.6*u,10) F.cam(M(2.2,4.3,-7.2+.2*u),M(.1,4.6+.4*u,.2),56,-3) end)
F.plan(55,57.55,"AppMarc",function(u,t) lum("blanche",-1) dbM(t) G.ticAppMarc(t) G.verre(t) local y=L(2.9,5.35,k(t,54.7,56.3)) local h=t>55.9 flot(t,{emo=t<56.2 and "peur" or "surprise",regarde=t<55.9 and M(0,11,-2) or t<56.6 and M(-4,6,-7) or M(4,5.5,-7),mainD=h and M(1.25,10.9,-.5) or nil,mainG=h and M(-1.25,10.9,-.5) or nil,incline={0,5*s(t*2.1)},pose={RS={150,0,24},LS={150,0,-24}}},0,.2,y,0) F.cam(M(1.3-.3*u,3.6,-7.4),M(0,6.6+.7*k(t,55,56.3),.2),62,-4+2*u) end)
-- 14 : une faille ?
F.plan(57.55,59.3,"AppLeo",function(u,t) lum("tamisee",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) J(Le,t,"AppLeo",0,1,0,{emo=t<58.3 and "surprise" or "malaise",regarde=t<58.6 and A(-1,4.5,-6) or A(2,6,-6),parle=true,mainD=tete(Le,.6,-.4,-.35),mainG=tete(Le,-.6,-.4,-.35),pose={RS={80,0,20},LS={80,0,-20},RE={110},LE={110}}}) F.cam(A(.4,4.8,-4.1+.3*u),A(0,4.45,1),46) end)
F.plan(59.3,61.7,"AppLeo",function(u,t) lum("tamisee",-1,{nuit=true,expo=.18*k(t,60.4,60.8)}) dbL(t) G.ticAppLeo(t) local id=t>60.45 J(Le,t,"AppLeo",.1,1,-14+10*k(t,60.3,60.8),{emo=id and "confiance" or "malaise",regarde=id and A(.6,4.8,-6) or A(4,3.4,-5),parle=true,pose=id and {RS={150,0,16},RE={22},LS={4,0,-16},LE={50}} or {RS={62,0,-18},RE={110},LS={40,0,24},LE={84}}}) F.cam(A(-.5+.2*u,5,-5.2+.25*u),A(.15,4.5,1),52,-1) end)
-- 15 : décidé
F.plan(61.7,63.55,"AppLeo",function(u,t) lum("froide",1,{nuit=true}) dbL(t) G.ticAppLeo(t) local z=2.4-3.9*u J(Le,t,"AppLeo",-2.6-.5*u,z,8,{emo="confiance",regarde=A(-5,4.5,-9)}) F.cam(A(-1.6-.4*u,5.6,z+5.4-.5*u)+F.tremble(t,.04),A(-3.1-.4*u,4.2,z-3),58) end)
F.plan(63.55,65.5,"AppLeo",function(u,t) lum("froide",1,{nuit=true,b0=30}) dbL(t) G.ticAppLeo(t) J(Le,t,"AppLeo",-.1,2.9+1.6*k(t,63.3,64.2),180,{emo=t<64.3 and "malaise" or "colère",regarde=t<64 and A(-6,7,6) or t<64.6 and A(6,7,7) or A(0,4.8,14),parle=t<64.4,pose=t>64.5 and {RS={26,0,12},RE={92},LS={26,0,-12},LE={92}} or nil}) for i,b in G.bar do b.CFrame=CN(A((i-2)*1.05+.1,5.5,9.7)) end F.cam(A(.35,5,14.6-.4*u),A(0,4.5,3),46) end)
-- 16 : la lampe
local function tenue(t,cf,leve) local a=cf*CN(-1.05,-.15+.1*s(t*3.1),-1.5)*AN(R(6*s(t*3.1)),0,R(-82)) if leve>0 then a=a:Lerp(cf*CN(-1.2,2.95,-.35)*AN(0,0,R(-84)),leve) end return a end
local function avecLampe(a,q,y1,y2) q.mainD=G.lcf*V(0,y2 or 1.75,0) q.mainG=G.lcf*V(0,y1 or .75,0) return q end
F.plan(65.5,67.1,"AppLeo",function(u,t) lum("froide",-1,{nuit=true,expo=.06}) dbL(t) G.ticAppLeo(t) omL.CFrame=CN(A(5.45,1.73,-1)) local g=k(t,65.7,66.4) local q={emo="confiance",regarde=t<66 and A(4.4,4.8,-6) or A(5.3,3.4,-2),parle=t<66.3,pose={W={-10*g,0,0}}} if t>66 then avecLampe(Le,q,.95,1.5) end J(Le,t,"AppLeo",4.5,1.5-.35*g,0,q) F.cam(A(3.9+.2*u,4.9,-5.9+.3*u),A(4.95,3.8,.4),52,-2) end)
F.plan(67.1,68.8,"AppLeo",function(u,t) lum("froide",-1,{nuit=true,expo=.06}) dbL(t) G.ticAppLeo(t) local g=k(t,67.05,67.6) local cf=CN(A(4.5,3,1.25)) G.lampe(lt:Lerp(tenue(t,cf,0)*CN(0,-.12*s(math.clamp((t-67.9)/.5,0,1)*6.28),0),g)) J(Le,t,"AppLeo",4.5,1.25,0,avecLampe(Le,{emo=t<67.7 and "effort" or "confiance",regarde=t<68.2 and A(4.5,3.4,-1.5) or A(4.2,4.8,-6),pose={W={6*g,0,0}}})) F.cam(A(5.1-.2*u,4.7,-4.7+.2*u),A(4.5,3.9,1),50,2) end)
-- 17 : flotter ou finir en statue ?
local function l17(t,q) local cf=CN(A(4.5,3,1.25)) G.lampe(tenue(t*.6,cf,0)) J(Le,t,"AppLeo",4.5,1.25,0,avecLampe(Le,q)) end
F.plan(68.8,70.65,"AppLeo",function(u,t) lum("rouge",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) l17(t,{emo="malaise",regarde=t<69.6 and A(4.2,.2,-2) or A(4.2,9,-6),parle=true}) F.cam(A(4.1,4.9,-3.6+.2*u)+F.tremble(t,.03),A(4.5,4.3,1),48) end)
F.plan(70.65,72.65,"AppLeo",function(u,t) local g=k(t,71,71.55)*(1-k(t,72.1,72.4)) lum(g>.5 and "froide" or "rouge",-1,{nuit=true,sat=-.5*g,expo=.35*exp(-10*abs(t-72.15))}) dbL(t) G.ticAppLeo(t) local tt=t>71.3 and t<72.15 and 71.3 or t l17(tt,{emo="peur",regarde=t<72.2 and A(4.6,4.6,-5) or A(4.2,.4,-2),parle=t<71}) pierre(Le,1.2*g) F.cam(A(4.9-.25*u,4.6,-4.3)+F.tremble(t,.04),A(4.5,4.05,1),50,-3) end)
-- 18 : lampe levée
local function l18(t,x,z,lv,q,dy) local cf=CN(A(x,3+(dy or 0),z)) local tr=V(s(t*31)*.02,s(t*37)*.025,0) G.lampe(tenue(t*.4,cf,lv)+tr) J(Le,t,"AppLeo",x,z,0,avecLampe(Le,q,.35,2.05)) end
F.plan(72.65,74.5,"AppLeo",function(u,t) lum("rouge",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) l18(t,0,1,k(t,72.85,73.6),{emo=t<73.6 and "effort" or "peur",regarde=t<73.7 and A(0,6.4,0) or A(.6,3,-5),parle=t>73.6}) F.cam(A(.9,1.5,-5+.2*u)+F.tremble(t,.05),A(0,4.7,1),60,-3) end)
F.plan(74.5,76.45,"AppLeo",function(u,t) lum("rouge",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) l18(t,0,1,1,{emo="peur",regarde=A(-.2,3.5,-4),parle=true}) F.cam(A(-.35,3.5,-3.8+.4*u)+F.tremble(t,.06),A(0,4.9,1),54,2) end)
-- 19 : je compte jusqu'à trois
F.plan(76.45,78.45,"AppLeo",function(u,t) lum("sombre",-1,{nuit=true,expo=.25}) dbL(t) G.ticAppLeo(t) l18(t,0,1,1,{emo="peur",regarde=t<77.4 and A(.2,5,-5) or A(0,0,-1.6),pose={N={t>77.4 and -8 or 0,0,0}}}) F.cam(A(1.5-.2*u,9.6,-4.2)+F.tremble(t,.05),A(.1,3.2,.6),52,6-2*u) end)
F.plan(78.45,80.65,"AppLeo",function(u,t) lum("sombre",-1,{nuit=true,expo=.25}) dbL(t) G.ticAppLeo(t) local i=k(t,78.6,79.3)-k(t,79.7,80.2)*.4 l18(t,0,1,1,{emo="ferme",regarde=A(0,4.6,-5),pose={W={7*i,0,0}}},.0) F.cam(A(.15,4.9,-3.7+.28*u)+F.tremble(t,.06),A(0,4.9,1),48) end)
-- 20 : il lâche
local TL,FIGE=81.95,84.32
F.plan(80.65,82.2,"AppLeo",function(u,t) lum("blanche",-1,{nuit=true}) dbL(t) G.ticAppLeo(t) if t<TL then l18(t,0,1,1,{emo=t<80.95 and "ferme" or "surprise",regarde=A(0,4.7,-5),parle=t>81}) else local v=t-TL G.lampe(tenue(t*.4,CN(A(0,3,1)),1)*CN(0,0,0)+V(0,-6*v*v,-2.2*v)) J(Le,t,"AppLeo",0,1,0,{emo="surprise",regarde=G.lcf.Position,pose={RS={150,0,34},LS={150,0,-34},RE={14},LE={14}}}) end F.cam(A(.3,4.7,-4.6+.2*u)+F.tremble(t,.03),A(0,4.8,1),54) end)
F.plan(82.2,86,"AppLeo",function(u,t0) local t=min(t0,FIGE) local fg=t0>FIGE lum("blanche",-1,{nuit=true,sat=fg and -.45 or 0,expo=fg and .45*exp(-7*(t0-FIGE)) or 0}) dbL(t) G.ticAppLeo(t) local v=max(0,(t-82.2)/(FIGE-82.2)) local y=L(5,1.2,v^1.25) G.lampe(CN(A(-1.35,y,-1.5))*AN(R(-12-16*v),R(14*v),R(-78-14*v))) omL.CFrame=CN(A(0,.1,-1.5)) J(Le,t,"AppLeo",.35,1.5,-4,{emo="surprise",regarde=t<83.3 and G.lcf.Position or G.lcf.Position:Lerp(A(0,3,-5),k(t,83.5,83.9)),parle=t>82.6,pose={RS={L(140,96,v),0,36},LS={L(140,96,v),0,-36},RE={22},LE={22}}}) F.cam(A(.75-.15*v,1.5,-5.6+.35*v)+(fg and V() or F.tremble(t,.02)),A(.05,3,.5),60,-3) end)
end
