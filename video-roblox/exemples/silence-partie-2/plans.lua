-- La règle du silence total, partie 2 : décors et plans (reprend la rue, l'appartement de Léo et la lampe de la partie 1)
return function(F)
local V,CN,AN,C,R=Vector3.new,CFrame.new,CFrame.Angles,Color3.fromRGB,math.rad
local s,max,min,abs,exp=math.sin,math.max,math.min,math.abs,math.exp
local RS=game.ReplicatedStorage local Acteur,X,P_=require(RS.acteurs),require(RS.formes),require(RS.persos)
local G={} _G.G=G local k=F.doux local function L(a,b,x) return a+(b-a)*x end
pcall(function() game:GetService("StarterGui"):SetCoreGuiEnabled(Enum.CoreGuiType.All,false) end)
for _,n in {"Leo","Marc","Robot"} do F.acteurs[n]=Acteur(F.dossier,P_[n]) end
local Le,Ma=F.acteurs.Leo,F.acteurs.Marc
G.O={Rue=V(0,1000,0),AppLeo=V(600,1000,0),AppMarc=V(1200,1000,0)}
local function pt(d) return function(x,y,z) return G.O[d]+V(x,y,z) end end
local Ru,A,M=pt("Rue"),pt("AppLeo"),pt("AppMarc")
local function decor(n) local f=Instance.new("Folder") f.Name=n f.Parent=workspace F.decors[n]=f return f end
local function B(p,sz,cf,col,mat) local b=Instance.new("Part") b.Anchored=true b.CanCollide=false b.CastShadow=false b.Size=sz b.CFrame=cf b.Color=col b.Material=mat and Enum.Material[mat] or Enum.Material.SmoothPlastic b.TopSurface=0 b.BottomSurface=0 b.Parent=p return b end
G.plats=0 local function m(p,sz,cf,col,o,mat) local ok,b=pcall(X.bloc,sz,o) if not ok then G.plats+=1 b=Instance.new("Part") b.Anchored=true b.CanCollide=false b.Size=sz b.Material=Enum.Material.SmoothPlastic end b.CastShadow=false b.CFrame=cf b.Color=col if mat then b.Material=Enum.Material[mat] end b.Parent=p return b end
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
 for _,x in {-8,-4.8,4.8,8} do m(f,V(.28,8.2,.5),CN(P(x,5.5,9.2)),C(58,62,74),{h=0,b=0,c=.06}) end m(f,V(16.4,.35,.9),CN(P(0,1.45,9)),cl,{c=.06})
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
 B(f,V(260,1,160),CN(P(0,-30,100)),C(110,114,126)) for i=1,26 do local x,z,h=-62+(i*37)%124,24+hasard(i,3)*70,20+hasard(i,5)*34 local g=170-hasard(i,7)*50 B(f,V(11,h,11),CN(P(x,h/2-30,z)),C(g,g+3,g+10)) if i%3==0 then B(f,V(.8,.8,.8),CN(P(x,h-29.4,z-4)),C(255,44,54),"Neon") end end
 B(f,V(400,300,1),CN(P(0,0,130)),C(140,146,160)) return f,P end
local al=appart("AppLeo",{mur=C(198,203,213),sol=C(170,175,186),bois=C(226,230,238),plateau=C(240,242,248),fente=-1,chaise={-2,3.4},table={4.5,-1}})
-- chez Léo : cuisine, canapé, tapis, porte, lueur derrière la fente
for i=0,3 do m(al,V(2.1,3,1.6),CN(A(-8.3+i*2.15,1.5,-8)),C(232,236,242),{c=.06,h=.04,b=.04}) B(al,V(.9,.1,.1),CN(A(-8.3+i*2.15,2.6,-7.15)),C(96,100,114)) m(al,V(2.1,2.2,1.1),CN(A(-8.3+i*2.15,7.6,-8.3)),C(210,215,224),{c=.06,h=.04,b=.04}) end m(al,V(8.8,.25,1.9),CN(A(-5.1,3.1,-7.95)),C(76,82,96),{c=.08}) m(al,V(.16,1.2,.16),CN(A(-6.2,3.8,-8.4)),C(190,196,208),{c=.07}) m(al,V(.16,.16,.8),CN(A(-6.2,4.35,-8.1)),C(190,196,208),{c=.07}) ombre(al,CN(A(-5.1,.04,-7.2)),10,2.6,1)
m(al,V(6,1.3,2.6),CN(A(6.4,.85,6.6)),C(92,108,140),{c=.3,h=.2}) m(al,V(6,2,.8),CN(A(6.4,2,7.7)),C(80,96,128),{c=.3,h=.25}) for _,x in {-1,1} do m(al,V(.8,1.9,2.6),CN(A(6.4+x*3,1.1,6.6)),C(80,96,128),{c=.25,h=.25}) end ombre(al,CN(A(6.4,.04,6.3)),8.4,4.6,1)
m(al,V(8,.08,5.4),CN(A(1.2,.03,.6)),C(120,140,176),{h=.03,b=0,c=.5}) m(al,V(7.2,.09,4.6),CN(A(1.2,.035,.6)),C(146,166,200),{h=.03,b=0,c=.4})
G.lueur=B(al,V(.1,7,2.4),CN(A(-11.2,4.6,-1)),C(255,214,130),"Neon") local lu0=G.lueur.CFrame G.raie=B(al,V(3.4,.02,.6),CN(A(-7.9,.09,-1)),C(255,214,130),"Neon") G.raie.Transparency=.6
-- EFFETS partagés (toujours présents) : halo d'apesanteur, onde sonore, cônes de lumière
local fx=Instance.new("Folder") fx.Name="FX" fx.Parent=workspace
local function neon(sz,o,c,tr) local p=m(fx,sz,loin,c,o,"Neon") p.Transparency=tr return p end
local hal={} for j=1,2 do hal[j]={an={},po={}} for i=1,3 do hal[j].an[i]=neon(V(1,.03,1),{h=.01,b=0,c=.5},C(150,230,255),.55) end for i=1,16 do hal[j].po[i]=B(fx,V(.07,.07,.07),loin,C(190,240,255),"Neon") end end
local function halo(j,t,p,y) for i,h in hal[j].an do local u=(t*.5+i/3)%1 local q=1.4+u*4.4 h.Size=V(q,.02,q) h.Transparency=.62+.38*u h.CFrame=CN(p+V(0,.03+i*.004,0)) end for i,b in hal[j].po do local a,u=i*2.4,(t*.16+hasard(i,9))%1 b.CFrame=CN(p+V(math.cos(a)*(.8+hasard(i,3)*2.6),u*(y or 8),s(a)*(.8+hasard(i,3)*2.6))) end end
local ondes={} for i=1,3 do ondes[i]=neon(V(1,1,1),{h=.48,b=.48,c=.5},C(170,236,255),.8) end
local function onde(t,t0,p,r) for i,o in ondes do local u=(t-t0-(i-1)*.1)/.65 if u>0 and u<1 then local q=.5+r*u^.6 o.Size=V(q,q,q) o.Transparency=.88+.12*u o.CFrame=CN(p) else o.CFrame=loin end end end
local cones={} for i=1,4 do cones[i]=neon(V(4,12,4),{h=0,b=0,c=1.99,eh=.06},C(255,50,60),.8) end
local function cone(i,a,b,r,col,tr) local c=cones[i] local d=b-a c.Size=V(r*2,d.Magnitude,r*2) c.Color=col c.Transparency=tr c.CFrame=CFrame.lookAt(a+d/2,b,abs(d.Unit.Y)>.95 and V(0,0,1) or V(0,1,0))*AN(R(90),0,0) end
local fils={} for i=1,10 do fils[i]=B(fx,V(.05,.05,1),loin,C(150,220,255),"Neon") end -- arcs électriques
local function arcs(t,p,r,n) local q=math.floor(t*18) local a=p for i,f in fils do if i<=n then local b=p+V(hasard(i,q)-.5,hasard(i+20,q)-.5,hasard(i+40,q)-.5)*r*2 f.Size=V(.05,.05,(b-a).Magnitude) f.CFrame=CFrame.lookAt(a+(b-a)/2,b+V(.001,.002,0)) a=b else f.CFrame=loin end end end
local etin=eclats(fx,18,C(255,214,120),"Neon",.06) local debris=eclats(fx,16,C(150,158,174),nil,.2)

-- LAMPE
-- LAMPE en métal : pied, tige, abat-jour (origine sous le pied)
local lam={} local function piL(sz,cf,col,o,mat) lam[#lam+1]={m(al,sz,loin,col,o,mat),cf} end piL(V(1.3,.35,1.3),CN(0,.18,0),C(112,118,134),{c=.64,h=.12}) piL(V(.34,1.9,.34),CN(0,1.2,0),C(168,176,194),{c=.16,h=0,b=0}) piL(V(.6,.25,.6),CN(0,.5,0),C(88,94,110),{c=.29}) piL(V(1.7,1.15,1.7),CN(0,2.4,0),C(112,118,134),{c=.82,h=.14,b=.03,eh=.62}) piL(V(1.45,.1,1.45),CN(0,1.83,0),C(255,232,170),{c=.7,h=.02,b=.02},"Neon")
function G.lampe(cf) G.lcf=cf for _,q in lam do q[1].CFrame=cf*q[2] end end G.bar={} for i=1,3 do G.bar[i]=m(al,V(.2,8.2,.2),loin,C(58,62,74),{c=.06,h=0,b=0}) end local lt=CN(A(5.45,1.7,-1)) local omL,omR=X.ombre(al,2.6,2.4,1)

local RB=F.acteurs.Robot
local function oeil(col) for _,p in RB.pieces do if p.Name=="oeil" then p.Color=col end end end
local trap,ond={},{} for _,x in RB.surBuste do local n=RB.pieces[x[1]].Name if n=="trappe" then trap[#trap+1]={x,x[2]} elseif n=="onde" then ond[#ond+1]={x,x[2],RB.pieces[x[1]]} end end
local function trappe(t,o) local g=CN(-.58,.06,-.63) for _,q in trap do q[1][2]=g*AN(0,R(128*o),0)*g:Inverse()*q[2] end for i,q in ond do local h=.12+.62*abs(s(t*13+i*1.9)*s(t*5.1+i))*o q[3].Size=V(.08,h,.03)*1.32 q[1][2]=q[2] end end
local ROU,BLE=C(255,36,46),C(38,112,255)

-- FAÇADE : les deux fenêtres vues de la rue, le vide dessous, le bord du toit dessus
G.O.Facade=V(1800,1000,0) local fa=decor("Facade") local E=pt("Facade")
local mu=C(150,156,172)
for _,q in {{0,-20,60,42.8},{0,12.2,60,5.2}} do B(fa,V(q[3],q[4],2),CN(E(0,q[2],1)),mu) end
for _,q in {{-19,22},{0,3.6},{19,22}} do B(fa,V(q[2],8.2,2),CN(E(q[1],5.5,1)),mu) end
for y=-38,-2,6 do B(fa,V(60,.14,.06),CN(E(0,y,-.02)),C(120,126,142)) end for x=-27,27,9 do if x~=0 then B(fa,V(.14,46,.06),CN(E(x,-8,-.02)),C(120,126,142)) end end
m(fa,V(60,1.2,3.4),CN(E(0,15.1,.6)),C(104,110,128),{c=.1})
for _,x in {-4.9,4.9} do for _,q in {{x,1.3,6.6,.3},{x,9.7,6.6,.3}} do m(fa,V(q[3],q[4],.9),CN(E(q[1],q[2],-.1)),C(58,62,74),{c=.06}) end for k_=-1,1,2 do m(fa,V(.3,8.6,.9),CN(E(x+k_*3.15,5.5,-.1)),C(58,62,74),{c=.06}) end end
-- intérieurs : chez Léo (vide, froid), chez Marc (chaud)
for _,q in {{-4.9,C(198,203,213),C(170,175,186)},{4.9,C(196,172,134),C(142,98,64)}} do local x,c,sol=q[1],q[2],q[3] B(fa,V(9,11,.4),CN(E(x,5.5,9)),c) B(fa,V(9,.3,9),CN(E(x,-.15,5)),sol) B(fa,V(9,.3,9),CN(E(x,11,5)),c) for k_=-1,1,2 do B(fa,V(.3,11,9),CN(E(x+k_*4.5,5.5,5)),c) end end
for _,y in {3,5.6} do m(fa,V(6.6,.2,1.3),CN(E(4.9,y,8)),C(150,96,56),{c=.06}) for i=0,6 do m(fa,V(.62,.9,.62),CN(E(2.3+i*.86,y+.55,8)),({C(214,60,56),C(240,180,60),C(80,150,210)})[i%3+1],{c=.3,h=.05,b=.05}) end end
m(fa,V(2,.3,2),CN(E(4.9,10.6,4.6)),C(255,222,150),{c=.9},"Neon")
local bu=m(fa,V(1,.03,1),loin,C(240,246,255),{h=.01,b=0,c=.5}) bu.Transparency=.6
for i,q in {{6.9,3.2,.3,3},{7.35,3.4,.12,2.6},{2.75,8.3,.26,2.2},{3.1,8.5,.1,1.7}} do local r_=B(fa,V(q[3],q[4],.03),CN(E(q[1],q[2],.05))*AN(0,0,R(-28)),C(235,245,255),"Neon") r_.Transparency=.55 end
B(fa,V(300,1,260),CN(E(0,-41,-60)),C(66,72,92)) for i=-6,6 do B(fa,V(2.4,.1,.35),CN(E(i*7,-40.4,-14)),C(176,182,200)) end for i=-4,4 do m(fa,V(1.4,1.2,1.4),CN(E(i*9+3,-39.4,-7-(i%2)*14)),C(255,44,54),{c=.6,h=.5,b=.1},"Neon") end
for i=1,22 do local x,z,h=-66+(i*41)%132,-34-hasard(i,3)*60,26+hasard(i,5)*34 local g=150-hasard(i,7)*50 B(fa,V(12,h,12),CN(E(x,h/2-40,z)),C(g-10,g-4,g+14)) if i%2==0 then B(fa,V(.2,h*.6,.3),CN(E(x+3,h/2-40,z+6.1)),C(255,44,64),"Neon") end end
B(fa,V(400,300,1),CN(E(0,0,-120)),C(44,52,84)) B(fa,V(500,1,500),CN(E(0,90,0)),C(44,52,84)) B(fa,V(400,300,1),CN(E(0,0,120)),C(44,52,84))
local function antennette(p,cf,h) m(p,V(.22,h,.22),cf*CN(0,h/2,0),C(120,126,142),{h=0,b=0,c=.1}) for i=0,3 do m(p,V(2.6-i*.5,.1,.1),cf*CN(0,h-.4-i*.75,0),C(168,176,194),{c=.04,h=.04,b=.04}) end m(p,V(.34,.34,.34),cf*CN(0,h+.1,0),C(255,44,54),{h=.16,b=.16,c=.17},"Neon") end
antennette(fa,CN(E(1.5,15.7,1.2)),7) antennette(fa,CN(E(-9,15.7,3)),5) antennette(fa,CN(E(9,15.7,4)),6) m(fa,V(4,5,3.6),CN(E(-5,18,5)),C(96,102,120),{c=.15})

-- TOIT
G.O.Toit=V(2400,1000,0) local to=decor("Toit") local K=pt("Toit")
B(to,V(40,2,36),CN(K(0,-1,0)),C(88,94,112)) for i=-4,4 do B(to,V(.06,.02,36),CN(K(i*4.4,.005,0)),C(70,76,94)) B(to,V(40,.02,.06),CN(K(0,.006,i*4)),C(70,76,94)) end
for _,q in {{0,-17.6,40,1},{0,17.6,40,1},{-19.6,0,1,36},{19.6,0,1,36}} do m(to,V(q[3],1.1,q[4]),CN(K(q[1],.55,q[2])),C(112,118,138),{c=.1,h=.1,b=0}) m(to,V(q[3]+.3,.25,q[4]+.3),CN(K(q[1],1.2,q[2])),C(136,142,162),{c=.1,h=.06,b=.06}) end
local function cheminee(x,z,w,h,d) m(to,V(w,h,d),CN(K(x,h/2,z)),C(116,120,138),{c=.14,b=0}) m(to,V(w+.5,.5,d+.5),CN(K(x,h,z)),C(140,146,164),{c=.16}) B(to,V(w*.6,.06,d*.6),CN(K(x,h+.26,z)),C(18,20,28)) for i=0,2 do B(to,V(w*.6,.12,.05),CN(K(x,h*.35+i*.32,z-d/2-.01)),C(60,64,80)) end ombre(to,CN(K(x,.03,z)),w*1.7,d*1.8,1) end
cheminee(-7.2,5,5.2,6.8,3.6) cheminee(9.8,9,4,6.4,4) cheminee(-13.6,11,4,4.4,4) cheminee(13.6,-3,3,3.6,3) cheminee(-13.8,-9,3.4,3.4,3.4)
antennette(to,CN(K(-3.4,0,12)),9) antennette(to,CN(K(14,0,13)),11) antennette(to,CN(K(-16,0,2)),8)
m(to,V(2.6,1.3,1.6),CN(K(7.6,.65,3.6)),C(150,156,172),{c=.1}) m(to,V(.16,.16,7),CN(K(6,.12,8)),C(40,42,52),{c=.07})
-- l'antenne du signal : coffret fixe, mât mobile (origine au pied du mât)
m(to,V(2.2,.4,1.9),CN(K(2.4,.2,3)),C(62,66,80),{c=.1}) m(to,V(1.8,2.9,1.1),CN(K(2.4,1.8,2.9)),C(126,132,150),{c=.1}) m(to,V(1.46,1.9,.1),CN(K(2.4,2.1,2.33)),C(28,30,40),{c=.06,h=.04,b=.04})
local voy={} for i=0,2 do voy[i+1]=m(to,V(.22,.22,.1),CN(K(1.95+i*.45,2.75,2.26)),ROU,{c=.1,h=.03,b=.03},"Neon") end for i=0,3 do B(to,V(.07,1,.05),CN(K(1.98+i*.28,1.9,2.27)),({C(240,180,60),C(80,150,210),C(214,60,56),C(90,190,110)})[i+1]) end
local pan=m(to,V(1.46,1.9,.1),loin,C(150,156,174),{c=.06,h=.04,b=.04}) pan.CFrame=CN(K(4.2,1,2.4))*AN(R(14),0,R(6))
ombre(to,CN(K(2.4,.03,2.9)),4.4,3.6,1)
local ma_={} local function pM(sz,cf,col,o,mat) ma_[#ma_+1]={m(to,sz,loin,col,o,mat),cf} end pM(V(.42,9,.42),CN(0,4.5,0),C(168,176,194),{c=.2,h=0,b=0}) for i=0,4 do pM(V(3.6-i*.5,.14,.14),CN(0,8.6-i*.8,0),C(190,198,214),{c=.06,h=.06,b=.06}) end
for k_=-1,1,2 do pM(V(1.9,.4,1.9),CN(k_*.75,4.9,-.2)*AN(R(-76),0,R(-k_*24)),C(206,212,226),{c=.94,h=.02,b=.02,eb=.45}) pM(V(.16,.7,.16),CN(k_*.8,4.95,-.6)*AN(R(-76),0,R(-k_*24)),ROU,{c=.07,h=.05,b=.05},"Neon") end pM(V(.5,.5,.5),CN(0,9.1,0),ROU,{c=.25,h=.22,b=.1},"Neon")
local mp=CN(K(2.4,3.2,2.9)) function G.mat(cf) G.mcf=cf for _,q in ma_ do q[1].CFrame=cf*q[2] end end
-- ville de nuit autour
B(to,V(700,1,700),CN(K(0,-60,0)),C(50,56,78)) for i=1,44 do local a=i/44*6.283 local d=48+hasard(i,3)*52 local h=34+hasard(i,5)*36 local g=122-hasard(i,7)*44 local x,z=math.cos(a)*d,s(a)*d B(to,V(14,h,14),CN(K(x,h/2-60+14,z)),C(g-14,g-6,g+18)) if i%3==0 then B(to,V(1,1,1),CN(K(x,h-45.4,z)),ROU,"Neon") elseif i%3==1 then B(to,V(math.abs(math.cos(a))*.2+.2,h*.3,.4),CN(K(x*(1-7.3/d),h*.75-46,z*(1-7.3/d))),C(255,44,74),"Neon") end end
for i=0,11 do local a=i/12*6.283 B(to,V(90,260,1),CFrame.lookAt(K(math.cos(a)*150,10,s(a)*150),K(0,10,0)),C(44,52,84)) end
for i=1,60 do local a,y=hasard(i,31)*6.283,24+hasard(i,17)*70 local q=.3+hasard(i,8)*.5 B(to,V(q,q,q),CN(K(math.cos(a)*146,y,s(a)*146)),C(214,226,255),"Neon") end
B(to,V(700,1,700),CN(K(0,118,0)),C(44,52,84))
-- tournevis de Marc
local tv={m(to,V(.2,.55,.2),loin,C(255,150,30),{c=.09}),m(to,V(.08,.7,.08),loin,C(206,212,226),{c=.035,h=0,b=0})} local function tournevis(cf) if not cf then tv[1].CFrame=loin tv[2].CFrame=loin return end tv[1].CFrame=cf tv[2].CFrame=cf*CN(0,.6,0) end

-- RUE de nuit : néons rouges aux murs, ligne de capteurs
for i=-1,10 do for _,x in {-1,1} do local z=i*13+(x>0 and 4 or 0) B(ru,V(.12,.22,9.4),CN(Ru(x*10.5,5.2+(i%2)*2.4,z)),C(255,40,66),"Neon") if i%2==0 then B(ru,V(.12,7,.22),CN(Ru(x*10.5,9,z-5)),C(255,40,66),"Neon") end end end
for i=0,9 do G.cap[#G.cap+1]=capteur(ru,CN(Ru((i%2==0 and 1 or -1)*3.4,0,i*9+6))*AN(0,R(i*50),0),1.6) end

F.avant=function() G.lampe(CN(A(3.4,.8,-2.4))*AN(R(-70),R(50),R(-90))) G.lueur.CFrame=lu0 omL.CFrame=loin for _,h in hal do for _,l in {h.an,h.po} do for _,p in l do p.CFrame=loin end end end for _,o in ondes do o.Color=C(170,236,255) end for _,l in {ondes,cones,fils} do for _,p in l do p.CFrame=loin end end etin(-9,0) debris(-9,0) bu.CFrame=loin G.mat(mp) tournevis() oeil(ROU) trappe(0,0) for _,v in voy do v.Color=ROU end end

-- LUMIÈRES (sens : où regardent les visages)
local SUN={[-1]={14.4,-35},[1]={14.4,62},x={15.9,-12},X={8.1,-12}}
local LUM={blanche={C(142,146,156),2.1,-.1,C(255,255,255),.05,.1},claire={C(134,144,164),2.2,-.06,C(242,248,255),.07,.12},bleue={C(96,112,156),1.7,-.08,C(214,228,255),.12,.12},nuit={C(86,100,146),1.45,-.04,C(210,224,255),.14,.14},alarme={C(150,74,86),1.5,-.06,C(255,206,200),.14,.16},gel={C(96,120,164),1.6,0,C(220,232,255),.14,.16}}
local function lum(n,sens,o) local q,u=LUM[n],SUN[sens or -1] o=o or {} F.studio{amb=o.r and q[1]:Lerp(C(196,64,74),o.r) or q[1],force=q[2],expo=q[3]+(o.expo or 0),teinte=o.r and q[4]:Lerp(C(255,188,182),o.r) or q[4],contraste=q[5],sat=q[6]+(o.sat or 0),heure=u[1],lat=u[2],brume={o.b0 or 30,o.b1 or 170,C(44,52,84):Lerp(C(92,30,48),o.r or 0)}} end
local function tete(a,x,y,z) return (a.tc or CN())*V(x,y,z) end
local function casque(a) return a.hip and a.hip*V(.5,1.95,-.75) end
local function buste(a,x,y,z) return a.hip and a.hip*V(x,y,z) end
local function dbL(t,v) G.dbAppLeo.Text=("%d dB"):format(v or 17+hasard(3,math.floor(t*4))*8) end
local function rues(t,al) for i,c in G.cap do c.l.Text=al and "ALERTE" or ("%d dB"):format(12+hasard(i,math.floor(t*3))*9) local b=al and (t*5)%1<.5 c.d.Color=b and C(255,225,225) or C(255,44,54):Lerp(C(150,20,30),.5+.5*s(t*4+i)) end end
local function pulse(t) return .55+.45*s(t*8.5) end
local function Vol(a,t,d,x,y,z,deg,q) q.nage=q.nage or 1 J(a,t,d,x,z,deg,q,y) end

-- 1 : la lampe touche le sol
local TI=.5
local function lampe1(t) local y=t<TI and .8+9*max(0,TI-t)*(.9-(TI-t)*.3)*.62 or .8+abs(s((t-TI)*9))*.5*exp(-5*(t-TI)) local r=k(t,TI,TI+1.1) G.lampe(CN(A(-1.35-.9*r,y,-1.5-.5*r))*AN(R(-28-70*r),R(28+16*r),R(-90))) omL.CFrame=CN(A(-.6-.9*r,.1,-1.5-.5*r)) end
F.plan(0,1.36,"AppLeo",function(u,t) lum("blanche",-1,{expo=.5*exp(-10*abs(t-TI-.03))}) dbL(t,t>TI and 96 or nil) G.ticAppLeo(t) lampe1(t) debris(t,TI,A(-1.5,.4,-1.8),V(0,1,-.6),1.7,.9) onde(t,TI,A(-1.4,.6,-1.6),13)
 J(Le,t,"AppLeo",.35,1.5,-4,{emo=t<TI+.12 and "surprise" or "ferme",regarde=G.lcf.Position,pose=t<TI+.1 and {RS={96,0,36},LS={96,0,-36},RE={22},LE={22}} or {RS={64,0,-12},RE={112},LS={64,0,12},LE={112},W={-8,0,0}}}) F.cam(A(.75-.2*u,1.4,-6+.4*u)+F.tremble(t,secoue(t,TI,.5)),A(-.35,2.5,.5),60,-3) end)
F.plan(1.36,3.88,"AppLeo",function(u,t) lum("blanche",-1,{expo=.1*k(t,2.7,3)}) dbL(t,t<2.4 and 71 or 58) G.ticAppLeo(t) lampe1(t) omL.CFrame=CN(A(-1.5,.1,-2)) local y=L(0,.62,k(t,2.35,3.2))+.05*s(t*4)*k(t,2.6,3) if t>2.2 then halo(1,t,A(.35,0,1.5),6) end
 J(Le,t,"AppLeo",.35,1.5,-4,{nage=.5,emo=t<2.3 and "ferme" or "surprise",regarde=t<3.3 and A(.35,0,-.3) or A(.8,4.6,-6),parle=t>2.85,pose=t<2.4 and {RS={64,0,-12},RE={112},LS={64,0,12},LE={112},W={-8,0,0}} or {RS={22,0,56},RE={22},LS={22,0,-56},LE={22}}},y) F.cam(A(1.1-.2*u,3.2+.3*u,-7.6+.3*u)+F.tremble(t,.03+secoue(t,2.4,.12)),A(.15,2.85+.3*y,1),57,-1) end)
-- 2 : il explore
F.plan(3.88,5.95,"AppLeo",function(u,t) lum("claire",-1) dbL(t,44) G.ticAppLeo(t) halo(1,t,A(.3,0,1.2),7) local g=k(t,4.75,5.6) local y=.7+.1*s(t*3.4) Vol(Le,t,"AppLeo",.3,y,1.2,-6,{emo="joie",regarde=t<5.3 and A(.3,0,-.6) or A(1,4.8,-6),parle=true,incline={0,5*s(t*2.1)},pose={RS={18,0,62+6*s(t*3)},LS={18,0,-62-6*s(t*3)},RE={18},LE={18}}}) F.cam(A(1.5-.6*g,L(.75,4.6,g),L(-3.6,-6.4,g)),A(.25,L(1.05,4.1,g),1.2),L(50,54,g),-2+2*g) end)
F.plan(5.95,7.25,"AppLeo",function(u,t) lum("claire",1) dbL(t,46) G.ticAppLeo(t) local z=1.2+1.5*u Vol(Le,t,"AppLeo",.2,1.2+.15*s(t*3),z,180,{emo="joie",regarde=A(-.6+1.4*u,6,12),parle=true,incline={-20,7*s(t*2.6)},pose={RS={60+34*s(t*5),0,52},LS={60-34*s(t*5),0,-52},RE={18},LE={18}}}) F.cam(A(-.7,5.4,z+6-.5*u),A(.1,5,z),52,3-2*u) end)
F.plan(7.25,8.86,"AppLeo",function(u,t) lum("claire",-1,{b0=40}) dbL(t,46) G.ticAppLeo(t) local z=-1+3.4*u local b=t*5.2 halo(1,t,A(.2,0,z),7) Vol(Le,t,"AppLeo",.2,1.5+.5*u+.15*s(t*3),z,180,{nage=1.6,emo="joie",regarde=A(.4,6,14),incline={-52+6*s(b),8*s(t*2.4)},pose={RS={120-50*s(b),0,36+30*s(b)},LS={120-50*s(b),0,-36-30*s(b)},RE={20},LE={20}}}) F.cam(A(1.3-.5*u,6.6,z-6.6),A(.2,4.7,z+2),58,-3+4*u) end)
-- 3 : il tape dans ses mains
local function mains(a,e) return buste(a,e,1.15,-1.4),buste(a,-e,1.15,-1.4) end
F.plan(8.86,10.56,"AppLeo",function(u,t) lum("claire",-1) dbL(t) G.ticAppLeo(t) local q={emo=t<9.7 and "neutre" or "malaise",regarde=t<9.5 and A(.8,5.8,-6) or tete(Le,0,-1.3,-1.4),parle=true} if t>9.45 then q.mainD,q.mainG=mains(Le,.62) else q.pose={RS={128,0,10},RE={34},LS={14,0,-30},LE={24}} end Vol(Le,t,"AppLeo",0,.9+.1*s(t*3),1,-6,q) F.cam(A(.5-.2*u,5.3,-4.6+.3*u),A(0,4.95,1),50,-1) end)
local TC=10.76
F.plan(10.56,13.56,"AppLeo",function(u,t) local f=exp(-9*abs(t-TC-.02)) lum("claire",-1,{expo=1*f}) dbL(t,t>TC and t<12.4 and 97 or nil) G.ticAppLeo(t) local y=.9+4.3*k(t,TC+.02,12.7)+.12*s(t*3) halo(1,t,A(0,0,1),10) onde(t,TC,A(0,4.6,-.2),17) local q={emo=t<TC+.1 and "effort" or t<13 and "surprise" or "joie",regarde=t<TC+.2 and A(0,3.4,-2) or t<12.2 and A(.4,11,-2) or tete(Le,0,-1.1,-1.3),parle=t>11.85,incline={0,5*s(t*2)},pose=t>TC+.45 and (t<12.2 and {RS={30,0,70},LS={30,0,-70},RE={14},LE={14}} or {RS={62,0,8},LS={62,0,-8},RE={72},LE={72}}) or nil} if t<TC+.45 then q.mainD,q.mainG=mains(Le,L(.62,.2,k(t,TC-.14,TC))+.5*k(t,TC+.1,TC+.4)) end Vol(Le,t,"AppLeo",0,y,1,-6,q) F.cam(A(1-.4*u*.5,1.1,-6.4)+F.tremble(t,.02+secoue(t,TC,.3)),A(0,4.4+.72*(y-.9),1),62,-3) end)
-- 4 : le son, c'est la clé
F.plan(13.56,14.45,"AppLeo",function(u,t) lum("claire",-1) dbL(t) G.ticAppLeo(t) Vol(Le,t,"AppLeo",0,3.6+.08*s(t*3),1,0,{emo="confiance",regarde=A(.3,8.4,-6),parle=true,mainD=casque(Le),pose={N={4*s(t*8),0,0},LS={10,0,-30},LE={20}}}) F.cam(A(.25,8.5,-3.2+.2*u),A(0,8.15,1),48) end)
F.plan(14.45,16.42,"AppLeo",function(u,t) lum("claire",-1) local c1,c2=14.72,15.2 local fr=(t>c1 and exp(-5*(t-c1)) or 0)+(t>c2 and exp(-5*(t-c2)) or 0) dbL(t,math.floor(24+62*min(1,fr))) G.ticAppLeo(t) halo(1,t,A(0,0,1),10) onde(t,t<c2 and c1 or c2,A(0,6.4,-.2),11) local y=1.3+1.3*k(t,c1,c1+.4)+1.5*k(t,c2,c2+.4)-2.2*k(t,15.65,16.5) local q={emo=t<15.5 and "confiance" or "neutre",regarde=t<15.5 and A(.6,9,-6) or A(.4,1,-4),parle=t<15.6,pose={N={t>15.6 and 8*s(t*9) or 0,0,0},RS={24,0,48},LS={24,0,-48},RE={18},LE={18}}} if t<15.5 then local e=.2+.45*abs(s((t-c1)/(c2-c1)*3.14)) q.mainD,q.mainG=mains(Le,e) end Vol(Le,t,"AppLeo",0,y,1,4,q) F.cam(A(-1,4.6,-7.8+.3*u),A(0,4.4+.6*y-.6,1),56,1) end)
-- 5 : la fenêtre
F.plan(16.42,17.72,"AppLeo",function(u,t) lum("bleue",-1) dbL(t) G.ticAppLeo(t) local g=k(t,17.15,17.7) Vol(Le,t,"AppLeo",-.2,.9+.08*s(t*3),2,-8-70*g,{emo=t<16.8 and "neutre" or "confiance",regarde=t<17 and A(.3,5.4,-6) or A(-6,6,8),parle=true,mainD=t<17.2 and casque(Le) or nil,pose={LS={10,0,-26},LE={24}}}) F.cam(A(.3,5.6,-2.9+.25*u),A(-.2,5.3,2),48,-1) end)
F.plan(17.72,19.5,"AppLeo",function(u,t) lum("bleue",-1,{b0=40,b1=190}) dbL(t) G.ticAppLeo(t) local w=max(0,u) local z=2.6+2*w+2.6*w*w Vol(Le,t,"AppLeo",0,1.1+1*k(t,17.7,18.7),z,180,{nage=1.4,emo="confiance",regarde=A(2,7,30),parle=true,incline={L(-18,-66,k(t,17.7,18.8)),5*s(t*2)},pose={RS={150,0,14},LS={150-90*k(t,18.6,19.2),0,-24},RE={12},LE={12}}}) F.cam(A(1.5-.3*u,5.6,-4.6+1.9*u),A(.1,5.1,9),58,-2+2*u) end)
-- 6 : Marc colle son visage à la vitre
local function vitreM(a,w,q) q.mainD=q.mainD or a and E(4.6+1.35,5.3,.3) or nil q.mainG=q.mainG or a and E(4.6-1.35,5.3,.3) or nil return q end
F.plan(19.5,21.4,"Facade",function(u,t) lum("bleue",-1,{b0=50,b1=200}) local z=L(4.6,.92,k(t,19.5,20.15)) J(Ma,t,"Facade",4.6,z,0,vitreM(t>19.95,1,{emo="surprise",regarde=E(1.6,5.2,-5),pose={W={-6,0,0},N={-4,0,0}}})) Vol(Le,t,"Facade",1.25,.3+.16*s(t*2.6),-4.6,198,{emo="surprise",regarde=E(4.6,4.8,1),parle=true,incline={-6,5*s(t*1.9)},pose={RS={24,0,44},LS={24,0,-44},RE={24},LE={24}}}) F.cam(E(1.4+.9*u,6.3,-11.6+.3*u)+F.tremble(t,secoue(t,20.12,.12)),E(2.75,4.5,0),56,-2+u) end)
F.plan(21.4,22.94,"Facade",function(u,t) lum("bleue",-1) J(Ma,t,"Facade",4.6,.82,0,vitreM(true,1,{emo="surprise",regarde=t<22.2 and E(4.2,4.9,-5) or E(3.6,2.4,-5),pose={W={-7,0,0},N={-3,0,5*s(t*3)}}})) local b=.5+.35*s(t*4.2) bu.Size=V(1.2*b+.3,.02,.8*b+.2) bu.CFrame=CN(E(4.6,3.95,.05))*AN(R(90),0,0) F.cam(E(4.1+.2*u,4.9,-3.5+.3*u),E(4.6,4.55,1),50,2) end)
-- 7 : il montre le toit
F.plan(22.94,24.68,"Facade",function(u,t) lum("bleue",-1) local p=.5+.5*s(t*10) J(Ma,t,"Facade",4.6,1.5,-4,{jambe=-1,emo="peur",regarde=t<23.6 and E(3,5,-6) or t<24.05 and E(9,5,-4) or t<24.35 and E(0,4,-4) or E(4.6,10,-3),parle=false,pose={RS={166,0,8},RE={22*p},LS={30,0,-34},LE={60},N={t>24.3 and 10 or 0,0,0}}}) F.cam(E(3.7+.2*u,3.5,-6.6+.3*u),E(4.7,5.2,1.4),58,-2) end)
F.plan(24.68,25.68,"Facade",function(u,t) lum("bleue",-1,{b0=60,b1=240}) Vol(Le,t,"Facade",.4,1+.5*u,-4.6,176,{emo="surprise",regarde=E(1.4,19,1),incline={10,4},pose={RS={20,0,54},LS={20,0,-54},RE={20},LE={20}}}) J(Ma,t,"Facade",4.9,1.5,0,{emo="peur",regarde=E(4,12,-3),pose={RS={166,0,8},RE={20}}}) F.cam(E(-1+.2*u,-.6,-11),E(1.2,10.4,0),66,3) end)
-- 8 : au-dessus du vide
F.plan(25.68,27.52,"Facade",function(u,t) lum("nuit",-1,{b0=60,b1=200}) local w=max(0,u) local z=-1-3*w-1.3*w*w Vol(Le,t,"Facade",-4.6-.6*w,.9+1.1*w,z,14,{nage=1.5,emo="confiance",regarde=E(-5,-10,-14),parle=true,incline={L(-12,-62,k(t,25.6,26.7)),6*s(t*2)},pose={RS={130,0,40},LS={130,0,-40},RE={14},LE={14}}}) F.cam(E(-3.2,12.4+.6*u,-9.6-1.2*u)+F.tremble(t,.05),E(-4.6,0,z-.8),62,8-3*u) end)
F.plan(27.52,29.8,"Rue",function(u,t) lum("nuit",-1,{b0=40,b1=150}) rues(t) local z=14+3.2*u Vol(Le,t,"Rue",-.2+.5*s(t*1.1),15+.2*s(t*2),z,180,{nage=1.4,emo=t<28.6 and "confiance" or "malaise",regarde=Ru(0,0,z+3),parle=t>27.6,incline={-66,10*s(t*1.3)},pose={RS={84+12*s(t*3),0,72},LS={84-12*s(t*3),0,-72},RE={12},LE={12}}}) F.cam(Ru(1.4-.4*u,26,z-5.5)+F.tremble(t,.06),Ru(0,8,z+3.2),60,-10+5*u) end)
-- 9 : la ville dort
F.plan(29.8,31.5,"Rue",function(u,t) lum("nuit",-1,{b0=40,b1=170}) rues(t) local z=22-5*u Vol(Le,t,"Rue",-.3,8.6,z,0,{nage=.3,emo="malaise",regarde=Ru(.6,1.6,4),incline={-40,3},pose={RS={34,0,40},LS={34,0,-40},RE={18},LE={18}}}) F.cam(Ru(.6-.3*u,1.5,-8.6+.4*u),Ru(-.2,5.6,8),66,-2) end)
F.plan(31.5,33.38,"Rue",function(u,t) lum("nuit",-1,{b0=40,b1=170,r=.22+.12*s(t*5)}) rues(t) local z=14-1.6*u Vol(Le,t,"Rue",0,7.2,z,0,{nage=.15,emo=t<32.5 and "malaise" or "peur",regarde=t<32.4 and Ru(4,7,z-9) or Ru(-5,6,z-9),incline={-8,0},pose={RS={52,0,-6},LS={52,0,6},RE={92},LE={92}}}) F.cam(Ru(1.1,12.6-.2*u,z-6.4),Ru(.05,10.7,z),56,3) end)
-- 10 : le toit
local Rx,Rz=2.4,2.2
local function marcT(t,q,x,z,deg) J(Ma,t,"Toit",x or 3.7,z or .7,deg or 20,q) end
F.plan(33.38,35.0,"Toit",function(u,t) lum("nuit",-1) for i,v in voy do v.Color=(t*3+i)%2<1 and ROU or C(120,20,30) end local y=5.2*(1-k(t,33.2,34.5)) Vol(Le,t,"Toit",-.9+.5*k(t,33.2,34.4),y,.6,-14,{emo="confiance",regarde=K(3.4,4.4,.4),parle=true,incline={-14*min(1,y),0},pose=t<34.6 and {RS={40,0,66},LS={40,0,-66},RE={16},LE={16}} or nil}) if y>.2 then halo(1,t,K(-.4,0,.6),5) end marcT(t,{emo=t<34.1 and "peur" or "joie",regarde=K(-1.6,4.6+y*.8,.2),jambe=t<34 and 1 or nil,mainD=K(2.75,2.9,1.9),pose={LS={20,0,-20},LE={50}}},3.6,.5,32) tournevis(CN(K(2.75,2.9,1.95))*AN(R(-90),0,0)) F.cam(K(1+.3*u,4.2,-11.8+.6*u),K(1.65,3.9,1),58,-1) end)
F.plan(35.0,36.95,"Toit",function(u,t) lum("nuit",-1) for i,v in voy do v.Color=(t*5+i)%2<1 and ROU or C(120,20,30) end local tr=t*9 local p=K(2.72,2.75,1.75) marcT(t,{emo=t<36 and "confiance" or "malaise",regarde=t<36.1 and p or K(1,5,-5),mainD=p+V(.03*s(tr),0,-.2),mainG=K(3.3,2.2,2)},3.8,.3,34) tournevis(CN(p)*AN(R(-90),tr,0)) etin(t%.6,0,K(2.6,2.7,2.1),V(-.2,.3,-1),2,.5) J(Le,t,"Toit",-.1,3.5,-64,{emo="neutre",regarde=p,mainD=t>35.6 and casque(Le) or nil}) F.cam(K(1.3+.3*u,4.8,-6+.3*u),K(2.75,3.75,1.2),55,2) end)
-- 11 : le signal
local function signal(t) local h=K(2.4,10.6,2.9) for i,o in ondes do local v=(t*.8+i/3)%1 local q=1.6+7*v o.Color=C(255,70,86) o.Size=V(q,.1,q) o.Transparency=.7+.3*v o.CFrame=CN(h-V(0,7.4*v,0)) end end
F.plan(36.95,38.6,"Toit",function(u,t) lum("nuit",-1) signal(t) marcT(t,{emo="confiance",regarde=t<37.3 and K(0,4.8,-5) or K(2.4,9,2),pose={RS={150+8*s(t*9),0,24},RE={10},LS={20,0,-24},LE={40}}},4.2,.4,14) J(Le,t,"Toit",-.4,.8,-24,{emo="surprise",regarde=t<37.5 and K(4,4.6,.4) or K(2.4,10,2.6),pose={N={t>37.5 and 8 or 0,0,0}}}) F.cam(K(1.3,1.7,-12.4+.5*u),K(2,5.4,1.6),62,-2) end)
F.plan(38.6,40.1,"Toit",function(u,t) lum("nuit",-1) local ba=.5+.5*s(t*11) marcT(t,{emo="colère",regarde=K(1.6,4.6,-5),pose=t<39.35 and {RS={74,0,-18+26*ba},RE={64},LS={74,0,18-26*ba},LE={64},N={0,14*s(t*13),0}} or {RS={56-26*ba,0,10},RE={44},LS={56-26*ba,0,-10},LE={44},N={-12,0,0}}},2.6,.2,4) F.cam(K(2.1+.2*u,4.8,-5.4+.25*u),K(2.6,4.05,.4),52,1) end)
-- 12 : ils tirent sur l'antenne
local CASSE=43.75
local function tire(t) local e=3*s(t*5.4)+10*k(t,40.2,43.4) local ch=max(0,t-CASSE) local a=e+min(78,150*ch*ch*1.6+20*ch) G.mat(mp*AN(R(-a*.35),0,R(-a))) return a end
local function duo(t,e1,e2,r1,r2) local a=tire(t) local g=1-k(t,CASSE,CASSE+.12) local p1,p2=(G.mcf*CN(0,.95,-.25)).Position,(G.mcf*CN(0,.3,-.25)).Position local ef=s(t*5.4)
 J(Ma,t,"Toit",.3+.1*ef,.5,-40,{emo=e2,regarde=r2,mainD=g>.5 and p1 or nil,mainG=g>.5 and p2 or nil,pose={W={g>.5 and -10-4*ef or 10,0,0},RS={34,0,56},LS={34,0,-56}}}) J(Le,t,"Toit",4.7+.1*ef,.4,34,{emo=e1,regarde=r1,mainD=g>.5 and p2+V(.1,.4,-.1) or nil,mainG=g>.5 and p1+V(-.1,.3,-.1) or nil,pose={W={g>.5 and 12+4*ef or 18,0,-6},RS={34,0,56},LS={34,0,-56}}}) end
F.plan(40.1,41.68,"Toit",function(u,t) lum("nuit",-1) duo(t,"effort","effort",K(2.6,5,2),K(2.6,5,2)) etin(t%.5,0,K(2.4,3.3,2.7),V(0,.8,-.6),2,.45) arcs(t,K(2.4,3.2,2.5),.6,s(t*7)>.2 and 6 or 0) F.cam(K(2.2+.3*u,3.2,-10.6+.4*u)+F.tremble(t,.04),K(2.5,4.5,1),60,-3) end)
F.plan(41.68,44.02,"Toit",function(u,t) lum("nuit",-1,{expo=t>CASSE and .4*exp(-8*(t-CASSE)) or 0}) duo(t,t<CASSE and "peur" or "surprise",t<CASSE and "peur" or "surprise",t<42.5 and K(7,5,-6) or t<43.1 and K(-2,5,-7) or K(3,6,0),t<42.2 and K(-5,5,-3) or t<42.9 and K(5,4.5,-8) or K(3,6,0)) arcs(t,K(2.4,3.3,2.5),t>CASSE and 1.6 or .7,t>CASSE and 10 or 5) etin(t,CASSE,K(2.4,3.4,2.7),V(0,1,-.5),3.4,.8) F.cam(K(2.8-.2*u,5,-10.2+.3*u)+F.tremble(t,.04+secoue(t,CASSE,.25)),K(2.5,4.3,1),56,2) end)
-- 13 : l'alarme
local function gyro(t,k_) local a=t*3.4 for i=0,1 do local b=a+i*3.1416 cone(i+1,K(13.6,5.2,-3),K(13.6,5.2,-3)+V(math.cos(b),-.12,s(b))*34,4.2,C(255,46,56),.86+.1*(1-(k_ or 1))) end end
local function couche() G.mat(CN(K(3.2,.6,3.5))*AN(0,R(-6),0)*AN(0,0,R(-80))) end
local function couple(t,e1,e2,r1,r2,x,z,o) o=o or {} J(Le,t,"Toit",x or 1.6,z or .4,o.d1 or 0,{emo=e1,regarde=r1,parle=o.p,pose=o.b1,mainD=o.mD}) J(Ma,t,"Toit",(x or 1.6)+(o.e or 3.5),(z or .4)+(o.dz or .9),o.d2 or 6,{emo=e2,regarde=r2,jambe=-1,pose=o.b2,mainD=o.mD2,mainG=o.mG2}) end
F.plan(44.02,45.42,"Toit",function(u,t) local h=44.32 lum("nuit",-1,{r=.35*k(t,44.5,45.2)*pulse(t)}) G.mat(CN(K(3.2,.6,3.5))*AN(0,R(-6),0)*AN(0,0,R(-80+max(0,h-t)*70))) debris(t,h,K(6.5,1,3),V(0,1,-.4),2,.9) local sa=.6*s(math.clamp((t-h-.06)/.3,0,1)*3.14) local b={RS={30,0,56},LS={30,0,-56},RE={40},LE={40}} local r=t<44.75 and K(7,1,3) or K(3,.5,-6) J(Le,t,"Toit",.6,-.6,0,{emo="surprise",regarde=r,pose=t>h and {RS={26,0,16},LS={30,0,-56},RE={50},LE={40}} or nil},sa) J(Ma,t,"Toit",4.2,0,4,{emo="peur",regarde=r,pose=t>h+.06 and b or nil,jambe=-1},sa*.8) F.cam(K(2.4,3.4,-11.4+.5*u)+F.tremble(t,.03+secoue(t,h,.55)),K(2.5,3.6,0),58,-2) end)
F.plan(45.42,46.95,"Toit",function(u,t) lum("alarme",-1,{r=.75*pulse(t),expo=.12*pulse(t)}) couche() gyro(t) couple(t,"peur","peur",t<46.2 and K(8,6,-5) or K(-6,3,-8),t<46 and K(10,6,-3) or K(0,2,-9),-.6,-.4,{b1={RS={50,0,40},LS={50,0,-40},RE={60},LE={60}}}) F.cam(K(-5+.6*u,8.6,-15.5)+F.tremble(t,.12),K(1.2,3.2,1),62,5-2*u) end)
F.plan(46.95,48.5,"Rue",function(u,t) lum("alarme",-1,{r=.9*pulse(t),b0=30,b1=150}) rues(t,true) for i=1,2 do local b=t*3+i*3.14 cone(i,Ru(0,19,30),Ru(0,19,30)+V(math.cos(b)*14,-17,s(b)*20),4,C(255,46,56),.86) end F.cam(Ru(2.2-.5*u,3.6+.5*u,-9+1.1*u)+F.tremble(t,.14),Ru(-.8,5.4,10),62,-4+2*u) end)
-- 14 : le robot
F.plan(48.5,50.2,"Toit",function(u,t) couche() lum("alarme",-1,{r=.6*pulse(t)}) gyro(t,.6) local re=k(t,49.6,50.1) couple(t,t<49.1 and "malaise" or "peur","peur",t<49.4 and K(4.6,4.6,-2) or K(.5,5,-14),t<49.2 and K(1,4.6,-3) or K(1,5,-14),.6,-.6+1.4*re,{p=t<49.9,e=3.3,dz=1,b1=t<49.6 and {RS={8,0,10},RE={24},LS={44,0,-20},LE={92}} or {RS={14,0,16},LS={40,0,-58},RE={40},LE={34},W={10,0,0}}}) F.cam(K(1.7,4.9,-8.4+.4*u)+F.tremble(t,.06),K(2.1,4.3,.4),56,2) end)
local function robot(t,x,y,z,deg,q) q=q or {} q.regarde=q.regarde or nil q.pose=q.pose or {} q.pose.RS=q.pose.RS or {8,0,14} q.pose.LS=q.pose.LS or {8,0,-14} q.pose.N=q.pose.N or {0,46*s(t*2.1),0} J(RB,t,"Toit",x,z,deg,q,y) end
local function yeux(o) return tete(RB,0,.03,-1.1) end
F.plan(50.2,52.95,"Toit",function(u,t) couche() lum("alarme",1,{r=.45*pulse(t),expo=.5*exp(-9*abs(t-50.45)),b0=40,b1=220}) gyro(t,.5) local y=t<51.35 and L(-7,2.4,k(t,50.1,51.05)) or max(0,2.4-14*(t-51.35)^2) local z=L(-19.6,-13.6,k(t,50.9,51.75)) robot(t,.2,y,z,180,{pose={RS={14,0,y>.2 and 34 or 14},LS={14,0,y>.2 and -34 or -14},RE={30},LE={30},N={y>.2 and -6 or 0,t<51.9 and 0 or 52*s((t-51.9)*4),0}}}) debris(t,51.76,K(.2,.2,-12.6),V(0,.6,1),2.4,.9) if y>.1 and y>-2 then cone(3,K(.2,y+.2,z),K(.2,y-4,z),1.6,BLE,.7) end if t>51.95 then local d=tete(RB,0,-.45,-12) cone(4,yeux(),d,2.6,ROU,.8) end F.cam(K(1.8-.3*u,1.3,-3.4-.5*u)+F.tremble(t,.05+secoue(t,51.76,.5)),K(.3,4.6,-13),60,-3) end)
-- 15 : il cherche des rebelles
F.plan(52.95,54.85,"Toit",function(u,t) couche() lum("alarme",1,{r=.5*pulse(t)}) gyro(t,.4) local a=t<54 and 60*s((t-52.6)*2.2) or L(60*s(1.4*2.2),-14,k(t,54,54.25)) robot(t,0,0,-10,180,{pose={N={0,a,0}}}) if t>54.25 then for _,p in RB.pieces do if p.Name=="oeil" then p.Color=(t*9)%1<.5 and C(255,160,160) or ROU end end end F.cam(K(.8-.2*u,6.5,-4.6-.3*u),K(0,5.75,-10),48,2) end)
F.plan(54.85,56.5,"Toit",function(u,t) couche() lum("alarme",-1,{r=.6*pulse(t)}) gyro(t,.5) cone(4,K(-1.5,6,-9),K(1.4,2.6,2),2.2,ROU,.94) local g=k(t,55,55.75) J(Le,t,"Toit",.6,-.2,0,{emo="peur",regarde=K(0,5.8,-10),pose={RS={10,0,12},LS={20,0,-50},RE={34},LE={24},W={6,0,0}}}) local mx=L(4.6,3.1,g) J(Ma,t,"Toit",mx,L(.2,1.5,g),L(60,8,g),{emo="peur",regarde=K(0,5.8,-10),jambe=-1,mainG=g>.7 and buste(Le,.95,1.75,.2) or nil,mainD=g>.7 and buste(Le,1.2,1.2,.5) or nil,pose={N={-6,0,-10*g},W={-8,0,0}}}) F.cam(K(1.9-.1*u,4.9,-7.6+.4*u)+F.tremble(t,.05),K(1.75,4.15,.6),54,-2) end)
-- 16 : derrière la cheminée
F.plan(56.5,58.15,"Toit",function(u,t) couche() lum("alarme",-1,{r=.5*pulse(t)}) gyro(t,.4) local g=k(t,56.45,57.75) local x,z=L(1.2,-6.1,g),L(-.6,8.6,g) J(Le,t,"Toit",x-1.4*(1-k(t,57.3,57.9)),z,L(66,120,k(t,56.6,57.4)),{emo="surprise",regarde=K(-8,4,9),pose={RS={60,0,30},LS={60,0,-30},RE={40},LE={40},W={8,0,0}}}) J(Ma,t,"Toit",x+2,z-1,L(70,120,k(t,56.6,57.4)),{emo="peur",regarde=K(-6,4.4,8),mainD=buste(Le,.5,1.6,.7),mainG=buste(Le,-.5,1.6,.7),pose={W={-12,0,0}}}) F.cam(K(-.6-1.2*u,5.6,-9+2*u)+F.tremble(t,.12),K(L(.6,-3.4,g),3.6,4),62,4) end)
local function cache(t,q1,q2) q1.emo=q1.emo or "peur" q2.emo=q2.emo or "peur" J(Le,t,"Toit",-8.5,7.7,174,q1) J(Ma,t,"Toit",-5.8,8,188,q2) end
-- la caméra se place entre la cheminée et eux : le bloc reste au premier plan, coupé
F.plan(58.15,60.86,"Toit",function(u,t) couche() lum("alarme",1,{r=.25+.25*pulse(t),expo=-.04}) local cr=t>58.9 cache(t,{emo=t<59.5 and "peur" or "ferme",regarde=t<58.9 and K(-5.4,4.6,9) or K(-8,4,14),mainD=cr and tete(Le,.12,-.66,-.95) or nil,mainG=cr and tete(Le,-.14,-.74,-.95) or nil,pose={W={4*k(t,58.9,59.3),0,0}}},{jambe=-1,regarde=t<59.2 and K(-8.4,4.6,9) or K(-2,5,13),mainG=t>58.4 and t<59.3 and tete(Ma,-.05,-.55,-1.05) or nil,pose={RS={12,0,10},RE={40},LS={44,0,8},LE={104}}}) F.cam(K(-6.5,5.1,16.6-.5*u)+F.tremble(t,.03),K(-7.15,4.35,7.8),58,-1) end)
-- 17 : il s'arrête
F.plan(60.86,62.35,"Toit",function(u,t) couche() lum("alarme",1,{r=.3*pulse(t)}) local z=L(-10,-5.4,math.clamp((t-59.9)/1.7,0,1)) robot(t,-1.6,0,z,196,{pose={N={0,t<61.55 and 40*s(t*3) or 0,0}}}) local d=tete(RB,0,-.9,-12) cone(4,yeux(),d,2,ROU,.84) F.cam(K(-.2,1.1,1.8)+F.tremble(t,.02+secoue(t,61.6,.3)),K(-1.4,3.7,-6),60,3) end)
F.plan(62.35,63.75,"Toit",function(u,t) couche() lum("alarme",1,{r=.3*pulse(t)}) local a=L(-72,10,k(t,62.5,63.05)) robot(t,-1.6,0,-5.4,186,{pose={N={0,a,0}}}) if t>63.1 then oeil((t*7)%1<.5 and C(255,190,190) or ROU) end F.cam(K(-2.6+.1*u,6.2,-.9-.35*u),K(-1.6,5.8,-5.4),46,-2) end)
F.plan(63.75,65.42,"Toit",function(u,t) couche() local b=k(t,63.8,64.6) lum("alarme",1,{r=.3+.5*b,expo=.06*b}) robot(t,-1.2,0,-4.4,L(190,160,b),{pose={N={0,0,0}}}) cone(4,yeux(),K(L(1.5,-4.4,b),4.6,9.5),2.4,ROU,.86) local tr=V(s(t*34)*.05,0,0) J(Le,t,"Toit",-8.5,7.7,174,{emo=t<64.3 and "ferme" or "surprise",regarde=K(-3,5.4,9),mainD=tete(Le,.1,-.7,-.95),pose={LS={30,0,-20},LE={70}}}) J(Ma,t,"Toit",-5.8+tr.X,8,188,{emo="peur",regarde=K(-1,5.4,9),jambe=-1,pose={RS={30,0,-12},RE={104},LS={30,0,12},LE={104},N={-8,6*s(t*30),0}}}) F.cam(K(-6.7-.1*u,5.2,16.9)+F.tremble(t,.04),K(-6.75,4.4,7.8),58,1) end)
-- 18 : la lumière bleue
F.plan(65.42,66.5,"Toit",function(u,t) couche() local g=k(t,65.9,66.3) lum("alarme",1,{r=.3*(1-g)}) oeil(ROU:Lerp(BLE,g)) robot(t,-1.6,0,-5.4,180,{pose={N={0,0,0},RS={L(10,92,k(t,65.5,66)),0,4},RE={8}}}) if g>.1 then local p=RB.tc and (RB.tc*CN(0,0,-1.2)).Position or K(0,5,-6) ondes[1].Color=BLE ondes[1].Size=V(1,1,1)*(.3+.75*g+.1*s(t*30)) ondes[1].Transparency=.6 ondes[1].CFrame=CN(p) arcs(t,p,.8*g,8) end F.cam(K(-2.5,5.2,1.6-.5*u)+F.tremble(t,.04*g),K(-1.6,5.2,-5.4),50,-2) end)
-- corps bloqués en l'air : le temps du personnage s'arrête
local HX,HZ=-1,1.6
local function bloques(t,t0,e1,e2,r1,r2) local g=k(t,t0,t0+.9) local y=3.6*g+.1*s(t*1.6)*g local v=min(t,t0+.75)+(t-t0>.75 and .06*(t-t0-.75) or 0) local w=1.5*s(t*.9)*g
 J(Le,t,"Toit",HX-2,HZ,-6+w,{emo=e1,regarde=r1,nage=0,incline={10*g,-10*g+w},pose={RS={40+20*g,0,70*g},RE={34},LS={20+60*g,0,-64*g},LE={50},N={6*g,0,0}}},y) J(Ma,t,"Toit",HX+2.2,HZ+.5,8-w,{emo=e2,regarde=r2,nage=0,incline={-8*g,12*g-w},pose={RS={110*g,0,50*g},RE={40},LS={30,0,-76*g},LE={26}}},y*.92+.2*g)
 return g,y end
local function rayon(t,o,y) local p=o for i,x in {-2,2.2} do cone(i,p,K(HX+x,3+y,HZ+.3)+(K(HX+x,3+y,HZ+.3)-p).Unit*2.2,2.7,BLE,.89+.03*s(t*21+i)) end end
F.plan(66.5,69.36,"Toit",function(u,t) couche() local g0=k(t,66.55,67) lum("gel",-1,{expo=.1+.5*exp(-7*abs(t-66.85)),b0=50,b1=240,r=.18*pulse(t)*(1-g0)}) oeil(BLE) local g,y=bloques(t,66.85,"surprise",t<68 and "surprise" or "peur",K(-1,5,-9),K(-1,5,-9)) robot(t,-1,0,-7.2,180,{pose={N={0,0,0},RS={92,0,4},RE={6}}}) if t>66.6 then rayon(t,yeux(),y) halo(1,t,K(HX-2,0,HZ),9) halo(2,t,K(HX+2.2,0,HZ+.5),9) end F.cam(K(5.6-.4*u,4.6+.5*u,-14.6+.3*u)+F.tremble(t,.04+secoue(t,66.85,.25)),K(-.9,4.9,-3),63,-4+2*u) end)
-- 19 : coincés
F.plan(69.36,71.9,"Toit",function(u,t) couche() lum("gel",-1,{r=.3+.2*pulse(t)}) local _,y=bloques(t,60,t<70.4 and "malaise" or "peur","peur",t<70.5 and K(-1,0,-2) or tete(Ma,0,0,-.4),t<71 and K(-1,5,-9) or tete(Le,0,0,-.4)) halo(1,t,K(HX-2,0,HZ),9) halo(2,t,K(HX+2.2,0,HZ+.5),9) rayon(t,K(-1,6,-12),y) local a=R(L(-118,-72,k(t,69,72.3))) F.cam(K(HX+math.cos(a)*9.2,5.6,HZ+s(a)*9.2),K(HX+.1,7,HZ),58,3-2*u) end)
F.plan(71.9,73.52,"Toit",function(u,t) couche() lum("alarme",1,{r=.5*pulse(t)}) oeil(BLE:Lerp(ROU,.5+.5*s(t*9))) robot(t,-1,0,-8.6+2.1*(t-71.9),180,{pose={N={0,0,0},RS={40,0,10},RE={20}}}) F.cam(K(-.2,.9,-.6)+F.tremble(t,.02+secoue(t,72.35,.2)+secoue(t,72.95,.24)),K(-.9,4.3,-7.4),62,-4) end)
-- 20 : la trappe
local function rob20(t,o) trappe(t,o) robot(t,-1,0,-4.4,180,{pose={N={-4,0,0},RS={10,0,20},LS={10,0,-20},W={2*s(t*13)*(o<1 and o>0 and 1 or 0),0,0}}}) end
F.plan(73.52,75.08,"Toit",function(u,t) couche() lum("alarme",1,{r=.45*pulse(t)}) rob20(t,0) onde(t,73.6,tete(RB,0,-.4,-.9),8) for _,o in ondes do o.Color=C(255,80,90) end local f=.5+.5*abs(s(t*15)) oeil(C(110,10,18):Lerp(C(255,90,96),t<74.5 and f or .7)) F.cam(K(-.4-.2*u,5,1.2-.3*u),K(-1,5.4,-4.4),48,3) end)
F.plan(75.08,76.3,"Toit",function(u,t) couche() lum("alarme",1,{r=.5*pulse(t),expo=.08}) rob20(t,k(t,75.25,76.05)) F.cam(K(-.4,4.7,1.2-.5*u)+F.tremble(t,.04),K(-1,4.4,-4.4),46,-3) end)
F.plan(76.3,77.02,"Toit",function(u,t) couche() lum("gel",-1,{r=.65+.2*pulse(t),expo=.1}) bloques(t,60,t<76.55 and "peur" or "ferme",t<76.65 and "peur" or "ferme",K(-1,4,-4),K(-1,4,-4)) F.cam(K(-.9,7.9,-7+.4*u)+F.tremble(t,.05),K(-.9,7.5,1.6),56,2) end)
local FIGE=77.74
F.plan(77.02,79.6,"Toit",function(u,t0) couche() local t=min(t0,FIGE) local fg=t0>FIGE lum("alarme",1,{r=fg and .55 or .5*pulse(t),sat=fg and -.3 or 0,expo=fg and .05+.5*exp(-6*(t0-FIGE)) or .05}) rob20(t,1) local v=(t-77.02) F.cam(K(-.75+.1*v,4.7,1-1.4*v)+(fg and V() or F.tremble(t,.05)),K(-1,4.55,-4.4),50,-3+2*v) end)
end
