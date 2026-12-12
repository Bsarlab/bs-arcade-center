// =========================================================
// BS arcade center : le site, page par page
// Le contenu vient de site.json (modifié depuis admin.html).
// Pages : #/  ·  #/jeux  ·  #/jeu/<id>  ·  #/classements  ·  #/joueur/<id>  ·  #/a-propos  ·  #/contact  ·  #/compte
// =========================================================

const $ = (id) => document.getElementById(id);
const apercu = new URLSearchParams(location.search).has("apercu");
// Ouvert depuis la galaxie : « jeu » = le jeu seul en plein écran, « panneau » = le contenu seul dans le volet de droite
const immersion = new URLSearchParams(location.search).get("mode") || "";
if (immersion) document.documentElement.dataset.mode = immersion;
// « #/outil/reglages » ou « #/outil/objectifs » : seulement la fenêtre de l'outil, dans le volet de la galaxie
const outilPanneau = immersion === "panneau" ? (location.hash.match(/^#\/outil\/(\w+)/) || [])[1] : "";
if (outilPanneau) document.documentElement.dataset.outil = outilPanneau;
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
let donnees = null;
let fichiersApercu = {}; // fichiers pas encore publiés, montrés dans l'aperçu de l'admin
let pageActuelle = "";

// ---------- Outils ----------
const echapper = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lien = (chemin) => fichiersApercu[chemin] || chemin;
const initiales = (t) => String(t).trim().split(/\s+/).slice(0, 2).map((m) => m[0] || "").join("").toUpperCase() || "?";
const lienSur = (u) => { try { const x = new URL(String(u).trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
const paragraphes = (t) => String(t || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${echapper(p).replace(/\n/g, "<br>")}</p>`).join("");
const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

const I = {
  de: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
  lune: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
  soleil: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  jouer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="rempli" d="M7 4v16l13-8z"/></svg>',
  coeur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5c-2.3 4.6-9.3 9-9.3 9z"/></svg>',
  externe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  droite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  gauche: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  chevG: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18 9 12l6-6"/></svg>',
  chevD: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  lien: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  page: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  cadenas: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  coche: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  copie: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  souris: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/></svg>',
  ecran: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  utilisateur: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  euro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6.5A7 7 0 1 0 18 17.5M4 10h10M4 14h10"/></svg>',
  photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/></svg>',
  amis: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.9 5 4.9"/></svg>',
  solo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5.5 20c.8-3.8 3.4-5.8 6.5-5.8s5.7 2 6.5 5.8"/></svg>',
  trophee: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
  installer: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7v7M9 11l3 3 3-3M10 18.5h4"/></svg>',
  cadeau: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>',
};

// Illustrations dessinées (illustrations.js), masquables dans Mise en page
const dessin = (nom, cls = "") => (option("illustrations") && window.ILLUS?.[nom] ? `<div class="dessin ${cls}">${window.ILLUS[nom]}</div>` : "");

// ---------- Jeux : dates, couleurs ----------
// Date d'ajout : l'identifiant créé par l'admin la contient
const dateJeu = (j) => parseInt(String(j.id).slice(1), 36) || 0;
const aUneDate = (j) => dateJeu(j) > 1.6e12;
const estNouveau = (j) => aUneDate(j) && Date.now() - dateJeu(j) < 30 * 864e5;
const formatDate = (j, opts = { day: "numeric", month: "long", year: "numeric" }) => (aUneDate(j) ? new Date(dateJeu(j)).toLocaleDateString("fr-FR", opts) : "");
const jeuxTries = () => [...(donnees?.jeux || [])].sort((a, b) => dateJeu(b) - dateJeu(a));
const trouverJeu = (id) => (donnees?.jeux || []).find((j) => j.id === id);

// Chaque jeu prend la couleur de sa jaquette (calculée dans le navigateur)
const couleurs = new Map();
function teinteDe(texte) { let h = 0; for (const c of String(texte)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
const couleurJeu = (j) => couleurs.get(j.id) || `hsl(${teinteDe(j.titre)} 70% 58%)`;
function calculerCouleur(j) {
  if (!j.image || couleurs.has(j.id)) return;
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 24;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data;
      // On garde la teinte vive la plus présente (pas une moyenne, qui donne du beige)
      const bacs = new Array(24).fill(0), sommes = new Array(24).fill(0);
      for (let i = 0; i < d.length; i += 4) {
        const [h, s, l] = rgbEnTsl(d[i], d[i + 1], d[i + 2]);
        if (s < .25 || l < .15 || l > .9) continue;
        const k = Math.floor(h / 15) % 24, poids = s * (1 - Math.abs(l - .5) * 1.6);
        bacs[k] += poids; sommes[k] += h * poids;
      }
      const meilleur = bacs.indexOf(Math.max(...bacs));
      const teinte = bacs[meilleur] > 0 ? sommes[meilleur] / bacs[meilleur] : teinteDe(j.titre);
      couleurs.set(j.id, `hsl(${Math.round(teinte)} 72% 58%)`);
      document.querySelectorAll(`[data-couleur="${CSS.escape(j.id)}"]`).forEach((el) => el.style.setProperty("--c", couleurs.get(j.id)));
    } catch {}
  };
  img.src = lien(j.image);
}
function rgbEnTsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
const attrCouleur = (j) => `data-couleur="${echapper(j.id)}" style="--c:${couleurJeu(j)}"`;
const imageJeu = (j) => j.image
  ? `<img src="${echapper(lien(j.image))}" alt="" loading="lazy" draggable="false">`
  : `<span class="sans-image">${echapper(initiales(j.titre))}</span>`;

// ---------- Réseaux (blocs « Liens » de l'admin) ----------
const NOMS_SITES = { instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", youtu: "YouTube", tiktok: "TikTok", twitter: "X", x: "X", discord: "Discord", twitch: "Twitch", facebook: "Facebook", github: "GitHub", itch: "itch.io", snapchat: "Snapchat" };
function nomDuSite(u) {
  const morceaux = new URL(u).hostname.replace(/^www\./, "").split(".");
  const cle = morceaux.find((m) => NOMS_SITES[m]);
  return cle ? NOMS_SITES[cle] : majuscule(morceaux[0]);
}
function liensDe(texte) {
  return String(texte || "").split("\n").map((l) => {
    let [nom, url] = l.split("|").map((s) => (s || "").trim());
    if (!url && lienSur(nom)) { url = nom; nom = nomDuSite(nom); }
    return { nom, url: lienSur(url) };
  }).filter((x) => x.nom && x.url);
}
// Réseaux : ceux de l'onglet Contact, sinon ceux des blocs « Liens »
const reseaux = () => (donnees.contact?.reseaux?.trim() ? liensDe(donnees.contact.reseaux) : (donnees.blocs || []).filter((b) => b.type === "liens").flatMap((b) => liensDe(b.liens)));
const emailSur = (e) => (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(String(e || "").trim()) ? String(e).trim() : "");
const telLien = (t) => { const n = String(t || "").replace(/[^\d+]/g, ""); return n.length >= 6 ? (n.startsWith("0") ? "+33" + n.slice(1) : n) : ""; };
const adresseCourte = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); } catch { return u; } };
const pastilleReseau = (l) => `<a class="pastille-reseau" href="${echapper(l.url)}" target="_blank" rel="noopener">${echapper(l.nom)}${I.externe}</a>`;

// ---------- Apparence ----------
const POLICES = {
  "Manrope": "Manrope:wght@400;500;600;700;800", "Inter Tight": "Inter+Tight:wght@500;600;700;800", "Plus Jakarta Sans": "Plus+Jakarta+Sans:wght@400;500;600;700;800",
  "Outfit": "Outfit:wght@400;500;600;700;800", "Sora": "Sora:wght@400;500;600;700;800", "Fraunces": "Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700;9..144,800",
  "Bricolage Grotesque": "Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800",
  "Instrument Serif": "Instrument+Serif:ital@0;1", "DM Serif Display": "DM+Serif+Display", "Syne": "Syne:wght@500;600;700;800",
  "Familjen Grotesk": "Familjen+Grotesk:wght@500;600;700", "Unbounded": "Unbounded:wght@500;600;700",
  "Geist": "Geist:wght@400;500;600;700", "Inter": "Inter:wght@400;500;600;700", "DM Sans": "DM+Sans:wght@400;500;600;700", "Figtree": "Figtree:wght@400;500;600;700",
};
// Réglages par défaut du design « Pierre » (modifiables dans l'admin, onglet Apparence)
const DEFAUT = {
  v: 4, teinte: "#8C7963", mode: "clair", titres: "Bricolage Grotesque", corps: "Manrope", poidsTitres: 800, tailleTitres: 100,
  arrondi: 22, ombre: "douce", densite: "normale",
  effets: { apparition: "douce", survol: "zoom", transition: "fondu", halo: true, parallaxe: true, progression: true, compteurs: true, grain: false, logosCouleur: false },
};
let reglages = DEFAUT;
function hexVersHsl(hex) {
  const m = String(hex || "").match(/^#?([0-9a-f]{6})$/i);
  const [r, g, b] = (m ? m[1] : "8C7963").match(/../g).map((x) => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, s * 100];
}
// Tous les tons du site à partir d'une seule couleur
function tonsDe(teinte, sombre) {
  const [h, s] = hexVersHsl(teinte);
  const c = (k, max) => Math.min(s * k, max);
  const t = (sat, l) => `hsl(${h.toFixed(1)} ${sat.toFixed(1)}% ${l}%)`;
  return sombre ? {
    fond: t(c(1.2, 20), 8), carte: t(c(1.2, 18), 12), surface: t(c(1.2, 18), 16), clair: t(c(1.2, 18), 24), trait: t(c(1.2, 16), 19),
    moyen: t(c(1, 45), 60), principal: t(c(1.3, 50), 80), fonce: t(c(1.2, 20), 14), encre: t(c(.8, 20), 94), doux: t(c(.8, 16), 72), pale: t(c(.6, 12), 56),
    "sur-principal": t(c(1.2, 30), 10), "sur-fonce": t(c(.8, 20), 94),
  } : {
    fond: t(c(1.7, 30), 95.5), carte: t(c(1, 25), 99.5), surface: t(c(1.7, 32), 90), clair: t(c(1.4, 34), 81), trait: t(c(1.4, 30), 86.5),
    moyen: t(c(1, 60), 46), principal: t(c(1.5, 62), 28), fonce: t(c(1.4, 40), 13), encre: t(c(1.3, 40), 10), doux: t(c(.9, 25), 35), pale: t(c(.7, 18), 50),
    "sur-principal": t(c(1.7, 30), 96), "sur-fonce": t(c(1.5, 30), 94),
  };
}
function appliquerApparence(a = {}) {
  // Avant ce design (v4), on repart des réglages « Pierre »
  const v = a.v >= 4 ? { ...DEFAUT, ...a, effets: { ...DEFAUT.effets, ...(a.effets || {}) } } : { ...DEFAUT, css: a.css };
  reglages = v;
  const choix = themeVisiteur();
  const h = document.documentElement, r = h.style, sombre = choix && choix !== "auto" ? choix === "sombre" : choix === "auto" ? matchMedia("(prefers-color-scheme: dark)").matches : v.mode === "sombre" || (v.mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const tons = tonsDe(v.teinte, sombre);
  Object.entries(tons).forEach(([k, val]) => r.setProperty("--" + k, val));
  r.setProperty("--r", Math.max(0, Math.min(40, Number(v.arrondi) || 0)) + "px");
  r.setProperty("--esp", { compacte: .72, normale: 1, aeree: 1.3 }[v.densite] || 1);
  r.setProperty("--echelle-titres", (Number(v.tailleTitres) || 100) / 100);
  r.setProperty("--poids-titres", v.poidsTitres || 800);
  const titres = POLICES[v.titres] ? v.titres : DEFAUT.titres, corps = POLICES[v.corps] ? v.corps : DEFAUT.corps;
  r.setProperty("--f-titres", `"${titres}", system-ui, sans-serif`);
  r.setProperty("--f-corps", `"${corps}", system-ui, -apple-system, sans-serif`);
  $("polices").href = "https://fonts.googleapis.com/css2?" + [...new Set([titres, corps])].map((p) => "family=" + POLICES[p]).join("&") + "&display=swap";
  document.querySelector('meta[name="theme-color"]').content = tons.fond;
  if (window.FAVICON_BS && $("favicon") && !(donnees?.site?.logoStyle === "image" && donnees.site.logo)) $("favicon").href = "data:image/svg+xml," + encodeURIComponent(window.FAVICON_BS(tons));
  h.classList.toggle("theme-sombre", sombre);
  // Classes d'effets (lues par le CSS)
  const e = v.effets, classes = h.className.split(/\s+/).filter((x) => x && !/^(anim|survol|trans|ombre)-|^effet-|^logos-couleur$/.test(x));
  classes.push("anim-" + e.apparition, "survol-" + e.survol, "trans-" + e.transition, "ombre-" + v.ombre);
  if (e.halo) classes.push("effet-halo");
  if (e.grain) classes.push("effet-grain");
  if (e.logosCouleur) classes.push("logos-couleur");
  h.className = classes.join(" ");
  const bt = $("btnTheme");
  if (bt) { bt.innerHTML = sombre ? I.soleil : I.lune; bt.setAttribute("aria-label", sombre ? "Passer en mode clair" : "Passer en mode sombre"); bt.title = bt.getAttribute("aria-label"); }
}
// Bouton lune / soleil : le choix du visiteur est retenu sur son appareil
function themeVisiteur() { if (immersion) return "sombre"; try { return localStorage.getItem("bs-theme") || ""; } catch { return ""; } }
function basculerTheme() {
  const sombre = !document.documentElement.classList.contains("theme-sombre");
  try { localStorage.setItem("bs-theme", sombre ? "sombre" : "clair"); } catch {}
  const faire = () => appliquerApparence(donnees?.apparence || {});
  if (mouvementReduit) { faire(); return; }
  // « Coup de caméra » : la caméra file sur le côté, change de monde, puis revient (sens alterné à chaque fois)
  const h = document.documentElement, sens = sombre ? 1 : -1;
  h.style.setProperty("--sens", sens);
  window.BS_SALLE?.fouet?.(sens);
  const flash = document.createElement("div");
  flash.className = "flash-camera"; flash.setAttribute("aria-hidden", "true");
  flash.innerHTML = `<i></i><i></i><i></i><i></i><b>CAM ${sombre ? "2 · NUIT" : "1 · JOUR"}</b>`;
  if (document.startViewTransition) {
    h.classList.add("vt-theme");
    const vt = document.startViewTransition(() => { faire(); document.body.appendChild(flash); });
    vt.finished.finally(() => { h.classList.remove("vt-theme"); flash.remove(); });
  } else {
    flash.classList.add("seul"); document.body.appendChild(flash); setTimeout(() => flash.remove(), 1100);
    setTimeout(faire, 280);
  }
}
// Mode automatique : le site change de thème quand l'appareil passe en sombre ou en clair
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if ((reglages.mode === "auto" || themeVisiteur() === "auto") && donnees) appliquerApparence(donnees.apparence); });
// Dernière visite : retenue pour montrer ce qui est nouveau depuis (une fois par session)
const derniereVisite = (() => {
  try {
    let v = sessionStorage.getItem("bs-visite-precedente");
    if (v === null) { v = localStorage.getItem("bs-derniere-visite") || ""; sessionStorage.setItem("bs-visite-precedente", v); }
    localStorage.setItem("bs-derniere-visite", String(Date.now()));
    return Number(v) || 0;
  } catch { return 0; }
})();
const nouveauPourToi = (j) => derniereVisite > 0 && aUneDate(j) && dateJeu(j) > derniereVisite && !estNouveau(j);
const effet = (cle) => !mouvementReduit && !!reglages.effets?.[cle];

// =========================================================
// Morceaux réutilisés
// =========================================================
function carteJeu(j, { grande = false } = {}) {
  const fav = favoris.has(j.id);
  return `<article class="carte-jeu ${grande ? "grande" : ""}" ${attrCouleur(j)}>
    <a class="carte-jeu-media" href="#/jeu/${echapper(j.id)}" aria-label="${echapper(j.titre)}">
      ${imageJeu(j)}
      ${j.video ? `<video class="apercu-video" src="${echapper(lien(j.video.replace(/\.mp4$/, "-carte.mp4")))}" muted loop playsinline preload="none" aria-hidden="true"></video><span class="apercu-tag" aria-hidden="true"><i></i>Aperçu</span><span class="apercu-prog" aria-hidden="true"><i></i></span>` : ""}
      ${estNouveau(j) ? `<span class="badge">${t("carte_nouveau")}</span>` : nouveauPourToi(j) ? `<span class="badge">${t("pourtoi_badge")}</span>` : ""}
    </a>
    <button class="bouton-fav" type="button" data-favori="${echapper(j.id)}" aria-pressed="${fav}" aria-label="${fav ? "Retirer des" : "Ajouter aux"} favoris">${I.coeur}</button>
    <div class="carte-jeu-texte">
      <div class="carte-jeu-ligne">
        <h3><a href="#/jeu/${echapper(j.id)}">${echapper(j.titre)}</a></h3>
        <button class="jouer-rapide" type="button" data-jouer="${echapper(j.id)}" aria-label="Jouer à ${echapper(j.titre)}">${I.jouer}</button>
      </div>
      ${j.accroche ? `<p class="carte-accroche">${echapper(j.accroche)}</p>` : ""}
      <p class="meta">${[j.genre ? echapper(majuscule(j.genre)) : "", formatDate(j, { day: "numeric", month: "short", year: "numeric" })].filter(Boolean).join(" · ")}</p>
      ${pastillesJoueurs(j)}
    </div>
  </article>`;
}
// Pastilles « Solo » / « À plusieurs » (cases cochées dans l'admin)
const pastillesJoueurs = (j, avecNombre = false) => {
  const l = [];
  if (j.solo) l.push(`<span class="pastille-joueurs">${I.solo}${t("badge_solo")}</span>`);
  if (j.enLigne) l.push(`<span class="pastille-joueurs">${I.amis}${t("badge_multi")}</span>`);
  if (avecNombre && String(j.nbJoueurs || "").trim()) l.push(`<span class="pastille-joueurs nombre">${echapper(String(j.nbJoueurs).trim())}</span>`);
  return l.length ? `<span class="pastilles-joueurs">${l.join("")}</span>` : "";
};
const enteteSection = (etiquette, titre, droite = "") => `<div class="section-tete">
  <div><p class="etiquette">${etiquette}</p><h2>${titre}</h2></div>${droite}</div>`;

function boutonsAccueil(s) {
  const versApropos = (b) => /^#(\/a-propos|histoire)$/.test(b.cible || "");
  if (Array.isArray(s.boutons)) return s.boutons.filter((b) => aPropos() || !versApropos(b));
  return [{ texte: s.boutonJeux || "Voir les jeux", cible: "#jeux", style: "plein" }, { texte: s.boutonHistoire || "Mon histoire", cible: "#histoire", style: "contour" }];
}
function lienBouton(b, i) {
  const externe = b.cible === "url", href = externe ? lienSur(b.url) : b.cible;
  if (!b.texte || !href) return "";
  const plein = b.style ? b.style === "plein" : i === 0;
  return `<a class="btn ${plein ? "plein" : ""}" href="${echapper(href)}"${externe ? ' target="_blank" rel="noopener"' : ""}>${echapper(b.texte)}${externe ? I.externe : ""}</a>`;
}

// ---------- Blocs ajoutés dans l'admin ----------
function idYouTube(u) {
  const m = String(u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : "";
}
const titreBloc = (b) => (b.titre ? `<h2 class="bloc-titre">${echapper(b.titre)}</h2>` : "");
function htmlBloc(b) {
  switch (b.type) {
    case "texte":
      return `<div class="b-texte ${b.alignement === "centre" ? "centre" : ""}">${titreBloc(b)}<div class="prose">${paragraphes(b.texte)}</div></div>`;
    case "image":
      if (!b.image) return "";
      return `<figure class="b-image ${b.largeur === "moyenne" ? "moyenne" : ""}">${titreBloc(b)}<img src="${echapper(lien(b.image))}" alt="${echapper(b.legende || "")}" loading="lazy">${b.legende ? `<figcaption>${echapper(b.legende)}</figcaption>` : ""}</figure>`;
    case "encadre": {
      const url = lienSur(b.lienBouton);
      return `<div class="b-encadre" style="--fond-encadre:${echapper(b.couleur || "var(--accent)")}"><div>${b.titre ? `<h2>${echapper(b.titre)}</h2>` : ""}${paragraphes(b.texte)}</div>${b.texteBouton && url ? `<a class="btn blanc" href="${echapper(url)}" target="_blank" rel="noopener">${echapper(b.texteBouton)}${I.externe}</a>` : ""}</div>`;
    }
    case "liens": {
      const items = liensDe(b.liens);
      if (!items.length) return "";
      return `<div class="b-liens">${titreBloc(b)}<div class="grille-reseaux">${items.map(carteReseau).join("")}</div></div>`;
    }
    case "video": {
      const id = idYouTube(b.url);
      if (!id) return "";
      return `<div class="b-video">${titreBloc(b)}<div class="cadre-video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${echapper(b.titre || "Vidéo")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>${b.texte ? `<p class="legende">${echapper(b.texte)}</p>` : ""}</div>`;
    }
    case "galerie": {
      const imgs = (b.images || []).filter(Boolean);
      if (!imgs.length) return "";
      return `<div class="b-galerie">${titreBloc(b)}<div class="galerie">${imgs.map((i) => `<img src="${echapper(lien(i))}" alt="" loading="lazy">`).join("")}</div></div>`;
    }
    case "html":
      return b.code ? `<div class="b-html">${titreBloc(b)}${b.code}</div>` : "";
    case "separateur":
      return `<hr class="b-sep ${b.style || "ligne"}">`;
  }
  return "";
}
// Logo du réseau (icônes Font Awesome) d'après l'adresse ; sinon l'initiale
const ICONES_RESEAUX = { instagram: "instagram", linkedin: "linkedin-in", youtube: "youtube", youtu: "youtube", tiktok: "tiktok", twitter: "x-twitter", x: "x-twitter",
  discord: "discord", twitch: "twitch", facebook: "facebook-f", github: "github", itch: "itch-io", snapchat: "snapchat", threads: "threads", reddit: "reddit-alien", spotify: "spotify", steampowered: "steam", steamcommunity: "steam" };
function iconeReseau(url) {
  try {
    const morceaux = new URL(url).hostname.replace(/^www\./, "").split(".");
    const cle = morceaux.find((m) => ICONES_RESEAUX[m]);
    return cle ? ICONES_RESEAUX[cle] : "";
  } catch { return ""; }
}
const carteReseau = (l) => {
  const icone = iconeReseau(l.url);
  return `<a class="carte-reseau" href="${echapper(l.url)}" target="_blank" rel="noopener" style="--c:hsl(${teinteDe(l.nom)} 70% 58%)">
  ${icone
    ? `<span class="carte-reseau-initiale logo-reseau logo-${icone}"><i class="fa-brands fa-${icone}" aria-hidden="true"></i><b class="lettre" aria-hidden="true">${echapper(l.nom.charAt(0).toUpperCase())}</b></span>`
    : `<span class="carte-reseau-initiale">${echapper(l.nom.charAt(0).toUpperCase())}</span>`}
  <span class="carte-reseau-texte"><b>${echapper(l.nom)}</b><small>${echapper(adresseCourte(l.url))}</small></span>${I.externe}</a>`;
};
// =========================================================
// Textes, sections et options (modifiables dans l'admin)
// =========================================================
const TEXTES_DEFAUT = Object.fromEntries((window.TEXTES_SITE || []).flatMap((g) => g.textes.map(([k, , v]) => [k, v])));
// Texte brut (avec {jeux} / {prochains} remplacés) puis version échappée pour le HTML
function T(cle, vars = {}) {
  const perso = donnees?.textes?.[cle];
  let v = typeof perso === "string" && perso.trim() ? perso : (TEXTES_DEFAUT[cle] ?? cle);
  for (const [k, val] of Object.entries(vars)) v = v.split("{" + k + "}").join(val);
  return v;
}
const t = (cle, vars) => echapper(T(cle, vars));
const option = (cle) => { const o = donnees?.miseEnPage?.options?.[cle]; return o === undefined ? (window.OPTIONS_SITE || []).find((x) => x[0] === cle)?.[2] ?? true : !!o; };
// Ordre et visibilité des sections d'une page
function sectionsDePage(page) {
  const defaut = (window.SECTIONS_SITE?.[page]?.sections || []).map(([id]) => id);
  const enregistre = donnees?.miseEnPage?.[page];
  if (!Array.isArray(enregistre)) return defaut;
  const res = enregistre.filter((x) => defaut.includes(x.id));
  defaut.forEach((id, i) => {
    if (res.some((x) => x.id === id)) return;
    const avant = defaut.slice(0, i).reverse().find((p) => res.some((x) => x.id === p));
    res.splice(avant ? res.findIndex((x) => x.id === avant) + 1 : 0, 0, { id, visible: true });
  });
  return res.filter((x) => x.visible !== false).map((x) => x.id);
}
const assembler = (page, morceaux) => sectionsDePage(page).map((id) => (morceaux[id] ? morceaux[id]() : "")).join("\n");

// Blocs de l'admin : chacun s'affiche sur la page choisie (Accueil par défaut)
const blocsDe = () => (donnees.blocs && donnees.blocs.length ? donnees.blocs : [{ id: "jeux", type: "jeux" }, { id: "histoire", type: "histoire" }]);
const blocsPerso = () => blocsDe().filter((b) => b.type !== "jeux" && b.type !== "histoire");
const blocsPour = (page) => blocsPerso().filter((b) => (b.page || "accueil") === page).map((b) => {
  const html = htmlBloc(b);
  return html ? `<section class="section bloc bloc-${b.type}" id="bloc-${echapper(b.id)}"><div class="conteneur">${html}</div></section>` : "";
}).join("");

// =========================================================
// Pages
// =========================================================
const PAGES = {};

// ---------- Accueil ----------
const nbTexte = (n) => `<span data-compteur="${n}">${n}</span>`;
// ---------- Hero : les jaquettes distribuées en éventail, comme une main de cartes ----------
const DECOR_DONNE = `<svg class="donne-decor" viewBox="0 0 600 520" aria-hidden="true" focusable="false">
  <g class="jeton j1"><circle cx="70" cy="410" r="34"/><circle cx="70" cy="410" r="22" class="creux"/><path d="M70 376v10M70 434v10M36 410h10M94 410h10M46 386l7 7M87 427l7 7M94 386l-7 7M53 427l-7 7" class="raie"/></g>
  <g class="jeton j2"><circle cx="540" cy="120" r="24"/><circle cx="540" cy="120" r="15" class="creux"/><path d="M540 96v7M540 137v7M516 120h7M557 120h7" class="raie"/></g>
  <g class="de d1"><rect x="490" y="380" width="64" height="64" rx="14"/><circle cx="508" cy="398" r="5.5"/><circle cx="522" cy="412" r="5.5"/><circle cx="536" cy="426" r="5.5"/></g>
  <g class="de d2"><rect x="52" y="70" width="46" height="46" rx="11"/><circle cx="66" cy="84" r="4.5"/><circle cx="84" cy="102" r="4.5"/></g>
  <path class="trace" d="M120 470c90-40 260-50 370-10"/>
</svg>`;
function donneHero(jeux) {
  const main = jeux.slice(0, 5), n = main.length;
  return `<div class="donne" data-parallaxe="-0.04">
    ${DECOR_DONNE}
    <div class="donne-main" id="donneMain" style="--n:${n}">
      ${main.map((j, k) => `<a class="donne-carte" href="#/jeu/${echapper(j.id)}" style="--k:${k};--c:${couleurJeu(j)}" data-couleur="${echapper(j.id)}" data-jeu-id="${echapper(j.id)}" aria-label="${echapper(j.titre)}">
        <span class="donne-face">${imageJeu(j)}</span>
        <span class="donne-nom"><b>${echapper(j.titre)}</b>${j.genre ? `<small>${echapper(majuscule(j.genre))}</small>` : ""}</span>
        ${k === 0 ? `<span class="donne-badge">${t("accueil_bulle")}</span>` : ""}
      </a>`).join("")}
    </div>
    <div class="donne-pied">
      <button class="btn donne-hasard" type="button" data-hasard>${I.de}${t("hero_hasard")}</button>
      <a class="donne-compteur" href="#/jeux"><b>${nbTexte(jeux.length)}</b> ${jeux.length > 1 ? "jeux" : "jeu"} ${I.droite}</a>
    </div>
  </div>`;
}
// « Surprends-moi » : on mélange la main, une carte sort du lot, puis sa fiche s'ouvre
let hasardEnCours = false;
function tirerAuHasard() {
  const jeux = jeuxTries(); if (!jeux.length || hasardEnCours) return;
  const main = document.getElementById("donneMain");
  const cartes = main ? [...main.querySelectorAll(".donne-carte")] : [];
  const choix = jeux[Math.floor(Math.random() * jeux.length)];
  if (!main || mouvementReduit) { location.hash = "#/jeu/" + encodeURIComponent(choix.id); return; }
  hasardEnCours = true;
  // la carte tirée prend la jaquette du jeu choisi (même s'il n'est pas dans la main)
  const cible = cartes.find((c) => c.dataset.jeuId === choix.id) || cartes[Math.floor(cartes.length / 2)];
  if (cible.dataset.jeuId !== choix.id) {
    cible.querySelector(".donne-face").innerHTML = imageJeu(choix);
    cible.querySelector(".donne-nom").innerHTML = `<b>${echapper(choix.titre)}</b>${choix.genre ? `<small>${echapper(majuscule(choix.genre))}</small>` : ""}`;
    cible.style.setProperty("--c", couleurJeu(choix));
  }
  main.classList.remove("donne-tiree"); cartes.forEach((c) => c.classList.remove("tiree"));
  main.classList.add("melange");
  setTimeout(() => { main.classList.remove("melange"); main.classList.add("donne-tiree"); cible.classList.add("tiree"); }, 650);
  setTimeout(() => { hasardEnCours = false; location.hash = "#/jeu/" + encodeURIComponent(choix.id); }, 1650);
}

PAGES.accueil = () => {
  const s = donnees.site, jeux = jeuxTries();
  const genres = [...new Map(jeux.filter((j) => j.genre?.trim()).map((j) => [j.genre.trim().toLowerCase(), majuscule(j.genre.trim())])).entries()];
  const h = donnees.histoire || {}, liens = reseaux(), prochains = prochainsJeux(h);
  const [a, b] = jeux;
  const nomJeux = (n) => (n > 1 ? "jeux" : "jeu");
  return assembler("accueil", {
    hero: () => `
  <section class="hero">
    <div class="conteneur hero-grille ${option("collage") ? "" : "sans-collage"}">
      <div class="hero-texte">
        ${option("pastille") ? `<p class="pastille"><span class="point" aria-hidden="true"></span>${jeux.length ? t("accueil_pastille", { jeux: pluriel(jeux.length, "jeu", "jeux") }) : t("accueil_pastille_vide")}</p>` : ""}
        <h1>${t("hero_titre")} <span class="ton">${t("hero_titre_ton")}</span></h1>
        <p class="accroche">${t("hero_texte")}</p>
        <div class="boutons">${boutonsAccueil(s).map(lienBouton).join("")}</div>
        <ul class="hero-atouts">${["hero_point1", "hero_point2", "hero_point3"].filter((k) => T(k).trim()).map((k) => `<li>${I.coche}${t(k)}</li>`).join("")}</ul>
        <p class="direct" id="activiteDirect" aria-live="polite" hidden></p>
      </div>
      ${!option("collage") ? "" : jeux.length >= 2 ? donneHero(jeux) : a || s.banniere ? `<div class="mosaique seule"><a class="mosaique-case" href="${a ? "#/jeu/" + echapper(a.id) : "#/jeux"}">${a ? imageJeu(a) : `<img src="${echapper(lien(s.banniere))}" alt="">`}</a></div>` : ""}
    </div>
  </section>`,
    vitrine: () => {
      const choix = jeuxVitrine(jeux); if (!choix.length) return "";
      return `
  <section class="vitrine" id="vitrine" aria-roledescription="carrousel" aria-label="Le jeu de la semaine">
    ${choix.map((j, i) => `<article class="vitrine-diapo${i ? "" : " active"}" ${attrCouleur(j)} aria-hidden="${i ? "true" : "false"}">
      ${j.image ? `<img class="vitrine-poster" src="${echapper(lien(j.image))}" alt="" ${i ? 'loading="lazy"' : ""}>` : ""}
      ${j.video && !mouvementReduit ? `<video class="vitrine-video" data-src="${echapper(lien(j.video))}" muted loop playsinline preload="none" aria-hidden="true"></video>` : ""}
      <div class="vitrine-voile"></div>
      <div class="conteneur vitrine-texte">
        <p class="vitrine-sur"><span></span>${i ? "À essayer aussi" : "Le jeu de la semaine"}</p>
        <h2>${echapper(j.titre)}</h2>
        <p class="vitrine-desc">${echapper(String(j.description || "").split(/(?<=[.!?])\s/)[0] || "")}</p>
        <ul class="vitrine-infos">${[j.genre ? majuscule(j.genre) : "", String(j.nbJoueurs || "").trim() ? j.nbJoueurs + " joueur" + (/^1$/.test(String(j.nbJoueurs).trim()) ? "" : "s") : "", j.enLigne ? "En ligne" : "", j.solo ? "Solo" : ""].filter(Boolean).map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>
        <div class="boutons"><button class="btn plein grand" type="button" data-jouer="${echapper(j.id)}" tabindex="${i ? -1 : 0}">${I.jouer}Jouer maintenant</button><a class="btn grand" href="#/jeu/${echapper(j.id)}" tabindex="${i ? -1 : 0}">Voir le jeu</a></div>
      </div>
    </article>`).join("")}
    <div class="conteneur vitrine-nav">${choix.map((j, i) => `<button type="button" class="vitrine-point${i ? "" : " active"}" data-vitrine="${i}" aria-label="${echapper(j.titre)}"><b>${echapper(j.titre)}</b><i></i></button>`).join("")}</div>
  </section>`;
    },
    defijour: () => {
      const j = jeuDuJour(jeux); if (!j) return "";
      return `
  <section class="section serree">
    <div class="conteneur">
      <div class="defi-jour" ${attrCouleur(j)} id="defiJour" data-jeu="${echapper(j.id)}">
        ${j.image ? `<img class="defi-jour-fond" src="${echapper(lien(j.image))}" alt="" loading="lazy">` : ""}
        <div class="defi-jour-texte">
          <p class="defi-jour-sur"><span>⚡</span>Défi du jour · fin dans <b id="defiChrono">--:--:--</b></p>
          <h2>Pose le meilleur score sur <em>${echapper(j.titre)}</em> aujourd'hui</h2>
          <p>Un jeu tiré chaque jour à minuit. Le classement repart de zéro : tout le monde a sa chance.</p>
          <button class="btn plein grand" type="button" data-jouer="${echapper(j.id)}">${I.jouer}Relever le défi</button>
        </div>
        <div class="defi-jour-podium" id="defiJourListe" aria-live="polite"><p class="defi-jour-vide">${window.BS_PLATEFORME?.actif?.() ? "Chargement du classement du jour…" : "Personne n'a encore relevé le défi. La voie est libre."}</p></div>
      </div>
    </div>
  </section>`;
    },
    pourtoi: () => {
      if (apercu) return "";
      const rep = recents.map(trouverJeu).filter(Boolean).slice(0, 3);
      const nouveaux = derniereVisite ? jeux.filter((j) => aUneDate(j) && dateJeu(j) > derniereVisite) : [];
      if (!rep.length && !nouveaux.length) return "";
      const p = window.BS_PROFIL;
      const ligne = (j, etiquette) => `<a class="pourtoi-jeu" href="#/jeu/${echapper(j.id)}"><span class="pourtoi-image">${imageJeu(j)}</span><span><small>${etiquette}</small><b>${echapper(j.titre)}</b></span>
        <button class="jouer-rapide" type="button" data-jouer="${echapper(j.id)}" aria-label="Jouer à ${echapper(j.titre)}">${I.jouer}</button></a>`;
      return `
  <section class="section serree">
    <div class="conteneur">
      <div class="pourtoi">
        <div class="pourtoi-tete">${p?.avatar ? `<img class="pourtoi-avatar" src="${echapper(p.avatar)}" alt="">` : ""}<div><p class="etiquette">${t("pourtoi_etiquette")}</p><h2>${t("pourtoi_titre")}${p?.pseudo ? ", " + echapper(p.pseudo) : ""}</h2></div></div>
        <div class="pourtoi-listes">
          ${nouveaux.length ? `<div><p class="sous-titre">${t("pourtoi_nouveau")}</p>${nouveaux.slice(0, 3).map((j) => ligne(j, T("pourtoi_badge"))).join("")}</div>` : ""}
          ${rep.length ? `<div><p class="sous-titre">${t("pourtoi_reprendre")}</p>${rep.map((j) => ligne(j, T("jeux_continuer"))).join("")}</div>` : ""}
        </div>
      </div>
    </div>
  </section>`;
    },
    defilant: () => {
      const mots = T("defilant_mots").split(/[·|,]/).map((x) => x.trim()).filter(Boolean);
      let items = mots.flatMap((m, i) => (jeux[i] ? [m, jeux[i].titre] : [m]));
      if (!items.length) return "";
      while (items.length < 12) items = items.concat(items);
      const html = items.map((x) => `<span>${echapper(x)}</span>`).join("");
      return `<div class="defilant" aria-hidden="true"><div class="defilant-piste">${html}${html}</div></div>`;
    },
    atouts: () => `
  <section class="section">
    <div class="conteneur"><div class="grille-atouts">
      ${[["ecran", 1], ["euro", 2], ["utilisateur", 3], ["lien", 4]].map(([ic, n]) => `<div class="atout"><span class="atout-icone">${I[ic]}</span><b>${t("atout" + n + "_titre")}</b><span>${t("atout" + n + "_texte")}</span></div>`).join("")}
    </div></div>
  </section>`,
    une: () => !slidesDe().length ? "" : `
  <section class="section une" id="une" aria-roledescription="carrousel" aria-label="${t("une_etiquette")}">
    <div class="conteneur">
      ${enteteSection(t("une_etiquette"), t("une_titre"), `<div class="carrousel-nav" id="carrouselNav">
        <button class="bouton-rond contour" type="button" id="slidePrec" aria-label="Carte précédente">${I.chevG}</button>
        <button class="bouton-rond contour" type="button" id="slideSuiv" aria-label="Carte suivante">${I.chevD}</button></div>`)}
      <div class="carrousel-fenetre" id="fenetre"><div class="piste" id="piste"></div></div>
      <div class="progs" id="progs"></div>
    </div>
  </section>`,
    derniers: () => `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("derniers_etiquette"), t("derniers_titre"), jeux.length > 6 ? `<a class="lien-fleche" href="#/jeux">${t("derniers_tous")} ${I.droite}</a>` : `<a class="lien-fleche" href="#/jeux">${t("derniers_voir")} ${I.droite}</a>`)}
      ${jeux.length ? `<div class="grille-jeux">${jeux.slice(0, 6).map((j) => carteJeu(j)).join("")}</div>` : `<div class="vide">${dessin("vide", "vide-dessin")}<strong>${t("jeux_vide_titre")}</strong><span>${echapper(donnees.sectionJeux?.vide || "")}</span></div>`}
    </div>
  </section>`,
    genres: () => genres.length < 2 ? "" : `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("genres_etiquette"), t("genres_titre"))}
      <div class="grille-genres">${genres.map(([k, nom]) => {
        const liste = jeux.filter((j) => (j.genre || "").trim().toLowerCase() === k);
        return `<a class="tuile-genre" href="#/jeux?genre=${encodeURIComponent(k)}">
          <span class="tuile-nom">${echapper(nom)}</span><span class="tuile-nb">${pluriel(liste.length, "jeu", "jeux")}</span>
          <span class="tuile-images">${liste.slice(0, 3).map((j) => j.image ? `<img src="${echapper(lien(j.image))}" alt="">` : "").join("")}</span></a>`;
      }).join("")}</div>
    </div>
  </section>`,
    galerie: () => {
      const imgs = [
        ...jeux.filter((j) => j.image).map((j) => ({ src: j.image, titre: j.titre, lienJeu: j.id })),
        ...(Array.isArray(donnees.slides) ? donnees.slides : []).filter((x) => x.image).map((x) => ({ src: x.image, titre: x.titre || "" })),
        ...blocsPerso().flatMap((b) => [b.image, ...(b.images || [])]).filter(Boolean).map((src) => ({ src, titre: "" })),
      ];
      if (imgs.length < 2) return "";
      // 8 cases (une grande, une large) : les cases en trop se remplissent de dessins
      const cases = imgs.slice(0, 8);
      ["ludotheque", "atelier", "lettre", "jouer", "partager", "choisir"].forEach((d) => { if (cases.length < 8) cases.push({ dessin: d }); });
      return `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("galerie_etiquette"), t("galerie_titre"), `<span class="meta">${t("galerie_aide")}</span>`)}
      <div class="galerie-mur">${cases.map((x, i) => {
        const forme = i === 0 ? "grande" : i === 5 ? "large" : "";
        if (x.dessin) return `<div class="galerie-case dessinee ${forme}" aria-hidden="true">${window.ILLUS?.[x.dessin] || ""}</div>`;
        return `<button class="galerie-case ${forme}" type="button" data-zoom="${echapper(lien(x.src))}" data-legende="${echapper(x.titre)}"><img src="${echapper(lien(x.src))}" alt="${echapper(x.titre)}" loading="lazy">${x.titre ? `<span>${echapper(x.titre)}</span>` : ""}</button>`;
      }).join("")}</div>
    </div>
  </section>`;
    },
    citation: () => {
      const images = (jeux.length > 4 ? jeux.slice(2, 5) : jeux.slice(0, 3));
      return `
  <section class="citation">
    <div class="conteneur citation-grille">
      <div>
        <p class="etiquette clair">${t("citation_etiquette")}</p>
        <blockquote>« ${t("citation_texte")} »</blockquote>
        <div class="citation-auteur"><span class="citation-avatar">${h.image ? `<img src="${echapper(lien(h.image))}" alt="">` : echapper(T("citation_nom").charAt(0).toUpperCase())}</span>
          <span><b>${t("citation_nom")}</b><small>${t("citation_role")}</small></span></div>
      </div>
      ${images.length ? `<div class="citation-images" data-parallaxe="0.06">${images.map((j) => `<a href="#/jeu/${echapper(j.id)}" aria-label="${echapper(j.titre)}">${imageJeu(j)}</a>`).join("")}</div>` : ""}
    </div>
  </section>`;
    },
    etapes: () => `
  <section class="section">
    <div class="conteneur">
      <div class="section-tete centre"><div><p class="etiquette">${t("etapes_etiquette")}</p><h2>${t("etapes_titre")}</h2></div></div>
      <div class="grille-etapes">${[1, 2, 3].map((n) => `<div class="etape" data-n="${n}">${dessin(["choisir", "jouer", "partager"][n - 1], "etape-dessin")}<span class="etape-num">${n}</span><b>${t("etape" + n + "_titre")}</b><span>${t("etape" + n + "_texte")}</span></div>`).join("")}</div>
    </div>
  </section>`,
    prochains: () => `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("prochains_etiquette"), t("prochains_titre"), `<a class="lien-fleche" href="#/contact">${t("prochains_lien")} ${I.droite}</a>`)}
      ${grilleProchains(prochains)}
    </div>
  </section>`,
    blocs: () => blocsPour("accueil"),
    apropos: () => !aPropos() ? "" : `
  <section class="section">
    <div class="conteneur">
      <div class="teaser">
        <a class="teaser-image" href="#/a-propos" aria-label="${t("teaser_lien")}">${h.image ? `<img src="${echapper(lien(h.image))}" alt="">` : option("illustrations") && window.ILLUS ? window.ILLUS.portrait : I.photo}</a>
        <div class="teaser-texte">
          <p class="etiquette">${t("teaser_etiquette")}</p>
          <h2 class="teaser-titre">${echapper(h.titre?.trim() || T("teaser_titre"))}</h2>
          <p class="teaser-extrait">${echapper((String(h.texte || "").trim() ? String(h.texte).split(/\n{2,}/)[0] : T("teaser_texte")).slice(0, 260))}</p>
          <div class="chiffres">
            <div><b>${nbTexte(jeux.length)}</b><small>${t("teaser_chiffre1")}</small></div>
            <div><b>${nbTexte(prochains.length)}</b><small>${t("teaser_chiffre2")}</small></div>
          </div>
          <a class="lien-fleche" href="#/a-propos">${t("teaser_lien")} ${I.droite}</a>
        </div>
      </div>
    </div>
  </section>`,
    contact: () => {
      const c = donnees.contact || {}, mail = emailSur(c.email), tel = telLien(c.telephone);
      if (!(mail || tel || liens.length)) return "";
      return `
  <section class="section">
    <div class="conteneur">
      <div class="bande-contact">
        <div class="bande-tete"><p class="etiquette">${t("bande_etiquette")}</p><h2>${t("bande_titre")}</h2><p>${t("bande_texte")}</p>${dessin("lettre", "bande-dessin")}</div>
        <div class="bande-liens">
          ${mail ? `<a class="bande-lien clair" href="mailto:${echapper(mail)}"><span>${echapper(mail)}</span>${I.droite}</a>` : ""}
          ${tel ? `<a class="bande-lien clair" href="tel:${echapper(tel)}"><span>${echapper(c.telephone.trim())}</span>${I.droite}</a>` : ""}
          ${liens.length ? `<div class="bande-reseaux">${liens.map((l) => `<a class="bande-lien" href="${echapper(l.url)}" target="_blank" rel="noopener"><span>${echapper(l.nom)}</span>${I.externe}</a>`).join("")}</div>` : ""}
          <a class="bande-lien clair" href="#/contact"><span>${t("bande_bouton")}</span>${I.droite}</a>
        </div>
      </div>
    </div>
  </section>`;
    },
  });
};

// ---------- Jeux ----------
const filtres = { texte: "", genre: "", tri: "recent", favoris: false, mode: "" };
const favoris = new Set(lire("bs-favoris", []));
let recents = lire("bs-recents", []);

PAGES.jeux = () => {
  const sj = donnees.sectionJeux || {}, jeux = jeuxTries();
  const ordre = sectionsDePage("jeux");
  return assembler("jeux", {
    entete: () => `
  <section class="entete-page">
    <div class="conteneur entete-illu">
      <div><p class="etiquette">${t("jeux_etiquette", { jeux: pluriel(jeux.length, "jeu", "jeux") })}</p>
      <h1>${echapper(sj.titre || "Jeux")}</h1>
      ${sj.intro ? `<p class="accroche">${echapper(sj.intro)}</p>` : ""}</div>
      ${dessin("ludotheque", "entete-dessin")}
    </div>
  </section>`,
    reprendre: () => `<section class="section serree"><div class="conteneur"><div class="reprendre" id="reprendre" hidden><p class="sous-titre">${t("jeux_reprendre")}</p><div class="reprendre-liste" id="reprendreListe"></div></div></div></section>`,
    outils: () => jeux.length < 2 ? "" : `
  <section class="section serree"><div class="conteneur">
      <div class="outils">
        <label class="champ-recherche">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" id="filtreTexte" placeholder="${t("jeux_recherche")}" aria-label="${t("jeux_recherche")}" value="${echapper(filtres.texte)}">
        </label>
        <div class="puces" id="puces" role="group" aria-label="Filtrer"></div>
        <label class="tri"><span class="visuellement-cache">Trier</span>
          <select id="tri"><option value="recent">${t("jeux_tri_recent")}</option><option value="az">${t("jeux_tri_az")}</option></select></label>
      </div>
  </div></section>`,
    grille: () => `<section class="section serree"><div class="conteneur"><div class="grille-jeux" id="grilleJeux"></div><div class="vide" id="videJeux" hidden></div></div></section>`,
    blocs: () => blocsPour("jeux"),
  }) + (ordre.includes("grille") ? "" : `<div hidden><div id="grilleJeux"></div><div id="videJeux"></div></div>`)
     + (ordre.includes("reprendre") ? "" : `<div hidden><div id="reprendre"></div><div id="reprendreListe"></div></div>`);
};
function majListeJeux() {
  if (pageActuelle !== "jeux") return;
  const sj = donnees.sectionJeux || {}, jeux = donnees.jeux;
  const genres = [...new Map(jeux.filter((j) => j.genre?.trim()).map((j) => [j.genre.trim().toLowerCase(), majuscule(j.genre.trim())])).entries()];
  if (filtres.genre && !genres.some(([k]) => k === filtres.genre)) filtres.genre = "";
  const aFav = option("favoris") && jeux.some((j) => favoris.has(j.id));
  if (!aFav) filtres.favoris = false;
  // Filtres « Seul » / « À plusieurs » : seulement si les cases ont été remplies dans l'admin
  const modes = [["solo", "filtre_solo", I.solo], ["multi", "filtre_multi", I.amis]].filter(([m]) => jeux.some((j) => (m === "solo" ? j.solo : j.enLigne)));
  if (!modes.some(([m]) => m === filtres.mode)) filtres.mode = "";
  if ($("puces")) $("puces").innerHTML = [`<button class="puce" type="button" data-genre="" aria-pressed="${!filtres.genre && !filtres.favoris && !filtres.mode}">${t("jeux_tous")}</button>`]
    .concat(modes.map(([m, cle, ic]) => `<button class="puce" type="button" data-mode="${m}" aria-pressed="${filtres.mode === m}">${ic}${t(cle)}</button>`))
    .concat(aFav ? [`<button class="puce" type="button" data-favoris aria-pressed="${filtres.favoris}">${I.coeur}${t("jeux_favoris")}</button>`] : [])
    .concat(genres.map(([k, nom]) => `<button class="puce" type="button" data-genre="${echapper(k)}" aria-pressed="${filtres.genre === k}">${echapper(nom)}</button>`)).join("");
  if ($("tri")) $("tri").value = filtres.tri;
  const q = filtres.texte.trim().toLowerCase();
  let liste = jeux.filter((j) => (!filtres.genre || (j.genre || "").trim().toLowerCase() === filtres.genre) && (!filtres.favoris || favoris.has(j.id))
    && (!filtres.mode || (filtres.mode === "solo" ? j.solo : j.enLigne))
    && (!q || `${j.titre} ${j.genre || ""} ${j.description || ""}`.toLowerCase().includes(q)));
  liste = filtres.tri === "az" ? liste.sort((a, b) => a.titre.localeCompare(b.titre, "fr")) : liste.sort((a, b) => dateJeu(b) - dateJeu(a));
  $("grilleJeux").innerHTML = liste.map((j) => carteJeu(j)).join("");
  $("videJeux").hidden = liste.length > 0;
  $("videJeux").innerHTML = !jeux.length
    ? `<strong>${t("jeux_vide_titre")}</strong><span>${echapper(sj.vide || "")}</span>`
    : `<strong>${t("jeux_aucun_titre")}</strong><span>${t("jeux_aucun_texte")}</span><button class="btn petit" type="button" data-reinitialiser>${t("jeux_tout_afficher")}</button>`;
  const rep = recents.map(trouverJeu).filter(Boolean).slice(0, 4);
  $("reprendre").hidden = !rep.length || apercu;
  $("reprendreListe").innerHTML = rep.map((j) => `<button class="reprise" type="button" data-jouer="${echapper(j.id)}" ${attrCouleur(j)}>
    <span class="reprise-image">${imageJeu(j)}</span><span><b>${echapper(j.titre)}</b><small>${t("jeux_continuer")} ${I.jouer}</small></span></button>`).join("");
  jeux.forEach(calculerCouleur);
}

// ---------- Page d'un jeu ----------
PAGES.jeu = (id) => {
  const j = trouverJeu(id);
  if (!j) return PAGES.introuvable();
  const liste = jeuxTries(), i = liste.indexOf(j);
  const prec = liste[(i + 1) % liste.length], suiv = liste[(i - 1 + liste.length) % liste.length];
  const autres = liste.filter((x) => x !== j).sort((a, b) => ((b.genre || "") === (j.genre || "")) - ((a.genre || "") === (j.genre || ""))).slice(0, 3);
  const fav = favoris.has(j.id);
  return assembler("jeu", {
    fiche: () => `
  <section class="page-jeu${THEMES_JEU[j.id] ? " theme-jeu" : ""}" data-couleur="${echapper(j.id)}" style="--c:${couleurJeu(j)};${themeJeu(j)}">
    ${j.image ? `<div class="jeu-ambiance" aria-hidden="true"><img src="${echapper(lien(j.image))}" alt=""></div>` : `<div class="jeu-ambiance" aria-hidden="true"></div>`}
    <div class="conteneur">
      <nav class="fil" aria-label="Fil d'Ariane"><a href="#/jeux">${t("jeu_fil")}</a><span aria-hidden="true">/</span><span aria-current="page">${echapper(j.titre)}</span></nav>
      ${invitation && invitation.jeu === j.id ? `<div class="bandeau-invitation" id="bandeauInvitation" data-de="${echapper(invitation.de)}">
        <span class="invitation-avatar" id="invitationAvatar">${I.amis}</span>
        <p id="invitationTexte">${t("invite_bandeau_anonyme", { jeu: j.titre })}</p>
        <button class="btn plein" type="button" data-jouer="${echapper(j.id)}">${I.jouer}${t("invite_bouton")}</button>
      </div>` : ""}
      <div class="jeu-grille">
        <button class="jeu-visuel" type="button" data-jouer="${echapper(j.id)}" aria-label="Jouer à ${echapper(j.titre)}">
          ${imageJeu(j)}
          ${j.video && !mouvementReduit ? `<video class="apercu-video visible" src="${echapper(lien(j.video))}" muted loop playsinline autoplay aria-hidden="true"></video>` : ""}
          <span class="jeu-visuel-jouer">${I.jouer}</span>
        </button>
        <div class="jeu-infos">
          <p class="etiquette">${estNouveau(j) ? `<span class="badge">${t("carte_nouveau")}</span>` : ""}${echapper(majuscule(j.genre || T("jeu_genre_defaut")))}</p>
          <h1>${echapper(j.titre)}</h1>
          ${j.accroche ? `<p class="jeu-accroche">${echapper(j.accroche)}</p>` : ""}
          ${aUneDate(j) ? `<p class="meta">${t("jeu_ajoute")} ${formatDate(j)}</p>` : ""}
          ${pastillesJoueurs(j, true)}
          ${profilJeu(j)}
          ${window.BS_PLATEFORME?.actif?.() ? `<dl class="jeu-chiffres" id="jeuChiffres" aria-live="polite">
            <div><dt>${t("jeu_stat_record")}</dt><dd><span class="squelette"></span></dd></div>
            <div><dt>${t("jeu_stat_joueurs")}</dt><dd><span class="squelette"></span></dd></div>
            <div><dt>${t("jeu_stat_reactions")}</dt><dd><span class="squelette"></span></dd></div>
          </dl>` : ""}
          <div class="prose">${paragraphes(j.description) || `<p>${t("jeu_desc_defaut")}</p>`}</div>
          <div class="boutons">
            <button class="btn plein grand" type="button" data-jouer="${echapper(j.id)}">${I.jouer}${t("jeu_jouer")}</button>
            ${option("favoris") ? `<button class="bouton-rond contour grand" type="button" data-favori="${echapper(j.id)}" aria-pressed="${fav}" aria-label="${fav ? "Retirer des" : "Ajouter aux"} favoris">${I.coeur}</button>` : ""}
            <button class="btn grand" type="button" data-inviter="${echapper(j.id)}">${I.amis}${t("jeu_inviter")}</button>
          </div>
          ${option("infosJeu") ? `<ul class="infos-pratiques">
            <li>${I.ecran}<span><b>${t("jeu_info1_titre")}</b>${t("jeu_info1")}</span></li>
            <li>${I.cadeau}<span><b>${t("jeu_info2_titre")}</b>${t("jeu_info2")}</span></li>
            <li>${I.souris}<span><b>${t("jeu_info3_titre")}</b>${t("jeu_info3")}</span></li>
          </ul>` : ""}
        </div>
      </div>
    </div>
  </section>`,
    suite: () => liste.length < 3 ? "" : `
  <section class="section serree">
    <div class="conteneur">
      <div class="suite-jeux">
        <a class="suite" href="#/jeu/${echapper(prec.id)}">${I.gauche}<span><small>${t("jeu_precedent")}</small><b>${echapper(prec.titre)}</b></span></a>
        <a class="suite droite" href="#/jeu/${echapper(suiv.id)}"><span><small>${t("jeu_suivant")}</small><b>${echapper(suiv.titre)}</b></span>${I.droite}</a>
      </div>
    </div>
  </section>`,
    autres: () => liste.length < 2 ? "" : `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("jeu_autres_etiquette"), t("jeu_autres_titre"), `<a class="lien-fleche" href="#/jeux">${t("jeu_autres_lien")} ${I.droite}</a>`)}
      <div class="grille-jeux">${autres.map((x) => carteJeu(x)).join("")}</div>
    </div>
  </section>`,
    captures: () => !(j.captures || []).length ? "" : `
  <section class="section serree">
    <div class="conteneur">
      ${enteteSection(t("captures_etiquette"), t("captures_titre"), `<span class="meta">${t("galerie_aide")}</span>`)}
      <div class="captures">${j.captures.map((c, i) => `<button class="capture" type="button" data-zoom="${echapper(lien(c))}" data-legende="${echapper(j.titre)} · ${i + 1}/${j.captures.length}"><img src="${echapper(lien(c))}" alt="Capture ${i + 1} de ${echapper(j.titre)}" loading="lazy"></button>`).join("")}</div>
    </div>
  </section>`,
    classement: () => window.BS_PLATEFORME?.actif?.() ? `<section class="section serree" id="classementJeu" data-jeu="${echapper(j.id)}"></section>` : "",
    avis: () => window.BS_PLATEFORME?.actif?.() && option("livreDor") ? `<section class="section serree" id="avisJeu" data-jeu="${echapper(j.id)}"></section>` : "",
    blocs: () => blocsPour("jeu"),
  });
};

// ---------- Invitations ----------
// Lien envoyé : #/jeu/<id>?de=<id du joueur>. La personne invitée voit un bandeau avec le pseudo de son ami.
let invitation = null;
async function inviter(id) {
  const j = trouverJeu(id); if (!j) return;
  const moi = window.BS_PROFIL?.id;
  const url = adresseSite() + "#/jeu/" + encodeURIComponent(id) + (moi ? "?de=" + encodeURIComponent(moi) : "");
  const texte = T("invite_message", { jeu: j.titre });
  try {
    if (navigator.share) { await navigator.share({ title: j.titre, text: texte, url }); return; }
  } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(texte + " " + url); notifier(T("invite_copiee")); }
  catch { notifier(url); }
}

// ---------- À propos ----------
// Prochains jeux : réglés dans l'admin (onglet Histoire), sinon exemples
const PROCHAINS_DEFAUT = [
  { nom: "Jeu mystère", genre: "Course", avancement: 70 },
  { nom: "Jeu mystère", genre: "Puzzle", avancement: 40 },
  { nom: "Jeu mystère", genre: "Aventure", avancement: 15 },
];
const grilleProchains = (prochains) => `<div class="grille-prochains">${prochains.map((p) => `<article class="prochain">
    <div class="prochain-visuel">${option("illustrations") && window.ILLUS ? window.ILLUS.mystere : `<span class="prochain-forme f1"></span><span class="prochain-forme f2"></span><span class="prochain-cadenas">${I.cadenas}</span>`}<span class="badge noir">${t("prochains_badge")}</span></div>
    <div class="prochain-corps"><h3>${echapper(p.nom)}</h3>${p.genre ? `<p class="meta">${echapper(p.genre)}</p>` : ""}
      <div class="avancement" role="img" aria-label="Avancement : ${p.avancement} %"><span class="avancement-barre"><span style="--v:${p.avancement}%"></span></span><span class="avancement-nb">${p.avancement} %</span></div></div>
  </article>`).join("")}
  <a class="prochain idee" href="#/contact"><span class="idee-plus">+</span><b>${t("idee_titre")}</b><span>${t("idee_texte")}</span></a></div>`;
function prochainsJeux(h) {
  const l = String(h.prochains || "").split("\n").map((x) => x.split("|").map((y) => y.trim())).filter((x) => x[0])
    .map(([nom, genre, av]) => ({ nom, genre: genre || "", avancement: Math.max(0, Math.min(100, parseInt(av, 10) || 0)) }));
  return l.length ? l : PROCHAINS_DEFAUT;
}
PAGES["a-propos"] = () => {
  const h = donnees.histoire || {}, jeux = jeuxTries(), chrono = [...jeux].reverse().filter(aUneDate);
  const prochains = prochainsJeux(h);
  return `
  <section class="entete-page">
    <div class="conteneur entete-illu">
      <div><p class="etiquette">${t("apropos_etiquette")}</p>
      <h1>${echapper(h.titre?.trim() || T("teaser_titre"))}</h1></div>
      ${dessin("atelier", "entete-dessin")}
    </div>
  </section>` + assembler("a-propos", {
    histoire: () => `
  <section class="section serree">
    <div class="conteneur apropos ${h.image || option("illustrations") ? "" : "sans-image"}">
      ${h.image ? `<figure class="apropos-image"><img src="${echapper(lien(h.image))}" alt=""></figure>` : option("illustrations") ? `<figure class="apropos-image dessinee">${window.ILLUS?.portrait || ""}</figure>` : ""}
      <div class="apropos-texte"><div class="prose grande">${paragraphes(String(h.texte || "").trim() ? h.texte : T("teaser_texte"))}</div></div>
    </div>
  </section>`,
    debut: () => `
  <section class="section">
    <div class="conteneur">
      <div class="debut">
        <div class="debut-texte">
          <p class="etiquette clair">${t("debut_etiquette")}</p>
          <h2>${echapper(h.suiteTitre || T("debut_titre"))}</h2>
          <p>${echapper(h.suiteTexte || T("debut_texte"))}</p>
        </div>
        <div class="debut-compteur">
          <span class="compteur-nb">${jeux.length}</span>
          <span class="compteur-plus">+${prochains.length}</span>
          <span class="compteur-legende">${t("debut_en_ligne", { jeux: pluriel(jeux.length, "jeu", "jeux") })}<br>${t("debut_preparation", { prochains: String(prochains.length) })}</span>
        </div>
        <div class="debut-pile" aria-hidden="true">
          ${jeux.slice(0, 3).map((j, i) => `<span class="pile-${i + 1}" ${attrCouleur(j)}>${imageJeu(j)}</span>`).join("")}
          <span class="pile-mystere">?</span>
        </div>
      </div>
    </div>
  </section>`,
    prochains: () => `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("prochains_etiquette"), t("prochains_titre"), `<a class="lien-fleche" href="#/contact">${t("prochains_lien")} ${I.droite}</a>`)}
      ${grilleProchains(prochains)}
    </div>
  </section>`,
    chrono: () => !chrono.length ? "" : `
  <section class="section">
    <div class="conteneur">
      ${enteteSection(t("chrono_etiquette"), t("chrono_titre"))}
      <ol class="chronologie">${chrono.map((j) => `
        <li ${attrCouleur(j)}>
          <span class="chrono-date">${formatDate(j, { day: "numeric", month: "short", year: "numeric" })}</span>
          <a class="chrono-carte" href="#/jeu/${echapper(j.id)}"><span class="chrono-image">${imageJeu(j)}</span>
            <span><b>${echapper(j.titre)}</b><small>${echapper(majuscule(j.genre || T("jeu_genre_defaut")))}</small></span>${I.droite}</a>
        </li>`).join("")}
        <li class="chrono-futur" style="--c:#C9C9D2">
          <span class="chrono-date">${t("chrono_bientot")}</span>
          <span class="chrono-carte vide-futur"><span class="chrono-image">?</span><span><b>${t("chrono_prochain")}</b><small>${t("chrono_preparation")}</small></span></span>
        </li>
      </ol>
    </div>
  </section>`,
    blocs: () => blocsPour("a-propos"),
  });
};

// ---------- Contact ----------
// Cartes « mail » et « téléphone » (page Contact et bandeau de l'accueil)
const coordonnee = (icone, titre, valeur, href, action) => `
    <div class="carte-coord">
      <span class="coord-icone">${icone}</span>
      <span class="coord-texte"><small>${titre}</small><b>${echapper(valeur)}</b></span>
      <span class="coord-actions">
        <button class="bouton-rond contour" type="button" data-copier="${echapper(valeur)}" aria-label="Copier">${I.copie}</button>
        <a class="btn plein petit" href="${echapper(href)}">${action}</a>
      </span>
    </div>`;
function cartesCoordonnees() {
  const c = donnees.contact || {}, mail = emailSur(c.email), tel = telLien(c.telephone);
  return (mail ? coordonnee(I.mail, t("contact_email"), mail, "mailto:" + mail, t("contact_ecrire")) : "")
    + (tel ? coordonnee(I.tel, t("contact_telephone"), c.telephone.trim(), "tel:" + tel, t("contact_appeler")) : "");
}

PAGES.contact = () => {
  const c = donnees.contact || {}, liens = reseaux(), mail = emailSur(c.email), tel = telLien(c.telephone);
  return assembler("contact", {
    entete: () => `
  <section class="entete-page">
    <div class="conteneur entete-illu">
      <div><p class="etiquette">${t("contact_etiquette")}</p>
      <h1>${echapper(c.titre || "Restons en contact")}</h1>
      <p class="accroche">${echapper(c.texte || "Une idée de jeu, un bug, un record à partager ? Écris-moi.")}</p></div>
      ${dessin("lettre", "entete-dessin")}
    </div>
  </section>`,
    coordonnees: () => !(mail || tel) ? "" : `<section class="section serree"><div class="conteneur"><div class="grille-coord">${cartesCoordonnees()}</div></div></section>`,
    reseaux: () => !liens.length ? "" : `<section class="section serree"><div class="conteneur"><p class="sous-titre">${t("contact_reseaux")}</p><div class="grille-reseaux grande">${liens.map(carteReseau).join("")}</div></div></section>`,
    partage: () => `
  <section class="section serree">
    <div class="conteneur">
      <div class="carte-partage">
        <div><h2>${t("partage_titre")}</h2><p>${t("partage_texte")}</p></div>
        <button class="btn plein" type="button" data-partager-site>${I.lien}${t("partage_bouton")}</button>
      </div>
    </div>
  </section>`,
    blocs: () => blocsPour("contact"),
  });
};

// Classements et profils : remplis par comptes.js (Supabase) ; sans comptes, un simple message
PAGES.classements = () => `
  <section class="entete-page">
    <div class="conteneur entete-illu">
      <div><p class="etiquette">${t("classements_etiquette")}</p><h1>${t("classements_titre")}</h1>
      <p class="accroche">${window.BS_PLATEFORME?.actif?.() ? t("classements_texte") : t("classements_off")}</p></div>
      ${dessin("ludotheque", "entete-dessin")}
    </div>
  </section>
  ${window.BS_PLATEFORME?.actif?.() ? `<div id="zoneClassements"><section class="section serree"><div class="conteneur"><div class="chargement-zone"><span class="roue" aria-hidden="true"></span></div></div></section></div>` : ""}`;
PAGES.joueur = (id) => `<div id="zoneJoueur" data-joueur="${echapper(id)}"><section class="entete-page"><div class="conteneur"><p class="etiquette">${t("joueur_etiquette")}</p><div class="chargement-zone"><span class="roue" aria-hidden="true"></span></div></div></section></div>`;

PAGES.introuvable = () => `
  <section class="entete-page centre">
    <div class="conteneur">
      ${dessin("perdu", "dessin-404")}
      <p class="etiquette">${t("erreur_etiquette")}</p>
      <h1>${t("erreur_titre")}</h1>
      <p class="accroche">${t("erreur_texte")}</p>
      <div class="boutons centre"><a class="btn plein" href="#/jeux">${t("erreur_bouton")}</a><a class="btn" href="#/">${t("nav_accueil")}</a></div>
    </div>
  </section>`;

// =========================================================
// Navigation entre les pages
// =========================================================
const NOMS_PAGES = {};
const aPropos = () => option("pageApropos");
const majNomsPages = () => {
  for (const k in NOMS_PAGES) delete NOMS_PAGES[k];
  Object.assign(NOMS_PAGES, { accueil: T("nav_accueil"), jeux: T("nav_jeux"), classements: T("nav_classements"), "a-propos": T("nav_apropos"), contact: T("nav_contact") });
  if (!aPropos()) delete NOMS_PAGES["a-propos"];
  if (!window.BS_PLATEFORME?.actif?.()) delete NOMS_PAGES.classements;
};

function lireAdresse() {
  const h = decodeURIComponent(location.hash || "");
  // Anciennes adresses du site (toujours valables)
  if (!h || h === "#" || h === "#accueil" || h === "#/") return { page: "accueil" };
  if (h === "#jeux") return { page: "jeux" };
  if (h === "#histoire" || /^#\/a-propos$/.test(h)) return aPropos() ? { page: "a-propos" } : { page: "accueil" };
  if (h === "#une") return { page: "accueil", ancre: "une" };
  let m;
  if ((m = h.match(/^#bloc-(.+)$/))) {
    // Le bloc peut être sur une autre page que l'accueil
    const b = blocsPerso().find((x) => x.id === m[1]), p = b?.page && b.page !== "jeu" ? b.page : "accueil";
    return { page: p, ancre: "bloc-" + m[1] };
  }
  if ((m = h.match(/^#jeu-(.+)$/))) return { page: "jeu", id: m[1] };
  if ((m = h.match(/^#jouer-(.+)$/))) return { page: "jeu", id: m[1], jouer: true };
  if ((m = h.match(/^#\/jeu\/([^?]+)(?:\?(.*))?$/))) {
    const de = new URLSearchParams(m[2] || "").get("de");
    if (de && /^[0-9a-f-]{36}$/i.test(de) && de !== window.BS_PROFIL?.id) invitation = { jeu: m[1], de };
    return { page: "jeu", id: m[1] };
  }
  if (h === "#/classements") return { page: "classements" };
  if ((m = h.match(/^#\/joueur\/([0-9a-f-]{36})$/i))) return { page: "joueur", id: m[1] };
  if ((m = h.match(/^#\/jeux(?:\?genre=(.+))?$/))) return { page: "jeux", genre: m[1] || "" };
  if ((m = h.match(/^#\/(a-propos|contact)$/))) return { page: m[1] };
  if (h === "#/compte" && PAGES.compte) return { page: "compte" };
  // Retour d'un mail de compte (mot de passe oublié, confirmation) : jetons Supabase dans l'adresse
  if (/[#&?/](access_token|error)=/.test(h) && PAGES.compte) return { page: "compte" };
  if (h === "#/amis" && PAGES.amis) return { page: "amis" };
  if (h === "#/gta6" && PAGES.gta6) return { page: "gta6" };
  if (h.startsWith("#/")) return { page: "introuvable" };
  return null; // ancre interne (ex. #contenu) : on ne change pas de page
}

// Préchargement : dès qu'on regarde un jeu (fiche, survol ou appui sur « Jouer »), le navigateur
// télécharge sa page et ses gros fichiers en tâche de fond. Au clic sur « Jouer », tout est déjà là.
const dejaPrecharges = new Set();
function adresseJeu(j) { const src = lien(j.fichier); return src === j.fichier && j.version ? src + "?v=" + encodeURIComponent(j.version) : src; }
function prechargerJeu(id) {
  const j = id && trouverJeu(id);
  if (!j || dejaPrecharges.has(j.id) || navigator.connection?.saveData) return;
  dejaPrecharges.add(j.id);
  const dossier = (j.fichier || "").replace(/[^/]*$/, "");
  for (const url of [adresseJeu(j), ...(j.precharger || []).map((f) => lien(dossier + f))]) {
    const l = document.createElement("link"); l.rel = "prefetch"; l.href = url; document.head.appendChild(l);
  }
}
addEventListener("pointerover", (e) => { const t = e.target.closest?.("[data-jouer], a[href^='#/jeu/']"); if (t) prechargerJeu(t.dataset.jouer || decodeURIComponent(t.getAttribute("href").slice(6).split("?")[0])); }, { passive: true });
addEventListener("pointerdown", (e) => { const t = e.target.closest?.("[data-jouer]"); if (t) prechargerJeu(t.dataset.jouer); }, { passive: true });
function naviguer() {
  if (!donnees) return;
  const a = lireAdresse();
  if (!a) return;
  if (a.page === "jeu") setTimeout(() => prechargerJeu(a.id), 400);
  if ($("lecteur").open && !a.jouer) $("lecteur").close();
  ouvrirMenu(false);
  if (a.page === "jeux" && a.genre !== undefined) { filtres.genre = a.genre; filtres.favoris = false; filtres.mode = ""; }
  const memeFiche = a.page === pageActuelle && (a.page !== "jeu" || a.id === pageId);
  const placer = () => {
    if (a.ancre) requestAnimationFrame(() => document.getElementById(a.ancre)?.scrollIntoView({ behavior: mouvementReduit ? "auto" : "smooth" }));
    else scrollTo({ top: 0, behavior: memeFiche && !mouvementReduit ? "smooth" : "instant" });
  };
  const changer = !memeFiche || a.ancre === undefined;
  if (changer && !memeFiche && premiereVue && document.startViewTransition && !mouvementReduit && !apercu) {
    // La jaquette cliquée « vole » jusqu'à la fiche du jeu
    const source = a.page === "jeu" && derniereJaquette?.isConnected && derniereJaquette.dataset.jeuCible === a.id ? derniereJaquette : null;
    if (source) source.style.viewTransitionName = "jaquette";
    // Balayage entre les pages : vers la droite quand on « entre » (liste → fiche), vers la gauche quand on revient
    const PROF = { accueil: 0, jeux: 1, classements: 1, "a-propos": 1, contact: 1, amis: 1, compte: 1, gta6: 1, jeu: 2, joueur: 2 };
    const h = document.documentElement;
    h.style.setProperty("--sens-page", (PROF[a.page] ?? 1) >= (PROF[pageActuelle] ?? 1) ? 1 : -1);
    h.classList.add("vt-page"); if (source) h.classList.add("vt-jaquette");
    const vt = document.startViewTransition(() => {
      if (source) source.style.viewTransitionName = "";
      afficherPage(a.page, a.id, true);
      if (source) document.querySelector("#vue .jeu-visuel")?.style.setProperty("view-transition-name", "jaquette");
      scrollTo({ top: 0, behavior: "instant" });
    });
    vt.finished.finally(() => { h.classList.remove("vt-page", "vt-jaquette"); document.querySelector("#vue .jeu-visuel")?.style.removeProperty("view-transition-name"); derniereJaquette = null; if (a.ancre) placer(); });
  } else {
    if (changer) afficherPage(a.page, a.id);
    placer();
  }
  premiereVue = true;
  if (a.jouer) ouvrirJeu(a.id);
}
let pageId = null, premiereVue = false, derniereJaquette = null;
// On retient la jaquette cliquée pour l'animation vers la fiche
document.addEventListener("click", (e) => {
  const lienJeu = e.target.closest('a[href^="#/jeu/"]');
  if (!lienJeu) return;
  const img = lienJeu.querySelector("img, .sans-image") || lienJeu.closest(".carte-jeu")?.querySelector(".carte-jeu-media img");
  if (!img) return;
  derniereJaquette = img;
  img.dataset.jeuCible = decodeURIComponent(lienJeu.getAttribute("href").slice(6).split("?")[0]);
}, true);
function afficherPage(page, id, sansEntree = false) {
  const vue = $("vue");
  pageActuelle = page; pageId = id || null;
  vue.innerHTML = PAGES[page](id);
  vue.classList.remove("entree"); if (!sansEntree) { void vue.offsetWidth; vue.classList.add("entree"); }
  const j = page === "jeu" ? trouverJeu(id) : null;
  document.title = (j ? j.titre + " · " : page === "joueur" ? T("joueur_etiquette") + " · " : page === "amis" ? T("nav_amis") + " · " : NOMS_PAGES[page] && page !== "accueil" ? NOMS_PAGES[page] + " · " : "") + (donnees.site.nom || "");
  majNav();
  if (page === "accueil") { initCarrousel(); initVitrine(); initDefiJour(); window.BS_PLATEFORME?.afficherActivite?.(); }
  if (page === "jeux") majListeJeux();
  if (page === "jeu") { window.BS_PLATEFORME?.statsJeu?.(id); window.BS_PLATEFORME?.afficherClassement?.(id); window.BS_PLATEFORME?.afficherAvis?.(id); if (invitation?.jeu === id) window.BS_PLATEFORME?.afficherInvitation?.(invitation.de, trouverJeu(id)); }
  if (page === "classements") window.BS_PLATEFORME?.afficherClassements?.();
  if (page === "joueur") window.BS_PLATEFORME?.afficherJoueur?.(id);
  if (page === "amis") window.BS_PLATEFORME?.afficherAmis?.();
  (donnees.jeux || []).forEach(calculerCouleur);
  activerRevele();
  majDefilement();
  marquerImagesPretes();
}
addEventListener("hashchange", naviguer);

// Pastille qui glisse sous le lien actif
function majNav() {
  const actif = { jeu: "jeux", joueur: "classements", introuvable: "" }[pageActuelle] ?? pageActuelle;
  let cible = null;
  document.querySelectorAll(".nav a").forEach((a) => {
    const oui = a.dataset.page === actif;
    a.classList.toggle("actif", oui);
    oui ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    if (oui) cible = a;
  });
  const p = $("navPastille");
  if (!cible || !cible.offsetWidth) { p.style.opacity = 0; return; }
  p.style.opacity = 1;
  p.style.width = cible.offsetWidth + "px";
  p.style.transform = `translateX(${cible.offsetLeft}px)`;
  document.querySelectorAll(".menu-liens a").forEach((a) => a.classList.toggle("actif", a.dataset.page === actif));
}
addEventListener("resize", majNav);

// =========================================================
// Éléments communs (en-tête, menu, pied de page)
// =========================================================
function afficherCommun() {
  const s = donnees.site, jeux = jeuxTries(), liens = reseaux();
  majNomsPages();
  const txt = (sel, cle) => document.querySelectorAll(sel).forEach((el) => { el.textContent = T(cle); });
  document.querySelectorAll(".nav a[data-page]").forEach((a) => { a.textContent = NOMS_PAGES[a.dataset.page] ?? (a.dataset.page === "amis" ? T("nav_amis") : ""); });
  txt(".entete-cta", "entete_jouer");
  txt(".menu > div:first-child > .etiquette", "menu_titre");
  txt(".menu-bas > .etiquette", "menu_derniers");
  $("paletteTexte").placeholder = T("recherche_placeholder");
  const titresPied = document.querySelectorAll(".pied-titre");
  ["pied_site", "pied_jeux", "pied_reseaux"].forEach((k, i) => { if (titresPied[i]) titresPied[i].textContent = T(k); });
  $("btnHaut").firstChild.textContent = T("pied_haut") + " ";
  $("btnFermer").lastChild.textContent = T("lecteur_retour");
  txt("#btnRejouer", "lecteur_recommencer"); txt("#btnPartager", "lecteur_partager"); txt("#btnSuivant", "lecteur_suivant");
  $("chargement").lastChild.textContent = T("lecteur_chargement");
  // Options d'affichage (onglet « Mise en page »)
  const h = document.documentElement;
  (window.OPTIONS_SITE || []).forEach(([cle]) => h.classList.toggle("sans-" + cle, !option(cle)));
  const intensite = Number(donnees.miseEnPage?.options?.intensiteDecor);
  h.style.setProperty("--intensite-decor", Number.isFinite(intensite) && donnees.miseEnPage?.options?.intensiteDecor !== undefined ? intensite / 100 : 1);
  let css = $("cssPerso");
  if (!css) { css = document.createElement("style"); css.id = "cssPerso"; document.head.appendChild(css); }
  css.textContent = donnees.apparence?.css || "";
  $("nomEntete").textContent = s.nom || "";
  // Logo : dessiné aux couleurs du site, sauf si « Mon image » est choisi dans l'admin
  const image = s.logoStyle === "image" && s.logo;
  $("logoEntete").hidden = !image;
  $("initialesEntete").hidden = !!image;
  $("initialesEntete").innerHTML = window.LOGO_BS ? window.LOGO_BS() : echapper(initiales(s.nom || "?"));
  if (image) $("logoEntete").src = lien(s.logo);
  if (s.accroche) document.querySelector('meta[name="description"]').content = s.accroche;
  const pages = [["accueil", "#/"], ["jeux", "#/jeux"], ["classements", "#/classements"], ["a-propos", "#/a-propos"], ["contact", "#/contact"]].filter(([p]) => NOMS_PAGES[p]);
  document.querySelectorAll('.nav a[data-page="a-propos"]').forEach((a) => { a.hidden = !aPropos(); });
  document.querySelectorAll('.nav a[data-page="classements"]').forEach((a) => { a.hidden = !NOMS_PAGES.classements; });
  majInstallation();
  const blocsMenu = blocsPerso().filter((b) => b.dansMenu && b.titre && htmlBloc(b));
  $("menuLiens").innerHTML = pages.map(([p, href], i) => `<li><a href="${href}" data-page="${p}"><span class="menu-num">0${i + 1}</span>${NOMS_PAGES[p]}${p === "jeux" && jeux.length ? `<small>${jeux.length}</small>` : ""}</a></li>`).join("")
    + blocsMenu.map((b, i) => `<li><a href="#bloc-${echapper(b.id)}"><span class="menu-num">0${pages.length + i + 1}</span>${echapper(b.titre.trim())}</a></li>`).join("")
    + `<li class="menu-outil"><a href="#" class="menu-reglages" data-ouvrir-reglages><span class="menu-gta-logo reg" aria-hidden="true">⚙</span><span><b>Réglages</b><small>Couleurs, souris, effets : à ton goût</small></span></a></li>`
    + (PAGES.gta6 ? `<li class="menu-outil"><a href="#/gta6" class="menu-gta"><span class="menu-gta-logo" aria-hidden="true">VI</span><span><b>GTA6-100%</b><small>Missions, carte, secrets : ne rien rater</small></span></a></li>` : "");
  $("menuJeux").innerHTML = jeux.slice(0, 3).map((j) => `<a class="menu-jeu" href="#/jeu/${echapper(j.id)}" ${attrCouleur(j)}><span class="menu-jeu-image">${imageJeu(j)}</span><span><b>${echapper(j.titre)}</b><small>${echapper(majuscule(j.genre || T("jeu_genre_defaut")))}</small></span></a>`).join("");
  $("menuReseaux").innerHTML = liens.map(pastilleReseau).join("");
  window.majCompte?.();
  $("piedNom").innerHTML = (image ? `<img class="pied-logo" src="${echapper(lien(s.logo))}" alt="">` : window.LOGO_BS ? window.LOGO_BS() : "") + `<span>${echapper(s.nom || "")}</span>`;
  $("piedAccroche").textContent = s.accroche || "";
  $("pied").textContent = s.piedDePage || `© ${new Date().getFullYear()} ${s.nom || ""}`;
  $("piedNav").innerHTML = pages.map(([p, href]) => `<li><a href="${href}">${NOMS_PAGES[p]}</a></li>`).join("");
  $("piedJeux").innerHTML = jeux.slice(0, 6).map((j) => `<li><a href="#/jeu/${echapper(j.id)}">${echapper(j.titre)}</a></li>`).join("") || `<li>${t("chrono_bientot")}</li>`;
  const mail = emailSur(donnees.contact?.email);
  $("piedReseauxCol").hidden = !liens.length && !mail;
  $("piedReseaux").innerHTML = liens.map((l) => `<li><a href="${echapper(l.url)}" target="_blank" rel="noopener">${echapper(l.nom)} ↗</a></li>`).join("")
    + (mail ? `<li><a href="mailto:${echapper(mail)}">${echapper(mail)}</a></li>` : "");
}

function ouvrirMenu(ouvrir) {
  $("menu").classList.toggle("ouvert", ouvrir);
  $("menu").inert = !ouvrir;
  $("voile").hidden = !ouvrir;
  $("burger").setAttribute("aria-expanded", String(ouvrir));
  $("burger").setAttribute("aria-label", ouvrir ? "Fermer le menu" : "Ouvrir le menu");
  document.body.classList.toggle("menu-ouvert", ouvrir);
}
$("burger").addEventListener("click", () => ouvrirMenu($("burger").getAttribute("aria-expanded") !== "true"));
$("voile").addEventListener("click", () => ouvrirMenu(false));
$("btnHaut").addEventListener("click", () => scrollTo({ top: 0, behavior: mouvementReduit ? "auto" : "smooth" }));
const majEntete = () => $("entete").classList.toggle("defile", scrollY > 12);
addEventListener("scroll", majEntete, { passive: true });

// =========================================================
// Carrousel « À la une » (infini, glissable)
// =========================================================
function slidesParDefaut() {
  const r = (donnees.blocs || []).find((b) => b.type === "liens");
  const l = [{ id: "s-jeu", type: "dernier-jeu", surtitre: "Dernière sortie", boutonTexte: "Jouer maintenant" }];
  if (r) l.push({ id: "s-reseaux", type: "perso", surtitre: "Rejoins-moi", titre: "Suis-moi sur les réseaux", texte: "Les coulisses de mes jeux et les prochaines sorties.", boutonTexte: "Voir mes réseaux", cible: "#/contact" });
  return l;
}
const slidesDe = () => (Array.isArray(donnees.slides) ? donnees.slides : slidesParDefaut()).filter((s) => s.type !== "accueil").map(htmlCarte).filter(Boolean);
function htmlCarte(s) {
  if (s.type === "dernier-jeu") {
    const j = jeuxTries()[0];
    if (!j) return "";
    const resume = j.description || [majuscule(j.genre || ""), aUneDate(j) ? "ajouté le " + formatDate(j) : ""].filter(Boolean).join(" · ");
    return `<div class="carte-media" ${attrCouleur(j)}>${j.image ? `<img src="${echapper(lien(j.image))}" alt="" draggable="false">` : ""}</div>
      <div class="carte-corps">
        <p class="etiquette">${estNouveau(j) ? `<span class="badge">${t("carte_nouveau")}</span>` : ""}${echapper(s.surtitre || "Dernière sortie")}</p>
        <h3>${echapper(j.titre)}</h3>
        ${resume ? `<p class="desc">${echapper(resume)}</p>` : ""}
        <div class="boutons"><button class="btn plein" type="button" data-jouer="${echapper(j.id)}">${I.jouer}${echapper(s.boutonTexte || "Jouer maintenant")}</button><a class="btn" href="#/jeu/${echapper(j.id)}">Voir le jeu</a></div>
      </div>`;
  }
  if (!s.titre && !s.texte && !s.image) return "";
  const externe = s.cible === "url", href = externe ? lienSur(s.url) : s.cible;
  const dessins = ["atelier", "lettre", "ludotheque"], dessinCarte = window.ILLUS?.[dessins[teinteDe(s.id || s.titre) % 3]] || "";
  return `<div class="carte-media ${s.image ? "" : "carte-dessin"}">${s.image ? `<img src="${echapper(lien(s.image))}" alt="" draggable="false" onerror="this.remove()">` : dessinCarte}</div>
    <div class="carte-corps">
      ${s.surtitre ? `<p class="etiquette">${echapper(s.surtitre)}</p>` : ""}
      ${s.titre ? `<h3>${echapper(s.titre)}</h3>` : ""}
      ${s.texte ? `<p class="desc">${echapper(s.texte)}</p>` : ""}
      ${s.boutonTexte && href ? `<div class="boutons"><a class="btn plein" href="${echapper(href)}"${externe ? ' target="_blank" rel="noopener"' : ""}>${echapper(s.boutonTexte)}${externe ? I.externe : I.droite}</a></div>` : ""}
    </div>`;
}

let slideActuelle = 0, pos = 0, nbCartes = 0, glisse = null, aGlisse = false;
const cartes = () => ($("piste") ? [...$("piste").children] : []);
// Identité de chaque jeu sur sa fiche : une police de titre et un motif de fond à lui
const svgMotif = (w, h, corps) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${corps}</svg>`)}")`;
const THEMES_JEU = {
  jmvgdsi5v: { police: "Fredoka:wght@600;700", famille: "'Fredoka', sans-serif", motif: svgMotif(60, 60, "<circle cx='15' cy='15' r='3'/><circle cx='45' cy='45' r='3'/><path d='M0 30h60' stroke='#000' stroke-width='2' stroke-dasharray='2 6'/>") },
  jmvgplix8: { police: "Playfair+Display:wght@800;900", famille: "'Playfair Display', serif", motif: svgMotif(80, 80, "<text x='8' y='30' font-size='22'>♠</text><text x='48' y='30' font-size='22'>♥</text><text x='8' y='70' font-size='22'>♦</text><text x='48' y='70' font-size='22'>♣</text>") },
  jmvhuwavm: { police: "Cinzel:wght@700;900", famille: "'Cinzel', serif", motif: svgMotif(120, 90, "<path d='M10 90l14-34 14 34zM40 90l18-46 18 46zM80 90l12-28 12 28z'/><circle cx='100' cy='18' r='9'/>") },
  jmvp0a0wh: { police: "Cormorant+Garamond:ital,wght@1,700", famille: "'Cormorant Garamond', serif", motif: svgMotif(60, 40, "<path d='M0 40a30 30 0 0 1 60 0' fill='none' stroke='#000' stroke-width='2'/><path d='M10 40a20 20 0 0 1 40 0' fill='none' stroke='#000' stroke-width='2'/><path d='M20 40a10 10 0 0 1 20 0' fill='none' stroke='#000' stroke-width='2'/>") },
  jmvz9p0v8: { police: "Bungee", famille: "'Bungee', sans-serif", motif: svgMotif(40, 40, "<path d='M0 20l10-10 10 10 10-10 10 10v8l-10-10-10 10-10-10-10 10z'/>") },
  jmw0lc154: { police: "Bungee", famille: "'Bungee', sans-serif", motif: svgMotif(90, 90, "<circle cx='10' cy='12' r='1.5'/><circle cx='60' cy='30' r='1'/><circle cx='30' cy='70' r='1.5'/><circle cx='80' cy='80' r='1'/><ellipse cx='55' cy='60' rx='12' ry='4'/><path d='M49 58a6 6 0 0 1 12 0z'/><text x='8' y='45' font-size='14' font-weight='900'>67</text>") },
  jmw0rvbcc: { police: "Lobster", famille: "'Lobster', cursive", motif: svgMotif(50, 70, "<circle cx='10' cy='60' r='4'/><circle cx='18' cy='42' r='2.5'/><circle cx='12' cy='26' r='1.6'/><circle cx='38' cy='50' r='3'/><circle cx='34' cy='30' r='2'/><circle cx='40' cy='12' r='1.4'/>") },
  jmwdr0y57: { police: "Rubik+Mono+One", famille: "'Rubik Mono One', sans-serif", motif: svgMotif(56, 76, "<rect x='6' y='6' width='44' height='64' rx='6' fill='none' stroke='#000' stroke-width='2'/><path d='M14 40l8-12 8 12 8-12' fill='none' stroke='#000' stroke-width='2'/>") },
  jmx7q8d1f: { police: "Cormorant+Garamond:ital,wght@1,600", famille: "'Cormorant Garamond', serif", motif: svgMotif(70, 90, "<circle cx='14' cy='76' r='5' fill='none' stroke='#000' stroke-width='1.5'/><circle cx='22' cy='52' r='3' fill='none' stroke='#000' stroke-width='1.5'/><circle cx='16' cy='34' r='2' fill='none' stroke='#000' stroke-width='1.2'/><circle cx='52' cy='60' r='4' fill='none' stroke='#000' stroke-width='1.5'/><circle cx='48' cy='22' r='2.5' fill='none' stroke='#000' stroke-width='1.2'/>") },
  jmwk7qbac: { police: "Caveat:wght@700", famille: "'Caveat', cursive", motif: svgMotif(28, 28, "<path d='M28 0H0v28' fill='none' stroke='#000' stroke-width='1'/>") },
};
function themeJeu(j) {
  const th = THEMES_JEU[j.id]; if (!th) return "";
  if (!document.getElementById("police-" + j.id)) { const l = document.createElement("link"); l.id = "police-" + j.id; l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${th.police}&display=swap`; document.head.appendChild(l); }
  return `--police-jeu:${th.famille};--motif-jeu:${th.motif.replace(/"/g, "&quot;")}`;
}

// Fiche d'un jeu : durée, joueurs, difficulté et ambiance en un coup d'œil
const NIVEAUX = ["Très facile", "Facile", "Moyen", "Corsé", "Expert"];
function profilJeu(j) {
  const p = j.profil; if (!p) return "";
  const d = Math.max(1, Math.min(5, Number(p.difficulte) || 0));
  return `<div class="jeu-profil">
    ${p.duree ? `<div class="jp-case"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg><small>Une partie</small><b>${echapper(p.duree)}</b></div>` : ""}
    ${p.joueurs ? `<div class="jp-case"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.8.2 4.7 2 5.4 4.9"/></svg><small>Joueurs</small><b>${echapper(p.joueurs)}</b></div>` : ""}
    ${p.difficulte ? `<div class="jp-case"><span class="jp-jauge" style="--n:${d}" aria-hidden="true">${"<i></i>".repeat(5)}</span><small>Difficulté</small><b>${NIVEAUX[d - 1]}</b></div>` : ""}
  </div>${(p.ambiance || []).length ? `<ul class="jeu-tags">${p.ambiance.map((x) => `<li>${echapper(x)}</li>`).join("")}</ul>` : ""}`;
}
// Défi du jour : un jeu à classement tiré au sort chaque jour (le même pour tout le monde)
const JEUX_DEFI = ["jmvgdsi5v", "jmvgplix8", "jmvhuwavm", "jmvp0a0wh", "jmvz9p0v8", "jmw0lc154", "jmw0rvbcc"];
function jeuDuJour(jeux) {
  const l = jeux.filter((j) => JEUX_DEFI.includes(j.id)); if (!l.length) return null;
  const d = new Date(), n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return l[(n * 7 + 3) % l.length];
}
let defiMinuterie = null;
function initDefiJour() {
  clearInterval(defiMinuterie);
  const z = $("defiJour"); if (!z) return;
  const tic = () => { if (!z.isConnected) return clearInterval(defiMinuterie); const f = new Date(); f.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((f - Date.now()) / 1000)); $("defiChrono").textContent = [s / 3600, (s % 3600) / 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, "0")).join(":"); };
  tic(); defiMinuterie = setInterval(tic, 1000);
  window.BS_PLATEFORME?.defiDuJour?.(z.dataset.jeu);
}

// Vitrine de l'accueil : le jeu de la semaine change chaque lundi, puis deux autres jeux défilent
function jeuxVitrine(jeux) {
  const avec = jeux.filter((j) => j.video || j.image);
  if (!avec.length) return [];
  const semaine = Math.floor((Date.now() / 864e5 + 3) / 7), debut = semaine % avec.length;
  return [...avec.slice(debut), ...avec.slice(0, debut)].slice(0, 3);
}
let vitrineMinuterie = null, vitrineObs = null;
function initVitrine() {
  const z = $("vitrine"); clearInterval(vitrineMinuterie); vitrineObs?.disconnect();
  if (!z) return;
  const diapos = [...z.querySelectorAll(".vitrine-diapo")], points = [...z.querySelectorAll(".vitrine-point")];
  let i = 0, visible = true;
  const jouer = (d, oui) => { const v = d.querySelector("video"); if (!v) return; if (oui && visible) { if (!v.src) v.src = v.dataset.src; v.play().then(() => d.classList.add("video-prete")).catch(() => {}); } else v.pause(); };
  const aller = (n) => {
    diapos[i].classList.remove("active"); diapos[i].setAttribute("aria-hidden", "true"); diapos[i].querySelectorAll("a, button").forEach((b) => (b.tabIndex = -1)); points[i].classList.remove("active"); jouer(diapos[i], false);
    i = (n + diapos.length) % diapos.length;
    diapos[i].classList.add("active"); diapos[i].setAttribute("aria-hidden", "false"); diapos[i].querySelectorAll("a, button").forEach((b) => (b.tabIndex = 0)); points[i].classList.remove("active"); void points[i].offsetWidth; points[i].classList.add("active"); jouer(diapos[i], true);
  };
  const relancer = () => { clearInterval(vitrineMinuterie); if (diapos.length > 1 && !mouvementReduit) vitrineMinuterie = setInterval(() => { if (!z.isConnected) { clearInterval(vitrineMinuterie); vitrineObs?.disconnect(); return; } if (visible && !z.matches(":hover")) aller(i + 1); }, 9000); };
  points.forEach((p, n) => p.addEventListener("click", () => { aller(n); relancer(); }));
  vitrineObs = new IntersectionObserver(([e]) => { visible = e.isIntersecting; jouer(diapos[i], visible); }, { threshold: .25 });
  vitrineObs.observe(z);
  jouer(diapos[0], true); relancer();
}
function initCarrousel() {
  if (!$("piste")) return;
  const html = slidesDe();
  nbCartes = html.length;
  const plusieurs = nbCartes > 1, copies = plusieurs ? [0, 1 % nbCartes] : [];
  $("piste").innerHTML = html.map((h, i) => `<article class="carte" data-i="${i}">${h}</article>`).join("")
    + copies.map((i) => `<article class="carte copie" aria-hidden="true" data-i="${i}">${html[i]}</article>`).join("");
  $("une").style.setProperty("--duree", (Number(donnees.slidesDuree) || 6) + "s");
  $("progs").hidden = $("carrouselNav").hidden = !plusieurs;
  $("progs").innerHTML = html.map((_, i) => `<button class="prog" type="button" data-slide="${i}" aria-label="Carte ${i + 1}"><span></span></button>`).join("");
  slideActuelle = Math.min(slideActuelle, Math.max(nbCartes - 1, 0));
  placer(slideActuelle, false);

  $("piste").addEventListener("transitionend", (e) => { if (e.target === $("piste") && e.propertyName === "transform" && pos >= nbCartes && !glisse) placer(0, false); });
  $("progs").addEventListener("animationend", (e) => { if (e.target.closest(".prog.actif")) suivante(); });
  $("progs").addEventListener("click", (e) => { const b = e.target.closest("[data-slide]"); if (b) placer(Number(b.dataset.slide)); });
  $("slidePrec").addEventListener("click", precedente);
  $("slideSuiv").addEventListener("click", suivante);
  const zone = $("une");
  zone.addEventListener("mouseenter", () => zone.classList.add("pause"));
  zone.addEventListener("mouseleave", () => zone.classList.remove("pause"));
  zone.addEventListener("focusin", () => zone.classList.add("pause"));
  zone.addEventListener("focusout", (e) => { if (!zone.contains(e.relatedTarget)) zone.classList.toggle("pause", zone.matches(":hover")); });
  zone.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") precedente(); if (e.key === "ArrowRight") suivante(); });
  const f = $("fenetre");
  f.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || nbCartes < 2) return;
    if (pos >= nbCartes) placer(0, false);
    if (pos === 0) placer(nbCartes, false);
    glisse = { x: e.clientX, y: e.clientY, base: -decalage(), id: e.pointerId, actif: false }; aGlisse = false;
  });
  f.addEventListener("dragstart", (e) => e.preventDefault());
  f.addEventListener("click", (e) => {
    if (aGlisse) { e.preventDefault(); e.stopPropagation(); aGlisse = false; return; }
    const c = e.target.closest(".carte:not(.actif)");
    if (c) { e.preventDefault(); e.stopPropagation(); cartes().indexOf(c) > pos ? suivante() : precedente(); }
  }, true);
}
const decalage = (p = pos) => { const c = cartes()[p]; return c ? c.offsetLeft : 0; };
function placer(p, animer = true) {
  const L = cartes();
  if (!L.length) return;
  const faire = () => {
    pos = p; slideActuelle = ((p % nbCartes) + nbCartes) % nbCartes;
    $("piste").style.transform = `translateX(${-decalage()}px)`;
    L.forEach((c, k) => {
      const active = k === pos;
      c.classList.toggle("actif", active);
      if (!c.classList.contains("copie")) c.setAttribute("aria-hidden", String(!active));
      c.querySelectorAll("a, button").forEach((el) => (el.tabIndex = active ? 0 : -1));
    });
  };
  if (animer) faire(); else { $("piste").classList.add("sans-transition"); faire(); void $("piste").offsetWidth; $("piste").classList.remove("sans-transition"); }
  [...$("progs").children].forEach((b, k) => {
    b.classList.remove("actif"); b.classList.toggle("vue", k < slideActuelle);
    if (k === slideActuelle && nbCartes > 1 && !mouvementReduit) { void b.offsetWidth; b.classList.add("actif"); }
  });
}
function suivante() { if (nbCartes < 2) return; if (pos >= nbCartes) placer(0, false); placer(pos + 1); }
function precedente() { if (nbCartes < 2) return; if (pos <= 0) placer(nbCartes, false); placer(pos - 1); }
addEventListener("pointermove", (e) => {
  if (!glisse || e.pointerId !== glisse.id) return;
  const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
  if (!glisse.actif) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
    glisse.actif = aGlisse = true;
    $("piste").classList.add("sans-transition"); $("fenetre").classList.add("tire"); $("une").classList.add("pause");
  }
  $("piste").style.transform = `translateX(${glisse.base + dx}px)`;
});
addEventListener("pointerup", (e) => {
  if (!glisse || e.pointerId !== glisse.id) return;
  const dx = e.clientX - glisse.x, etait = glisse.actif;
  glisse = null;
  if (!$("piste")) return;
  $("piste").classList.remove("sans-transition"); $("fenetre").classList.remove("tire");
  if (!etait) return;
  const seuil = Math.min(120, $("fenetre").clientWidth * .15);
  if (dx < -seuil) suivante(); else if (dx > seuil) precedente(); else placer(pos);
  $("une").classList.toggle("pause", $("une").matches(":hover"));
});
addEventListener("resize", () => { if ($("piste")) placer(pos, false); });

// =========================================================
// Favoris, partage, notifications
// =========================================================
function basculerFavori(id) {
  favoris.has(id) ? favoris.delete(id) : favoris.add(id);
  ecrire("bs-favoris", [...favoris]);
  const oui = favoris.has(id);
  document.querySelectorAll(`[data-favori="${CSS.escape(id)}"]`).forEach((b) => { b.setAttribute("aria-pressed", String(oui)); b.setAttribute("aria-label", (oui ? "Retirer des" : "Ajouter aux") + " favoris"); });
  if (pageActuelle === "jeux") majListeJeux();
  notifier(oui ? "Ajouté à tes favoris" : "Retiré de tes favoris");
}
async function copier(url, message) {
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ url }); return; }
    await navigator.clipboard.writeText(url); notifier(message);
  } catch { notifier(url); }
}
const adresseSite = () => location.origin + location.pathname;
let minuterie;
function notifier(texte, duree = 2600) {
  // Pendant une partie, le message s'affiche par-dessus le jeu
  const parent = $("lecteur").open ? $("lecteur") : document.body;
  if ($("toast").parentNode !== parent) parent.appendChild($("toast"));
  $("toast").textContent = texte; $("toast").classList.add("visible");
  clearTimeout(minuterie); minuterie = setTimeout(() => $("toast").classList.remove("visible"), duree);
}

// =========================================================
// Recherche rapide
// =========================================================
let resultats = [], choix = 0;
function ouvrirRecherche() {
  if (!donnees) return;
  ouvrirMenu(false);
  $("paletteTexte").value = ""; remplirPalette("");
  if (!$("palette").open) $("palette").showModal();
  $("paletteTexte").focus();
}
function remplirPalette(q) {
  q = q.trim().toLowerCase();
  const jeux = jeuxTries().filter((j) => !q || `${j.titre} ${j.genre || ""}`.toLowerCase().includes(q));
  const pages = Object.entries(NOMS_PAGES).filter(([, n]) => !q || n.toLowerCase().includes(q));
  resultats = [...jeux.map((j) => "#/jeu/" + j.id), ...pages.map(([p]) => (p === "accueil" ? "#/" : "#/" + p))];
  choix = 0;
  let html = "";
  if (jeux.length) html += `<li class="palette-groupe" role="presentation">${t("nav_jeux")}</li>` + jeux.map((j, i) => `<li role="option" data-r="${i}" aria-selected="${i === 0}" ${attrCouleur(j)}><span class="palette-image">${imageJeu(j)}</span><span class="palette-titre">${echapper(j.titre)}</span><small>${echapper(majuscule(j.genre || ""))}</small></li>`).join("");
  if (pages.length) html += `<li class="palette-groupe" role="presentation">Pages</li>` + pages.map(([, n], k) => { const i = jeux.length + k; return `<li role="option" data-r="${i}" aria-selected="${i === 0}"><span class="palette-image icone">${I.page}</span><span class="palette-titre">${n}</span><small>Ouvrir</small></li>`; }).join("");
  $("paletteListe").innerHTML = html || `<li class="palette-vide">Aucun résultat pour « ${echapper(q)} »</li>`;
}
function surligner(i) {
  if (!resultats.length) return;
  choix = (i + resultats.length) % resultats.length;
  $("paletteListe").querySelectorAll("[data-r]").forEach((li) => li.setAttribute("aria-selected", String(Number(li.dataset.r) === choix)));
  $("paletteListe").querySelector(`[data-r="${choix}"]`)?.scrollIntoView({ block: "nearest" });
}
function valider(i) { if (!resultats[i]) return; $("palette").close(); location.hash = resultats[i]; }
$("paletteTexte").addEventListener("input", (e) => remplirPalette(e.target.value));
$("paletteTexte").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); surligner(choix + 1); }
  if (e.key === "ArrowUp") { e.preventDefault(); surligner(choix - 1); }
  if (e.key === "Enter") { e.preventDefault(); valider(choix); }
  if (e.key === "Escape") { e.preventDefault(); $("palette").close(); }
});
$("paletteListe").addEventListener("click", (e) => { const li = e.target.closest("[data-r]"); if (li) valider(Number(li.dataset.r)); });
$("paletteListe").addEventListener("mousemove", (e) => { const li = e.target.closest("[data-r]"); if (li && Number(li.dataset.r) !== choix) surligner(Number(li.dataset.r)); });
$("palette").addEventListener("click", (e) => { if (e.target === $("palette")) $("palette").close(); });
$("btnRecherche").addEventListener("click", ouvrirRecherche);

// =========================================================
// Lecteur de jeu
// =========================================================
let jeuActuel = null;
function ouvrirJeu(id) {
  const j = trouverJeu(id);
  if (!j) return;
  // compte une partie (la galaxie de l'accueil grossit les jeux les plus joués)
  if (!apercu) try { fetch("https://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/public/partie/" + encodeURIComponent(j.id), { method: "POST", keepalive: true }).catch(() => {}); } catch {}
  if (!apercu) try { window.BS_STAT?.jeu(j.id); } catch {}
  const ancien = $("scene").querySelector("iframe") ? jeuActuel : null;
  jeuActuel = j;
  ouvrirMenu(false);
  $("lecteurTitre").textContent = j.titre;
  $("lecteurGenre").textContent = majuscule(j.genre || "Jeu");
  $("btnRejouer").hidden = false; $("btnPartager").hidden = false;
  $("btnSuivant").hidden = donnees.jeux.length < 2;
  if (!$("lecteur").open) $("lecteur").showModal();
  $("scene").querySelector("iframe")?.remove();
  if (ancien) window.BS_PLATEFORME?.apresJeu?.(ancien.id);
  $("chargement").hidden = false;
  const f = document.createElement("iframe");
  f.title = j.titre; f.allow = "fullscreen; autoplay; gamepad; clipboard-write; local-network-access; local-network; loopback-network";
  f.addEventListener("load", () => {
    $("chargement").hidden = true; f.focus();
    // Profil du joueur connecté (comptes.js) transmis au jeu
    try { f.contentWindow.postMessage({ type: "bs-profil", profil: window.BS_PROFIL || null }, "*"); } catch {}
  });
  // Joueur connecté : sa sauvegarde est remise en place avant que le jeu démarre (3,5 s maximum)
  // « ?v= » force le navigateur à prendre la dernière version du jeu après une mise à jour
  const charger = () => { if (jeuActuel !== j || f.isConnected) return; f.src = adresseJeu(j); $("scene").appendChild(f); };
  prechargerJeu(j.id);
  const avant = window.BS_PLATEFORME?.avantJeu?.(j.id);
  if (avant) Promise.race([avant, new Promise((ok) => setTimeout(ok, 3500))]).catch(() => {}).then(charger);
  else charger();
  if (!apercu) { recents = [id, ...recents.filter((x) => x !== id)].slice(0, 8); ecrire("bs-recents", recents); }
}
$("lecteur").addEventListener("close", () => {
  $("scene").querySelector("iframe")?.remove();
  try { window.BS_STAT?.finJeu(); } catch {}
  if (jeuActuel) window.BS_PLATEFORME?.apresJeu?.(jeuActuel.id);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  // Depuis la galaxie : fermer le jeu ramène dans la galaxie, sur la planète du jeu
  if (immersion === "jeu") {
    if (parent !== window) { try { parent.postMessage({ type: "bs-galaxie", quitter: true }, location.origin); } catch {} }
    else location.replace("index.html?jeu=" + encodeURIComponent(jeuActuel?.id || ""));
    return;
  }
  if (location.hash.startsWith("#jouer-") && jeuActuel) history.replaceState(null, "", "#/jeu/" + jeuActuel.id);
  jeuActuel = null;
  if (pageActuelle === "jeux") majListeJeux();
});
document.addEventListener("click", (e) => { const r = e.target.closest("[data-ouvrir-reglages]"); if (!r) return; e.preventDefault(); ouvrirMenu(false); window.BS_REGLAGES?.ouvrir(); });
$("btnFermer").addEventListener("click", () => $("lecteur").close());
$("btnRejouer").addEventListener("click", () => jeuActuel && ouvrirJeu(jeuActuel.id));
$("btnPartager").addEventListener("click", () => jeuActuel && inviter(jeuActuel.id));
$("btnSuivant").addEventListener("click", () => { const l = jeuxTries(), i = l.findIndex((j) => j.id === jeuActuel.id); ouvrirJeu(l[(i + 1) % l.length].id); });
$("btnPleinEcran").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else $("lecteur").requestFullscreen?.().catch(() => notifier("Le plein écran n'est pas disponible ici"));
});

// =========================================================
// Clics et touches
// =========================================================
document.addEventListener("click", (e) => {
  const t = e.target;
  const jouer = t.closest("[data-jouer]"); if (jouer) { e.preventDefault(); ouvrirJeu(jouer.dataset.jouer); return; }
  const zoom = t.closest("#vue [data-zoom], #vue .galerie img, #vue .b-image img"); if (zoom) { ouvrirVision(zoom); return; }
  const fav = t.closest("[data-favori]"); if (fav) { e.preventDefault(); basculerFavori(fav.dataset.favori); return; }
  const part = t.closest("[data-partager]"); if (part) { copier(adresseSite() + "#/jeu/" + part.dataset.partager, "Lien du jeu copié !"); return; }
  const inv = t.closest("[data-inviter]"); if (inv) { inviter(inv.dataset.inviter); return; }
  if (t.closest("[data-installer]")) { installer(); return; }
  if (t.closest("[data-partager-site]")) { copier(adresseSite(), "Lien du site copié !"); return; }
  const cop = t.closest("[data-copier]");
  if (cop) { navigator.clipboard?.writeText(cop.dataset.copier).then(() => notifier("Copié : " + cop.dataset.copier), () => notifier(cop.dataset.copier)); return; }
  if (t.closest("[data-hasard]")) { tirerAuHasard(); return; }
  if (t.closest("#btnTheme")) { basculerTheme(); return; }
  if (t.closest("[data-reinitialiser]")) { Object.assign(filtres, { texte: "", genre: "", favoris: false, mode: "" }); if ($("filtreTexte")) $("filtreTexte").value = ""; majListeJeux(); return; }
  const puce = t.closest(".puce");
  if (puce) {
    if (puce.hasAttribute("data-favoris")) { filtres.favoris = !filtres.favoris; filtres.genre = ""; filtres.mode = ""; }
    else if (puce.dataset.mode) { filtres.mode = filtres.mode === puce.dataset.mode ? "" : puce.dataset.mode; filtres.genre = ""; filtres.favoris = false; }
    else { filtres.genre = puce.dataset.genre; filtres.favoris = false; filtres.mode = ""; }
    majListeJeux(); return;
  }
  // Un clic sur le lien de la page déjà ouverte ramène en haut
  const a = t.closest('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash) { ouvrirMenu(false); naviguer(); }
});
document.addEventListener("input", (e) => { if (e.target.id === "filtreTexte") { filtres.texte = e.target.value; majListeJeux(); } });
document.addEventListener("change", (e) => { if (e.target.id === "tri") { filtres.tri = e.target.value; majListeJeux(); } });
document.addEventListener("keydown", (e) => {
  const saisie = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (e.key === "/" && !saisie && !document.querySelector("dialog[open]")) { e.preventDefault(); ouvrirRecherche(); }
  if (e.key === "Escape" && $("menu").classList.contains("ouvert")) ouvrirMenu(false);
});

// Apparition au défilement (réglable : aucune, douce, dynamique) + compteurs animés
let observateur = null;
function compter(el) {
  const fin = Number(el.dataset.compteur) || 0, debut = performance.now(), duree = 1100;
  const pas = (t) => { const p = Math.min(1, (t - debut) / duree); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(pas); };
  el.textContent = "0"; requestAnimationFrame(pas);
}
function activerRevele() {
  const anime = !apercu && !mouvementReduit && option("animations") && reglages.effets?.apparition !== "aucune" && "IntersectionObserver" in window;
  const compteurs = effet("compteurs") && !apercu && "IntersectionObserver" in window;
  if (!anime && !compteurs) return;
  if (anime) document.documentElement.classList.add("js-revele");
  observateur ??= new IntersectionObserver((l) => l.forEach((en) => {
    if (!en.isIntersecting) return;
    if (en.target.dataset.compteur !== undefined) compter(en.target); else en.target.classList.add("vu");
    observateur.unobserve(en.target);
  }), { rootMargin: "0px 0px -8% 0px" });
  if (anime) {
    const seuls = "#vue .section-tete, #vue .hero-texte, #vue .mosaique, #vue .teaser, #vue .bande-contact, #vue .bloc .conteneur, #vue .chronologie, #vue .carrousel-fenetre, #vue .debut, #vue .citation-grille > div:first-child, #vue .apropos, #vue .entete-page .conteneur, #vue .carte-partage, #vue .page-jeu .conteneur";
    const enfants = "#vue .grille-jeux > *, #vue .grille-genres > *, #vue .grille-atouts > *, #vue .grille-etapes > *, #vue .grille-prochains > *, #vue .citation-images > *, #vue .grille-reseaux > *, #vue .grille-coord > *, #vue .suite-jeux > *";
    document.querySelectorAll(seuls).forEach((el) => el.style.setProperty("--i", 0));
    document.querySelectorAll(enfants).forEach((el) => el.style.setProperty("--i", [...el.parentNode.children].indexOf(el) % 6));
    document.querySelectorAll(seuls + ", " + enfants).forEach((el) => {
      el.classList.add("revele");
      // Ce qui est déjà à l'écran apparaît aussi en douceur
      if (el.getBoundingClientRect().top < innerHeight) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("vu")));
      else observateur.observe(el);
    });
  }
  if (compteurs) document.querySelectorAll("#vue [data-compteur]").forEach((el) => observateur.observe(el));
}

// Vidéo d'aperçu : se lance au survol d'une carte de jeu (et toute seule sur téléphone, pour la carte au centre de l'écran)
const lancerApercu = (carte) => {
  const v = carte?.querySelector(".apercu-video"); if (!v) return;
  carte.classList.add("apercu-charge");
  const montrer = () => { carte.classList.add("apercu-actif"); v.classList.add("visible"); };
  if (v.readyState >= 3) montrer(); else v.addEventListener("playing", montrer, { once: true });
  if (!v.dataset.suivi) { v.dataset.suivi = 1; v.addEventListener("timeupdate", () => { if (v.duration) carte.style.setProperty("--avance", (v.currentTime / v.duration).toFixed(3)); }); }
  v.play?.().catch(() => {});
};
const arreterApercu = (carte) => {
  const v = carte?.querySelector(".apercu-video"); if (!v) return;
  carte.classList.remove("apercu-actif", "apercu-charge"); v.classList.remove("visible"); v.pause?.(); try { v.currentTime = 0; } catch {}
};
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse" || mouvementReduit) return;
  const carte = e.target.closest?.(".carte-jeu");
  if (!carte || carte.contains(e.relatedTarget)) return;
  lancerApercu(carte);
});
document.addEventListener("pointerout", (e) => {
  const carte = e.target.closest?.(".carte-jeu");
  if (!carte || carte.contains(e.relatedTarget)) return;
  arreterApercu(carte);
});
if (matchMedia("(hover: none)").matches && !mouvementReduit && "IntersectionObserver" in window) {
  let enCours = null;
  const visibles = new Map();
  const io = new IntersectionObserver((entrees) => {
    entrees.forEach((en) => { if (en.intersectionRatio > .6) visibles.set(en.target, en); else visibles.delete(en.target); });
    let meilleure = null, ecart = Infinity;
    visibles.forEach((en, c) => { const r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < ecart) { ecart = d; meilleure = c; } });
    if (meilleure !== enCours) { arreterApercu(enCours); enCours = meilleure; lancerApercu(enCours); }
  }, { threshold: [0, .6, 1] });
  let attente = false;
  const brancher = () => { attente = false; document.querySelectorAll(".carte-jeu:not([data-observe])").forEach((c) => { if (c.querySelector(".apercu-video")) { c.dataset.observe = 1; io.observe(c); } }); };
  new MutationObserver(() => { if (!attente) { attente = true; requestAnimationFrame(brancher); } }).observe(document.getElementById("vue") || document.body, { childList: true, subtree: true });
}

// Effets qui suivent la souris : inclinaison 3D et halo lumineux sur les cartes
let carteSurvolee = null;
document.addEventListener("pointermove", (ev) => {
  if (ev.pointerType !== "mouse") return;
  const h = document.documentElement, incline = h.classList.contains("survol-3d") && !mouvementReduit, halo = h.classList.contains("effet-halo");
  if (!incline && !halo) return;
  const el = ev.target.closest?.(".carte-jeu, .tuile-genre");
  if (carteSurvolee && carteSurvolee !== el) { carteSurvolee.style.removeProperty("--rx"); carteSurvolee.style.removeProperty("--ry"); }
  carteSurvolee = el;
  if (!el) return;
  const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
  if (halo) { el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%"); }
  if (incline && el.classList.contains("carte-jeu")) { el.style.setProperty("--ry", ((x - .5) * 10).toFixed(2) + "deg"); el.style.setProperty("--rx", ((.5 - y) * 8).toFixed(2) + "deg"); }
}, { passive: true });

// Images : apparition en fondu une fois chargées
const marquerImage = (img) => img.classList.add("charge");
document.addEventListener("load", (e) => { if (e.target.tagName === "IMG") marquerImage(e.target); }, true);
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") marquerImage(e.target); }, true);
const marquerImagesPretes = () => document.querySelectorAll("#vue img").forEach((i) => { if (i.complete) marquerImage(i); });

// Visionneuse d'images (galerie, blocs Image et Galerie)
let vision = { liste: [], i: 0 };
function imagesZoomables() {
  return [...document.querySelectorAll("#vue [data-zoom], #vue .galerie img, #vue .b-image img")].map((el) => ({
    el, src: el.dataset.zoom || el.currentSrc || el.src, legende: el.dataset.legende || el.alt || el.closest("figure")?.querySelector("figcaption")?.textContent || "",
  }));
}
function ouvrirVision(el) {
  vision.liste = imagesZoomables();
  vision.i = Math.max(0, vision.liste.findIndex((x) => x.el === el || x.el.contains(el)));
  montrerVision();
  if (!$("visionneuse").open) $("visionneuse").showModal();
}
function montrerVision() {
  const x = vision.liste[vision.i]; if (!x) return;
  const img = $("visionImage");
  img.classList.remove("charge"); img.src = x.src; img.alt = x.legende;
  $("visionLegende").textContent = x.legende;
  $("visionCompte").textContent = `${vision.i + 1} / ${vision.liste.length}`;
  $("visionPrec").hidden = $("visionSuiv").hidden = vision.liste.length < 2;
}
const tournerVision = (d) => { vision.i = (vision.i + d + vision.liste.length) % vision.liste.length; montrerVision(); };
$("visionPrec").addEventListener("click", () => tournerVision(-1));
$("visionSuiv").addEventListener("click", () => tournerVision(1));
$("visionFermer").addEventListener("click", () => $("visionneuse").close());
$("visionneuse").addEventListener("click", (e) => { if (e.target === $("visionneuse") || e.target.classList.contains("vision-scene")) $("visionneuse").close(); });
$("visionneuse").addEventListener("keydown", (e) => { if (e.key === "ArrowRight") tournerVision(1); if (e.key === "ArrowLeft") tournerVision(-1); });
let visionX = null;
$("visionneuse").addEventListener("pointerdown", (e) => { visionX = e.clientX; });
$("visionneuse").addEventListener("pointerup", (e) => { if (visionX !== null && Math.abs(e.clientX - visionX) > 50) tournerVision(e.clientX < visionX ? 1 : -1); visionX = null; });

// Barre de progression de lecture + parallaxe des images
let defilPrevu = false;
function majDefilement() {
  defilPrevu = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const barre = $("progression");
  barre.hidden = !effet("progression") || apercu;
  if (!barre.hidden) barre.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
  // Bouton flottant « remonter » avec anneau de progression
  const haut = $("hautFlottant");
  haut.classList.toggle("visible", option("boutonHaut") && scrollY > 700 && !apercu);
  haut.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
  const para = effet("parallaxe");
  document.querySelectorAll("#vue [data-parallaxe]").forEach((el) => {
    if (!para) { el.style.transform = ""; return; }
    const r = el.getBoundingClientRect(), centre = r.top + r.height / 2 - innerHeight / 2;
    const d = Math.max(-36, Math.min(36, centre * Number(el.dataset.parallaxe)));
    el.style.transform = `translate3d(0, ${d.toFixed(1)}px, 0)`;
  });
}
addEventListener("scroll", () => { if (!defilPrevu) { defilPrevu = true; requestAnimationFrame(majDefilement); } }, { passive: true });
addEventListener("resize", () => requestAnimationFrame(majDefilement));
$("hautFlottant").addEventListener("click", () => scrollTo({ top: 0, behavior: mouvementReduit ? "auto" : "smooth" }));

// Décor de fond : chaque forme glisse à sa propre vitesse quand on fait défiler (effet de profondeur)
const formesDecor = [...document.querySelectorAll(".decor [data-vitesse]")];
let decorPrevu = false;
function bougerDecor() {
  decorPrevu = false;
  const y = scrollY, H = innerHeight;
  formesDecor.forEach((f) => {
    // Position de départ (en pixels), puis on remonte ; une forme sortie par le haut revient par le bas
    const taille = f.offsetHeight, depart = f.offsetTop, tour = H + taille * 2;
    const p = ((((depart + taille - y * Number(f.dataset.vitesse)) % tour) + tour) % tour) - taille;
    f.style.transform = `translate3d(0, ${(p - depart).toFixed(1)}px, 0)`;
  });
}
if (!mouvementReduit) addEventListener("scroll", () => { if (!decorPrevu) { decorPrevu = true; requestAnimationFrame(bougerDecor); } }, { passive: true });

// Si les icônes des réseaux ne se chargent pas, on affiche l'initiale à la place
addEventListener("load", () => {
  if (!document.fonts?.load) return;
  document.fonts.load('16px "Font Awesome 6 Brands"').then((l) => { if (!l.length) document.documentElement.classList.add("sans-icones"); })
    .catch(() => document.documentElement.classList.add("sans-icones"));
});

// =========================================================
// Installer le site comme une appli (écran d'accueil)
// =========================================================
let demandeInstallation = null;
const estInstalle = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function majInstallation() {
  const z = $("menuInstaller"); if (!z) return;
  z.hidden = apercu || estInstalle() || !(demandeInstallation || estIOS());
  z.innerHTML = `<button class="bouton-installer" type="button" data-installer>${I.installer}<span><b>${t("installer_bouton")}</b><small>${t("installer_texte")}</small></span></button>`;
}
async function installer() {
  if (demandeInstallation) {
    demandeInstallation.prompt();
    const { outcome } = await demandeInstallation.userChoice.catch(() => ({}));
    demandeInstallation = null; majInstallation();
    if (outcome === "accepted") notifier(T("installer_ok"), 4000);
  } else if (estIOS()) notifier(T("installer_ios"), 6000);
}
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); demandeInstallation = e; majInstallation(); });
addEventListener("appinstalled", () => { demandeInstallation = null; majInstallation(); });
if ("serviceWorker" in navigator && !apercu && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

// =========================================================
// Démarrage
// =========================================================
function demarrer(d) {
  donnees = d; d.jeux = d.jeux || []; d.site = d.site || {};
  appliquerApparence(d.apparence);
  afficherCommun();
  pageActuelle = "";
  naviguer();
  majEntete();
  window.demarrerComptes?.();
}
if (apercu) {
  // Aperçu en direct dans l'admin
  addEventListener("message", (e) => {
    if (e.source !== window.parent || !e.data || e.data.type !== "apercu") return;
    fichiersApercu = e.data.fichiers || {};
    const page = pageActuelle, y = scrollY;
    demarrer(e.data.donnees);
    if (page === pageActuelle) scrollTo(0, y);
  });
  window.parent.postMessage({ type: "apercu-pret" }, "*");
} else {
  fetch("site.json?v=" + Date.now())
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(demarrer)
    .catch((err) => {
      console.error(err);
      if (donnees) return;
      $("vue").innerHTML = `<section class="entete-page centre"><div class="conteneur"><h1>Le site n'a pas pu se charger</h1><p class="accroche">Recharge la page dans quelques instants (Ctrl + F5).</p></div></section>`;
    });
}

// =========================================================
// Volet de la galaxie : les liens qui mèneraient vers une page du site sont renvoyés à la galaxie
// =========================================================
if (immersion === "panneau") document.addEventListener("click", (e) => {
  const jouer = e.target.closest("[data-jouer]");
  const a = e.target.closest("a[href^='#']");
  let msg = null;
  if (jouer) msg = { type: "bs-galaxie", jouer: jouer.dataset.jouer };
  else if (a) {
    const h = a.getAttribute("href");
    if (/^#\/(compte|classements|joueur|amis)/.test(h) || h === "#contenu") return;
    const m = h.match(/^#\/jeu\/([^?]+)/);
    msg = m ? { type: "bs-galaxie", astre: decodeURIComponent(m[1]) } : { type: "bs-galaxie", fermer: true };
  }
  if (!msg) return;
  e.preventDefault(); e.stopImmediatePropagation();
  try { parent.postMessage(msg, location.origin); } catch {}
}, true);
if (outilPanneau) addEventListener("load", () => setTimeout(() => {
  const fin = () => { try { parent.postMessage({ type: "bs-galaxie", fermer: true }, location.origin); } catch {} };
  if (outilPanneau === "reglages") window.BS_REGLAGES?.ouvrir();
  else if (outilPanneau === "objectifs") window.BS_PLATEFORME?.ouvrirObjectifs?.();
  document.getElementById(outilPanneau === "reglages" ? "reglages" : "tableauObjectifs")?.addEventListener("close", fin);
}, 300));
