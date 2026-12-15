-- Donne vie à un avatar R15 (côté Client) : visage animé, clignements, parole, regard, respiration.
-- local a = Vivant(modele, graine)  puis, à chaque image :  a.joue(t, "peur", enTrainDeParler, pointRegarde)
-- Émotions : neutre, joie, peur, surprise, colère, tristesse, confiance, malaise
local RS = game:GetService("RunService")
local E = { -- œil (hauteur, pupille), sourcil (hauteur, angle), bouche (largeur, hauteur, courbe : 1 sourit, -1 triste, 0 ouverte), tête (penchée, baissée), tremblement
  ferme = {.025,.08,0,-16,.26,.09,-1,0,.18,.03},
  neutre = {.30,.13,0,0,.22,.05,1,0,0,0}, joie = {.30,.14,-.05,-6,.38,.17,1,.08,-.06,0}, peur = {.40,.08,-.09,-20,.30,.17,0,0,.12,.035}, surprise = {.43,.10,-.13,0,.16,.21,0,0,-.10,0},
  ["colère"] = {.22,.13,.09,22,.28,.10,-1,0,.14,.012}, tristesse = {.26,.14,-.03,-18,.24,.09,-1,.10,.24,0}, confiance = {.22,.14,.02,10,.30,.09,1,-.12,-.08,0}, malaise = {.28,.10,-.04,-10,.26,.07,-1,.14,.06,.01},
}
local function cadre(p, c, rond) local f = Instance.new("Frame") f.AnchorPoint = Vector2.new(.5,.5) f.BackgroundColor3 = c f.BorderSizePixel = 0 f.Parent = p if rond then local u = Instance.new("UICorner") u.CornerRadius = UDim.new(rond,0) u.Parent = f end return f end
function Vivant(m, graine, o) o = o or {}
  local tete, noir, blanc = m.Head, Color3.fromRGB(26,20,24), Color3.new(1,1,1)
  local pl = Instance.new("Part") pl.Name = "Visage" pl.Size = Vector3.new(1.1, 1.1, .02) pl.Transparency = 1 pl.CanCollide = false pl.CanQuery = false pl.CastShadow = false pl.Anchored = true pl.Parent = m
  local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Front g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud = 400 g.LightInfluence = .85 g.Adornee = pl g.Parent = pl
  local f = cadre(g, blanc) f.BackgroundTransparency = 1 f.Size = UDim2.fromScale(1,1) f.Position = UDim2.fromScale(.5,.5)
  local function rond(p, c, sx, sy, x, y) local r = cadre(p, c, .5) r.Size = UDim2.fromScale(sx, sy) r.Position = UDim2.fromScale(x, y) return r end
  local y = {}
  for k = -1, 1, 2 do -- oeil : cil, blanc, iris cerclé, pupille, reflets
    local cil = cadre(f, noir, .5) local oe = cadre(f, blanc, .5) local bord = cadre(oe, Color3.fromRGB(34,44,66), .5)
    rond(bord, o.iris or Color3.fromRGB(104,146,186), .82, .82, .5, .5) rond(bord, noir, .48, .48, .5, .5) rond(bord, blanc, .3, .3, .34, .28) rond(bord, blanc, .13, .13, .68, .7)
    y[k] = {o = oe, p = bord, s = cadre(f, o.sourcil or Color3.fromRGB(38,28,28), .5), c = cil}
  end
  local bz = cadre(f, blanc) bz.BackgroundTransparency = 1 bz.ClipsDescendants = true local b = cadre(bz, Color3.fromRGB(74,22,30), .5) b.ClipsDescendants = true local langue = cadre(b, Color3.fromRGB(214,92,100), .5) local dents = cadre(b, Color3.fromRGB(250,250,248), .2)
  local act = {} for i = 1, 10 do act[i] = E.neutre[i] end
  local A, dernier = {}, 0
  function A.joue(t, emo, parle, regarde, tc) tc = tc or tete.CFrame
    local q = E[emo] or E.neutre local dt = math.clamp(math.abs(t - dernier), 0, .2) dernier = t
    for i = 1, 10 do act[i] += (q[i] - act[i]) * (1 - math.exp(-14 * dt)) end
    local c = (t + graine * 1.37) % 3.1 local cli = c < .14 and math.abs(c - .07) / .07 or 1
    local lx, ly = math.sin(t * .7 + graine) * .25, 0
    if regarde then local v = tc:PointToObjectSpace(regarde).Unit lx, ly = math.clamp(v.X * 1.4, -1, 1), math.clamp(v.Y * 1.4, -1, 1) end
    for k, e in y do
      local sy = math.max(act[1] * .84 * cli, .02)
      e.o.Size = UDim2.fromScale(.215, sy) e.o.Position = UDim2.fromScale(.5 + k * .19, .46) e.o.BackgroundTransparency = sy > .05 and 0 or 1 e.p.Visible = sy > .05
      e.c.Size = UDim2.fromScale(.25, sy + .035) e.c.Position = UDim2.fromScale(.5 + k * .192, .447)
      local d = 417 * (.1 + act[2] * .42) e.p.Size = UDim2.new(0, d, 0, math.min(d * 1.08, sy * 420)) e.p.Position = UDim2.fromScale(.5 + lx * .15, .5 - ly * .16 * cli)
      e.s.Size = UDim2.fromScale(.25, .052) e.s.Position = UDim2.fromScale(.5 + k * .195, .245 + act[3]) e.s.Rotation = act[4] * -k
    end
    local ouv = parle and (.05 + .13 * math.abs(math.sin(t * 17 + graine) * math.sin(t * 7.3))) or 0
    local haut, co = math.max(act[6] * .8, ouv), parle and 0 or act[7]
    bz.Size = UDim2.fromScale(act[5] * .86, haut) bz.Position = UDim2.fromScale(.5, .755)
    b.Size = UDim2.fromScale(1, 1 + math.clamp(math.abs(co), 0, 1)) b.Position = UDim2.fromScale(.5, .5 - co * .5) -- sourire : moitié basse d'un ovale ; tristesse : moitié haute
    local gr = haut > .1 and co > -.3
    langue.Size = UDim2.fromScale(.66, .42) langue.Position = UDim2.fromScale(.5, .98) langue.Visible = gr
    dents.Size = UDim2.fromScale(.74, .26) dents.Position = UDim2.fromScale(.5, co > .3 and .55 or .1) dents.Visible = gr
    pl.CFrame = tc * CFrame.new(0, 0, -.626)
  end
  function A.fin() pl:Destroy() end
  return A
end
