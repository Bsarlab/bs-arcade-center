-- Personnages de « La règle du silence total »
local V, CN, AN, C, R = Vector3.new, CFrame.new, CFrame.Angles, Color3.fromRGB, math.rad
local X = require(game.ReplicatedStorage.formes)
local peau = C(248,200,112)
local P = {}

P.Leo = {nom = "Leo", peau = peau, haut = C(64,172,250), bas = C(62,66,78), chaussures = C(244,246,250), semelle = C(64,172,250), sourcil = C(24,22,28), iris = C(96,140,180), graine = 1.4, tenue = function(T, B)
  local p, d = X.coiffure("leo", {graine = 7, desordre = .25, devant = .45, cote = .06, dos = -.3, pics = 7, n = 18, vague = .2})
  T(p, d, C(30,28,36))
  for i, h in {.2, .42, .62, .34, .16} do B(X.bloc(V(.1, h, .06), {h = .03, b = .03, c = .03}), CN((i - 3) * .17, .08, -.5), C(250,252,255)) end
  local a, ad = X.compose("arceau", function(M)
    local l = {}
    for i = 0, 9 do local x = R(-60 + i / 9 * 300) l[#l + 1] = V(math.cos(x) * .76, .04 + .2 * math.min(0, math.sin(x) + .1), math.sin(x) * .66) end
    M.meche(l, .085, .07, V(0, 1, 0))
  end)
  B(a, CN(0, .9, .02) * ad, C(34,36,46))
  for k = -1, 1, 2 do
    B(X.bloc(V(.44, .24, .44), {h = .07, b = .07, c = .21}), CN(k * .5, .6, -.63) * AN(R(72), R(k * 14), 0), C(34,36,46))
    B(X.bloc(V(.3, .1, .3), {h = .04, b = .04, c = .14}), CN(k * .52, .64, -.75) * AN(R(72), R(k * 14), 0), C(64,220,255))
  end
end}

P.Marc = {nom = "Marc", peau = peau, haut = C(226,38,44), bas = C(30,30,36), chaussures = C(52,50,58), semelle = C(236,236,240), ceinture = C(92,58,34), boucle = C(214,180,90), sourcil = C(88,52,30), iris = C(128,96,62), graine = 3.1, tenue = function(T, B)
  local p, d = X.coiffure("marc", {graine = 23, desordre = 1, devant = .43, cote = -.02, dos = -.36, pics = 11, n = 16, vague = -.15, avant = .1})
  T(p, d, C(112,68,38))
  local l, ld = X.compose("lunettes", function(M)
    local w, h = .185, .165
    for k = -1, 1, 2 do
      local c = k * .235
      M.meche({V(c - w, 0, -.72), V(c - w, h, -.72), V(c, h * 1.06, -.73), V(c + w, h, -.72), V(c + w, 0, -.72), V(c + w, -h, -.72), V(c, -h * 1.06, -.73), V(c - w, -h, -.72)}, .028, .028, V(0, 0, 1), true)
      M.meche({V(k * .43, .06, -.71), V(k * .6, .07, -.6), V(k * .67, .07, -.2), V(k * .68, .05, .1)}, .028, .035, V(0, 1, 0))
    end
    M.meche({V(-.05, .05, -.72), V(0, .08, -.74), V(.05, .05, -.72)}, .026, .026, V(0, 0, 1))
  end)
  T(l, CN(0, .03, .02) * ld, C(22,22,28))
  B(X.bloc(V(2.075, .2, 1.035), {h = .02, b = .02, c = .13}), CN(0, .12, 0), C(250,236,226))
end}

P.Passant = {nom = "Passant", peau = peau, haut = C(64,186,96), bas = C(64,92,160), chaussures = C(244,244,248), semelle = C(240,170,40), sourcil = C(150,96,40), iris = C(90,130,90), graine = 5.2, tenue = function(T, B)
  local p, d = X.coiffure("pas", {graine = 41, desordre = .5, devant = .42, cote = -.2, dos = -.55, pics = 10, n = 18})
  T(p, d, C(214,150,62))
end}
-- Robot Patrouilleur : métal gris, œil rouge unique, antenne rouge, trappe sur le torse (pièces nommées : oeil, halo, trappe, onde)
P.Robot = {nom = "Robot", sansvisage = true, echelle = 1.32, peau = C(112,120,134), haut = C(140,148,162), bas = C(26,27,33), chaussures = C(44,46,54), semelle = C(16,16,20), ceinture = C(20,20,26), boucle = C(255,44,54), graine = 9, tenue = function(T, B)
  local n, g, r = C(18,19,24), C(168,176,190), C(255,36,46)
  T(X.bloc(V(1.34,.36,1.34), {h=.12,b=.03,c=.3}), CN(0,.5,0), g) T(X.bloc(V(1.3,.26,1.28), {h=.03,b=.1,c=.3}), CN(0,-.52,0), C(84,90,104))
  T(X.bloc(V(1.2,.66,.2), {h=.08,b=.08,c=.09}), CN(0,.02,-.6), n)
  T(X.bloc(V(.62,.12,.62), {h=.03,b=.03,c=.3}), CN(0,.02,-.69) * AN(R(90),0,0), C(62,66,78))
  T(X.bloc(V(.46,.14,.46), {h=.05,b=.03,c=.22}), CN(0,.02,-.73) * AN(R(90),0,0), r, "Neon").Name = "oeil" T(X.bloc(V(.13,.05,.13), {h=.02,b=.01,c=.06}), CN(.08,.1,-.81) * AN(R(90),0,0), C(255,255,255), "Neon")
  for k = -1, 1, 2 do T(X.bloc(V(.5,.18,.5), {h=.05,b=.03,c=.24}), CN(k*.68,0,.02) * AN(0,0,R(-k*90)), C(62,66,78)) T(X.bloc(V(.22,.2,.22), {h=.04,b=.02,c=.1}), CN(k*.76,0,.02) * AN(0,0,R(-k*90)), r, "Neon") end
  T(X.bloc(V(.3,.12,.3), {h=.04,b=.02,c=.14}), CN(0,.72,.1), C(62,66,78)) T(X.bloc(V(.08,.85,.08), {h=0,b=0,c=.035}), CN(0,1.15,.1), C(200,40,48)) T(X.bloc(V(.28,.28,.28), {h=.13,b=.13,c=.14}), CN(0,1.66,.1), r, "Neon").Name = "oeil"
  B(X.bloc(V(1.42,1.22,.14), {h=.06,b=.06,c=.06}), CN(0,.06,-.52), C(84,90,104)) B(X.bloc(V(1.14,.94,.05), {h=.02,b=.02,c=.02}), CN(0,.06,-.59), C(8,8,12))
  for i = 0, 6 do B(V(.08,.3,.03), CN(-.42 + i * .14,.06,-.62), r, "Neon").Name = "onde" end
  B(X.bloc(V(1.16,.96,.09), {h=.03,b=.03,c=.04}), CN(0,.06,-.67), g).Name = "trappe" B(X.bloc(V(.5,.1,.06), {h=.02,b=.02,c=.02}), CN(0,-.28,-.73), n).Name = "trappe" B(V(.16,.16,.03), CN(.4,.38,-.725), r, "Neon").Name = "trappe"
  for k = -1, 1, 2 do B(X.bloc(V(1.16,.34,1.2), {h=.14,b=.04,c=.18}), CN(k*1.5,.84,0), g) B(V(.5,.06,.04), CN(k*1.5,.8,-.61), r, "Neon") end
  B(X.bloc(V(1.5,1.2,.5), {h=.1,b=.1,c=.1}), CN(0,.05,.7), C(62,66,78)) for k = -1, 1, 2 do B(X.bloc(V(.42,.3,.42), {h=.04,b=.04,c=.2,eb=1.2}), CN(k*.42,-.66,.74), n) end
end}
return P