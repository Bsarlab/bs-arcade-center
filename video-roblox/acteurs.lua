-- Acteurs Roblox en blocs : corps R15 construit ici (rien à télécharger), visage de vivant.lua, mouvement simulé.
-- Côté Client :  local A = Acteur(dossier, "Alex")   personnages prêts : Alex, Sam, Max (table PERSOS)
-- Autre personnage :  Acteur(dossier, {nom="Léa", haut=C(..), bas=C(..), badge="B-01", graine=3, tenue=function(tete, buste) tete(taille, CFrame, couleur, matière, forme, balancement) buste(taille, CFrame, couleur) end})
-- À chaque image :  A.joue(t, cf, {emo="peur", regarde=point, parle=true, anim="saute", pose={...}, mainD=point, mainG=point, assis=0..1, assise=hauteur du siège, couche=0..1 (à plat ventre), sol=y})
--   cf : pieds + 3, avant vers -Z. La marche et la course Roblox se déclenchent seules d'après le déplacement de cf.
--   anim (gestes Roblox) : saute, tombe, grimpe, applaudit, rit, salue, montre. `at` : phase du geste (sinon l'horloge).
-- o.echelle (1.3 = plus grand), o.sansvisage (robot) ; A.surBuste / A.surTete : {pièce, cf} modifiables en direct (trappe, œil)
--   pose (degrés, par-dessus l'anim) : RS/LS épaules {avant, 0, écart : + à droite, - à gauche}, RE/LE coudes {pli}, W buste {- penché en avant, tourné, incliné}, N tête en plus.
-- Au début d'un plan : rejouer 0,8 s avant la coupe, image par image (film.lua le fait), pour que le mouvement soit déjà lancé.
local V, CN, AN, C, R = Vector3.new, CFrame.new, CFrame.Angles, Color3.fromRGB, math.rad
local sin, cos, pi, clamp, max, min, abs, sqrt = math.sin, math.cos, math.pi, math.clamp, math.max, math.min, math.abs, math.sqrt
local function L(a, b, k) return a + (b - a) * k end
local function doux(x) x = clamp(x, 0, 1) return x * x * (3 - 2 * x) end
-- ressort du second ordre : f vitesse, z amorti, r < 0 anticipe, r > 1 dépasse
local function ressort(f, z, r, x) return {y = x, v = x * 0, x = x, a = z / (pi * f), b = 1 / (2 * pi * f) ^ 2, c = r * z / (2 * pi * f)} end
local function pas(s, x, dt) if x ~= x then _G.nan = (_G.nan or 0) + 1 return s.x end if s.y ~= s.y or s.v ~= s.v then _G.nan2 = (_G.nan2 or 0) + 1 s.y = x s.v = x * 0 s.x = x end if dt <= 0 then return s.y end local xd = (x - s.x) / dt s.x = x local n = math.ceil(dt * 120) local h = dt / n local b = max(s.b, h * h / 2 + h * s.a / 2, h * s.a) for _ = 1, n do s.y += s.v * h s.v += (x + xd * s.c - s.y - s.v * s.a) * (h / b) end return s.y end
local CORPS = { -- ce que l'émotion fait au corps (le visage vient de vivant.lua) : buste voûté, épaules levées, tête {baissée, penchée}, tremblement, souffle
  neutre = {0,0, 0,0, 0,1}, joie = {-4,.02, -4,4, 0,1.3}, peur = {8,.09, 3,0, .016,2.4}, surprise = {-6,.06, -5,0, 0,1.5}, ["colère"] = {6,.05, 6,0, .005,2},
  ferme = {8,.09, 10,0, .016,2.4}, tristesse = {12,-.04, 14,6, 0,.8}, confiance = {-5,0, -4,-4, 0,1}, malaise = {6,.05, 2,8, .005,1.8}, effort = {8,.07, 6,0, .014,2.6},
}
local ANIM = { -- gestes Roblox, p : phase
  saute = function() return {RS = {135,0,28}, LS = {135,0,-28}, RE = {25}, LE = {25}} end,
  tombe = function(p) return {RS = {150 + 20 * sin(p * 1.3),0,40}, LS = {150 - 20 * sin(p * 1.3),0,-40}, RE = {20}, LE = {20}} end,
  grimpe = function(p) return {RS = {148 + 28 * sin(p),0,6}, LS = {148 - 28 * sin(p),0,-6}, RE = {38 - 20 * sin(p)}, LE = {38 + 20 * sin(p)}} end,
  applaudit = function(p) local k = .5 + .5 * sin(p) return {RS = {78,0,-8 - 26 * k}, LS = {78,0,8 + 26 * k}, RE = {38}, LE = {38}} end,
  rit = function(p) return {W = {-10 + 8 * sin(p * 2),0,0}, RS = {35,0,-25}, RE = {95}, LS = {35,0,25}, LE = {95}} end,
  salue = function(p) return {RS = {12,0,150 + 16 * sin(p)}, RE = {14}} end,
  montre = function() return {RS = {92,0,4}, RE = {2}} end,
}
local noir = C(40,36,40)
local PERSOS = {
  Alex = {haut = C(255,158,0), bas = C(28,28,34), badge = "A-01", graine = 1, tenue = function(T, B)
    local n, r = C(22,20,24), C(214,24,36)
    T(V(1.26,.5,.32), CN(0,.2,.52), n) T(V(.2,.42,.7), CN(-.56,.24,.22), n) T(V(.2,.42,.7), CN(.56,.24,.22), n)
    T(V(1.32,.3,1.32), CN(0,.62,.02), r) T(V(1.16,.16,1.16), CN(0,.84,.02), r) T(V(.2,.08,.2), CN(0,.95,.02), C(250,250,250))
    T(V(1.2,.09,.62), CN(0,.52,-.9) * AN(R(6),0,0), C(176,14,26)) T(V(.4,.26,.04), CN(0,.66,-.65), C(250,250,250))
    B(V(.16,1.57,.06), CN(0,0,-.51), noir) B(V(2.02,.14,1.06), CN(0,-.5,0), noir) end},
  Sam = {haut = C(30,96,220), bas = C(112,116,126), badge = "A-02", graine = 2.3, tenue = function(T, B)
    local n, ch = C(16,16,20), C(92,54,28)
    T(V(1.34,.34,1.4), CN(0,.68,.02), ch) T(V(1.3,.2,.14), CN(0,.5,-.66), ch) T(V(.5,.16,.14), CN(.36,.38,-.66), ch)
    T(V(1.3,1.5,.36), CN(0,-.32,.6), ch, nil, nil, 1) T(V(.22,1.35,.75), CN(-.64,-.25,.25), ch, nil, nil, .5) T(V(.22,1.35,.75), CN(.64,-.25,.25), ch, nil, nil, .5)
    for k = -1, 1, 2 do T(V(.4,.36,.03), CN(k*.21,.07,-.67), n).Transparency = .74 T(V(.46,.06,.06), CN(k*.21,.27,-.67), n) T(V(.46,.05,.06), CN(k*.21,-.13,-.67), n) T(V(.05,.42,.06), CN(k*.43,.07,-.67), n) T(V(.05,.42,.06), CN(k*.02,.07,-.67), n) T(V(.05,.08,.6), CN(k*.61,.16,-.4), n) end
    B(V(2.02,.3,1.06), CN(0,.1,0), C(225,235,250)) end},
  Max = {haut = C(36,160,72), bas = C(34,66,150), badge = "A-03", graine = 4.1, tenue = function(T, B)
    local r, b = C(220,26,38), C(250,250,250)
    T(V(1.5,.14,.3), CN(0,.7,0), r) for k = -1, 1, 2 do T(V(.14,.7,.3), CN(k*.69,.38,0), r) T(V(.26,.62,.62), CN(k*.7,0,0), r, nil, "Cylinder") T(V(.28,.36,.36), CN(k*.72,0,0), b, nil, "Cylinder") end
    B(V(1.1,.5,.2), CN(0,-.5,-.5), C(26,124,54)) end},
}
local function ik(a, c, l1, l2, pole) local d = c - a local n = d.Magnitude if n > l1 + l2 - .004 then c = a + d * ((l1 + l2 - .004) / n) d = c - a n = d.Magnitude end local u = d.Unit local x = (l1 * l1 - l2 * l2 + n * n) / (2 * n) local p = pole - u * pole:Dot(u) p = p.Magnitude > .001 and p.Unit or V(0, 1, 0) return a + u * x + p * sqrt(max(0, l1 * l1 - x * x)), c end
-- repère d'un membre de a (haut) vers b (bas), origine en a
local function membre(a, b, droite) local h = (a - b).Unit local d = droite - h * droite:Dot(h) return CFrame.fromMatrix(a, d.Unit, h) end

function Acteur(parent, o)
  if type(o) == "string" then local p = PERSOS[o] p.nom = o o = p end
  local X = require(game.ReplicatedStorage:WaitForChild("formes")) local Vivant = _G.Vivant or require(game.ReplicatedStorage:WaitForChild("vivant"))
  local m = Instance.new("Model") m.Name = o.nom or "Acteur" local g0 = o.graine or 1 local peau = o.peau or C(255,213,92)
  local P, N = {}, {} -- pièces et leurs CFrame de l'image
  local function piece(s, col, mat, forme) local b = Instance.new("Part") b.Anchored = true b.CanCollide = false b.CanQuery = false b.CanTouch = false b.CastShadow = false b.TopSurface = 0 b.BottomSurface = 0 b.Size = s b.Color = col b.Material = mat and Enum.Material[mat] or Enum.Material.SmoothPlastic if forme then b.Shape = Enum.PartType[forme] end b.Parent = m P[#P + 1] = b N[#N + 1] = CN(0, -400, 0) return #P end
  -- corps en blocs à arêtes adoucies : membres d'une seule pièce, manches courtes, ceinture, chaussures à semelle
  local function forme_(p, _, col) p.Color = col p.CastShadow = true p.Parent = m P[#P + 1] = p N[#N + 1] = CN(0, -400, 0) return #P end
  local function bloc(s, o_, col) return forme_(X.bloc(s, o_), nil, col) end
  local chemise, pantalon = o.haut, o.bas
  local bassin, buste, tete = bloc(V(2,.42,1), {h=0,b=0}, pantalon), bloc(V(2,1.62,1), {h=.16,b=0,eh=1.03}, chemise), bloc(V(1.24,1.2,1.22), {h=.2,b=.2,c=.34}, peau) P[tete].Name = "Head"
  local M = {} for k = -1, 1, 2 do M[k] = {bras = bloc(V(.94,.8,.94), {h=0,b=0}, peau), manche = bloc(V(1.02,.86,1.04), {h=.16,b=.05,eb=1.09}, chemise), av = bloc(V(.94,1.06,.94), {h=0,b=.17}, peau), coude = bloc(V(.9,.92,.92), {h=.08,b=.08,c=.455}, peau),
    cu = bloc(V(.985,.94,.98), {h=0,b=0}, pantalon), genou = bloc(V(.94,.96,.96), {h=.08,b=.08,c=.475}, pantalon), ti = bloc(V(.985,.86,.98), {h=0,b=.05,eb=1.02}, pantalon), pied = bloc(V(1.03,.42,1.22), {h=.15,b=.04,c=.2}, o.chaussures or C(240,240,245)), semelle = bloc(V(1.1,.13,1.3), {h=.04,b=.04,c=.22}, o.semelle or C(60,60,68))} end
  local om_, regleOmbre = X.ombre(m, 5, 3.6) P[#P + 1] = om_ N[#N + 1] = CN(0, -400, 0) local ombre = #P
  local surTete, surBuste = {}, {}
  local function T(s, cf, col, mat, forme, bal) local i if typeof(s) == "Instance" then i = forme_(s, nil, col) if mat then P[i].Material = Enum.Material[mat] end else i = piece(s, col, mat, forme) end surTete[#surTete + 1] = {i, cf, bal} return P[i] end
  local function B_(s, cf, col, mat, forme) local i if typeof(s) == "Instance" then i = forme_(s, nil, col) if mat then P[i].Material = Enum.Material[mat] end else i = piece(s, col, mat, forme) end surBuste[#surBuste + 1] = {i, cf} return P[i] end
  if o.tenue then o.tenue(T, B_) end
  if o.ceinture ~= false then B_(X.bloc(V(2.05,.17,1.06), {h=.03,b=.03,c=.14}), CN(0,-.74,0), o.ceinture or C(26,26,32)) B_(X.bloc(V(.3,.22,.1), {h=.03,b=.03,c=.03}), CN(0,-.74,-.53), o.boucle or C(206,208,216)) B_(X.bloc(V(1.02,.13,.8), {h=.05,b=.05,c=.3}), CN(0,.8,-.02), chemise:Lerp(C(0,0,0), .22)) end
  if o.badge then local b = B_(V(.75,.42,.05), CN(.42,.28,-.535), C(240,240,240)) local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Front g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud = 120 g.LightInfluence = .6 g.Parent = b
    local l = Instance.new("TextLabel") l.BackgroundTransparency = 1 l.Size = UDim2.fromScale(1, 1) l.Text = o.badge l.TextScaled = true l.Font = Enum.Font.GothamBlack l.TextColor3 = C(20,20,25) l.Parent = g end
  m.Parent = parent local visage = Vivant(m, g0, o) if o.sansvisage then m.Visage.SurfaceGui.Enabled = false end
  local ech = o.echelle if ech then for _, p in P do p.Size *= ech end end
  -- état simulé
  local Z = V(0, 0, 0)
  local S = {vit = ressort(5, 1, 0, Z), acc = ressort(3, .8, 0, Z), lacet = ressort(3.2, .8, -.2, 0), air = ressort(7, .6, 1, 0), assis = ressort(2.4, .8, -.4, 0), W = ressort(2.6, .65, -.35, Z), N = ressort(3, .65, -.3, Z), tete = ressort(2.9, .68, -.25, Z), meche = ressort(2.1, .3, 0, Z), tour = ressort(4, 1, 0, 0), couche = ressort(3, .7, 0, 0)}
  for k = -1, 1, 2 do S["e" .. k] = ressort(2.8, .6, -.4, Z) S["c" .. k] = ressort(2.4, .55, -.2, 0) S["p" .. k] = ressort(2, .45, 0, 0) S["m" .. k] = ressort(4, .75, -.2, 0) end
  local F = {} for i = 1, 6 do F[i] = ressort(3.5, .75, 0, CORPS.neutre[i]) end
  local A, av, pp, phi = {modele = m, pieces = P, surBuste = surBuste, surTete = surTete}, nil, nil, g0 / 17
  function A.cache() for i = 1, #N do N[i] = CN(0, -400, 0) end workspace:BulkMoveTo(P, N, Enum.BulkMoveMode.FireCFrameChanged) m.Visage.CFrame = CN(0, -400, 0) av = nil end
  function A.joue(t, cf, q) q = q or {} local pos = cf.Position local sol = q.sol or pos.Y - 3 local h = max(0, pos.Y - 3 - sol) if ech then local b = V(pos.X, sol, pos.Z) for _, n in {"mainD", "mainG", "regarde"} do if q[n] then q[n] = b + (q[n] - b) / ech end end end local _, ly = cf:ToOrientation()
    local dt = av and clamp(t - av, 0, .12) or 0 if not av then for _, s in S do s.v = s.y * 0 end S.lacet.y = ly S.lacet.x = ly S.vit.y = Z S.acc.y = Z S.air.y = h S.air.x = h S.assis.y = q.assis or 0 S.assis.x = S.assis.y pp = pos end av = t
    local brut = dt > 0 and (pos - pp) * V(1, 0, 1) / dt or S.vit.x if brut.Magnitude > 45 then brut = Z end pp = pos local v0 = S.vit.y local vit = pas(S.vit, brut, dt) local acc = pas(S.acc, dt > 0 and (vit - v0) / dt or S.acc.x, dt)
    while ly - S.lacet.x > pi do ly -= 2 * pi end while ly - S.lacet.x < -pi do ly += 2 * pi end local lac = pas(S.lacet, ly, dt)
    local va = vit.Magnitude local marche, course = doux(va / 1.6), doux((va - 6) / 4) local B = CN(pos.X, sol, pos.Z) * AN(0, lac, 0) local dir = va > .05 and B:VectorToObjectSpace(vit).Unit or V(0, 0, -1) local al = B:VectorToObjectSpace(acc)
    local foulee = L(1.3 + .3 * va, 2.2 + .25 * va, course) phi += va / foulee * dt local w2 = 2 * pi * phi
    local e = CORPS[q.emo or "neutre"] or CORPS.neutre local f = {} for i = 1, 6 do f[i] = pas(F[i], e[i], dt) end
    local air, ass = pas(S.air, h, dt), clamp(pas(S.assis, q.assis or 0, dt), 0, 1) local vol = clamp(air / .9, 0, 1) marche *= 1 - vol
    local at = q.at or t * 9 local po = q.anim and ANIM[q.anim](at) or {} if q.pose then for n, x in q.pose do po[n] = x end end local grimpe = q.anim == "grimpe" and 1 or 0
    local souffle = sin(t * 1.9 * f[6] + g0) local repos = (1 - marche) * (1 - ass) * (1 - vol) local poids = math.noise(t * .23, g0) * 1.6 * repos local trem = math.noise(t * 23, g0) * f[5] * 2
    -- bassin : il descend juste assez pour que les deux pieds touchent le sol
    local D = L(.62, .36, course) local lg = foulee * D local creux = 1.748 - sqrt(max(.5, 1.748 ^ 2 - (lg / 2) ^ 2))
    local hy = 2.196 + air + marche * L(-creux * (.5 + .5 * cos(2 * w2)), .17 * cos(2 * w2 - 4 * pi * .43) - .13, course) - abs(poids) * .02 hy = L(hy + .16 * (q.pointe or 0), .72 + (q.assise or 0), ass)
    local hip = B * CN(.09 * poids + .05 * marche * (1 - course) * sin(w2) + trem, hy, 0) local pench = clamp(R(1) * va * course + al.Z * -.011, -.3, .38)
    hip *= AN(-pench * .4, .12 * marche * sin(w2), -.03 * poids) N[bassin] = hip
    -- regard : les yeux d'abord (vivant.lua), la tête suit, le buste en dernier
    local W, Nn = po.W or {0,0,0}, po.N or {0,0,0} local lw = pas(S.W, V(W[1] - f[1], W[2] or 0, W[3] or 0), dt) local vy, vp
    if q.regarde then local l = (B * CN(0, hy + 2.4, 0)):PointToObjectSpace(q.regarde) vy, vp = math.atan2(-l.X, -l.Z), math.atan2(l.Y, max(.3, sqrt(l.X * l.X + l.Z * l.Z))) else vy, vp = math.noise(t * .35, g0 + 5) * .5, math.noise(t * .3, g0 + 9) * .15 end
    vy, vp = clamp(vy, -1.5, 1.5), clamp(vp, -.9, .9)
    local tor = hip * CN(0, .2, 0) * AN(R(lw.X) - pench * .6 + souffle * .012, R(lw.Y) - .2 * marche * sin(w2) + vy * .14, R(lw.Z) + .04 * poids + .025 * marche * cos(w2)) * CN(0, .8 + souffle * .012, 0) N[buste] = tor for _, x in surBuste do N[x[1]] = tor * x[2] end
    local nt = pas(S.N, V(Nn[1] or 0, Nn[2] or 0, Nn[3] or 0), dt) local parle = q.parle and q.parle ~= 0
    local tt = pas(S.tete, V(clamp(vp * .75, -.6, .6) - R(f[3]), vy * .62, R(f[4]) + math.noise(t * .5, g0 + 2) * .05), dt)
    local tc = tor * CN(0, .8, 0) * AN(-R(lw.X) * .45 + pench * .5, 0, 0) * AN(0, tt.Y + R(nt.Y), 0) * AN(tt.X + R(nt.X) + (parle and sin(t * 9) * .035 + sin(t * 4.3) * .03 or 0), 0, tt.Z + R(nt.Z) + trem) * CN(0, .6, 0) N[tete] = tc
    local me = pas(S.meche, V(clamp(al.X * .015 - S.tete.v.Y * .05, -.25, .25), 0, clamp(-va * .02 - S.air.v * .015 + al.Z * .01, -.4, .05)), dt) for _, x in surTete do N[x[1]] = x[3] and tc * CN(0, .5, .4) * AN(-min(me.Z, .05) * x[3], 0, me.X * x[3]) * CN(0, -.5, -.4) * x[2] or tc * x[2] end
    -- bras : balancement Roblox opposé aux jambes, avant-bras puis main en retard
    local haus = f[2] + souffle * .012 local amp = marche * L(30, 56, course)
    for k, s in M do local n, c = k > 0 and "RS" or "LS", k > 0 and "RE" or "LE" local po_, pc = po[n], po[c] local libre = po_ and 0 or 1 s.l = L(s.l or 1, libre, 1 - math.exp(-9 * dt))
      local ea = pas(S["e" .. k], po_ and V(po_[1], po_[2] or 0, po_[3] or 0) or V(2 + souffle, 0, k * (5 + 3 * course)), dt) local pl = pas(S["c" .. k], pc and pc[1] or (po_ and 12 or L(10, 78, course)), dt) local pg = pas(S["p" .. k], -S["c" .. k].v * .04 - S["e" .. k].v.X * .03, dt)
      local bal, bal2 = -k * cos(w2 - .3) * amp * s.l, -k * cos(w2 - .9) * amp * s.l
      local ep = tor * CN(k, .563 + haus, 0) local bf = ep * AN(R(ea.X + bal), R(ea.Y), R(ea.Z)) * CN(k * .5, 0, 0) local cd = bf * CN(0, -.728, 0) * AN(R(max(0, pl + max(0, bal2) * .35)), 0, 0) local po2 = cd * CN(0, -.76, 0) * AN(R(clamp(pg, -25, 25)), 0, 0)
      local cible = q.mainG if k > 0 then cible = q.mainD end local mi = clamp(pas(S["m" .. k], cible and 1 or 0, dt), 0, 1) if cible then s.cible = cible end
      if mi > .01 and s.cible then local a = bf.Position local pm = (po2 * CN(0, -.2, 0)).Position:Lerp(s.cible, mi) local g, b = ik(a, pm, .728, .96, tor:VectorToWorldSpace(V(k * .6, -1, .5))) local r = tor.RightVector bf = bf:Lerp(membre(a, g, r), mi) cd = cd:Lerp(membre(g, b, r), mi) po2 = cd * CN(0, -.76, 0) end
      N[s.bras] = bf * CN(0, -.33, 0) N[s.manche] = bf * CN(0, -.16, 0) N[s.av] = cd * CN(0, -.53, 0) N[s.coude] = cd * AN(0, 0, pi / 2) end
    -- jambes : pieds posés au sol, genoux calculés ; le pied roule sur le talon puis sur la pointe
    local tourne = clamp((pas(S.tour, abs(S.lacet.v), dt) - .6) / 2, 0, 1) * repos
    for k, s in M do local ph = (phi + (k > 0 and 0 or .5)) % 1 local z, y, pit if ph < D then local x = ph / D z = -lg / 2 + lg * x y = 0 pit = x < .18 and (1 - x / .18) * .3 or x > .65 and -(x - .65) / .35 * .6 or 0 else local x = (ph - D) / (1 - D) z = lg / 2 - lg * doux(x) y = sin(pi * x ^ .85) * L(.26, .75, course) pit = L(-.6 - .4 * course, .3, doux(x)) end
      local pied = V(k * L(.53, .5, marche), 0, k * .08 * repos) - V(dir.X, 0, dir.Z) * z * marche + V(0, y * marche + tourne * .2 * max(0, sin(t * 13 + (k > 0 and 0 or pi))), 0) pit *= marche
      pied += V(0, max(0, air - .05) + (k > 0 and .5 or .05) * vol, (k > 0 and -.4 or .35) * vol) pit -= vol * .45 if grimpe > 0 then pied += V(0, .45 - k * .4 * sin(at), -.3) end
      local si = q.assise or 0 pied = pied:Lerp(V(k * .54, 0, L(-1.62, -1.05, clamp(si / 1.2, 0, 1))), ass) pit = L(pit, 0, ass) - .5 * (q.pointe or 0) if q.jambe == k then local v_ = .5 + .5 * sin(t * 36) pied += V(0, .3 * v_, 0) pit -= .34 * v_ end if q.nage then pied += V(0, .25 * max(0, sin(t * 5 + k)), k * .55 * sin(t * 5)) * vol * q.nage end
      local piv = pit < 0 and -.62 or .52 local pf = B * CN(pied) * AN(0, -k * L(.09, .02, marche), 0) * CN(0, 0, piv) * AN(pit, 0, 0) * CN(0, 0, -piv)
      local che = (pf * CN(0, .252, 0)).Position local ha = (hip * CN(k * .5, -.2, 0)).Position local ge, c2 = ik(ha, che, .822, .926, B:VectorToWorldSpace(V(k * .06, L(.1, .8, ass), -1))) local r = B.RightVector
      N[s.cu] = membre(ha, ge, r) * CN(0, -.355, 0) local tg = membre(ge, c2, r) N[s.genou] = tg * AN(0, 0, pi / 2) N[s.ti] = tg * CN(0, -.43, 0) N[s.pied] = (pf * CN(0, .29, -.06)) + (c2 - che) N[s.semelle] = (pf * CN(0, .065, -.06)) + (c2 - che) end
    N[ombre] = CN(hip.X, sol + .05, hip.Z + .1) * AN(0, lac, 0) regleOmbre(q.ombre or clamp(1 - air * .13, .25, 1)) 
    local co = pas(S.couche, q.couche or 0, dt) if abs(co) > .001 then local T_ = B * CN(0, .5 * min(abs(co), 1), 0) * AN(-pi / 2 * co, 0, 0) * B:Inverse() for i = 1, #N do if i ~= ombre then N[i] = T_ * N[i] end end end -- à plat ventre
    if q.incline then local T_ = hip * AN(R(q.incline[1]), 0, R(q.incline[2] or 0)) * hip:Inverse() for i = 1, #N do if i ~= ombre then N[i] = T_ * N[i] end end tc = T_ * tc end -- corps incliné autour du bassin (flotte, nage)
    if ech then local b = V(pos.X, sol, pos.Z) local function g(c) return c.Rotation + b + (c.Position - b) * ech end for i = 1, #N do N[i] = g(N[i]) end tc = g(tc) hip = g(hip) end
    workspace:BulkMoveTo(P, N, Enum.BulkMoveMode.FireCFrameChanged) A.tc = tc A.hip = hip
    visage.joue(t, q.emo == "effort" and "colère" or q.emo or "neutre", parle, q.regarde, tc) end
  return A
end
