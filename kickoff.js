// =========================================================
// BS arcade center : « Kickoff du midi » (#/kickoff), page publique en LECTURE SEULE.
// Elle montre deux choses : le classement et les cartes des joueurs.
// Tout se règle dans l'espace privé (espace/kickoff.html), avec la clé de l'API.
// =========================================================
(() => {
  if (typeof PAGES === "undefined") return;
  const API = "https://baptsrlbt-api.sarrelaboutbaptiste.workers.dev/public/kickoff";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = (v) => (Number.isFinite(+v) ? +v : 0);
  const pluriel = (x, mot) => `${x} ${mot}${x > 1 ? "s" : ""}`;

  // ---------- Rangs Rocket League (0 à 21), mêmes valeurs que dans l'espace ----------
  const PALIERS = [["Bronze", "#a4622f", "bronze", 150, 60], ["Argent", "#7b8794", "argent", 330, 60], ["Or", "#bf8a14", "or", 510, 60], ["Platine", "#1e97a5", "platine", 690, 60],
    ["Diamant", "#3d74e0", "diamant", 880, 80], ["Champion", "#8a45d8", "champion", 1120, 85], ["Grand Champion", "#d6283f", "gc", 1380, 90], ["Supersonic Legend", "#6b6fa8", "ssl", 1700, 0]];
  const rang = (id) => {
    id = Math.max(0, Math.min(21, Math.round(n(id))));
    const t = Math.floor(id / 3), d = t === 7 ? 0 : id % 3, [nom, c, cle, base, pas] = PALIERS[t];
    return { nom: d || t < 7 ? `${nom} ${["I", "II", "III"][d]}` : nom, c, cle, mmr: base + d * pas, div: t === 7 ? 0 : d + 1 };
  };
  const ecusson = (id) => {
    const r = rang(id);
    return `<svg class="kk-rang" viewBox="0 0 24 24" aria-hidden="true" style="--r:${r.c}"><path d="M12 1.8 20.8 6.7v10.6L12 22.2l-8.8-4.9V6.7z"/>${Array.from({ length: r.div || 1 }, (_, i, y = 12.6 + (i - ((r.div || 1) - 1) / 2) * 3.6) => `<path class="chev" d="M8 ${y - 1.2}l4 2.4 4-2.4"/>`).join("")}</svg>`;
  };

  // ---------- Calculs : mêmes règles que le classement de l'espace ----------
  const STATS = ["TIR", "PAS", "ARR", "DÉM", "VIC", "MVP"];
  const ROLES = { TIR: ["BUT", "Buteur"], PAS: ["MEN", "Meneur"], ARR: ["GAR", "Gardien"], "DÉM": ["DÉM", "Démolisseur"], VIC: ["GAG", "Gagneur"], MVP: ["MVP", "Homme du match"] };
  function bilans(joueurs, matchs) {
    const S = {};
    joueurs.forEach((p) => { S[p.id] = { p, j: 0, v: 0, buts: 0, passes: 0, arrets: 0, demos: 0, mvp: 0, avecStats: 0, forme: [], serie: 0 }; });
    [...matchs].sort((a, b) => a.t - b.t).forEach((m) => [[m.blue, m.sb > m.so], [m.orange, m.so >= m.sb]].forEach(([ids, gagne]) => (Array.isArray(ids) ? ids : []).forEach((id) => {
      const s = S[id]; if (!s) return;
      const st = m.stats && m.stats[id];
      s.j++; if (gagne) s.v++; s.forme.push(gagne); s.buts += n(m.goals && m.goals[id]);
      if (st) { s.avecStats++; s.passes += n(st.passes); s.arrets += n(st.arrets); s.demos += n(st.demos); }
      if (m.mvp === id) s.mvp++;
      s.serie = gagne ? Math.max(0, s.serie) + 1 : 0;
    })));
    return S;
  }
  function cartes(S) {
    const L = Object.values(S).map((s) => { const k = s.avecStats; return { s, b: { TIR: k ? s.buts / k : null, PAS: k ? s.passes / k : null, ARR: k ? s.arrets / k : null, "DÉM": k ? s.demos / k : null, VIC: s.j ? s.v / s.j : null, MVP: s.j ? s.mvp : null } }; });
    const max = Object.fromEntries(STATS.map((k) => [k, Math.max(0, ...L.map((x) => x.b[k] ?? 0))]));
    return L.map(({ s, b }) => {
      const p = s.p, base = Math.round(40 + (rang(p.rank).mmr - 150) / 1550 * 55), main = p.fut || {}, st = {};
      STATS.forEach((k) => {
        if (b[k] == null) st[k] = base;
        else {
          const direct = k === "VIC" || k === "MVP", conv = k === "VIC" ? b[k] * 100 : 40 + 59 * (max[k] > 0 ? b[k] / max[k] : 0), poids = direct ? 1 : s.avecStats / (s.avecStats + 3);
          st[k] = Math.round(Math.max(k === "VIC" ? 0 : 1, Math.min(99, base * (1 - poids) + conv * poids)));
        }
        if (main.st && main.st[k] != null) st[k] = Math.round(n(main.st[k]));
      });
      const top = STATS.filter((k) => k !== "VIC").sort((x, y) => st[y] - st[x])[0];
      const role = Object.values(ROLES).find((r) => r[0] === main.role) || ROLES[top];
      const palier = PALIERS.some((x) => x[2] === main.tier) || main.tier === "icone" ? main.tier : rang(p.rank).cle;
      return { s, p, st, role, palier, note: Math.round(STATS.reduce((t, k) => t + st[k], 0) / 6) };
    }).sort((a, b) => b.note - a.note);
  }

  // ---------- Morceaux d'interface ----------
  const initiales = (nom) => { const m = String(nom || "?").replace(/[_\-.]/g, " ").trim().split(/\s+/); return (m.length > 1 ? m[0][0] + m[1][0] : m[0].slice(0, 2)).toUpperCase(); };
  const photo = (p) => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo || "") ? `<img src="${p.photo}" alt="">` : "");
  const portrait = (p) => `<span class="kk-portrait" aria-hidden="true" translate="no"><span>${photo(p) || `<b>${esc(initiales(p.name))}</b>`}</span></span>`;
  const pc = (s) => Math.round(s.v / s.j * 100);
  const forme = (s) => { const f = s.forme.slice(-5); return `<span class="kk-forme" role="img" aria-label="${f.filter(Boolean).length} victoires sur les ${f.length} derniers matchs">${f.map((v) => `<i class="${v ? "g" : ""}"></i>`).join("")}</span>`; };
  const marche = (s, i) => `<li class="kk-marche m${i + 1}">
      ${portrait(s.p)}<b class="kk-nom" translate="no">${esc(s.p.name)}</b><span class="kk-taux"><b>${s.v}</b> <small>${s.v > 1 ? "victoires" : "victoire"}</small></span>
      <div class="kk-bloc"><span class="kk-place">${i + 1}</span><span class="kk-vict">${pc(s)} %<span class="kk-sur"> sur ${pluriel(s.j, "match")}</span></span>${forme(s)}</div></li>`;
  const ligne = (s, i, max) => `<li class="kk-ligne"><span class="kk-pos">${i + 1}</span>${portrait(s.p)}
      <span class="kk-qui"><b translate="no">${esc(s.p.name)}</b><small>${ecusson(s.p.rank)}${rang(s.p.rank).nom}</small></span>
      <span class="kk-barre" aria-hidden="true"><i style="--v:${Math.round(s.v / max * 100)}%"></i></span><span class="kk-pc"><b>${s.v}</b> <small>${s.v > 1 ? "victoires" : "victoire"}</small></span>
      <span class="kk-vm">${pc(s)} % sur ${pluriel(s.j, "match")}</span>${forme(s)}</li>`;
  const carte = (f) => {
    const s = f.s;
    return `<button type="button" class="kk-carte ${f.palier}" aria-pressed="false" aria-label="Carte de ${esc(f.p.name)}, note ${f.note}. Retourner la carte.">
      <span class="kk-tour">
        <span class="kk-face avant">
          <span class="kk-tete"><b>${f.note}</b><i>${f.role[0]}</i>${ecusson(f.p.rank)}</span>
          <span class="kk-photo">${photo(f.p) || `<b translate="no">${esc(initiales(f.p.name))}</b>`}</span>
          <span class="kk-cnom" translate="no">${esc(f.p.name)}</span>
          <span class="kk-notes">${STATS.map((k) => `<span><b>${f.st[k]}</b><i>${k}</i></span>`).join("")}</span>
        </span>
        <span class="kk-face dos">
          <span class="kk-cnom" translate="no">${esc(f.p.name)}</span><span class="kk-dosrole">${f.role[1]}</span>
          <span class="kk-totaux">${[["Matchs", s.j], ["Victoires", s.v], ["Buts", s.buts], ["Passes", s.passes], ["Arrêts", s.arrets], ["Démolitions", s.demos], ["MVP", s.mvp]].map(([k, v]) => `<span><i>${k}</i><b>${v}</b></span>`).join("")}</span>
        </span>
      </span></button>`;
  };
  const PELOUSE = `<svg class="kk-pelouse" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2.5"><path d="M-20 520 260 90h680l280 430M600 90v430M150 260h900"/><ellipse cx="600" cy="260" rx="190" ry="66"/><path d="M395 90v-38h410v38"/></g></svg>`;

  // ---------- Données ----------
  let recu = null, enCours = false;
  const racine = () => document.getElementById("kkRacine");
  function afficher() {
    const z = racine(); if (!z || !recu) return;
    const joueurs = recu.joueurs, matchs = recu.matchs, S = bilans(joueurs, matchs);
    const classes = Object.values(S).filter((s) => s.j).sort((a, b) => b.v - a.v || b.v / b.j - a.v / a.j || b.j - a.j);
    const dernier = Math.max(0, ...matchs.map((m) => m.t));
    const jour = dernier ? new Date(dernier).toLocaleDateString(document.documentElement.lang === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";
    z.querySelector(".kk-infos").innerHTML = matchs.length ? `<span><b>${matchs.length}</b> matchs joués</span><span>Dernier match : <b translate="no">${jour}</b></span>` : "";
    z.querySelector(".kk-corps").innerHTML = !classes.length ? `<p class="kk-vide">Aucun match pour l'instant. Le classement se remplira dès la première partie.</p>` : `
      <section class="kk-classement" aria-label="Classement"><ol class="kk-podium">${PELOUSE}${classes.slice(0, 3).map(marche).join("")}</ol>
        ${classes.length > 3 ? `<ol class="kk-suite" start="4">${classes.slice(3).map((s, i) => ligne(s, i + 3, classes[0].v || 1)).join("")}</ol>` : ""}
        <p class="kk-legende"><span class="kk-forme" aria-hidden="true"><i class="g"></i></span> gagné <span class="kk-forme" aria-hidden="true"><i></i></span> perdu, sur les 5 derniers matchs</p></section>
      <section class="kk-joueurs"><div class="kk-titre"><h2>Les cartes</h2><p>Touche une carte pour la retourner.</p></div><div class="kk-grille">${cartes(S).map(carte).join("")}</div></section>`;
  }
  async function charger() {
    if (enCours || !racine()) return; enCours = true;
    try {
      const r = await fetch(API, { cache: "no-store" }); if (!r.ok) throw new Error(r.status);
      const d = await r.json(), v = d.valeur || {};
      if (!recu || recu.maj !== d.maj) {
        recu = { maj: d.maj,
          joueurs: (Array.isArray(v.players) ? v.players : []).filter((p) => p && p.name).map((p) => ({ ...p, id: n(p.id), name: String(p.name).slice(0, 24), rank: n(p.rank) })),
          matchs: (Array.isArray(v.matches) ? v.matches : []).filter(Boolean).map((m) => ({ ...m, t: n(m.t), sb: n(m.sb), so: n(m.so) })) };
        afficher();
      }
    } catch { const z = racine(); if (z && !recu) { z.querySelector(".kk-corps").innerHTML = `<p class="kk-vide">Le classement ne répond pas pour l'instant. <button type="button" class="btn petit" data-kk-relancer>Réessayer</button></p>`; } }
    enCours = false;
  }
  setInterval(() => { if (!document.hidden) charger(); }, 60000);

  PAGES.kickoff = () => {
    setTimeout(() => { afficher(); charger(); }, 0);
    return `<div class="kk conteneur" id="kkRacine"><header class="kk-entete"><div><p class="etiquette">Rocket League entre collègues</p><h1 translate="no">Kickoff du midi</h1></div><p class="kk-infos"></p></header>
      <div class="kk-corps"><div class="kk-attente" role="status" aria-label="Chargement du classement"></div></div></div>`;
  };

  // ---------- Gestes : retourner et incliner les cartes ----------
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-kk-relancer]")) return charger();
    const c = e.target.closest(".kk-carte"); if (!c) return;
    c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"));
  });
  if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let active = null;
    const lacher = () => { if (active) { active.style.cssText = ""; active = null; } };
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest?.(".kk-carte"); if (c !== active) lacher(); if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; active = c;
      c.style.cssText = `--rx:${(-y * 14).toFixed(1)}deg;--ry:${(x * 14).toFixed(1)}deg;--mx:${(x * 100 + 50).toFixed(0)}%`;
    }, { passive: true });
  }
})();
