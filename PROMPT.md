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
