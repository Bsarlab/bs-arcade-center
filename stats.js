// Analyse du site : mesure d'audience anonyme, sans cookie ni adresse IP.
// Le navigateur tire un numéro au hasard (gardé dans ce navigateur seulement) pour compter les visiteurs uniques.
(function () {
  "use strict";
  var API = "https://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/public/stat";
  try {
    if (/[?&]apercu/.test(location.search) || navigator.doNotTrack === "1" || window.globalPrivacyControl) return;
    if (!/^(baptsrlbt\.fr|www\.baptsrlbt\.fr|bsarlab\.github\.io)$/.test(location.hostname)) return;
  } catch (e) { return; }
  var hasard = function () { return Math.random().toString(36).slice(2, 12).padEnd(8, "0"); };
  var lire = function (s, k) { try { return s.getItem(k); } catch (e) { return null; } };
  var ecrire = function (s, k, v) { try { s.setItem(k, v); } catch (e) {} };
  var v = lire(localStorage, "bs-v"); if (!v) { v = hasard(); ecrire(localStorage, "bs-v", v); }
  var s = lire(sessionStorage, "bs-s"); if (!s) { s = hasard(); ecrire(sessionStorage, "bs-s", s); }
  // tes propres visites (navigateur relié à ton espace) sont marquées pour pouvoir les exclure
  var moi = !!lire(localStorage, "bs-moi");
  var ref = "";
  try { var r = document.referrer && new URL(document.referrer).hostname; if (r && r !== location.hostname) ref = r.replace(/^www\./, ""); } catch (e) {}
  var envoyer = function (o) {
    o.v = v; o.s = s; if (moi) o.m = 1;
    var corps = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(API, new Blob([corps], { type: "text/plain" }))) return; } catch (e) {}
    try { fetch(API, { method: "POST", body: corps, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(function () {}); } catch (e) {}
  };
  var page = function () { return (location.pathname.replace(/index\.html$/, "") || "/") + (location.hash || "").replace(/[?&].*$/, "").slice(0, 60); };
  // temps passé : seulement quand la page est visible
  var visibleDepuis = document.visibilityState === "visible" ? Date.now() : 0, cumul = 0, pageCourante = page();
  var solder = function () {
    if (visibleDepuis) { cumul += Date.now() - visibleDepuis; visibleDepuis = document.visibilityState === "visible" ? Date.now() : 0; }
    var d = Math.round(cumul / 1000); cumul = 0;
    if (d >= 2) envoyer({ e: "temps", p: pageCourante, d: d });
  };
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") solder(); else visibleDepuis = Date.now();
  });
  addEventListener("pagehide", solder);
  var vue = function () { pageCourante = page(); envoyer({ e: "vue", p: pageCourante, r: ref }); ref = ""; };
  var derniere = "";
  addEventListener("hashchange", function () { var p = page(); if (p === derniere) return; solder(); derniere = p; vue(); });
  derniere = page(); vue();
  // parties : lancées par le lecteur de jeux du site
  var jeuEnCours = null;
  window.BS_STAT = {
    jeu: function (id) { if (jeuEnCours) this.finJeu(); jeuEnCours = { id: String(id), t: Date.now() }; envoyer({ e: "jeu", j: jeuEnCours.id, p: pageCourante }); },
    finJeu: function () { if (!jeuEnCours) return; var d = Math.round((Date.now() - jeuEnCours.t) / 1000); envoyer({ e: "finjeu", j: jeuEnCours.id, d: d }); jeuEnCours = null; },
  };
  addEventListener("pagehide", function () { window.BS_STAT.finJeu(); });
})();
