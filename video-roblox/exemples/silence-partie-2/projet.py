# La règle du silence total, partie 2 : écrit projet.json et mots.json (temps des plans = temps de la voix ; tout est décalé de D par le récap)
import json, re
D = 2.5
C = [0, 5.95, 10.56, 16.42, 22.94, 29.8, 35, 41.68, 46.95, 52.95, 58.15, 63.75, 69.36, 75.08, 79.6]
# RÉCAP « PRÉCÉDEMMENT » : extraits des rushes de la partie précédente [film, instant dans le film], désaturés, flash blanc à la fin
FL = 'hue=s=0.3,eq=gamma=1.4:contrast=0.95,gblur=sigma=1.2,vignette=PI/5,colorbalance=bs=.06:bm=.04'
RECAP = [('s01', 2.12), ('s08', 47.6 - 43.4), ('s13', 73.25 - 72.65), ('s14', 82.55 - 78.45)]; q = D / len(RECAP)
films = [[f'rushes/{n}.mp4', round(i * q, 3), round((i + 1) * q, 3), round(t, 2), FL + (f',fade=t=out:st={q-.14:.2f}:d=0.14:color=white' if i == 3 else '')] for i, (n, t) in enumerate(RECAP)]
for i, (a, b) in enumerate(zip(C, C[1:])): films.append([f'rushes/v{i+1:02d}.mp4', round(a + D, 2), round(b + D, 2), 0] + (['fade=t=in:st=0:d=0.14:color=white'] if i == 0 else []))
coupes = [round(i * q, 3) for i in range(1, 4)] + [round(float(x) + D, 2) for x in re.findall(r'F\.plan\(([\d.]+),', open('plans.lua').read())]
S = []
def s(t, n, d, g): S.append([round(t + D, 2), n, d, g])
def d(l): return [[round(a + D, 2), round(b + D, 2), *r] for a, b, *r in l]
for i in range(4): s(i * q - D, 'coeur', .6, .7 + .08 * i)
s(-D, 'vapeur', D, .06); s(-D + .1, 'pierre', .5, .35); s(-D + q, 'monte', .6, .12); s(-.6, 'descente', .6, .22)
s(.5, 'clang', 1, .9); s(.52, 'sourd', .5, .9); s(.74, 'clang', .5, .3); s(.95, 'clang', .4, .16)
s(2.35, 'monte', 1.3, .14); s(3.9, 'bourdon', 4.6, .07); s(5.95, 'rafale', 2.9, .16)
s(10.76, 'clap', .2, 1.5); s(10.77, 'explose', .5, .35); s(10.85, 'monte', 1.7, .16)
s(14.72, 'clap', .2, .9); s(15.2, 'clap', .2, 1.0); s(14.75, 'monte', .8, .12); s(15.7, 'descente', .7, .10)
s(17.4, 'rafale', 2.3, .3); s(20.12, 'sourd', .3, .7); s(20.14, 'verre', .5, .18); s(21.5, 'grince', .5, .08)
s(23, 'rafale', 2.7, .16)
for t in (23.1, 23.7, 24.3): s(t, 'clic', .1, .3)
s(25.7, 'rafale', 4.1, .5); s(25.75, 'descente', 1.2, .08); s(29.8, 'rafale', 3.5, .2)
for t in (30.1, 31, 31.9, 32.8): s(t, 'bip', .2, .28); s(t + .02, 'sourd', .25, .3)
s(34.5, 'sourd', .3, .5); s(35.1, 'servo', .5, .16); s(35.8, 'servo', .5, .16); s(36.4, 'clang', .4, .2)
s(37, 'bourdon', 3, .22); s(37.3, 'zap', .3, .2); s(38.2, 'zap', .3, .2)
s(40.2, 'grince', 1.4, .28); s(41.7, 'grince', 1.9, .36)
for t in (40.6, 41.2, 42.1, 42.8, 43.3): s(t, 'zap', .25, .25)
s(43.75, 'clang', .9, .9); s(43.75, 'zap', .6, .6); s(44.32, 'clang', 1, .8); s(44.33, 'explose', .8, .6); s(44.4, 'grave', 3.5, .3)
s(45.45, 'alarme', 3, .3); s(48.5, 'alarme', 4.4, .12)
s(50.2, 'piston', .4, .5); s(50.3, 'servo', 1.1, .22); s(51.76, 'explose', .8, .7); s(51.76, 'clang', .8, .5); s(52, 'scan', .9, .12)
s(53, 'servo', .5, .25); s(53.6, 'servo', .4, .2); s(54.02, 'servo', .25, .35); s(54.3, 'bip', .2, .5); s(54.55, 'bip', .2, .5); s(54.9, 'bourdon', 1.6, .2)
for i in range(6): s(56.6 + i * .24, 'pas', .2, .4)
for t in (58.3, 59.0, 59.7, 60.35): s(t, 'coeur', .6, 1.0)
for t in (60.95, 61.6): s(t, 'pas', .3, .6); s(t, 'sourd', .4, .8)
s(62.5, 'servo', .55, .4); s(63.12, 'bip', .25, .8); s(63.4, 'bip', .25, .8); s(63.8, 'scan', 1.5, .12)
for t in (64.0, 64.6, 65.1): s(t, 'coeur', .5, 1.0)
s(65.55, 'servo', .4, .3); s(65.9, 'monte', .9, .35); s(66.85, 'explose', .7, .5); s(66.85, 'zap', .7, .5); s(66.9, 'bourdon', 6.5, .28); s(67, 'monte', 1.2, .12)
for t in (70.2, 71.2): s(t, 'zap', .3, .16)
for t in (72.35, 72.95): s(t, 'explose', .5, .5); s(t, 'clang', .4, .25)
s(73.6, 'glitch', .9, .18); s(74.6, 'glitch', .4, .12); s(75.2, 'piston', .4, .5); s(75.25, 'grince', .7, .25); s(76.05, 'clang', .4, .35)
s(76.1, 'glitch', 1.5, .14); s(76.4, 'coeur', .5, 1.1); s(77.1, 'monte', .62, .25)
json.dump(dict(films=films, ralenti=.5, fin=round(79.5 + D, 2), voix_debut=D, fin_musique=77.7 + D, silence=round(77.76 + D, 2), coupes=coupes, crf=23,
    discrets=[[.1, D - .1, 'PRÉCÉDEMMENT']],
    titres=d([[2.85, 3.85, 'JE FLOTTE VRAIMENT ?'], [11.9, 13.5, 'LE SON = GRAVITÉ'], [30.2, 31.45, 'SILENCE TOTAL'], [45.55, 46.9, 'ALERTE'], [77.85, 79.5, "C'EST FINI ?"]]),
    musique=[[0, D - .05, .12]] + d([[0, 10.6, .5], [16.42, 25.6, .6], [29.8, 33.3, .25], [58.15, 60.9, .08], [62.35, 65.4, .12], [69.4, 73.5, .5], [75.1, 77.7, .35]]),
    folie=d([[44.4, 52.9], [66.6, 69.3]]), boums=[[round(t + D, 2), g] for t, g in [[0, .5], [.5, .8], [10.76, .8], [15.2, .4], [25.7, .5], [44.32, 1], [45.45, .7], [51.76, 1], [63.1, .5], [66.85, .9], [73.52, .5], [76.05, .6]]],
    sons=S), open('projet.json', 'w'), ensure_ascii=False)
m = json.load(open('mots_voix.json'))
for x in m:
    x['t'] = round(x['t'] + D, 2)
    if 'f' in x: x['f'] = round(x['f'] + D, 2)
json.dump(m, open('mots.json', 'w'), ensure_ascii=False)
