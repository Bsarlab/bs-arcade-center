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
return P
