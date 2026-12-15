-- Donne vie à un avatar R15 (côté Client) : visage animé, clignements, parole, regard, respiration.
-- local a = Vivant(modele, graine)  puis, à chaque image :  a.joue(t, "peur", enTrainDeParler, pointRegarde)
-- Émotions : neutre, joie, peur, surprise, colère, tristesse, confiance, malaise
local RS = game:GetService("RunService")
local E = { -- œil (hauteur, pupille), sourcil (hauteur, angle), bouche (largeur, hauteur, courbe : 1 sourit, -1 triste, 0 ouverte), tête (penchée, baissée), tremblement
  neutre = {.30,.13,0,0,.22,.05,1,0,0,0}, joie = {.30,.14,-.05,-6,.38,.17,1,.08,-.06,0}, peur = {.40,.08,-.09,-20,.30,.17,0,0,.12,.035}, surprise = {.43,.10,-.13,0,.16,.21,0,0,-.10,0},
  ["colère"] = {.22,.13,.09,22,.28,.10,-1,0,.14,.012}, tristesse = {.26,.14,-.03,-18,.24,.09,-1,.10,.24,0}, confiance = {.22,.14,.02,10,.30,.09,1,-.12,-.08,0}, malaise = {.28,.10,-.04,-10,.26,.07,-1,.14,.06,.01},
}
local function cadre(p, c, rond) local f = Instance.new("Frame") f.AnchorPoint = Vector2.new(.5,.5) f.BackgroundColor3 = c f.BorderSizePixel = 0 f.Parent = p if rond then local u = Instance.new("UICorner") u.CornerRadius = UDim.new(rond,0) u.Parent = f end return f end
function Vivant(m, graine)
  local tete, noir, blanc = m.Head, Color3.fromRGB(24,20,24), Color3.new(1,1,1)
  for _, d in tete:GetDescendants() do if d:IsA("Decal") or d:IsA("SurfaceAppearance") then d:Destroy() end end
  if tete:IsA("MeshPart") then tete.TextureID = "" end
  local pl = Instance.new("Part") pl.Name = "Visage" pl.Size = Vector3.new(tete.Size.X*.92, tete.Size.Y*.92, .02) pl.Transparency = 1 pl.CanCollide = false pl.CanQuery = false pl.Massless = true pl.Anchored = true pl.Parent = m
  local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Front g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud g.PixelsPerStud = 240 g.LightInfluence = .6 g.Adornee = pl g.Parent = pl
  local f = cadre(g, blanc) f.BackgroundTransparency = 1 f.Size = UDim2.fromScale(1,1) f.Position = UDim2.fromScale(.5,.5)
  local y = {} for k = -1, 1, 2 do local o = cadre(f, blanc, .5) local p = cadre(o, noir, .5) local r = cadre(p, blanc, .5) r.Size = UDim2.fromScale(.35,.35) r.Position = UDim2.fromScale(.35,.28) o.ClipsDescendants = true y[k] = {o=o,p=p,s=cadre(f, noir, .5)} end
  local b = cadre(f, noir, .5) local langue = cadre(b, Color3.fromRGB(215,80,90), .5) b.ClipsDescendants = true local cache = cadre(f, m.Head.Color)
  local cou = m:FindFirstChild("Neck", true) local cible, act, et = CFrame.new(), {}, E.neutre for i = 1, 10 do act[i] = et[i] end
  local lien = RS.PreSimulation:Connect(function() if cou and cou.Parent then cou.Transform = cible * cou.Transform end end)
  local A, dernier = {}, 0
  function A.joue(t, emo, parle, regarde)
    local q = E[emo] or E.neutre local dt = math.clamp(math.abs(t - dernier), 0, .2) dernier = t
    for i = 1, 10 do act[i] += (q[i] - act[i]) * (1 - math.exp(-14 * dt)) end
    local c = (t + graine * 1.37) % 3.1 local cli = c < .14 and math.abs(c - .07) / .07 or 1
    local lx, ly = math.sin(t * .7 + graine) * .25, 0
    if regarde then local v = tete.CFrame:PointToObjectSpace(regarde).Unit lx, ly = math.clamp(v.X * 1.4, -1, 1), math.clamp(v.Y * 1.4, -1, 1) end
    for k, o in y do local h = act[1] * cli o.o.Size = UDim2.fromScale(.23, math.max(h, .025)) o.o.Position = UDim2.fromScale(.5 + k * .19, .44)
      o.p.Size = UDim2.new(0, act[2] * 290, 0, act[2] * 330) o.p.Position = UDim2.fromScale(.5 + lx * .22, .5 - ly * .2)
      o.s.Size = UDim2.fromScale(.25, .055) o.s.Position = UDim2.fromScale(.5 + k * .19, .25 + act[3]) o.s.Rotation = act[4] * -k end
    local ouv = parle and (.05 + .13 * math.abs(math.sin(t * 17 + graine) * math.sin(t * 7.3))) or 0
    local haut = math.max(act[6], ouv) b.Size = UDim2.fromScale(act[5], haut) b.Position = UDim2.fromScale(.5, .74) langue.Size = UDim2.fromScale(.7, .5) langue.Position = UDim2.fromScale(.5, 1) langue.Visible = haut > .12
    cache.Visible = math.abs(act[7]) > .3 and not parle cache.Size = UDim2.fromScale(act[5] * 1.05, haut * .5) cache.Position = UDim2.fromScale(.5, .74 - haut * .27 * (act[7] > 0 and 1 or -1))
    local tr = act[10] cible = CFrame.Angles(-act[9] + math.sin(t * 2.1 + graine) * .03 + (parle and math.sin(t * 9) * .05 or 0) + (ly * .25), -lx * .55, act[8] + math.sin(t * 41) * tr)
    pl.CFrame = tete.CFrame * CFrame.new(0, 0, -tete.Size.Z / 2 - .015)
  end
  function A.corps(t, emo) local r = math.sin(t * 2.4 + graine) * .035 return CFrame.new(math.sin(t * 47) * (E[emo] or E.neutre)[10], r, 0) * CFrame.Angles(0, 0, math.sin(t * 1.1 + graine) * .025) end -- à multiplier à la position : respiration, balancement, tremblement
  function A.fin() lien:Disconnect() pl:Destroy() end
  return A
end
