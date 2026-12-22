// =========================================================
// BS arcade center : langue du site (français / anglais)
// - Le français reste la langue d'écriture : rien à changer dans l'admin ni dans les scripts.
// - En anglais, chaque texte affiché est cherché dans langue-en.js ; s'il n'y est pas, il reste en français.
// - Dans un jeu : <script src="../langue.js" data-dico="jeux/en/xxx.js"> ; les textes dessinés (canvas, 3D) sont traduits aussi.
// - Les noms des jeux, les pseudos et les messages des joueurs ne sont jamais traduits.
// =========================================================
(function () {
  "use strict";
  var h = document.documentElement, q = new URLSearchParams(location.search), choix = "";
  if (/^(fr|en)$/.test(q.get("lang") || "")) { choix = q.get("lang"); try { localStorage.setItem("bs-langue", choix); } catch (e) {} }
  if (!choix) try { choix = localStorage.getItem("bs-langue") || ""; } catch (e) {}
  // Sans choix : la langue du navigateur. Les moteurs de recherche et l'aperçu de l'admin gardent le français.
  var robot = /bot|crawl|spider|slurp|facebookexternalhit|lighthouse/i.test(navigator.userAgent);
  var script = document.currentScript, dicos = script && script.dataset.dico;
  var langue = q.has("apercu") ? "fr" : choix || (robot || /^fr/i.test(navigator.language || "fr") ? "fr" : "en");
  window.BS_LANGUE = langue;
  window.BS_LOCALE = langue === "en" ? "en-GB" : "fr-FR";
  h.lang = langue;

  // Bouton de l'en-tête : il montre le drapeau de la langue affichée, un clic passe à l'autre
  addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("btnLangue"); if (!b) return;
    var en = langue === "en";
    b.lang = en ? "fr" : "en"; b.querySelector("img").src = "images/drapeau-" + langue + ".svg";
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
  var dico = null, motifs = [], modeles = [], memoire = new Map(), minuscules = new Map(), sorties = new Set();
  // « Manche § / § » -> « Round § / § » : chaque § prend n'importe quel morceau (§1, §2… pour changer l'ordre)
  var modele = function (k, v) {
    var l = k.split("§"), reste = l.slice().sort(function (a, b) { return b.length - a.length; })[0];
    var re = new RegExp("^" + l.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("(.*?)").replace(/^\(\.\*\?\) /, "(?:(.*?) )?").replace(/ \(\.\*\?\)$/, "(?: (.*?))?") + "$");
    return { re: re, cle: reste.trim(), poids: k.replace(/§/g, "").length, f: function (m) { var i = 0; return v.replace(/§(\d)?/g, function (x, n) { return TR(m[n ? +n : ++i] || ""); }).trim(); } };
  };
  window.BS_TRADUCTION = function (d) {
    dico = dico || new Map();
    Object.keys(d.mots).forEach(function (k) { var p = propre(k); if (d.mots[k].indexOf("§") < 0) sorties.add(propre(d.mots[k])); if (p.indexOf("§") < 0) { dico.set(p, d.mots[k]); minuscules.set(p.toLowerCase(), d.mots[k]); } else modeles.push(modele(p, d.mots[k])); });
    modeles.sort(function (a, b) { return b.poids - a.poids; });
    motifs = motifs.concat(d.motifs || []); memoire.clear();
    // ce qui est déjà dans la page (en-tête, menu, pied de page)
    if (document.body) traduire(document.body);
  };
  // Traduit une phrase entière : mot à mot dans le dictionnaire, sinon par les motifs (nombres, noms…)
  // (un texte qui commence par \u2060 a été écrit par un joueur : on n'y touche pas)
  var TR = window.TR = function (s) {
    if (!dico || typeof s !== "string" || s.length > 4000 || !/[a-zà-ÿ]/i.test(s) || s[0] === "\u2060") return s;
    var r = memoire.get(s);
    if (r === undefined) { r = chercher(s); if (memoire.size > 6000) { memoire.clear(); } memoire.set(s, r); if (r !== s) { if (sorties.size > 20000) sorties.clear(); sorties.add(propre(r)); } }
    return r;
  };
  var chercher = function (s) {
    var p = propre(s), r = dico.get(p); if (!p) return s;
    // déjà en anglais (l'observateur repasse sur ce qu'on vient d'écrire) : ne pas retraduire
    if (r === undefined && sorties.has(p)) return s;
    // citation entière : « … » -> “…”
    var ci = r === undefined && p.match(/^« ?([^«»]+?) ?»$/); if (ci) { var dd = TR(ci[1]); if (dd !== ci[1]) r = "“" + dd + "”"; }
    // tout en capitales (« CARRÉ ») : même texte que « Carré »
    if (r === undefined && p === p.toUpperCase() && minuscules.has(p.toLowerCase())) r = minuscules.get(p.toLowerCase()).toUpperCase();
    if (r === undefined) for (var i = 0; i < motifs.length; i++) {
      var m = p.match(motifs[i][0]);
      if (m) { r = typeof motifs[i][1] === "function" ? motifs[i][1].apply(null, [TR].concat(m.slice(1))) : p.replace(motifs[i][0], motifs[i][1]); break; }
    }
    if (r === undefined) for (var j = 0; j < modeles.length; j++) {
      var o = modeles[j]; if (p.indexOf(o.cle) < 0) continue;
      var n = p.match(o.re); if (n) { r = o.f(n); break; }
    }
    if (r === undefined && p.indexOf(" · ") > 0) { var l = p.split(" · "), t = l.map(TR); if (t.join() !== l.join()) r = t.join(" · "); }
    // plusieurs phrases collées : une par une
    if (r === undefined) { var ph = p.split(/([.!?…]) (?=[A-ZÀ-Ý«])/); if (ph.length > 2) { var q2 = []; for (var z = 0; z < ph.length; z += 2) q2.push(ph[z] + (ph[z + 1] || "")); var qt = []; for (var a = 0; a < q2.length;) { var e = q2.length; while (e > a + 1 && !dico.has(q2.slice(a, e).join(" "))) e--; qt.push(TR(q2.slice(a, e).join(" "))); a = e; } if (qt.join(" ") !== p) r = qt.join(" "); } }
    if (r === undefined || r === p) return s;
    return (s.match(/^\s*/)[0]) + r + (s.match(/\s*$/)[0]);
  };
  // Contenu de site.json : textes et genres des jeux, jamais leur titre
  window.TR_DONNEES = function (o, dansJeux) {
    if (Array.isArray(o)) return o.map(function (x) { return window.TR_DONNEES(x, dansJeux); });
    if (o && typeof o === "object") { var r = {}; Object.keys(o).forEach(function (k) { r[k] = dansJeux && k === "titre" ? o[k] : window.TR_DONNEES(o[k], dansJeux || k === "jeux"); }); return r; }
    return typeof o === "string" ? TR(o) : o;
  };

  // Jamais traduits : pseudos, messages des joueurs, noms des jeux
  var INTACT = "script, style, [translate=no], .lien-joueur, .livre-texte, .bouton-compte.connecte span, .present b, .code-joueur, .carte-jeu h3, .jeu-infos h1, .vitrine h2, .to-corps h3, #lecteurTitre, #nomEntete, #btnLangue, textarea" + (script.dataset.intact ? ", " + script.dataset.intact : "");
  var ATTR = ["aria-label", "title", "placeholder", "alt"];
  // Discussions : seules les phrases toutes faites du jeu sont traduites, jamais ce que le joueur a tapé
  var EXACT = script.dataset.exact;
  function texte(n) { var p = n.parentElement; if (!p || p.closest(INTACT)) return; var t = EXACT && p.closest(EXACT) ? (dico && dico.get(propre(n.data))) || n.data : TR(n.data); if (t !== n.data) n.data = t; }
  function attributs(el) { if (el.closest("[translate=no], #btnLangue")) return; ATTR.forEach(function (a) { var v = el.getAttribute(a); if (v) { var t = TR(v); if (t !== v) el.setAttribute(a, t); } }); }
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
  ["confirm", "alert"].forEach(function (n) { var f = window[n]; window[n] = function (t) { return f.call(window, TR(t)); }; });
  // Dans un jeu : textes dessinés sur les toiles (enseignes, écrans, cartes…)
  if (dicos) [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) {
    if (C) ["fillText", "strokeText", "measureText"].forEach(function (n) { var f = C.prototype[n]; C.prototype[n] = function (t) { arguments[0] = TR(String(t)); return f.apply(this, arguments); }; });
  });
  var base = script.src.replace(/langue\.js.*$/, "");
  (dicos || "langue-en.js?v=5").split(" ").forEach(function (u) { document.write('<script src="' + base + u + '"><\/script>'); });
})();
