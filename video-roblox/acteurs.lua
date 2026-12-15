-- Acteurs « studio d'animation » : corps arrondi fait de blocs de base (rien à télécharger) et mouvement simulé.
-- Côté Client :  local A = Acteur(dossier, {nom="Alex", haut=C(255,158,0), bas=C(28,28,34), peau=C(255,203,104), coiffure="courts", cheveux=C(22,20,24), accessoire="casquette", couleur=C(214,24,36), badge="A-01"})
-- À chaque image :  A.joue(t, cf, {emo="peur", regarde=point, parle=0..1, pose={...}, mainD=point, mainG=point, assis=0..1, poing=0..1, doigt="D", sol=y})
--   cf : pieds + 3, avant vers -Z. La marche et la course se déclenchent seules d'après le déplacement de cf (pas d'animation à choisir).
--   pose (degrés) : RS/LS épaules {avant, 0, écart}, RE/LE coudes {pli}, W buste {penché, tourné, incliné}, N tête en plus.
-- Au début d'un plan : rejouer 0,8 s avant la coupe, image par image, pour que le mouvement soit déjà lancé.
-- coiffures : courts, longs, pics, chauve. accessoires : casquette, lunettes, casque (ou une liste).
local V, CN, AN, C, R = Vector3.new, CFrame.new, CFrame.Angles, Color3.fromRGB, math.rad
local sin, cos, pi, clamp, max, min, abs = math.sin, math.cos, math.pi, math.clamp, math.max, math.min, math.abs
local function L(a, b, k) return a + (b - a) * k end
local function doux(x) x = clamp(x, 0, 1) return x * x * (3 - 2 * x) end
-- ressort du second ordre : f vitesse, z amorti, r < 0 anticipe, r > 1 dépasse
local function ressort(f, z, r, x) return {y = x, v = x * 0, x = x, a = z / (pi * f), b = 1 / (2 * pi * f) ^ 2, c = r * z / (2 * pi * f)} end
local function pas(s, x, dt) if dt <= 0 then return s.y end local xd = (x - s.x) / dt s.x = x local n = math.ceil(dt * 120) local h = dt / n local b = max(s.b, h * h / 2 + h * s.a / 2, h * s.a) for _ = 1, n do s.y += s.v * h s.v += (x + xd * s.c - s.y - s.v * s.a) * (h / b) end return s.y end
local EMO = { -- sourcils {haut, angle, asymétrie}, paupières {haut ouvert, bas monté}, pupille, bouche {largeur, ouverte, courbe}, buste voûté, épaules levées, tête {baissée, penchée}, tremblement, souffle
  neutre = {0,0,.02, .80,0, 1, .34,0,.25, 0,0, 0,0, 0,1}, joie = {.07,-5,.02, .86,.22, 1.1, .52,.30,1, -5,.02, -5,4, 0,1.3}, peur = {.10,-17,.02, 1.06,0, .62, .34,.24,-.6, 11,.16, 3,0, .022,2.6},
  surprise = {.16,-4,.03, 1.12,0, .78, .24,.36,0, -7,.10, -6,0, 0,1.5}, ["colère"] = {-.09,17,.01, .66,.16, .9, .38,.07,-.8, 7,.07, 7,0, .006,2}, tristesse = {.01,-16,0, .56,.04, 1.1, .28,0,-.8, 15,-.06, 15,6, 0,.8},
  confiance = {0,6,.09, .70,.10, 1, .38,0,.8, -7,-.03, -5,-5, 0,1}, malaise = {.04,-10,.07, .84,.08, .8, .30,0,-.45, 7,.09, 2,7, .006,1.8}, effort = {-.07,13,.02, .45,.28, .9, .42,.12,-.5, 9,.12, 6,0, .02,2.8},
}
local function ik(a, c, l1, l2, pole) local d = c - a local n = d.Magnitude if n > l1 + l2 - .01 then c = a + d * ((l1 + l2 - .01) / n) d = c - a n = d.Magnitude end local u = d.Unit local x = (l1 * l1 - l2 * l2 + n * n) / (2 * n) local p = pole - u * pole:Dot(u) p = p.Magnitude > .001 and p.Unit or V(0, 1, 0) return a + u * x + p * math.sqrt(max(0, l1 * l1 - x * x)), c end

function Acteur(parent, o)
  local m = Instance.new("Model") m.Name = o.nom or "Acteur" local g0 = (#(o.nom or "a") * 7 + string.byte(o.nom or "a")) % 17
  local peau, haut, bas, poil = o.peau or C(255,203,104), o.haut, o.bas, o.cheveux or C(40,28,24)
  local P, N = {}, {} -- pièces et leurs CFrame de l'image
  local function piece(s, col, forme, mat) local b = Instance.new("Part") b.Anchored = true b.CanCollide = false b.CanQuery = false b.CanTouch = false b.CastShadow = false b.Size = s b.Color = col b.Material = mat or Enum.Material.SmoothPlastic b.TopSurface = 0 b.BottomSurface = 0
    if forme == "ovale" then local e = Instance.new("SpecialMesh") e.MeshType = Enum.MeshType.Sphere b.Size = V(1,1,1) e.Scale = s e.Parent = b elseif forme then b.Shape = Enum.PartType[forme] end
    b.Parent = m P[#P + 1] = b N[#N + 1] = CN(0, -400, 0) return #P end
  local function ov(x, y, z, col, mat) return piece(V(x, y, z), col, "ovale", mat) end
  local function os(l, r, col) return {c = piece(V(l, r * 2, r * 2), col, "Cylinder"), b = piece(V(r * 2, r * 2, r * 2), col, "Ball")} end
  local function trace(q, a, b) N[q.c] = CFrame.lookAt((a + b) / 2, b) * AN(0, pi / 2, 0) N[q.b] = CN(b) end
  -- corps
  local bassin, buste, ventre, col_ = ov(1.62, 1.05, 1.16, bas), ov(1.92, 1.75, 1.24, haut), ov(1.66, 1.2, 1.12, haut), piece(V(.34, .56, .56), peau, "Cylinder")
  local M = {} for k = -1, 1, 2 do
    local s = {ep = piece(V(.74,.74,.74), haut, "Ball"), bras = os(.86, .31, haut), av = os(.82, .25, peau), manche = piece(V(.16,.68,.68), haut:Lerp(C(255,255,255), .25), "Cylinder"), paume = ov(.5, .56, .34, peau), pouce = os(.2, .09, peau), doigts = {}, cu = os(1.06, .38, bas), ti = os(.98, .32, bas), ourlet = piece(V(.14,.7,.7), bas:Lerp(C(255,255,255), .18), "Cylinder"), pied = ov(.68, .56, 1.12, o.chaussures or C(240,240,245)), semelle = ov(.74, .26, 1.18, C(60,64,76))}
    for i = 1, 3 do s.doigts[i] = {os(.17, .095, peau), os(.14, .088, peau)} end M[k] = s end
  local ombre = piece(V(.04, 1.9, 1.9), C(0,0,0), "Cylinder") P[ombre].Transparency = .7
  -- tête
  local tete = ov(1.62, 1.6, 1.54, peau) local joue = ov(1.48, 1.0, 1.30, peau) local nez = ov(.2, .17, .2, peau:Lerp(C(235,120,70), .22)) local attaches = {} -- {pièce, CFrame dans la tête, balancement}
  local function T(i, cf, bal) attaches[#attaches + 1] = {i, cf, bal} return i end
  for k = -1, 1, 2 do T(ov(.2, .36, .26, peau), CN(k * .8, -.02, .08)) end
  local Y = {} for k = -1, 1, 2 do Y[k] = {b = ov(.46, .56, .3, C(255,255,255)), i = ov(.27, .3, .08, o.yeux or C(92,58,34)), p = ov(.16, .18, .08, C(14,12,16)), r = ov(.075, .08, .05, C(255,255,255), Enum.Material.Neon), h = ov(.54, .62, .4, peau), l = ov(.52, .5, .36, peau), s = os(.3, .05, poil)} Y[k].s2 = piece(V(.1,.1,.1), poil, "Ball") end
  local bl = piece(V(1, .8, .02), peau) P[bl].Transparency = 1 local gui = Instance.new("SurfaceGui") gui.Face = Enum.NormalId.Front gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud gui.PixelsPerStud = 260 gui.LightInfluence = .5 gui.Parent = P[bl]
  local function cadre(p, c, rond) local f = Instance.new("Frame") f.AnchorPoint = Vector2.new(.5, .5) f.Position = UDim2.fromScale(.5, .5) f.BorderSizePixel = 0 if c then f.BackgroundColor3 = c else f.BackgroundTransparency = 1 end if rond then local u = Instance.new("UICorner") u.CornerRadius = UDim.new(rond, 0) u.Parent = f end f.Parent = p return f end
  local noir = C(58,20,24) local fArc = cadre(gui) fArc.ClipsDescendants = true local arc = cadre(fArc, nil, .5) local tr = Instance.new("UIStroke") tr.Thickness = 9 tr.Color = noir tr.Parent = arc
  local fO = cadre(gui) fO.ClipsDescendants = true local bo = cadre(fO, noir, .5) local dents = cadre(fO, C(255,252,245), .3) local langue = cadre(fO, C(226,92,98), .5)
  -- coiffure et accessoires
  local acc = type(o.accessoire) == "table" and o.accessoire or {o.accessoire} local a_ = {} for _, n in acc do a_[n] = true end local cou = o.couleur or C(214,24,36)
  local co = o.coiffure or "courts"
  if co ~= "chauve" then T(ov(1.74, 1.1, 1.66, poil), CN(0, .42, .1)) T(ov(1.6, 1.3, .9, poil), CN(0, .02, .46)) if not a_.casquette then for i = -2, 2 do T(ov(.5, .46, .42, poil), CN(i * .27, .6 - abs(i) * .07, -.62 + abs(i) * .09) * AN(.3, 0, -i * .22 + .15)) end end end
  if co == "longs" then for i = -2, 2 do T(ov(.52, 1.5, .5, poil), CN(i * .33, -.42, .62 - abs(i) * .12), 1) T(ov(.44, 1.1, .42, poil), CN(i * .31, -1.02, .64 - abs(i) * .1), 2) end for k = -1, 1, 2 do T(ov(.34, 1.3, .5, poil), CN(k * .8, -.2, .16), .6) end end
  if co == "pics" then for i = -2, 2 do T(ov(.36, .9, .4, poil), CN(i * .3, .95 - abs(i) * .1, 0) * AN(-.2, 0, -i * .28), .4) end end
  if a_.casquette then T(ov(1.82, 1.36, 1.8, cou), CN(0, .56, .04)) T(ov(1.5, .14, 1.25, cou:Lerp(C(0,0,0), .18)), CN(0, .60, -.9) * AN(R(7), 0, 0)) T(ov(.2, .12, .2, C(250,250,250)), CN(0, 1.24, .04)) T(ov(.56, .42, .12, C(250,250,250)), CN(0, .88, -.75) * AN(R(24), 0, 0)) end
  if a_.lunettes then for k = -1, 1, 2 do T(piece(V(.06, .72, .72), C(20,20,24), "Cylinder"), CN(k * .34, .08, -.69) * AN(0, pi / 2 - k * .2, 0)) T(piece(V(.06, .06, .8), C(20,20,24)), CN(k * .74, .12, -.3)) end T(piece(V(.2, .07, .07), C(20,20,24)), CN(0, .12, -.82)) end
  local casque = {} if a_.casque then local function K(i, cf) T(i, cf) casque[#casque + 1] = attaches[#attaches] end for i = -4, 4 do local an = i * .36 K(piece(V(.36, .2, .34), cou, "Cylinder"), CN(sin(an) * .9, cos(an) * .9 + .02, 0) * AN(0, 0, -an)) end for k = -1, 1, 2 do K(piece(V(.26, .74, .74), cou, "Cylinder"), CN(k * .88, -.02, 0)) K(piece(V(.3, .46, .46), C(245,245,245), "Cylinder"), CN(k * .91, -.02, 0)) K(piece(V(.18, .6, .6), C(40,40,46), "Cylinder"), CN(k * .77, -.02, 0)) end end
  -- vêtements (fixés au buste)
  local hab = {} local function H(i, cf) hab[#hab + 1] = {i, cf} end
  H(piece(V(.07, .6, .05), haut:Lerp(C(0,0,0), .5)), CN(0, .3, -.6) * AN(R(8), 0, 0)) local tour = piece(V(.2, .92, .92), haut:Lerp(C(0,0,0), .2), "Cylinder") H(tour, CN(0, .78, .02) * AN(0, 0, pi / 2))
  if o.badge then local b = piece(V(.6, .3, .04), C(245,245,245)) H(b, CN(.45, .26, -.575) * AN(R(6), R(-16), 0)) local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Front g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud = 120 g.LightInfluence = .5 g.Parent = P[b] local l = Instance.new("TextLabel") l.BackgroundTransparency = 1 l.Size = UDim2.fromScale(1, 1) l.Text = o.badge l.TextScaled = true l.Font = Enum.Font.GothamBlack l.TextColor3 = C(24,24,30) l.Parent = g end
  if o.capuche then H(ov(1.3, .8, .7, haut:Lerp(C(0,0,0), .12)), CN(0, .7, .5)) end
  m.Parent = parent
  -- état simulé
  local S = {vit = ressort(5, 1, 0, V(0,0,0)), acc = ressort(3, .8, 0, V(0,0,0)), lacet = ressort(3.2, .75, -.25, 0), air = ressort(6, .5, 1, 0), assis = ressort(2.4, .75, -.5, 0), W = ressort(2.6, .62, -.35, V(0,0,0)), N = ressort(3, .6, -.3, V(0,0,0)), tete = ressort(2.9, .62, -.3, V(0,0,0)), yeux = ressort(8, .8, 0, V(0,0,0)), meche = ressort(2.1, .25, 0, V(0,0,0)), poing = ressort(5, .7, 0, 0), bouche = ressort(9, .7, 0, 0)}
  for k = -1, 1, 2 do S["e" .. k] = ressort(2.7, .55, -.45, V(0,0,0)) S["c" .. k] = ressort(2.3, .48, -.2, 0) S["p" .. k] = ressort(2, .4, 0, 0) S["m" .. k] = ressort(4, .7, -.2, 0) end
  local F = {} for i = 1, 15 do F[i] = ressort(i < 7 and 5.5 or 3.5, .72, 0, EMO.neutre[i]) end
  local A, av, pp, phi, cligne, vise = {modele = m, casque = casque, pieces = P}, nil, nil, g0 / 17, 0, nil
  function A.cache() for i = 1, #N do N[i] = CN(0, -400, 0) end workspace:BulkMoveTo(P, N, Enum.BulkMoveMode.FireCFrameChanged) av = nil end
  function A.joue(t, cf, q) q = q or {} local pos = cf.Position local sol = q.sol or pos.Y - 3 local h = max(0, pos.Y - 3 - sol) local _, ly = cf:ToOrientation()
    local dt = av and clamp(t - av, 0, .12) or 0 if not av then for _, s in S do s.v = s.y * 0 end S.lacet.y = ly S.lacet.x = ly S.vit.y = V(0,0,0) S.acc.y = V(0,0,0) pp = pos end av = t
    local brut = dt > 0 and (pos - pp) * V(1, 0, 1) / dt or S.vit.x if brut.Magnitude > 45 then brut = V(0,0,0) end pp = pos local v0 = S.vit.y local vit = pas(S.vit, brut, dt) local acc_ = pas(S.acc, dt > 0 and (vit - v0) / dt or S.acc.x, dt)
    while ly - S.lacet.x > pi do ly -= 2 * pi end while ly - S.lacet.x < -pi do ly += 2 * pi end local lac = pas(S.lacet, ly, dt)
    local va = vit.Magnitude local marche, course = doux(va / 1.6), doux((va - 6) / 4) local B = CN(pos.X, sol, pos.Z) * AN(0, lac, 0) local dir = va > .05 and B:VectorToObjectSpace(vit).Unit or V(0, 0, -1) local al = B:VectorToObjectSpace(acc_)
    local foulee = L(1.8 + .35 * va, 2.6 + .33 * va, course) phi += va / foulee * dt local w2 = 2 * pi * phi
    local e = EMO[q.emo or "neutre"] or EMO.neutre local f = {} for i = 1, 15 do f[i] = pas(F[i], e[i], dt) end local air, ass, po = pas(S.air, h, dt), pas(S.assis, q.assis or 0, dt), q.pose or {}
    local souffle = sin(t * 1.9 * f[15] + g0) local repos = (1 - marche) * (1 - ass) local poids = math.noise(t * .23, g0) * 1.6 * repos local trem = math.noise(t * 23, g0) * f[14] * 2
    -- bassin
    local hy = 2.36 + air - .04 * repos + marche * (L(.07 * cos(2 * w2) - .10, .24 * abs(sin(w2)) - .2, course)) if h < .05 then hy = max(hy, 1.2) end hy = L(hy, .62, ass)
    local bx = .13 * poids + .10 * marche * (1 - course) * sin(w2) local pench = clamp(R(1.1) * va * course + al.Z * -.012, -.35, .45)
    local hip = B * CN(bx + trem, hy, L(.06 * marche, .25, ass)) * AN(-pench * .5 + R(4) * ass, .20 * marche * sin(w2), -.06 * poids - .05 * marche * cos(w2))
    N[bassin] = hip
    -- buste : suit avec retard, respire, contre-tourne
    local W, Nn = po.W or {0,0,0}, po.N or {0,0,0} local lw = pas(S.W, V(W[1] - f[10], W[2], W[3]), dt) local vy, vp = 0, 0
    if q.regarde then local l = (B * CN(0, hy + 2.3, 0)):PointToObjectSpace(q.regarde) vy, vp = math.atan2(-l.X, -l.Z), math.atan2(l.Y, max(.3, math.sqrt(l.X * l.X + l.Z * l.Z))) else vy = math.noise(t * .35, g0 + 5) * .5 vp = math.noise(t * .3, g0 + 9) * .15 end
    vy, vp = clamp(vy, -1.5, 1.5), clamp(vp, -.9, .9) if not vise or abs(vy - vise) > .45 then vise = vy if cligne <= 0 then cligne = .2 end end
    local ch = hip * CN(0, .42, 0) * AN(R(lw.X) - pench * .6 + souffle * .012, R(lw.Y) - .34 * marche * sin(w2) + vy * .16, R(lw.Z) + .07 * poids + .04 * marche * cos(w2)) local tor = ch * CN(0, .78, 0) local resp = 1 + souffle * .014
    N[ventre] = hip * CN(0, .42, 0):Lerp(hip:ToObjectSpace(tor), .28) N[buste] = tor * CN(0, 0, -souffle * .012) P[buste].Mesh.Scale = V(1.92 * resp, 1.75, 1.24 * resp * resp) for _, x in hab do N[x[1]] = tor * x[2] end
    -- tête : les yeux partent d'abord, la tête suit, le buste en dernier
    local nt = pas(S.N, V(Nn[1], Nn[2], Nn[3]), dt) local pe = q.parle and (type(q.parle) == "number" and q.parle or .25 + .75 * abs(sin(t * 13 + g0) * sin(t * 5.1))) or 0
    local tt = pas(S.tete, V(clamp(vp * .75, -.6, .6) - R(f[12]) + (pe > 0 and sin(t * 4.3) * .05 or 0), vy * .62, R(f[13]) + math.noise(t * .5, g0 + 2) * .05), dt) local nuque = tor * CN(0, .86, .02) N[col_] = nuque * CN(0, .02, 0) * AN(0, 0, pi / 2)
    local tc = nuque * AN(-R(lw.X) * .45 + tt.X + R(nt.X), tt.Y + R(nt.Y), tt.Z + R(nt.Z) + trem) * CN(0, .84, -.04) N[tete] = tc N[joue] = tc * CN(0, -.28, -.05) N[nez] = tc * CN(0, -.14, -.8)
    local me = pas(S.meche, V(clamp(al.X * .02, -.3, .3) - tt.Y * .12, 0, clamp(al.Z * .02 - va * .03 - (S.air.v) * .02, -.6, .5)), dt) for _, x in attaches do N[x[1]] = x[3] and tc * CN(0, .35, .3) * AN(-me.Z * x[3] * .6, 0, me.X * x[3] * .6) * CN(0, -.35, -.3) * x[2] or tc * x[2] end
    -- yeux
    local yx = pas(S.yeux, V(clamp(vy - S.tete.y.Y * 1.1 + math.noise(math.floor(t * 1.6) * 3.7, g0) * .12, -.75, .75), clamp(vp - S.tete.y.X, -.6, .6), 0), dt) cligne -= dt if (t * .37 + g0 * .31) % 1 < dt * .37 then cligne = .2 end local fe = cligne > 0 and 1 - abs(cligne - .1) / .1 or 0
    for k, y in Y do local c = tc * CN(k * .34, .08, -.66) * AN(0, -k * .2, 0) N[y.b] = c local ix, iy = -yx.X * .17, yx.Y * .2 local z = -.15 * math.sqrt(max(.1, 1 - (ix / .23) ^ 2 - (iy / .28) ^ 2)) local io = c * CN(ix, iy, z) * AN(iy * 1.6, -ix * 2.4, 0) local pu = f[6] P[y.i].Mesh.Scale = V(.27, .3, .08) * L(1, pu, .35) P[y.p].Mesh.Scale = V(.16 * pu, .18 * pu, .08) N[y.i] = io N[y.p] = io * CN(0, 0, -.018) N[y.r] = io * CN(-.06, .075, -.045)
      local ou = clamp(f[4], 0, 1.15) * (1 - fe) N[y.h] = c * CN(0, L(.02, .50, ou), L(-.02, .30, ou)) N[y.l] = c * CN(0, L(-.52, -.16, clamp(f[5] + fe * .5, 0, 1)), L(.12, .0, clamp(f[5] + fe * .5, 0, 1)))
      local by = min(.50 + f[1] + (k > 0 and f[3] or -f[3]) - fe * .04, a_.casquette and .53 or 1) local an = R(f[2]) * k local q1 = c * CN(0, by - .08, -.13) * AN(0, 0, an) local a1, a2 = (q1 * CN(-.16, 0, .02)).Position, (q1 * CN(.16, 0, .02)).Position trace(y.s, a1, a2) N[y.s2] = CN(a1) end
    -- bouche
    local op = pas(S.bouche, max(f[8], pe * .34), dt) local la, cb = f[7] * (1 - pe * .15), f[9] N[bl] = tc * CN(0, -.42, -.765) * AN(R(-13), 0, 0) local ouvre = op > .05 fArc.Visible = not ouvre fO.Visible = ouvre
    if ouvre then local rire = clamp(cb, 0, 1) fO.Size = UDim2.fromScale(la, op + .04) fO.Position = UDim2.fromScale(.5, .42) bo.Size = UDim2.fromScale(1, 1 + rire * .9) bo.Position = UDim2.fromScale(.5, .5 - rire * .45) dents.Visible = rire > .4 or pe > .3 dents.Size = UDim2.fromScale(.72, .22) dents.Position = UDim2.fromScale(.5, .1) langue.Size = UDim2.fromScale(.62, .5) langue.Position = UDim2.fromScale(.5, .98)
    else local hc = .05 + abs(cb) * .20 fArc.Size = UDim2.fromScale(la + .1, hc * .55 + .05) fArc.Position = UDim2.fromScale(.5, .42) arc.Size = UDim2.fromScale(la / (la + .1), hc * 2 / (hc * .55 + .05)) arc.Position = cb >= 0 and UDim2.fromScale(.5, 1 - .04 / (hc * .55 + .05) - hc / (hc * .55 + .05)) or UDim2.fromScale(.5, .04 / (hc * .55 + .05) + hc / (hc * .55 + .05)) end
    -- bras : angles ou point à toucher, coude et poignet en retard
    local pg = pas(S.poing, q.poing or (course > .5 and .9 or .32), dt) local haus = f[11] + souffle * .012
    for k, s in M do local n, c = k > 0 and "RS" or "LS", k > 0 and "RE" or "LE" local bal = -k * cos(w2) * marche * L(26, 46, course) local po_, pc = po[n], po[c] local va_ = po_ and V(po_[1], po_[2] or 0, po_[3] or 0) or V(3 + bal + souffle * 1.2, 0, k * (9 + 4 * course)) local pl = pc and pc[1] or (po_ and 14 or L(16, 82, course) + bal * .25)
      local ea, co_ = pas(S["e" .. k], va_, dt), pas(S["c" .. k], pl, dt) local pgn = pas(S["p" .. k], -S["c" .. k].v * .05 - S["e" .. k].v.X * .03, dt)
      local ep = tor * CN(k * .92, .42 + haus, 0) local bf = ep * AN(R(ea.X), R(ea.Y), R(ea.Z)) local cd = bf * CN(0, -.86, 0) * AN(R(max(0, co_)), 0, 0) local main = cd * CN(0, -.82, 0) * AN(R(clamp(pgn, -35, 35)), 0, 0) local cible = q.mainG if k > 0 then cible = q.mainD end local mi = pas(S["m" .. k], cible and 1 or 0, dt) if cible then s.cible = cible end
      if mi > .01 and s.cible then local vm = main.Position:Lerp(s.cible, clamp(mi, 0, 1)) local pc_, pm = ik(ep.Position, vm, .86, .82, tor:VectorToWorldSpace(V(k * .6, -1, .5))) cd = CFrame.lookAt(pc_, pm, tor.LookVector) * AN(pi / 2, 0, 0) main = cd.Rotation + pm bf = CFrame.lookAt(ep.Position, pc_, tor.LookVector) * AN(pi / 2, 0, 0) end
      local e_, m_ = cd.Position, main.Position N[s.ep] = CN(ep.Position) trace(s.bras, ep.Position, e_) trace(s.av, e_, m_) N[s.manche] = CFrame.lookAt(e_:Lerp(m_, .12), m_) * AN(0, pi / 2, 0) local pa = main * CN(0, -.24, 0) * AN(0, k * .9, 0) N[s.paume] = pa
      for i, d in s.doigts do local cu = (q.doigt == (k > 0 and "D" or "G") and i == 1) and 0 or pg if q.doigt == (k > 0 and "D" or "G") and i > 1 then cu = 1 end local b = pa * CN((i - 2) * .16 * -k, -.2, 0) * AN(cu * 1.5, 0, (i - 2) * .1 * -k * (1 - cu)) local j = b * CN(0, -.2, 0) * AN(cu * 1.5, 0, 0) trace(d[1], b.Position, j.Position) trace(d[2], j.Position, (j * CN(0, -.17, 0)).Position) end
      local pu_ = pa * CN(-k * .22, -.02, -.04) * AN(.5 + pg * .5, 0, -k * .7 * (1 - pg)) trace(s.pouce, pu_.Position, (pu_ * CN(0, -.24, 0)).Position) end
    -- jambes : pieds posés au sol, genoux calculés
    local D = L(.62, .36, course) local lg = foulee * D for k, s in M do local ph = (phi + (k > 0 and 0 or .5)) % 1 local z, y, pi_ if ph < D then local x = ph / D z = -lg / 2 + lg * x y = 0 pi_ = x < .18 and (1 - x / .18) * .35 or x > .7 and -(x - .7) / .3 * .75 or 0 else local x = (ph - D) / (1 - D) z = lg / 2 - lg * doux(x) y = sin(pi * x ^ .85) * L(.34, .95, course) pi_ = L(-.9 - .4 * course, .35, doux(x)) end
      local pied = V(k * L(.44, .30, marche), 0, k * .10 * repos) - V(dir.X, 0, dir.Z) * z * marche + V(0, y * marche + max(0, air - .12), .35 * min(air, 1)) local pit = pi_ * marche - min(air, 1) * .6 pied = pied:Lerp(V(k * .62, 0, -1.55), ass) pit = L(pit, .25, ass)
      local pf = B * CN(pied) * AN(0, -k * L(.22, .05, marche), 0) * AN(pit, 0, 0) local che = (pf * CN(0, .34, .16)).Position local ha = (hip * CN(k * .40, -.18, 0)).Position local ge, c2 = ik(ha, che, 1.06, .98, B:VectorToWorldSpace(V(k * L(.18, .5, ass), L(.1, 1, ass), -1))) trace(s.cu, ha, ge) trace(s.ti, ge, c2) N[s.ourlet] = CFrame.lookAt(c2:Lerp(ge, .12), ge) * AN(0, pi / 2, 0) local dec = c2 - che N[s.pied] = (pf * CN(0, .24, -.12)) + dec N[s.semelle] = (pf * CN(0, .10, -.12)) + dec end
    N[ombre] = CN(hip.X, sol + .04, hip.Z) * AN(0, 0, pi / 2) P[ombre].Transparency = clamp(.7 + air * .1, 0, 1)
    workspace:BulkMoveTo(P, N, Enum.BulkMoveMode.FireCFrameChanged) A.tc = tc end
  return A
end
