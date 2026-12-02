// =========================================================
// BS arcade center : la salle d'arcade en 3D (fond vivant) et les effets au survol.
// Moteur WebGL écrit à la main (aucune bibliothèque) : jetons, dés, gemmes, anneaux,
// étoiles et cubes pixel flottent, éclairés par trois lumières colorées qui tournent.
// La souris les repousse, le défilement les fait tourner, un clic envoie une onde de choc,
// et la fiche d'un jeu teinte toute la salle à sa couleur.
// =========================================================
(() => {
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactile = matchMedia("(hover: none), (pointer: coarse)").matches;
  const html = document.documentElement;
  html.classList.add("design-neo");
  if (!tactile) html.classList.add("souris-fine");

  // ---------- Petites maths 3D ----------
  const M4 = {
    persp(f, a, n, l) { const t = 1 / Math.tan(f / 2), d = 1 / (n - l); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) * d, -1, 0, 0, 2 * l * n * d, 0]; },
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    regard(e, c) {
      let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; const lz = Math.hypot(...z); z = z.map((v) => v / lz);
      let x = [z[2], 0, -z[0]]; const lx = Math.hypot(...x) || 1; x = x.map((v) => v / lx);
      const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
    },
    // rotation autour d'un axe + échelle + position
    objet(ax, an, s, p) {
      const [x, y, z] = ax, c = Math.cos(an), n = Math.sin(an), t = 1 - c;
      return [(t * x * x + c) * s, (t * x * y + n * z) * s, (t * x * z - n * y) * s, 0, (t * x * y - n * z) * s, (t * y * y + c) * s, (t * y * z + n * x) * s, 0, (t * x * z + n * y) * s, (t * y * z - n * x) * s, (t * z * z + c) * s, 0, p[0], p[1], p[2], 1];
    },
  };
  const hex = (h) => { const n = parseInt(h.replace("#", ""), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const melange = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // ---------- Formes (positions + normales entrelacées) ----------
  const F = {};
  const plein = (tri) => new Float32Array(tri);
  F.sphere = (() => { const o = [], N = 22, M = 14, p = (i, j) => { const u = i / N * Math.PI * 2, v = j / M * Math.PI, x = Math.sin(v) * Math.cos(u), y = Math.cos(v), z = Math.sin(v) * Math.sin(u); return [x, y, z, x, y, z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); o.push(...a, ...b, ...c, ...a, ...c, ...d); } return plein(o); })();
  F.tore = (() => { const o = [], N = 30, M = 12, R = 1, r = .34, p = (i, j) => { const u = i / N * Math.PI * 2, v = j / M * Math.PI * 2, cx = Math.cos(u), sx = Math.sin(u); return [(R + r * Math.cos(v)) * cx, r * Math.sin(v), (R + r * Math.cos(v)) * sx, Math.cos(v) * cx, Math.sin(v), Math.cos(v) * sx]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); o.push(...a, ...c, ...b, ...a, ...d, ...c); } return plein(o); })();
  // Jeton d'arcade : disque épais à tranche crantée et faces légèrement creusées
  F.jeton = (() => { const o = [], N = 48, h = .22, rr = (u) => 1 + .035 * Math.sign(Math.sin(u * 24)) * .5;
    for (let i = 0; i < N; i++) { const u0 = i / N * Math.PI * 2, u1 = (i + 1) / N * Math.PI * 2, c0 = Math.cos(u0), s0 = Math.sin(u0), c1 = Math.cos(u1), s1 = Math.sin(u1), r0 = rr(u0), r1 = rr(u1);
      o.push(c0 * r0, -h, s0 * r0, c0, 0, s0, c1 * r1, h, s1 * r1, c1, 0, s1, c1 * r1, -h, s1 * r1, c1, 0, s1, c0 * r0, -h, s0 * r0, c0, 0, s0, c0 * r0, h, s0 * r0, c0, 0, s0, c1 * r1, h, s1 * r1, c1, 0, s1);
      for (const [y, ny] of [[h, 1], [-h, -1]]) {
        const ri = .72, yi = y * .7;
        o.push(c0 * r0, y, s0 * r0, 0, ny, 0, c1 * r1, y, s1 * r1, 0, ny, 0, c1 * ri, yi, s1 * ri, 0, ny, 0, c0 * r0, y, s0 * r0, 0, ny, 0, c1 * ri, yi, s1 * ri, 0, ny, 0, c0 * ri, yi, s0 * ri, 0, ny, 0);
        o.push(0, yi, 0, 0, ny, 0, c0 * ri, yi, s0 * ri, 0, ny, 0, c1 * ri, yi, s1 * ri, 0, ny, 0);
      } }
    return plein(o); })();
  // Dé arrondi (super-ellipsoïde)
  F.de = (() => { const o = [], N = 20, M = 14, e = .28, sg = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
    const p = (i, j) => { const u = i / N * Math.PI * 2 - Math.PI, v = j / M * Math.PI - Math.PI / 2, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
      const x = sg(cv, e) * sg(cu, e), y = sg(sv, e), z = sg(cv, e) * sg(su, e), nx = sg(cv, 2 - e) * sg(cu, 2 - e), ny = sg(sv, 2 - e), nz = sg(cv, 2 - e) * sg(su, 2 - e), l = Math.hypot(nx, ny, nz) || 1; return [x, y, z, nx / l, ny / l, nz / l]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); o.push(...a, ...c, ...b, ...a, ...d, ...c); } return plein(o); })();
  // Gemme taillée (icosaèdre à facettes)
  F.gemme = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); });
    const I = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], o = [];
    for (const [a, b, c] of I) { const A = V[a], B = V[b], C = V[c], n = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3], l = Math.hypot(...n); [A, B, C].forEach((p) => o.push(...p, ...n.map((x) => x / l))); }
    return plein(o); })();
  // Étoile épaisse à 5 branches
  F.etoile = (() => { const o = [], h = .26, P = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
    for (let i = 0; i < 10; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 10];
      o.push(0, 0, h, 0, 0, 1, x0, y0, h * .4, 0, 0, 1, x1, y1, h * .4, 0, 0, 1, 0, 0, -h, 0, 0, -1, x1, y1, -h * .4, 0, 0, -1, x0, y0, -h * .4, 0, 0, -1);
      const nx = y1 - y0, ny = -(x1 - x0), l = Math.hypot(nx, ny); o.push(x0, y0, h * .4, nx / l, ny / l, 0, x0, y0, -h * .4, nx / l, ny / l, 0, x1, y1, -h * .4, nx / l, ny / l, 0, x0, y0, h * .4, nx / l, ny / l, 0, x1, y1, -h * .4, nx / l, ny / l, 0, x1, y1, h * .4, nx / l, ny / l, 0); }
    // facettes du dessus/dessous en pointe : normales inclinées
    for (let k = 0; k < o.length; k += 6) if (Math.abs(o[k + 5]) === 1 && (o[k] || o[k + 1])) { o[k + 3] = o[k] * .5; o[k + 4] = o[k + 1] * .5; const l = Math.hypot(o[k + 3], o[k + 4], o[k + 5]); o[k + 3] /= l; o[k + 4] /= l; o[k + 5] /= l; }
    return plein(o); })();
  // Cube pixel (arêtes nettes)
  F.cube = (() => { const o = [], f = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const n of f) { const a = n.findIndex((v) => v), u = [0, 0, 0], v = [0, 0, 0]; u[(a + 1) % 3] = 1; v[(a + 2) % 3] = 1; const s = n[a];
      const c = (i, j) => [n[0] + u[0] * i + v[0] * j, n[1] + u[1] * i + v[1] * j, n[2] + u[2] * i + v[2] * j].map((x) => x * .75);
      const q = s > 0 ? [c(-1, -1), c(1, -1), c(1, 1), c(-1, -1), c(1, 1), c(-1, 1)] : [c(-1, -1), c(1, 1), c(1, -1), c(-1, -1), c(-1, 1), c(1, 1)];
      q.forEach((p) => o.push(...p, ...n)); } return plein(o); })();
  // ----- Formes du monde de jour -----
  // Nuage : grappe de boules fusionnées
  F.nuage = (() => { const o = [], s = F.sphere, B = [[0, 0, 0, 1], [-1.05, -.2, .1, .72], [1.05, -.22, -.05, .78], [-.45, .45, .2, .7], [.5, .5, -.1, .62], [1.7, -.4, 0, .48], [-1.7, -.42, 0, .45]];
    for (const [x, y, z, r] of B) for (let k = 0; k < s.length; k += 6) o.push(s[k] * r + x, s[k + 1] * r * .85 + y, s[k + 2] * r * .9 + z, s[k + 3], s[k + 4], s[k + 5]);
    for (let k = 0; k < o.length; k += 6) { o[k] *= .62; o[k + 1] *= .62; o[k + 2] *= .62; } return plein(o); })();
  // Ballon : boule étirée + petit nœud
  F.ballon = (() => { const o = [], s = F.sphere;
    for (let k = 0; k < s.length; k += 6) { const y = s[k + 1], w = 1 - Math.max(0, -y) * .22; o.push(s[k] * w * .82, y * 1.02, s[k + 2] * w * .82, s[k + 3], s[k + 4] * .8, s[k + 5]); }
    const N = 10; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2; o.push(0, -1.0, 0, 0, -1, 0, Math.cos(a0) * .14, -1.2, Math.sin(a0) * .14, Math.cos(a0), -.3, Math.sin(a0), Math.cos(a1) * .14, -1.2, Math.sin(a1) * .14, Math.cos(a1), -.3, Math.sin(a1)); }
    return plein(o); })();
  // Bonbon berlingot (losange arrondi)
  F.bonbon = (() => { const o = [], N = 16, M = 10, p = (i, j) => { const u = i / N * Math.PI * 2, v = j / M * Math.PI, r = Math.pow(Math.sin(v), .7), x = r * Math.cos(u), y = Math.cos(v) * 1.25, z = r * Math.sin(u); const n = [Math.sin(v) * Math.cos(u), Math.cos(v) * .8, Math.sin(v) * Math.sin(u)], l = Math.hypot(...n) || 1; return [x * .8, y * .8, z * .8, n[0] / l, n[1] / l, n[2] / l]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); o.push(...a, ...b, ...c, ...a, ...c, ...d); } return plein(o); })();

  // ---------- La scène ----------
  const PAL = { rose: "#ff2e88", cyan: "#19e3ff", or: "#ffc93c", vert: "#b4ff39", violet: "#9b5cff", chrome: "#e9e6ff", orange: "#ff7a2e" };
  const RECETTE = [
    ["jeton", "or", .9, .9], ["jeton", "rose", .8, .8], ["jeton", "cyan", .7, .8], ["jeton", "or", .55, .9],
    ["de", "chrome", .75, .5], ["de", "rose", .6, .55], ["de", "violet", .55, .5],
    ["gemme", "cyan", .8, .95], ["gemme", "vert", .6, .95], ["gemme", "violet", .7, .95],
    ["tore", "rose", .85, .7], ["tore", "cyan", .65, .7], ["tore", "or", .5, .8],
    ["etoile", "or", .9, .8], ["etoile", "vert", .6, .8], ["etoile", "rose", .55, .8],
    ["sphere", "chrome", .7, 1], ["sphere", "rose", .45, .7], ["sphere", "cyan", .5, .7], ["sphere", "vert", .35, .7],
    ["cube", "violet", .45, .4], ["cube", "cyan", .38, .4], ["cube", "orange", .42, .4], ["cube", "vert", .32, .4],
  ];
  // Le jour : une fête foraine en plein ciel, couleurs bonbon, ombrage « dessin animé »
  const PAL_J = { corail: "#ff6b57", ciel: "#41b6ff", menthe: "#3fe0a0", citron: "#ffd23f", lilas: "#a98bff", rose: "#ff86c8", blanc: "#ffffff", peche: "#ffa463" };
  const RECETTE_J = [
    ["nuage", "blanc", 1.5, .2, .05], ["nuage", "blanc", 1.2, .2, .04], ["nuage", "blanc", 1.7, .2, .03], ["nuage", "blanc", 1.0, .2, .06], ["nuage", "blanc", 1.3, .2, .05],
    ["ballon", "corail", .75, .9, .5], ["ballon", "ciel", .7, .9, .42], ["ballon", "citron", .65, .9, .55], ["ballon", "menthe", .7, .9, .47], ["ballon", "rose", .62, .9, .6], ["ballon", "lilas", .68, .9, .38],
    ["tore", "corail", .7, .7, .2], ["tore", "citron", .55, .7, .25], ["tore", "menthe", .6, .7, .18],
    ["bonbon", "rose", .6, .9, .3], ["bonbon", "lilas", .55, .9, .28], ["bonbon", "peche", .5, .9, .33],
    ["etoile", "citron", .7, .6, .22], ["etoile", "corail", .5, .6, .26],
    ["de", "ciel", .55, .5, .2], ["de", "blanc", .5, .5, .24], ["sphere", "peche", .5, .9, .3], ["sphere", "menthe", .4, .9, .35],
  ];
  const HAUT = 26; // hauteur du « couloir » d'objets qui défile sans fin
  let hasard = 7; const rnd = () => ((hasard = (hasard * 16807) % 2147483647) / 2147483647);
  const objets = RECETTE.map(([forme, coul, taille, brillance], i) => {
    const cote = i % 2 ? 1 : -1, x = cote * (5.6 + rnd() * 5.4), y = (i / RECETTE.length) * HAUT - HAUT / 2 + (rnd() - .5) * 2;
    const ax = [rnd() - .5, rnd() - .5, rnd() - .5], l = Math.hypot(...ax);
    return { forme, couleur: hex(PAL[coul]), taille: taille * .9, brillance, base: [x, y, -3 - rnd() * 7], ax: ax.map((v) => v / l), an: rnd() * 6, vit: .25 + rnd() * .5, phase: rnd() * 6, dx: 0, dy: 0, vx: 0, vy: 0, spin: 0 };
  });
  const objetsJour = RECETTE_J.map(([forme, coul, taille, brillance, monte], i) => {
    const nuage = forme === "nuage", cote = i % 2 ? 1 : -1, x = nuage ? (rnd() - .5) * 26 : cote * (4.8 + rnd() * 6.5), y = (i / RECETTE_J.length) * HAUT - HAUT / 2 + (rnd() - .5) * 2;
    const ax = nuage ? [0, 1, 0] : forme === "ballon" ? [rnd() * .3, 1, rnd() * .3] : [rnd() - .5, rnd() - .5, rnd() - .5], l = Math.hypot(...ax);
    return { forme, couleur: hex(PAL_J[coul]), taille, brillance, monte, nuage, base: [x, y, nuage ? -9 - rnd() * 6 : -2.5 - rnd() * 6], ax: ax.map((v) => v / l), an: rnd() * 6, vit: .2 + rnd() * .4, phase: rnd() * 6, dx: 0, dy: 0, vx: 0, vy: 0, spin: 0 };
  });

  // ---------- Le ciel vivant (derrière la 3D) : deux mondes complets, nuit et jour ----------
  const ciel = document.createElement("div");
  ciel.className = "ciel"; ciel.setAttribute("aria-hidden", "true");
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  ciel.innerHTML = `<div class="ciel-nuit">
      <div class="aurore"></div>
      ${rep(8, (i) => `<i class="filante" style="--i:${i};--x:${(i * 37) % 100}%;--y:${(i * 23) % 45}%;--d:${5 + (i % 4) * 2.3}s;--r:${-28 - (i % 3) * 9}deg"></i>`)}
      ${rep(4, (i) => `<i class="laser" style="--i:${i}"></i>`)}
      <div class="enseignes">${["JEU", "BONUS", "x2", "WIN", "★"].map((t, i) => `<b style="--i:${i}">${t}</b>`).join("")}</div>
      <div class="grille-sol"><div></div></div>
    </div>
    <div class="ciel-jour">
      <div class="soleil"><i></i><b></b></div>
      ${rep(7, (i) => `<i class="nuage-css" style="--i:${i};--y:${6 + (i * 13) % 55}%;--d:${60 + (i % 4) * 22}s;--s:${.6 + (i % 3) * .35}"></i>`)}
      ${rep(4, (i) => `<i class="avion-papier" style="--i:${i};--y:${12 + i * 17}%;--d:${16 + i * 5}s"></i>`)}
      ${rep(5, (i) => `<i class="oiseau" style="--i:${i};--y:${8 + i * 9}%;--d:${22 + i * 4}s"></i>`)}
      ${rep(16, (i) => `<i class="confetti" style="--i:${i};--x:${(i * 61) % 100}%;--d:${9 + (i % 5) * 2.5}s;--c:${["#ff6b57", "#41b6ff", "#ffd23f", "#3fe0a0", "#ff86c8", "#a98bff"][i % 6]}"></i>`)}
      <div class="vagues"><i></i><i></i></div>
    </div>`;
  document.body.prepend(ciel);

  // ---------- WebGL ----------
  const canvas = document.createElement("canvas");
  canvas.id = "salle3d"; canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
  const etat = { fouet: null, mx: 0, my: 0, cx: 0, cy: 0, px: -1e4, py: -1e4, scroll: scrollY, vitScroll: 0, teinte: null, teinteCible: null, actif: true, t0: performance.now(), sombre: true, ondes: [] };
  window.BS_SALLE = { teinter(c) { etat.teinteCible = c ? hex(c) : null; }, fouet(dir) { etat.fouet = { t: performance.now(), dir: dir || 1 }; } };
  if (!gl) { canvas.remove(); html.classList.add("sans-3d"); }
  else {
    const VS = `attribute vec3 aP; attribute vec3 aN; uniform mat4 uM, uV, uP; varying vec3 vN, vW; varying float vD;
      void main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = normalize(mat3(uM) * aN); vec4 v = uV * w; vD = -v.z; gl_Position = uP * v; }`;
    const FS = `precision mediump float; varying vec3 vN, vW; varying float vD;
      uniform vec3 uC, uCam, uL0, uL1, uL2, uC0, uC1, uC2, uFond; uniform float uBr, uBrume, uJour;
      vec3 lum(vec3 p, vec3 c, vec3 n, vec3 v){ vec3 d = p - vW; float r = length(d); d /= r; float a = 1.0 / (1.0 + r * r * .012);
        float di = max(dot(n, d), 0.0); float sp = pow(max(dot(n, normalize(d + v)), 0.0), 18.0 + uBr * 70.0);
        return c * a * (di * uC + sp * (0.35 + uBr * 1.4)); }
      void main(){ vec3 n = normalize(vN); vec3 v = normalize(uCam - vW); if (dot(n, v) < 0.0) n = -n;
        if (uJour > .5) {
          vec3 s = normalize(vec3(-.55, .8, .55)); float d = max(dot(n, s), 0.0); float b = d > .55 ? 1.0 : d > .18 ? .78 : .56;
          float sp = step(.55, pow(max(dot(n, normalize(s + v)), 0.0), 50.0)) * uBr;
          vec3 c = uC * b + vec3(1.0) * sp * .55 + mix(vec3(.25, .3, .55), vec3(.55, .75, 1.0), n.y * .5 + .5) * .12;
          float fr = 1.0 - max(dot(n, v), 0.0); c = mix(c, vec3(.11, .08, .27), smoothstep(.74, .8, fr) * step(.3, uBr));
          float f = clamp((vD - 10.0) / uBrume, 0.0, 1.0); gl_FragColor = vec4(mix(c, uFond, f * .75), 1.0); return; }
        float hemi = n.y * .5 + .5; vec3 amb = uC * mix(vec3(.10, .06, .22), vec3(.32, .26, .5), hemi) * (1.0 + uJour * 1.4);
        vec3 c = amb + lum(uL0, uC0, n, v) + lum(uL1, uC1, n, v) + lum(uL2, uC2, n, v);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0); c += fr * mix(uC1, uC0, n.y * .5 + .5) * (.55 + uBr * .6);
        c += uC * pow(1.0 - abs(n.y), 6.0) * .06;
        float f = clamp((vD - 9.0) / uBrume, 0.0, 1.0); c = mix(c, uFond, f * .85);
        gl_FragColor = vec4(pow(c, vec3(.9)), 1.0); }`;
    // Halos lumineux et poussière d'étoiles (points additifs)
    const VS2 = `attribute vec3 aP; attribute float aT; uniform mat4 uV, uP; uniform float uH, uTemps; varying float vA; varying vec3 vC; uniform vec3 uC0, uC1, uC2; uniform mediump float uJour;
      void main(){ vec4 v = uV * vec4(aP, 1.0); gl_Position = uP * v; float big = step(5.0, aT);
        float tw = .55 + .45 * sin(uTemps * (1.0 + fract(aT * 7.3) * 2.0) + aT * 40.0);
        gl_PointSize = mix((1.2 + fract(aT * 3.1) * 2.4) * tw, 260.0, big) * uH / -v.z * mix(6.0, 1.0, big);
        vA = mix(.9 * tw, .55, big); vC = mix(vec3(1.0, .95, 1.0), aT > 7.0 ? uC2 : aT > 6.0 ? uC1 : uC0, big);
        if (uJour > .5) { gl_PointSize = (6.0 + fract(aT * 3.1) * 16.0) * uH / -v.z * 6.0; vA = .75; float k = fract(aT * 5.7);
          vC = k < .25 ? vec3(1.0, .55, .75) : k < .5 ? vec3(.45, .8, 1.0) : k < .75 ? vec3(1.0, .85, .35) : vec3(.5, .95, .75); } }`;
    const FS2 = `precision mediump float; varying float vA; varying vec3 vC; uniform float uJour; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.0;
      if (uJour > .5) { float bord = smoothstep(.7, .84, r) * smoothstep(1.0, .9, r); float reflet = smoothstep(.28, .0, length(d - vec2(-.16, -.16))) * .9; float a = clamp(bord + reflet + .12 * step(r, .9), 0.0, 1.0) * vA; gl_FragColor = vec4(mix(vC, vec3(1.0), reflet) * a, a); return; }
      float a = smoothstep(1.0, 0.0, r); a *= a; gl_FragColor = vec4(vC * a * vA, a * vA); }`;
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); return p; };
    const P = prog(VS, FS), P2 = prog(VS2, FS2);
    const loc = (p, n) => gl.getUniformLocation(p, n);
    const U = Object.fromEntries(["uM", "uV", "uP", "uC", "uCam", "uL0", "uL1", "uL2", "uC0", "uC1", "uC2", "uFond", "uBr", "uBrume", "uJour"].map((n) => [n, loc(P, n)]));
    const U2 = Object.fromEntries(["uV", "uP", "uH", "uTemps", "uC0", "uC1", "uC2", "uJour"].map((n) => [n, loc(P2, n)]));
    const tampons = {};
    for (const [nom, d] of Object.entries(F)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); tampons[nom] = { b, n: d.length / 6 }; }
    // étoiles : 260 points répartis dans le couloir + 3 halos (aT = 5, 6, 7 → couleurs des lumières)
    const NB = 260, etoiles = new Float32Array((NB + 3) * 4);
    for (let i = 0; i < NB; i++) etoiles.set([(rnd() - .5) * 40, (rnd() - .5) * HAUT * 1.4, -6 - rnd() * 18, rnd() * 4.9], i * 4);
    const bEt = gl.createBuffer();
    const aP = gl.getAttribLocation(P, "aP"), aN = gl.getAttribLocation(P, "aN"), aP2 = gl.getAttribLocation(P2, "aP"), aT2 = gl.getAttribLocation(P2, "aT");
    let L = 1, H = 1;
    let qualite = 1;
    const taille = () => { const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5) * qualite; L = innerWidth; H = innerHeight; canvas.width = Math.round(L * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); };
    taille(); addEventListener("resize", taille);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const couleursBase = [hex(PAL.rose), hex(PAL.cyan), hex(PAL.or)];
    let lumieres = couleursBase.map((c) => c.slice());
    let projVue = null;
    // position écran d'un point du monde (pour la répulsion de la souris)
    const ecran = (p) => { const m = projVue; const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(x / w * .5 + .5) * L, (1 - (y / w * .5 + .5)) * H]; };

    const dessiner = (now) => {
      const t = (now - etat.t0) / 1000;
      etat.sombre = html.classList.contains("theme-sombre");
      // caméra : suit le défilement (couloir sans fin) et la souris
      etat.cx += (etat.mx - etat.cx) * .05; etat.cy += (etat.my - etat.cy) * .05;
      etat.vitScroll *= .92;
      const camY = -etat.scroll * .006;
      // « coup de caméra » quand on change de mode : la caméra file sur le côté puis revient
      let fx = 0, fy = 0;
      if (etat.fouet) { const p = (now - etat.fouet.t) / 1100; if (p >= 1) etat.fouet = null; else { const e = Math.sin(p * Math.PI); fx = etat.fouet.dir * 24 * e * (1 - p * .35); fy = Math.sin(p * Math.PI * 2) * 2.5; } }
      const jourCam = etat.sombre ? 0 : 1;
      const balance = jourCam ? Math.sin(t * .35) * .9 : 0;
      const cam = [etat.cx * 1.6 + fx + balance, camY + etat.cy * -1.0 + fy + jourCam * 1.2, 14 - jourCam * 1.5];
      const V = M4.regard(cam, [etat.cx * .4 + fx * 1.25, camY + etat.cy * -.2 + jourCam * 2, -4]), Pm = M4.persp(jourCam ? .86 : .78, L / H, .5, 60);
      projVue = M4.mul(Pm, V);
      // teinte de la salle (fiche de jeu, carte survolée)
      const cible0 = etat.teinteCible || couleursBase[0];
      lumieres[0] = melange(lumieres[0], cible0, .04);
      lumieres[1] = melange(lumieres[1], etat.teinteCible ? melange(couleursBase[1], etat.teinteCible, .45) : couleursBase[1], .04);
      const Lp = [[Math.cos(t * .23) * 9, camY + Math.sin(t * .31) * 6, 4 + Math.sin(t * .2) * 3], [Math.cos(t * .19 + 2) * 10, camY + Math.sin(t * .27 + 1) * 7, 3], [Math.sin(t * .15) * 6, camY + 6 + Math.cos(t * .21) * 3, 6]];
      const jour = etat.sombre ? 0 : 1, fond = etat.sombre ? [.03, .02, .1] : [.78, .9, 1];
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P);
      gl.uniformMatrix4fv(U.uV, false, V); gl.uniformMatrix4fv(U.uP, false, Pm);
      gl.uniform3fv(U.uCam, cam); gl.uniform3fv(U.uL0, Lp[0]); gl.uniform3fv(U.uL1, Lp[1]); gl.uniform3fv(U.uL2, Lp[2]);
      const k = etat.sombre ? 1.15 : .8;
      gl.uniform3fv(U.uC0, lumieres[0].map((v) => v * 2.2 * k)); gl.uniform3fv(U.uC1, lumieres[1].map((v) => v * 2 * k)); gl.uniform3fv(U.uC2, lumieres[2].map((v) => v * 1.8 * k));
      gl.uniform3fv(U.uFond, fond); gl.uniform1f(U.uBrume, 16); gl.uniform1f(U.uJour, jour);
      gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
      let courant = null;
      const sx = etat.px, sy = etat.py;
      for (const o of (jour ? objetsJour : objets)) {
        // couloir sans fin : on replace l'objet autour de la caméra (le jour, tout s'envole doucement)
        let y = o.base[1] + (jour && !reduit ? t * (o.monte || 0) : 0);
        const rel = ((y - camY) % HAUT + HAUT * 1.5) % HAUT - HAUT / 2; y = camY + rel;
        const bob = Math.sin(t * o.vit + o.phase) * .45;
        const derive = jour ? (o.nuage ? ((o.base[0] + t * .35 + 30) % 60) - 30 - o.base[0] : Math.sin(t * o.vit * .7 + o.phase) * .8) : 0;
        const p = [o.base[0] + o.dx + derive, y + bob + o.dy, o.base[2]];
        // répulsion de la souris (en pixels écran → monde)
        if (!reduit) {
          const [ex, ey] = ecran(p), ddx = ex - sx, ddy = ey - sy, d = Math.hypot(ddx, ddy), R = 210;
          if (d < R && d > 1) { const f = (1 - d / R) ** 2 * .9; o.vx += ddx / d * f * .07; o.vy -= ddy / d * f * .07; o.spin += f * .05; }
          for (const w of etat.ondes) { const age = (now - w.t) / 1000, ray = age * 1400, dd = Math.hypot(ex - w.x, ey - w.y); if (Math.abs(dd - ray) < 90 && dd > 1) { const f = (1 - Math.abs(dd - ray) / 90) * .5; o.vx += (ex - w.x) / dd * f * .12; o.vy -= (ey - w.y) / dd * f * .12; o.spin += f * .12; } }
          o.vx += -o.dx * .012; o.vy += -o.dy * .012; o.vx *= .9; o.vy *= .9; o.dx += o.vx; o.dy += o.vy;
        }
        o.spin *= .96;
        o.an += (reduit ? 0 : (o.nuage ? .0006 : o.forme === "ballon" ? .003 : .004 + o.vit * .006) + Math.abs(etat.vitScroll) * .0009 + o.spin * .05);
        const s = o.taille * (o.forme === "tore" ? .9 : 1);
        gl.uniformMatrix4fv(U.uM, false, o.forme === "ballon" ? M4.objet([Math.sin(t * .6 + o.phase) * .25, 1, 0].map((v, k, a) => v / Math.hypot(...a)), o.an, s, p) : M4.objet(o.ax, o.an, s, p));
        gl.uniform3fv(U.uC, o.couleur); gl.uniform1f(U.uBr, o.brillance);
        if (courant !== o.forme) { courant = o.forme; const tb = tampons[o.forme]; gl.bindBuffer(gl.ARRAY_BUFFER, tb.b); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12); }
        gl.drawArrays(gl.TRIANGLES, 0, tampons[o.forme].n);
      }
      etat.ondes = etat.ondes.filter((w) => now - w.t < 1600);
      // halos + étoiles
      gl.disableVertexAttribArray(aN);
      gl.useProgram(P2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, jour ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); gl.depthMask(false);
      for (let i = 0; i < 3; i++) etoiles.set([...Lp[i], 5 + i + .5], (NB + i) * 4);
      if (jour && !reduit) for (let i = 0; i < NB; i += 3) etoiles[i * 4 + 1] += .012 + (i % 7) * .002;
      for (let i = 0; i < NB; i++) { const yy = etoiles[i * 4 + 1]; const H2 = HAUT * 1.4; etoiles[i * 4 + 1] = camY + (((yy - camY) % H2) + H2 * 1.5) % H2 - H2 / 2; }
      gl.bindBuffer(gl.ARRAY_BUFFER, bEt); gl.bufferData(gl.ARRAY_BUFFER, etoiles, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aP2); gl.vertexAttribPointer(aP2, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(aT2); gl.vertexAttribPointer(aT2, 1, gl.FLOAT, false, 16, 12);
      gl.uniformMatrix4fv(U2.uV, false, V); gl.uniformMatrix4fv(U2.uP, false, Pm); gl.uniform1f(U2.uH, canvas.height / 900); gl.uniform1f(U2.uTemps, t); gl.uniform1f(U2.uJour, jour);
      gl.uniform3fv(U2.uC0, lumieres[0].map((v) => v * (etat.sombre ? .5 : .35))); gl.uniform3fv(U2.uC1, lumieres[1].map((v) => v * (etat.sombre ? .45 : .3))); gl.uniform3fv(U2.uC2, lumieres[2].map((v) => v * (etat.sombre ? .4 : .3)));
      // la nuit : poussière d'étoiles + halos ; le jour : une bulle de savon sur trois
      if (etat.sombre) gl.drawArrays(gl.POINTS, 0, NB + 3);
      else for (let i = 0; i < NB; i += 3) gl.drawArrays(gl.POINTS, i, 1);
      gl.disableVertexAttribArray(aT2); gl.disable(gl.BLEND); gl.depthMask(true);
    };
    // Boucle : s'arrête quand l'onglet est caché ou qu'un jeu est ouvert (pas de lag pendant les parties)
    const lecteur = () => document.getElementById("lecteur");
    // Qualité adaptative : si l'appareil peine, on baisse la résolution puis on dessine une image sur deux
    let mesures = [], derniere = 0, economie = 0, saut = false;
    const boucle = (now) => {
      const enPause = document.hidden || (lecteur() && lecteur().open);
      if (!enPause) {
        if (derniere && now - derniere < 200) { mesures.push(now - derniere); if (mesures.length >= 90) { const moy = mesures.reduce((a, b) => a + b) / mesures.length; mesures = []; if (moy > 26 && economie < 2) { economie++; if (economie === 1) { qualite = .75; taille(); } } } }
        derniere = now; saut = !saut;
        if (economie < 2 || saut) dessiner(now);
      } else derniere = 0;
      if (!reduit) requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
    if (reduit) { addEventListener("resize", () => requestAnimationFrame(dessiner)); new MutationObserver(() => requestAnimationFrame(dessiner)).observe(html, { attributes: true, attributeFilter: ["class"] }); }
    addEventListener("scroll", () => { const y = scrollY; etat.vitScroll += (y - etat.scroll) * .4; etat.scroll = y; if (reduit) requestAnimationFrame(dessiner); }, { passive: true });
  }

  // ---------- Souris : caméra, lumière qui suit, curseur lumineux ----------
  addEventListener("pointermove", (e) => {
    etat.mx = e.clientX / innerWidth * 2 - 1; etat.my = e.clientY / innerHeight * 2 - 1; etat.px = e.clientX; etat.py = e.clientY;
    html.style.setProperty("--mx", e.clientX + "px"); html.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });
  addEventListener("pointerleave", () => { etat.px = etat.py = -1e4; });
  // Clic dans le vide : onde de choc qui chasse les objets + anneau lumineux
  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, select, textarea, label, dialog, .carte-jeu, [role=button]")) return;
    etat.ondes.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (reduit) return;
    const r = document.createElement("span"); r.className = "onde-choc"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
    document.body.appendChild(r); setTimeout(() => r.remove(), 900);
  });

  if (!tactile && !reduit) {
    const point = document.createElement("div"), anneau = document.createElement("div");
    point.className = "curseur-point"; anneau.className = "curseur-anneau";
    document.body.append(point, anneau);
    let ax = innerWidth / 2, ay = innerHeight / 2, x = ax, y = ay;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; point.style.transform = `translate(${x}px, ${y}px)`; }, { passive: true });
    const suivre = () => { ax += (x - ax) * .18; ay += (y - ay) * .18; anneau.style.transform = `translate(${ax}px, ${ay}px)`; requestAnimationFrame(suivre); };
    requestAnimationFrame(suivre);
    const INTERACTIF = "a, button, [role=button], input, select, textarea, label, .carte-jeu, .donne-carte";
    document.addEventListener("pointerover", (e) => { const i = e.target.closest(INTERACTIF); html.classList.toggle("curseur-actif", !!i); html.classList.toggle("curseur-texte", !!e.target.closest("input, textarea")); });
    document.addEventListener("pointerdown", () => { anneau.classList.add("presse"); }); document.addEventListener("pointerup", () => anneau.classList.remove("presse"));
    // traînée d'étincelles quand la souris file vite
    let dernier = 0, lx = 0, ly = 0;
    addEventListener("pointermove", (e) => {
      const now = performance.now(), v = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
      if (v < 26 || now - dernier < 28 || document.getElementById("lecteur")?.open) return; dernier = now;
      const s = document.createElement("i"); s.className = "etincelle"; s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
      s.style.setProperty("--c", ["#ff2e88", "#19e3ff", "#ffc93c", "#b4ff39", "#9b5cff"][Math.floor(Math.random() * 5)]);
      s.style.setProperty("--dx", (Math.random() - .5) * 60 + "px"); s.style.setProperty("--dy", 20 + Math.random() * 40 + "px");
      document.body.appendChild(s); setTimeout(() => s.remove(), 750);
    }, { passive: true });
  }

  // ---------- Cartes qui s'inclinent en 3D avec reflet holographique ----------
  const INCLINABLE = ".carte-jeu, .donne-carte, .atout, .etape, .tuile, .jeu-visuel, .galerie-case, .mosaique-case, .prochain, .carte-reseau, .coordonnee, .carte-classement, .podium-carte, .pourtoi-jeu, .reprise, .chrono-carte";
  if (!tactile && !reduit) {
    let actuel = null;
    const relacher = (el) => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); el.classList.remove("incline"); };
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest(INCLINABLE);
      if (actuel && actuel !== el) { relacher(actuel); actuel = null; window.BS_SALLE.teinter(window.BS_TEINTE_PAGE || null); }
      if (!el) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const fort = el.matches(".jeu-visuel") ? 6 : el.matches(".carte-jeu, .donne-carte") ? 11 : 8;
      el.style.setProperty("--rx", ((.5 - y) * fort).toFixed(2) + "deg"); el.style.setProperty("--ry", ((x - .5) * fort).toFixed(2) + "deg");
      el.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      if (actuel !== el) {
        actuel = el; el.classList.add("incline");
        const c = getComputedStyle(el).getPropertyValue("--c").trim();
        if (/^#|^rgb|^hsl/.test(c)) window.BS_SALLE.teinter(couleurEnHex(c));
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => { if (actuel) relacher(actuel); }, true);
  }
  const couleurEnHex = (c) => {
    if (c.startsWith("#")) return c.length === 4 ? "#" + [...c.slice(1)].map((x) => x + x).join("") : c.slice(0, 7);
    const t = document.createElement("i"); t.style.color = c; document.body.appendChild(t); const m = getComputedStyle(t).color.match(/\d+/g); t.remove();
    return m ? "#" + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join("") : null;
  };

  // ---------- Boutons aimantés + éclaboussure de lumière au clic ----------
  const AIMANT = ".btn, .bouton-rond, .jouer-rapide, .bouton-fav, .puce, .donne-hasard, .nav a, .menu-lien, .pastille-reseau";
  if (!tactile && !reduit) {
    let cible = null;
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest(AIMANT);
      if (cible && cible !== el) { cible.style.removeProperty("--ax"); cible.style.removeProperty("--ay"); cible = null; }
      if (!el) return; cible = el;
      const r = el.getBoundingClientRect(), f = el.matches(".nav a") ? .12 : .28;
      el.style.setProperty("--ax", ((e.clientX - r.left - r.width / 2) * f).toFixed(1) + "px"); el.style.setProperty("--ay", ((e.clientY - r.top - r.height / 2) * f).toFixed(1) + "px");
      el.style.setProperty("--bx", (e.clientX - r.left) + "px"); el.style.setProperty("--by", (e.clientY - r.top) + "px");
    }, { passive: true });
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest(".btn, .bouton-rond, .puce, .jouer-rapide"); if (!el || reduit) return;
    const r = el.getBoundingClientRect(), o = document.createElement("span"); o.className = "eclabousse";
    o.style.left = e.clientX - r.left + "px"; o.style.top = e.clientY - r.top + "px"; el.appendChild(o); setTimeout(() => o.remove(), 700);
  });

  // ---------- La salle prend la couleur de la fiche du jeu ouverte ----------
  const majTeintePage = () => {
    const pj = document.querySelector("#vue .page-jeu, #vue [data-couleur].jeu-visuel, #vue .jeu-ambiance, #vue [data-teinte]");
    let c = null;
    if (pj) { const v = getComputedStyle(pj).getPropertyValue("--c").trim(); if (v) c = couleurEnHex(v); }
    window.BS_TEINTE_PAGE = c; window.BS_SALLE.teinter(c);
  };
  const vue = () => document.getElementById("vue");
  const obs = new MutationObserver(() => { clearTimeout(obs.t); obs.t = setTimeout(majTeintePage, 120); });
  const brancher = () => { if (vue()) { obs.observe(vue(), { childList: true, subtree: false, attributes: true }); majTeintePage(); } else setTimeout(brancher, 200); };
  brancher();

  // ---------- Titres : lettres qui ondulent au survol ----------
  const decouper = (h) => {
    if (h.dataset.decoupe || h.querySelector("*:not(.ton):not(br)") || h.textContent.length > 60) return;
    h.dataset.decoupe = 1;
    const morceaux = [...h.childNodes].map((n) => {
      const txt = n.textContent, cls = n.nodeType === 1 ? n.className : "";
      // chaque mot reste insécable (sinon le navigateur coupe au milieu d'un mot)
      let i = 0;
      const lettres = txt.split(/(\s+)/).map((mot) => /^\s+$/.test(mot) || !mot ? mot : `<span class="mot">${[...mot].map((c) => `<span class="lettre-onde" style="--l:${i++}">${c.replace(/[&<>]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[x])}</span>`).join("")}</span>`).join("");
      return n.nodeType === 1 && n.tagName === "BR" ? "<br>" : cls ? `<span class="${cls}">${lettres}</span>` : lettres;
    });
    h.setAttribute("aria-label", h.textContent); h.innerHTML = morceaux.join("");
    [...h.children].forEach((c) => c.setAttribute("aria-hidden", "true"));
  };
  const majTitres = () => document.querySelectorAll("#vue h1, #vue .section-tete h2").forEach(decouper);
  new MutationObserver(() => { clearTimeout(majTitres.t); majTitres.t = setTimeout(majTitres, 60); }).observe(document.documentElement, { childList: true, subtree: true });
})();
// La barre du navigateur (mobile) suit le thème jour / nuit
new MutationObserver(() => { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.classList.contains("theme-sombre") ? "#07051a" : "#f9f1ff"; }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
