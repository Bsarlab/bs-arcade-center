-- Exemple du kit paysage.lua : vallée, prairie, soir, aurore (personnage : persos.lua avec P.Leo)
return function(F)
local V,CN,C=Vector3.new,CFrame.new,Color3.fromRGB local RS=game.ReplicatedStorage local Y=require(RS.paysage) local T0=os.clock()
pcall(function() game:GetService("StarterGui"):SetCoreGuiEnabled(Enum.CoreGuiType.All,false) end)
F.acteurs.Leo=require(RS.acteurs)(F.dossier,require(RS.persos).Leo) local Le=F.acteurs.Leo
local function decor(n) local f=Instance.new("Folder") f.Name=n F.decors[n]=f return f end
local function st(n,o) local s=table.clone(Y.palettes[n].studio) for k,v in o or {} do s[k]=v end F.studio(s) end
local VERTS={C(86,176,66),C(120,204,74),C(58,146,62),C(166,220,86)}
-- vallée
local o=V(0,1000,0) local v=decor("Vallee") Y.ciel(v,o,Y.palettes.jour.ciel,420) Y.nuages(v,o,9,C(255,255,255),{330,130}) task.wait()
local function h(x,z) return z<12 and -3 or (z-12)^1.06*.42+(math.noise(x*.018,z*.018,3)+.2)*math.min(26,(z-12)*.2) end
Y.eau(v,o+V(0,-1.2,-110),640,246,C(24,186,220)) Y.relief(v,o+V(0,0,110),640,236,function(x,z) return h(x,z+110) end,C(138,208,78),40) task.wait()
Y.village(v,o,96,function(i,r) local l=(i-1)%3 return (i-48)*3.1+r:NextNumber(-1,1),18+l*11+r:NextNumber(0,3),0 end,h) task.wait()
Y.foret(v,o,1100,function(i,r) return r:NextNumber(-210,210),r:NextNumber(52,222) end,h,VERTS,{1.5,2.9}) task.wait()
local function quai(p,s,c) local b=Instance.new("Part") b.Anchored=true b.Size=s b.Position=o+p b.Color=c b.Material="SmoothPlastic" b.CastShadow=false b.Parent=v end quai(V(0,-.6,10),V(420,2.4,7),C(226,214,190)) quai(V(0,.2,-34),V(40,1,26),C(176,112,66)) for i=-3,3 do quai(V(i*6,-2,-46),V(1,5,1),C(130,80,46)) end quai(V(0,14,-34),V(8,28,8),C(250,250,255)) quai(V(0,29,-34),V(10,3,10),C(255,196,60))
-- prairie
local o2=V(1200,1000,0) local m=decor("Prairie") Y.ciel(m,o2,Y.palettes.jour.ciel,420) Y.nuages(m,o2,8,C(255,255,255),{320,110})
local function h2(x,z) return z<60 and 0 or (z-60)*.5+math.noise(x*.02,z*.02,1)*16 end Y.relief(m,o2+V(0,0,60),520,320,function(x,z) return h2(x,z+60) end,C(128,206,72),36) Y.relief(m,o2+V(0,-10,260),700,120,function(x,z) return math.max(0,100+math.noise(x*.012,2)*90-math.abs(z)*1.3) end,C(186,200,226),30) task.wait()
Y.foret(m,o2,330,function(i,r) return r:NextNumber(-150,150),r:NextNumber(44,170) end,h2,{C(86,176,66),C(120,204,74),C(58,146,62),C(255,170,60)},{2.2,4}) Y.fleurs(m,o2+V(-1,.4,-8.4),34,5,1.6,3) Y.fleurs(m,o2+V(0,0,14),40,40,16,6) task.wait()
-- soir
local o3=V(2400,1000,0) local s=decor("Soir") Y.ciel(s,o3,Y.palettes.soir.ciel,420) Y.nuages(s,o3,9,C(255,206,206),{320,120}) Y.relief(s,o3,700,700,function(x,z) return math.noise(x*.02,z*.02)*5-2 end,C(96,190,72),30) Y.ville(s,o3,44,260,C(150,130,170),C(240,170,170)) Y.foret(s,o3,40,function(i,r) return r:NextNumber(-90,90),r:NextNumber(20,150) end,function() return 0 end,VERTS,{1.6,2.8}) local fa={} for i=1,4 do fa[i]=Y.faisceau(s,C(60,255,140)) end task.wait()
-- aurore
local o4=V(3600,1000,0) local n=decor("Aurore") Y.ciel(n,o4,Y.palettes.aurore.ciel,420) Y.etoiles(n,o4,90,420) Y.relief(n,o4,500,500,function(x,z) return math.noise(x*.03,z*.03)*3-1.5 end,C(60,150,84),24) Y.foret(n,o4,70,function(i,r) return r:NextNumber(-80,80),r:NextNumber(26,120) end,function() return 0 end,VERTS,{2,3.4}) local fb,hb=Y.faisceau(n,C(60,255,150)),Y.halo(n,C(60,255,150))
_G.T=os.clock()-T0
F.plan(0,2,"Vallee",function(u) st("jour") F.cam(o+V(14-3*u,52-3*u,-120+16*u),o+V(8,34,40),56,0) end)
F.plan(2,4,"Vallee",function(u) st("jour") F.cam(o+V(9-u,2.5,-62+3*u),o+V(0,26,-20),66,-3) end)
F.plan(4,6,"Prairie",function(u,t) st("jour") Le.joue(t,CN(o2+V(.6,3,1)),{emo="surprise",regarde=o2+V(3,8,-10)}) F.cam(o2+V(-1.5+.3*u,3,-11+.5*u),o2+V(.4,5.6,3),50,1) end)
F.plan(6,8,"Soir",function(u,t) st("soir") for i,q in {{-34,90},{6,70},{30,120},{-6,180}} do fa[i](o3+V(q[1],64,q[2]),o3+V(q[1],-1,q[2]),7+i%2*2,.8+.2*math.sin(t*6+i)) end F.cam(o3+V(0,9+2*u,-30-5*u),o3+V(0,40,90),62,0) end)
F.plan(8,10,"Aurore",function(u,t) st("aurore") fb(o4+V(0,40,26),o4+V(0,-1,26),11,.9+.1*math.sin(t*7)) hb(o4+V(0,40,26),46,1) Le.joue(t,CN(o4+V(1.6,3,0))*CFrame.Angles(0,math.pi*.9,0),{emo="peur",regarde=o4+V(0,30,26)}) F.cam(o4+V(.6-.3*u,2,-11+.5*u),o4+V(.3,15,14),64,-2) end)
end
