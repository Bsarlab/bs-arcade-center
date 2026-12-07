// BS arcade center : la grande bibliothèque (page d'accueil)
// On pousse les portes, on traverse une grande salle de lecture, on arrive devant le meuble :
// chaque livre ouvre une page ou un jeu. Tout tient dans l'écran, sans défilement.
(() => {
  "use strict";
  if (typeof PAGES === "undefined") return;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactile = matchMedia("(hover: none)").matches;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.body.classList.add("biblio-active");
  if (!document.getElementById("polices-biblio")) {
    const l = document.createElement("link"); l.id = "polices-biblio"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Cormorant+Garamond:ital,wght@1,500;1,600&display=swap";
    document.head.appendChild(l);
  }

  // ---------- Couleurs, matières, motifs ----------
  const nuance = (hex, p) => {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v + (p < 0 ? v : 255 - v) * p / 100)));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  };
  const MATIERES = {
    cuir: (c) => `radial-gradient(ellipse at 30% 18%, rgba(255,255,255,.2), transparent 55%), repeating-radial-gradient(circle at 20% 30%, rgba(0,0,0,.07) 0 1px, transparent 1px 3px), linear-gradient(90deg, ${nuance(c, -32)}, ${c} 26%, ${nuance(c, 14)} 50%, ${c} 72%, ${nuance(c, -38)})`,
    toile: (c) => `repeating-linear-gradient(45deg, rgba(255,255,255,.07) 0 1px, transparent 1px 4px), repeating-linear-gradient(-45deg, rgba(0,0,0,.14) 0 1px, transparent 1px 4px), linear-gradient(90deg, ${nuance(c, -24)}, ${c} 40%, ${nuance(c, 6)} 55%, ${nuance(c, -30)})`,
    velours: (c) => `linear-gradient(90deg, ${nuance(c, -52)}, ${nuance(c, 20)} 34%, ${c} 50%, ${nuance(c, 20)} 66%, ${nuance(c, -52)})`,
    marbre: (c) => `radial-gradient(ellipse 80% 40% at 30% 20%, ${nuance(c, 30)}, transparent 60%), radial-gradient(ellipse 60% 30% at 70% 60%, ${nuance(c, -32)}, transparent 60%), radial-gradient(ellipse 90% 26% at 40% 88%, ${nuance(c, 34)}, transparent 60%), linear-gradient(90deg, ${nuance(c, -28)}, ${c} 50%, ${nuance(c, -28)})`,
    lin: (c) => `repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 1px, transparent 1px 2px), linear-gradient(90deg, ${nuance(c, -24)}, ${c} 45%, ${nuance(c, -30)})`,
  };
  const MOTIFS = {
    aucun: "repeating-radial-gradient(circle at 40% 60%, rgba(255,255,255,.06) 0 1px, transparent 1px 4px)",
    losanges: "repeating-linear-gradient(45deg, rgba(255,255,255,.45) 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,.45) 0 1px, transparent 1px 12px)",
    points: "radial-gradient(circle, rgba(255,255,255,.7) 1px, transparent 1.7px) 0 0 / 9px 9px",
    rayures: "repeating-linear-gradient(0deg, rgba(255,255,255,.4) 0 2px, transparent 2px 14px)",
    ecailles: "radial-gradient(circle at 50% 0, transparent 6px, rgba(255,255,255,.45) 7px, transparent 8.5px) 0 0 / 14px 10px",
    chevrons: "repeating-linear-gradient(135deg, transparent 0 6px, rgba(255,255,255,.35) 6px 8px), repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,.2) 6px 8px)",
  };
  const ORS = { or: "#E8C77A", argent: "#DCE1EA", cuivre: "#E9A273", creme: "#F6E7C8" };
  const COULEURS = ["#7a1f2b", "#1f4d3a", "#1f2f5c", "#9a6f1e", "#4f2350", "#9b4a2c", "#1e6f73", "#2a2629", "#5d6b2e", "#8c2f5a", "#365a8c", "#6e4a2e"];
  const DESIGNS = [
    { m: "cuir", mo: "aucun", or: "or", co: 0, p: "#1a1a1a" }, { m: "toile", mo: "losanges", or: "creme", co: 0, p: "" }, { m: "velours", mo: "aucun", or: "or", co: 1, p: "#7a1f2b" },
    { m: "marbre", mo: "aucun", or: "argent", co: 0, p: "#1f2f5c" }, { m: "lin", mo: "rayures", or: "cuivre", co: 1, p: "" }, { m: "cuir", mo: "points", or: "or", co: 1, p: "#1f4d3a" },
    { m: "toile", mo: "ecailles", or: "argent", co: 0, p: "" }, { m: "velours", mo: "chevrons", or: "creme", co: 1, p: "#2a2629" },
  ];
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  const ICO = {
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 8h3v9a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/></svg>',
    trophee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
    amis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="9" cy="8" r="3.3"/><path d="M3 19c.8-3.3 3.1-5.2 6-5.2s5.2 1.9 6 5.2"/><circle cx="17" cy="9" r="2.5"/><path d="M16.3 14c2.4.3 4 2 4.7 4.6"/></svg>',
    lettre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg>',
    cle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg>',
    plume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-8 1-13 6-14 14l-2 2M6 18c5-.5 9-3 11-8M9 14h5"/></svg>',
    vi: '<svg viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="14" fill="currentColor">VI</text></svg>',
    etoile: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.3 6.1L21 9.6l-5.2 4.2L17.6 21 12 17.3 6.4 21l1.8-7.2L3 9.6l6.7-.5z"/></svg>',
  };
  const VOLUTE = '<svg viewBox="0 0 46 46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M44 23H22c-8 0-14-5-14-11 0-5 4-8 8-8 3.5 0 6 2.4 6 5.5S19.6 15 17 15"/><path d="M44 23H22c-8 0-14 5-14 11 0 5 4 8 8 8 3.5 0 6-2.4 6-5.5S19.6 31 17 31"/><circle cx="4" cy="23" r="3" fill="currentColor"/></svg>';

  // ---------- Un livre ----------
  function livre({ href, bouton, data = "", titre, sousTitre, couleur, design, ep, h, icone, image, police, taille }) {
    const tag = bouton ? "button" : "a";
    const attrs = bouton ? `type="button" ${data}` : `href="${esc(href)}" ${data}`;
    const couv = image
      ? `<img src="${esc(image)}" alt="" loading="lazy" draggable="false">`
      : `<span class="couv-texte">${icone ? ICO[icone] : ""}<span>${esc(titre)}</span>${sousTitre ? `<small>${esc(sousTitre)}</small>` : ""}</span>`;
    if (!taille) {
      const dispo = h * .58 - 14, largeur = ep * .7 * .6;
      taille = Math.max(11, Math.min(22, largeur, dispo / (titre.length * .7)));
    }
    const st = `--ep:${Math.round(ep)}px;--h:${Math.round(h)}px;--prof:${Math.round(h * .66)}px;--matiere:${MATIERES[design.m](couleur)};--motif:${MOTIFS[design.mo]};--or:${ORS[design.or]};--couture:${design.co};--fil:${ORS[design.or]}99;--c-bord:${nuance(couleur, -40)}${design.p ? `;--piece:${design.p}` : ""}${police ? `;--police:${police}` : ""}${taille ? `;--taille-titre:${taille}px` : ""}`;
    return `<${tag} class="livre" ${attrs} style="${st}" aria-label="${esc(titre + (sousTitre ? ", " + sousTitre : ""))}">
      <span class="ombre-livre"></span>
      <span class="livre-corps">
        <span class="face haut"></span>
        <span class="face couv">${couv}</span>
        <span class="face dos"><i class="coiffe"></i><i class="nerf n1"></i><i class="nerf n2"></i><span class="piece"><span class="titre-dos">${esc(titre)}</span></span><i class="nerf n3"></i><i class="nerf n4"></i><span class="embleme">${ICO[icone || "etoile"]}</span><i class="coiffe bas"></i></span>
      </span>
      <span class="info">${esc(titre)}${sousTitre ? `<small>${esc(sousTitre)}</small>` : ""}</span>
    </${tag}>`;
  }

  // ---------- Objets ----------
  const OBJETS = {
    globe: `<span class="objet globe"><svg viewBox="0 0 90 140"><defs><radialGradient id="gl" cx=".35" cy=".3"><stop offset="0" stop-color="#b6dcec"/><stop offset="1" stop-color="#2d6a8a"/></radialGradient></defs><path d="M45 100v24M27 132h36" stroke="#c9a24f" stroke-width="5" stroke-linecap="round"/><path d="M13 54a32 32 0 0 0 56 22" fill="none" stroke="#c9a24f" stroke-width="3"/><g class="terre"><circle cx="45" cy="54" r="28" fill="url(#gl)"/><path d="M28 41c6 2 8 8 15 6s10 6 8 11-10 4-12 10M55 33c4 4 9 2 11 8M34 68c4 2 6 8 2 11" fill="none" stroke="#5a8f3a" stroke-width="5" stroke-linecap="round" opacity=".85"/></g></svg></span>`,
    plante: `<span class="objet plante"><svg viewBox="0 0 84 140"><path d="M20 104h44l-6 36H26z" fill="#a0522d"/><path d="M18 98h48v10H18z" fill="#b8693a"/><g><path d="M42 98C37 66 18 56 7 58c9 9 22 21 35 40z" fill="#3f7d3a"/><path d="M42 98c4-37 21-52 36-54-8 13-21 28-36 54z" fill="#4f9446"/><path d="M42 98c-2-28 6-56 0-86 9 19 13 56 0 86z" fill="#5aa852"/><path d="M42 98c-11-19-28-24-37-21 11 4 24 9 37 21z" fill="#356b31"/></g></svg></span>`,
    sablier: `<span class="objet sablier"><svg viewBox="0 0 54 110"><rect x="4" y="2" width="46" height="8" rx="3" fill="#8a5a35"/><rect x="4" y="100" width="46" height="8" rx="3" fill="#8a5a35"/><path d="M10 10h34c0 22-14 28-14 44s14 22 14 46H10c0-24 14-30 14-46S10 32 10 10z" fill="rgba(220,235,255,.25)" stroke="#e8c77a" stroke-width="2"/><path d="M15 16h24c-2 12-8 18-12 24-4-6-10-12-12-24z" fill="#e8c77a"/><path d="M14 98c4-14 10-16 13-18 3 2 9 4 13 18z" fill="#e8c77a"/><path class="grain" d="M27 42v40" stroke="#e8c77a" stroke-width="1.5" stroke-dasharray="2 4"/></svg></span>`,
    bougie: `<span class="objet bougie"><svg viewBox="0 0 40 110"><circle class="halo" cx="20" cy="26" r="18" fill="rgba(255,190,90,.35)"/><path class="flamme" d="M20 14c5 7 6 12 0 20-6-8-5-13 0-20z" fill="#ffd36a"/><path d="M20 22c2 4 2 7 0 11-2-4-2-7 0-11z" fill="#fff6d8"/><rect x="13" y="34" width="14" height="58" rx="3" fill="#f3e6c8"/><path d="M13 44c4 2 3 8 6 8" stroke="#e2d0a8" stroke-width="2" fill="none"/><ellipse cx="20" cy="96" rx="18" ry="6" fill="#c9a24f"/><rect x="6" y="92" width="28" height="6" rx="3" fill="#a9842f"/></svg></span>`,
    serre: `<span class="objet serre-livre"><svg viewBox="0 0 30 112"><path d="M3 112V38c0-18 24-18 24 0v74z" fill="#c9a24f"/><path d="M3 112V38c0-18 24-18 24 0" fill="none" stroke="#8a6a24" stroke-width="2"/><circle cx="15" cy="42" r="6" fill="#8a6a24"/></svg></span>`,
    pile: (couleurs) => `<span class="objet couche">${couleurs.map((c, i) => `<span style="--c:${c};width:${112 - i * 12}px;margin-left:${i * 4}px"></span>`).join("")}</span>`,
  };

  // ---------- Mise en page : tout tient dans l'écran ----------
  const MODES = {
    large: { W0: 1320, H0: 1000, parEtage: 5 },
    haut: { W0: 900, H0: 1560, parEtage: 3 },
  };
  const modeActuel = () => (innerWidth / innerHeight < .95 ? "haut" : "large");
  const aCompte = () => (typeof window.BS_PLATEFORME?.actif === "function" ? window.BS_PLATEFORME.actif() : false);

  function construire(mode) {
    const M = MODES[mode];
    const jeux = typeof jeuxTries === "function" ? jeuxTries() : [];
    const nbJeuxEtages = Math.max(1, Math.ceil(jeux.length / M.parEtage));
    const n = 1 + nbJeuxEtages;
    const hRayon = (M.H0 - 128 - 92) / n - 26;
    const H = (f) => Math.min(hRayon - 18, hRayon * f);
    const slides = typeof slidesDe === "function" ? slidesDe() : [];

    // Étage des nouvelles
    const hauts = [
      livre({ bouton: true, data: "data-actus", titre: "Actualités", sousTitre: slides.length ? `${slides.length} nouvelle${slides.length > 1 ? "s" : ""}` : "", couleur: "#8c1d2c", design: { m: "velours", mo: "aucun", or: "or", co: 1, p: "#2a0c12" }, ep: H(.92) * .5, h: H(.92), icone: "journal", image: jeux[0]?.image ? lien(jeux[0].image) : "" }),
    ];
    if (aCompte()) hauts.push(livre({ href: "#/classements", titre: "Classement", sousTitre: "Les meilleurs scores", couleur: "#1f4d3a", design: { m: "cuir", mo: "aucun", or: "or", co: 0, p: "#7a1f2b" }, ep: H(.84) * .4, h: H(.84), icone: "trophee" }));
    if (PAGES.amis) hauts.push(livre({ href: "#/amis", titre: "Mes amis", sousTitre: "Joueurs et invitations", couleur: "#1f2f5c", design: { m: "toile", mo: "points", or: "argent", co: 0, p: "" }, ep: H(.8) * .38, h: H(.8), icone: "amis" }));
    hauts.push(livre({ href: "#/contact", titre: "Contact", sousTitre: "M'écrire, me suivre", couleur: "#9a6f1e", design: { m: "lin", mo: "rayures", or: "creme", co: 1, p: "#3a2213" }, ep: H(.76) * .4, h: H(.76), icone: "lettre" }));
    if (typeof aPropos === "function" && aPropos()) hauts.push(livre({ href: "#/a-propos", titre: "Mon histoire", couleur: "#4f2350", design: { m: "marbre", mo: "aucun", or: "or", co: 0, p: "#1a1a1a" }, ep: H(.74) * .38, h: H(.74), icone: "plume" }));
    if (PAGES.gta6) hauts.push(livre({ href: "#/gta6", titre: "GTA6-100%", sousTitre: "Missions, carte, secrets", couleur: "#2a1730", design: { m: "cuir", mo: "chevrons", or: "cuivre", co: 1, p: "#8c2f5a" }, ep: H(.86) * .38, h: H(.86), icone: "vi" }));
    if (PAGES.compte) hauts.push(livre({ href: "#/compte", titre: "Mon compte", sousTitre: "Pseudo, avatar, cadres", couleur: "#365a8c", design: { m: "toile", mo: "ecailles", or: "argent", co: 1, p: "" }, ep: H(.68) * .36, h: H(.68), icone: "cle" }));
    const etages = [{ nom: "Le coin des nouvelles", html: `${OBJETS.bougie}${hauts.join("")}<span style="width:34px"></span>${OBJETS.globe}${mode === "large" ? OBJETS.plante : ""}` }];

    // Étages des jeux
    const parEtage = Math.ceil(jeux.length / nbJeuxEtages);
    for (let e = 0; e < nbJeuxEtages; e++) {
      const lot = jeux.slice(e * parEtage, (e + 1) * parEtage);
      const livres = lot.map((j) => {
        const k = hash(j.id), d = DESIGNS[k % DESIGNS.length], c = COULEURS[(k >>> 3) % COULEURS.length];
        let police = "";
        try { if (typeof themeJeu === "function") { themeJeu(j); police = (typeof THEMES_JEU !== "undefined" && THEMES_JEU[j.id]?.famille) || ""; } } catch {}
        const h = H(.74 + (k % 5) * .04);
        return livre({ href: "#/jeu/" + encodeURIComponent(j.id), titre: j.titre, sousTitre: j.genre || "", couleur: c, design: d, ep: h * (.4 + (k % 3) * .035), h, image: j.image ? lien(j.image) : "", icone: "etoile", police });
      });
      const deco = e % 2 === 0
        ? `${OBJETS.serre}${livres.join("")}<span style="width:30px"></span>${OBJETS.sablier}${mode === "large" ? OBJETS.pile(["#6e4a2e", "#1f2f5c", "#8c2f5a"]) : ""}`
        : `${mode === "large" ? OBJETS.pile(["#1f4d3a", "#9a6f1e"]) : ""}${livres.join("")}<span style="width:30px"></span>${OBJETS.plante}`;
      etages.push({ nom: nbJeuxEtages > 1 ? (e === 0 ? "Les jeux" : "Encore des jeux") : "Les jeux", html: deco });
    }

    const nom = donnees?.site?.nom || "BS arcade center";
    return `<div class="meuble" style="--W0:${M.W0}px;--H0:${M.H0}px">
      <div class="couronne"><div class="cartouche"><span class="volute g">${VOLUTE}</span><h1>${esc(nom)}</h1><span class="volute d">${VOLUTE}</span></div></div>
      <div class="corps-meuble">
        <div class="pilastre"></div>
        <div class="etages" style="--n:${n}">${etages.map((e) => `<div class="etage"><div class="rayon"><span class="applique"></span>${e.html}</div><div class="planche"><p class="plaque">${esc(e.nom)}</p></div></div>`).join("")}</div>
        <div class="pilastre"></div>
      </div>
      <div class="socle"><p>${tactile ? "Touche un livre pour le sortir, touche-le encore pour l'ouvrir" : "Effleure un livre pour le sortir de l'étagère, clique pour l'ouvrir"}</p></div>
    </div>
    ${mode === "large" ? `<svg class="echelle" style="left:${M.W0 - 250}px;top:96px;width:170px;height:${M.H0 - 96}px" viewBox="0 0 170 ${M.H0 - 96}" preserveAspectRatio="none" aria-hidden="true">${echelle(M.H0 - 96)}</svg>` : ""}`;
  }
  function echelle(h) {
    let barreaux = "";
    for (let y = 70; y < h - 30; y += 62) { const t = y / h, x1 = 30 + t * 34, x2 = 120 + t * 34; barreaux += `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="9" rx="3" fill="url(#ech-b)"/>`; }
    return `<defs><linearGradient id="ech-m" x1="0" x2="1"><stop offset="0" stop-color="#4b2b14"/><stop offset=".5" stop-color="#9a6a3c"/><stop offset="1" stop-color="#4b2b14"/></linearGradient><linearGradient id="ech-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a0703f"/><stop offset="1" stop-color="#5a341b"/></linearGradient></defs>
      <path d="M8 6h154" stroke="#c9a24f" stroke-width="7" stroke-linecap="round"/>
      <path d="M30 10 L64 ${h - 18}" stroke="url(#ech-m)" stroke-width="14" stroke-linecap="round"/><path d="M120 10 L154 ${h - 18}" stroke="url(#ech-m)" stroke-width="14" stroke-linecap="round"/>
      ${barreaux}
      <path d="M22 4c0 10 16 10 16 0M112 4c0 10 16 10 16 0" fill="none" stroke="#e0bb63" stroke-width="4"/>
      <circle cx="64" cy="${h - 12}" r="9" fill="#2a1a0e" stroke="#c9a24f" stroke-width="3"/><circle cx="154" cy="${h - 12}" r="9" fill="#2a1a0e" stroke="#c9a24f" stroke-width="3"/>`;
  }

  PAGES.accueil = () => {
    const nom = donnees?.site?.nom || "BS arcade center";
    const mode = modeActuel();
    return `<section class="salle" data-mode="${mode}" aria-label="Bibliothèque de ${esc(nom)}">
      <canvas class="salle-fond" aria-hidden="true"></canvas>
      <canvas class="salle-poussiere" aria-hidden="true"></canvas>
      <div class="scene">${construire(mode)}</div>
    </section>`;
  };

  // =========================================================
  // La salle peinte : murs de livres en perspective, plafond à caissons,
  // grande fenêtre, lustres, parquet et tapis. La caméra peut avancer (intro).
  // =========================================================
  function creerSalle(salle) {
    const toile = salle.querySelector(".salle-fond"), x = toile.getContext("2d");
    const scene = salle.querySelector(".scene"), M = MODES[salle.dataset.mode];
    const F = 1400;
    let W, H, s, vx0, vy0, demiL, Yt, Yb, Wr, Yf, Yc, livresMurs = null;
    let d = F, cible = { x: 0, y: 0 }, souris = { x: 0, y: 0 };

    function mesurer() {
      const r = devicePixelRatio || 1; W = innerWidth; H = innerHeight;
      toile.width = W * r; toile.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
      s = salle.dataset.mode === "haut" ? Math.min(W * .96 / M.W0, H * .84 / M.H0) : Math.min(W * .7 / M.W0, H * .74 / M.H0);
      const bas = H * (salle.dataset.mode === "haut" ? .965 : .95), haut = bas - M.H0 * s;
      vx0 = W / 2; vy0 = haut + (bas - haut) * .4;
      demiL = M.W0 * s / 2; Yt = haut - vy0; Yb = bas - vy0;
      Wr = demiL + 40 * s; Yf = Yb + 4; Yc = Yt - (Yb - Yt) * 1.15;
      if (!livresMurs) livresMurs = genererLivres();
    }
    // Livres des murs : générés une fois, à des positions fixes du monde
    function genererLivres() {
      let graine = 7; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
      const teintes = ["#6b1a22", "#1d4232", "#1c2a52", "#7f5d1a", "#43203f", "#7d3c24", "#1b5c60", "#2b2628", "#4d5a26", "#6f2649", "#2f4d78", "#5a3c24", "#3a2a1a", "#8a7a5a"];
      const rangs = [];
      const hRang = (Yf - Yc) / 9;
      for (let r = 0; r < 9; r++) {
        const yBas = Yf - r * hRang - (r === 0 ? 30 : 0), yHaut = yBas - hRang + 16;
        const livres = []; let z = -20;
        while (z > -9000) {
          if (Math.floor(-z / 1100) !== Math.floor(-(z - 60) / 1100)) { z -= 90; continue; }
          const ep = 22 + alea() * 26, hh = (.62 + alea() * .32) * (yBas - yHaut);
          livres.push({ z1: z, z2: z - ep, yH: yBas - hh, yB: yBas, c: teintes[Math.floor(alea() * teintes.length)], or: alea() < .55 });
          z -= ep + (alea() < .06 ? 30 : 1.5);
        }
        rangs.push({ yBas, yHaut, livres });
      }
      return rangs;
    }
    const P = (X, Y, z, vx, vy) => { const k = F / (z + d); return [vx + X * k, vy + Y * k]; };
    function quad(a, b, c, e, fill) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(e[0], e[1]); x.closePath(); x.fillStyle = fill; x.fill(); }

    function peindre() {
      const vx = vx0 + souris.x * 14, vy = vy0 + souris.y * 8;
      const zMin = -(d - 50);
      x.fillStyle = "#120a05"; x.fillRect(0, 0, W, H);

      // Plafond à caissons
      const pc = [P(-Wr, Yc, 0, vx, vy), P(Wr, Yc, 0, vx, vy), P(Wr, Yc, zMin, vx, vy), P(-Wr, Yc, zMin, vx, vy)];
      const gp = x.createLinearGradient(0, 0, 0, Math.max(1, pc[0][1])); gp.addColorStop(0, "#1b0f07"); gp.addColorStop(1, "#3a2312");
      quad(pc[0], pc[1], pc[2], pc[3], gp);
      x.strokeStyle = "rgba(201,162,79,.28)"; x.lineWidth = 2;
      for (const fx of [-.66, -.33, 0, .33, .66]) { const a = P(Wr * fx, Yc, 0, vx, vy), b = P(Wr * fx, Yc, zMin, vx, vy); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      for (let z = 0; z > zMin; z -= 420) { const a = P(-Wr, Yc, z, vx, vy), b = P(Wr, Yc, z, vx, vy); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }

      // Parquet et tapis
      const pf = [P(-Wr, Yf, 0, vx, vy), P(Wr, Yf, 0, vx, vy), P(Wr, Yf, zMin, vx, vy), P(-Wr, Yf, zMin, vx, vy)];
      const gs = x.createLinearGradient(0, pf[0][1], 0, H + 1); gs.addColorStop(0, "#3d2312"); gs.addColorStop(1, "#5a341b");
      quad(pf[0], pf[1], pf[2], pf[3], gs);
      x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 1;
      for (let i = -12; i <= 12; i++) { const a = P(Wr * i / 12, Yf, 0, vx, vy), b = P(Wr * i / 12, Yf, zMin, vx, vy); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      const tl = Wr * .44, tz = -60;
      quad(P(-tl, Yf, tz, vx, vy), P(tl, Yf, tz, vx, vy), P(tl, Yf, zMin, vx, vy), P(-tl, Yf, zMin, vx, vy), "#5e1219");
      x.strokeStyle = "rgba(232,199,122,.55)"; x.lineWidth = 2;
      for (const fx of [.92, .84]) for (const sg of [-1, 1]) { const a = P(sg * tl * fx, Yf, tz, vx, vy), b = P(sg * tl * fx, Yf, zMin, vx, vy); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }

      // Mur du fond : boiseries et grande fenêtre au-dessus du meuble
      const mf = [P(-Wr, Yc, 0, vx, vy), P(Wr, Yc, 0, vx, vy), P(Wr, Yf, 0, vx, vy), P(-Wr, Yf, 0, vx, vy)];
      quad(mf[0], mf[1], mf[2], mf[3], "#2a180b");
      const fenL = Wr * .34, fenB = Yt - (Yt - Yc) * .12, fenH = (Yt - Yc) * .74;
      const [fx0, fy0] = P(-fenL, fenB, 0, vx, vy), [fx1] = P(fenL, fenB, 0, vx, vy), [, fyH] = P(0, fenB - fenH, 0, vx, vy);
      const rayon = (fx1 - fx0) / 2, cxF = (fx0 + fx1) / 2;
      x.save(); x.beginPath(); x.moveTo(fx0, fy0); x.lineTo(fx0, fyH + rayon); x.arc(cxF, fyH + rayon, rayon, Math.PI, 0); x.lineTo(fx1, fy0); x.closePath();
      const gw = x.createLinearGradient(0, fyH, 0, fy0 + 1); gw.addColorStop(0, "#9cc4f0"); gw.addColorStop(.6, "#f6d9a8"); gw.addColorStop(1, "#f0b878");
      x.fillStyle = gw; x.fill(); x.clip();
      x.strokeStyle = "#2a180b"; x.lineWidth = Math.max(2, rayon * .05);
      for (let i = 1; i < 4; i++) { const xx = fx0 + (fx1 - fx0) * i / 4; x.beginPath(); x.moveTo(xx, fyH); x.lineTo(xx, fy0); x.stroke(); }
      for (let i = 1; i < 5; i++) { const yy = fyH + rayon + (fy0 - fyH - rayon) * i / 5; x.beginPath(); x.moveTo(fx0, yy); x.lineTo(fx1, yy); x.stroke(); }
      x.beginPath(); x.arc(cxF, fyH + rayon, rayon * .55, Math.PI, 0); x.stroke();
      x.restore();
      x.strokeStyle = "#8a6a24"; x.lineWidth = Math.max(2, rayon * .06); x.beginPath(); x.moveTo(fx0, fy0); x.lineTo(fx0, fyH + rayon); x.arc(cxF, fyH + rayon, rayon, Math.PI, 0); x.lineTo(fx1, fy0); x.stroke();

      // Murs de côté couverts de livres
      for (const cote of [-1, 1]) {
        const X = cote * Wr;
        const m = [P(X, Yc, 0, vx, vy), P(X, Yf, 0, vx, vy), P(X, Yf, zMin, vx, vy), P(X, Yc, zMin, vx, vy)];
        quad(m[0], m[1], m[2], m[3], "#1e1108");
        for (const rang of livresMurs) {
          quad(P(X, rang.yHaut, 0, vx, vy), P(X, rang.yBas, 0, vx, vy), P(X, rang.yBas, zMin, vx, vy), P(X, rang.yHaut, zMin, vx, vy), "#140b05");
          for (const l of rang.livres) {
            if (l.z2 < zMin) break;
            const a = P(X, l.yH, l.z1, vx, vy), b = P(X, l.yB, l.z1, vx, vy), c = P(X, l.yB, l.z2, vx, vy), e = P(X, l.yH, l.z2, vx, vy);
            if (Math.abs(a[0] - e[0]) < .5) continue;
            quad(a, b, c, e, l.c);
            if (l.or && Math.abs(a[0] - e[0]) > 4) {
              x.strokeStyle = "rgba(232,199,122,.6)"; x.lineWidth = 1;
              for (const t of [.1, .16, .84, .9]) { const p1 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p2 = [e[0] + (c[0] - e[0]) * t, e[1] + (c[1] - e[1]) * t]; x.beginPath(); x.moveTo(p1[0], p1[1]); x.lineTo(p2[0], p2[1]); x.stroke(); }
            }
          }
          quad(P(X, rang.yBas, 0, vx, vy), P(X, rang.yBas + 14, 0, vx, vy), P(X, rang.yBas + 14, zMin, vx, vy), P(X, rang.yBas, zMin, vx, vy), "#6b4226");
        }
        for (let z = -1100; z > zMin; z -= 1100) quad(P(X, Yc, z + 4, vx, vy), P(X, Yf, z + 4, vx, vy), P(X, Yf, z - 86, vx, vy), P(X, Yc, z - 86, vx, vy), "#5a341b");
        const xBord = P(X, 0, 0, vx, vy)[0];
        const g = x.createLinearGradient(cote < 0 ? 0 : W, 0, xBord, 0);
        g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.beginPath(); x.moveTo(m[0][0], m[0][1]); x.lineTo(m[1][0], m[1][1]); x.lineTo(m[2][0], m[2][1]); x.lineTo(m[3][0], m[3][1]); x.closePath(); x.fill();
      }

      // Lustres suspendus au plafond
      for (let z = -700; z > zMin + 200; z -= 1500) {
        const [cx, cy] = P(0, Yc + (Yt - Yc) * .55, z, vx, vy), [, ch] = P(0, Yc, z, vx, vy), k = F / (z + d);
        x.strokeStyle = "rgba(201,162,79,.7)"; x.lineWidth = Math.max(1, 3 * k); x.beginPath(); x.moveTo(cx, ch); x.lineTo(cx, cy); x.stroke();
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, 260 * k);
        g.addColorStop(0, "rgba(255,214,140,.55)"); g.addColorStop(1, "rgba(255,214,140,0)");
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 260 * k, 0, 7); x.fill();
        x.strokeStyle = "#c9a24f"; x.lineWidth = Math.max(1, 5 * k); x.beginPath(); x.ellipse(cx, cy, 90 * k, 22 * k, 0, 0, 7); x.stroke();
        x.fillStyle = "#fff1c4";
        for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; x.beginPath(); x.arc(cx + Math.cos(an) * 90 * k, cy + Math.sin(an) * 22 * k - 10 * k, Math.max(1, 6 * k), 0, 7); x.fill(); }
      }

      // Rayons de la fenêtre et lumière chaude sur le meuble
      x.save(); x.globalCompositeOperation = "lighter";
      const gr = x.createLinearGradient(0, fyH, 0, H + 1); gr.addColorStop(0, "rgba(255,220,160,.16)"); gr.addColorStop(1, "rgba(255,220,160,0)");
      x.fillStyle = gr; x.beginPath(); x.moveTo(fx0, fyH + rayon); x.lineTo(fx1, fyH + rayon); x.lineTo(fx1 + (fx1 - fx0) * .9, H); x.lineTo(fx0 - (fx1 - fx0) * .9, H); x.closePath(); x.fill();
      const gl = x.createRadialGradient(vx, vy, 0, vx, vy, Math.max(W, H) * .6); gl.addColorStop(0, "rgba(255,190,110,.12)"); gl.addColorStop(1, "rgba(255,190,110,0)");
      x.fillStyle = gl; x.fillRect(0, 0, W, H);
      x.restore();
      const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)");
      x.fillStyle = vg; x.fillRect(0, 0, W, H);

      // Le meuble, à la bonne taille pour la position de la caméra
      const k = F / d;
      scene.style.transform = `translate(${vx - demiL * k}px, ${vy + Yt * k}px) scale(${s * k})`;
    }

    let enCours = null;
    function animer(de, a, duree, fin) {
      cancelAnimationFrame(enCours);
      const t0 = performance.now();
      const pas = (t) => {
        if (!salle.isConnected) return;
        const p = Math.min(1, (t - t0) / duree), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        d = de + (a - de) * e; peindre();
        if (p < 1) enCours = requestAnimationFrame(pas); else fin?.();
      };
      enCours = requestAnimationFrame(pas);
    }
    // La caméra suit doucement la souris
    let suit = null;
    const bouger = (ev) => {
      if (!salle.isConnected) return removeEventListener("pointermove", bouger);
      cible = { x: ev.clientX / innerWidth * 2 - 1, y: ev.clientY / innerHeight * 2 - 1 };
      if (!suit) suit = requestAnimationFrame(function lisse() {
        souris.x += (cible.x - souris.x) * .08; souris.y += (cible.y - souris.y) * .08; peindre();
        suit = Math.abs(cible.x - souris.x) + Math.abs(cible.y - souris.y) > .002 && salle.isConnected ? requestAnimationFrame(lisse) : null;
      });
    };
    if (!calme && !tactile) addEventListener("pointermove", bouger, { passive: true });
    const redim = () => {
      if (!salle.isConnected) return removeEventListener("resize", redim);
      if (modeActuel() !== salle.dataset.mode) { const v = document.getElementById("vue"); if (v) v.innerHTML = PAGES.accueil(); return; }
      livresMurs = null; mesurer(); peindre();
    };
    addEventListener("resize", redim);
    mesurer();
    return {
      entrer: (de, duree, fin) => { d = de; peindre(); if (duree > 1) animer(de, F, duree, fin); },
      placer: () => { cancelAnimationFrame(enCours); d = F; peindre(); },
    };
  }

  // ---------- Poussière dans la lumière ----------
  function poussiere(canvas) {
    if (calme) return;
    const x = canvas.getContext("2d");
    let L, H, grains = [];
    const taille = () => {
      const r = devicePixelRatio || 1; L = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = L * r; canvas.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
      grains = Array.from({ length: Math.min(80, Math.round(L / 16)) }, () => ({ x: L * (.2 + Math.random() * .6), y: Math.random() * H, r: Math.random() * 1.6 + .4, v: Math.random() * .22 + .04, d: Math.random() * 6.28 }));
    };
    taille(); addEventListener("resize", taille);
    const tic = (t) => {
      if (!canvas.isConnected) { removeEventListener("resize", taille); return; }
      x.clearRect(0, 0, L, H);
      for (const g of grains) {
        g.y += g.v; g.x += Math.sin(t / 2000 + g.d) * .15;
        if (g.y > H) { g.y = -4; g.x = L * (.2 + Math.random() * .6); }
        x.fillStyle = `rgba(255,220,160,${.2 + .35 * Math.sin(t / 900 + g.d) ** 2})`; x.beginPath(); x.arc(g.x, g.y, g.r, 0, 7); x.fill();
      }
      requestAnimationFrame(tic);
    };
    requestAnimationFrame(tic);
  }

  // ---------- Livre ouvert : les actualités ----------
  function ouvrirActus() {
    const cartes = typeof slidesDe === "function" ? slidesDe() : [];
    if (!cartes.length) return;
    let i = 0, minuterie = null;
    const o = document.createElement("div");
    o.className = "livre-ouvert";
    o.innerHTML = `<div class="lo-pages" role="dialog" aria-modal="true" aria-label="Actualités">
      <div class="lo-fond" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="lo-tete"><h2>Actualités</h2><button class="lo-fermer" type="button" aria-label="Fermer le livre">×</button></div>
      <div class="lo-scene"><div class="lo-piste">${cartes.map((c) => `<div class="lo-carte">${c}</div>`).join("")}</div></div>
      <div class="lo-pied">${cartes.length > 1 ? `<button class="lo-fleche" type="button" data-pas="-1" aria-label="Précédente">‹</button><div class="lo-points">${cartes.map((_, n) => `<button type="button" data-aller="${n}" aria-label="Actualité ${n + 1}"></button>`).join("")}</div><button class="lo-fleche" type="button" data-pas="1" aria-label="Suivante">›</button>` : ""}</div>
    </div>`;
    document.body.appendChild(o);
    const piste = o.querySelector(".lo-piste");
    const aller = (n) => {
      i = (n + cartes.length) % cartes.length;
      piste.style.transform = `translateX(${-i * 100}%)`;
      o.querySelectorAll(".lo-points button").forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
      o.querySelectorAll(".lo-carte").forEach((c, k) => { c.inert = k !== i; if (k === i) c.querySelectorAll(".carte-media, .carte-corps > *").forEach((m) => { m.style.animation = "none"; void m.offsetWidth; m.style.animation = ""; }); });
    };
    const relancer = () => { clearInterval(minuterie); if (!calme && cartes.length > 1) minuterie = setInterval(() => aller(i + 1), 7000); };
    const fermer = () => { clearInterval(minuterie); removeEventListener("keydown", clavier); o.remove(); document.querySelector("[data-actus]")?.focus(); };
    const clavier = (e) => { if (e.key === "Escape") fermer(); if (e.key === "ArrowRight") { aller(i + 1); relancer(); } if (e.key === "ArrowLeft") { aller(i - 1); relancer(); } };
    o.addEventListener("click", (e) => {
      if (e.target === o || e.target.closest(".lo-fermer")) return fermer();
      const p = e.target.closest("[data-pas]"); if (p) { aller(i + Number(p.dataset.pas)); relancer(); return; }
      const a = e.target.closest("[data-aller]"); if (a) { aller(Number(a.dataset.aller)); relancer(); return; }
      if (e.target.closest("a, [data-jouer]")) setTimeout(fermer, 0);
    });
    addEventListener("keydown", clavier);
    aller(0); relancer();
    o.querySelector(".lo-fermer").focus();
  }

  // Toucher : un premier appui sort le livre, le second l'ouvre
  document.addEventListener("click", (e) => {
    const l = e.target.closest(".salle .livre"); if (!l) return;
    if (tactile && !l.classList.contains("sorti")) {
      e.preventDefault(); e.stopPropagation();
      document.querySelectorAll(".livre.sorti").forEach((x) => x.classList.remove("sorti"));
      l.classList.add("sorti"); return;
    }
    if (l.hasAttribute("data-actus")) { e.preventDefault(); ouvrirActus(); }
  }, true);

  // ---------- Intro : on pousse les portes et on traverse la salle ----------
  function portes(cam) {
    const nom = donnees?.site?.nom || "BS arcade center";
    const p = document.createElement("div");
    p.className = "portes"; p.setAttribute("aria-hidden", "true");
    p.innerHTML = `<div class="encadrement"><div class="fronton">${esc(nom)}</div><div class="ouverture"><div class="battant g"><span class="poignee"></span></div><div class="battant d"><span class="poignee"></span></div><span class="fente"></span></div></div>
      <p class="portes-texte">Entre, la bibliothèque t'attend</p><button class="portes-passer" type="button">Passer</button>`;
    document.body.appendChild(p);
    cam.entrer(8000, 0); // caméra au fond de la salle, prête à avancer
    const minuteries = [];
    let fini = false;
    const terminer = (sauter) => {
      if (fini) return; fini = true;
      minuteries.forEach(clearTimeout);
      if (sauter) cam.placer();
      p.classList.add("fin"); setTimeout(() => p.remove(), 950);
    };
    p.querySelector(".portes-passer").addEventListener("click", () => terminer(true));
    minuteries.push(setTimeout(() => p.classList.add("ouvre"), 900));
    minuteries.push(setTimeout(() => { p.classList.add("entre"); cam.entrer(8000, 3000); }, 2100));
    minuteries.push(setTimeout(() => terminer(false), 2700));
  }

  // ---------- Branchement sur le site ----------
  function majCorps() {
    const salle = document.querySelector("#vue .salle");
    document.body.classList.toggle("page-biblio", !!salle);
    document.documentElement.classList.toggle("page-biblio", !!salle);
    if (!salle || salle.dataset.pret) return;
    salle.dataset.pret = "1";
    scrollTo(0, 0);
    const cam = creerSalle(salle);
    poussiere(salle.querySelector(".salle-poussiere"));
    const dejaVu = (() => { try { return sessionStorage.getItem("bs-entree"); } catch { return "1"; } })();
    const apercuAdmin = typeof apercu !== "undefined" && apercu;
    if (!dejaVu && !calme && !apercuAdmin) {
      try { sessionStorage.setItem("bs-entree", "1"); } catch {}
      portes(cam);
    } else if (!calme) cam.entrer(2300, 1100); // petit pas en avant
    else cam.placer();
  }
  const vue = document.getElementById("vue");
  if (vue) new MutationObserver(majCorps).observe(vue, { childList: true });
  majCorps();

  // Bouton pour revenir à la bibliothèque depuis les autres pages
  const retour = document.createElement("a");
  retour.className = "retour-biblio"; retour.href = "#/";
  retour.innerHTML = `<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="5" width="5" height="17" rx="1" fill="#c0392b"/><rect x="9" y="3" width="6" height="19" rx="1" fill="#2e6b4f"/><rect x="16" y="6" width="4.5" height="16" rx="1" fill="#e8c77a" transform="rotate(8 18 14)"/><path d="M2 23h22" stroke="#e8c77a" stroke-width="1.6" stroke-linecap="round"/></svg>Bibliothèque`;
  document.body.appendChild(retour);
})();
