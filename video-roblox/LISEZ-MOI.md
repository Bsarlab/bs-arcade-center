# Tourner une vidéo dans Roblox Studio

L'outil Veille vidéo a été retiré le 30/12/2026 : ses fiches restent dans la base, sa voix de synthèse n'existe plus.

Entrées : la fiche de tournage (table D1 `veille_idees`, `json.scripts[]`, ou texte collé) et la voix `.wav` (bouton « Créer la voix »).
Sortie : MP4 1080×1920, sous-titres mot à mot, musique et bruitages fabriqués par le script.
But : que l'image ait l'air de sortir d'un vrai studio d'animation. Personnages naturels d'abord, décor ensuite.

**Règle de l'utilisateur : les personnages restent des personnages Roblox en blocs** (corps R15, visage plat animé, vêtements et accessoires de la partie 1), avec les gestes Roblox. Jamais de personnages arrondis, de doigts ni d'yeux en volume.
**Style demandé le 15 déc. 2026 (référence : TikTok @goopie.yt)** : blocs Roblox très propres, arêtes adoucies, bras et jambes d'une seule pièce, manches courtes, ceinture, chaussures à semelle, cheveux sculptés en mèches, yeux avec iris et reflets. C'est ce que construit maintenant `acteurs.lua` : le garder pour toutes les vidéos.

**Règle de l'utilisateur (15 déc. 2026) : toute vidéo qui suit une autre (partie 2, 3…) commence par un petit récap discret de la précédente**, sans qu'il ait à le demander. Environ 2,5 s avant la voix : 3 ou 4 extraits de 0,6 s pris dans les rushes de la partie précédente (la règle du monde, l'événement, la décision, l'image du suspense final), désaturés, texte `PRÉCÉDEMMENT`, battements de cœur, flash blanc, puis l'action reprend à l'endroit exact du suspense. Tout est prêt dans `exemples/silence-partie-2/projet.py` : liste `RECAP` et décalage `D`.

## Fichiers
- **Partie 2 à suivre : `exemples/silence-partie-2/`** (45 cadrages, récap compris) : `persos.lua` ajoute le Robot Patrouilleur, `plans.lua` ajoute la façade, le toit, la rue de nuit, les cônes de lumière, ondes, arcs électriques et la trappe du robot. `mots_voix.json` est calé sur la voix seule, `projet.py` en tire `mots.json`, décalé par le récap.
- **Modèle à suivre : `exemples/silence-partie-1/`** (41 cadrages, nouveau style) : `persos.lua` (Léo, Marc, un passant), `plans.lua` (rue, deux appartements, lampe, verre qui casse, capteurs, statues), `projet.py` (écrit `projet.json`), `mots.json`. La partie 2 de « La règle du silence total » repart de ces personnages et de ces décors.
- `formes.lua` : maillages fabriqués sur place : `bloc` (arêtes adoucies), `compose`, `coiffure`, `ombre` douce au sol. Les maillages sont copiés en taille fixe ; sans cela, Studio s'arrête à 8 en Play.
- `paysage.lua` : paysages riches et légers (voir « Décors plus beaux »).
- `allege.sh` : à lancer sur le Mac, récupère et allège un film de Studio.
- `acteurs.lua` : corps Roblox R15 en blocs, construits sur place, et mouvement simulé. Alex, Sam et Max y sont prêts, avec couleurs, accessoires et badges (table `PERSOS`) : ne pas les redessiner.
- `vivant.lua` : le visage (yeux, sourcils, bouche, regard, clignements, parole). `acteurs.lua` l'appelle tout seul.
- `film.lua` : plans, caméra, lumière, écran vert de synchro, tournage au ralenti.
- `decors/<serie>/*.b64` : décors déjà construits. `prison` : Cellule (0,1000,0), Couloir (600,1000,0), Machines (1200,1000,0).
- `studio.py` : range le tout, et le fichier des plans, dans un lieu Studio prêt à ouvrir, pour ne pas recoller le code (gros gain de tokens).
- `exemples/prison-partie-2/` : `plans.lua`, `projet.json` et `mots.json` d'une vidéo complète (43 cadrages). Partir de là : on y trouve aussi la zone buggée, le cœur de l'IA, les gardes, les lasers, le trou et la porte du couloir.
- `aligne.py`, `montage.py`, `planche.py` (planche contact), `projet.exemple.json`.

## Étapes
1. **Caler la voix.** `pip install espeakng-loader librosa soundfile` ; `texte.txt` = une ligne par plan (texte exact, sans saut de ligne final) ; `voix.wav` ; `python3 aligne.py` → `mots.json`. Couper dans les silences affichés, juste avant le début de phrase ; un plan de plus de 4 s se coupe en deux cadrages.
2. **Ouvrir Studio.** `python3 studio.py studio-video.rbxlx plans.lua persos.lua` (ajouter `prison` pour charger ses décors) (`plans.lua` : `return function(F) ... end`, avec décors, acteurs et plans), le copier dans `~/Movies/Videos Roblox/`, puis `open_place` (un seul lieu ouvert à la fois : demander avant de fermer celui de l'utilisateur). Passer en Play. Côté **Client** : `_G.F = require(game.ReplicatedStorage.film)()`, puis `require(game.ReplicatedStorage.plans)(_G.F)`. Dans `plans.lua` : `local Acteur = require(game.ReplicatedStorage.acteurs)`, `F.charge("Cellule", "prison")`, `F.acteurs.Alex = Acteur(F.dossier, "Alex")`.
   Pour changer de lieu : arrêter Play, `save_place` puis `close_place` (sinon Studio attend une réponse de l'utilisateur) ; l'identifiant du Studio change ensuite.
   `_G` garde tout d'un appel à l'autre. Ne pas compter sur les corps, animations et cheveux hébergés par Roblox : le réseau de l'utilisateur les refuse (`TlsVerificationFail`). Les acteurs n'en ont pas besoin.
3. **Créer les acteurs** : par leur nom s'ils existent déjà ; sinon ajouter à `PERSOS` couleurs, `badge`, `graine` et `tenue` (blocs fixés à la tête et au buste). Voir l'en-tête de `acteurs.lua`.
   Vérifier `mots.json` à la main là où `aligne.py` place un mot avant un silence. Une caméra ne doit jamais partir derrière un mur ou un écran : sans écran vert visible, le montage échoue.
4. **Écrire les plans** avec `F.plan(...)`, puis `F.verifie()`. Essai complet en accéléré (`F.tourne(0, fin, 3.4, 1)`) → `planche.py` → corrections → tournage final.
5. **Filmer.** Pour chaque morceau : `video_capture` start, `F.tourne(a, b)`, `video_capture` stop. **6 à 7 s de film au plus par morceau**, coupé sur un changement de plan : au-delà, Studio perd la fin. 15 images/s filmées à ×0,5 donnent 30 images/s.
   Garder **toutes les lumières ponctuelles éteintes** (`F.tourne` le fait) : Studio les allume et les coupe seul selon la charge, et l'image saute. Éclairer avec `F.lumiere` : ambiance 145 à 205, force 0,4 (au-delà, les blocs qui s'inclinent blanchissent), exposition 0,2. `F.soleil(-1)` si les visages regardent vers -Z, `F.soleil(1)` vers +Z. Pas de matière `Fabric` : elle s'assombrit. Les néons restent lumineux.
6. **Rapatrier.** Films dans `~/Library/Roblox/tmp-capture-storage` (accès en lecture seule). Les alléger d'abord sur le Mac avec `device_bash` : `ffmpeg -i film -t <utile> -an -vf crop=568:1008 -c:v libx264 -crf 18`, dans `~/Movies/Videos Roblox/rushes`. Six fois plus légers, sinon l'envoi échoue.
7. **Monter** : `projet.json`, puis `python3 montage.py sortie.mp4`. Contrôler : planche de 40 images, `freezedetect` (refaire un morceau figé de plus de 0,25 s, surtout dans les 3 premières secondes), niveaux, puis envoyer.

## Nouveautés du moteur (partie 1 du silence)
- Lumière : `F.studio{amb, force, heure, lat, expo, teinte, contraste, sat, brume, flou}` remplace `F.lumiere` et `F.soleil`. Réglages prêts dans `plans.lua` (tables `LUM` et `SUN`) : froide, blanche, tamisée, jaune, sombre, rouge, halo.
- Gestes : `jambe` (jambe qui tremble : 1 ou -1), `pointe` (pointe des pieds), `incline = {avant, côté}` et `nage` (corps en l'air), `emo = "ferme"` (yeux fermés), `couche` négatif (sur le dos). `A.tc` et `A.hip` : tête et bassin de l'image précédente, pour poser une main dessus.
- `pierre(acteur, 0..1)` dans `plans.lua` change un acteur en statue, des pieds à la tête.
- Les ombres au sol sont dessinées : Studio baisse sa qualité tout seul sur ce Mac et coupe les vraies. Ne pas changer ce réglage sans demander.
- Montage : `musique` (volume par passage), `calme`, `discrets`, `soustitres_y`, `voix_debut`, sons `verre`, `pierre`, `monte`, `coeur`.
- Acteurs : `echelle` (robot à 1,32), `sansvisage`, `A.surBuste` (pièces mobiles sur le torse).
- Pièges (partie 2) : trop de maillages différents et Studio refuse d'en créer (« Expected Object, got nil ») : immeubles lointains en simples blocs `B`. Un visage ne se voit pas à travers une pièce transparente (vitre) : ne mettre que des reflets. Fermer le ciel au-dessus des décors de nuit.
- Pièges : à chaque coupe, un plan est joué 0,8 s avant son début, donc `u` est négatif (protéger les puissances et les racines avec `max(0, ...)`, sinon la tête disparaît). Rien devant la caméra au début d'un morceau, sinon l'écran vert n'est pas vu. Image en miroir quand la caméra regarde vers +Z : X positif est à gauche. `device_commit_files` refuse d'écraser un lieu que Studio a enregistré : changer le nom à chaque version.
- Les personnages et vidéos de la prison n'ont pas été retestés avec ces corps : vérifier leurs accessoires avant de les filmer.

## Animer comme un studio
Le moteur fait seul : marche et course Roblox, ressorts sur chaque articulation (départ anticipé, dépassement, retard du coude, de la main et des cheveux), pieds posés au sol, transfert de poids, respiration, clignements, yeux puis tête puis buste. Gestes Roblox avec `anim` : saute, tombe, grimpe, applaudit, rit, salue, montre. Il reste à diriger :
- **Une intention par plan.** Chaque acteur a un but, un regard (`regarde`) et une émotion à lui ; les émotions changent en cours de plan, sur un mot précis de la voix.
- **Réagir en décalé** : 0,1 à 0,3 s entre les acteurs. Celui qui agit part d'abord, les autres le regardent, puis réagissent.
- **Poses lisibles en silhouette** : bras écartés du corps, une seule idée par pose, tenue 0,4 s au moins. Jamais une main devant un visage, sauf si c'est le geste.
- **Anticiper** : recul ou flexion de 0,15 à 0,3 s avant une course, un saut, un coup.
- **Toucher ou montrer** : `mainD` / `mainG` posent la main sur un mur, une épaule, une barre ; un point lointain tend le bras vers lui. Pour montrer un écran, l'acteur fait face à la caméra et tend le bras du côté de l'écran.
- **Déplacer `cf` en vitesse réelle** (marche 3 à 5, course 10 à 14 blocs/s), avec départ et freinage progressifs. Pas de téléportation, pas de rotation instantanée dans un plan.
- **Le tic du personnage** une fois toutes les 2 ou 3 apparitions, à un moment qui a du sens.
- **Caméra** : gros plan de visage toutes les 10 s environ, mouvement lent et motivé, regard de l'acteur vers l'espace vide du cadre.
- **Ralenti ou saut** : `cf` au-dessus du sol avec `sol = y du sol` ; les pieds et la réception suivent.

## Rythme des prochaines vidéos (modèle : TikTok @zaylento.yt, analysé le 15 déc. 2026)
Reprendre la mécanique, jamais ses histoires ni ses personnages. Environ 2 min, une nouvelle image toutes les 2 à 3 s : couper chaque plan en deux cadrages, l'action puis la réaction en gros plan. La règle de la ville se comprend dès la première image, sans le son. Plein jour, couleurs vives et saturées, rues et foule vivantes ; rouge, nuit ou sombre seulement à partir de la bascule. Panneaux et écrans du décor avec de vrais mots. Dernière image courte et énorme. Une fiche qui demande une autre ambiance passe avant.

## Décors plus beaux (modèles : TikTok @zaylento.yt et @jexario, 15 déc. 2026)
Demande de l'utilisateur : des environnements et des effets plus beaux, **sans toucher aux personnages ni au principe**. Cinq débuts de vidéos du compte « Zay » ont été étudiés image par image ; de @jexario on ne connaît que les légendes (la règle est un spectacle géant dans le paysage). Ne jamais reprendre leurs règles ni leurs décors.

**Ce qu'on voit chez Zay**
- Ouverture en 3 plans de 1,5 à 3 s : vue aérienne de toute la ville, caméra qui avance nettement (l'image grossit de moitié en 2 s) ; sujet géant en contre-plongée ; visage du héros en gros plan penché, décor flou.
- 2 ou 3 grandes masses de couleur par image : forêt verte / mer turquoise / ciel bleu ; ciel rose et violet / immeubles mauves / prairie verte ; nuit entièrement teintée par une seule lumière (vert, orange).
- La quantité fait la richesse : colline couverte de centaines d'arbres, dizaines de maisons colorées à toits rouges et bruns, quais, parasols, bateaux.
- Premier plan coupé par le cadre : feuille de palmier, fleurs, jambes du monstre.
- Lumière visible : faisceaux, halo très clair au centre, étincelles, nuage de poussière éclairé de l'intérieur, fumée.
- Sous-titres : un seul mot à la fois, minuscules, jaune citron (#E0FC02), gros contour noir, aux deux tiers de l'image.

**Le kit `paysage.lua`** (testé sur ce Mac : vallée de 1 100 arbres et 96 maisons construite en 0,2 s, filmée sans perte de cadence). Dans `plans.lua` : `local Y = require(game.ReplicatedStorage.paysage)`.
- `Y.ciel`, `Y.nuages`, `Y.etoiles`, `Y.relief`, `Y.foret`, `Y.village`, `Y.ville`, `Y.eau`, `Y.fleurs`, `Y.faisceau`, `Y.halo` ; mode d'emploi en tête du fichier, exemple complet dans `exemples/paysages/plans.lua` (vallée, prairie, soir, aurore).
- `Y.palettes.jour | soir | nuit | aurore` : ciel et lumière assortis, `F.studio(Y.palettes.soir.studio)`.
- Espacer les décors de 1 200 blocs (rayon du ciel : 420). Construire avec `task.wait()` entre deux gros morceaux.
- Pièges : la brume s'applique aussi au ciel, garder sa fin au-delà de 1 000 sinon le dégradé disparaît. Un panneau avec `SurfaceGui` ne dépasse pas 1 000 points de côté. Pas de `Neon` pour le ciel : il blanchit tout. Au-delà de 50° vers le haut, le bord du ciel se voit : y mettre le décor vedette ou un halo.

**Règles de construction**
- **Décor vedette** en premier, 3 à 10 fois plus haut que les maisons, animé (flotte, pulse, tourne, se fissure). Vérifier un plan large en contre-plongée avant le reste.
- **Trois plans de profondeur** dans chaque cadrage : un objet coupé par le bord, l'action, un fond dont les couleurs se rapprochent du ciel.
- **Rien de nu** en ville : auvents, jardinières, bancs, câbles, caisses, vélos, panneaux. Une douzaine de passants occupés dans les plans larges.
- **Effets** : particules en cubes, ondes, faisceaux, halos, traînées, brume au sol en grands blocs très transparents.
- **Focale** : 25 à 35 de FOV et caméra reculée pour les visages, 60 à 75 en contre-plongée pour le décor vedette.
- **Montage** : `"soustitres": "mot"` dans `projet.json` pour les sous-titres un mot à la fois.
- **Contrôle** : une image par décor avant le tournage. Si on cache les personnages, l'image doit rester belle et la règle visible.

## Cadrage et fin
On garde le centre 9:16 : demi-largeur visible = 0,56 × tan(fov/2) × distance. Un acteur en blocs fait 4 blocs de large, bras compris. Gros plan : 5 blocs à FOV 50. Trois acteurs : le meneur devant, les deux autres à 3 blocs de côté et 3,5 à 4,5 blocs derrière, caméra à 10,5 blocs, FOV 62. Caméra à 5 blocs de haut au moins : plus bas, la visière cache la casquette. Sous-titres aux deux tiers de la hauteur, visages au-dessus.
Parties 1 et 2 : finir sur le suspense (image figée, `silence` dans `projet.json`). Partie 3 : vraie fin.
