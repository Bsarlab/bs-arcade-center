-- Moteur de film (côté Client, mode Play), à coller après acteurs.lua :  local F = Film()
-- F.acteurs.Alex = Acteur(F.dossier, {...})   F.decors.Cellule = dossier   F.avant = function() ... end (remise à zéro du décor à chaque coupe)
-- F.plan(debut, fin, "Cellule", function(u, t, d) F.lumiere(...) F.cam(...) F.acteurs.Alex.joue(t, cf, {...}) end)   u : temps dans le plan, t : temps du film
-- F.tourne(a, b) entre video_capture start et stop : écran vert 1,4 s, film au ralenti x0,5, 7 s de marge (Studio perd la fin des films)
function Film()
  local RS, Li = game:GetService("RunService"), game:GetService("Lighting") local V = Vector3.new
  local F = {plans = {}, acteurs = {}, decors = {}, dossier = Instance.new("Folder")} F.dossier.Name = "Film" F.dossier.Parent = workspace
  for _, n in {"Baseplate", "SpawnLocation"} do if workspace:FindFirstChild(n) then workspace[n]:Destroy() end end
  for _, x in Li:GetChildren() do if not x:IsA("Sky") then x:Destroy() end end local CC = Instance.new("ColorCorrectionEffect", Li) Li.GlobalShadows = true Li.ShadowSoftness = .45 Li.EnvironmentSpecularScale = .08 Li.EnvironmentDiffuseScale = .35
  local BL = Instance.new("BloomEffect") BL.Intensity = .35 BL.Size = 20 BL.Threshold = 1.6 BL.Parent = Li local DO = Instance.new("DepthOfFieldEffect") DO.FarIntensity = 0 DO.NearIntensity = 0 DO.Parent = Li
  function F.soleil(sens) Li.ClockTime = 12.6 Li.GeographicLatitude = sens < 0 and -14 or 60 end F.soleil(-1) -- éclaire les visages : -1 s'ils regardent vers -Z, 1 vers +Z
  -- lumière de studio : amb (ambiance), force (soleil), heure et lat (sa position), expo, teinte, contraste, sat, brume {début, fin, couleur}, flou {distance nette, rayon, force}
  function F.studio(o)
    Li.Ambient = o.amb Li.OutdoorAmbient = o.amb Li.Brightness = o.force or 2 Li.ExposureCompensation = o.expo or 0 Li.ClockTime = o.heure or 14 Li.GeographicLatitude = o.lat or -20
    CC.TintColor = o.teinte or Color3.new(1,1,1) CC.Contrast = o.contraste or .05 CC.Saturation = o.sat or .1
    local b = o.brume or {1e5, 1e6, Color3.new()} Li.FogStart = b[1] Li.FogEnd = b[2] Li.FogColor = b[3]
    local d = o.flou DO.Enabled = d ~= nil if d then DO.FocusDistance = d[1] DO.InFocusRadius = d[2] DO.FarIntensity = d[3] end
  end
  function F.doux(u, a, b) local x = math.clamp((u - a) / (b - a), 0, 1) return x * x * (3 - 2 * x) end
  function F.tremble(t, a) return V(math.noise(t * 9, 1) * a, math.noise(t * 9, 7) * a, math.noise(t * 9, 13) * a) end
  function F.cam(p, l, fov, roulis) local c = workspace.CurrentCamera c.CameraType = Enum.CameraType.Scriptable c.CFrame = CFrame.lookAt(p, l) * CFrame.Angles(0, 0, math.rad(roulis or 0)) c.Focus = CFrame.new(l) c.FieldOfView = fov or 55 end
  function F.lumiere(ambiance, force, expo, teinte, contraste, sat) Li.Ambient = ambiance Li.OutdoorAmbient = ambiance Li.Brightness = force or 1 Li.ExposureCompensation = expo or .15 CC.TintColor = teinte or Color3.new(1, 1, 1) CC.Contrast = contraste or .04 CC.Saturation = sat or .08 end
  function F.plan(a, b, decor, f) table.insert(F.plans, {a = a, b = b, d = decor, f = f}) table.sort(F.plans, function(x, y) return x.a < y.a end) end
  local cour, der, fin = nil, 0, 1e9
  local function joue(p, t) for _, a in F.acteurs do if not a.suivi then local j = a.joue a.suivi = true a.joue = function(...) a.vu = true j(...) end end a.vu = false end p.f(t - p.a, t, p.b - p.a) for _, a in F.acteurs do if not a.vu then a.cache() end end end
  function F.image(t) t = math.min(t, fin - .004) local p = F.plans[#F.plans] for _, q in F.plans do if t < q.b then p = q break end end
    if p ~= cour or t < der then cour = p for n, d in F.decors do local w = n == p.d and workspace or nil if d.Parent ~= w then d.Parent = w end end if F.avant then F.avant() end for _, a in F.acteurs do a.cache() end for s = 24, 1, -1 do joue(p, p.a - s / 30) end end der = t joue(p, t) end
  local vert = Instance.new("Part") vert.Anchored = true vert.CanCollide = false vert.Size = V(8, 8, .1) vert.Color = Color3.fromRGB(0, 255, 0) vert.Material = Enum.Material.Neon
  pcall(function() RS:UnbindFromRenderStep("film") end)
  RS:BindToRenderStep("film", 3000, function(dt) if not F.t then return end if F.vitesse then F.t += dt * F.vitesse if F.t >= fin then F.vitesse = nil end end local ok, e = pcall(F.image, F.t) if not ok then F.erreur = e end local w = F.synchro and F.dossier or nil vert.CFrame = workspace.CurrentCamera.CFrame * CFrame.new(0, 0, -1) if vert.Parent ~= w then vert.Parent = w end end)
  function F.eteint() for _, r in {workspace, table.unpack((function() local l = {} for _, d in F.decors do l[#l + 1] = d end return l end)())} do for _, x in r:GetDescendants() do if x:IsA("Light") then x.Enabled = false end end end end
  function F.tourne(a, b, vitesse, marge) F.eteint() F.vitesse = nil cour = nil F.erreur = nil fin = b F.synchro = true F.t = a task.wait(1.4) F.synchro = false F.vitesse = vitesse or .5 while F.vitesse do task.wait(.1) end task.wait(marge or 7) return a .. "-" .. b .. " " .. tostring(F.erreur) end
  function F.verifie() local r = {} for _, p in F.plans do for _, k in {.02, .5, .98} do local ok, e = pcall(F.image, p.a + (p.b - p.a) * k) if not ok then table.insert(r, p.a .. " " .. e) break end end task.wait() end return #F.plans .. " plans\n" .. table.concat(r, "\n") end
  -- décor rangé dans le fichier Studio (studio.py) : F.charge("Cellule", "prison") ; les pièces mobiles se retrouvent par leur nom
  function F.charge(nom, serie) local s = game.ReplicatedStorage:WaitForChild("decors"):FindFirstChild((serie and serie .. "_" or "") .. nom) local b = game:GetService("HttpService"):JSONDecode('{"m":null,"t":"buffer","zbase64":"' .. s.Value .. '"}') local d = game:GetService("SerializationService"):DeserializeInstancesAsync(b)[1] d.Name = nom F.decors[nom] = d return d end
  return F
end
