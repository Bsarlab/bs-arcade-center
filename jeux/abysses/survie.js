// =========================================================
// ABYSSES — survie : objets, ressources à récolter, recettes,
// inventaire et barre d'objets. Données pures + rendu HTML.
// =========================================================

// cat : res (ressource), conso (consommable), outil (permanent)
export const OBJETS = {
  // ---- ressources (récoltées à la nage) ----
  algue: { nom: "Algue", ico: "🌿", cat: "res", prix: 4, desc: "Fibres souples de posidonie et de kelp. La base de presque tout." },
  corail: { nom: "Corail", ico: "🪸", cat: "res", prix: 8, desc: "Fragment de corail calcaire, dur comme la pierre." },
  eponge: { nom: "Éponge", ico: "🧽", cat: "res", prix: 7, desc: "Absorbe, filtre et apaise les plaies." },
  polype: { nom: "Polypes", ico: "🌺", cat: "res", prix: 10, desc: "Tentacules d'anémones, de crinoïdes et de vers géants." },
  lumine: { nom: "Fleur lumineuse", ico: "✨", cat: "res", prix: 18, desc: "Pétales bioluminescents des eaux sombres." },
  poisson: { nom: "Poisson", ico: "🐟", cat: "res", prix: 6, desc: "Pris au filet. Se mange cru ou cuisiné." },
  gel: { nom: "Gel de méduse", ico: "🪼", cat: "res", prix: 12, desc: "Gel translucide, isolant et légèrement urticant." },
  minerai: { nom: "Minerai", ico: "🪨", cat: "res", prix: 6, desc: "Éclats de roche riches en fer, détachés des rochers." },
  nodule: { nom: "Nodule", ico: "⚫", cat: "res", prix: 22, desc: "Nodule polymétallique des plaines abyssales." },
  soufre: { nom: "Soufre", ico: "🟡", cat: "res", prix: 26, desc: "Cristaux jaunes arrachés aux cheminées brûlantes." },
  quartz: { nom: "Quartz abyssal", ico: "💎", cat: "res", prix: 40, desc: "Un cristal qui garde la lumière. Très recherché." },
  // ---- consommables ----
  ration: { nom: "Ration", ico: "🥫", cat: "conso", desc: "Conserve de survie.", effet: { faim: 35, vie: 3 } },
  trousse: { nom: "Trousse de soins", ico: "🧰", cat: "conso", desc: "Bandages et antiseptique.", effet: { vie: 50 } },
  soupe: { nom: "Soupe d'algues", ico: "🍲", cat: "conso", desc: "Chaude, salée, réconfortante.", effet: { faim: 40, endu: 5 } },
  sushi: { nom: "Sushi", ico: "🍣", cat: "conso", desc: "Poisson frais et algue roulée.", effet: { faim: 55, vie: 6 } },
  cafe: { nom: "Café de varech", ico: "☕", cat: "conso", desc: "Amer, mais ça réveille.", effet: { endu: 45 } },
  pansement: { nom: "Pansement d'éponge", ico: "🩹", cat: "conso", desc: "Une éponge propre et des fibres d'algue.", effet: { vie: 30 } },
  remede: { nom: "Remède des abysses", ico: "💊", cat: "conso", desc: "Une recette de vieux scaphandrier.", effet: { vie: 70, endu: 20 } },
  bouteille: { nom: "Bouteille d'oxygène", ico: "🫧", cat: "conso", desc: "Recharge l'air du plongeur, même au fond.", effet: { o2: 0.6 }, nage: 1 },
  kit: { nom: "Kit de réparation", ico: "🔧", cat: "conso", desc: "Rustines et mastic pour la coque du Nautile.", effet: { coque: 0.35 }, bord: 1 },
  cellule: { nom: "Cellule d'énergie", ico: "🔋", cat: "conso", desc: "Recharge d'urgence pour la batterie.", effet: { bat: 0.3 }, bord: 1 },
  // ---- outils et équipement (gardés pour toujours) ----
  couteau: { nom: "Couteau de plongée", ico: "🔪", cat: "outil", desc: "Pour couper algues, coraux et éponges." },
  filet: { nom: "Filet", ico: "🥅", cat: "outil", desc: "Attrape poissons et méduses en passant tout près." },
  pioche: { nom: "Pioche de plongée", ico: "⛏️", cat: "outil", desc: "Détache nodules, soufre et quartz." },
  palmes: { nom: "Palmes", ico: "🦶", cat: "outil", desc: "Nage 40 % plus vite." },
  recycleur: { nom: "Recycleur", ico: "♻️", cat: "outil", desc: "Réserve d'air 70 % plus grande." },
  lampe: { nom: "Lampe bioluminescente", ico: "🔦", cat: "outil", desc: "Une vraie lumière frontale pour nager dans le noir." },
  combinaison: { nom: "Combinaison isotherme", ico: "🤿", cat: "outil", desc: "Permet de nager jusqu'à 900 m.", prof: 900 },
  scaphandre: { nom: "Scaphandre pressurisé", ico: "👨‍🚀", cat: "outil", desc: "Permet de nager jusqu'à 2 200 m.", prof: 2200 },
  exo: { nom: "Exo-armure abyssale", ico: "🛡️", cat: "outil", desc: "Permet de nager jusqu'à 5 000 m.", prof: 5000 },
};
export const PROF_NAGE_BASE = 250;

export const RECETTES = [
  { id: "filet", q: 1, ing: { algue: 6 } },
  { id: "pioche", q: 1, ing: { minerai: 4, corail: 2 } },
  { id: "palmes", q: 1, ing: { algue: 4, eponge: 3 } },
  { id: "soupe", q: 1, ing: { algue: 3 } },
  { id: "sushi", q: 1, ing: { poisson: 2, algue: 1 } },
  { id: "cafe", q: 1, ing: { algue: 2, lumine: 1 } },
  { id: "pansement", q: 1, ing: { eponge: 2, algue: 1 } },
  { id: "remede", q: 1, ing: { polype: 2, gel: 2, lumine: 1 } },
  { id: "bouteille", q: 1, ing: { minerai: 2, algue: 1 } },
  { id: "kit", q: 1, ing: { minerai: 4, corail: 2 } },
  { id: "cellule", q: 1, ing: { nodule: 3, soufre: 1 } },
  { id: "lampe", q: 1, ing: { lumine: 4, minerai: 1 } },
  { id: "recycleur", q: 1, ing: { minerai: 5, gel: 3, corail: 2 } },
  { id: "combinaison", q: 1, ing: { eponge: 6, algue: 4, gel: 3 } },
  { id: "scaphandre", q: 1, ing: { nodule: 6, minerai: 5, quartz: 2 } },
  { id: "exo", q: 1, ing: { quartz: 5, nodule: 6, soufre: 4 } },
];

// décors récoltables : type de placement → [ressource, quantité, outil requis, disparaît]
export const RECOLTE_DECOR = {
  posidonie: ["algue", 1, "couteau", 1], kelp: ["algue", 2, "couteau", 1],
  gorgone: ["corail", 1, "couteau", 1], cerf: ["corail", 2, "couteau", 1], table: ["corail", 2, "couteau", 1], cerveau: ["corail", 1, "couteau", 1],
  eponge: ["eponge", 1, "couteau", 1],
  anemone: ["polype", 1, "couteau", 1], crinoide: ["polype", 1, "couteau", 1], riftia: ["polype", 2, "couteau", 1],
  plume: ["lumine", 1, "couteau", 1], lys: ["lumine", 2, "couteau", 1],
  cristal: ["quartz", 1, "pioche", 1], cristalB: ["quartz", 2, "pioche", 1],
  cheminee: ["soufre", 2, "pioche", 0],
  rock_07: ["minerai", 2, null, 0], rock_09: ["minerai", 2, null, 0], moon_rock_01: ["minerai", 2, null, 0], moon_rock_03: ["minerai", 2, null, 0], moon_rock_05: ["minerai", 2, null, 0], namaqualand_boulder_02: ["minerai", 3, null, 0],
};
// hauteur (en unités × échelle) du point à viser sur chaque décor
export const HAUT_DECOR = { kelp: 2.2, cheminee: 3, rock_07: 0.6, rock_09: 0.6, moon_rock_01: 0.6, moon_rock_03: 0.6, moon_rock_05: 0.6, namaqualand_boulder_02: 0.6 };
// faune attrapable au filet
const MEDUSES = { atolla: 1, lune: 1, siphono: 1 };
const TROP_GROS = { espadon: 1, dumbo: 1, requin: 1, tortue: 1, manta: 1, spectre: 1, cachalot: 1, gardienne: 1, calmar: 1, merou: 1, chimere: 1, baudroie: 1 };
export const recolteFaune = (esp) => (TROP_GROS[esp] ? null : MEDUSES[esp] ? "gel" : "poisson");

/* ---------------- inventaire ---------------- */
export const NB_BARRE = 8;
export function invInit(S) {
  S.inv = S.inv || {};
  S.barre = Array.isArray(S.barre) ? S.barre.slice(0, NB_BARRE) : [];
  while (S.barre.length < NB_BARRE) S.barre.push(null);
  if (!S.flags.invInit) { S.flags.invInit = 1; S.flags.couteauSol = 1; S.inv.bouteille = (S.inv.bouteille || 0) + 1; }
  for (const id of ["couteau", "ration", "trousse", "bouteille"]) if (qte(S, id) > 0) epingler(S, id);
}
export function qte(S, id) {
  if (id === "ration") return S.vivres.rations;
  if (id === "trousse") return S.vivres.trousses;
  return S.inv[id] || 0;
}
export function ajouter(S, id, n = 1) {
  if (id === "ration") S.vivres.rations += n;
  else if (id === "trousse") S.vivres.trousses += n;
  else S.inv[id] = (S.inv[id] || 0) + n;
  if (OBJETS[id].cat === "outil") S.inv[id] = 1;
  epingler(S, id);
}
export function retirer(S, id, n = 1) {
  if (id === "ration") S.vivres.rations = Math.max(0, S.vivres.rations - n);
  else if (id === "trousse") S.vivres.trousses = Math.max(0, S.vivres.trousses - n);
  else { S.inv[id] = Math.max(0, (S.inv[id] || 0) - n); if (!S.inv[id]) delete S.inv[id]; }
  if (qte(S, id) <= 0) { const i = S.barre.indexOf(id); if (i >= 0) S.barre[i] = null; }
}
export function epingler(S, id) {
  if (S.barre.includes(id)) return;
  const i = S.barre.indexOf(null); if (i >= 0) S.barre[i] = id;
}
export const peutFabriquer = (S, r) => Object.entries(r.ing).every(([k, n]) => qte(S, k) >= n);
export function fabriquer(S, r) {
  if (!peutFabriquer(S, r)) return false;
  if (OBJETS[r.id].cat === "outil" && qte(S, r.id) > 0) return false;
  for (const [k, n] of Object.entries(r.ing)) retirer(S, k, n);
  ajouter(S, r.id, r.q);
  return true;
}
export function profNage(S) { let p = PROF_NAGE_BASE; for (const k of ["combinaison", "scaphandre", "exo"]) if (S.inv[k]) p = Math.max(p, OBJETS[k].prof); return p; }
export const capO2 = (S) => (S.inv.recycleur ? 130 : 75);
export const vitNage = (S) => (S.inv.palmes ? 1.4 : 1);

/* ---------------- rendu HTML ---------------- */
const effetTxt = (e) => Object.entries(e || {}).map(([k, v]) => ({ faim: `faim +${v}`, vie: `vie +${v}`, endu: `endurance +${v}`, o2: `air +${Math.round(v * 100)} %`, coque: `coque +${Math.round(v * 100)} %`, bat: `batterie +${Math.round(v * 100)} %` })[k]).join(" · ");
export function descObjet(id) { const o = OBJETS[id]; return o.desc + (o.effet ? ` <span class="eff">${effetTxt(o.effet)}</span>` : ""); }

export function htmlBarre(S, sel, tactile) {
  return S.barre.map((id, i) => {
    if (!id) return `<button class="slot vide" data-slot="${i}">${tactile ? "" : `<kbd>${i + 1}</kbd>`}</button>`;
    const o = OBJETS[id], n = qte(S, id);
    return `<button class="slot ${o.cat} ${i === sel ? "sel" : ""}" data-slot="${i}" title="${o.nom}">${tactile ? "" : `<kbd>${i + 1}</kbd>`}<span class="ico">${o.ico}</span>${o.cat !== "outil" ? `<b>${n}</b>` : ""}</button>`;
  }).join("");
}

export function htmlSac(S, { onglet, atelier, choix }) {
  const ids = Object.keys(OBJETS).filter((id) => qte(S, id) > 0);
  const cats = [["res", "Ressources"], ["conso", "Consommables"], ["outil", "Équipement"]];
  let h = `<div class="sac-onglets"><button data-sac="sac" class="${onglet === "sac" ? "on" : ""}">Sac</button><button data-sac="fab" class="${onglet === "fab" ? "on" : ""}">Fabrication${atelier ? "" : " 🔒"}</button></div>`;
  if (onglet === "sac") {
    h += `<div class="sac-corps"><div class="sac-grille">`;
    for (const [c, nom] of cats) {
      const l = ids.filter((id) => OBJETS[id].cat === c); if (!l.length) continue;
      h += `<div class="sac-cat">${nom}</div>` + l.map((id) => `<button class="case ${c} ${choix === id ? "on" : ""} ${S.barre.includes(id) ? "epingle" : ""}" data-obj="${id}"><span class="ico">${OBJETS[id].ico}</span>${c !== "outil" ? `<b>${qte(S, id)}</b>` : ""}</button>`).join("");
    }
    if (!ids.length) h += `<p class="sac-vide">Ton sac est vide. Sors nager pour récolter des ressources.</p>`;
    h += `</div><div class="sac-detail">`;
    if (choix && qte(S, choix) > 0) {
      const o = OBJETS[choix];
      h += `<div class="gros-ico">${o.ico}</div><h3>${o.nom}</h3><p>${descObjet(choix)}</p>${o.cat !== "outil" ? `<p class="petit">Quantité : <b>${qte(S, choix)}</b>${o.prix ? ` · vaut ${o.prix} cr au marché` : ""}</p>` : ""}
        <div class="lignebtn">${o.cat === "conso" ? `<button class="btn plein" data-utiliser="${choix}">Utiliser</button>` : ""}<button class="btn" data-epingle="${choix}">${S.barre.includes(choix) ? "Retirer de la barre" : "Mettre dans la barre"}</button></div>`;
    } else h += `<p class="petit">Choisis un objet pour voir ce qu'il fait.</p>`;
    h += `</div></div>`;
  } else {
    if (!atelier) h += `<p class="sac-info">Tu fabriques à l'<b>établi du Nautile</b> (au fond, près du panneau électrique) ou au <b>port</b>. Les recettes restent visibles pour préparer ta récolte.</p>`;
    h += `<div class="recettes">` + RECETTES.map((r) => {
      const o = OBJETS[r.id], ok = peutFabriquer(S, r), deja = o.cat === "outil" && qte(S, r.id) > 0;
      const ing = Object.entries(r.ing).map(([k, n]) => { const a = qte(S, k); return `<span class="ing ${a >= n ? "ok" : ""}" title="${OBJETS[k].nom}">${OBJETS[k].ico} ${Math.min(a, n)}/${n}</span>`; }).join("");
      return `<div class="recette ${ok && !deja ? "prete" : ""} ${deja ? "fait" : ""}"><span class="ico">${o.ico}</span><div class="r-txt"><b>${o.nom}</b><small>${o.effet ? effetTxt(o.effet) : o.desc}</small><div class="ings">${ing}</div></div>
        <button class="btn petit ${ok && !deja && atelier ? "plein" : ""}" data-fab="${r.id}" ${!ok || deja || !atelier ? "disabled" : ""}>${deja ? "✓ Possédé" : "Fabriquer"}</button></div>`;
    }).join("") + `</div>`;
  }
  return h;
}
