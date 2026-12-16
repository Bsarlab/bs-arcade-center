// =========================================================
// BS arcade center : « GTA6-100% », le suivi de progression GTA VI (menu burger → #/gta6)
// - Histoire : chapitres à gauche, missions dans l'ordre, fiche détaillée dans un panneau
// - Carte : un point par lieu, on clique et on voit tout ce qu'il y a à faire là-bas
// - Annexes, collectibles, secrets, checklist officielle du 100 %
// Les cases cochées sont PRIVÉES : rangées dans la sauvegarde du compte connecté
// (table « sauvegardes », chacun ne lit que la sienne), avec une copie sur l'appareil.
// Photos : Wikimedia Commons, licences libres (crédits en bas de page).
// =========================================================
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOM_OUTIL = "gta6";
  const PERSO = { J: ["Jason", "j"], L: ["Lucia", "l"], B: ["Jason et Lucia", "b"] };
  const DRAPEAU = { T: ["Trophée", "tr"], M: ["Ratable", "ra"], O: ["Limité dans le temps", "li"] };

  // ---------------- Photos libres de droits (Wikimedia Commons) ----------------
  const COMMONS = "https://commons.wikimedia.org/wiki/";
  const PHOTOS = {
    vice: ["Night_Panorama_Miami_Florida_5462.jpg", "Dori", "Vice City de nuit (Miami)"],
    tour: ["Freedom_Tower_Miami_(top),_NE_view.jpg", "Radomianin", "Centre-ville (Miami)"],
    ocean: ["Ocean_Drive_-_Art_Deco_buildings_in_Miami_(5410502514).jpg", "Flickr / Wikimedia Commons", "Ocean Beach (Ocean Drive, Miami Beach)"],
    neon: ["Boulevard_Hotel_(Neon_sign),_Miami_Beach.jpg", "Radomianin", "Néons d'Ocean Drive"],
    fete: ["Ocean_Drive_during_Superbowl_XLI.jpg", "Wikimedia Commons", "Ocean Drive en fête"],
    keys: ["7mi_bridge_pano.jpg", "Daniel Schwen", "Les Keys (Seven Mile Bridge)"],
    baie: ["Boca_Chita_Miami_skyline_NPS1.jpg", "National Park Service", "Au large de Vice City (Biscayne)"],
    mer: ["BiscayneBayPanorama.jpg", "UpstateNYer", "La baie (Biscayne Bay)"],
    marais: ["Airboating_1,_Everglades,_FL,_jjron_31.03.2012.jpg", "jjron", "Grassrivers (Everglades)"],
    gator: ["Everglades_Natl_Park_Alligator.jpg", "National Park Service", "Alligator des Everglades"],
    route: ["Everglades_National_Park_east_entrance.jpg", "Daniel Schwen", "Route du sud de Leonida"],
    foret: ["Pinus_palustris_Ocala_USDAFS.jpg", "Bill Lea, USDA Forest Service", "Forêt du nord (Ocala)"],
    aeroport: ["Miami_International_Airport_(KMIA-MIA)_(8204606870).jpg", "Wikimedia Commons", "Aéroport (Miami International)"],
    motel: ["Fort_Lauderdale_Motel,_Florida,_1980.jpg", "Sir Hectimere", "Motel de bord de route"],
    canne: ["Cut_sugarcane.jpg", "Rufino Uribe", "Champs de canne à sucre"],
  };
  // Les panoramas (très larges) sont demandés plus grands pour rester nets une fois recadrés
  const PANO = { keys: 3, mer: 3.5 };
  const photoUrl = (cle, l = 640) => `${COMMONS}Special:FilePath/${encodeURIComponent(PHOTOS[cle][0])}?width=${Math.min(3200, Math.round(l * (PANO[cle] || 1)))}`;
  const photo = (cle, l = 640, pos = 50, cls = "") => `<img class="g6-photo ${cls}" src="${photoUrl(cle, l)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-position:${pos}% 50%">`;
  const REGLES = [
    ["foret", /ovni|extraterr|alien|météor|souterrain|stonehenge/], ["route", /prison|conseillère|correctional|libéré|free call/], ["tour", /hôpital|discharge/],
    ["mer", /épave|plong|coffres? violet|trésor|sous-marin/], ["gator", /alligator|skunk|mangrove|effigie/], ["marais", /marais|grassrivers|grass rivers|kingfisher|cottonmouth|pelican/],
    ["tour", /banque|bank|coffre|braquage|fleeca|liasse|chambre forte|payday|bijout|jewel|atm|distributeur|avocat/], ["aeroport", /aéroport|vcia|bagag/],
    ["baie", /avion|hydravion|pilot|largage|airfield|hélico|aérodrome|parachute|drone/], ["ocean", /gym|sport|entraîn|bodybuild|nate/],
    ["motel", /motel/], ["neon", /club|boîte|fête|soirée|clip|concert|danse|danseu|delights|vault|vyb|studio|dimez|shooting|rappeur|nine1nine|\bbar\b/],
    ["foret", /chasse|kalaga|bois|forêt|montagne|cerf|bret|lummox|grayson/], ["canne", /ferme|farm|épand|grange|champ|kyle/],
    ["mer", /bateau|jet-ski|yacht|pêche|marina|quai|au large|nage|mer\b|kenton/],
    ["route", /voiture|course|garage|pick-up|fourrière|ambulance|camion|poursuite|moto|zorrusso|schafter|crawler|mamba|thrax|tempesta|randy|moses|wheels|cascad/],
    ["fete", /plage|piscine|hôtel|ocean beach|pool/],
  ];
  const ZONE_PHOTO = { keys: "keys", gell: "motel", vice: "vice" };
  const CHAP_PHOTO = { ch1: "keys", ch2: "motel", ch3: "vice", ch4: "ocean", ch5: "neon" };
  const photoDe = (texte, zone) => { const t = (texte || "").toLowerCase(); for (const [k, r] of REGLES) if (r.test(t)) return k; return ZONE_PHOTO[zone] || "vice"; };
  const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

  let D = null, S = {}, racine = null, chargeEnCours = null;
  const etat = { onglet: "histoire", chap: "ch1", q: "", filtre: "tout", lieu: null, chapCarte: "tous", calques: { histoire: true, annexes: true, secrets: true }, vue: null, liste: [], reveles: {} };
  const sync = { statut: "local", minuterie: null };

  // ---------------- Sauvegarde privée ----------------
  const P = () => window.BS_PLATEFORME;
  const cleLocale = (id) => "bs-gta6:" + (id || P()?.joueurId?.() || "invite");
  const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch { return {}; } };
  const ecrireLocal = () => { try { localStorage.setItem(cleLocale(), JSON.stringify(S)); } catch {} };
  const fusion = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) { if (v === true) o[k] = true; else if (typeof v === "number") o[k] = Math.max(+o[k] || 0, v); else if (!(k in o)) o[k] = v; } return o; };
  // Tes propres captures du jeu, une par mission/quête : privées, sur ton compte (ligne séparée) + copie locale
  let CAP = {};
  const cleCap = (id) => "bs-gta6-cap:" + (id || P()?.joueurId?.() || "invite");
  async function chargerCaptures() {
    CAP = lireLocal(cleCap());
    if (!P()?.joueurId?.()) return;
    try { const r = await P().outilLire("gta6-captures"); CAP = { ...(r?.donnees?.C || {}), ...CAP }; } catch (e) { console.warn(e); }
  }
  function sauverCaptures() {
    try { localStorage.setItem(cleCap(), JSON.stringify(CAP)); } catch {}
    if (P()?.connecte?.()) P().outilEcrire("gta6-captures", { v: 1, C: CAP }).catch((e) => console.warn(e));
  }
  async function reduireImage(fichier) {
    const bmp = await createImageBitmap(fichier), l = Math.min(1100, bmp.width), h = Math.round(bmp.height * (l / bmp.width));
    const c = document.createElement("canvas"); c.width = l; c.height = h; c.getContext("2d").drawImage(bmp, 0, 0, l, h);
    return c.toDataURL("image/jpeg", .72);
  }
  const imgDe = (e, l, pos, cls = "") => CAP[e.k] ? `<img class="g6-photo cap ${cls}" src="${CAP[e.k]}" alt="Ta capture" decoding="async">` : photo(e.photo, l, pos, cls);

  async function chargerProgression() {
    await chargerCaptures();
    S = lireLocal(cleLocale());
    if (!P()?.joueurId?.()) { sync.statut = "local"; return; }
    sync.statut = "lecture";
    try {
      const r = await P().outilLire(NOM_OUTIL), distant = r?.donnees?.S || {}, invite = lireLocal(cleLocale("invite"));
      S = fusion(fusion(distant, S), invite);
      if (Object.keys(invite).length) { try { localStorage.removeItem(cleLocale("invite")); } catch {} }
      ecrireLocal(); sync.statut = "compte";
      if (JSON.stringify(distant) !== JSON.stringify(S)) envoyer();
    } catch (e) { console.warn(e); sync.statut = "erreur"; }
  }
  function sauver() {
    ecrireLocal();
    if (!P()?.connecte?.()) { sync.statut = "local"; majSync(); return; }
    sync.statut = "attente"; majSync();
    clearTimeout(sync.minuterie); sync.minuterie = setTimeout(envoyer, 1000);
  }
  async function envoyer() {
    if (!P()?.connecte?.()) return;
    try { sync.statut = "envoi"; majSync(); await P().outilEcrire(NOM_OUTIL, { v: 1, S }); sync.statut = "compte"; } catch (e) { console.warn(e); sync.statut = "erreur"; }
    majSync();
  }
  addEventListener("pagehide", () => { if (sync.statut === "attente") envoyer(); });
  addEventListener("bs-session", async () => { if (!racine?.isConnected || !D) return; await chargerProgression(); dessiner(); });

  // ---------------- Éléments, clés et calculs ----------------
  const fait = (k) => S[k] === true;
  const chap = (id) => D.CH.find((c) => c.id === id);
  const histoireCles = () => [...D.CH.flatMap((c) => c.m.map((m, i) => c.id + "m" + i)), ...Array.from({ length: 7 }, (_, i) => "ch5m" + i)];
  const annexeCles = () => D.SF.flatMap((s, i) => s.q.map((q, j) => "sf" + i + "-" + j));
  const tacheCles = () => D.CH.flatMap((c) => c.x.map((x, i) => c.id + "x" + i));
  const colCles = () => D.CH.flatMap((c) => c.col.map((x, i) => c.id + "c" + i));
  const secretCles = () => [...D.CH.flatMap((c) => c.egg.map((e, i) => c.id + "e" + i)), ...D.EGG.map((e, i) => "eg" + i), ...D.XEGG.map((e, i) => "xe" + i)];
  const compte = (a) => [a.filter(fait).length, a.length];
  const ratio = (d, t) => (t ? Math.min(d / t, 1) : 0);
  const AUTO = (i) => {
    if (i === 0) { const [d, t] = compte(histoireCles()); return d === t ? 1 : 0; }
    if (i === 1) return annexeCles().filter(fait).length + tacheCles().filter(fait).length;
    if (i === 16) { let n = 0; D.CH.forEach((c) => c.col.forEach((x, j) => { if (fait(c.id + "c" + j) && /^(Magazine|Livre|«)/.test(x[0])) n++; })); return n; }
    if (i === 17) { let n = 0; D.CH.forEach((c) => c.col.forEach((x, j) => { if (fait(c.id + "c" + j) && /^Méditation/.test(x[0])) n += /balcon/.test(x[0]) ? 1 : 2; })); return n; }
    return 0;
  };
  const VAL = (i) => Math.max(+(S["p" + i] || 0), AUTO(i));
  const pourcents = () => { const [d, t] = compte(histoireCles()), est = D.C100.map((r, i) => ratio(VAL(i), r[1])); return { histoire: Math.round((d / t) * 100), cent: Math.round((est.reduce((a, b) => a + b, 0) / est.length) * 100) }; };
  const trouverSecret = (k) => { let m; if ((m = k.match(/^(ch\d)e(\d+)$/))) return chap(m[1])?.egg[+m[2]]; if ((m = k.match(/^eg(\d+)$/))) return D.EGG[+m[1]]; if ((m = k.match(/^xe(\d+)$/))) return D.XEGG[+m[1]]; return null; };

  // Décrit n'importe quel élément à partir de sa clé (mission, quête annexe, collectible, tâche, secret)
  function element(k) {
    let m;
    if ((m = k.match(/^(ch[1-4])m(\d+)$/))) { const c = chap(m[1]), i = +m[2], x = c.m[i]; return { k, type: "Mission", titre: x.n, sous: `Chapitre ${c.n} · Mission ${i + 1}`, perso: x.c, resume: x.d, d: x, loc: D.ML[c.id]?.[i], photo: photoDe([x.n, x.d, x.w, x.h].join(" "), c.zone), u: x.u, spoil: x.s && !fait(k) && !etat.reveles[k], ratable: !!x.m, choix: !!x.ch }; }
    if ((m = k.match(/^ch5m(\d+)$/))) return { k, type: "Mission", titre: `Mission ${+m[1] + 1} du chapitre 5`, sous: "Chapitre 5 · contenu masqué", resume: "Contenu caché pour ne rien te gâcher.", d: null, photo: "neon" };
    if ((m = k.match(/^sf(\d+)-(\d+)$/))) { const s = D.SF[+m[1]], q = s.q[+m[2]], d = D.SFD[m[1] + "-" + m[2]]; return { k, type: "Quête annexe", titre: q[0], sous: `${s.w} · ${s.ch}`, resume: q[1] || d?.h || "", d, loc: D.QL[m[1] + "-" + m[2]], photo: photoDe([s.w, q[0], q[1], d?.h, d?.w].join(" "), ""), lancer: s.start, ratable: !!d?.m || /limité/i.test(q[1] || ""), trophee: !!s.tr }; }
    if ((m = k.match(/^(ch[1-4])([cxa])(\d+)$/))) { const c = chap(m[1]), i = +m[3]; if (m[2] === "a") return { k, type: "Avant de partir", titre: c.avant[i], sous: `Chapitre ${c.n}`, resume: "", photo: CHAP_PHOTO[c.id] };
      const x = (m[2] === "c" ? c.col : c.x)[i]; return { k, type: m[2] === "c" ? "Collectible" : "Tâche", titre: x[0], sous: `Chapitre ${c.n} · ${c.name}`, resume: x[1], d: null, drap: x[2], photo: photoDe(x[0] + " " + x[1], c.zone), ratable: /M|O/.test(x[2] || "") }; }
    const e = trouverSecret(k); if (e) { const d = D.DE[k]; return { k, type: "Secret", titre: e[0], sous: "Easter egg", resume: e[1] || "", d, loc: D.EL[k], photo: photoDe([e[0], e[1], d?.h, d?.w].join(" "), "") }; }
    return null;
  }
  function prochaine() {
    for (const c of D.CH) for (let i = 0; i < c.m.length; i++) if (!fait(c.id + "m" + i)) return c.id + "m" + i;
    for (let i = 0; i < 7; i++) if (!fait("ch5m" + i)) return "ch5m" + i;
    return null;
  }

  // ---------------- Petits morceaux d'interface ----------------
  const ICONES = {
    histoire: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 9h6M9 13h6M9 17h4"/>', carte: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    annexes: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', collectibles: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.5 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/>',
    secrets: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>', session: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>', cent: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/><path d="M16 3h5v5"/>',
  };
  const icone = (k) => `<svg class="g6-ico" viewBox="0 0 24 24" aria-hidden="true">${ICONES[k]}</svg>`;
  const tag = (t, cls) => `<span class="g6-tag ${cls}">${esc(t)}</span>`;
  const tagsDe = (e) => [e.perso ? tag(PERSO[e.perso][0], "p-" + PERSO[e.perso][1]) : "", e.ratable ? tag("Ratable", "ra") : "", e.choix ? tag("Choix", "ch") : "", e.trophee ? tag("Trophée", "tr") : "",
    ...((e.drap || "").split("").filter((x) => DRAPEAU[x] && !(x === "M" && e.ratable)).map((x) => tag(DRAPEAU[x][0], DRAPEAU[x][1])))].join("");
  const coche = (k, label) => `<label class="g6-coche" title="${esc(label)}"><input type="checkbox" data-k="${esc(k)}"${fait(k) ? " checked" : ""} aria-label="${esc(label)}"><span></span></label>`;
  const barre = (d, t) => `<span class="g6-barre" style="--p:${t ? (d / t) * 100 : 0}%"><i></i></span>`;
  // Une ligne : la case coche, le reste ouvre la fiche
  const ligne = (k, num, liste) => { const e = element(k); if (!e) return ""; const texte = [e.titre, e.sous, e.resume, e.d?.w, e.d?.h].join(" ").toLowerCase();
    return `<li class="g6-ligne${fait(k) ? " fait" : ""}" data-texte="${esc(texte)}" data-etat="${e.ratable ? "ratable " : ""}${fait(k) ? "fait" : "afaire"}">
      ${coche(k, (e.type || "") + " : " + e.titre)}
      <button type="button" class="g6-ligne-ouvrir" data-ouvrir="${esc(k)}" data-liste="${esc(liste)}">
        ${num !== undefined ? `<span class="g6-num">${num}</span>` : ""}<span class="g6-mini-photo">${imgDe(e, 240, hash(k) % 100)}${CAP[k] ? '<i class="g6-cap-ico" title="Ta capture">📷</i>' : ""}</span>
        <span class="g6-ligne-texte"><b>${e.spoil ? "Mission de fin de chapitre (masquée)" : esc(e.titre)}</b><small>${e.spoil ? "Ouvre pour la révéler" : esc(e.resume)}</small></span>
        <span class="g6-ligne-tags">${tagsDe(e)}</span><span class="g6-fleche" aria-hidden="true">›</span></button></li>`; };
  const outils = (place) => `<div class="g6-outils"><label class="g6-cherche">${icone("secrets")}<input type="search" id="g6q" placeholder="${esc(place)}" value="${esc(etat.q)}" autocomplete="off"></label>
    <div class="g6-filtres" role="group" aria-label="Filtrer">${[["tout", "Tout"], ["afaire", "À faire"], ["fait", "Faits"], ["ratable", "Ratables"]].map(([v, t]) => `<button type="button" class="g6-puce${etat.filtre === v ? " on" : ""}" data-filtre="${v}" aria-pressed="${etat.filtre === v}">${t}</button>`).join("")}</div></div>`;

  // ---------------- Onglet Histoire ----------------
  function vueHistoire() {
    const chaps = [...D.CH, { id: "ch5", n: 5, name: "Chapitre final" }];
    const rail = chaps.map((c) => { const cles = c.id === "ch5" ? Array.from({ length: 7 }, (_, i) => "ch5m" + i) : c.m.map((m, i) => c.id + "m" + i), [d, t] = compte(cles);
      return `<button type="button" class="g6-chap${etat.chap === c.id ? " on" : ""}${d === t ? " fini" : ""}" data-chap="${c.id}">${photo(CHAP_PHOTO[c.id], 320, 40)}<span><small>Chapitre ${c.n}</small><b>${esc(c.name)}</b>${barre(d, t)}<em>${d}/${t} missions</em></span></button>`; }).join("");
    if (etat.chap === "ch5") return `<div class="g6-histoire"><nav class="g6-chaps" aria-label="Chapitres">${rail}</nav><div class="g6-colonne">
      <div class="g6-banniere">${photo("neon", 1280, 50)}<div><p>Chapitre 5</p><h2>La fin, sans spoiler</h2><p>Les titres restent cachés pour que tu découvres la fin seul. Coche chaque mission terminée. Aucun contenu ratable n'y a été signalé ; après la dernière mission, tu reviens en monde libre.</p></div></div>
      <ol class="g6-lignes">${Array.from({ length: 7 }, (_, i) => ligne("ch5m" + i, i + 1, "ch5")).join("")}</ol></div></div>`;
    const c = chap(etat.chap), cles = c.m.map((m, i) => c.id + "m" + i), [d, t] = compte(cles), [da, ta] = compte(c.avant.map((x, i) => c.id + "a" + i));
    return `<div class="g6-histoire"><nav class="g6-chaps" aria-label="Chapitres">${rail}</nav><div class="g6-colonne">
      <div class="g6-banniere">${photo(CHAP_PHOTO[c.id], 1280, 50)}<div><p>Chapitre ${c.n} · ${esc(c.where)}</p><h2>${esc(c.name)}</h2><p>${esc(c.intro)}</p><div class="g6-banniere-prog">${barre(d, t)}<b>${d} / ${t} missions</b></div></div></div>
      <details class="g6-avant"${da < ta ? " open" : ""}><summary><span class="g6-alerte-ico">!</span><span><b>Avant de quitter le chapitre</b><small>À faire avant la dernière mission : après, c'est perdu</small></span><em>${da}/${ta}</em></summary>
        <ul>${c.avant.map((x, i) => `<li class="g6-check${fait(c.id + "a" + i) ? " fait" : ""}">${coche(c.id + "a" + i, x)}<span>${esc(x)}</span></li>`).join("")}</ul>
        <p class="g6-argent"><b>Argent facile :</b> ${esc(c.cash)}</p></details>
      ${outils("Chercher une mission, un lieu, un personnage…")}
      <ol class="g6-lignes">${cles.map((k, i) => ligne(k, i + 1, c.id)).join("")}</ol></div></div>`;
  }

  // ---------------- Onglet Ma session : « j'ai 1 h, je fais quoi ? » ----------------
  const DUREE = { m: 20, sf: 15, x: 10, c: 5, a: 5 };
  const dureeDe = (k) => /^ch\dm/.test(k) ? DUREE.m : /^sf/.test(k) ? DUREE.sf : /x\d+$/.test(k) ? DUREE.x : /a\d+$/.test(k) ? DUREE.a : DUREE.c;
  const chapNum = (txt) => { if (/tout/i.test(txt || "")) return 0; const m = String(txt || "").match(/(\d)/); return m ? +m[1] : 9; };
  function planSession(minutes) {
    const plan = [], pris = new Set(); let total = 0;
    const ajoute = (k) => { if (pris.has(k) || fait(k) || total >= minutes) return false; pris.add(k); plan.push(k); total += dureeDe(k); return true; };
    const k0 = prochaine(); if (!k0) return { plan, total };
    const cId = k0.match(/^ch\d/)[0], cn = +cId[2];
    const annexes = () => { for (let i = 0; i < D.SF.length; i++) { const s = D.SF[i]; if (chapNum(s.ch) > cn) continue; const j = s.q.findIndex((q, jj) => !fait("sf" + i + "-" + jj)); if (j >= 0 && !pris.has("sf" + i + "-" + j)) return "sf" + i + "-" + j; } return null; };
    let n = 0;
    for (const c of D.CH.filter((c) => +c.id[2] >= cn)) {
      for (let i = 0; i < c.m.length && total < minutes; i++) {
        const k = c.id + "m" + i; if (fait(k)) continue;
        if (i === c.m.length - 1) { // avant la dernière mission du chapitre : les ratables d'abord
          c.col.forEach((x, j) => /M/.test(x[2] || "") && ajoute(c.id + "c" + j)); c.x.forEach((x, j) => /M|O/.test(x[2] || "") && ajoute(c.id + "x" + j)); c.avant.forEach((x, j) => ajoute(c.id + "a" + j));
        }
        ajoute(k); n++;
        if (n % 2 === 0) { const a = annexes(); if (a) ajoute(a); }
      }
      if (total >= minutes) break;
    }
    while (total < minutes) { const a = annexes(); if (!a || !ajoute(a)) break; }
    return { plan, total };
  }
  function vueSession() {
    const t = etat.temps || 60, { plan, total } = planSession(t);
    const h = (m) => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) : ""}` : `${m} min`;
    return `<div class="g6-intro"><h2>Ma session</h2><p>Dis combien de temps tu as : je te prépare la liste de ce qu'il faut faire, dans le bon ordre. Les éléments ratables passent avant la fin du chapitre, et des quêtes annexes s'intercalent pour varier.</p></div>
      <div class="g6-temps" role="group" aria-label="Temps disponible">${[30, 60, 120, 180].map((m) => `<button type="button" class="g6-temps-btn${t === m ? " on" : ""}" data-temps="${m}"><b>${h(m)}</b><small>${m <= 30 ? "Petite session" : m <= 60 ? "Une soirée" : m <= 120 ? "Grosse soirée" : "Marathon"}</small></button>`).join("")}</div>
      ${plan.length ? `<div class="g6-session-tete"><b>${plan.length} étape${plan.length > 1 ? "s" : ""}</b><span>≈ ${h(total)} de jeu</span></div>
      <ol class="g6-lignes g6-session">${plan.map((k, i) => ligne(k, i + 1, "session").replace('<span class="g6-ligne-tags">', `<span class="g6-ligne-tags"><span class="g6-tag duree">≈ ${dureeDe(k)} min</span>`)).join("")}</ol>` : `<p class="g6-note">Tout est fait ! Passe à la checklist 100 % pour la suite.</p>`}`;
  }

  // ---------------- Onglet Annexes ----------------
  function vueAnnexes() {
    return `<div class="g6-intro"><h2>Quêtes annexes</h2><p>Chaque personnage ouvre une série de quêtes, dans l'ordre. Finis 8 séries marquées « Trophée » pour le trophée Strangers &amp; Freaks. Après une quête, la suivante arrive souvent par appel ou SMS : continue l'histoire en attendant.</p></div>
      ${outils("Chercher un personnage ou une quête…")}
      <div class="g6-contacts">${D.SF.map((s, i) => { const cles = s.q.map((q, j) => "sf" + i + "-" + j), [d, t] = compte(cles);
        return `<section class="g6-contact${d === t ? " fini" : ""}" style="--h:${(i * 47) % 360}" data-groupe>
          <header><span class="g6-avatar">${esc(s.w.split(/\s+/).map((x) => x[0]).join("").slice(0, 2))}</span><div><h3>${esc(s.w)}</h3><small>${esc(s.ch)} · ${esc(s.p)}</small></div>
            <div class="g6-contact-prog">${s.tr ? tag("Trophée", "tr") : ""}${s.miss ? tag("Ratable", "ra") : ""}<b>${d}/${t}</b></div></header>
          <p class="g6-lancer"><b>Pour commencer</b>${esc(s.start)}</p>
          <ol class="g6-lignes compact">${cles.map((k, j) => ligne(k, j + 1, "sf" + i)).join("")}</ol></section>`; }).join("")}</div>`;
  }

  // ---------------- Onglets Collectibles et Secrets ----------------
  function vueCollectibles() {
    return `<div class="g6-intro"><h2>Collectibles et tâches</h2><p>Magazines, cartes, méditations et petites tâches, chapitre par chapitre. Les éléments « Ratable » disparaissent quand tu passes au chapitre suivant : fais-les en premier.</p></div>${outils("Chercher un magazine, une carte, une tâche…")}
      <div class="g6-groupes">${D.CH.map((c) => { const [d1, t1] = compte(c.col.map((x, i) => c.id + "c" + i)), [d2, t2] = compte(c.x.map((x, i) => c.id + "x" + i));
        return `<section class="g6-groupe" data-groupe><header>${photo(CHAP_PHOTO[c.id], 480, 40)}<div><small>Chapitre ${c.n}</small><h3>${esc(c.name)}</h3></div></header>
          <h4>Collectibles <em>${d1}/${t1}</em></h4><ol class="g6-lignes compact">${c.col.map((x, i) => ligne(c.id + "c" + i, undefined, c.id + "c")).join("")}</ol>
          <h4>Tâches du chapitre <em>${d2}/${t2}</em></h4><ol class="g6-lignes compact">${c.x.map((x, i) => ligne(c.id + "x" + i, undefined, c.id + "x")).join("")}</ol></section>`; }).join("")}</div>`;
  }
  function vueSecrets() {
    const grp = (titre, sous, cles, id, img) => { const [d, t] = compte(cles); return `<section class="g6-groupe" data-groupe><header>${photo(img, 480, 40)}<div><small>${esc(sous)}</small><h3>${esc(titre)} <em>${d}/${t}</em></h3></div></header><ol class="g6-lignes compact">${cles.map((k) => ligne(k, undefined, id)).join("")}</ol></section>`; };
    return `<div class="g6-intro"><h2>Secrets et easter eggs</h2><p>Clins d'œil, mystères et lieux cachés : ce que c'est, où aller, comment le déclencher. Ouvre une ligne pour tout savoir.</p></div>${outils("Chercher un secret…")}
      <div class="g6-groupes">${D.CH.map((c) => grp(c.name, "Chapitre " + c.n, c.egg.map((e, i) => c.id + "e" + i), c.id + "e", CHAP_PHOTO[c.id])).join("")}
        ${grp("Partout dans Leonida", "À tout moment", D.EGG.map((e, i) => "eg" + i), "eg", "gator")}${grp("Clins d'œil à guetter", "En jouant", D.XEGG.map((e, i) => "xe" + i), "xe", "neon")}</div>`;
  }

  // ---------------- Onglet Checklist 100 % ----------------
  function vueCent() {
    const p = pourcents(), rows = [["Histoire", compte(histoireCles())], ["Quêtes annexes", compte(annexeCles())], ["Tâches de chapitre", compte(tacheCles())], ["Collectibles", compte(colCles())], ["Secrets", compte(secretCles())]];
    const grp = (a, b, t) => `<section class="g6-groupe"><header class="sans-photo"><div><h3>${t}</h3></div></header>${D.C100.slice(a, b).map((r, j) => { const i = a + j, v = VAL(i), au = AUTO(i), pc = Math.round(ratio(v, r[1]) * 100);
      return `<div class="g6-compteur${pc >= 100 ? " fait" : ""}" data-texte="${esc(r[0].toLowerCase())}"><div><b>${esc(r[0])}</b><small>${r[2] ? esc(r[2]) + " · " : ""}objectif ${r[1].toLocaleString(window.BS_LOCALE || "fr-FR")}${au ? ` · ${au.toLocaleString(window.BS_LOCALE || "fr-FR")} cochés ici` : ""}</small>${barre(Math.min(v, r[1]), r[1])}</div>
        <div class="g6-pas"><button type="button" data-pas="-1" data-i="${i}" aria-label="Moins">−</button><input type="number" inputmode="numeric" min="0" data-p="${i}" value="${+(S["p" + i] || 0) || ""}" placeholder="${au || 0}" aria-label="${esc(r[0])}"><button type="button" data-pas="1" data-i="${i}" aria-label="Plus">+</button></div><span class="g6-pc">${pc} %</span></div>`; }).join("")}</section>`;
    return `<div class="g6-cent"><div class="g6-anneau" style="--p:${p.cent}"><b>${p.cent}<small>%</small></b><span>100 % estimé</span></div>
        <div class="g6-cent-barres">${rows.map(([t, [d, n]]) => `<div><span>${t}</span><b>${d}/${n}</b>${barre(d, n)}</div>`).join("")}</div>
        <div class="g6-conseils">${D.GOALS.map((g) => `<div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div>`).join("")}</div></div>
      <p class="g6-note">Ce sont les 35 exigences de la checklist officielle (en jeu après le générique, menu Progression). Ce que tu coches dans l'outil compte tout seul ; pour le reste, recopie les chiffres du jeu avec + et −.</p>
      <div class="g6-groupes">${grp(0, 12, "Histoire et tâches")}${grp(12, 32, "Exploration et activités")}${grp(32, 35, "Découverte")}</div>`;
  }

  // ---------------- Onglet Carte : un point par lieu ----------------
  const CONTOUR = "M30 18 L338 18 Q346 70 342 120 Q350 180 358 230 Q368 270 360 310 Q346 350 312 378 Q290 396 262 404 Q236 408 214 398 Q180 382 160 362 Q132 340 118 326 Q96 296 88 262 Q72 226 66 190 Q56 160 50 140 Q36 100 30 60 Z";
  const ILES = [[282, 412], [266, 420], [250, 428], [234, 434], [218, 440], [202, 446], [186, 451], [170, 455], [154, 459], [138, 462]];
  const ROUTES = [[[300, 18], [298, 56], [312, 122], [322, 190], [340, 232], [330, 282], [312, 330], [286, 362], [282, 412], [250, 428], [218, 440], [186, 451], [138, 462]], [[330, 282], [270, 300], [205, 318], [150, 312], [122, 320]], [[96, 262], [122, 320]], [[96, 262], [80, 210], [74, 152], [98, 100], [112, 66], [120, 18]], [[286, 362], [250, 300], [212, 200], [262, 178], [300, 180], [322, 190]], [[212, 200], [232, 84], [190, 48], [140, 30]], [[74, 152], [130, 140], [212, 200]], [[232, 84], [296, 56]]];
  const REGIONS = [["Lummox", 120, 40], ["Kelly", 96, 212], ["Ambrosia", 196, 236], ["Leonard", 300, 104], ["Vice-Dale", 270, 246], ["Mariana", 150, 360], ["Leonida Keys", 190, 474]];
  const VUE_TOUT = () => ({ x: 20, y: 10, w: 360, h: 470 });
  function parLieu() {
    const lieux = {}, ajoute = (loc, k, type) => [].concat(loc || []).forEach((l) => { if (D.LOC[l]) (lieux[l] ||= []).push({ k, type }); });
    if (etat.calques.histoire) D.CH.forEach((c) => c.m.forEach((m, i) => { if (etat.chapCarte === "tous" || etat.chapCarte === c.id) ajoute(D.ML[c.id]?.[i], c.id + "m" + i, "histoire"); }));
    if (etat.calques.annexes) D.SF.forEach((s, i) => s.q.forEach((q, j) => ajoute(D.QL[i + "-" + j], "sf" + i + "-" + j, "annexes")));
    if (etat.calques.secrets) Object.entries(D.EL).forEach(([k, loc]) => { if (trouverSecret(k)) ajoute(loc, k, "secrets"); });
    return lieux;
  }
  function carteSVG() {
    const v = etat.vue || (etat.vue = VUE_TOUT()), lieux = parLieu();
    const pins = Object.entries(lieux).map(([l, items]) => { const [x, y, nom] = D.LOC[l], reste = items.filter((i) => !fait(i.k)), type = reste.find((i) => i.type === "histoire") ? "histoire" : reste.find((i) => i.type === "annexes") ? "annexes" : reste.length ? "secrets" : "fini";
      return `<g class="pin t-${type}${etat.lieu === l ? " sel" : ""}" data-lieu="${l}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${esc(nom)} : ${reste.length} à faire sur ${items.length}"><g class="pin-corps"><circle class="pin-halo" r="11"/><circle class="pin-rond" r="7.5"/><text y="2.8">${reste.length || "✓"}</text><text class="pin-nom" x="11" y="3">${esc(nom.split(",")[0])}</text></g></g>`; }).join("");
    return `<svg class="g6-carte-svg" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="img" aria-label="Carte de Leonida">
      <defs><radialGradient id="g6eau" cx=".6" cy=".55" r=".8"><stop offset="0" stop-color="var(--m-eau)"/><stop offset="1" stop-color="var(--m-eau2)"/></radialGradient>
        <linearGradient id="g6terre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--m-terre1)"/><stop offset="1" stop-color="var(--m-terre2)"/></linearGradient><clipPath id="g6clip"><path d="${CONTOUR}"/></clipPath></defs>
      <rect x="-400" y="-400" width="1200" height="1300" fill="url(#g6eau)"/>
      <path d="${CONTOUR}" fill="none" stroke="var(--m-hautfond)" stroke-width="16" opacity=".5"/>${ILES.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="6" fill="var(--m-hautfond)" opacity=".5"/>`).join("")}
      <path d="${CONTOUR}" fill="url(#g6terre)" stroke="var(--m-cote)" stroke-width="1.2"/>
      <g clip-path="url(#g6clip)" opacity=".55"><path d="M30 18H342V96H30Z" fill="var(--m-foret)"/><ellipse cx="200" cy="322" rx="78" ry="44" fill="var(--m-marais)"/><circle cx="328" cy="276" r="36" fill="var(--m-ville)"/><circle cx="76" cy="152" r="15" fill="var(--m-ville)"/></g>
      <ellipse cx="262" cy="152" rx="30" ry="22" fill="url(#g6eau)" stroke="var(--m-cote)" stroke-width=".8"/>
      ${ILES.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="3.6" fill="var(--m-terre2)" stroke="var(--m-cote)" stroke-width=".7"/>`).join("")}
      <g class="routes">${ROUTES.map((r) => `<polyline points="${r.join(" ")}"/>`).join("")}</g>
      <g class="regions">${REGIONS.map(([t, x, y]) => `<text x="${x}" y="${y}">${t}</text>`).join("")}</g>
      ${S._repere ? `<g class="repere" transform="translate(${S._repere[0]} ${S._repere[1]})"><path d="M0 0C-6-8-6-16 0-17C6-16 6-8 0 0Z"/><circle cy="-11" r="2.4"/></g>` : ""}
      <g class="pins">${pins}</g></svg>`;
  }
  function panneauLieu() {
    const lieux = parLieu();
    if (etat.lieu && lieux[etat.lieu]) {
      const [, , nom, region] = D.LOC[etat.lieu], items = lieux[etat.lieu], [d, t] = compte(items.map((i) => i.k));
      const bloc = (type, titre) => { const a = items.filter((i) => i.type === type); return a.length ? `<h4>${titre}</h4><ol class="g6-lignes compact">${a.map((i) => ligne(i.k, undefined, "lieu")).join("")}</ol>` : ""; };
      return `<button type="button" class="g6-retour" data-lieu-retour>‹ Tous les lieux</button><div class="g6-lieu-tete"><small>${esc(region)}</small><h3>${esc(nom)}</h3><p>${d} / ${t} faits ici</p>${barre(d, t)}</div>
        ${bloc("histoire", "Missions de l'histoire")}${bloc("annexes", "Quêtes annexes")}${bloc("secrets", "Secrets")}`;
    }
    const liste = Object.entries(lieux).map(([l, items]) => [l, items.filter((i) => !fait(i.k)).length, items.length]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
    return `<p class="g6-aide-texte">Touche un point de la carte ou un lieu de la liste : tu verras tout ce qu'il y a à faire là-bas.</p>
      <ul class="g6-lieux">${liste.map(([l, r]) => `<li><button type="button" data-lieu="${l}"><span><b>${esc(D.LOC[l][2])}</b><small>${esc(D.LOC[l][3])}</small></span><em class="${r ? "" : "ok"}">${r ? r + " à faire" : "Terminé"}</em></button></li>`).join("")}</ul>`;
  }
  function vueCarte() {
    return `<div class="g6-carte"><div class="g6-carte-zone" id="g6zone">${carteSVG()}
        <div class="g6-zoom"><button type="button" data-zoom="1.4" aria-label="Zoomer">+</button><button type="button" data-zoom=".7" aria-label="Dézoomer">−</button><button type="button" data-zoom="0" aria-label="Vue d'ensemble">⤢</button></div>
        <div class="g6-legende"><span class="l-histoire">Histoire</span><span class="l-annexes">Annexe</span><span class="l-secrets">Secret</span><span class="l-fini">Terminé</span><small>Le chiffre = ce qu'il reste à faire</small></div></div>
      <aside class="g6-carte-panneau"><div class="g6-calques">${[["histoire", "Histoire"], ["annexes", "Annexes"], ["secrets", "Secrets"]].map(([t, l]) => `<button type="button" class="g6-puce${etat.calques[t] ? " on" : ""}" data-calque="${t}" aria-pressed="${etat.calques[t]}">${l}</button>`).join("")}</div>
        <div class="g6-calques">${["tous", "ch1", "ch2", "ch3", "ch4"].map((c) => `<button type="button" class="g6-puce petite${etat.chapCarte === c ? " on" : ""}" data-chapcarte="${c}">${c === "tous" ? "Tous chapitres" : "Ch. " + c[2]}</button>`).join("")}</div>
        <div id="g6lieu" class="g6-lieu">${panneauLieu()}</div></aside></div>`;
  }

  // ---------------- La fiche (panneau latéral) ----------------
  function ficheHTML(k) {
    const e = element(k); if (!e) return "";
    const d = e.d || {}, i = etat.liste.indexOf(k);
    const mini = (() => { const pts = [].concat(e.loc || []).map((l) => D.LOC[l] && [l, ...D.LOC[l]]).filter(Boolean); if (!pts.length) return "";
      return `<button type="button" class="g6-ou-carte" data-voir="${esc(pts[0][0])}"><svg viewBox="20 10 360 470" aria-hidden="true"><path d="${CONTOUR}" fill="var(--m-terre1)" stroke="var(--m-cote)" stroke-width="3"/>${pts.map((p) => `<circle cx="${p[1]}" cy="${p[2]}" r="20" fill="#ff4f8b" stroke="#fff" stroke-width="6"/>`).join("")}</svg>
        <span><small>Où aller</small><b>${esc(d.w || pts.map((p) => p[3]).join(", "))}</b><em>${esc(pts[0][4])} · voir sur la carte ›</em></span></button>`; })();
    const sec = (titre, html) => (html ? `<section><h4>${titre}</h4>${html}</section>` : "");
    const ul = (a, t = "ul") => (a && a.length ? `<${t}>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</${t}>` : "");
    return `<div class="g6-fiche-photo">${imgDe(e, 1280, hash(k) % 100, "grande")}<button type="button" class="g6-fermer" data-fermer aria-label="Fermer la fiche">✕</button>
        <div class="g6-cap-actions"><label class="g6-cap-btn">📷 ${CAP[k] ? "Changer ma capture" : "Ajouter ma capture"}<input type="file" accept="image/*" data-capture="${esc(k)}" hidden></label>${CAP[k] ? `<button type="button" class="g6-cap-btn" data-retirer-cap="${esc(k)}">Retirer</button>` : ""}</div>
        <div><span class="g6-fiche-type">${esc(e.type)}</span><h2>${e.spoil ? "Mission masquée" : esc(e.titre)}</h2><p>${esc(e.sous)}</p><div class="g6-tags">${tagsDe(e)}</div></div></div>
      <div class="g6-fiche-corps">
        <label class="g6-gros-bouton${fait(k) ? " fait" : ""}"><input type="checkbox" data-k="${esc(k)}"${fait(k) ? " checked" : ""}><span class="g6-gb-case"></span><span class="g6-gb-texte">${fait(k) ? "Fait ! (clique pour annuler)" : "Marquer comme fait"}</span></label>
        ${e.spoil ? `<p class="g6-spoil">Cette mission conclut le chapitre. <button type="button" class="g6-lien" data-reveler="${esc(k)}">Révéler le contenu</button></p>` : `
        ${e.lancer ? `<div class="g6-encadre info"><b>Pour lancer cette série</b><p>${esc(e.lancer)}</p></div>` : ""}
        ${d.m ? `<div class="g6-encadre alerte"><b>Attention, ratable</b><p>${esc(d.m)}</p></div>` : ""}
        ${sec("Ce qui se passe", d.h ? `<p class="g6-recit">${esc(d.h)}</p>` : e.resume ? `<p class="g6-recit">${esc(e.resume)}</p>` : "")}
        ${mini || (d.w ? sec("Où aller", `<p>${esc(d.w)}</p>`) : "")}
        ${sec("Étapes", ul(d.o, "ol"))}
        ${d.g?.length ? `<div class="g6-encadre ok"><b>Ce que tu gagnes</b>${ul(d.g)}</div>` : ""}
        ${sec("À ramasser en route", ul(d.r))}
        ${d.ch ? `<div class="g6-encadre choix"><b>Choix à faire</b><p>${esc(d.ch)}</p></div>` : ""}
        ${sec("Astuces", ul(d.a))}${d.note ? `<p class="g6-note">${esc(d.note)}</p>` : ""}
        <div class="g6-liens"><a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent("GTA 6 " + e.titre)}" target="_blank" rel="noopener">Captures du jeu</a>${e.u ? `<a href="${esc(D.V + e.u)}/" target="_blank" rel="noopener">Guide pas à pas (VGC)</a>` : ""}</div>`}
        <p class="g6-credit-photo">${CAP[k] ? "Ta capture, visible seulement par toi" : `Photo d'ambiance : ${esc(PHOTOS[e.photo][2])}, Wikimedia Commons · ajoute ta propre capture du jeu avec le bouton 📷`}</p>
      </div>
      ${i >= 0 && etat.liste.length > 1 ? `<nav class="g6-fiche-nav"><button type="button" data-pas-fiche="-1"${i === 0 ? " disabled" : ""}>‹ Précédente</button><span>${i + 1} / ${etat.liste.length}</span><button type="button" data-pas-fiche="1"${i === etat.liste.length - 1 ? " disabled" : ""}>Suivante ›</button></nav>` : ""}`;
  }
  function ouvrirFiche(k, listeId) {
    if (listeId) etat.liste = [...racine.querySelectorAll(`.g6-ligne [data-ouvrir][data-liste="${CSS.escape(listeId)}"]`)].map((b) => b.dataset.ouvrir);
    if (!etat.liste.includes(k)) etat.liste = [k];
    let t = document.getElementById("g6tiroir");
    if (!t) { t = document.createElement("div"); t.id = "g6tiroir"; t.className = "g6-tiroir g6-theme"; t.innerHTML = `<div class="g6-voile" data-fermer></div><article class="g6-fiche" role="dialog" aria-modal="true" aria-label="Fiche détaillée"></article>`; document.body.appendChild(t); brancherTiroir(t); }
    const art = t.querySelector(".g6-fiche"); art.innerHTML = ficheHTML(k); art.scrollTop = 0; art.dataset.k = k;
    requestAnimationFrame(() => t.classList.add("ouvert")); document.documentElement.classList.add("g6-fige");
  }
  function fermerFiche() { const t = document.getElementById("g6tiroir"); if (!t) return; t.classList.remove("ouvert"); document.documentElement.classList.remove("g6-fige"); }
  function brancherTiroir(t) {
    const actuelle = () => t.querySelector(".g6-fiche").dataset.k;
    t.addEventListener("click", (e) => {
      if (e.target.closest("[data-fermer]")) { fermerFiche(); return; }
      const rc = e.target.closest("[data-retirer-cap]"); if (rc) { delete CAP[rc.dataset.retirerCap]; sauverCaptures(); ouvrirFiche(rc.dataset.retirerCap); rafraichirCompteurs(); majEntete(); return; }
      const pf = e.target.closest("[data-pas-fiche]"); if (pf) { const i = etat.liste.indexOf(actuelle()) + +pf.dataset.pasFiche; if (etat.liste[i]) ouvrirFiche(etat.liste[i]); return; }
      const rv = e.target.closest("[data-reveler]"); if (rv) { etat.reveles[rv.dataset.reveler] = true; ouvrirFiche(rv.dataset.reveler); rafraichirCompteurs(); return; }
      const v = e.target.closest("[data-voir]"); if (v) { fermerFiche(); etat.onglet = "carte"; etat.lieu = v.dataset.voir; const p = D.LOC[etat.lieu]; etat.vue = { x: p[0] - 80, y: p[1] - 105, w: 160, h: 209 }; dessinerOnglet(); racine.querySelector(".g6-nav")?.scrollIntoView({ behavior: "smooth" }); }
    });
    t.addEventListener("change", async (e) => {
      if (e.target.dataset.k) { basculer(e.target.dataset.k, e.target.checked); return; }
      const k = e.target.dataset.capture, f = e.target.files?.[0];
      if (k && f) {
        try { CAP[k] = await reduireImage(f); } catch (er) { console.warn(er); return; }
        sauverCaptures(); ouvrirFiche(k); rafraichirCompteurs(); majEntete();
      }
    });
    addEventListener("keydown", (e) => {
      if (!t.classList.contains("ouvert")) return;
      if (e.key === "Escape") fermerFiche();
      else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !e.target.closest("input")) { const i = etat.liste.indexOf(actuelle()) + (e.key === "ArrowRight" ? 1 : -1); if (etat.liste[i]) ouvrirFiche(etat.liste[i]); }
    });
  }

  // ---------------- Cocher / décocher partout ----------------
  function basculer(k, oui) {
    if (oui) S[k] = true; else delete S[k];
    sauver();
    document.querySelectorAll(`[data-k="${CSS.escape(k)}"]`).forEach((x) => { x.checked = oui; const l = x.closest(".g6-ligne, .g6-check, .g6-gros-bouton"); if (l) { l.classList.toggle("fait", oui); if (l.dataset.etat) l.dataset.etat = l.dataset.etat.replace(/fait|afaire/, oui ? "fait" : "afaire"); } });
    const gb = document.querySelector(`#g6tiroir .g6-gros-bouton input[data-k="${CSS.escape(k)}"]`); if (gb) gb.closest("label").querySelector(".g6-gb-texte").textContent = oui ? "Fait ! (clique pour annuler)" : "Marquer comme fait";
    if (oui) celebrer(k);
    majEntete();
    if (etat.onglet === "carte") { redessinerCarte(); const pl = racine.querySelector("#g6lieu"); if (pl) pl.innerHTML = panneauLieu(); }
    else rafraichirCompteurs();
  }
  function rafraichirCompteurs() {
    // redessine l'onglet en gardant le défilement et les blocs ouverts
    const y = scrollY, ferme = racine.querySelector("#g6vue .g6-avant:not([open])");
    dessinerOnglet(true); scrollTo(0, y);
    if (ferme) racine.querySelector("#g6vue .g6-avant")?.removeAttribute("open");
  }
  function celebrer(k) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const p = pourcents(), [t, s] = /^ch\dm/.test(k) ? ["Mission réussie", `Histoire ${p.histoire} %`] : /^sf/.test(k) ? ["Quête terminée", `100 % estimé ${p.cent} %`] : /e\d+$|^eg|^xe/.test(k) ? ["Secret découvert", `100 % estimé ${p.cent} %`] : ["C'est fait", `100 % estimé ${p.cent} %`];
    document.querySelector(".g6-passe")?.remove();
    const el = document.createElement("div"); el.className = "g6-passe"; el.setAttribute("role", "status"); el.innerHTML = `<b>${t}</b><span>${esc(s)}</span>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 2100);
  }

  // ---------------- Partager sa progression : une image prête à envoyer (sans le détail des cases) ----------------
  async function partagerProgression() {
    const p = pourcents(), pr = window.BS_PROFIL, L = 1080, H = 1350, c = document.createElement("canvas"); c.width = L; c.height = H;
    const g = c.getContext("2d");
    try { await document.fonts.load("400 120px Anton"); } catch {}
    const fond = g.createLinearGradient(0, 0, L, H); fond.addColorStop(0, "#1a0b3d"); fond.addColorStop(.55, "#5a1650"); fond.addColorStop(1, "#ff7a45"); g.fillStyle = fond; g.fillRect(0, 0, L, H);
    const soleil = g.createRadialGradient(L * .72, H * .78, 10, L * .72, H * .78, 520); soleil.addColorStop(0, "rgba(255,190,90,.8)"); soleil.addColorStop(1, "rgba(255,120,90,0)"); g.fillStyle = soleil; g.fillRect(0, 0, L, H);
    g.fillStyle = "rgba(255,255,255,.06)"; for (let y = 0; y < H; y += 6) g.fillRect(0, y, L, 2);
    const titre = (t, x, y, taille, coul) => { g.font = `400 ${taille}px Anton, Impact, sans-serif`; g.fillStyle = coul; g.fillText(t, x, y); };
    g.textAlign = "left"; titre("GTA6-100%", 80, 190, 150, "#fff");
    g.font = "700 38px system-ui, sans-serif"; g.fillStyle = "rgba(255,255,255,.8)"; g.fillText("Ma progression dans Grand Theft Auto VI", 84, 250);
    g.textAlign = "center"; titre(p.cent + "%", L / 2, 610, 300, "#ffcf5a"); g.font = "700 42px system-ui, sans-serif"; g.fillStyle = "#fff"; g.fillText("du jeu terminé", L / 2, 680);
    const barres = [["Histoire", compte(histoireCles())], ["Quêtes annexes", compte(annexeCles())], ["Collectibles", compte(colCles())], ["Secrets", compte(secretCles())]];
    barres.forEach(([n, [d, t]], i) => { const y = 790 + i * 110; g.textAlign = "left"; g.font = "700 36px system-ui, sans-serif"; g.fillStyle = "#fff"; g.fillText(n, 100, y); g.textAlign = "right"; g.fillText(`${d} / ${t}`, L - 100, y);
      g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.roundRect(100, y + 22, L - 200, 18, 9); g.fill(); const gr = g.createLinearGradient(100, 0, L - 100, 0); gr.addColorStop(0, "#2de2c8"); gr.addColorStop(1, "#7cf0a8"); g.fillStyle = gr; g.beginPath(); g.roundRect(100, y + 22, Math.max(18, (L - 200) * (t ? d / t : 0)), 18, 9); g.fill(); });
    g.textAlign = "center"; g.font = "800 40px system-ui, sans-serif"; g.fillStyle = "#fff"; g.fillText(pr?.pseudo ? pr.pseudo : "Viens comparer ta progression", L / 2, H - 120);
    g.font = "600 30px system-ui, sans-serif"; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText("BS arcade center · GTA6-100%", L / 2, H - 70);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png")), fichier = new File([blob], "ma-progression-gta6.png", { type: "image/png" });
    const texte = `J'en suis à ${p.cent} % de GTA VI (histoire : ${p.histoire} %). Et toi ?`;
    try { if (navigator.canShare?.({ files: [fichier] })) { await navigator.share({ files: [fichier], text: texte }); return; } } catch (e) { if (e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fichier.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------------- Page ----------------
  const ONGLETS = [["histoire", "Histoire", () => compte(histoireCles())], ["session", "Ma session", null], ["carte", "Carte", null], ["annexes", "Annexes", () => compte(annexeCles())], ["collectibles", "Collectibles", () => compte([...colCles(), ...tacheCles()])], ["secrets", "Secrets", () => compte(secretCles())], ["cent", "Checklist 100 %", null]];
  const texteSync = () => ({ local: "Sauvegardé sur cet appareil", lecture: "Lecture de ta progression…", attente: "Enregistrement…", envoi: "Enregistrement…", compte: "Sauvegardé sur ton compte (privé)", erreur: "Hors ligne : gardé sur cet appareil" }[sync.statut]);
  function majSync() { racine?.querySelectorAll("[data-sync]").forEach((el) => { el.textContent = texteSync(); el.dataset.statut = sync.statut; }); }
  function majEntete() {
    if (!racine) return;
    const p = pourcents();
    racine.querySelectorAll("[data-stat=histoire]").forEach((e) => (e.textContent = p.histoire));
    racine.querySelectorAll("[data-stat=cent]").forEach((e) => (e.textContent = p.cent));
    racine.querySelector(".g6-anneau-hero")?.style.setProperty("--p", p.cent);
    racine.querySelector(".g6-hero-histoire")?.style.setProperty("--p", p.histoire + "%");
    ONGLETS.forEach(([k, , f]) => { const el = racine.querySelector(`[data-onglet="${k}"] em`); if (el && f) { const [d, t] = f(); el.textContent = `${d}/${t}`; } });
    const r = racine.querySelector("#g6reprendre"); if (r) r.innerHTML = reprendre();
  }
  function reprendre() {
    const k = prochaine(); if (!k) return `<div class="g6-reprendre-fin"><b>Histoire terminée</b><span>Passe à la checklist 100 % pour finir le jeu.</span></div>`;
    const e = element(k), c = k.match(/^ch\d/)[0], ch = c === "ch5" ? null : chap(c);
    const ratables = ch ? ch.m.filter((m, i) => m.m && !fait(c + "m" + i)).length + ch.col.filter((x, i) => /M/.test(x[2] || "") && !fait(c + "c" + i)).length + ch.x.filter((x, i) => /M|O/.test(x[2] || "") && !fait(c + "x" + i)).length : 0;
    return `<button type="button" class="g6-reprendre-carte" data-ouvrir="${esc(k)}" data-liste="${c}">${imgDe(e, 480, hash(k) % 100)}<span><small>Prochaine étape · ${esc(e.sous)}</small><b>${e.spoil ? "Mission de fin de chapitre" : esc(e.titre)}</b><em>${esc(e.resume)}</em></span><i aria-hidden="true">›</i></button>
      ${ratables ? `<button type="button" class="g6-reprendre-alerte" data-aller="collectibles"><b>${ratables}</b><span>élément${ratables > 1 ? "s" : ""} ratable${ratables > 1 ? "s" : ""} dans ce chapitre</span></button>` : ""}`;
  }
  function dessinerOnglet(calme) {
    const zone = racine.querySelector("#g6vue"); if (!zone) return;
    zone.innerHTML = { histoire: vueHistoire, session: vueSession, annexes: vueAnnexes, collectibles: vueCollectibles, secrets: vueSecrets, cent: vueCent, carte: vueCarte }[etat.onglet]();
    if (!calme) { zone.classList.remove("entree"); void zone.offsetWidth; zone.classList.add("entree"); }
    racine.querySelectorAll("[data-onglet]").forEach((b) => { const on = b.dataset.onglet === etat.onglet; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    filtrer();
    if (etat.onglet === "carte") brancherCarte();
    try { localStorage.setItem("bs-gta6-vue", JSON.stringify({ onglet: etat.onglet, chap: etat.chap })); } catch {}
  }
  function dessiner() {
    if (!racine?.isConnected) return;
    if (!D) { racine.innerHTML = `<div class="g6-charge"><span></span><p>Chargement de Leonida…</p></div>`; return; }
    const p = pourcents(), pr = window.BS_PROFIL, nuit = document.documentElement.classList.contains("theme-sombre");
    racine.innerHTML = `<header class="g6-hero">
        <div class="g6-hero-fond">${photo(nuit ? "vice" : "ocean", 1920, 50, "kenburns")}</div>
        <div class="g6-hero-contenu">
          <div class="g6-hero-titre"><p class="g6-surtitre">Guide de progression · Grand Theft Auto VI</p><h1>GTA6<span>-100%</span></h1>
            <p class="g6-hero-texte">Toutes les missions dans l'ordre, les annexes, les collectibles et les secrets de Leonida. Coche au fur et à mesure : rien ne t'échappe.</p>
            <div class="g6-compte">${pr ? `<img src="${esc(pr.avatar)}" alt="">` : `<span class="g6-anonyme">?</span>`}<span><b>${esc(pr?.pseudo || "Invité")}</b><small data-sync data-statut="${sync.statut}">${esc(texteSync())}</small></span>${pr ? "" : `<a class="g6-btn" href="#/compte">Se connecter pour sauvegarder</a>`}</div></div>
          <div class="g6-hero-stats"><div class="g6-anneau-hero" style="--p:${p.cent}"><b><span data-stat="cent">${p.cent}</span><small>%</small></b><span>du jeu</span></div>
            <div class="g6-hero-histoire" style="--p:${p.histoire}%"><span>Histoire</span><b><span data-stat="histoire">${p.histoire}</span> %</b><i></i><button type="button" class="g6-partager" data-partager-prog>Partager ma progression</button></div></div>
        </div>
        <div class="g6-reprendre" id="g6reprendre">${reprendre()}</div>
      </header>
      <nav class="g6-nav" role="tablist" aria-label="Sections">${ONGLETS.map(([k, t, f]) => { const c = f ? f() : null; return `<button type="button" role="tab" data-onglet="${k}" aria-selected="${etat.onglet === k}" class="${etat.onglet === k ? "on" : ""}">${icone(k)}<span>${t}</span>${c ? `<em>${c[0]}/${c[1]}</em>` : ""}</button>`; }).join("")}</nav>
      <div id="g6vue" class="g6-vue"></div>
      <footer class="g6-pied"><p>Guide fan non officiel, rédigé d'après VGC, gtabase et PowerPyx. Les cases cochées ne sont visibles que par toi.</p>
        <details><summary>Crédits des photos (Wikimedia Commons, licences libres)</summary><ul>${Object.values(PHOTOS).map(([f, a, l]) => `<li><a href="${COMMONS}File:${encodeURIComponent(f)}" target="_blank" rel="noopener">${esc(l)}</a> · ${esc(a)}</li>`).join("")}</ul></details></footer>`;
    dessinerOnglet(true);
  }
  function filtrer() {
    if (!racine) return;
    const q = etat.q.trim().toLowerCase(), f = etat.filtre;
    racine.querySelectorAll("#g6vue .g6-ligne").forEach((el) => { const okQ = !q || (el.dataset.texte + " " + el.textContent.toLowerCase()).includes(q), okF = f === "tout" || (el.dataset.etat || "").includes(f); el.hidden = !(okQ && okF); });
    racine.querySelectorAll("#g6vue .g6-compteur").forEach((el) => { el.hidden = !!q && !(el.dataset.texte + " " + el.textContent.toLowerCase()).includes(q); });
    racine.querySelectorAll("#g6vue [data-groupe]").forEach((g) => { g.hidden = !!(q || f !== "tout") && ![...g.querySelectorAll(".g6-ligne")].some((x) => !x.hidden); });
  }

  // ---------------- Carte : déplacement, zoom, repère ----------------
  function brancherCarte() {
    const zone = racine.querySelector("#g6zone"), svg = () => zone.querySelector("svg");
    const appliquer = () => { const v = etat.vue; svg()?.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`); zone.style.setProperty("--zoom", (360 / v.w).toFixed(2)); };
    const borne = () => { const v = etat.vue; v.w = Math.min(520, Math.max(70, v.w)); v.h = v.w * (470 / 360); v.x = Math.min(380 - v.w * .3, Math.max(-v.w * .6, v.x)); v.y = Math.min(480 - v.h * .3, Math.max(-v.h * .6, v.y)); };
    const versMonde = (cx, cy) => { const r = svg().getBoundingClientRect(), v = etat.vue, s = Math.max(v.w / r.width, v.h / r.height); return [v.x + (cx - r.left - (r.width - v.w / s) / 2) * s, v.y + (cy - r.top - (r.height - v.h / s) / 2) * s]; };
    const zoomer = (f, cx, cy) => { const v = etat.vue, [mx, my] = cx === undefined ? [v.x + v.w / 2, v.y + v.h / 2] : versMonde(cx, cy), nw = Math.min(520, Math.max(70, v.w / f)), k = nw / v.w; v.x = mx - (mx - v.x) * k; v.y = my - (my - v.y) * k; v.w = nw; borne(); appliquer(); };
    appliquer();
    zone.addEventListener("wheel", (e) => { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    const doigts = new Map(); let depart = null, ecart0 = 0, bouge = false, cible = null;
    zone.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; cible = e.target.closest("[data-lieu]"); zone.setPointerCapture?.(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); bouge = false;
      if (doigts.size === 1) depart = { x: e.clientX, y: e.clientY, v: { ...etat.vue } }; else { const [a, b] = [...doigts.values()]; ecart0 = Math.hypot(a[0] - b[0], a[1] - b[1]); depart = { v: { ...etat.vue } }; } });
    zone.addEventListener("pointermove", (e) => { if (!doigts.has(e.pointerId) || !depart) return; doigts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = svg().getBoundingClientRect(), s = Math.max(etat.vue.w / r.width, etat.vue.h / r.height);
      if (doigts.size === 1 && depart.x !== undefined) { const dx = e.clientX - depart.x, dy = e.clientY - depart.y; if (Math.hypot(dx, dy) > 5) bouge = true; if (!bouge) return; etat.vue.x = depart.v.x - dx * s; etat.vue.y = depart.v.y - dy * s; borne(); appliquer(); }
      else if (doigts.size === 2) { const [a, b] = [...doigts.values()]; bouge = true; etat.vue = { ...depart.v }; zoomer(Math.hypot(a[0] - b[0], a[1] - b[1]) / ecart0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } });
    const fin = (e) => { doigts.delete(e.pointerId); if (!doigts.size) depart = null; };
    zone.addEventListener("pointerup", (e) => { const net = !bouge; fin(e); if (net && cible) { const l = cible.dataset.lieu; cible = null; choisirLieu(l); } });
    zone.addEventListener("pointercancel", fin);
    zone.addEventListener("dblclick", (e) => { if (e.target.closest("[data-lieu], button")) return; const [x, y] = versMonde(e.clientX, e.clientY); if (S._repere && Math.hypot(S._repere[0] - x, S._repere[1] - y) < 8) delete S._repere; else S._repere = [Math.round(x), Math.round(y)]; sauver(); redessinerCarte(); });
    zone.addEventListener("keydown", (e) => { const b = e.target.closest("[data-lieu]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choisirLieu(b.dataset.lieu); } });
    zone.querySelector(".g6-zoom").addEventListener("click", (e) => { const b = e.target.closest("[data-zoom]"); if (!b) return; const f = +b.dataset.zoom; if (!f) { etat.vue = VUE_TOUT(); appliquer(); } else zoomer(f); });
  }
  function choisirLieu(l) {
    etat.lieu = l; redessinerCarte();
    const pl = racine.querySelector("#g6lieu"); if (pl) { pl.innerHTML = panneauLieu(); pl.classList.remove("entree"); void pl.offsetWidth; pl.classList.add("entree"); if (matchMedia("(max-width: 980px)").matches) pl.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  function redessinerCarte() { const zone = racine?.querySelector("#g6zone"); if (!zone) return; const tmp = document.createElement("div"); tmp.innerHTML = carteSVG(); zone.querySelector("svg").replaceWith(tmp.firstElementChild); }

  // ---------------- Événements ----------------
  function brancher() {
    racine.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest(".g6-coche")) return;
      const o = t.closest("[data-onglet]"); if (o) { etat.onglet = o.dataset.onglet; etat.q = ""; etat.filtre = "tout"; dessinerOnglet(); return; }
      const ouv = t.closest("[data-ouvrir]"); if (ouv) { ouvrirFiche(ouv.dataset.ouvrir, ouv.dataset.liste); return; }
      const al = t.closest("[data-aller]"); if (al) { etat.onglet = al.dataset.aller; etat.filtre = al.dataset.aller === "collectibles" ? "ratable" : "tout"; etat.q = ""; dessinerOnglet(); racine.querySelector(".g6-nav")?.scrollIntoView({ behavior: "smooth" }); return; }
      const ch = t.closest("[data-chap]"); if (ch) { etat.chap = ch.dataset.chap; etat.q = ""; dessinerOnglet(); if (matchMedia("(max-width: 980px)").matches) racine.querySelector(".g6-banniere")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      const f = t.closest("[data-filtre]"); if (f) { etat.filtre = f.dataset.filtre; racine.querySelectorAll("[data-filtre]").forEach((b) => { b.classList.toggle("on", b === f); b.setAttribute("aria-pressed", b === f); }); filtrer(); return; }
      const ca = t.closest("[data-calque]"); if (ca) { etat.calques[ca.dataset.calque] = !etat.calques[ca.dataset.calque]; ca.classList.toggle("on"); ca.setAttribute("aria-pressed", etat.calques[ca.dataset.calque]); redessinerCarte(); racine.querySelector("#g6lieu").innerHTML = panneauLieu(); return; }
      const cc = t.closest("[data-chapcarte]"); if (cc) { etat.chapCarte = cc.dataset.chapcarte; racine.querySelectorAll("[data-chapcarte]").forEach((b) => b.classList.toggle("on", b === cc)); redessinerCarte(); racine.querySelector("#g6lieu").innerHTML = panneauLieu(); return; }
      if (t.closest("[data-lieu-retour]")) { etat.lieu = null; redessinerCarte(); racine.querySelector("#g6lieu").innerHTML = panneauLieu(); return; }
      const li = t.closest(".g6-lieux [data-lieu]"); if (li) { const p = D.LOC[li.dataset.lieu]; etat.vue = { x: p[0] - 90, y: p[1] - 118, w: 180, h: 235 }; const z = racine.querySelector("#g6zone"); z.querySelector("svg")?.setAttribute("viewBox", `${etat.vue.x} ${etat.vue.y} ${etat.vue.w} ${etat.vue.h}`); z.style.setProperty("--zoom", "2"); choisirLieu(li.dataset.lieu); return; }
      const tp = t.closest("[data-temps]"); if (tp) { etat.temps = +tp.dataset.temps; dessinerOnglet(true); return; }
      if (t.closest("[data-partager-prog]")) { partagerProgression(); return; }
      const pas = t.closest("[data-pas]"); if (pas) { const i = +pas.dataset.i, nv = Math.max(0, VAL(i) + +pas.dataset.pas); if (nv) S["p" + i] = nv; else delete S["p" + i]; sauver(); rafraichirCompteurs(); majEntete(); return; }
    });
    racine.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.p !== undefined) { const v = Math.max(0, Math.round(+t.value || 0)); if (v) S["p" + t.dataset.p] = v; else delete S["p" + t.dataset.p]; sauver(); rafraichirCompteurs(); majEntete(); return; }
      if (t.dataset.k) basculer(t.dataset.k, t.checked);
    });
    racine.addEventListener("input", (e) => { if (e.target.id === "g6q") { etat.q = e.target.value; filtrer(); } });
  }
  // Photo introuvable : on garde un dégradé à la place (jamais de trou dans la page)
  document.addEventListener("error", (e) => { if (e.target.matches?.("img.g6-photo")) e.target.classList.add("rate"); }, true);

  async function monter() {
    racine = document.getElementById("g6racine"); if (!racine) return;
    document.title = "GTA6-100% · BS arcade center";
    if (window.BS_LANGUE === "en" && !document.getElementById("g6en")) { const l = document.createElement("script"); l.id = "g6en"; l.src = "jeux/en/gta6.js?v=1"; document.head.appendChild(l); }
    if (!document.getElementById("g6css")) { const l = document.createElement("link"); l.id = "g6css"; l.rel = "stylesheet"; l.href = "gta6.css?v=3"; document.head.appendChild(l); }
    try { const v = JSON.parse(localStorage.getItem("bs-gta6-vue") || "{}"); if (v.onglet) etat.onglet = v.onglet; if (v.chap) etat.chap = v.chap; } catch {}
    dessiner(); brancher();
    try {
      if (!D) D = await (chargeEnCours ||= fetch("outils/gta6/donnees.json?v=1").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
      if (!P()?.joueurId?.() && window.demarrerComptes) { try { await window.demarrerComptes(); } catch {} }
      await chargerProgression();
    } catch (e) { console.error(e); racine.innerHTML = `<div class="g6-charge"><p>Impossible de charger le guide. Vérifie ta connexion puis recharge la page.</p></div>`; return; }
    dessiner();
  }
  // Le mode jour/nuit change la photo d'en-tête (nuit : Vice City illuminée, jour : Ocean Drive)
  new MutationObserver(() => { if (!racine?.isConnected || !D) return; const img = racine.querySelector(".g6-hero-fond img"), n = document.documentElement.classList.contains("theme-sombre") ? "vice" : "ocean"; if (img && !img.src.includes(encodeURIComponent(PHOTOS[n][0]))) { img.classList.remove("rate"); img.src = photoUrl(n, 1920); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  addEventListener("hashchange", () => { if (location.hash !== "#/gta6") fermerFiche(); });
  if (typeof PAGES !== "undefined") PAGES.gta6 = () => { setTimeout(monter, 0); return `<section class="g6 g6-theme" id="g6racine" data-teinte style="--c:#ff4f8b" aria-label="GTA6-100% : suivi de progression GTA VI"></section>`; };
})();
