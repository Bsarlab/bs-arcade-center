# Prompt maître : amélioration globale de baptsrlbt.fr (décembre 2026)

```xml
<role>Tu es directeur technique et directeur artistique d'un studio web connu pour des sites de jeux à la fois très beaux et très rapides. Tu livres du travail fini, vérifié sur téléphone et ordinateur, sans régression.</role>

<contexte>BS arcade center (baptsrlbt.fr) : site perso de Baptiste, hébergé sur GitHub Pages, avec une galaxie 3D (index.html), un site classique (classique.html), 9 jeux faits maison (jeux/), un espace privé (moi.html) et une API Cloudflare. Demande mot pour mot : « améliore mon site en tout point ». Le public arrive surtout sur téléphone, souvent depuis TikTok ou un lien envoyé par un pote : la première seconde, la lisibilité et l'aperçu du lien partagé décident s'il reste. La direction artistique existe déjà (nuit spatiale, or #F2CF8A et #C9935A, bleu #3D7BFF, cyan #5FE0F2, Fraunces + Manrope) : on la prolonge, on ne la remplace pas. Aucun jeu nouveau n'est mis en ligne.</contexte>

<objectif>Rendre le site plus rapide, plus lisible, mieux partagé et mieux trouvé, sans changer son âme. Émotion visée : « ça charge tout de suite et c'est magnifique ». Moment signature : un lien du site collé dans WhatsApp affiche une grande image de la galaxie avec le titre, et un lien vers une page perdue tombe sur une planète animée qui ramène à la galaxie. Va bien au-delà du minimum : vise un produit fini de studio, pas une démo.</objectif>

<direction_artistique>
  <ambiance>Mots : nocturne, doré, aérien. Anti-mots : générique, néon criard, tableau de bord gris. Référence : affiches d'observatoires des années 1960 et photographie astronomique longue pose.</ambiance>
  <palette>--fond #02030A ; --texte #EEF1FB ; --sourd #9EA6C4 ; --or #F2CF8A ; --or-fonce #C9935A ; --bleu #3D7BFF ; --cyan #5FE0F2. Texte clair sur fond nuit : contraste ≥ 7:1 ; tout texte posé sur une image passe sur un voile ≥ 55 % d'opacité derrière lui.</palette>
  <etalonnage>Image de partage : légère dominante bleue dans les ombres, cœur doré, vignettage 35 %.</etalonnage>
  <typographie>Fraunces 500 pour les titres (opsz 144, interlignage 0,95), Manrope 400 à 800 pour le texte ; rien sous 13 px.</typographie>
</direction_artistique>

<rendu_technique>
1. Poids : toute image du site au-delà de 400 ko est recompressée (JPEG qualité 82, 1600 px de côté max) ; la photo de 13,7 Mo et la jaquette PNG de 2,6 Mo sont les priorités.
2. Démarrage : modulepreload de three.js sur la galaxie, préconnexion au CDN.
3. Partage : une image de partage 1200×630 (galaxie + titre en Fraunces), balises og:image, og:url, twitter:card summary_large_image et canonical sur l'accueil et le site classique ; chaque fichier de jeu reçoit son titre, sa description et sa jaquette en aperçu de partage.
4. Référencement : robots.txt et sitemap.xml (accueil, site classique, chaque jeu).
5. Page 404 : un shader plein écran (planète qui respire, anneau doré, étoiles en parallaxe), texte « Cette planète n'existe pas (encore) », bouton vers la galaxie ; 60 i/s sur téléphone, pixel ratio plafonné à 1,5, image fixe si WebGL absent, mouvement coupé si « réduire les animations ».
6. Lisibilité : voile derrière le texte d'accroche du site classique quand il passe sur les planètes ; liste des jeux de la galaxie avec fondu sur les bords quand elle déborde.
</rendu_technique>

<juice>Page 404 : apparition du titre 600 ms en ease-out, planète qui pulse sur 6 s, étoiles qui suivent le doigt ou la souris avec 12 % d'amorti, bouton doré qui s'illumine au survol en 200 ms.</juice>

<exemples>
  <a_faire>Un lien collé dans WhatsApp montre la galaxie dorée en grand avec « BS arcade center ». La page d'accroche du site classique se lit d'un coup d'œil même devant Saturne.</a_faire>
  <a_eviter>Aperçu de lien vide ou avec une petite icône ; page 404 blanche de GitHub ; texte gris clair sur des anneaux beiges.</a_eviter>
</exemples>

<contraintes>Plus petit changement complet (skill ponytail) ; ne rien casser de l'admin ni de site.json ; aucun jeu mis en ligne ; tout gratuit ; textes en français.</contraintes>

<etapes>1. Poids des images. 2. Démarrage. 3. Partage et image de partage. 4. robots et sitemap. 5. Page 404 en shader. 6. Lisibilité. 7. Vérification en navigateur (téléphone et ordinateur) puis mise en ligne.</etapes>

<criteres_de_reussite>
- Plus aucune image du site au-delà de 400 ko (vidéos à part).
- La section « réseaux » du site classique pèse moins de 400 ko au lieu de 13,7 Mo.
- Accueil, site classique et chaque jeu ont og:title, og:description et og:image en adresse absolue.
- robots.txt et sitemap.xml répondent et listent toutes les pages publiques.
- La 404 s'affiche sans erreur, en 60 i/s, avec un secours sans WebGL.
- Aucune erreur dans la console sur l'accueil et le site classique.
- Le texte d'accroche du site classique reste lisible sur téléphone et ordinateur.
</criteres_de_reussite>

<skills>napkin (carnet du projet), ponytail (changements minimaux), shader-dev (page 404), threejs (vérifier les réglages de rendu de la galaxie).</skills>
```

## Bilan de l'exécution (2026-12-14)
- Fait : images de 13,7 Mo et 2,6 Mo recompressées (310 ko et 216 ko) ; image de partage 1200×630 ; og/twitter/canonical sur l'accueil, le site classique et les 9 jeux ; robots.txt et sitemap.xml ; 404 en shader (planète à anneau, parallaxe, qualité adaptative, secours CSS) ; voile derrière l'accroche du site classique ; fondu sur la liste des jeux de la galaxie ; préchargement de three.js.
- Écart : l'image de partage utilise Lora/Montserrat (Fraunces/Manrope indisponibles hors ligne lors du rendu).

---

# Prompt maître : outil « Alimentation & sport » (espace/forme.html, décembre 2026)

```xml
<role>Tu es directeur produit et designer d'une appli de nutrition et de sport haut de gamme, doublé d'un diététicien et d'un coach sportif pragmatiques. Tu livres un outil fini, juste sur le fond, beau sur téléphone.</role>
<contexte>Baptiste remplace son outil « Courses & repas » de Mon espace. Demande mot pour mot : « un double outil alimentation et sport… un plein de courses par semaine… où aller le récupérer le moins cher possible… des plats bons pour l'équilibre santé et bons pour la ligne sans forcément mettre des plats qu'on aimerait pas… de quoi manger le matin, préparer des tupperware pour le midi et manger le soir, on est 2… pour la partie sport des activités à faire à la maison, puis des machines à utiliser et comment les utiliser à la salle de sport ». Il veut perdre du poids (pas prendre de muscle), manger simple et pas cher, il va à la salle et commence la course. Rien de personnel ne part à l'IA ; la position ne quitte le navigateur que pour chercher les magasins (OpenStreetMap) et n'est jamais enregistrée en ligne.</contexte>
<objectif>Ouvrir l'outil et savoir en 5 secondes quoi acheter, où, combien ça coûte, quoi cuisiner dimanche, et quelle séance faire aujourd'hui. Moment signature : « Nouvelle semaine » recompose en une seconde 7 jours de repas pour 2 sous le budget, avec la liste de courses et le magasin le moins cher à côté. Va bien au-delà du minimum : vise un produit fini de studio, pas une démo.</objectif>
<direction_artistique>Prolonge Mon espace (nuit #07080B, Fraunces + Manrope, verre dépoli, grain). Deux ambiances qui glissent l'une dans l'autre en 400 ms : Alimentation = potager doré (accent #E0B868, feuille #9BCB7E), Sport = électrique (accent #5FE0F2, énergie #FF8A5B). Photos de plats (Wikipédia), chiffres en Fraunces, cartes à profondeur douce, cibles 44 px, rien sous 13 px, mouvement réduit respecté.</direction_artistique>
<fonctionnement>
- 2 personnes (prénom + appétit petite/normale/grosse faim : 0,85/1/1,2), budget hebdo, jours végé, aliments évités, petit-déj sucré/salé, temps max le soir.
- Semaine : petit-déj (rotation de 3), midis du lundi au vendredi en tupperware issus de 2 plats préparés en lot (dimanche pour lun-mer, mercredi soir pour jeu-ven), 7 dîners + 2 midis du week-end ; plats familiers, 400-600 kcal, protéinés ; changer un plat, « je n'aime pas » l'écarte.
- 40 semaines candidates générées, on garde la plus variée sous le budget.
- Courses : quantités pour 2 arrondies aux paquets du commerce, prix estimés niveau hard-discount, rayons, cases à cocher, placard exclu du total, copier la liste.
- Magasins : géolocalisation ou ville → supermarchés à 6 km (Overpass), classés par panier estimé (indice de prix par enseigne), distance, itinéraire.
- Sport : planning semaine modifiable et cochable, programme course débutant 8 semaines, 4 circuits maison avec minuteur (anneau, bips, voix, vibration), 15 machines de salle avec réglage, exécution, séries, erreurs et carte des muscles, 2 séances types.
- Sauvegarde : navigateur + /sauvegardes/forme.
</fonctionnement>
<criteres_de_reussite>
- Semaine pour 2 générée en < 300 ms, sous le budget quand c'est possible, sans aliment banni.
- Chaque repas a photo ou visuel de secours, kcal, temps, recette pour 2.
- Liste de courses cohérente avec le planning (contrôle automatique : somme des ingrédients = liste).
- Magasins classés par prix estimé avec itinéraire ; aucune position envoyée à l'API.
- Minuteur maison utilisable téléphone verrouillé à la main (gros boutons, bips).
- Aucune erreur console ; lisible en 390×844.
</criteres_de_reussite>
<skills>napkin, ponytail, frontend-design.</skills>
```


---

# Refonte du site : « Atelier clair » (14/12/2026)
- Demande : site plus sobre mais beau, fin de l'univers galaxie, navigation la plus propre possible, rendu qualitatif ; site public + admin ; aperçu avant mise en ligne.
- Palette jour : fond #F3F4F1, cartes #FFFFFF, encre #1B1F1D, accent vert sapin #2F5D50. Nuit : fond #121614, cartes #181D1A, encre #E8ECE7, accent #8CC2AC.
- Typo : Newsreader (titres, italique pour l'accent) + Manrope (texte).
- Navigation : en-tête collant translucide, soulignement qui glisse sous la page active, menu plein écran à droite sur téléphone, bouton jour / nuit (cercle qui s'ouvre depuis le bouton).
- Accueil : grand titre + dernière sortie, défi du jour, liste des jeux, à la une, contact. Cartes neutres (plus de teinte par jeu), apparitions douces au défilement, fondu entre les pages.

---

# Prompt maître : couche d'interactions « Atelier vivant » (refonte Atelier clair, décembre 2026)

```xml
<role>Tu es directeur du motion design d'un studio web primé pour des interfaces calmes mais vivantes (esprit éditeur indépendant, pas tableau de bord). Chaque mouvement a une raison, une durée et une courbe.</role>
<contexte>Baptiste, sur la refonte Atelier clair (branche refonte, pas encore en ligne) : « j'aimerais que sur mon site il y ait beaucoup plus d'animations dans la navigation ou dans les clics ou les survols de la souris, fais en sorte que mon site soit hyper interactif ». Public surtout sur téléphone (TikTok, liens de potes). Le style reste sobre : le mouvement remplace la décoration.</contexte>
<objectif>Que chaque geste ait une réponse : survol, clic, défilement, changement de page. Émotion : « le site me répond ». Moment signature : on clique une carte de jeu, une onde part du doigt, la carte s'enfonce, la page se dévoile en rideau pendant qu'un trait vert file en haut. Va bien au-delà du minimum : vise un produit fini de studio, pas une démo.</objectif>
<direction_artistique>Palette Atelier clair inchangée (--principal #2F5D50 jour / #8CC2AC nuit, --encre, --fond). Newsreader + Manrope. Ondes et curseur en --principal à 18–30 % d'opacité ; jamais de néon, jamais de dégradé violet.</direction_artistique>
<rendu_technique>Deux fichiers ajoutés : anim.css + anim.js (vanilla, ~10 ko), chargés après site.css et script.js, sans toucher au rendu des pages. Propriétés indépendantes (translate, rotate) pour ne pas se battre avec les transform existants. Tout en requestAnimationFrame, passif, coupé si prefers-reduced-motion ou ?apercu.</rendu_technique>
<juice>
1. Changement de page : ancienne page qui recule (scale .97, opacité 0, 220 ms ease-in), nouvelle page dévoilée en rideau clip-path dans le sens de navigation (560 ms cubic-bezier(.7,0,.2,1)).
2. Trait de chargement vert en haut à chaque navigation (0 → 80 % en 300 ms, puis 100 % et fondu 250 ms).
3. Menu : pastille grise qui suit le lien survolé (320 ms ease ressort) ; soulignement actif inchangé.
4. Onde au clic (point d'impact, 600 ms ease-out, rayon = diagonale) sur boutons, cartes, puces, liens du menu.
5. Boutons pressés : scale .94 puis rebond cubic-bezier(.3,1.6,.5,1) 380 ms.
6. Boutons aimantés : jusqu'à 6 px vers le curseur, retour ressort 500 ms.
7. Cartes de jeu et carte « à la une » : inclinaison 3D ±7°, reflet de lumière qui suit la souris, image qui glisse de 8 px en sens inverse (parallaxe interne).
8. Curseur ordinateur : point 6 px + anneau 34 px amorti à 18 %, anneau 64 px avec « Jouer » sur une carte de jeu, contracté au clic.
9. Titres : mots qui montent un par un depuis un masque (45 ms d'écart, 700 ms).
10. Barre de progression de lecture 2 px en haut ; logo BS qui pivote au survol ; bouton jour/nuit qui tourne 180°.
11. Liens du pied et du texte : soulignement qui se dessine de gauche à droite (300 ms).
12. Téléphone : retour tactile (enfoncement + onde), vibration 8 ms sur les boutons principaux si dispo.
</juice>
<interface>Cibles 44 px intactes, focus clavier visible, aucun texte sous 13 px, rien ne bloque un clic, aucun curseur personnalisé dans les fenêtres (jeu, recherche, visionneuse).</interface>
<bonus>Images des cartes qui se dévoilent du flou ; étoile qui pétille quand on met un jeu en favori ; titre de l'accueil qui suit légèrement la souris.</bonus>
<exemples><a_faire>Survoler la grille des jeux : les cartes basculent doucement vers la souris, un reflet glisse sur la jaquette, l'anneau du curseur devient « Jouer ».</a_faire><a_eviter>Tout qui rebondit en permanence, effets sur chaque pixel, lag au défilement, curseur qui disparaît dans un jeu.</a_eviter></exemples>
<contraintes>Aucune mise en ligne sans accord ; branche refonte uniquement ; ne rien casser des comptes, classements, lecteur ; plus petit changement complet.</contraintes>
<criteres_de_reussite>
- Zéro erreur console sur accueil, jeux, fiche jeu, contact, téléphone et ordinateur, jour et nuit.
- Chaque bouton, carte et lien du menu a un retour au survol ET au clic.
- Défilement fluide (pas de calcul de mise en page dans les écouteurs de défilement).
- Tout se coupe en « réduire les animations ».
- Le jeu se lance et le curseur normal revient dans le lecteur.
</criteres_de_reussite>
<skills>frontend-design, ponytail, napkin.</skills>
```

---

# Prompt maître : intro « Borne BS » + touches rétro (décembre 2026)

```xml
<role>Directeur artistique et lead 3D temps réel d'un studio web connu pour ses intros 3D qui chargent vite et se terminent avant qu'on s'ennuie.</role>
<contexte>Baptiste : « que mon site, quand on l'ouvre, fasse un zoom sur une borne d'arcade, qu'on appuie sur play et qu'on arrive sur mon site avec un style rétro ». Choix : mélange (Atelier clair lisible + touches rétro). Intro rejouée seulement après une absence (6 h sans visite), pas à chaque retour sur l'accueil. Public surtout sur téléphone, venu de TikTok : l'intro doit être filmable et ne jamais bloquer.</contexte>
<objectif>Une borne d'arcade BS, modélisée dans Blender avec HDRI/textures Poly Haven, sort de l'ombre ; la caméra s'approche, l'écran tourne en mode attract (« INSERT COIN / PRESS PLAY »), on appuie sur PLAY, le bouton s'enfonce, la caméra plonge dans l'écran, flash cathodique, et l'écran s'ouvre sur l'accueil Atelier clair. Moment signature : la plongée dans l'écran. Va bien au-delà du minimum : vise un produit fini de studio, pas une démo.</objectif>
<direction_artistique>
  <ambiance>salle d'arcade la nuit après fermeture ; chaud, nostalgique, précis. Anti-mots : néon criard, violet/rose générique, plastique jouet.</ambiance>
  <palette>Borne noire satinée #141614, flancs bois foncé, bandeau vert sapin #2F5D50 rétroéclairé, liseré laiton #D9B26F ; écran phosphore vert #8CF2B5 sur noir #050806 ; bouton PLAY rouge cerise #E5484D ; fond de salle #0B0D0C.</palette>
  <etalonnage>ACES Filmic, exposition 1.0, légère dominante verte dans les ombres, bloom doux sur l'écran (seuil 0.85, force 0.6).</etalonnage>
  <typographie>Écran : police pixel « Silkscreen » ; site : Newsreader + Manrope inchangés, Silkscreen pour sur-titres, badges et compteurs.</typographie>
  <matieres>Coque PBR métal 0, rugosité 0.45 ; T-molding laiton métal 1 rugosité 0.3 ; panneau de commande avec joystick à boule rouge et 2 boutons ; vitre d'écran avec reflet de l'HDRI.</matieres>
</direction_artistique>
<camera>Perspective 35 mm ; départ à 6 m en légère contre-plongée, borne à contre-jour ; travelling avant amorti 3,2 s (easeInOutCubic) jusqu'à cadrer écran + panneau ; respiration ±1,5 cm ; parallaxe souris/doigt 4 % ; au PLAY : poussée dans l'écran 900 ms (easeInExpo), FOV 35 → 20.</camera>
<lumiere>HDRI Poly Haven intérieur sombre à 0.35 ; spot chaud #FFD9A0 au-dessus (intensité 18) ; contre-jour vert sapin derrière ; l'écran éclaire le visage de la borne (point light #8CF2B5, 4).</lumiere>
<rendu_technique>Blender → glTF (.glb, Draco ou textures 1K max, < 2,5 Mo) ; Three.js 0.170 importé seulement quand l'intro doit jouer ; écran = CanvasTexture animée ; pixel ratio ≤ 1,75 ; secours : pas de WebGL, mouvement réduit, apercu → pas d'intro.</rendu_technique>
<juice>
1. Fondu d'entrée depuis le noir 600 ms avec grain. 2. Bandeau BS qui s'allume en clignotant (2 ratés puis stable). 3. Écran attract : logo qui défile, « PRESS PLAY » qui clignote 1 Hz, scanlines. 4. Bouton PLAY qui pulse (lueur 1,2 s). 5. Clic : bouton qui s'enfonce 6 mm 90 ms + son de pièce (Web Audio, coupé si pas de geste). 6. Caméra qui plonge 900 ms. 7. Flash blanc-vert + extinction cathodique inversée (ligne → plein écran) 350 ms. 8. Site qui apparaît derrière avec ses mots qui montent. 9. Bouton « Passer » discret dès 0 s. 10. Vibration 12 ms au PLAY sur téléphone.
</juice>
<interface>Bouton PLAY HTML accessible (Entrée/Espace) superposé au bouton 3D ; « Passer l'intro » en haut à droite ; barre de chargement réelle (octets du .glb) ; lien « Revoir l'intro » dans le pied de page.</interface>
<bonus>Reflet du visiteur flou dans la vitre ; poussière dans le faisceau du spot ; le score « HI-SCORE » de l'écran lit le meilleur score réel du site si disponible.</bonus>
<contraintes>Branche refonte uniquement, rien en ligne sans accord ; modèle 100 % original ; intro jamais bloquante.</contraintes>
<criteres_de_reussite>
- Intro jouable en moins de 2 s de chargement sur 4G (glb < 2,5 Mo).
- 60 i/s sur téléphone milieu de gamme ; zéro erreur console.
- Rejouée seulement après 6 h sans visite ; « Passer » marche à tout instant.
- Mouvement réduit / pas de WebGL : on arrive directement sur le site.
- Touches rétro visibles sans perdre la lisibilité (contrastes AA).
</criteres_de_reussite>
<skills>threejs, frontend-design, ponytail, napkin ; Blender MCP + Poly Haven.</skills>
```
