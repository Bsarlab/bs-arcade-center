# Napkin

Carnet de bord du site baptsrlbt.fr (dépôt Bsarlab/bs-arcade-center) et de son API Cloudflare baptsrlbt-api.

## Exécution et vérification (priorité haute)
1. **[2026-12-14] Toujours vérifier le déploiement de l'API**
   À faire plutôt : monter `version` dans api/worker.js, pousser, attendre ~3 min puis WebFetch `/ping?v=N` et vérifier la version.
2. **[2026-12-14] Tester en vrai navigateur avant de livrer**
   À faire plutôt : `python3 -m http.server` + Playwright (swiftshader pour la 3D), plusieurs onglets/joueurs, captures téléphone 390×844 et ordinateur, zéro `pageerror`.
3. **[2026-12-14] La 3D swiftshader est très lente en test**
   À faire plutôt : bloquer `three@` dans les tests de logique (sinon les chronos expirent pendant que Playwright dessine) ; ne la garder que pour les captures.
4. **[2026-12-14] Les polices Google et les CDN sont bloqués dans le bac à sable**
   À faire plutôt : router three.js vers /tmp/vendeur/three/build ; pour une image (jaquette) utiliser des polices locales (Lora, Comic Relief) ; ne pas juger la typo sur les captures de test.
5. **[2026-12-14] Un ajout de jeu touche plusieurs fichiers**
   À faire plutôt : jeu dans jeux/, jaquette JPEG < 400 ko dans images/, entrée dans site.json, balises og:* dans la tête du jeu, ligne dans sitemap.xml ; au retrait, tout enlever.

## Design « Atelier clair » (refonte du 14/12/2026)
1. **[2026-12-14] Les couleurs, polices et arrondis du site public sont fixés dans site.css**
   À faire plutôt : modifier les jetons de site.css (:root et html.theme-sombre) ; script.js ne garde que le mode jour / nuit, la galaxie et design.css ne sont plus chargés.
2. **[2026-12-14] index.html est le site ; classique.html renvoie vers lui**
   À faire plutôt : toucher index.html pour l'en-tête et les scripts, monter les ?v= des fichiers modifiés et CACHE dans sw.js.
3. **[2026-12-14] La date d'un jeu vient de son id (« j » + base 36) sauf si « date » est renseignée**
   À faire plutôt : pour un id fait à la main, ajouter "date" dans site.json.

## Pièges propres au projet
1. **[2026-12-14] `[hidden]` ne masque pas un élément en display:flex/grid**
   À faire plutôt : mettre `[hidden]{display:none!important}` dans chaque page.
   Vécu le 21/12/2026 : `#butFx` (animation de but de espace/kickoff.html), invisible mais plein écran, bloquait tous les clics de l'outil.
2. **[2026-12-14] Un centrage vertical coupe le haut des écrans trop hauts sur téléphone**
   À faire plutôt : `align-items:flex-start` + `margin:auto` sur le bloc intérieur.
3. **[2026-12-14] Les pages de l'espace s'ouvrent dans un iframe de moi.html**
   À faire plutôt : masquer les liens « retour vers l'espace » quand `window.self !== window.top`.
4. **[2026-12-14] Les artefacts claude.ai bloquent fetch/WebSocket vers d'autres sites**
   À faire plutôt : pour un aperçu privé d'un jeu en ligne, simuler les autres joueurs (bots) avec un transport en mémoire.

5. **[2026-12-14] Toucher site.css, style.css ou script.js oblige à monter leur ?v= dans index.html**
   À faire plutôt : incrémenter `style.css?v=` / `script.js?v=` sinon les visiteurs gardent l'ancienne version en cache.
6. **[2026-12-14] Les images envoyées par l'admin peuvent être énormes (photo de 13,7 Mo en PNG)**
   À faire plutôt : vérifier `find images -size +400k ! -name '*.mp4'` à chaque passage et recompresser en JPEG 1600 px.

8. **[2026-12-14] « Tout renvoie à l'accueil » = le site est injoignable et le service worker sert sa copie**
   À faire plutôt : vérifier d'abord le réseau de l'utilisateur (réseau d'entreprise : certificat refusé, ERR_CERT_AUTHORITY_INVALID) ; sw.js affiche maintenant « Le site ne répond pas » au lieu de l'accueil ; monter `CACHE` à chaque changement.

## Outil Alimentation & sport (espace/forme.html)
1. **[2026-12-14] Les recettes sont dosées « petite faim » ; l'appétit (1 / 1,2 / 1,4) multiplie portions, courses et kcal**
   À faire plutôt : garder des recettes autour de 300 kcal (matin) et 400–560 kcal (plats) pour une portion de base ; viser ~1 500–1 800 kcal/jour affichés en appétit normal.
2. **[2026-12-14] Données (ING, RECETTES, ENSEIGNES, MACHINES, CIRCUITS) en tête du script de espace/forme.html**
   À faire plutôt : ajouter une recette = une ligne dans RECETTES avec ses quantités pour une personne ; les courses et les kcal suivent toutes seules.

3. **[2026-12-14] Chaque « On n'aime pas » vide le catalogue : sous 3 plats possibles, l'outil appelle /assistant (modèles gratuits, 1 024 jetons max)**
   À faire plutôt : demander peu de recettes (3), étapes courtes, n'accepter que les clés d'ING connues, et récupérer les recettes complètes d'une réponse coupée.

## Veille vidéo (api/veille.js + espace/veille.html)
1. **[2026-12-15] Module séparé, branché par `creerVeille({...})` dans worker.js ; collecte chaque matin par "triggers" (wrangler.jsonc)**
   À faire plutôt : ajouter une adresse dans le `switch` de `route()` ; les tables `veille_*` se créent toutes seules.
2. **[2026-12-15] Les modèles Gemini changent de nom souvent et chacun a sa limite gratuite**
   À faire plutôt : compléter la liste MODELES (ordre de préférence) ou poser la variable GEMINI_TEXTE ; ne jamais envoyer `temperature` (refusé par les modèles récents).
3. **[2026-12-15] TikTok ne donne que légende, auteur et miniature (oEmbed) ; Gemini ne regarde que les vidéos YouTube publiques**
   À faire plutôt : laisser saisir vues, durée et texte dit ; la date vient de l'identifiant de la vidéo.
4. **[2026-12-15] YouTube : 100 recherches gratuites par jour, une par mot-clé actif**
   À faire plutôt : garder 12 mots-clés au plus et passer par `conso()` avant toute nouvelle recherche.

5. **[2026-12-15] Un mot-clé très regardé (Roblox) cache tous les autres si on classe seulement par vues**
   À faire plutôt : garder le mélange par mot-clé de `chargerVideos()` et n'afficher que les mots-clés actifs.
6. **[2026-12-15] Baptiste veut le style des « fruits IA » (Skibidi Tentafruit) : format `fruits` + `STYLES.fruits`**
   À faire plutôt : même genre de rendu, mais toujours des personnages et un titre d'émission inventés.

7. **[2026-12-15] Garder une idée lance tout de suite l'écriture du prompt complet (consigne de Baptiste)**
   À faire plutôt : passer par `ecrire()` (file d'attente, une idée à la fois) ; le prompt pour l'agent Flow se fabrique dans `promptComplet()`, sans nouvel appel à l'IA.

8. **[2026-12-15] Toutes les vidéos sont tournées dans Roblox Studio par Claude à partir de la fiche de tournage**
   À faire plutôt : suivre `video-roblox/LISEZ-MOI.md` ; scripts de 1 min 30, 3 parties au plus, jamais la voix de Baptiste (synthèse Gemini), ne pas prendre sa souris.

9. **[2026-12-15] Modèle à suivre pour les histoires : TikTok @zaylento.yt (« In this town… »), analysé à la demande de Baptiste**
   À faire plutôt : `RECETTE_IDEES` et `recetteScript()` dans api/veille.js (formats `ville` et `roblox`) : une règle absurde, 2 min, histoire complète en une vidéo, suite seulement si elle marche. Reprendre la mécanique, jamais ses histoires.

10. **[2026-12-15] Deuxième compte modèle : TikTok @jexario, pour le spectacle et la beauté des décors (personnages inchangés)**
   À faire plutôt : compléter `COMPTES` et `SPECTACLE_IDEES` dans api/veille.js, `RENDU` dans espace/veille.html, « Décors plus beaux » dans video-roblox/LISEZ-MOI.md. Paysages : `video-roblox/paysage.lua`, testé dans Studio. Les analyses des vidéos de ces comptes entrent seules dans les idées et scripts (`apprisDesComptes()`).

## Animations (anim.js + anim.css, branche refonte)
1. **[2026-12-14] Couche d'interactions séparée, chargée après site.css et script.js**
   À faire plutôt : ajouter un effet dans anim.js/anim.css (sous `html.anim`), monter leur `?v=` dans index.html et `CACHE` dans sw.js ; utiliser `translate`/`scale` (propriétés indépendantes) pour ne pas écraser les `transform` de .revele.
2. **[2026-12-14] Le curseur maison ne passe pas au-dessus des `<dialog>` (top layer)**
   À faire plutôt : garder `html:has(dialog[open])` qui rend la flèche normale et cache le point/l'anneau.

## Intro borne (intro.js, intro.css, retro.css, assets/borne-bs.glb)
1. **[2026-12-14] La borne vient de Blender (Blender MCP sur le Mac de Baptiste), exportée en .glb (~120 ko)**
   À faire plutôt : modifier le modèle dans Blender (scène « Borne BS », collection « Borne »), réexporter dans ~/Downloads, monter `?v=` dans intro.js. Les objets Ecran, Bandeau, BoutonPlay sont retrouvés par leur nom. glTF : l'avant de la borne regarde +Z, textures canvas en `flipY = false`.
2. **[2026-12-14] Le cache noir `html.intro::after` passe au-dessus de #intro si body crée un contexte d'empilement**
   À faire plutôt : garder la classe `intro-monte` qui retire le cache dès que #intro est dans la page ; ne jamais faire apparaître #intro en fondu (le site se verrait derrière).

## Réseau multijoueur
1. **[2026-12-14] Les jeux en ligne passent par relais.js (salles sur l'API, objet durable Relais)**
   À faire plutôt : inclure `<script src="../relais.js?v=2">` avant le code du jeu ; il imite mqtt.js et bascule tout seul sur les relais publics si l'API ne répond pas en 3,5 s.
   Sujets toujours au format « jeu/CODE/… » : le relais refuse `#` à la place du jeu ou du code, et une connexion reste dans une seule salle (22/12/2026).
   Les messages reçus sont nettoyés par relais.js (`BS_PROPRE` : plus de < > "). Un jeu en PeerJS doit appeler `BS_PROPRE(données)` lui-même.
2. **[2026-12-14] L'hôte arbitre la partie dans son navigateur**
   À faire plutôt : état retenu sur le sujet « etat », présences retenues « p/<id> » avec dernier message, reprise par le plus ancien joueur si l'hôte disparaît.

## Outils et commandes
1. **[2026-12-14] Pousser**
   À faire plutôt : `git -c push.negotiate=true push -q origin main`, messages de commit en français avec les lignes Co-Authored-By et Claude-Session.
2. **[2026-12-14] Base D1**
   À faire plutôt : requêtes directes avec l'outil Cloudflare D1 (base a2b6883b-852b-4b1f-a9ff-18dee4c22ea5) pour vérifier une requête SQL.

## Consignes de l'utilisateur
1. **[2026-12-10] Aucun jeu en ligne sans son accord explicite**
   À faire plutôt : construire et montrer un aperçu privé ; publier sur le site seulement quand il dit « mets en ligne ».
2. **[2026-12-12] Rendus poussés au maximum**
   À faire plutôt : penser en expert UX/UI, 3D et/ou visuels soignés, transitions, menus ; serif élégante + sans-serif géométrique, pas de clichés d'IA.
3. **[2026-12-12] Jamais de clé d'API dans le code, rien de personnel vers l'IA, tout gratuit**
   À faire plutôt : secrets côté Worker, outils gratuits uniquement.
4. **[2026-12-12] Refonte de l'espace = améliorer aussi l'admin**
   À faire plutôt : à chaque refonte de moi.html, retoucher le design de admin.html.

## Langues (langue.js + langue-en.js + jeux/en/*.js)
1. **[2026-12-16] Le français est la source ; l'anglais est un dictionnaire « texte français exact → anglais »**
   À faire plutôt : à chaque texte ajouté ou modifié, ajouter sa ligne dans langue-en.js (site) ou jeux/en/<jeu>.js (jeu, GTA 6) ; `§` = un morceau variable (« Manche § / § »). Monter le `?v=` du dictionnaire. Sans ligne, le texte reste en français.
2. **[2026-12-16] Un nouveau jeu : `<script src="../langue.js?v=3" data-dico="jeux/en/xxx.js?v=1"></script>` juste après le meta charset**
   À faire plutôt : `data-intact` = ce qu'écrivent les joueurs (réponses, dessins), `data-exact` = une discussion avec phrases toutes faites ; les textes dessinés sur canvas passent tout seuls ; un texte tapé lettre par lettre doit passer par `TR(texte)` avant.
3. **[2026-12-16] Ne jamais traduire les noms des jeux ; le bouton montre le drapeau de la langue affichée (images/drapeau-*.svg)**
   À faire plutôt : choix du visiteur dans localStorage `bs-langue` ; Golf a son propre système (6 langues) et suit ce choix. Dans Dessine-moi ça, les mots sont dans la langue de celui qui crée la salle.
- langue.js : un texte déjà traduit n’est plus retraduit (« code » devenait « co of » à cause du motif « de § »). Après toute modif des dictionnaires : monter `?v=` et vérifier que chaque valeur anglaise ressort inchangée.

## Kickoff du midi (espace/kickoff.html + espace/kickoff-agent.ps1)
0. **[2026-12-22] Deux pages : kickoff.js + kickoff.css (`#/kickoff`, publique, lecture seule : classement et cartes) et espace/kickoff.html (réglages, clé de l'espace obligatoire, sinon renvoi vers la page publique)**
   À faire plutôt : si une règle de calcul des notes ou du classement change dans espace/kickoff.html, la reporter dans kickoff.js. L'API `/public/kickoff` ne renvoie que les champs affichés.
   Agent v6 : les autres sites sont refusés, `/sauvegarde` demande l'en-tête `X-Kickoff-Cle`, une clé n'est gardée que si l'API la reconnaît.
1. **[2026-12-21] « Jeu introuvable » alors que l'agent tourne = une mise à jour de Rocket League a remis `PacketSendRate=0`**
   À faire plutôt : vérifier `<jeu>\TAGame\Config\DefaultStatsAPI.ini` puis relancer le jeu ; l'agent v5 le répare seul (`reglage` et `relancer` dans /etat).
2. **[2026-12-21] Le zip contient une copie de kickoff-agent.ps1**
   À faire plutôt : à chaque modification de l'agent, monter `version`, refaire le zip et le seuil `agent.version<N` de la page.
3. **[2026-12-21] La commande d'installation annonçait « installé » avec un fichier de 0 octet**
   À faire plutôt : télécharger à côté, vérifier la taille, puis remplacer, et n'annoncer la réussite que si `/etat` répond.

## BLACKOUT (jeux/blackout-x4n7t.html)
1. **[2026-12-29] Page cachée : lien direct seulement, absente de site.json et sitemap.xml, balise noindex**
   À faire plutôt : pour la rendre visible, ajouter jaquette + entrée site.json + sitemap, et retirer noindex.
2. **[2026-12-29] L'hôte fait tourner la partie, les invités envoient leurs touches (relais.js, sujets blackout/CODE/h et /j)**
   À faire plutôt : tout nouvel effet décidé par l'hôte passe par `emettre()` et doit être traité dans `appliquer()`.
3. **[2026-12-29] L'école est construite avec une graine partagée**
   À faire plutôt : n'utiliser que `rnd()` dans `construireMonde`, jamais Math.random ni un tri au hasard.
4. **[2026-12-29] Sébastien (jeux/blackout-seb.mp3) : extraits de BANQUISE mis bout à bout, repérés par SEB_INDEX dans la page**
   À faire plutôt : une nouvelle phrase = ajouter ses octets au mp3 ET son entrée dans SEB_INDEX, puis l'utiliser dans REPLIQUES.
5. **[2026-12-30] Menu filmé : SCENES et ALIGNE dans la page, décor fixe GRAINE_MENU ; les tests entre bots doivent mettre cine=false**
   À faire plutôt : vérifier chaque plan par capture après tout changement de construireMonde.
6. **[2026-12-30] Musique jeux/blackout-musique.mp3 : 0,5 s de marge avant et après la boucle (BOUCLE = 40 mesures à 116 bpm)**
   À faire plutôt : garder ces marges si on la remplace, sinon la boucle claque.
