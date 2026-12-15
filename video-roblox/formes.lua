-- Formes propres fabriquées sur place (EditableMesh) : blocs à arêtes adoucies, mèches de cheveux, tubes. Rien à télécharger.
-- F.bloc(taille, {h=arrondi haut, b=arrondi bas, c=arrondi des arêtes verticales, eh/eb=évasement haut/bas}) -> MeshPart
-- F.compose(nom, function(M) M.bloc(cf, taille, o) M.meche({p1,p2,...}, {largeurs}, {épaisseurs}) end) -> une seule pièce, son décalage
local AS = game:GetService("AssetService")
local V, CN = Vector3.new, CFrame.new
local pi, sin, cos, max, min = math.pi, math.sin, math.cos, math.max, math.min
local F, cache = {}, {}

local function maille()
  local M = {p = {}, n = {}, t = {}}
  function M.s(p, n) M.p[#M.p + 1] = p M.n[#M.n + 1] = n return #M.p end
  function M.q(a, b, c, d) local t = M.t t[#t + 1] = {a, b, c} t[#t + 1] = {a, c, d} end
  function M.bloc(cf, s, o)
    o = o or {}
    local rh, rb, rc = o.h or .12, o.b or .12, o.c or .12
    local hx, hy, hz = s.X / 2, s.Y / 2, s.Z / 2
    local eh, eb = o.eh or 1, o.eb or 1
    local m, n = rc > .25 and 8 or 4, 4
    local rangs = {}
    local function rang(y, rentre, a) rangs[#rangs + 1] = {y, rentre, a} end
    if rh > 0 then for j = 0, n do local a = pi / 2 * (1 - j / n) rang(hy - rh + rh * sin(a), rh * (1 - cos(a)), a) end else rang(hy, 0, 0) end
    if rb > 0 then for j = 0, n do local a = -pi / 2 * j / n rang(-hy + rb + rb * sin(a), rb * (1 - cos(a)), a) end else rang(-hy, 0, 0) end
    local prec
    for _, r in rangs do
      local y, e, a = r[1], r[2], r[3]
      local k = eb + (eh - eb) * (y + hy) / (2 * hy)
      local rr = max(rc - e, .004)
      local l = {}
      for q = 0, 3 do for i = 0, m do
        local an = (q + i / m) * pi / 2
        local dx, dz = cos(an), sin(an)
        local sx, sz = (q == 0 or q == 3) and 1 or -1, q < 2 and 1 or -1
        l[#l + 1] = M.s(cf * V((sx * (hx - e - rr) + rr * dx) * k, y, (sz * (hz - e - rr) + rr * dz) * k), cf:VectorToWorldSpace(V(dx * cos(a), sin(a), dz * cos(a))))
      end end
      if prec then for i = 1, #l do local j = i % #l + 1 M.q(prec[i], prec[j], l[j], l[i]) end end
      prec = l r.l = l
    end
    for q, r in {rangs[1], rangs[#rangs]} do
      local nn = cf:VectorToWorldSpace(V(0, q == 1 and 1 or -1, 0))
      local c = M.s(cf * V(0, r[1], 0), nn)
      local l = {} for i, v in r.l do l[i] = M.s(M.p[v], nn) end
      for i = 1, #l do M.t[#M.t + 1] = {c, l[i], l[i % #l + 1]} end
    end
  end
  -- mèche : section ovale qui suit une courbe lissée ; haut = direction de l'épaisseur
  function M.meche(P, L, E, haut, ferme)
    local N = #P
    local nb = ferme and N * 4 or (N - 1) * 4
    local function pt(i) if ferme then return P[(i - 1) % N + 1] end return P[math.clamp(i, 1, N)] end
    local function cat(u) local i = math.floor(u) local f = u - i local a, b, c, d = pt(i), pt(i + 1), pt(i + 2), pt(i + 3) return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ^ 3) end
    local function lin(T, u) if type(T) == "number" then return T end local i = math.clamp(math.floor(u) + 1, 1, #T) return T[i] + (T[min(i + 1, #T)] - T[i]) * (u % 1) end
    local prec
    for s = 0, nb do
      local u = s / 4
      local p = cat(u)
      local d = cat(u + .02) - cat(u - .02)
      d = d.Magnitude < 1e-5 and V(0, 1, 0) or d.Unit
      local h = haut or V(0, 1, 0) if type(haut) == "function" then h = haut(p) end
      local x = d:Cross(h) x = x.Magnitude > .01 and x.Unit or V(1, 0, 0)
      local y = x:Cross(d).Unit
      local w, e = max(lin(L, u), .006), max(lin(E, u), .006)
      local l = {}
      for i = 0, 9 do local a = i / 10 * 2 * pi l[#l + 1] = M.s(p + x * cos(a) * w + y * sin(a) * e, (x * cos(a) / w + y * sin(a) / e).Unit) end
      if prec then for i = 1, 10 do local j = i % 10 + 1 M.q(prec[i], l[i], l[j], prec[j]) end
      elseif not ferme then local c = M.s(p, -d) for i = 1, 10 do M.t[#M.t + 1] = {c, l[i], l[i % 10 + 1]} end end
      prec = l
    end
  end
  return M
end

function F.compose(nom, f)
  local c = cache[nom]
  if not c then
    local M = maille() f(M)
    local a, b = M.p[1], M.p[1]
    for _, p in M.p do a = a:Min(p) b = b:Max(p) end
    local mil = (a + b) / 2
    local em = AS:CreateEditableMesh()
    local v, n = {}, {}
    for i, p in M.p do v[i] = em:AddVertex(p - mil) n[i] = em:AddNormal(M.n[i]) end
    for _, t in M.t do
      local x, y, z = M.p[t[1]], M.p[t[2]], M.p[t[3]]
      local g = (y - x):Cross(z - x)
      if g.Magnitude > 1e-9 then
        if g:Dot(M.n[t[1]] + M.n[t[2]] + M.n[t[3]]) < 0 then t = {t[1], t[3], t[2]} end
        local id = em:AddTriangle(v[t[1]], v[t[2]], v[t[3]])
        em:SetFaceNormals(id, {n[t[1]], n[t[2]], n[t[3]]})
      end
    end
    local fixe = AS:CreateEditableMeshAsync(Content.fromObject(em), {FixedSize = true}) em:Destroy() -- taille fixe : sinon 8 maillages au plus en Play
    local p = AS:CreateMeshPartAsync(Content.fromObject(fixe), {CollisionFidelity = Enum.CollisionFidelity.Box})
    p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.Material = Enum.Material.SmoothPlastic
    c = {p, CN(mil)} cache[nom] = c
  end
  return c[1]:Clone(), c[2]
end

function F.bloc(s, o)
  o = o or {}
  local nom = table.concat({s.X, s.Y, s.Z, o.h or .12, o.b or .12, o.c or .12, o.eh or 1, o.eb or 1}, "/")
  return F.compose(nom, function(M) M.bloc(CN(), s, o) end)
end

-- coiffures sculptées posées sur la tête. st : graine, desordre 0..1, devant/cote/dos (bas des mèches), pics, n, vague, avant
function F.coiffure(nom, st)
  return F.compose("coiffure" .. nom, function(M)
    local r = Random.new(st.graine or 1)
    local D = st.desordre or .2
    local function bord(a, k) return k / (math.abs(cos(a)) ^ 4 + math.abs(sin(a)) ^ 4) ^ .25 end
    M.bloc(CN(0, .5, .06), V(1.3, .42, 1.28), {h = .2, b = .05, c = .32})
    M.bloc(CN(0, .18, .42), V(1.3, .8, .56), {h = .1, b = .1, c = .24})
    local n = st.n or 17
    for i = 0, n - 1 do
      local a = i / n * 2 * pi + r:NextNumber(-.08, .08)
      local x, z = cos(a), sin(a)
      local bas = st.cote or .02
      if z < -.55 then bas = st.devant or .36 elseif z > .3 then bas = st.dos or -.4 end
      bas += r:NextNumber(-.07, .07) * (1 + D)
      local a2 = a + r:NextNumber(-.25, .25) * D * 2 + (st.vague or .12)
      local dir, d2 = V(x, 0, z), V(cos(a2), 0, sin(a2))
      local R0, R1 = bord(a, .63), bord(a2, .66)
      local sort_ = .05 + r:NextNumber(0, .22) * D
      M.meche({V(0, .66, .12) + dir * .1, dir * (R0 * .72) + V(0, .76 + .05 * D, 0), dir * (R0 + .03) + V(0, .56, 0), d2 * (R1 + .03) + V(0, (bas + .5) / 2, 0), d2 * (R1 + sort_) + V(0, bas, 0)},
        {.14, .19, .2, .16, .015}, {.08, .13, .1, .08, .012}, function(p) return V(p.X, max(0, (p.Y - .45) * 3), p.Z).Unit end)
    end
    local np = st.pics or 6
    for i = 1, np do
      local a = i * 2.4 + r:NextNumber(-.4, .4)
      local q = .1 + .34 * (i - 1) / np
      local b = V(cos(a) * q, .66, sin(a) * q + .05)
      local inc = V(cos(a) * .3, 1, sin(a) * .3 - (st.avant or .25)) * (.2 + .22 * D * r:NextNumber(.6, 1.3))
      M.meche({b - V(0, .1, 0), b + inc * .5, b + inc + V(0, 0, -.06)}, {.17, .13, .012}, {.15, .1, .012}, V(0, 0, 1))
    end
  end)
end
-- ombre douce au sol (ovales superposés) : stable quel que soit le niveau graphique de Studio. Renvoie la pièce et regle(opacité 0..1)
function F.ombre(parent, sx, sz, force)
  local p = Instance.new("Part") p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.CastShadow = false p.Transparency = 1 p.Size = V(sx, .02, sz) p.Name = "ombre"
  local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Top g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud = 30 g.LightInfluence = 0 g.Parent = p
  local l, dern = {}, nil
  for i = 1, 8 do local f = Instance.new("Frame") f.AnchorPoint = Vector2.new(.5, .5) f.Position = UDim2.fromScale(.5, .5) f.Size = UDim2.fromScale(1 - (i - 1) * .085, 1 - (i - 1) * .085) f.BackgroundColor3 = Color3.fromRGB(14, 16, 34) f.BorderSizePixel = 0 f.Parent = g local u = Instance.new("UICorner") u.CornerRadius = UDim.new(.5, 0) u.Parent = f l[i] = f end
  local function regle(k) k = math.floor(k * 40 + .5) / 40 if k ~= dern then dern = k for _, f in l do f.BackgroundTransparency = 1 - .085 * k * (force or 1) end end end
  regle(1) p.Parent = parent return p, regle
end
return F
