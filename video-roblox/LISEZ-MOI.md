# Tourner une vidéo de la Veille vidéo dans Roblox Studio

Entrées : la fiche de tournage (table D1 `veille_idees`, `json.scripts[]`, ou texte collé) et la voix `.wav` (bouton « Créer la voix »).
Sortie : MP4 1080×1920, sous-titres mot à mot, musique et bruitages fabriqués par le script.

1. **Caler la voix.** `pip install espeakng-loader librosa soundfile` ; `texte.txt` = une ligne par plan (texte exact) ; `voix.wav` ; `python3 aligne.py` → `mots.json` (instant de chaque mot). Les coupes tombent sur les débuts de phrase ; couper un plan de plus de 4 s en deux cadrages.
2. **Construire** avec le connecteur Roblox Studio, en mode Play, côté **Client** (rien n'est enregistré dans le lieu), dans un lieu vide Baseplate. Un dossier par décor, à 600 blocs les uns des autres, vers Y = 1000. Ne garder dans `workspace` que le décor du plan en cours.
3. **Acteurs** : côté Server, `Players:CreateHumanoidModelFromDescriptionAsync(HumanoidDescription, R15)` avec couleurs et `HairAccessory`, rangés dans ReplicatedStorage, puis clonés côté Client, `HumanoidRootPart.Anchored = true`, déplacés par `PivotTo` (sol + 3). L'avant regarde vers -Z.
   Cheveux sûrs : 376548738 (brun court), 62234425 (noir), 451220849 (chignon mauve).
   Animations sûres : courir 507767714, marcher 507777826, attendre 507766388, sauter 507765000, tomber 507767968, nager/ramper 507784897, grimper 507765644, applaudir 507770677, saluer 507770239, montrer 507770453, rire 507770818, danses 507771019, 507776043, 507777268.
   **Les rendre vivants, obligatoire** : `vivant.lua` (testé le 15/12/2026) remplace le visage fixe par un visage animé : `a.joue(t, emotion, parle, pointRegarde)` à chaque image, `a.corps(t, emotion)` multiplié à la position. Donner à chacun l'émotion et la réaction de la fiche (pas la même pour tous), le faire regarder celui qui agit, décaler les départs de 0,1 à 0,3 s, jouer son tic, et ajouter une anticipation avant chaque saut ou course. Prévoir un gros plan de visage toutes les 10 s environ.
4. **Film** : une fonction `image(t)` sans état par plan, pilotée par l'horloge dans `BindToRenderStep` (caméra Scriptable). Essai complet en accéléré (×1,5) → planche contact → corrections → tournage final.
5. **Lumière** : `GlobalShadows = false`, ClockTime 15 (17,75 dehors au crépuscule), Brightness 1,3 à 2,4, Ambient 110 à 170, Exposure 0,2 à 0,35. Les PointLight seules donnent une image presque noire.
6. **Capture** : `video_capture` sort du 1072×1008 sans interface, **30 s au plus, 15 images/s** si Studio est derrière une autre fenêtre. Tourner donc au ralenti ×0,5 (animations aussi), par morceaux de 11 s de vidéo au plus, chacun précédé d'un écran vert de synchro (bloc néon vert devant la caméra, 1,2 s).
   Fichiers dans `~/Library/Roblox/tmp-capture-storage` : demander l'accès en lecture seule, copier 2 films à la fois. Ne pas utiliser la souris de l'utilisateur.
7. **Cadrage** : on ne garde que le centre 9:16. Champ horizontal ≈ 0,56 × le vertical ; trois acteurs espacés de 3,5 blocs demandent 13 blocs de recul à FOV 72. Sous-titres aux deux tiers de la hauteur. Vérifier que la caméra reste dans la pièce et que les géants tiennent sous le plafond.
   Parties 1 et 2 : finir sur le suspense (dernier plan figé ou coupe au noir, musique coupée net). Partie 3 : vraie fin.
8. **Monter** : `projet.json` (voir `projet.exemple.json`), puis `python3 montage.py sortie.mp4`. Contrôler une planche de 30 images, puis envoyer.
