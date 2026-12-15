import json, re
C = [0, 6.6, 13.2, 19.55, 26.05, 31.75, 37.05, 43.4, 48.85, 55, 61.7, 67.1, 72.65, 78.45, 86]
films = [[f"rushes/s{i+1:02d}.mp4", a, b] for i, (a, b) in enumerate(zip(C, C[1:]))]
coupes = [float(x) for x in re.findall(r'F\.plan\(([\d.]+),', open('plans.lua').read())][1:]
S = []
def s(t, n, d, g): S.append([round(t, 2), n, d, g])
for t in (.3, .95, 1.6): s(t, 'sourd', .25, .3)
s(2.06, 'alarme', .7, .2); s(2.14, 'explose', .7, .5); s(2.5, 'pierre', .6, .5)
s(3.5, 'rafale', 3.1, .1); s(6.6, 'rafale', 4.7, .16); s(10.1, 'grince', .5, .2)
for t in (11.45, 12.3, 13.15, 14.0, 14.85): s(t, 'coeur', .6, .7)
t = 15.5
while t < 25.9: s(t, 'clic', .1, .16 if t < 19.5 else .42 if t < 23.8 else .1); t += .5
s(26.07, 'verre', .9, .75); s(26.07, 'sourd', .4, .8)
s(28.2, 'descente', .75, .12); s(28.98, 'verre', 1.1, 1.0); s(30.35, 'pierre', .4, .3)
for t in (29.7, 30.5, 31.2): s(t, 'coeur', .6, .7)
s(37.05, 'bourdon', 6.3, .14)
s(43.4, 'rafale', 5.4, .16); s(46.4, 'monte', 2.4, .10); s(50.3, 'monte', 2.6, .12); s(53, 'rafale', 2, .14)
s(55.95, 'pop', .25, .5); s(56.15, 'pop', .25, .35)
for i in range(5): s(61.85 + i * .36, 'pas', .25, .3)
s(66.45, 'clang', .7, .4); s(67.95, 'clang', .5, .22)
for t in (68.9, 69.6, 70.3, 72.3, 73, 73.6, 74.2, 74.8, 75.4, 76): s(t, 'coeur', .6, .8)
s(71.05, 'pierre', .6, .5); s(72.12, 'verre', .5, .3); s(72.65, 'grave', 3.8, .25)
for t in (78.6, 79.4, 80.15): s(t, 'coeur', .6, 1.0)
s(81.95, 'descente', 2.36, .2)
json.dump(dict(films=films, ralenti=.5, fin=86, fin_musique=84.3, silence=84.32, coupes=coupes, crf=23,
    titres=[[.12, 2.0, "40 DÉCIBELS MAX"], [26.1, 27.7, "BRUIT SUSPECT"], [47.0, 48.8, "IL FLOTTE ?"], [84.4, 86, "À SUIVRE"]],
    musique=[[0, 6.6, .75], [15.4, 23.85, .45], [26.05, 27.7, .2], [31.75, 43.4, .12], [43.4, 46.2, .5], [76.45, 78.4, .6], [78.45, 80.7, .06]],
    folie=[[72.65, 76.4]], boums=[[2.12, .9], [26.07, .8], [28.98, .5], [46.2, .6], [71.02, .6], [72.65, .6], [80.95, .4]],
    sons=S), open('projet.json', 'w'), ensure_ascii=False)
