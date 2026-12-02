// =========================================================
// BS arcade center : « Leonida 100 % », le suivi GTA VI (menu burger → #/gta6)
// Carte interactive façon menu pause, missions de l'histoire, annexes, collectibles,
// secrets et checklist du 100 %. Les cases cochées sont PRIVÉES : elles sont rangées
// dans la sauvegarde du compte connecté (table « sauvegardes », chacun ne lit que la sienne),
// avec une copie sur l'appareil. Sans compte, tout reste sur l'appareil.
// =========================================================
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOM_OUTIL = "gta6";
  const ONGLETS = [["carte", "Carte"], ["histoire", "Histoire"], ["annexes", "Annexes"], ["collectibles", "Collectibles"], ["secrets", "Secrets"], ["cent", "100 %"]];
  const PERSO = { J: ["Jason", "j"], L: ["Lucia", "l"], B: ["Les deux", "b"] };
  const DRAPEAU = { T: ["Trophée", "tr"], M: ["Ratable", "ra"], O: ["Limité", "li"] };
  const ZONES = { keys: "Leonida Keys", gell: "Port Gellhorn", vice: "Vice City" };

  let D = null, S = {}, racine = null, chargeEnCours = null;
  const etat = { onglet: "carte", chap: "ch1", q: "", filtre: "tout", sel: null, vue: null, calques: { histoire: true, annexes: true, secrets: true }, chapCarte: "tous" };
  const sync = { statut: "local", minuterie: null, envoi: false };

  // ---------------- Sauvegarde privée ----------------
  const P = () => window.BS_PLATEFORME;
  const cleLocale = (id) => "bs-gta6:" + (id || P()?.joueurId?.() || "invite");
  const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch { return {}; } };
  const ecrireLocal = () => { try { localStorage.setItem(cleLocale(), JSON.stringify(S)); } catch {} };
  const fusion = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) { if (v === true) o[k] = true; else if (typeof v === "number") o[k] = Math.max(+o[k] || 0, v); else if (!(k in o)) o[k] = v; } return o; };
  async function chargerProgression() {
    const id = P()?.joueurId?.();
    S = lireLocal(cleLocale());
    if (!id) { sync.statut = "local"; return; }
    sync.statut = "lecture";
    try {
      const r = await P().outilLire(NOM_OUTIL);
      const distant = r?.donnees?.S || {};
      const invite = lireLocal(cleLocale("invite"));
      S = fusion(fusion(distant, S), invite);
      if (Object.keys(invite).length) { try { localStorage.removeItem(cleLocale("invite")); } catch {} }
      ecrireLocal();
      sync.statut = "compte";
      if (Object.keys(invite).length || JSON.stringify(distant) !== JSON.stringify(S)) envoyer();
    } catch (e) { console.warn(e); sync.statut = "erreur"; }
  }
  function sauver() {
    ecrireLocal();
    if (!P()?.connecte?.()) { sync.statut = "local"; majSync(); return; }
    sync.statut = "attente"; majSync();
    clearTimeout(sync.minuterie); sync.minuterie = setTimeout(envoyer, 1200);
  }
  async function envoyer() {
    if (!P()?.connecte?.()) return;
    try { sync.statut = "envoi"; majSync(); await P().outilEcrire(NOM_OUTIL, { v: 1, S }); sync.statut = "compte"; }
    catch (e) { console.warn(e); sync.statut = "erreur"; }
    majSync();
  }
  addEventListener("pagehide", () => { if (sync.statut === "attente") envoyer(); });
  addEventListener("bs-session", async () => { if (!racine?.isConnected) return; await chargerProgression(); dessiner(); });

  // ---------------- Clés et calculs ----------------
  const fait = (k) => S[k] === true;
  const misCles = () => D.CH.flatMap((c) => c.m.map((m, i) => c.id + "m" + i));
  const histoireCles = () => [...misCles(), ...Array.from({ length: 7 }, (_, i) => "ch5m" + i)];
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
  const pourcents = () => {
    const [d, t] = compte(histoireCles());
    const est = D.C100.map((r, i) => ratio(VAL(i), r[1]));
    return { histoire: Math.round((d / t) * 100), cent: Math.round((est.reduce((a, b) => a + b, 0) / est.length) * 100) };
  };

  // ---------------- Illustrations de quêtes (affiches « carte postale » de Leonida) ----------------
  // Toutes dessinées ici, aux couleurs du mode : coucher de soleil le jour, néons la nuit.
  const palmier = (x, b, h, s = 1) => `<g transform="translate(${x} ${b}) scale(${s} 1)"><path d="M0 0C2 ${-h * .4} 6 ${-h * .75} 4 ${-h}" stroke="var(--g-ombre)" stroke-width="${3 + h / 40}" fill="none"/>
    <g transform="translate(4 ${-h})" fill="var(--g-ombre)">${[-160, -125, -90, -50, -15, 20].map((a) => `<path d="M0 0Q${Math.cos(a * Math.PI / 180) * 16} ${Math.sin(a * Math.PI / 180) * 16 - 6} ${Math.cos(a * Math.PI / 180) * 30} ${Math.sin(a * Math.PI / 180) * 30 + 8}Q${Math.cos(a * Math.PI / 180) * 14} ${Math.sin(a * Math.PI / 180) * 14} 0 2Z"/>`).join("")}</g></g>`;
  const eau = (y) => `<rect y="${y}" width="320" height="${180 - y}" fill="var(--g-eau)"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${20 + i * 57} ${y + 8 + i * 7 % 30}h${30 + i * 5}" stroke="var(--g-reflet)" stroke-width="2" stroke-linecap="round" opacity=".7"/>`).join("")}`;
  const sol = (y) => `<rect y="${y}" width="320" height="${180 - y}" fill="var(--g-ombre)"/>`;
  const soleil = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g6-soleil)"/>${[0, 1, 2, 3].map((i) => `<rect x="${x - r}" y="${y + r * .15 + i * r * .2}" width="${r * 2}" height="${2 + i * 1.3}" fill="var(--g-ciel2)"/>`).join("")}`;
  const ville = (b, n = 14) => { let x = 0, o = ""; for (let i = 0; i < n; i++) { const w = 14 + ((i * 37) % 18), h = 30 + ((i * 53) % 70); o += `<rect x="${x}" y="${b - h}" width="${w}" height="${h + 2}" fill="var(--g-ombre)"/>`; if (i % 3 === 0) o += `<path d="M${x} ${b - h}L${x + w / 2} ${b - h - 12}L${x + w} ${b - h}Z" fill="var(--g-ombre)"/>`; for (let k = 0; k < 4; k++) o += `<rect x="${x + 3 + (k % 2) * (w / 2 - 2)}" y="${b - h + 6 + Math.floor(k / 2) * 12 + (i % 2) * 8}" width="3" height="4" fill="var(--g-neon)" opacity=".85"/>`; x += w + 2; } return o; };
  const SCENES = {
    keys: () => soleil(230, 92, 34) + eau(118) + `<path d="M0 118h320" stroke="var(--g-ombre)"/><g fill="var(--g-ombre)"><rect x="40" y="86" width="62" height="24"/><path d="M34 88L71 66 108 88Z"/>${[44, 58, 84, 98].map((x) => `<rect x="${x}" y="108" width="3" height="20"/>`).join("")}</g><path d="M150 112C190 100 250 100 320 108" stroke="var(--g-ombre)" stroke-width="3" fill="none"/>${[170, 200, 230, 260, 290].map((x) => `<rect x="${x}" y="104" width="2" height="14" fill="var(--g-ombre)"/>`).join("")}` + palmier(130, 118, 64) + palmier(18, 118, 52, -1),
    mer: () => soleil(90, 88, 40) + eau(112) + `<g fill="var(--g-ombre)"><path d="M150 128h120l-14 16H164Z"/><rect x="196" y="104" width="34" height="24"/><path d="M200 104l6-14h18l-4 14Z"/><rect x="226" y="80" width="2" height="26"/></g><path d="M120 146q30 6 60 0" stroke="var(--g-reflet)" stroke-width="2" fill="none"/>` + palmier(300, 112, 40, -1),
    marais: () => soleil(220, 84, 30) + `<rect y="112" width="320" height="68" fill="var(--g-eau)" opacity=".85"/>` + `<g fill="var(--g-ombre)">${Array.from({ length: 40 }, (_, i) => `<path d="M${i * 8} 120l2-${10 + (i * 7) % 18}l2 ${10 + (i * 7) % 18}Z"/>`).join("")}<path d="M40 120C42 80 30 60 58 44C70 58 80 70 66 120Z"/><path d="M48 70C30 60 14 66 10 58M60 60C80 48 96 54 104 46" stroke="var(--g-ombre)" stroke-width="3" fill="none"/><path d="M180 140h70l-8 10h-54Z"/><circle cx="236" cy="128" r="12"/><path d="M60 158q14-8 28 0q-14 6-28 0Z"/></g>`,
    ville: () => soleil(250, 74, 36) + ville(140, 20) + `<rect y="138" width="320" height="42" fill="var(--g-eau)"/>` + palmier(40, 150, 58) + palmier(290, 150, 64, -1) + `<path d="M0 150h320" stroke="var(--g-neon)" stroke-width="2" opacity=".7"/>`,
    banque: () => `<g fill="var(--g-ombre)"><rect x="40" y="40" width="240" height="140"/><path d="M30 44L160 6 290 44Z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${56 + i * 40}" y="56" width="14" height="110" fill="var(--g-ciel2)" opacity=".18"/>`).join("")}</g><circle cx="160" cy="116" r="44" fill="var(--g-ciel3)" stroke="var(--g-neon)" stroke-width="5"/><circle cx="160" cy="116" r="30" fill="none" stroke="var(--g-ombre)" stroke-width="4"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M160 116l${Math.cos(a * Math.PI / 180) * 28} ${Math.sin(a * Math.PI / 180) * 28}" stroke="var(--g-ombre)" stroke-width="4" stroke-linecap="round"/>`).join("")}<circle cx="160" cy="116" r="8" fill="var(--g-neon)"/><text x="160" y="34" text-anchor="middle" font-size="11" font-weight="900" fill="var(--g-ciel2)" letter-spacing="4">BANK</text>`,
    aeroport: () => soleil(80, 96, 30) + sol(132) + `<path d="M0 132h320" stroke="var(--g-neon)"/><g fill="var(--g-neon)">${Array.from({ length: 12 }, (_, i) => `<circle cx="${i * 28 + 8}" cy="146" r="2"/>`).join("")}</g><g fill="var(--g-ombre)" transform="translate(170 60) rotate(-14)"><path d="M0 10h110q14 0 14 6t-14 6H0q-6 0-6-6t6-6Z"/><path d="M50 12L30-22h12l30 34Z"/><path d="M50 20L34 52h12l26-32Z"/><path d="M4 12L-6-6h8l14 18Z"/></g><rect x="20" y="100" width="40" height="32" fill="var(--g-ombre)"/><rect x="34" y="78" width="12" height="24" fill="var(--g-ombre)"/><rect x="28" y="70" width="24" height="10" fill="var(--g-neon)" opacity=".8"/>`,
    avion: () => soleil(240, 90, 36) + eau(124) + `<g fill="var(--g-ombre)" transform="translate(70 56) rotate(-6)"><path d="M0 14h90q12 0 12 6t-12 6H0Z"/><path d="M30-4h22l-6 20H34Z"/><rect x="26" y="-6" width="60" height="5" rx="2"/><path d="M6 16L-8 0h8l12 14Z"/><rect x="34" y="28" width="3" height="10"/><rect x="60" y="28" width="3" height="10"/><path d="M24 40h50l-4 6H28Z"/></g>` + palmier(30, 124, 44) + palmier(290, 124, 52, -1),
    voiture: () => soleil(160, 70, 42) + sol(110) + `<path d="M120 110L0 180h320L200 110Z" fill="var(--g-route)"/><path d="M160 112v8M160 128v12M160 150v18" stroke="var(--g-neon)" stroke-width="3"/><g fill="var(--g-ombre)" transform="translate(90 118)"><path d="M0 34q0-12 12-14l26-4 20-14h46l24 14 22 4q12 2 12 14v8H0Z"/><circle cx="28" cy="44" r="11"/><circle cx="118" cy="44" r="11"/></g><g fill="var(--g-neon)"><rect x="92" y="148" width="10" height="4"/><rect x="250" y="148" width="10" height="4"/></g>` + palmier(30, 112, 60) + palmier(296, 112, 60, -1),
    prison: () => soleil(250, 70, 26) + sol(128) + `<g stroke="var(--g-ombre)" stroke-width="2">${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 15} 128V70"/>`).join("")}<path d="M0 72h320M0 100h320"/><path d="M0 66q8-8 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" fill="none"/></g><g fill="var(--g-ombre)"><rect x="40" y="40" width="26" height="90"/><path d="M32 44h42L66 26H40Z"/></g><path d="M66 36L170 120" stroke="var(--g-neon)" stroke-width="16" opacity=".25"/>`,
    motel: () => soleil(220, 82, 34) + sol(130) + `<rect x="120" y="96" width="200" height="36" fill="var(--g-ombre)"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${132 + i * 30}" y="106" width="14" height="20" fill="var(--g-neon)" opacity="${i % 2 ? .9 : .35}"/>`).join("")}<rect x="60" y="40" width="5" height="92" fill="var(--g-ombre)"/><path d="M28 30h80l14 14-14 14H28Z" fill="var(--g-ombre)" stroke="var(--g-neon)" stroke-width="3"/><text x="68" y="49" text-anchor="middle" font-size="13" font-weight="900" fill="var(--g-neon)" letter-spacing="2">MOTEL</text>` + palmier(300, 130, 50, -1),
    club: () => `<path d="M60 180L20 0h40L90 180Z" fill="var(--g-neon)" opacity=".18"/><path d="M260 180L300 0h-40L230 180Z" fill="var(--g-reflet)" opacity=".2"/>` + ville(150, 18) + `<rect x="100" y="70" width="120" height="82" fill="var(--g-ombre)"/><rect x="112" y="80" width="96" height="26" rx="4" fill="none" stroke="var(--g-neon)" stroke-width="3"/><text x="160" y="99" text-anchor="middle" font-size="15" font-weight="900" fill="var(--g-neon)" letter-spacing="3">CLUB</text><rect x="146" y="122" width="28" height="30" fill="var(--g-neon)" opacity=".5"/>`,
    gym: () => soleil(250, 60, 26) + sol(126) + `<g fill="var(--g-ombre)"><rect x="70" y="80" width="180" height="10" rx="4"/><rect x="60" y="56" width="18" height="58" rx="4"/><rect x="40" y="64" width="18" height="42" rx="4"/><rect x="242" y="56" width="18" height="58" rx="4"/><rect x="262" y="64" width="18" height="42" rx="4"/></g><text x="160" y="158" text-anchor="middle" font-size="16" font-weight="900" fill="var(--g-neon)" letter-spacing="6">GYM</text>` + palmier(20, 126, 46),
    ferme: () => soleil(240, 80, 30) + `<rect y="118" width="320" height="62" fill="var(--g-champ)"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${160 + (i - 4) * 8} 118L${160 + (i - 4) * 60} 180" stroke="var(--g-ombre)" stroke-width="2" opacity=".5"/>`).join("")}<g fill="var(--g-ombre)"><rect x="30" y="80" width="64" height="40"/><path d="M24 82L62 56 100 82Z"/><path d="M200 50h60l6 4h-72Z"/><rect x="222" y="44" width="16" height="8"/></g><path d="M196 58q-30 20-70 22" stroke="var(--g-reflet)" stroke-width="5" opacity=".6" stroke-dasharray="6 5"/>`,
    foret: () => soleil(90, 70, 28) + `<path d="M0 120L90 40 150 90 220 30 320 120Z" fill="var(--g-montagne)"/>` + sol(140) + `<g fill="var(--g-ombre)">${Array.from({ length: 16 }, (_, i) => { const x = i * 21, h = 40 + (i * 13) % 30; return `<path d="M${x} 150L${x + 10} ${150 - h}L${x + 20} 150Z"/>`; }).join("")}</g>`,
    ovni: () => `<g fill="var(--g-neon)">${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 47) % 320}" cy="${(i * 31) % 90}" r="1.2"/>`).join("")}</g><path d="M130 66L80 180h160L190 66Z" fill="var(--g-reflet)" opacity=".35"/><g fill="var(--g-ombre)"><ellipse cx="160" cy="60" rx="60" ry="14"/><path d="M132 54q28-34 56 0Z"/></g>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${120 + i * 20}" cy="64" r="3" fill="var(--g-neon)"/>`).join("")}` + sol(150) + `<path d="M0 150q40-14 80 0t80 0t80 0t80 0" fill="var(--g-ombre)"/>`,
    telephone: () => soleil(240, 64, 28) + ville(150, 18) + `<g transform="translate(118 28)"><rect width="84" height="150" rx="14" fill="var(--g-ombre)"/><rect x="7" y="14" width="70" height="118" rx="6" fill="var(--g-neon)" opacity=".85"/><rect x="16" y="30" width="44" height="10" rx="5" fill="var(--g-ombre)" opacity=".7"/><rect x="24" y="48" width="44" height="10" rx="5" fill="#fff" opacity=".8"/><rect x="16" y="66" width="36" height="10" rx="5" fill="var(--g-ombre)" opacity=".7"/></g>`,
    plage: () => soleil(160, 92, 44) + eau(116) + `<path d="M0 150q80-20 160-6t160-4v40H0Z" fill="var(--g-sable)"/>` + palmier(40, 150, 76) + palmier(70, 152, 58) + palmier(286, 150, 70, -1) + `<g fill="var(--g-ombre)"><path d="M200 140l30-26 6 4-26 26Z"/><path d="M214 128q22-22 40-2Z"/></g>`,
    campagne: () => soleil(230, 80, 30) + sol(122) + `<path d="M140 122L40 180h120L170 122Z" fill="var(--g-route)"/><g fill="var(--g-ombre)"><rect x="232" y="60" width="6" height="64"/><rect x="262" y="60" width="6" height="64"/><ellipse cx="250" cy="56" rx="30" ry="14"/><rect x="220" y="44" width="60" height="12" rx="6"/></g>${[20, 90, 300].map((x) => `<rect x="${x}" y="70" width="3" height="54" fill="var(--g-ombre)"/><rect x="${x - 10}" y="74" width="23" height="3" fill="var(--g-ombre)"/>`).join("")}<path d="M21 76Q55 90 91 76M91 76Q200 96 301 76" stroke="var(--g-ombre)" fill="none"/>`,
    hopital: () => soleil(60, 60, 24) + ville(150, 8) + `<rect x="150" y="50" width="150" height="102" fill="var(--g-ombre)"/><path d="M215 64h20v14h14v20h-14v14h-20V98h-14V78h14Z" fill="var(--g-neon)"/>${[0, 1, 2, 3].map((i) => `<rect x="${160 + i * 34}" y="124" width="22" height="10" fill="var(--g-neon)" opacity=".4"/>`).join("")}`,
  };
  const REGLES = [
    ["ovni", /ovni|extraterr|alien|météor|souterrain|stonehenge/], ["prison", /prison|conseillère|correctional|libéré|free call/], ["hopital", /hôpital|ambulancière|discharge/],
    ["mer", /épave|plong|coffres? violet|trésor|sous-marin/], ["marais", /marais|grassrivers|grass rivers|kingfisher|alligator|skunk|mangrove|cottonmouth|pelican|effigie/],
    ["banque", /banque|bank|coffre|braquage|fleeca|liasse|chambre forte|payday|bijout|jewel|atm|distributeur/], ["aeroport", /aéroport|vcia|bagag/],
    ["avion", /avion|hydravion|pilot|largage|airfield|hélico|aérodrome|parachute|drone/], ["gym", /gym|sport|entraîn|bodybuild|nate/],
    ["motel", /motel/], ["club", /club|boîte|fête|soirée|clip|concert|danse|danseu|delights|vault|vyb|studio|dimez|shooting|rappeur|nine1nine|\bbar\b/],
    ["foret", /chasse|kalaga|bois|forêt|montagne|cerf|bret|lummox|grayson/], ["ferme", /ferme|farm|épand|grange|champ|kyle/],
    ["marais", /marais|grassrivers|grass rivers|kingfisher|alligator|skunk|mangrove|cottonmouth|pelican/],
    ["mer", /bateau|plong|épave|jet-ski|yacht|pêche|marina|quai|au large|trésor|coffres? violet|nage|mer\b|kenton/],
    ["voiture", /voiture|course|garage|pick-up|fourrière|ambulance|camion|poursuite|moto|zorrusso|schafter|crawler|mamba|thrax|tempesta|randy|moses|wheels|cascad/],
    ["telephone", /appel|sms|courte étape|payer|paie |buckme|téléphone/], ["plage", /plage|piscine|hôtel|ocean beach|pool/],
  ];
  const sceneDe = (texte, zone) => { const t = texte.toLowerCase(); for (const [k, r] of REGLES) if (r.test(t)) return k; return zone === "keys" ? "keys" : zone === "gell" ? "campagne" : "ville"; };
  const affiche = (texte, zone, perso, grand) => `<svg class="g6-affiche${grand ? " grand" : ""}" data-p="${perso || ""}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="180" fill="url(#g6-ciel)"/>${SCENES[sceneDe(texte, zone)]()}<rect width="320" height="180" fill="url(#g6-trame)"/></svg>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="g6-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g-ciel1)"/><stop offset=".62" stop-color="var(--g-ciel2)"/><stop offset="1" stop-color="var(--g-ciel3)"/></linearGradient>
    <linearGradient id="g6-soleil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g-soleil1)"/><stop offset="1" stop-color="var(--g-soleil2)"/></linearGradient>
    <pattern id="g6-trame" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".08"/></pattern>
    <pattern id="g6-marais" width="10" height="8" patternUnits="userSpaceOnUse"><path d="M2 7l1.5-4 1.5 4M6 7l1-3 1 3" stroke="var(--m-marais)" stroke-width=".8" fill="none"/></pattern>
    <pattern id="g6-urbain" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="4.4" height="4.4" fill="var(--m-urbain)"/></pattern>
    <pattern id="g6-grille" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="var(--m-grille)" stroke-width=".5"/></pattern>
    <radialGradient id="g6-profond" cx=".55" cy=".5" r=".75"><stop offset=".5" stop-color="var(--m-eau)"/><stop offset="1" stop-color="var(--m-eau2)"/></radialGradient>
  </defs></svg>`;

  // ---------------- La carte de Leonida ----------------
  const CONTOUR = "M30 18 L338 18 Q346 70 342 120 Q350 180 358 230 Q368 270 360 310 Q346 350 312 378 Q290 396 262 404 Q236 408 214 398 Q180 382 160 362 Q132 340 118 326 Q96 296 88 262 Q72 226 66 190 Q56 160 50 140 Q36 100 30 60 Z";
  const ILES = [[282, 412], [266, 420], [250, 428], [234, 434], [218, 440], [202, 446], [186, 451], [170, 455], [154, 459], [138, 462]];
  const ROUTES = [
    [[300, 18], [298, 56], [312, 122], [322, 190], [340, 232], [330, 282], [312, 330], [286, 362], [282, 412], [250, 428], [218, 440], [186, 451], [138, 462]],
    [[330, 282], [270, 300], [205, 318], [150, 312], [122, 320]], [[96, 262], [122, 320]], [[96, 262], [80, 210], [74, 152], [98, 100], [112, 66], [120, 18]],
    [[286, 362], [250, 300], [212, 200], [262, 178], [300, 180], [322, 190]], [[212, 200], [232, 84], [190, 48], [140, 30]], [[74, 152], [130, 140], [212, 200]], [[232, 84], [296, 56]],
  ];
  const VILLES = [["kalaga", "Mt Kalaga"], ["millport", "Millport"], ["grayson", "Grayson"], ["gell", "Port Gellhorn"], ["ambrosia", "Ambrosia"], ["belville", "Belville"], ["waning", "Waning Sands"], ["capri", "Capri"], ["watson", "Watson Bay"], ["grass", "Grassrivers"], ["vc", "Vice City"], ["hamlet", "Hamlet"], ["kl", "Key Lento"], ["moreau", "Moreau"]];
  function points() {
    const L = D.LOC, out = [];
    const ajoute = (loc, p) => { [].concat(loc || []).forEach((k, n) => { if (L[k]) out.push({ ...p, loc: k, n }); }); };
    D.CH.forEach((c) => c.m.forEach((m, i) => ajoute(D.ML[c.id]?.[i], { type: "histoire", cle: c.id + "m" + i, chap: c.id, titre: m.s && !fait(c.id + "m" + i) ? "Mission secrète" : m.n, perso: m.c, lettre: m.c === "B" ? "★" : m.c, ref: ["m", c.id, i] })));
    D.SF.forEach((s, i) => s.q.forEach((q, j) => ajoute(D.QL[i + "-" + j], { type: "annexes", cle: "sf" + i + "-" + j, chap: "", titre: s.w + " · " + q[0], lettre: "?", ref: ["sf", i, j] })));
    Object.entries(D.EL).forEach(([k, loc]) => { const e = trouverSecret(k); if (e) ajoute(loc, { type: "secrets", cle: k, chap: "", titre: e[0], lettre: "✦", ref: ["egg", k] }); });
    // les blips d'un même lieu s'écartent en spirale pour rester cliquables
    const parLieu = {};
    out.forEach((p) => { const n = (parLieu[p.loc] = (parLieu[p.loc] || 0) + 1) - 1, a = n * 2.4, r = n ? 5 + Math.sqrt(n) * 4.2 : 0; p.x = L[p.loc][0] + Math.cos(a) * r; p.y = L[p.loc][1] + Math.sin(a) * r; });
    return out;
  }
  const trouverSecret = (k) => { let m; if ((m = k.match(/^(ch\d)e(\d+)$/))) return D.CH.find((c) => c.id === m[1])?.egg[+m[2]]; if ((m = k.match(/^eg(\d+)$/))) return D.EGG[+m[1]]; if ((m = k.match(/^xe(\d+)$/))) return D.XEGG[+m[1]]; if ((m = k.match(/^(ch\d)x(\d+)$/))) return D.CH.find((c) => c.id === m[1])?.x[+m[2]]; return null; };
  function carteSVG() {
    const L = D.LOC, v = etat.vue || (etat.vue = { x: 0, y: 0, w: 400, h: 480 });
    const pts = points().filter((p) => etat.calques[p.type] && (p.type !== "histoire" || etat.chapCarte === "tous" || p.chap === etat.chapCarte));
    const blip = (p) => { const f = fait(p.cle), sel = etat.sel?.cle === p.cle; return `<g class="blip b-${p.type}${p.perso ? " p-" + PERSO[p.perso][1] : ""}${f ? " fait" : ""}${sel ? " sel" : ""}" data-blip="${esc(p.cle)}" data-ref="${esc(JSON.stringify(p.ref))}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(p.titre)}${f ? " (fait)" : ""}">
      ${sel ? `<circle class="blip-onde" r="9"/>` : ""}<circle class="blip-fond" r="${p.type === "histoire" ? 5.4 : 4.6}"/><text class="blip-lettre" y="2.1">${f ? "✓" : esc(p.lettre)}</text><title>${esc(p.titre)}</title></g>`; };
    return `<svg class="g6-carte-svg" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="application" aria-label="Carte de Leonida : glisse pour te déplacer, molette ou boutons pour zoomer">
      <rect x="-400" y="-400" width="1200" height="1280" fill="url(#g6-profond)"/><rect x="-400" y="-400" width="1200" height="1280" fill="url(#g6-grille)"/>
      <path d="${CONTOUR}" fill="none" stroke="var(--m-hautfond)" stroke-width="14" opacity=".55"/>
      ${ILES.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="5.5" fill="var(--m-hautfond)" opacity=".55"/>`).join("")}
      <path d="${CONTOUR}" fill="var(--m-terre)" stroke="var(--m-cote)" stroke-width="1.4"/>
      <defs><clipPath id="g6-clip"><path d="${CONTOUR}"/></clipPath></defs>
      <g clip-path="url(#g6-clip)">
        <path d="M30 18 L338 18 L342 96 L30 96Z" fill="var(--m-foret)"/>
        <ellipse cx="190" cy="52" rx="50" ry="28" fill="var(--m-montagne)"/>
        <path d="M84 232 L250 236 L250 330 L330 352 L262 404 L160 362 L88 262Z" fill="url(#g6-marais)"/>
        <ellipse cx="200" cy="320" rx="70" ry="38" fill="var(--m-marecage)" opacity=".55"/>
        <circle cx="328" cy="276" r="34" fill="url(#g6-urbain)"/><circle cx="76" cy="152" r="14" fill="url(#g6-urbain)"/><circle cx="300" cy="180" r="9" fill="url(#g6-urbain)"/><circle cx="212" cy="200" r="8" fill="url(#g6-urbain)"/><circle cx="286" cy="362" r="9" fill="url(#g6-urbain)"/>
      </g>
      <ellipse cx="262" cy="152" rx="30" ry="22" fill="var(--m-lac)" stroke="var(--m-cote)" stroke-width="1"/>
      ${ILES.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="3.6" fill="var(--m-terre)" stroke="var(--m-cote)" stroke-width=".8"/>`).join("")}
      ${[[366, 252], [372, 268], [368, 286]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="7" fill="var(--m-terre)" stroke="var(--m-cote)" stroke-width=".8"/>`).join("")}
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${ROUTES.map((r) => `<polyline points="${r.join(" ")}" stroke="var(--m-route-bord)" stroke-width="3.2"/>`).join("")}${ROUTES.map((r) => `<polyline points="${r.join(" ")}" stroke="var(--m-route)" stroke-width="1.6"/>`).join("")}</g>
      <g class="g6-regions">${[["LUMMOX", 120, 34], ["KELLY", 92, 210], ["AMBROSIA", 186, 230], ["LEONARD", 292, 106], ["VICE-DALE", 262, 250], ["MARIANA", 126, 356], ["LEONIDA KEYS", 168, 476]].map(([t, x, y]) => `<text x="${x}" y="${y}">${t}</text>`).join("")}</g>
      <g class="g6-villes">${VILLES.map(([k, n]) => { const p = L[k]; return p ? `<circle cx="${p[0]}" cy="${p[1]}" r="1.6"/><text x="${p[0] + 4}" y="${p[1] + 3}">${n}</text>` : ""; }).join("")}</g>
      ${S._repere ? `<g class="repere" transform="translate(${S._repere[0]} ${S._repere[1]})"><path d="M0 0C-6-8-6-16 0-17C6-16 6-8 0 0Z"/><circle cy="-11" r="2.4" fill="#fff"/></g>` : ""}
      <g class="blips">${pts.map(blip).join("")}</g>
    </svg>`;
  }

  // ---------------- Fiches ----------------
  const tag = (t, cls) => `<span class="g6-tag ${cls}">${esc(t)}</span>`;
  const liste = (titre, a, cls = "") => (a && a.length ? `<h4>${titre}</h4><${cls === "ol" ? "ol" : "ul"}>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</${cls === "ol" ? "ol" : "ul"}>` : "");
  const coche = (k, label) => `<label class="g6-coche" title="${esc(label)}"><input type="checkbox" data-k="${esc(k)}"${fait(k) ? " checked" : ""} aria-label="${esc(label)}"><span></span></label>`;
  const liensCaptures = (titre, u) => `<div class="g6-liens"><a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent("GTA 6 " + titre)}" target="_blank" rel="noopener">Captures d'écran</a>${u ? `<a href="${esc(D.V + u)}/" target="_blank" rel="noopener">Guide illustré (VGC)</a>` : ""}</div>`;
  const minicarte = (loc) => { const L = D.LOC, pts = [].concat(loc || []).map((k) => L[k]).filter(Boolean); if (!pts.length) return ""; return `<button type="button" class="g6-voir-carte" data-voir="${esc(JSON.stringify([].concat(loc)))}"><svg viewBox="0 0 400 480" aria-hidden="true"><path d="${CONTOUR}" fill="var(--m-terre)" stroke="var(--m-cote)" stroke-width="3"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="16" fill="var(--g6-accent)" stroke="#fff" stroke-width="5"/>`).join("")}</svg><span><b>${esc(pts.map((p) => p[2]).join(" · "))}</b><small>${esc(pts[0][3])} · voir sur la carte</small></span></button>`; };
  const corpsDetail = (d) => d ? `${d.h ? `<p class="g6-histoire">${esc(d.h)}</p>` : ""}${d.w ? `<p class="g6-ou"><b>Où aller</b>${esc(d.w)}</p>` : ""}${liste("Étapes", d.o, "ol")}
    ${d.g?.length ? `<div class="g6-boite ok"><b>Ce que tu gagnes</b><ul>${d.g.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}${liste("À ramasser en route", d.r)}
    ${d.ch ? `<div class="g6-boite choix"><b>Choix</b><p>${esc(d.ch)}</p></div>` : ""}${d.m ? `<div class="g6-boite alerte"><b>Attention, ratable</b><p>${esc(d.m)}</p></div>` : ""}${liste("Astuces", d.a)}${d.note ? `<p class="g6-note">${esc(d.note)}</p>` : ""}` : "";
  function ficheMission(c, m, i) {
    const k = c.id + "m" + i, spoil = m.s && !fait(k), texte = [m.n, m.d, m.w, m.h].join(" ");
    return `<details class="g6-fiche${fait(k) ? " fait" : ""}${spoil ? " spoil" : ""}" data-texte="${esc(texte.toLowerCase())}" data-etat="${m.m ? "ratable " : ""}${fait(k) ? "fait" : "afaire"}">
      <summary>${coche(k, "Mission faite : " + m.n)}<span class="g6-vignette">${affiche(texte, c.zone, m.c)}<b class="g6-num">${String(i + 1).padStart(2, "0")}</b></span>
        <span class="g6-titre"><b>${spoil ? "Mission masquée" : esc(m.n)}</b><small>${spoil ? "Fin de chapitre : ouvre pour révéler" : esc(m.d)}</small><span class="g6-tags">${tag(PERSO[m.c][0], "p-" + PERSO[m.c][1])}${m.m ? tag("Ratable", "ra") : ""}${m.ch ? tag("Choix", "ch") : ""}${m.g?.length ? tag("Récompense", "re") : ""}</span></span></summary>
      <div class="g6-corps"><div class="g6-grande">${affiche(texte, c.zone, m.c, true)}<span class="g6-legende">Chapitre ${c.n} · Mission ${i + 1}<b>${esc(m.n)}</b></span></div>
        <div class="g6-texte">${corpsDetail({ ...m, g: m.g, w: m.w })}${minicarte(D.ML[c.id]?.[i])}${liensCaptures(m.n + " mission", m.u)}</div></div></details>`;
  }
  function ficheAnnexe(i, j) {
    const s = D.SF[i], q = s.q[j], k = "sf" + i + "-" + j, d = D.SFD[i + "-" + j], texte = [s.w, q[0], q[1], d?.h, d?.w].join(" ");
    return `<details class="g6-fiche petite${fait(k) ? " fait" : ""}" data-texte="${esc(texte.toLowerCase())}" data-etat="${d?.m || /limité|disparai/i.test(q[1] || "") ? "ratable " : ""}${fait(k) ? "fait" : "afaire"}">
      <summary>${coche(k, "Quête faite : " + q[0])}<span class="g6-vignette">${affiche(texte, "", "")}</span><span class="g6-titre"><b>${esc(q[0])}</b><small>${esc(q[1] || d?.h || "")}</small></span></summary>
      <div class="g6-corps une"><div class="g6-texte">${d ? corpsDetail(d) : `<p>${esc(q[1] || "Pas encore de détail dans les guides.")}</p>`}${minicarte(D.QL[i + "-" + j])}${liensCaptures(s.w + " " + q[0], "")}</div></div></details>`;
  }
  function ligneCase(k, t, sous, drap, detail, loc, zone) {
    const texte = [t, sous, detail?.h, detail?.w].join(" ");
    const tags = (drap || "").split("").filter((x) => DRAPEAU[x]).map((x) => tag(DRAPEAU[x][0], DRAPEAU[x][1])).join("");
    return `<details class="g6-fiche petite${fait(k) ? " fait" : ""}" data-texte="${esc(texte.toLowerCase())}" data-etat="${/M|O/.test(drap || "") ? "ratable " : ""}${fait(k) ? "fait" : "afaire"}">
      <summary>${coche(k, t)}<span class="g6-vignette">${affiche(texte, zone, "")}</span><span class="g6-titre"><b>${esc(t)}</b>${sous ? `<small>${esc(sous)}</small>` : ""}${tags ? `<span class="g6-tags">${tags}</span>` : ""}</span></summary>
      <div class="g6-corps une"><div class="g6-texte">${detail ? corpsDetail(detail) : `<p>${esc(sous || "Coche quand c'est fait.")}</p>`}${minicarte(loc)}${liensCaptures(t, "")}</div></div></details>`;
  }

  // ---------------- Les onglets ----------------
  const outils = (place) => `<div class="g6-outils"><label class="g6-cherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="g6q" placeholder="${esc(place)}" value="${esc(etat.q)}"></label>
    <div class="g6-filtres" role="group" aria-label="Filtrer">${[["tout", "Tout"], ["afaire", "À faire"], ["fait", "Faits"], ["ratable", "Ratables"]].map(([v, t]) => `<button type="button" class="g6-puce${etat.filtre === v ? " on" : ""}" data-filtre="${v}" aria-pressed="${etat.filtre === v}">${t}</button>`).join("")}</div></div>`;
  function vueCarte() {
    const pts = points(), n = (t) => { const a = pts.filter((p) => p.type === t); return [a.filter((p) => fait(p.cle)).length, a.length]; };
    return `<div class="g6-carte">
      <div class="g6-carte-zone" id="g6zone">${carteSVG()}
        <div class="g6-zoom"><button type="button" data-zoom="1.4" aria-label="Zoomer">+</button><button type="button" data-zoom=".7" aria-label="Dézoomer">−</button><button type="button" data-zoom="0" aria-label="Recentrer">⌖</button></div>
        <p class="g6-aide">Glisse pour bouger · molette pour zoomer · double-clic pour poser un repère</p></div>
      <aside class="g6-legende-carte">
        <h3>Légende</h3>
        ${[["histoire", "Missions de l'histoire", "★"], ["annexes", "Quêtes annexes", "?"], ["secrets", "Secrets et easter eggs", "✦"]].map(([t, l, s]) => { const [d, tot] = n(t); return `<label class="g6-calque c-${t}"><input type="checkbox" data-calque="${t}"${etat.calques[t] ? " checked" : ""}><i>${s}</i><span>${l}</span><b>${d}/${tot}</b></label>`; }).join("")}
        <div class="g6-chaps">${["tous", "ch1", "ch2", "ch3", "ch4"].map((c) => `<button type="button" class="g6-puce${etat.chapCarte === c ? " on" : ""}" data-chapcarte="${c}">${c === "tous" ? "Tous" : "Ch. " + c[2]}</button>`).join("")}</div>
        <div class="g6-persos"><span><i class="p-j">J</i>Jason</span><span><i class="p-l">L</i>Lucia</span><span><i class="p-b">★</i>Les deux</span></div>
        <div class="g6-brief" id="g6brief">${brief()}</div>
      </aside></div>`;
  }
  function brief() {
    const s = etat.sel;
    if (!s) return `<p class="g6-brief-vide">Touche un point de la carte pour voir la mission, où aller et comment la réussir.</p>`;
    const r = s.ref;
    if (r[0] === "m") { const c = D.CH.find((x) => x.id === r[1]), m = c.m[r[2]], k = c.id + "m" + r[2], spoil = m.s && !fait(k); const t = [m.n, m.d, m.w, m.h].join(" ");
      return `<div class="g6-brief-image">${affiche(t, c.zone, m.c, true)}<span>Chapitre ${c.n} · ${esc(PERSO[m.c][0])}</span></div><h4 class="g6-brief-titre">${spoil ? "Mission masquée" : esc(m.n)}</h4>
        <p>${spoil ? "Fin de chapitre : ouvre-la dans l'onglet Histoire si tu l'as déjà faite." : esc(m.h || m.d)}</p>${!spoil && m.o ? `<ol>${m.o.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join("")}${m.o.length > 4 ? `<li class="plus">… et ${m.o.length - 4} étape${m.o.length - 4 > 1 ? "s" : ""} de plus</li>` : ""}</ol>` : ""}
        ${m.m ? `<div class="g6-boite alerte"><b>Ratable</b><p>${esc(m.m)}</p></div>` : ""}
        <div class="g6-brief-actions"><label class="g6-faire">${coche(k, "Mission faite")}<span>${fait(k) ? "Faite" : "Marquer comme faite"}</span></label><button type="button" class="g6-btn" data-aller="histoire" data-chap="${c.id}" data-ouvrir="${esc(k)}">Fiche complète</button></div>`; }
    if (r[0] === "sf") { const sf = D.SF[r[1]], q = sf.q[r[2]], d = D.SFD[r[1] + "-" + r[2]], k = "sf" + r[1] + "-" + r[2];
      return `<div class="g6-brief-image">${affiche([sf.w, q[0], q[1], d?.h].join(" "), "", "", true)}<span>Annexe · ${esc(sf.w)}</span></div><h4 class="g6-brief-titre">${esc(q[0])}</h4><p>${esc(d?.h || q[1] || "")}</p>
        ${d?.o ? `<ol>${d.o.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}<div class="g6-brief-actions"><label class="g6-faire">${coche(k, "Quête faite")}<span>${fait(k) ? "Faite" : "Marquer comme faite"}</span></label><button type="button" class="g6-btn" data-aller="annexes" data-ouvrir="${esc(k)}">Toute la lignée</button></div>`; }
    const e = trouverSecret(r[1]), d = D.DE[r[1]];
    return `<div class="g6-brief-image">${affiche([e?.[0], e?.[1], d?.h].join(" "), "", "", true)}<span>Secret</span></div><h4 class="g6-brief-titre">${esc(e?.[0])}</h4><p>${esc(d?.h || e?.[1] || "")}</p>${d?.o ? `<ol>${d.o.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
      <div class="g6-brief-actions"><label class="g6-faire">${coche(r[1], "Secret trouvé")}<span>${fait(r[1]) ? "Trouvé" : "Marquer comme trouvé"}</span></label><button type="button" class="g6-btn" data-aller="secrets" data-ouvrir="${esc(r[1])}">Tous les secrets</button></div>`;
  }
  function vueHistoire() {
    const c = D.CH.find((x) => x.id === etat.chap);
    const rail = [...D.CH, { id: "ch5", n: 5, name: "???", zone: "vice" }].map((x) => { const [d, t] = x.id === "ch5" ? compte(Array.from({ length: 7 }, (_, i) => "ch5m" + i)) : compte(x.m.map((m, i) => x.id + "m" + i));
      return `<button type="button" class="g6-chapitre${etat.chap === x.id ? " on" : ""}" data-chap="${x.id}" style="--p:${t ? d / t * 100 : 0}%">${affiche(x.id === "ch5" ? "ovni secret" : ZONES[x.zone], x.zone, "")}<span><small>Chapitre ${x.n}</small><b>${esc(x.name)}</b><i>${d}/${t}</i></span><em></em></button>`; }).join("");
    if (etat.chap === "ch5") return `<div class="g6-rail">${rail}</div><div class="g6-brouillard"><h2>Chapitre 5</h2><p>Les titres restent cachés pour que tu découvres la fin seul. Coche chaque mission terminée pour faire avancer ta progression. Aucun contenu ratable n'y a été signalé ; après la dernière mission, tu reviens en monde libre.</p>
      <div class="g6-cinq">${Array.from({ length: 7 }, (_, i) => `<label class="g6-cinq-case${fait("ch5m" + i) ? " fait" : ""}">${coche("ch5m" + i, "Mission " + (i + 1) + " du chapitre 5")}<span>Mission ${i + 1}</span></label>`).join("")}</div></div>`;
    return `<div class="g6-rail">${rail}</div>
      <div class="g6-chap-tete"><div><p class="g6-sur">${esc(c.where)}</p><h2>${esc(c.name)}</h2><p>${esc(c.intro)}</p></div>
        <div class="g6-chap-boutons"><button type="button" class="g6-btn" data-tout="1">Tout déplier</button><button type="button" class="g6-btn" data-tout="0">Tout replier</button></div></div>
      ${outils("Chercher une mission, un lieu, un personnage…")}
      <div class="g6-colonnes"><section class="g6-liste" aria-label="Missions">${c.m.map((m, i) => ficheMission(c, m, i)).join("")}</section>
      <aside class="g6-cote"><div class="g6-panneau alerte"><h3>Avant de quitter le chapitre</h3>${c.avant.map((t, i) => `<label class="g6-ligne${fait(c.id + "a" + i) ? " fait" : ""}">${coche(c.id + "a" + i, t)}<span>${esc(t)}</span></label>`).join("")}</div>
        <div class="g6-panneau"><h3>Argent facile</h3><p>${esc(c.cash)}</p></div>
        <div class="g6-panneau"><h3>Dans ce chapitre</h3><p>${compte(c.x.map((x, i) => c.id + "x" + i)).join(" / ")} tâches · ${compte(c.col.map((x, i) => c.id + "c" + i)).join(" / ")} collectibles · ${compte(c.egg.map((x, i) => c.id + "e" + i)).join(" / ")} secrets</p><button type="button" class="g6-btn" data-aller="collectibles">Voir les collectibles</button></div></aside></div>`;
  }
  function vueAnnexes() {
    return `<div class="g6-intro"><h2>Strangers &amp; Freaks</h2><p>Chaque contact ouvre une lignée de quêtes. Il faut finir 8 lignées marquées trophée pour le trophée Strangers &amp; Freaks. Après une quête, la suivante peut mettre du temps : continue l'histoire jusqu'à l'appel ou au SMS.</p></div>
      ${outils("Chercher un contact ou une quête…")}
      <div class="g6-contacts">${D.SF.map((s, i) => { const [d, t] = compte(s.q.map((q, j) => "sf" + i + "-" + j)); const teinte = (i * 47) % 360;
        return `<section class="g6-contact${d === t ? " fini" : ""}" style="--h:${teinte}" data-texte="${esc([s.w, s.ch, s.start, ...s.q.flat()].join(" ").toLowerCase())}">
          <header><span class="g6-avatar">${esc(s.w.split(/\s+/).map((x) => x[0]).join("").slice(0, 2))}</span><div><h3>${esc(s.w)}</h3><small>${esc(s.ch)} · ${esc(s.p)}</small></div><span class="g6-tags">${s.tr ? tag("Trophée", "tr") : ""}${s.miss ? tag("Ratable", "ra") : ""}</span><b class="g6-mini" style="--p:${d / t * 100}%">${d}/${t}</b></header>
          <p class="g6-lancer"><b>Comment lancer</b>${esc(s.start)}</p><div class="g6-quetes">${s.q.map((q, j) => ficheAnnexe(i, j)).join("")}</div></section>`; }).join("")}</div>`;
  }
  function vueCollectibles() {
    return `<div class="g6-intro"><h2>Collectibles et tâches</h2><p>Magazines, cartes, méditations et petites tâches de chaque chapitre. Les ratables disparaissent quand tu changes de chapitre : fais-les d'abord.</p></div>${outils("Chercher un magazine, une carte, une tâche…")}
      <div class="g6-blocs">${D.CH.map((c) => `<section class="g6-bloc"><h3><small>Chapitre ${c.n}</small>${esc(c.name)}</h3>
        <h4>Collectibles</h4>${c.col.map((x, i) => ligneCase(c.id + "c" + i, x[0], x[1], x[2], null, null, c.zone)).join("")}
        <h4>Tâches et annexes du chapitre</h4>${c.x.map((x, i) => ligneCase(c.id + "x" + i, x[0], x[1], x[2], null, null, c.zone)).join("")}</section>`).join("")}</div>`;
  }
  function vueSecrets() {
    return `<div class="g6-intro"><h2>Secrets et easter eggs</h2><p>Ce que c'est, où aller, comment le déclencher et ce que ça rapporte. Certains sont encore explorés par les joueurs.</p></div>${outils("Chercher un secret…")}
      <div class="g6-blocs">${D.CH.map((c) => `<section class="g6-bloc"><h3><small>Chapitre ${c.n}</small>${esc(c.name)}</h3>${c.egg.map((e, i) => ligneCase(c.id + "e" + i, e[0], e[1], "", D.DE[c.id + "e" + i], D.EL[c.id + "e" + i], c.zone)).join("")}</section>`).join("")}
        <section class="g6-bloc"><h3><small>Partout</small>Dans tout Leonida</h3>${D.EGG.map((e, i) => ligneCase("eg" + i, e[0], e[1], "", D.DE["eg" + i], D.EL["eg" + i], "")).join("")}</section>
        <section class="g6-bloc"><h3><small>Clins d'œil</small>À guetter en jouant</h3>${D.XEGG.map((e, i) => ligneCase("xe" + i, e[0], e[1], "", D.DE["xe" + i], null, "")).join("")}</section></div>`;
  }
  function vueCent() {
    const p = pourcents();
    const rows = [["Histoire", compte(histoireCles())], ["Quêtes annexes", compte(annexeCles())], ["Tâches de chapitre", compte(tacheCles())], ["Collectibles", compte(colCles())], ["Secrets", compte(secretCles())]];
    const grp = (a, b, t) => `<section class="g6-bloc"><h3>${t}</h3>${D.C100.slice(a, b).map((r, j) => { const i = a + j, v = VAL(i), au = AUTO(i), pc = Math.round(ratio(v, r[1]) * 100);
      return `<div class="g6-compteur${pc >= 100 ? " fait" : ""}" data-texte="${esc(r[0].toLowerCase())}"><div><b>${esc(r[0])}</b><small>${r[2] ? esc(r[2]) + " · " : ""}objectif ${r[1].toLocaleString("fr-FR")}${au ? ` · ${au.toLocaleString("fr-FR")} cochés ici` : ""}</small><i style="--p:${pc}%"></i></div>
        <div class="g6-pas"><button type="button" data-pas="-1" data-i="${i}" aria-label="Moins">−</button><input type="number" inputmode="numeric" min="0" data-p="${i}" value="${+(S["p" + i] || 0) || ""}" placeholder="${au || 0}" aria-label="${esc(r[0])}"><button type="button" data-pas="1" data-i="${i}" aria-label="Plus">+</button></div><span class="g6-pc">${pc} %</span></div>`; }).join("")}</section>`;
    return `<div class="g6-cent-tete"><div class="g6-anneau" style="--p:${p.cent}"><b>${p.cent}<small>%</small></b><span>100 % estimé</span></div>
        <div class="g6-cent-barres">${rows.map(([t, [d, n]]) => `<div class="g6-barre" style="--p:${ratio(d, n) * 100}%"><span>${t}</span><b>${d}/${n}</b><i></i></div>`).join("")}</div>
        <div class="g6-conseils">${D.GOALS.map((g) => `<div class="g6-panneau"><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div>`).join("")}</div></div>
      <p class="g6-note">Les 35 exigences de la checklist officielle (visible en jeu après le générique, menu Progression). Ce qui se coche dans l'outil compte tout seul ; pour le reste, recopie les chiffres du jeu.</p>
      <div class="g6-blocs">${grp(0, 12, "Histoire et tâches")}${grp(12, 32, "Exploration et activités")}${grp(32, 35, "Découverte")}</div>`;
  }

  // ---------------- Coquille de la page (menu pause) ----------------
  const texteSync = () => ({ local: P()?.connecte?.() ? "Synchronisation…" : "Sur cet appareil · connecte-toi pour l'enregistrer sur ton compte", lecture: "Lecture de ta progression…", attente: "Modifications en attente…", envoi: "Enregistrement…", compte: "Enregistré sur ton compte · privé", erreur: "Pas de connexion au compte : gardé sur cet appareil" }[sync.statut]);
  function majSync() { const el = racine?.querySelector("#g6sync"); if (el) { el.textContent = texteSync(); el.dataset.statut = sync.statut; } }
  function majCompteurs() {
    if (!racine) return;
    const p = pourcents();
    racine.querySelectorAll("[data-stat=histoire]").forEach((e) => (e.textContent = p.histoire + " %"));
    racine.querySelectorAll("[data-stat=cent]").forEach((e) => (e.textContent = p.cent + " %"));
    racine.style.setProperty("--g6-histoire", p.histoire + "%");
  }
  function dessinerOnglet() {
    const zone = racine.querySelector("#g6vue"); if (!zone) return;
    zone.innerHTML = { carte: vueCarte, histoire: vueHistoire, annexes: vueAnnexes, collectibles: vueCollectibles, secrets: vueSecrets, cent: vueCent }[etat.onglet]();
    racine.querySelectorAll("[data-onglet]").forEach((b) => { const on = b.dataset.onglet === etat.onglet; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    filtrer();
    if (etat.onglet === "carte") brancherCarte();
    if (etat.ouvrir) { const cb = zone.querySelector(`[data-k="${CSS.escape(etat.ouvrir)}"]`), d = cb?.closest("details"); if (d) { d.open = true; d.classList.add("eclaire"); requestAnimationFrame(() => d.scrollIntoView({ block: "center", behavior: "smooth" })); } etat.ouvrir = null; }
    try { localStorage.setItem("bs-gta6-vue", JSON.stringify({ onglet: etat.onglet, chap: etat.chap })); } catch {}
  }
  function dessiner() {
    if (!racine?.isConnected) return;
    if (!D) { racine.innerHTML = `<div class="g6-charge"><span></span><p>Chargement de Leonida…</p></div>`; return; }
    const p = pourcents(), pr = window.BS_PROFIL;
    racine.innerHTML = `${DEFS}<header class="g6-tete">
        <div class="g6-marque"><span class="g6-logo" aria-hidden="true"><b>VI</b></span><div><h1>Leonida <em>100 %</em></h1><p>Le suivi GTA VI pour ne rien rater</p></div></div>
        <div class="g6-joueur">${pr ? `<img src="${esc(pr.avatar)}" alt="">` : `<span class="g6-anonyme">?</span>`}<div><b>${esc(pr?.pseudo || "Invité")}</b><small id="g6sync" data-statut="${sync.statut}">${esc(texteSync())}</small></div>${pr ? "" : `<a class="g6-btn" href="#/compte">Se connecter</a>`}</div>
        <div class="g6-stats"><div><small>Histoire</small><b data-stat="histoire">${p.histoire} %</b></div><div><small>100 % estimé</small><b data-stat="cent">${p.cent} %</b></div></div>
      </header>
      <nav class="g6-onglets" role="tablist" aria-label="Sections du suivi"><kbd aria-hidden="true">Q</kbd>${ONGLETS.map(([k, t]) => `<button type="button" role="tab" data-onglet="${k}" aria-selected="${etat.onglet === k}" class="${etat.onglet === k ? "on" : ""}">${t}</button>`).join("")}<kbd aria-hidden="true">E</kbd></nav>
      <div class="g6-barre-histoire" aria-hidden="true"><i></i></div>
      <div id="g6vue" class="g6-vue"></div>
      <p class="g6-pied">Guide fan non officiel, rédigé d'après VGC, gtabase et PowerPyx. Les cases cochées ne sont visibles que par toi. Illustrations dessinées pour le site.</p>`;
    majCompteurs(); dessinerOnglet();
  }
  function filtrer() {
    if (!racine) return;
    const q = etat.q.trim().toLowerCase(), f = etat.filtre;
    racine.querySelectorAll("#g6vue [data-texte]").forEach((el) => {
      const okQ = !q || el.dataset.texte.includes(q) || el.textContent.toLowerCase().includes(q);
      const st = el.dataset.etat || "", okF = f === "tout" || !el.matches(".g6-fiche") || st.includes(f);
      el.hidden = !(okQ && okF);
    });
    racine.querySelectorAll("#g6vue .g6-contact, #g6vue .g6-bloc").forEach((s) => { if (!s.dataset.texte || q) { const vis = [...s.querySelectorAll(".g6-fiche")].some((x) => !x.hidden); if (s.querySelector(".g6-fiche")) s.hidden = !vis && (!!q || f !== "tout"); } });
  }

  // ---------------- Carte : déplacement, zoom, repère ----------------
  function brancherCarte() {
    const zone = racine.querySelector("#g6zone"), svg = () => zone.querySelector("svg");
    const appliquer = () => { const v = etat.vue; svg()?.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`); zone.style.setProperty("--zoom", (400 / v.w).toFixed(2)); };
    const borne = () => { const v = etat.vue; v.w = Math.min(560, Math.max(60, v.w)); v.h = v.w * 1.2; v.x = Math.min(400 - v.w * .3, Math.max(-v.w * .7, v.x)); v.y = Math.min(480 - v.h * .3, Math.max(-v.h * .7, v.y)); };
    const versMonde = (cx, cy) => { const r = svg().getBoundingClientRect(), v = etat.vue, s = Math.max(v.w / r.width, v.h / r.height); return [v.x + (cx - r.left - (r.width - v.w / s) / 2) * s, v.y + (cy - r.top - (r.height - v.h / s) / 2) * s]; };
    const zoomer = (f, cx, cy) => { const v = etat.vue, [mx, my] = cx === undefined ? [v.x + v.w / 2, v.y + v.h / 2] : versMonde(cx, cy); const nw = Math.min(560, Math.max(60, v.w / f)), k = nw / v.w; v.x = mx - (mx - v.x) * k; v.y = my - (my - v.y) * k; v.w = nw; v.h = nw * 1.2; borne(); appliquer(); };
    appliquer();
    zone.addEventListener("wheel", (e) => { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
    const doigts = new Map(); let depart = null, ecart0 = 0, bouge = false, cible = null;
    zone.addEventListener("pointerdown", (e) => { if (e.target.closest("button, .g6-zoom")) return; cible = e.target.closest("[data-blip]"); zone.setPointerCapture?.(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); bouge = false;
      if (doigts.size === 1) depart = { x: e.clientX, y: e.clientY, v: { ...etat.vue } }; else { const [a, b] = [...doigts.values()]; ecart0 = Math.hypot(a[0] - b[0], a[1] - b[1]); depart = { v: { ...etat.vue } }; } });
    zone.addEventListener("pointermove", (e) => { if (!doigts.has(e.pointerId) || !depart) return; doigts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = svg().getBoundingClientRect(), s = Math.max(etat.vue.w / r.width, etat.vue.h / r.height);
      if (doigts.size === 1 && depart.x !== undefined) { const dx = e.clientX - depart.x, dy = e.clientY - depart.y; if (Math.hypot(dx, dy) > 4) bouge = true; etat.vue.x = depart.v.x - dx * s; etat.vue.y = depart.v.y - dy * s; borne(); appliquer(); }
      else if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); bouge = true; etat.vue = { ...depart.v }; zoomer(d / ecart0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } });
    const fin = (e) => { doigts.delete(e.pointerId); if (!doigts.size) depart = null; };
    zone.addEventListener("pointerup", (e) => { const sansBouger = !bouge; fin(e); if (!sansBouger || !cible) return; const b = cible; cible = null; choisirBlip(b); });
    zone.addEventListener("pointercancel", fin);
    zone.addEventListener("dblclick", (e) => { if (e.target.closest("[data-blip], button")) return; const [x, y] = versMonde(e.clientX, e.clientY); S._repere = S._repere && Math.hypot(S._repere[0] - x, S._repere[1] - y) < 8 ? undefined : [Math.round(x), Math.round(y)]; if (!S._repere) delete S._repere; sauver(); redessinerCarte(); });
    zone.addEventListener("keydown", (e) => { const b = e.target.closest("[data-blip]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choisirBlip(b); } });
    zone.querySelector(".g6-zoom").addEventListener("click", (e) => { const b = e.target.closest("[data-zoom]"); if (!b) return; const f = +b.dataset.zoom; if (!f) { etat.vue = { x: 0, y: 0, w: 400, h: 480 }; appliquer(); } else zoomer(f); });
  }
  function choisirBlip(b) {
    const cle = b.dataset.blip, ref = JSON.parse(b.dataset.ref);
    etat.sel = { cle, ref };
    racine.querySelectorAll(".blip.sel").forEach((x) => x.classList.remove("sel"));
    redessinerCarte();
    const br = racine.querySelector("#g6brief"); if (br) { br.innerHTML = brief(); br.classList.remove("arrive"); void br.offsetWidth; br.classList.add("arrive"); if (matchMedia("(max-width: 900px)").matches) br.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
  }
  function redessinerCarte() {
    const zone = racine?.querySelector("#g6zone"); if (!zone) return;
    const ancien = zone.querySelector("svg"), tmp = document.createElement("div"); tmp.innerHTML = carteSVG(); ancien.replaceWith(tmp.firstElementChild);
  }
  function centrerSur(locs) {
    const pts = locs.map((k) => D.LOC[k]).filter(Boolean); if (!pts.length) return;
    const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, y = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    etat.vue = { x: x - 70, y: y - 84, w: 140, h: 168 };
  }

  // « Mission réussie » façon jeu quand on coche
  function celebrer(k) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [titre, sous] = /^ch\dm|^ch5m/.test(k) ? ["Mission réussie", "Histoire " + pourcents().histoire + " %"] : /^sf/.test(k) ? ["Quête terminée", "Strangers & Freaks"] : /e\d+$|^eg|^xe/.test(k) ? ["Secret découvert", "Easter egg"] : /c\d+$/.test(k) ? ["Collectible trouvé", "100 % estimé " + pourcents().cent + " %"] : ["C'est fait", "100 % estimé " + pourcents().cent + " %"];
    racine.querySelector(".g6-passe")?.remove();
    const el = document.createElement("div"); el.className = "g6-passe"; el.setAttribute("role", "status");
    el.innerHTML = `<b>${titre}</b><span>${esc(sous)}</span>`;
    racine.appendChild(el); setTimeout(() => el.remove(), 2300);
  }

  // ---------------- Événements de la page ----------------
  function brancher() {
    racine.addEventListener("click", (e) => {
      const t = e.target;
      const o = t.closest("[data-onglet]"); if (o) { etat.onglet = o.dataset.onglet; etat.q = ""; dessinerOnglet(); return; }
      const ch = t.closest("[data-chap]:not([data-aller])"); if (ch) { etat.chap = ch.dataset.chap; dessinerOnglet(); racine.querySelector(".g6-chap-tete")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); return; }
      const al = t.closest("[data-aller]"); if (al) { etat.onglet = al.dataset.aller; if (al.dataset.chap) etat.chap = al.dataset.chap; etat.ouvrir = al.dataset.ouvrir || null; etat.q = ""; etat.filtre = "tout"; dessinerOnglet(); racine.querySelector(".g6-onglets")?.scrollIntoView({ behavior: "smooth" }); return; }
      const f = t.closest("[data-filtre]"); if (f) { etat.filtre = f.dataset.filtre; racine.querySelectorAll("[data-filtre]").forEach((b) => { b.classList.toggle("on", b === f); b.setAttribute("aria-pressed", b === f); }); filtrer(); return; }
      const cc = t.closest("[data-chapcarte]"); if (cc) { etat.chapCarte = cc.dataset.chapcarte; racine.querySelectorAll("[data-chapcarte]").forEach((b) => b.classList.toggle("on", b === cc)); redessinerCarte(); return; }
      const tout = t.closest("[data-tout]"); if (tout) { racine.querySelectorAll("#g6vue details.g6-fiche:not(.spoil)").forEach((d) => (d.open = tout.dataset.tout === "1")); return; }
      const v = t.closest("[data-voir]"); if (v) { etat.onglet = "carte"; centrerSur(JSON.parse(v.dataset.voir)); dessinerOnglet(); racine.querySelector(".g6-onglets")?.scrollIntoView({ behavior: "smooth" }); return; }
      const pas = t.closest("[data-pas]"); if (pas) { const i = +pas.dataset.i, nv = Math.max(0, VAL(i) + +pas.dataset.pas); if (nv) S["p" + i] = nv; else delete S["p" + i]; sauver(); const y = scrollY; dessinerOnglet(); scrollTo(0, y); majCompteurs(); return; }
    });
    racine.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.calque) { etat.calques[t.dataset.calque] = t.checked; redessinerCarte(); return; }
      if (t.dataset.p !== undefined) { const v = Math.max(0, Math.round(+t.value || 0)); if (v) S["p" + t.dataset.p] = v; else delete S["p" + t.dataset.p]; sauver(); const y = scrollY; dessinerOnglet(); scrollTo(0, y); majCompteurs(); return; }
      if (t.dataset.k) {
        const k = t.dataset.k; if (t.checked) S[k] = true; else delete S[k];
        racine.querySelectorAll(`[data-k="${CSS.escape(k)}"]`).forEach((x) => { x.checked = t.checked; const h = x.closest(".g6-fiche, .g6-ligne, .g6-cinq-case"); if (h) { h.classList.toggle("fait", t.checked); if (h.dataset.etat !== undefined) h.dataset.etat = h.dataset.etat.replace(/fait|afaire/, t.checked ? "fait" : "afaire"); } });
        if (t.checked) celebrer(k);
        if (t.checked) { const h = t.closest(".g6-fiche, .g6-ligne, .g6-cinq-case, .g6-faire"); if (h) { h.classList.remove("tampon"); void h.offsetWidth; h.classList.add("tampon"); } }
        sauver(); majCompteurs();
        if (etat.onglet === "carte") { redessinerCarte(); const br = racine.querySelector("#g6brief"); if (br) br.innerHTML = brief(); racine.querySelectorAll(".g6-calque").forEach(() => {}); }
        if (etat.onglet === "histoire") racine.querySelectorAll(".g6-chapitre").forEach((b) => { const id = b.dataset.chap, a = id === "ch5" ? Array.from({ length: 7 }, (_, i) => "ch5m" + i) : D.CH.find((c) => c.id === id).m.map((m, i) => id + "m" + i), [d, n] = compte(a); b.style.setProperty("--p", (d / n) * 100 + "%"); b.querySelector("i").textContent = d + "/" + n; });
        if (etat.onglet === "annexes") { const sec = t.closest(".g6-contact"); if (sec) { const cases = [...sec.querySelectorAll(".g6-quetes [data-k]")], d = cases.filter((x) => x.checked).length; const m = sec.querySelector(".g6-mini"); m.textContent = d + "/" + cases.length; m.style.setProperty("--p", (d / cases.length) * 100 + "%"); sec.classList.toggle("fini", d === cases.length); } }
        filtrer();
      }
    });
    racine.addEventListener("input", (e) => { if (e.target.id === "g6q") { etat.q = e.target.value; filtrer(); } });
    // Q / E pour changer d'onglet, comme dans le menu pause
    const clavier = (e) => { if (!racine?.isConnected) { removeEventListener("keydown", clavier); return; } if (e.target.closest("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k !== "q" && k !== "e") return; const i = ONGLETS.findIndex(([o]) => o === etat.onglet), n = (i + (k === "e" ? 1 : -1) + ONGLETS.length) % ONGLETS.length; etat.onglet = ONGLETS[n][0]; dessinerOnglet(); };
    addEventListener("keydown", clavier);
  }

  async function monter() {
    racine = document.getElementById("g6racine"); if (!racine) return;
    document.title = "Leonida 100 % · suivi GTA VI";
    if (!document.getElementById("g6css")) { const l = document.createElement("link"); l.id = "g6css"; l.rel = "stylesheet"; l.href = "gta6.css?v=1"; document.head.appendChild(l); }
    try { const v = JSON.parse(localStorage.getItem("bs-gta6-vue") || "{}"); if (v.onglet) etat.onglet = v.onglet; if (v.chap) etat.chap = v.chap; } catch {}
    dessiner(); brancher();
    try {
      if (!D) D = await (chargeEnCours ||= fetch("outils/gta6/donnees.json?v=1").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
      if (!window.BS_PLATEFORME?.joueurId?.() && window.demarrerComptes) { try { await window.demarrerComptes(); } catch {} }
      await chargerProgression();
    } catch (e) { console.error(e); racine.innerHTML = `<div class="g6-charge"><p>Impossible de charger le guide. Vérifie ta connexion puis recharge la page.</p></div>`; return; }
    dessiner();
  }
  // La page est branchée sur le routeur du site (script.js) : #/gta6
  if (typeof PAGES !== "undefined") PAGES.gta6 = () => { setTimeout(monter, 0); return `<section class="g6" id="g6racine" data-teinte style="--c:#ff3e8a" aria-label="Leonida 100 % : suivi GTA VI"></section>`; };
})();
