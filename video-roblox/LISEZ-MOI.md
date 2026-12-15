# Tourner une vidéo de la Veille vidéo dans Roblox Studio

Entrées : la fiche de tournage (table D1 `veille_idees`, `json.scripts[]`, ou texte collé) et la voix `.wav` (bouton « Créer la voix »).
Sortie : MP4 1080×1920, sous-titres mot à mot, musique et bruitages fabriqués par le script.
But : que l'image ait l'air de sortir d'un vrai studio d'animation. Personnages naturels d'abord, décor ensuite.

## Fichiers
- `acteurs.lua` : personnages arrondis (mains à doigts, yeux en volume, paupières, bouche) et mouvement simulé. Remplace `vivant.lua` (ancienne méthode, gardée pour mémoire).
- `film.lua` : plans, caméra, lumière, écran vert de synchro, tournage au ralenti.
- `decors/<serie>/*.b64` : décors déjà construits. `prison` : Cellule (0,1000,0), Couloir (600,1000,0), Machines (1200,1000,0).
- `studio.py` : range le tout dans un lieu Studio prêt à ouvrir, pour ne pas recoller le code (gros gain de tokens).
- `aligne.py`, `montage.py`, `planche.py` (planche contact), `projet.exemple.json`.

## Étapes
1. **Caler la voix.** `pip install espeakng-loader librosa soundfile` ; `texte.txt` = une ligne par plan (texte exact, sans saut de ligne final) ; `voix.wav` ; `python3 aligne.py` → `mots.json`. Couper dans les silences affichés, juste avant le début de phrase ; un plan de plus de 4 s se coupe en deux cadrages.
2. **Ouvrir Studio.** `python3 studio.py studio-video.rbxlx prison`, le copier dans `~/Movies/Videos Roblox/`, puis `open_place` (un seul lieu ouvert à la fois : demander avant de fermer celui de l'utilisateur). Passer en Play. Côté **Client** : `_G.Acteur = require(game.ReplicatedStorage.acteurs)`, `_G.F = require(game.ReplicatedStorage.film)()`, `_G.F.charge("Cellule", "prison")`. Sinon, coller `acteurs.lua` puis `film.lua` avec `execute_luau`.
   `_G` garde tout d'un appel à l'autre. Ne pas compter sur les corps, animations et cheveux hébergés par Roblox : le réseau de l'utilisateur les refuse (`TlsVerificationFail`). Les acteurs n'en ont pas besoin.
3. **Créer les acteurs** d'après la fiche : couleurs, `coiffure`, `accessoire`, `badge`. Voir l'en-tête de `acteurs.lua`.
4. **Écrire les plans** avec `F.plan(...)`, puis `F.verifie()`. Essai complet en accéléré (`F.tourne(0, fin, 3.4, 1)`) → `planche.py` → corrections → tournage final.
5. **Filmer.** Pour chaque morceau : `video_capture` start, `F.tourne(a, b)`, `video_capture` stop. **6 à 7 s de film au plus par morceau**, coupé sur un changement de plan : au-delà, Studio perd la fin. 15 images/s filmées à ×0,5 donnent 30 images/s.
   Garder **toutes les lumières ponctuelles éteintes** (`F.tourne` le fait) : Studio les allume et les coupe seul selon la charge, et l'image saute. Éclairer avec `F.lumiere` : ambiance 110 à 190, force 0,8 à 1,1, exposition 0,1 à 0,25. Les néons restent lumineux.
6. **Rapatrier.** Films dans `~/Library/Roblox/tmp-capture-storage` (accès en lecture seule). Les alléger d'abord sur le Mac avec `device_bash` : `ffmpeg -i film -t <utile> -an -vf crop=568:1008 -c:v libx264 -crf 18`, dans `~/Movies/Videos Roblox/rushes`. Six fois plus légers, sinon l'envoi échoue.
7. **Monter** : `projet.json`, puis `python3 montage.py sortie.mp4`. Contrôler : planche de 40 images, `freezedetect` (refaire un morceau figé de plus de 0,25 s, surtout dans les 3 premières secondes), niveaux, puis envoyer.

## Animer comme un studio
Le moteur fait seul : ressorts sur chaque articulation (départ anticipé, dépassement, retard du coude, du poignet et des cheveux), pas posés au sol, transfert de poids, respiration, clignements, micro-regards, yeux puis tête puis buste. Il reste à diriger :
- **Une intention par plan.** Chaque acteur a un but, un regard (`regarde`) et une émotion à lui ; les émotions changent en cours de plan, sur un mot précis de la voix.
- **Réagir en décalé** : 0,1 à 0,3 s entre les acteurs. Celui qui agit part d'abord, les autres le regardent, puis réagissent.
- **Poses lisibles en silhouette** : bras écartés du corps, une seule idée par pose, tenue 0,4 s au moins. Jamais une main devant un visage, sauf si c'est le geste.
- **Anticiper** : recul ou flexion de 0,15 à 0,3 s avant une course, un saut, un coup.
- **Toucher pour de vrai** : `mainD` / `mainG` posent la main sur un mur, une épaule, des lunettes, une barre.
- **Déplacer `cf` en vitesse réelle** (marche 3 à 5, course 10 à 14 blocs/s), avec départ et freinage progressifs. Pas de téléportation, pas de rotation instantanée dans un plan.
- **Le tic du personnage** une fois toutes les 2 ou 3 apparitions, à un moment qui a du sens.
- **Caméra** : gros plan de visage toutes les 10 s environ, mouvement lent et motivé, regard de l'acteur vers l'espace vide du cadre.
- **Ralenti ou saut** : `cf` au-dessus du sol avec `sol = y du sol` ; les pieds et la réception suivent.

## Cadrage et fin
On garde le centre 9:16 : demi-largeur visible = 0,56 × tan(fov/2) × distance. Deux acteurs : 2,6 à 3 blocs d'écart, 8 blocs de recul à FOV 52. Trois acteurs : 2,1 blocs d'écart, 9 blocs à FOV 60. Sous-titres aux deux tiers de la hauteur, visages au-dessus.
Parties 1 et 2 : finir sur le suspense (image figée, `silence` dans `projet.json`). Partie 3 : vraie fin.
