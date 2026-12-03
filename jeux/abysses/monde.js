// =========================================================
// ABYSSES — le monde : relief, zones, décors, espèces, trésors
// 1 unité = 4 mètres de profondeur affichée
// =========================================================
"use strict";
(function (AB) {
const { V, Q, lisse } = AB;
const METRES = 4;
AB.METRES = METRES;
AB.prof = (y) => Math.max(0, -y * METRES);

/* ---------------- Zones ---------------- */
AB.ZONES = [
  { id: "recif", nom: "Le Récif turquoise", de: 0, sous: "Lumière, couleurs et vie à profusion" },
  { id: "kelp", nom: "La Forêt de kelp", de: 220, sous: "Des cathédrales d'algues dorées" },
  { id: "crepus", nom: "La Zone crépusculaire", de: 700, sous: "Le dernier souffle du soleil" },
  { id: "abysses", nom: "Les Abysses", de: 1850, sous: "Le noir absolu, et pourtant la vie" },
  { id: "cite", nom: "La Cité engloutie", de: 3800, sous: "Ce que personne n'aurait dû trouver" },
];
AB.zoneDe = (m) => { let z = AB.ZONES[0]; for (const x of AB.ZONES) if (m >= x.de) z = x; return z; };

// Ambiance de l'eau selon la profondeur (en mètres)
const AMB = [
  [0, { insH: [0.045, 0.3, 0.38], insB: [0.006, 0.08, 0.125], sigma: [0.05, 0.02, 0.017], sol: 1.1, caus: 1.0, expo: 1.0, sat: 1.18, gain: [1.0, 1.0, 0.98], lift: [0.0, 0.008, 0.016], bloom: 0.5 }],
  [140, { insH: [0.02, 0.2, 0.32], insB: [0.002, 0.045, 0.1], sigma: [0.085, 0.027, 0.021], sol: 1.0, caus: 0.55, expo: 1.1, sat: 1.15, gain: [0.98, 1.0, 1.0], lift: [0.0, 0.01, 0.022], bloom: 0.6 }],
  [420, { insH: [0.005, 0.085, 0.19], insB: [0.0005, 0.018, 0.055], sigma: [0.12, 0.034, 0.025], sol: 0.6, caus: 0.1, expo: 1.35, sat: 1.12, gain: [0.95, 1.0, 1.04], lift: [0.0, 0.01, 0.026], bloom: 0.7 }],
  [900, { insH: [0.001, 0.016, 0.065], insB: [0.0, 0.003, 0.018], sigma: [0.14, 0.042, 0.03], sol: 0.22, caus: 0.0, expo: 1.7, sat: 1.12, gain: [0.92, 1.0, 1.08], lift: [0.0, 0.008, 0.026], bloom: 0.85 }],
  [1900, { insH: [0.0, 0.003, 0.013], insB: [0.0, 0.0, 0.003], sigma: [0.15, 0.048, 0.034], sol: 0.0, caus: 0.0, expo: 2.0, sat: 1.15, gain: [0.95, 1.0, 1.06], lift: [0.0, 0.005, 0.016], bloom: 1.0 }],
  [3700, { insH: [0.0, 0.0015, 0.008], insB: [0.0, 0.0, 0.0015], sigma: [0.16, 0.052, 0.038], sol: 0.0, caus: 0.0, expo: 2.1, sat: 1.18, gain: [0.96, 1.0, 1.08], lift: [0.004, 0.0, 0.018], bloom: 1.05 }],
  [4200, { insH: [0.0, 0.01, 0.02], insB: [0.0, 0.0015, 0.005], sigma: [0.14, 0.048, 0.038], sol: 0.0, caus: 0.0, expo: 2.0, sat: 1.22, gain: [0.95, 1.02, 1.08], lift: [0.01, 0.0, 0.026], bloom: 1.15 }],
];
AB.ambiance = function (m, eveil) {
  let a = AMB[0], b = AMB[AMB.length - 1];
  for (let i = 0; i < AMB.length - 1; i++) if (m >= AMB[i][0] && m < AMB[i + 1][0]) { a = AMB[i]; b = AMB[i + 1]; break; }
  if (m >= AMB[AMB.length - 1][0]) a = b;
  const t = a === b ? 0 : lisse(0, 1, (m - a[0]) / (b[0] - a[0]));
  const r = {};
  for (const k in a[1]) { const x = a[1][k], y = b[1][k]; r[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : x + (y - x) * t; }
  if (eveil && m > 3500) { const e = eveil * lisse(3500, 3900, m); r.insH = r.insH.map((v, i) => v + [0.0, 0.03, 0.04][i] * e); r.insB = r.insB.map((v, i) => v + [0.0, 0.008, 0.014][i] * e); }
  return r;
};

/* ---------------- Relief ---------------- */
const X0 = -260, Z0 = -140, PAS = 2, NX = 261, NZ = 1331; // z jusqu'à 2520
AB.GRILLE = { X0, Z0, PAS, NX, NZ };
const PROFIL = [[-140, -9], [0, -11], [250, -42], [300, -60], [340, -63], [680, -138], [735, -205], [760, -212], [1080, -420], [1150, -488], [1200, -494], [1700, -690], [1790, -960], [1840, -982], [2520, -1015]];
function profil(z) {
  if (z <= PROFIL[0][0]) return PROFIL[0][1];
  for (let i = 0; i < PROFIL.length - 1; i++) { const [za, ya] = PROFIL[i], [zb, yb] = PROFIL[i + 1]; if (z < zb) { const t = (z - za) / (zb - za), s = t * t * (3 - 2 * t); return ya + (yb - ya) * (Math.abs(yb - ya) / (zb - za) > 0.8 ? s : t); } }
  return PROFIL[PROFIL.length - 1][1];
}
AB.SOURCES = [[-40, 1330], [55, 1480], [-25, 1620]]; // champs de sources hydrothermales
AB.PORTE = [0, 2380];
AB.EPAVE = [34, 515];
function hauteurBrute(x, z) {
  const base = profil(z);
  const ax = Math.abs(x);
  const zone = z < 300 ? 0 : z < 700 ? 1 : z < 1160 ? 2 : z < 1790 ? 3 : 4;
  let h = base;
  // parois du canyon
  const mur = (24 + Math.min(200, -base * 0.22)) * lisse(120, 250, ax + (AB.fbm(z * 0.01, x * 0.01, 3) - 0.5) * 60);
  h += mur;
  const n = AB.fbm(x * 0.025 + 13, z * 0.025, 5) - 0.5, n2 = AB.fbm(x * 0.09, z * 0.09 + 7, 3) - 0.5;
  if (zone === 0) { h += n * 7 + n2 * 1.6; h -= lisse(0.15, 0.45, Math.abs(Math.sin(x * 0.03 + Math.sin(z * 0.02) * 2))) * 0; }
  else if (zone === 1) h += n * 12 + n2 * 2.5;
  else if (zone === 2) { const t = n * 30; h += Math.floor(t / 5) * 5 + lisse(0, 1, (t / 5) % 1) * 5 * 0.4 + n2 * 3; }
  else if (zone === 3) { h += n * 18 + n2 * 4; for (const [sx, sz] of AB.SOURCES) { const d = Math.hypot(x - sx, z - sz); h += 14 * Math.exp(-d * d / 900); } }
  else { const t = n * 10; h += Math.round(t / 2) * 2 * 0.8 + n2 * 1.2; const dp = Math.hypot(x - AB.PORTE[0], (z - AB.PORTE[1]) * 0.6); h -= 0; const pl = Math.hypot(x, z - 2150); h = h + (base - h) * lisse(70, 40, pl) * 0.9; }
  return Math.min(h, -2.5 - Math.max(0, 20 - z) * 0);
}
let H = null, HN = null;
AB.construireRelief = function () {
  H = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = hauteurBrute(X0 + i * PAS, Z0 + j * PAS);
  const data = new Float32Array(NX * NZ * 4);
  const h = (i, j) => H[Math.max(0, Math.min(NZ - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = (j * NX + i) * 4, z = Z0 + j * PAS;
    const dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PAS), dz = (h(i, j + 1) - h(i, j - 1)) / (2 * PAS);
    let moy = 0; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) moy += h(i + a, j + b); moy /= 8;
    const ao = Math.max(0.02, Math.min(0.98, 0.62 + (h(i, j) - moy) * 0.09));
    const mat = z < 300 ? 0 : z < 700 ? 1 : z < 1160 ? 2 : z < 1790 ? 3 : 4;
    data[k] = h(i, j); data[k + 1] = -dx; data[k + 2] = -dz; data[k + 3] = mat + ao;
  }
  HN = data;
  AB.RELIEF = data;
};
AB.sol = function (x, z) {
  const gx = (x - X0) / PAS, gz = (z - Z0) / PAS, i = Math.max(0, Math.min(NX - 2, Math.floor(gx))), j = Math.max(0, Math.min(NZ - 2, Math.floor(gz)));
  const fx = Math.max(0, Math.min(1, gx - i)), fz = Math.max(0, Math.min(1, gz - j));
  const a = H[j * NX + i], b = H[j * NX + i + 1], c = H[(j + 1) * NX + i], d = H[(j + 1) * NX + i + 1];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
};
AB.normaleSol = function (x, z) { const e = 1.5; return V.norm([AB.sol(x - e, z) - AB.sol(x + e, z), 2 * e, AB.sol(x, z - e) - AB.sol(x, z + e)]); };

/* ---------------- Encyclopédie (carnet) ---------------- */
// d : données de recherche gagnées au premier scan
AB.ESPECES = [
  // Récif
  { id: "clown", nom: "Poisson-clown", latin: "Amphiprion ocellaris", z: "recif", t: "faune", d: 5, desc: "Il vit au cœur des anémones : une couche de mucus le protège de leurs cellules urticantes, et l'anémone le protège en retour." },
  { id: "chirurgien", nom: "Chirurgien bleu", latin: "Paracanthurus hepatus", z: "recif", t: "faune", d: 5, desc: "Son nom vient de l'épine aussi tranchante qu'un scalpel cachée à la base de sa queue." },
  { id: "perroquet", nom: "Poisson-perroquet", latin: "Scarus sp.", z: "recif", t: "faune", d: 5, desc: "Il broute le corail avec son bec et rejette du sable fin : une partie des plages tropicales vient de lui." },
  { id: "tortue", nom: "Tortue verte", latin: "Chelonia mydas", z: "recif", t: "faune", d: 10, desc: "Adulte, elle ne mange que des herbes marines. Elle doit son nom à la couleur verte de sa graisse." },
  { id: "requin", nom: "Requin-baleine", latin: "Rhincodon typus", z: "recif", t: "faune", d: 25, rare: true, desc: "Le plus grand poisson du monde, jusqu'à 18 mètres. Ce géant paisible se nourrit de plancton qu'il filtre." },
  { id: "cerf", nom: "Corail corne de cerf", latin: "Acropora cervicornis", z: "recif", t: "flore", d: 5, desc: "Un corail bâtisseur qui pousse de 10 à 20 cm par an. Il est aujourd'hui en danger critique d'extinction." },
  { id: "cerveau", nom: "Corail cerveau", latin: "Diploria labyrinthiformis", z: "recif", t: "flore", d: 5, desc: "Ses sillons rappellent un cerveau. Certaines colonies vivent plusieurs siècles." },
  { id: "table", nom: "Corail table", latin: "Acropora hyacinthus", z: "recif", t: "flore", d: 5, desc: "Il s'étale en large plateau pour capter un maximum de lumière, indispensable aux algues qui le nourrissent." },
  { id: "anemone", nom: "Anémone magnifique", latin: "Heteractis magnifica", z: "recif", t: "flore", d: 5, desc: "Malgré ses airs de fleur, c'est un animal carnivore armé de milliers de cellules urticantes." },
  { id: "gorgone", nom: "Gorgone pourpre", latin: "Paramuricea clavata", z: "recif", t: "flore", d: 5, desc: "Son éventail pousse perpendiculaire au courant pour filtrer le plus de nourriture possible." },
  { id: "eponge", nom: "Éponge tubulaire", latin: "Aplysina sp.", z: "recif", t: "flore", d: 5, desc: "Un animal sans organes : elle filtre jusqu'à des milliers de litres d'eau par jour." },
  { id: "rascasse", nom: "Rascasse volante", latin: "Pterois volitans", z: "recif", t: "faune", d: 10, desc: "Splendide et redoutable : ses longues épines dorsales portent un venin douloureux. Elle chasse en rabattant les petits poissons avec ses nageoires en éventail." },
  { id: "hippocampe", nom: "Hippocampe", latin: "Hippocampus kuda", z: "recif", t: "faune", d: 10, desc: "Un poisson qui nage debout. Chez lui, c'est le mâle qui porte les œufs dans une poche ventrale jusqu'à l'éclosion." },
  // Kelp
  { id: "crabe", nom: "Tourteau", latin: "Cancer pagurus", z: "kelp", t: "faune", d: 5, desc: "Il marche en crabe entre les crampons du kelp. Ses pinces puissantes brisent sans peine la coquille des moules." },
  { id: "espadon", nom: "Espadon", latin: "Xiphias gladius", z: "kelp", t: "faune", d: 15, desc: "Il réchauffe ses yeux et son cerveau grâce à un organe spécial pour chasser dans les eaux froides et profondes. Son rostre lui sert à assommer ses proies." },
  { id: "sardine", nom: "Sardine", latin: "Sardina pilchardus", z: "kelp", t: "faune", d: 5, desc: "En bancs de milliers d'individus, elles bougent comme un seul être pour dérouter les prédateurs." },
  { id: "merou", nom: "Mérou brun", latin: "Epinephelus marginatus", z: "kelp", t: "faune", d: 10, desc: "Il naît femelle et devient mâle en vieillissant. Curieux, il vient souvent observer les plongeurs." },
  { id: "manta", nom: "Raie manta", latin: "Mobula birostris", z: "kelp", t: "faune", d: 15, desc: "Jusqu'à 7 mètres d'envergure et l'un des plus gros cerveaux parmi les poissons." },
  { id: "lune", nom: "Méduse lune", latin: "Aurelia aurita", z: "kelp", t: "faune", d: 5, desc: "On la reconnaît à ses quatre anneaux en forme de trèfle. Elle n'a ni cerveau ni cœur." },
  { id: "kelp", nom: "Kelp géant", latin: "Macrocystis pyrifera", z: "kelp", t: "flore", d: 5, desc: "Cette algue peut grandir de 60 cm par jour. Ses flotteurs remplis de gaz la tiennent debout." },
  { id: "posidonie", nom: "Posidonie", latin: "Posidonia oceanica", z: "kelp", t: "flore", d: 5, desc: "Une vraie plante à fleurs, pas une algue. Ses herbiers produisent énormément d'oxygène." },
  // Crépuscule
  { id: "hache", nom: "Poisson-hache", latin: "Argyropelecus sp.", z: "crepus", t: "faune", d: 10, desc: "Les lumières de son ventre imitent la lueur venue d'en haut et effacent sa silhouette." },
  { id: "lanterne", nom: "Poisson-lanterne", latin: "Myctophidae", z: "crepus", t: "faune", d: 10, desc: "Parmi les vertébrés les plus nombreux de la planète. Chaque nuit, ils remontent de centaines de mètres." },
  { id: "atolla", nom: "Méduse Atolla", latin: "Atolla wyvillei", z: "crepus", t: "faune", d: 15, desc: "Attaquée, elle déclenche une alarme lumineuse bleue pour attirer un prédateur encore plus gros que le sien." },
  { id: "siphono", nom: "Siphonophore", latin: "Siphonophora", z: "crepus", t: "faune", d: 15, desc: "Pas un animal mais une colonie d'individus soudés. Certaines dépassent 40 mètres de long." },
  { id: "cachalot", nom: "Cachalot", latin: "Physeter macrocephalus", z: "crepus", t: "faune", d: 30, rare: true, desc: "Il plonge à plus de 2 000 m en retenant son souffle pendant une heure pour chasser le calmar géant. Son cerveau est le plus lourd du règne animal." },
  { id: "calmar", nom: "Calmar géant", latin: "Architeuthis dux", z: "crepus", t: "faune", d: 30, rare: true, desc: "Ses yeux, larges comme une assiette, sont parmi les plus grands du règne animal." },
  { id: "verre", nom: "Éponge de verre", latin: "Euplectella aspergillum", z: "crepus", t: "flore", d: 10, desc: "Son squelette est en silice, comme du verre. Un couple de crevettes y passe souvent toute sa vie." },
  { id: "crinoide", nom: "Lys de mer", latin: "Crinoidea", z: "crepus", t: "flore", d: 10, desc: "Malgré son nom, c'est un animal, cousin des étoiles de mer. Il existait déjà avant les dinosaures." },
  { id: "plume", nom: "Plume de mer", latin: "Pennatulacea", z: "crepus", t: "flore", d: 10, desc: "Une colonie de polypes qui s'illumine en vagues violettes quand on la touche." },
  // Abysses
  { id: "baudroie", nom: "Baudroie abyssale", latin: "Melanocetus johnsonii", z: "abysses", t: "faune", d: 20, desc: "Son leurre brille grâce à des bactéries. Les proies qui s'en approchent finissent dans sa gueule." },
  { id: "dumbo", nom: "Pieuvre dumbo", latin: "Grimpoteuthis sp.", z: "abysses", t: "faune", d: 20, desc: "Elle nage en battant ses nageoires en forme d'oreilles, jusqu'à 7 000 mètres de profondeur." },
  { id: "isopode", nom: "Isopode géant", latin: "Bathynomus giganteus", z: "abysses", t: "faune", d: 15, desc: "Ce cousin géant du cloporte peut jeûner plusieurs années en attendant qu'un festin tombe du ciel." },
  { id: "crevette", nom: "Crevette des sources", latin: "Rimicaris exoculata", z: "abysses", t: "faune", d: 15, desc: "Sans yeux classiques, elle perçoit la très faible lueur des sources chaudes grâce à un organe sur son dos." },
  { id: "blobfish", nom: "Blobfish", latin: "Psychrolutes marcidus", z: "abysses", t: "faune", d: 20, desc: "Dans son milieu, il a l'air d'un poisson ordinaire. C'est la décompression en remontant qui lui donne sa célèbre allure de gelée triste." },
  { id: "chimere", nom: "Chimère", latin: "Chimaeriformes", z: "abysses", t: "faune", d: 20, desc: "Surnommée « requin fantôme ». Ses ancêtres nageaient déjà il y a 400 millions d'années." },
  { id: "riftia", nom: "Ver tubicole géant", latin: "Riftia pachyptila", z: "abysses", t: "flore", d: 15, desc: "Sans bouche ni intestin, il vit grâce aux bactéries qu'il abrite, nourries par les gaz des sources." },
  { id: "cheminee", nom: "Fumeur noir", latin: "Source hydrothermale", z: "abysses", t: "flore", d: 20, desc: "De l'eau à plus de 350 °C jaillit de ces cheminées minérales. Ici, la vie se passe du soleil." },
  // Cité
  { id: "lumivore", nom: "Lumivore", latin: "Espèce inconnue", z: "cite", t: "faune", d: 30, inconnue: true, desc: "Ces rubans vivants semblent se nourrir de la lumière des ruines. Aucune trace dans les archives." },
  { id: "spectre", nom: "Raie-spectre", latin: "Espèce inconnue", z: "cite", t: "faune", d: 35, inconnue: true, rare: true, desc: "Presque transparente, elle ne laisse voir que le contour lumineux de ses ailes." },
  { id: "lys", nom: "Lys des abysses", latin: "Espèce inconnue", z: "cite", t: "flore", d: 25, inconnue: true, desc: "Une fleur qui brille sans soleil. Elle pousse seulement là où les dalles de la cité sont gravées." },
  { id: "gardienne", nom: "La Gardienne", latin: "Espèce oubliée", z: "cite", t: "faune", d: 100, inconnue: true, rare: true, cache: true, desc: "Gardienne de la cité depuis des millénaires. Elle n'attaque pas : elle observe, et elle se souvient." },
];
AB.ESP = Object.fromEntries(AB.ESPECES.map((e) => [e.id, e]));

/* ---------------- Trésors ---------------- */
AB.TYPES_TRESOR = {
  porcelaine: { nom: "Vase en porcelaine", valeur: 180, m: "antique_ceramic_vase_01", e: 1.4, desc: "Porcelaine bleue chargée en Chine, perdue avec son navire. Pas une seule fêlure." },
  jarre: { nom: "Jarre de terre cuite", valeur: 120, m: "ceramic_vase_02", e: 1.6, desc: "Elle transportait de l'huile ou du vin. Le sel l'a blanchie." },
  laiton: { nom: "Vase en laiton", valeur: 260, m: "brass_vase_01", e: 1.2, desc: "Un vase de cérémonie, encore brillant sous les concrétions." },
  conque: { nom: "Conque et sa perle", valeur: 300, m: "lambis_shell", e: 3.2, desc: "Une conque araignée. À l'intérieur, une perle rose parfaitement ronde." },
  caisse: { nom: "Caisse de pièces de huit", valeur: 450, m: "wooden_crate_01", e: 0.9, desc: "Monnaie d'argent espagnole, la plus répandue au monde au XVIIIᵉ siècle." },
  canon: { nom: "Canon du San Lucar", valeur: 700, m: "cannon_01", e: 0.9, desc: "Bronze et chêne. Le numéro gravé confirme le navire : San Lucar, 1741." },
  compas: { nom: "Compas du capitaine", valeur: 900, m: "seadogs_compass", e: 4, desc: "Encore réglé sur sa dernière route : plein ouest, vers la fosse." },
  coffre: { nom: "Coffre du San Lucar", valeur: 1500, m: "treasure_chest", e: 1.1, desc: "Rempli d'or… et d'une carte qui montre un gouffre plus loin, vers les profondeurs." },
  tablette: { nom: "Tablette gravée", valeur: 900, m: "tablette", e: 1, desc: "Des symboles inconnus qui brillent encore. Ils ne ressemblent à aucune écriture connue." },
  cristal: { nom: "Cristal de source", valeur: 700, m: "cristal", e: 1, desc: "Formé par les minéraux brûlants des fumeurs noirs. Il garde leur chaleur." },
  buste: { nom: "Buste du dernier roi", valeur: 1600, m: "marble_bust_01", e: 2.2, desc: "Un visage humain, sculpté ici, à 4 000 mètres. Qui vivait dans cette cité ?" },
  cristalB: { nom: "Cristal de la cité", valeur: 1400, m: "cristalB", e: 1, desc: "Il pulse doucement, comme s'il respirait." },
  coeur: { nom: "Cœur de la cité", valeur: 6000, m: "coeur", e: 1, desc: "La lumière qui faisait vivre la cité." },
  caisseScellee: { nom: "Caisse scellée du Consortium", valeur: 2500, m: "wooden_crate_01", e: 1.3, desc: "Un logo de compagnie minière et un mot : CONFIDENTIEL. Ils sont déjà venus ici." },
};
AB.TRESORS = [
  ["t1", "porcelaine", 22, 170], ["t2", "porcelaine", 17, 177], ["t3", "jarre", 27, 183], ["t4", "jarre", -60, 95], ["t5", "caisse", -35, 210], ["t6", "conque", 70, 130], ["t7", "conque", -88, 238], ["t8", "laiton", 95, 60],
  ["k1", "canon", 52, 506], ["k2", "coffre", 22, 530], ["k3", "compas", 40, 536], ["k4", "jarre", -70, 420], ["k5", "caisse", -20, 610], ["k6", "jarre", 85, 640], ["k7", "laiton", 60, 380],
  ["c1", "jarre", -40, 820], ["c2", "conque", 70, 950], ["c3", "tablette", 0, 1070], ["c4", "laiton", 30, 900],
  ["a1", "cristal", -36, 1336], ["a2", "cristal", 60, 1474], ["a3", "cristal", -20, 1628], ["a4", "buste", 20, 1560], ["a5", "tablette", -70, 1420],
  ["s1", "buste", -60, 2080], ["s2", "tablette", 50, 2000], ["s3", "tablette", -30, 2250], ["s4", "cristalB", 80, 2200], ["s5", "cristalB", -90, 2320], ["s6", "tablette", 20, 1940], ["s7", "cristalB", 0, 2150],
];
/* ---------------- Sanctuaires cachés & missions annexes ----------------
   Aucun n'apparaît sur le sonar : on les trouve en explorant. */
AB.SANCTUAIRES = [
  { id: "tortues", nom: "Le Cercle des tortues", x: -112, z: 232, r: 20, zone: "recif",
    decouverte: "Sept pierres levées, gravées de tortues. Quelqu'un a construit ça, il y a très longtemps.",
    mission: { titre: "Les écailles de nacre", txt: "Retrouve les 3 écailles de nacre dispersées dans le récif", type: "collecte", objets: [[-60, 40], [40, 250], [118, 150]], nom: "Écaille de nacre" },
    recompense: { credits: 400, donnees: 15, bonus: "batterie", txt: "Charme de la tortue : +15 % d'autonomie" } },
  { id: "autel", nom: "L'Autel englouti", x: 96, z: 600, r: 22, zone: "kelp",
    decouverte: "Une table de pierre au milieu des algues. Dessus, une raie de bronze, et des pages de cuir collées par le sel.",
    mission: { titre: "Le journal du capitaine", txt: "Retrouve les 4 pages du journal du San Lucar", type: "collecte", objets: [[10, 470], [62, 548], [-48, 520], [24, 660]], nom: "Page du journal" },
    recompense: { credits: 500, donnees: 30, fragment: "journal", txt: "Le journal raconte la nuit où le San Lucar a suivi « la lumière sous la mer »." } },
  { id: "echos", nom: "La Grotte aux échos", x: -118, z: 960, r: 22, zone: "crepus",
    decouverte: "Une arche de roche, et un silence étrange. On dirait que l'eau écoute.",
    mission: { titre: "Le chant des profondeurs", txt: "Dans la grotte, éteins tes lumières (L) et reste immobile 15 secondes", type: "silence", duree: 15 },
    recompense: { donnees: 40, bonus: "sonar", fragment: "chant1", txt: "Hydrophone ancien : le sonar porte plus loin. Et ce chant… quelqu'un appelle, tout au fond." } },
  { id: "jardin", nom: "Le Jardin de verre", x: 112, z: 1085, r: 20, zone: "crepus",
    decouverte: "Un cercle parfait d'éponges de verre. Trop parfait pour être naturel.",
    mission: { titre: "La lumière cachée", txt: "Allume les projecteurs UV au centre du jardin", type: "uv" },
    recompense: { donnees: 35, credits: 600, fragment: "carte", txt: "Sous les UV, les éponges dessinent une carte : la cité, et un chemin vers son cœur." } },
  { id: "ancres", nom: "Le Cimetière d'ancres", x: 128, z: 1400, r: 24, zone: "abysses",
    decouverte: "Des canons, des caisses, des épaves de toutes les époques. Et des marques de forage récentes.",
    mission: { titre: "La caisse scellée", txt: "Remonte la caisse scellée à la surface", type: "tresor", tresor: ["x1", "caisseScellee", 132, 1408] },
    recompense: { donnees: 20, txt: "Le Consortium Abyssal sait que la cité existe. Ils vont te contacter." } },
  { id: "temple", nom: "Le Temple des sources", x: -95, z: 1705, r: 22, zone: "abysses",
    decouverte: "Un anneau de colonnes autour d'une source brûlante. Trois vasques vides attendent quelque chose.",
    mission: { titre: "L'offrande de feu", txt: "Apporte 3 cristaux de source dans ta soute jusqu'au temple", type: "offrande", n: 3 },
    recompense: { donnees: 50, credits: 800, fragment: "feu", txt: "Les vasques s'embrasent. Une voix, dans le métal de la coque : « Le chant ouvre la porte. »" } },
  { id: "biblio", nom: "La Bibliothèque engloutie", x: -112, z: 2290, r: 24, zone: "cite",
    decouverte: "Des murs entiers couverts de tablettes. L'histoire de la cité est écrite ici.",
    mission: { titre: "La mémoire de la cité", txt: "Scanne les 4 grandes tablettes de la bibliothèque aux UV", type: "glyphes", points: [[-122, 2280], [-100, 2282], [-118, 2302], [-104, 2300]] },
    recompense: { donnees: 60, fragment: "memoire", txt: "La cité n'est pas morte : elle dort, et la Gardienne veille sur son sommeil." } },
];
// fragments nécessaires pour le chant (vraie fin)
AB.FRAGMENTS = ["journal", "chant1", "carte", "feu", "memoire"];
AB.FINS = {
  pilleur: { titre: "Le Pilleur des abysses", txt: "Tu as pris le Cœur, et vendu la carte. Les foreuses du Consortium sont descendues la semaine suivante. La cité s'est éteinte pour toujours, et la Gardienne n'a plus jamais été revue." },
  prix: { titre: "Le Prix de la lumière", txt: "Tu as remonté le Cœur. Il brille dans une vitrine de musée, admiré par des millions de gens. Mais tout en bas, dans le noir, une cité s'éteint lentement." },
  gardien: { titre: "Le Gardien du silence", txt: "Tu as laissé le Cœur à sa place et gardé le secret. La cité dort toujours, veillée par sa Gardienne. Toi seul sais où elle se trouve." },
  tard: { titre: "Trop tard", txt: "Tu as laissé le Cœur… mais la carte était déjà vendue. Quand les navires du Consortium sont arrivés, la Gardienne a emporté la cité plus profond, là où personne ne la retrouvera." },
  eveil: { titre: "L'Éveil", txt: "Tu as chanté le chant de la cité. Elle s'est éveillée tout entière, et la mer s'est allumée jusqu'à la surface. La Gardienne t'a raccompagné jusqu'aux vagues. La cité a maintenant un ami là-haut." },
  exil: { titre: "L'Exil", txt: "Le chant a éveillé la cité, mais le Consortium connaissait l'endroit. Ensemble, la Gardienne et la cité ont glissé vers une fosse encore plus profonde. Elles t'ont laissé un dernier cristal, en souvenir." },
};
AB.GLYPHES = [[-48, 2030], [62, 2140], [-20, 2290]]; // obélisques à scanner aux UV

/* ---------------- Améliorations & recherche ---------------- */
AB.AMELIO = {
  coque: { nom: "Coque", unite: "m", niv: [300, 800, 3000, 4500], prix: [0, 300, 1500, 2800], req: [null, null, "nautile2", "nautile3"], desc: "Profondeur maximale avant que la pression n'abîme le sous-marin." },
  batterie: { nom: "Batterie", unite: "s", niv: [180, 300, 450, 650], prix: [0, 250, 800, 2000], req: [null, null, null, "nautile2"], desc: "Durée d'une plongée. À zéro, remontée d'urgence et la moitié de la soute perdue." },
  moteur: { nom: "Moteur", unite: "", niv: [1, 2, 3, 4], prix: [0, 300, 900, 2200], req: [null, null, null, null], desc: "Vitesse de croisière et de plongée." },
  projecteurs: { nom: "Projecteurs", unite: "", niv: [1, 2, 3], prix: [0, 400, 1200], req: [null, null, "nautile2"], desc: "Portée et puissance de tes lumières dans le noir." },
  sonar: { nom: "Sonar", unite: "", niv: [0, 1, 2], prix: [0, 500, 1400], req: [null, null, null], desc: "Niveau 1 : repère les trésors proches. Niveau 2 : trésors et créatures loin autour." },
  soute: { nom: "Soute", unite: "objets", niv: [3, 6, 10], prix: [0, 300, 1000], req: [null, null, "nautile2"], desc: "Nombre de trésors que tu peux remonter en une plongée." },
};
AB.RECHERCHES = [
  { id: "scanner", nom: "Scanner longue portée", donnees: 20, prix: 500, req: null, desc: "Scanne de plus loin et deux fois plus vite." },
  { id: "nautile2", nom: "Nautile II", donnees: 30, prix: 1200, req: null, desc: "Agrandit le sous-marin : nacelles de batteries, bras manipulateur, coque renforcée possible jusqu'à 3 000 m." },
  { id: "uv", nom: "Projecteurs UV", donnees: 60, prix: 1500, req: "nautile2", desc: "Révèle ce que la lumière normale ne montre pas. Touche U pour les allumer." },
  { id: "nautile3", nom: "Nautile III", donnees: 90, prix: 3000, req: "nautile2", desc: "Module laboratoire, quatre projecteurs et coque possible jusqu'à 4 500 m." },
];

/* ---------------- Objectifs ---------------- */
AB.OBJECTIFS = [
  { id: "scan3", txt: "Scanne 3 espèces du récif", rec: 150 },
  { id: "tresor2", txt: "Remonte 2 trésors à la surface", rec: 150 },
  { id: "coque2", txt: "Renforce la coque à l'atelier (800 m)", rec: 100 },
  { id: "epave", txt: "Trouve l'épave dans la forêt de kelp", rec: 250 },
  { id: "coffre", txt: "Remonte le coffre de l'épave", rec: 300 },
  { id: "crepus", txt: "Descends dans la zone crépusculaire (700 m)", rec: 300 },
  { id: "atolla", txt: "Scanne une méduse Atolla", rec: 250 },
  { id: "nautile2", txt: "Agrandis le sous-marin : Nautile II", rec: 300 },
  { id: "abysses", txt: "Atteins les abysses (1 850 m)", rec: 500 },
  { id: "sources", txt: "Trouve les sources hydrothermales", rec: 400 },
  { id: "cristal", txt: "Remonte un cristal de source", rec: 400 },
  { id: "nautile3", txt: "Construis le Nautile III", rec: 500 },
  { id: "uv", txt: "Équipe les projecteurs UV", rec: 300 },
  { id: "cite", txt: "Atteins la cité engloutie (3 800 m)", rec: 800 },
  { id: "glyphes", txt: "Allume les UV et scanne les 3 obélisques", rec: 600 },
  { id: "porte", txt: "Rejoins la grande porte de la cité", rec: 0 },
  { id: "carnet", txt: "Complète le carnet des profondeurs", rec: 0 },
];

/* ---------------- Placement des décors ---------------- */
const zone = (z) => (z < 300 ? 0 : z < 700 ? 1 : z < 1160 ? 2 : z < 1790 ? 3 : 4);
AB.construirePlacements = function () {
  const r = AB.graine(2026), P = {};
  const poser = (type, n, zmin, zmax, o = {}) => {
    P[type] = P[type] || [];
    let essais = 0;
    while (n > 0 && essais++ < n * 30) {
      let x, z;
      if (o.autour) { const [cx, cz, rr] = o.autour[Math.floor(r() * o.autour.length)]; const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rr; x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; }
      else { x = (r() - 0.5) * 2 * (o.largeur || 150); z = zmin + r() * (zmax - zmin); }
      if (o.filtre && !o.filtre(x, z)) continue;
      const y = AB.sol(x, z), nrm = AB.normaleSol(x, z);
      if (o.penteMax && nrm[1] < o.penteMax) continue;
      const e = (o.e || [1, 1]); const ech = e[0] + r() * (e[1] - e[0]);
      const q = o.aplomb ? Q.axe([0, 1, 0], r() * 6.283) : Q.mul(Q.axe(V.norm(V.cross([0, 1, 0], nrm)).map((v) => v || 0), Math.acos(Math.min(1, nrm[1])) * 0.7), Q.axe([0, 1, 0], r() * 6.283));
      const tt = o.teintes ? o.teintes[Math.floor(r() * o.teintes.length)] : [1, 1, 1];
      const v = 0.85 + r() * 0.3;
      P[type].push({ p: [x, y + (o.dy || 0) * ech, z], q: q.some(isNaN) ? Q.id() : q, e: ech, t: tt.map((c) => c * v), ph: r() * 6.28 });
      n--;
    }
  };
  // Récif
  const coraux = [[1.35, 0.42, 0.62], [0.5, 0.72, 1.45], [1.45, 0.7, 0.25], [0.85, 0.42, 1.35], [1.35, 1.1, 0.35], [0.45, 1.2, 0.9]];
  const nonEpave = (x, z) => Math.hypot(x - AB.EPAVE[0], z - AB.EPAVE[1]) > 26;
  poser("cerf", 340, -40, 300, { e: [0.8, 2.2], teintes: coraux, penteMax: 0.6 });
  poser("cerveau", 170, -40, 300, { e: [0.5, 1.6], dy: -0.15, penteMax: 0.6 });
  poser("table", 70, -40, 300, { e: [0.6, 1.4], teintes: coraux, penteMax: 0.75, aplomb: true });
  poser("gorgone", 120, -40, 300, { e: [0.8, 2.0], teintes: [[1, 1, 1], [1.2, 0.6, 0.4], [0.8, 0.5, 1.2]] });
  poser("anemone", 60, -40, 300, { e: [0.8, 1.6], penteMax: 0.7 });
  poser("eponge", 90, -40, 300, { e: [0.7, 1.5], teintes: [[1, 1, 1], [1.1, 0.5, 0.8], [0.6, 0.6, 1.2]] });
  poser("rock_07", 120, -40, 300, { e: [1.5, 5] }); poser("rock_09", 90, -40, 300, { e: [1.2, 4] }); poser("namaqualand_boulder_02", 14, -40, 300, { e: [5, 9] });
  poser("posidonie", 160, -40, 330, { e: [0.8, 1.5], penteMax: 0.8 });
  // Kelp
  poser("kelp", 420, 300, 700, { e: [0.7, 1.35], aplomb: true, filtre: (x, z) => nonEpave(x, z) && AB.fbm(x * 0.02, z * 0.02, 3) > 0.42 });
  poser("namaqualand_boulder_02", 50, 300, 700, { e: [4, 11], filtre: nonEpave }); poser("rock_07", 100, 300, 700, { e: [2, 6], filtre: nonEpave }); poser("namaqualand_boulder_02", 40, 300, 700, { e: [5, 12], filtre: nonEpave }); poser("rock_09", 90, 300, 700, { e: [1.5, 5] });
  poser("cannon_01", 4, 0, 0, { autour: [[AB.EPAVE[0], AB.EPAVE[1], 28]], e: [1.1, 1.2] }); poser("wooden_crate_01", 7, 0, 0, { autour: [[AB.EPAVE[0], AB.EPAVE[1], 30]], e: [0.9, 1.3] });
  poser("posidonie", 90, 300, 700, { e: [1, 1.8], filtre: nonEpave });
  poser("gorgone", 50, 300, 700, { e: [1.2, 2.6], teintes: [[1.3, 0.4, 0.3]] });
  poser("eponge", 40, 300, 700, { e: [1, 2] });
  // Crépuscule
  poser("moon_rock_01", 160, 700, 1160, { e: [3, 10] }); poser("moon_rock_05", 100, 700, 1160, { e: [3, 9] }); poser("namaqualand_boulder_02", 50, 700, 1160, { e: [6, 14] }); poser("moon_rock_03", 70, 700, 1160, { e: [3, 8] });
  poser("verre", 130, 720, 1160, { e: [0.8, 1.6], aplomb: true });
  poser("crinoide", 150, 720, 1160, { e: [0.8, 1.5], aplomb: true });
  poser("plume", 140, 720, 1160, { e: [0.8, 1.6], aplomb: true });
  poser("gorgone", 50, 720, 1160, { e: [1.5, 3], teintes: [[1.4, 0.3, 0.25]] });
  // Abysses
  const sources = AB.SOURCES.map(([x, z]) => [x, z, 26]);
  poser("moon_rock_01", 140, 1160, 1790, { e: [4, 12] }); poser("moon_rock_03", 120, 1160, 1790, { e: [3, 9] }); poser("moon_rock_05", 110, 1160, 1790, { e: [3, 8] });
  poser("cannon_01", 9, 0, 0, { autour: [[128, 1400, 22]], e: [1.1, 1.3] }); poser("wooden_crate_01", 10, 0, 0, { autour: [[128, 1400, 22]], e: [0.9, 1.4] });
  poser("cheminee", 24, 0, 0, { autour: AB.SOURCES.map(([x, z]) => [x, z, 18]), e: [0.8, 1.6], aplomb: true });
  poser("riftia", 110, 0, 0, { autour: sources, e: [0.8, 1.5], aplomb: true });
  poser("verre", 40, 1160, 1790, { e: [1, 1.8], aplomb: true });
  // Cité
  const cite = (x, z) => Math.hypot(x - AB.PORTE[0], z - AB.PORTE[1]) > 30;
  poser("colonne", 150, 1860, 2480, { e: [0.8, 1.5], aplomb: true, largeur: 140, filtre: cite });
  poser("bloc", 120, 1860, 2480, { e: [0.8, 1.8], aplomb: true, largeur: 140, filtre: cite });
  poser("arche", 24, 1880, 2350, { e: [1, 1.6], aplomb: true, largeur: 120, filtre: cite });
  poser("statue", 10, 1880, 2350, { e: [1.2, 2.2], aplomb: true, largeur: 110, filtre: cite }); poser("bronze_ray_statue", 5, 1880, 2350, { e: [5, 7], aplomb: true, largeur: 110, filtre: cite }); poser("bronze_shark_statue", 5, 1880, 2350, { e: [5, 7], aplomb: true, largeur: 110, filtre: cite }); poser("bronze_whale_statue", 5, 1880, 2350, { e: [5, 7], aplomb: true, largeur: 110, filtre: cite });
  poser("lys", 140, 1860, 2480, { e: [0.8, 1.6], aplomb: true, largeur: 140 });
  poser("moon_rock_03", 80, 1860, 2480, { e: [3, 8], largeur: 150 });
  poser("obelisque", 7, 1900, 2350, { e: [1.4, 2], aplomb: true, largeur: 120, filtre: (x, z) => AB.GLYPHES.every(([gx, gz]) => Math.hypot(x - gx, z - gz) > 40) });
  // éléments uniques
  const unique = (type, x, z, e = 1, rot = 0, dy = 0) => { (P[type] = P[type] || []).push({ p: [x, AB.sol(x, z) + dy, z], q: Q.axe([0, 1, 0], rot), e, t: [1, 1, 1], ph: 0 }); };
  unique("epave", AB.EPAVE[0], AB.EPAVE[1], 0.75, 0.4, -1.2);
  unique("porte", AB.PORTE[0], AB.PORTE[1], 1.4, 0, -1);
  for (const [x, z] of AB.GLYPHES) unique("obelisque", x, z, 2.2, 0.3);
  // tri par z pour le découpage à l'affichage
  for (const k in P) P[k].sort((a, b) => a.p[2] - b.p[2]);
  AB.PLACEMENTS = P;
};

/* ---------------- Créatures ---------------- */
// esp, nombre, centre x z, rayon, hauteur au-dessus du sol [min,max], taille, banc
AB.POPULATIONS = [
  ["clown", 3, 0, 160, 120, [0.6, 1.4], [0.18, 0.24], 0, "anemone"],
  ["chirurgien", 22, -30, 120, 40, [2, 5], [0.28, 0.34], 1], ["chirurgien", 18, 60, 220, 40, [2, 5], [0.28, 0.34], 1],
  ["perroquet", 10, 0, 150, 130, [1, 4], [0.5, 0.7], 0],
  ["tortue", 3, 0, 170, 120, [3, 8], [1.3, 1.6], 0],
  ["requin", 1, 0, 260, 60, [10, 16], [11, 12], 0],
  ["rascasse", 6, 0, 140, 120, [0.6, 2.5], [0.32, 0.4], 0],
  ["hippocampe", 8, 0, 120, 130, [0.4, 1.4], [0.16, 0.2], 0, "posidonie"],
  ["crabe", 10, 0, 430, 150, [0.08, 0.15], [0.32, 0.42], 0],
  ["espadon", 3, 0, 640, 110, [8, 22], [2.4, 2.9], 0],
  ["cachalot", 1, 0, 870, 60, [14, 26], [12, 13], 0],
  ["blobfish", 7, 0, 1500, 150, [0.6, 2.5], [0.45, 0.55], 0],
  ["sardine", 160, 10, 330, 50, [6, 16], [0.22, 0.28], 1],
  ["sardine", 120, -40, 560, 50, [8, 20], [0.22, 0.28], 1],
  ["merou", 7, 20, 500, 140, [1, 4], [1.2, 1.7], 0],
  ["manta", 3, 0, 560, 120, [10, 22], [1.8, 2.2], 0],
  ["lune", 26, 0, 600, 120, [6, 26], [0.6, 0.9], 0],
  ["hache", 40, -20, 830, 50, [6, 20], [0.2, 0.26], 1], ["hache", 40, 40, 1000, 50, [6, 20], [0.2, 0.26], 1],
  ["lanterne", 60, 0, 900, 140, [4, 40], [0.18, 0.24], 0],
  ["atolla", 22, 0, 930, 130, [6, 30], [0.8, 1.2], 0],
  ["siphono", 4, 0, 950, 120, [10, 30], [1, 1], 0],
  ["calmar", 1, 0, 1040, 50, [12, 22], [1.4, 1.4], 0],
  ["baudroie", 7, 0, 1450, 160, [1.5, 6], [0.9, 1.3], 0],
  ["dumbo", 8, 0, 1500, 150, [3, 12], [0.9, 1.2], 0],
  ["isopode", 12, 0, 1450, 170, [0.15, 0.2], [0.7, 0.9], 0],
  ["crevette", 50, -40, 1330, 14, [1, 6], [0.12, 0.16], 1], ["crevette", 50, 55, 1480, 14, [1, 6], [0.12, 0.16], 1], ["crevette", 40, -25, 1620, 14, [1, 6], [0.12, 0.16], 1],
  ["chimere", 8, 0, 1550, 150, [2, 10], [1.2, 1.5], 0],
  ["lanterne", 40, 0, 1400, 150, [8, 40], [0.18, 0.24], 0],
  ["lumivore", 30, -30, 2100, 40, [3, 10], [1.4, 1.9], 1], ["lumivore", 30, 40, 2280, 40, [3, 10], [1.4, 1.9], 1],
  ["spectre", 5, 0, 2200, 130, [8, 20], [2.2, 2.6], 0],
];
AB.creerCreatures = function () {
  const r = AB.graine(99), C = [];
  for (const [esp, n, cx, cz, rr, hy, ech, banc, pres] of AB.POPULATIONS) {
    const groupe = { cx, cz, rr, hy, centre: null, cible: null, v: [0, 0, 0] };
    let ancres = null;
    if (pres) ancres = (AB.PLACEMENTS[pres] || []).filter((p) => Math.hypot(p.p[0] - cx, p.p[2] - cz) < rr);
    for (let i = 0; i < n; i++) {
      let x, z;
      if (ancres && ancres.length) { const a = ancres[(i * 7) % ancres.length]; x = a.p[0] + (r() - 0.5) * 2; z = a.p[2] + (r() - 0.5) * 2; }
      else { const a = r() * 6.283, d = Math.sqrt(r()) * rr * (banc ? 0.2 : 1); x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; }
      const y = AB.sol(x, z) + hy[0] + r() * (hy[1] - hy[0]);
      C.push({ esp, p: [x, y, z], v: [(r() - 0.5), 0, (r() - 0.5)], cap: r() * 6.28, cible: null, e: ech[0] + r() * (ech[1] - ech[0]), ph: r() * 6.28, banc: banc ? groupe : null, off: [(r() - 0.5) * 2, (r() - 0.5) * 1.2, (r() - 0.5) * 2], zone: { cx, cz, rr, hy }, ancre: ancres && ancres.length ? [x, y, z] : null, q: Q.id(), vit: 0 });
    }
  }
  AB.FAUNE = C;
};
AB.majCreatures = function (dt, cam, sm, t) {
  const r = Math.random;
  // centres des bancs
  const bancs = new Set();
  for (const c of AB.FAUNE) if (c.banc) bancs.add(c.banc);
  for (const g of bancs) {
    if (!g.centre) { g.centre = [g.cx, AB.sol(g.cx, g.cz) + (g.hy[0] + g.hy[1]) / 2, g.cz]; }
    if (!g.cible || V.dist(g.centre, g.cible) < 4) { const a = r() * 6.283, d = Math.sqrt(r()) * g.rr; const x = g.cx + Math.cos(a) * d, z = g.cz + Math.sin(a) * d; g.cible = [x, AB.sol(x, z) + g.hy[0] + r() * (g.hy[1] - g.hy[0]), z]; }
    const d = V.norm(V.sub(g.cible, g.centre)); g.v = V.lerp(g.v, V.mul(d, 2.2), dt * 0.5);
    // fuite devant le sous-marin
    if (sm) { const ds = V.dist(sm, g.centre); if (ds < 10) g.v = V.add(g.v, V.mul(V.norm(V.sub(g.centre, sm)), (10 - ds) * dt * 2)); }
    g.centre = V.add(g.centre, V.mul(g.v, dt));
  }
  for (const c of AB.FAUNE) {
    const dcam = Math.abs(c.p[2] - cam[2]);
    if (dcam > 260 && c.esp !== "gardienne") { c.loin = true; continue; }
    c.loin = false;
    const vmax = c.esp === "isopode" || c.esp === "crabe" ? 0.3 : c.esp === "hippocampe" ? 0.15 : c.esp === "blobfish" ? 0.35 : c.esp === "cachalot" ? 1.3 : c.esp === "espadon" ? 2.2 : c.esp === "requin" ? 1.6 : c.esp === "manta" || c.esp === "spectre" ? 2 : c.esp === "tortue" ? 1.1 : c.esp === "atolla" || c.esp === "lune" ? 0.25 : c.esp === "siphono" ? 0.4 : c.esp === "calmar" ? 0.9 : 1.4;
    let des;
    if (c.banc) {
      const cib = V.add(c.banc.centre, V.mul(c.off, 2.2 + Math.sin(t * 0.4 + c.ph) * 0.6));
      des = V.mul(V.sub(cib, c.p), 1.4);
    } else {
      if (!c.cible || V.dist(c.p, c.cible) < 2) {
        const z = c.zone; let x, zz;
        if (c.ancre) { x = c.ancre[0] + (r() - 0.5) * 3; zz = c.ancre[2] + (r() - 0.5) * 3; }
        else { const a = r() * 6.283, d = Math.sqrt(r()) * z.rr; x = z.cx + Math.cos(a) * d; zz = z.cz + Math.sin(a) * d; }
        c.cible = [x, AB.sol(x, zz) + z.hy[0] + r() * (z.hy[1] - z.hy[0]), zz];
      }
      des = V.mul(V.norm(V.sub(c.cible, c.p)), vmax);
      if (sm && c.esp !== "requin" && c.esp !== "calmar" && c.esp !== "spectre") { const ds = V.dist(sm, c.p); if (ds < 6) des = V.add(des, V.mul(V.norm(V.sub(c.p, sm)), (6 - ds) * 0.8)); }
    }
    const ls = V.len(des); if (ls > vmax * (c.banc ? 3 : 1.5)) des = V.mul(des, (vmax * (c.banc ? 3 : 1.5)) / ls);
    c.v = V.lerp(c.v, des, Math.min(1, dt * (c.banc ? 2.5 : 0.8)));
    c.p = V.add(c.p, V.mul(c.v, dt));
    const sol = AB.sol(c.p[0], c.p[2]);
    if (c.esp === "isopode") c.p[1] = sol + 0.12 * c.e; else if (c.esp === "crabe") c.p[1] = sol + 0.2 * c.e; else if (c.p[1] < sol + 0.5) { c.p[1] = sol + 0.5; c.v[1] = Math.abs(c.v[1]); }
    if (c.p[1] > -2) c.p[1] = -2;
    c.vit = V.len(c.v);
    if (c.vit > 0.05 && c.esp !== "atolla" && c.esp !== "lune" && c.esp !== "dumbo") {
      const d = V.mul(c.v, 1 / c.vit), lacet = Math.atan2(-d[2], d[0]), tang = Math.asin(Math.max(-0.6, Math.min(0.6, d[1]))) * (c.esp === "isopode" || c.esp === "crabe" || c.esp === "hippocampe" ? 0 : 1);
      c.q = Q.slerp(c.q, Q.euler(lacet, tang, 0), Math.min(1, dt * 3));
    }
  }
};

})(window.AB);
