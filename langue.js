// =========================================================
// BS arcade center : langue du site (français / anglais)
// - Le français reste la langue d'écriture : rien à changer dans l'admin ni dans les scripts.
// - En anglais, chaque texte affiché est cherché dans langue-en.js ; s'il n'y est pas, il reste en français.
// - Les noms des jeux, les pseudos et les messages des joueurs ne sont jamais traduits.
// =========================================================
(function () {
  "use strict";
  var h = document.documentElement, q = new URLSearchParams(location.search), choix = "";
  if (/^(fr|en)$/.test(q.get("lang") || "")) { choix = q.get("lang"); try { localStorage.setItem("bs-langue", choix); } catch (e) {} }
  if (!choix) try { choix = localStorage.getItem("bs-langue") || ""; } catch (e) {}
  // Sans choix : la langue du navigateur. Les moteurs de recherche et l'aperçu de l'admin gardent le français.
  var robot = /bot|crawl|spider|slurp|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
  var langue = q.has("apercu") ? "fr" : choix || (robot || /^fr/i.test(navigator.language || "fr") ? "fr" : "en");
  window.BS_LANGUE = langue;
  window.BS_LOCALE = langue === "en" ? "en-GB" : "fr-FR";
  h.lang = langue;

  // Bouton de l'en-tête : il affiche la langue vers laquelle on passe
  addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("btnLangue"); if (!b) return;
    var en = langue === "en";
    b.textContent = en ? "FR" : "EN"; b.lang = en ? "fr" : "en";
    b.title = en ? "Passer le site en français" : "Switch the site to English"; b.setAttribute("aria-label", b.title);
    b.addEventListener("click", function () {
      try { localStorage.setItem("bs-langue", en ? "fr" : "en"); } catch (e) {}
      var u = new URL(location.href); u.searchParams.delete("intro");
      // sans stockage (navigation privée stricte), le choix passe par l'adresse
      var garde = ""; try { garde = localStorage.getItem("bs-langue"); } catch (e) {}
      if (garde === (en ? "fr" : "en")) u.searchParams.delete("lang"); else u.searchParams.set("lang", en ? "fr" : "en");
      if (u.href === location.href) location.reload(); else { history.replaceState(null, "", u.href); location.reload(); }
    });
  });

  window.TR = function (s) { return s; };
  window.TR_DONNEES = function (o) { return o; };
  if (langue !== "en") return;

  var propre = function (s) { return s.replace(/[\s  ]+/g, " ").replace(/’/g, "'").trim(); };
  var dico = null, motifs = [];
  window.BS_TRADUCTION = function (d) {
    dico = new Map(); Object.keys(d.mots).forEach(function (k) { dico.set(propre(k), d.mots[k]); });
    motifs = d.motifs;
    // ce qui est déjà dans la page (en-tête, menu, pied de page)
    if (document.body) traduire(document.body);
  };
  // Traduit une phrase entière : mot à mot dans le dictionnaire, sinon par les motifs (nombres, noms…)
  var TR = window.TR = function (s) {
    if (!dico || typeof s !== "string") return s;
    var p = propre(s); if (!p || !/[a-zà-ÿ]/i.test(p)) return s;
    var r = dico.get(p);
    if (r === undefined) for (var i = 0; i < motifs.length; i++) {
      var m = p.match(motifs[i][0]);
      if (m) { r = typeof motifs[i][1] === "function" ? motifs[i][1].apply(null, [TR].concat(m.slice(1))) : p.replace(motifs[i][0], motifs[i][1]); break; }
    }
    if (r === undefined && p.indexOf(" · ") > 0) { var l = p.split(" · "), t = l.map(TR); if (t.join() !== l.join()) r = t.join(" · "); }
    if (r === undefined || r === p) return s;
    return (s.match(/^\s*/)[0]) + r + (s.match(/\s*$/)[0]);
  };
  // Contenu de site.json : textes et genres des jeux, jamais leur titre
  window.TR_DONNEES = function (o, dansJeux) {
    if (Array.isArray(o)) return o.map(function (x) { return window.TR_DONNEES(x, dansJeux); });
    if (o && typeof o === "object") { var r = {}; Object.keys(o).forEach(function (k) { r[k] = dansJeux && k === "titre" ? o[k] : window.TR_DONNEES(o[k], dansJeux || k === "jeux"); }); return r; }
    return typeof o === "string" ? TR(o) : o;
  };

  // Jamais traduits : pseudos, messages des joueurs, noms des jeux, outil GTA 6 (en français)
  var INTACT = "script, style, [translate=no], .g6, .lien-joueur, .livre-texte, .bouton-compte.connecte span, .present b, .code-joueur, .carte-jeu h3, .jeu-infos h1, .vitrine h2, .to-corps h3, #lecteurTitre, #nomEntete, #btnLangue, textarea";
  var ATTR = ["aria-label", "title", "placeholder", "alt"];
  function texte(n) { var p = n.parentElement; if (!p || p.closest(INTACT)) return; var t = TR(n.data); if (t !== n.data) n.data = t; }
  function attributs(el) { if (el.closest("[translate=no], .g6, #btnLangue")) return; ATTR.forEach(function (a) { var v = el.getAttribute(a); if (v) { var t = TR(v); if (t !== v) el.setAttribute(a, t); } }); }
  function traduire(n) {
    if (n.nodeType === 3) return texte(n);
    if (n.nodeType !== 1) return;
    attributs(n);
    n.querySelectorAll("[aria-label],[title],[placeholder],[alt]").forEach(attributs);
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), l = [], x; while ((x = w.nextNode())) l.push(x);
    l.forEach(texte);
  }
  // Tout ce que les scripts affichent ensuite est traduit avant d'apparaître à l'écran
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "childList") m.addedNodes.forEach(traduire);
      else if (m.type === "characterData") texte(m.target);
      else attributs(m.target);
    });
  }).observe(h, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  document.write('<script src="langue-en.js?v=1"><\/script>');
})();
