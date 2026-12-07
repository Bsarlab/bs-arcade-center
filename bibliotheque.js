// BS arcade center : la bibliothèque (page d'accueil)
// Arrivée en volant dans les nuages, puis une bibliothèque : chaque livre ouvre une page ou un jeu.
// Remplace l'accueil classique ; l'en-tête et le menu disparaissent (bibliotheque.css).
(() => {
  "use strict";
  if (typeof PAGES === "undefined") return;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactile = matchMedia("(hover: none)").matches;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.body.classList.add("biblio-active");

  // ---------- Matières, motifs, dorures ----------
  const nuance = (hex, p) => {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v + (p < 0 ? v : 255 - v) * p / 100)));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  };
  const MATIERES = {
    cuir: (c) => `radial-gradient(ellipse at 30% 18%, rgba(255,255,255,.2), transparent 55%), repeating-radial-gradient(circle at 20% 30%, rgba(0,0,0,.07) 0 1px, transparent 1px 3px), linear-gradient(90deg, ${nuance(c, -30)}, ${c} 28%, ${nuance(c, 12)} 52%, ${nuance(c, -35)})`,
    toile: (c) => `repeating-linear-gradient(45deg, rgba(255,255,255,.07) 0 1px, transparent 1px 4px), repeating-linear-gradient(-45deg, rgba(0,0,0,.14) 0 1px, transparent 1px 4px), linear-gradient(90deg, ${nuance(c, -22)}, ${c} 40%, ${nuance(c, -28)})`,
    velours: (c) => `linear-gradient(90deg, ${nuance(c, -50)}, ${nuance(c, 18)} 34%, ${c} 50%, ${nuance(c, 18)} 66%, ${nuance(c, -50)})`,
    marbre: (c) => `radial-gradient(ellipse 80% 40% at 30% 20%, ${nuance(c, 28)}, transparent 60%), radial-gradient(ellipse 60% 30% at 70% 60%, ${nuance(c, -30)}, transparent 60%), radial-gradient(ellipse 90% 26% at 40% 88%, ${nuance(c, 32)}, transparent 60%), linear-gradient(90deg, ${nuance(c, -25)}, ${c} 50%, ${nuance(c, -25)})`,
    lin: (c) => `repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,.12) 0 1px, transparent 1px 2px), linear-gradient(90deg, ${nuance(c, -22)}, ${c} 45%, ${nuance(c, -28)})`,
  };
  const MOTIFS = {
    aucun: "none",
    losanges: "repeating-linear-gradient(45deg, rgba(255,255,255,.45) 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,.45) 0 1px, transparent 1px 12px)",
    points: "radial-gradient(circle, rgba(255,255,255,.7) 1px, transparent 1.7px) 0 0 / 9px 9px",
    rayures: "repeating-linear-gradient(0deg, rgba(255,255,255,.4) 0 2px, transparent 2px 14px)",
    ecailles: "radial-gradient(circle at 50% 0, transparent 6px, rgba(255,255,255,.45) 7px, transparent 8.5px) 0 0 / 14px 10px",
    chevrons: "repeating-linear-gradient(135deg, transparent 0 6px, rgba(255,255,255,.35) 6px 8px), repeating-linear-gradient(45deg, transparent 0 6px, rgba(255,255,255,.2) 6px 8px)",
  };
  const ORS = { or: "#E8C77A", argent: "#DCE1EA", cuivre: "#E9A273", creme: "#F6E7C8" };
  const COULEURS = ["#7a1f2b", "#1f4d3a", "#1f2f5c", "#b7862a", "#4f2350", "#9b4a2c", "#1e6f73", "#2a2629", "#5d6b2e", "#8c2f5a", "#365a8c", "#6e4a2e"];
  const DESIGNS = [
    { m: "cuir", mo: "aucun", or: "or", co: 1 }, { m: "toile", mo: "losanges", or: "creme", co: 0 }, { m: "velours", mo: "aucun", or: "or", co: 1 },
    { m: "marbre", mo: "aucun", or: "argent", co: 0 }, { m: "lin", mo: "rayures", or: "cuivre", co: 1 }, { m: "cuir", mo: "points", or: "or", co: 1 },
    { m: "toile", mo: "ecailles", or: "argent", co: 0 }, { m: "velours", mo: "chevrons", or: "creme", co: 1 },
  ];
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function style(d, couleur, ep, h) {
    return `--ep:${ep}px;--h:${h}px;--matiere:${MATIERES[d.m](couleur)};--motif:${MOTIFS[d.mo]};--or:${ORS[d.or]};--couture:${d.co};--fil:${ORS[d.or]}99;--c-bord:${nuance(couleur, -40)}`;
  }

  // ---------- Petites icônes dorées ----------
  const ICO = {
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 8h3v9a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/></svg>',
    trophee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
    amis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="9" cy="8" r="3.3"/><path d="M3 19c.8-3.3 3.1-5.2 6-5.2s5.2 1.9 6 5.2"/><circle cx="17" cy="9" r="2.5"/><path d="M16.3 14c2.4.3 4 2 4.7 4.6"/></svg>',
    lettre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg>',
    cle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg>',
    plume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-8 1-13 6-14 14l-2 2M6 18c5-.5 9-3 11-8M9 14h5"/></svg>',
    manette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h10a5 5 0 0 1 4.6 7l-.6 1.4a2.4 2.4 0 0 1-4 .5L15.4 15H8.6L7 16.9a2.4 2.4 0 0 1-4-.5L2.4 15A5 5 0 0 1 7 8z"/><path d="M8 10.5v3M6.5 12h3M15.5 11.5h.01M17.5 13h.01"/></svg>',
    vi: '<svg viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="14" fill="currentColor">VI</text></svg>',
  };

  // ---------- Construction d'un livre ----------
  function livre({ href, bouton, titre, sousTitre, couleur, design, ep, h, icone, image, police, taille, penche, data = "" }) {
    const tag = bouton ? "button" : "a";
    const attrs = bouton ? `type="button" ${data}` : `href="${esc(href)}" ${data}`;
    const couv = image
      ? `<img src="${esc(image)}" alt="" loading="lazy" draggable="false">`
      : `<span class="couv-texte">${icone ? ICO[icone] : ""}<span>${esc(titre)}</span>${sousTitre ? `<small>${esc(sousTitre)}</small>` : ""}</span>`;
    return `<${tag} class="livre" ${attrs} style="${style(design, couleur, ep, h)}${police ? `;--police:${police}` : ""}${taille ? `;--taille-titre:${taille}px` : ""}${penche ? `;--penche:${penche}deg` : ""}" aria-label="${esc(titre + (sousTitre ? ", " + sousTitre : ""))}">
      <span class="dessous-ombre"></span>
      <span class="livre-corps">
        <span class="face haut"></span>
        <span class="face couv">${couv}</span>
        <span class="face dos"><span class="bande"></span><span class="titre-dos">${esc(titre)}</span>${icone ? `<span class="embleme">${ICO[icone]}</span>` : `<span class="bande"></span>`}</span>
      </span>
      <span class="info">${esc(titre)}${sousTitre ? `<small>${esc(sousTitre)}</small>` : ""}</span>
    </${tag}>`;
  }

  // ---------- Objets ----------
  const OBJETS = {
    globe: `<span class="objet globe"><svg viewBox="0 0 96 150" width="96" height="150"><defs><radialGradient id="gl" cx=".35" cy=".3"><stop offset="0" stop-color="#9fd0e8"/><stop offset="1" stop-color="#2d6a8a"/></radialGradient></defs><path d="M48 110v22M30 140h36" stroke="#c9a24f" stroke-width="5" stroke-linecap="round"/><path d="M14 58a34 34 0 0 0 58 24" fill="none" stroke="#c9a24f" stroke-width="3"/><g class="terre"><circle cx="48" cy="58" r="30" fill="url(#gl)"/><path d="M30 44c6 2 8 8 16 6s10 6 8 12-10 4-12 10M58 36c4 4 10 2 12 8M36 72c4 2 6 8 2 12" fill="none" stroke="#5a8f3a" stroke-width="5" stroke-linecap="round" opacity=".85"/></g></svg></span>`,
    plante: `<span class="objet plante"><svg viewBox="0 0 90 150" width="90" height="150"><path d="M22 110h46l-6 40H28z" fill="#a0522d"/><path d="M20 104h50v10H20z" fill="#b8693a"/><g fill="#3f7d3a"><path d="M45 104C40 70 20 60 8 62c10 10 24 22 37 42z"/><path d="M45 104c4-40 22-56 38-58-8 14-22 30-38 58z" fill="#4f9446"/><path d="M45 104c-2-30 6-60 0-92 10 20 14 60 0 92z" fill="#5aa852"/><path d="M45 104c-12-20-30-26-40-22 12 4 26 10 40 22z" fill="#356b31"/></g></svg></span>`,
    sablier: `<span class="objet sablier"><svg viewBox="0 0 54 110" width="54" height="110"><rect x="4" y="2" width="46" height="8" rx="3" fill="#8a5a35"/><rect x="4" y="100" width="46" height="8" rx="3" fill="#8a5a35"/><path d="M10 10h34c0 22-14 28-14 44s14 22 14 46H10c0-24 14-30 14-46S10 32 10 10z" fill="rgba(220,235,255,.25)" stroke="#e8c77a" stroke-width="2"/><path d="M15 16h24c-2 12-8 18-12 24-4-6-10-12-12-24z" fill="#e8c77a"/><path d="M14 98c4-14 10-16 13-18 3 2 9 4 13 18z" fill="#e8c77a"/><path class="grain" d="M27 42v40" stroke="#e8c77a" stroke-width="1.5" stroke-dasharray="2 4"/></svg></span>`,
    serre: `<span class="objet serre-livre"><svg viewBox="0 0 34 120" width="34" height="120"><path d="M4 120V40c0-20 26-20 26 0v80z" fill="#c9a24f"/><path d="M4 120V40c0-20 26-20 26 0" fill="none" stroke="#8a6a24" stroke-width="2"/><circle cx="17" cy="44" r="6" fill="#8a6a24"/></svg></span>`,
    pile: (couleurs) => `<span class="objet couche">${couleurs.map((c, i) => `<span style="--c:${c};width:${120 - i * 12}px;margin-left:${i * 4}px"></span>`).join("")}</span>`,
  };

  // ---------- La page ----------
  const aCompte = () => typeof window.BS_PLATEFORME?.actif === "function" ? window.BS_PLATEFORME.actif() : false;
  function etageHaut() {
    const slides = typeof slidesDe === "function" ? slidesDe() : [];
    const derniers = typeof jeuxTries === "function" ? jeuxTries() : [];
    const livres = [
      livre({ bouton: true, data: 'data-actus', titre: "Actualités", sousTitre: slides.length ? `${slides.length} nouvelle${slides.length > 1 ? "s" : ""}` : "", couleur: "#8c1d2c", design: { m: "velours", mo: "aucun", or: "or", co: 1 }, ep: 96, h: 300, icone: "journal", image: derniers[0]?.image ? lien(derniers[0].image) : "", taille: 22, police: "'Bricolage Grotesque', sans-serif" }),
    ];
    if (aCompte()) livres.push(livre({ href: "#/classements", titre: "Classement", sousTitre: "Les meilleurs scores", couleur: "#1f4d3a", design: { m: "cuir", mo: "aucun", or: "or", co: 1 }, ep: 70, h: 276, icone: "trophee" }));
    if (PAGES.amis) livres.push(livre({ href: "#/amis", titre: "Mes amis", sousTitre: "Joueurs et invitations", couleur: "#1f2f5c", design: { m: "toile", mo: "points", or: "argent", co: 0 }, ep: 64, h: 262, icone: "amis" }));
    livres.push(livre({ href: "#/contact", titre: "Contact", sousTitre: "M'écrire, me suivre", couleur: "#b7862a", design: { m: "lin", mo: "rayures", or: "creme", co: 1 }, ep: 58, h: 248, icone: "lettre" }));
    if (typeof aPropos === "function" && aPropos()) livres.push(livre({ href: "#/a-propos", titre: "Mon histoire", couleur: "#4f2350", design: { m: "marbre", mo: "aucun", or: "or", co: 0 }, ep: 54, h: 236, icone: "plume" }));
    if (PAGES.gta6) livres.push(livre({ href: "#/gta6", titre: "GTA6-100%", sousTitre: "Missions, carte, secrets", couleur: "#2a1730", design: { m: "cuir", mo: "chevrons", or: "cuivre", co: 1 }, ep: 66, h: 284, icone: "vi", police: "Georgia, serif", taille: 18 }));
    if (PAGES.compte) livres.push(livre({ href: "#/compte", titre: "Mon compte", sousTitre: "Pseudo, avatar, cadres", couleur: "#365a8c", design: { m: "toile", mo: "ecailles", or: "argent", co: 1 }, ep: 46, h: 214, icone: "cle", taille: 14 }));
    return `<div class="etage"><div class="rayon">${livres.join("")}<span style="width:40px"></span>${OBJETS.globe}${OBJETS.plante}</div><div class="planche"></div><p class="etage-nom">Le coin des nouvelles</p></div>`;
  }
  function etagesJeux() {
    const jeux = typeof jeuxTries === "function" ? jeuxTries() : [];
    if (!jeux.length) return "";
    const nbEtages = Math.max(1, Math.ceil(jeux.length / 5)), parEtage = Math.ceil(jeux.length / nbEtages);
    let html = "";
    for (let e = 0; e < nbEtages; e++) {
      const lot = jeux.slice(e * parEtage, (e + 1) * parEtage);
      const livres = lot.map((j) => {
        const k = hash(j.id), d = DESIGNS[k % DESIGNS.length], c = COULEURS[(k >>> 3) % COULEURS.length];
        let police = "";
        try { if (typeof themeJeu === "function") { themeJeu(j); police = (typeof THEMES_JEU !== "undefined" && THEMES_JEU[j.id]?.famille) || ""; } } catch {}
        return livre({ href: "#/jeu/" + encodeURIComponent(j.id), titre: j.titre, sousTitre: j.genre || "", couleur: c, design: d, ep: 60 + (k % 4) * 6, h: 250 + (k % 5) * 12, image: j.image ? lien(j.image) : "", icone: j.image ? "" : "manette", police, taille: j.titre.length > 20 ? 13 : j.titre.length > 14 ? 15 : 19 });
      });
      const deco = e % 2 === 0
        ? `${OBJETS.serre}${livres.join("")}<span style="width:30px"></span>${OBJETS.sablier}${OBJETS.pile(["#6e4a2e", "#1f2f5c", "#8c2f5a"])}`
        : `${OBJETS.pile(["#1f4d3a", "#b7862a"])}${livres.join("")}<span style="width:20px"></span>${OBJETS.plante}${OBJETS.serre}`;
      html += `<div class="etage"><div class="rayon">${deco}</div><div class="planche"></div><p class="etage-nom">${e === 0 ? "Les jeux" : "Encore des jeux"}</p></div>`;
    }
    return html;
  }
  PAGES.accueil = () => {
    const nom = donnees?.site?.nom || "BS arcade center";
    return `<section class="biblio" aria-label="Bibliothèque de ${esc(nom)}">
      <canvas class="biblio-poussiere" aria-hidden="true"></canvas>
      <div class="biblio-lumiere" aria-hidden="true"></div>
      <header class="biblio-tete"><h1>${esc(nom)}</h1><p>${tactile ? "Touche un livre pour le sortir, touche-le encore pour l'ouvrir." : "Passe sur un livre pour le sortir de l'étagère, clique pour l'ouvrir."}</p></header>
      <div class="meuble">${etageHaut()}${etagesJeux()}</div>
    </section>`;
  };

  // ---------- Poussière dans la lumière ----------
  function poussiere(canvas) {
    if (calme) return;
    const x = canvas.getContext("2d");
    let L, H, grains = [];
    const taille = () => {
      const r = devicePixelRatio || 1; L = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = L * r; canvas.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
      grains = Array.from({ length: Math.min(70, Math.round(L / 18)) }, () => ({ x: L * (.25 + Math.random() * .5), y: Math.random() * H, r: Math.random() * 1.6 + .4, v: Math.random() * .25 + .05, d: Math.random() * 6.28 }));
    };
    taille(); addEventListener("resize", taille);
    const tic = (t) => {
      if (!canvas.isConnected) { removeEventListener("resize", taille); return; }
      x.clearRect(0, 0, L, H);
      for (const g of grains) {
        g.y += g.v; g.x += Math.sin(t / 2000 + g.d) * .15;
        if (g.y > H) { g.y = -4; g.x = L * (.25 + Math.random() * .5); }
        const a = .25 + .35 * Math.sin(t / 900 + g.d) ** 2;
        x.fillStyle = `rgba(255,220,160,${a})`; x.beginPath(); x.arc(g.x, g.y, g.r, 0, 7); x.fill();
      }
      requestAnimationFrame(tic);
    };
    requestAnimationFrame(tic);
  }

  // ---------- Livre ouvert : les actualités ----------
  function ouvrirActus() {
    const cartes = (typeof slidesDe === "function" ? slidesDe() : []);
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

  // ---------- Toucher : un premier appui sort le livre, le second l'ouvre ----------
  document.addEventListener("click", (e) => {
    const l = e.target.closest(".biblio .livre"); if (!l) return;
    if (tactile && !l.classList.contains("sorti")) {
      e.preventDefault(); e.stopPropagation();
      document.querySelectorAll(".livre.sorti").forEach((x) => x.classList.remove("sorti"));
      l.classList.add("sorti"); return;
    }
    if (l.hasAttribute("data-actus")) { e.preventDefault(); ouvrirActus(); }
  }, true);

  // ---------- Intro : vol dans les nuages ----------
  function vol(fin) {
    const v = document.createElement("div");
    v.className = "vol"; v.setAttribute("aria-hidden", "true");
    v.innerHTML = `<canvas></canvas><p class="vol-titre">${esc(donnees?.site?.nom || "BS arcade center")}<small>Bienvenue dans ma bibliothèque de jeux</small></p><button class="vol-passer" type="button">Passer</button>`;
    document.body.appendChild(v);
    const c = v.querySelector("canvas"), x = c.getContext("2d");
    const r = devicePixelRatio || 1, L = innerWidth, H = innerHeight;
    c.width = L * r; c.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
    // Nuages préparés une fois (formes douces)
    const modeles = Array.from({ length: 6 }, () => {
      const o = document.createElement("canvas"); o.width = 320; o.height = 180;
      const g = o.getContext("2d");
      for (let k = 0; k < 14; k++) {
        const cx = 60 + Math.random() * 200, cy = 70 + Math.random() * 60, rr = 30 + Math.random() * 45;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
        gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.6, "rgba(255,250,245,.6)"); gr.addColorStop(1, "rgba(255,245,235,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill();
      }
      return o;
    });
    const nuages = Array.from({ length: 70 }, () => ({ x: (Math.random() - .5) * 2600, y: (Math.random() - .35) * 900, z: Math.random() * 2400 + 100, m: modeles[Math.floor(Math.random() * modeles.length)] }));
    const debut = performance.now(), DUREE = 3600;
    let fini = false;
    const terminer = () => {
      if (fini) return; fini = true;
      v.classList.add("fin"); fin();
      setTimeout(() => v.remove(), 950);
    };
    v.querySelector(".vol-passer").addEventListener("click", terminer);
    const tic = (t) => {
      if (fini) return;
      const p = Math.min(1, (t - debut) / DUREE), vitesse = 14 + 60 * p * p;
      x.clearRect(0, 0, L, H);
      nuages.sort((a, b) => b.z - a.z);
      for (const n of nuages) {
        n.z -= vitesse;
        if (n.z < 20) { n.z = 2400; n.x = (Math.random() - .5) * 2600; n.y = (Math.random() - .35) * 900; }
        const s = 500 / n.z, w = 320 * s * 1.6, h = 180 * s * 1.6;
        x.globalAlpha = Math.min(1, (2400 - n.z) / 600) * Math.min(1, n.z / 140);
        x.drawImage(n.m, L / 2 + n.x * s - w / 2, H * .5 + n.y * s - h / 2, w, h);
      }
      x.globalAlpha = 1;
      // Lignes de vitesse
      x.strokeStyle = `rgba(255,255,255,${.12 + p * .25})`; x.lineWidth = 1.5;
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * 6.283 + t / 3000, r1 = 120 + ((t / 4 + k * 70) % 700), r2 = r1 + 40 + p * 120;
        x.beginPath(); x.moveTo(L / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * .6); x.lineTo(L / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * .6); x.stroke();
      }
      if (p > .82) { x.fillStyle = `rgba(255,240,220,${(p - .82) / .18})`; x.fillRect(0, 0, L, H); }
      if (p >= 1) return terminer();
      requestAnimationFrame(tic);
    };
    requestAnimationFrame(tic);
  }

  // ---------- Branchement sur le site ----------
  function majCorps() {
    const b = document.querySelector("#vue .biblio");
    document.body.classList.toggle("page-biblio", !!b);
    if (b && !b.dataset.pret) {
      b.dataset.pret = "1";
      poussiere(b.querySelector(".biblio-poussiere"));
      const dejaVu = (() => { try { return sessionStorage.getItem("bs-vol"); } catch { return "1"; } })();
      const apercuAdmin = typeof apercu !== "undefined" && apercu;
      if (!dejaVu && !calme && !apercuAdmin) {
        try { sessionStorage.setItem("bs-vol", "1"); } catch {}
        b.style.visibility = "hidden";
        vol(() => { b.style.visibility = ""; b.classList.add("arrivee"); });
      }
    }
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
