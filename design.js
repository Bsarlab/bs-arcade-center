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
  // Réglages du visiteur (couleurs, souris, survol, fond, animations) : voir plus bas « Réglages »
  const REG_DEFAUT = { accent: "neon", perso: "#d2a65b", curseur: "halo", survol: "lueur", fond: "complet", anim: "normales", theme: "" };
  const cleReg = () => "bs-reglages:" + (window.BS_PROFIL?.id || "invite");
  let REG = { ...REG_DEFAUT };
  try { REG = { ...REG_DEFAUT, ...JSON.parse(localStorage.getItem(cleReg()) || localStorage.getItem("bs-reglages:invite") || "{}") }; } catch {}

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
  // ---------- La scène ----------
  const PAL = { rose: "#d2a65b", cyan: "#4db2cb", or: "#edc14e", vert: "#8dba7e", violet: "#dcba7f", chrome: "#e9e6ff", orange: "#ec7f41" };
  const RECETTE = [
    ["jeton", "or", .9, .9], ["jeton", "rose", .8, .8], ["jeton", "cyan", .7, .8], ["jeton", "or", .55, .9],
    ["de", "chrome", .75, .5], ["de", "rose", .6, .55], ["de", "violet", .55, .5],
    ["gemme", "cyan", .8, .95], ["gemme", "vert", .6, .95], ["gemme", "violet", .7, .95],
    ["tore", "rose", .85, .7], ["tore", "cyan", .65, .7], ["tore", "or", .5, .8],
    ["etoile", "or", .9, .8], ["etoile", "vert", .6, .8], ["etoile", "rose", .55, .8],
    ["sphere", "chrome", .7, 1], ["sphere", "rose", .45, .7], ["sphere", "cyan", .5, .7], ["sphere", "vert", .35, .7],
    ["cube", "violet", .45, .4], ["cube", "cyan", .38, .4], ["cube", "orange", .42, .4], ["cube", "vert", .32, .4],
  ];
  const HAUT = 26; // hauteur du « couloir » d'objets qui défile sans fin
  let hasard = 7; const rnd = () => ((hasard = (hasard * 16807) % 2147483647) / 2147483647);
  const objets = RECETTE.map(([forme, coul, taille, brillance], i) => {
    const cote = i % 2 ? 1 : -1, x = cote * (5.6 + rnd() * 5.4), y = (i / RECETTE.length) * HAUT - HAUT / 2 + (rnd() - .5) * 2;
    const ax = [rnd() - .5, rnd() - .5, rnd() - .5], l = Math.hypot(...ax);
    return { forme, couleur: hex(PAL[coul]), taille: taille * .9, brillance, base: [x, y, -3 - rnd() * 7], ax: ax.map((v) => v / l), an: rnd() * 6, vit: .25 + rnd() * .5, phase: rnd() * 6, dx: 0, dy: 0, vx: 0, vy: 0, spin: 0 };
  });
  // ---------- Le ciel vivant (derrière la 3D) : deux mondes complets, nuit et jour ----------
  const ciel = document.createElement("div");
  ciel.className = "ciel"; ciel.setAttribute("aria-hidden", "true");
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  ciel.innerHTML = `<div class="ciel-nuit">
      <div class="aurore"></div>
      ${rep(5, (i) => `<i class="filante" style="--i:${i};--x:${(i * 37) % 100}%;--y:${(i * 23) % 45}%;--d:${5 + (i % 4) * 2.3}s;--r:${-28 - (i % 3) * 9}deg"></i>`)}
      ${rep(3, (i) => `<i class="laser" style="--i:${i}"></i>`)}
      <div class="enseignes">${["JEU", "BONUS", "x2", "WIN", "★"].map((t, i) => `<b style="--i:${i}">${t}</b>`).join("")}</div>
      <div class="grille-sol"><div></div></div>
    </div>
    <div class="ciel-jour">
      <i class="halo h1"></i><i class="halo h2"></i><i class="halo h3"></i><i class="rayons"></i>
      ${rep(9, (i) => `<i class="bulle" style="--i:${i};--x:${(i * 37 + 7) % 96}%;--d:${16 + (i % 4) * 5}s;--s:${.5 + (i % 3) * .35}"></i>`)}
    </div>`;
  document.body.prepend(ciel);

  // ---------- WebGL ----------
  const canvas = document.createElement("canvas");
  canvas.id = "salle3d"; canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  // Observatoire : le ciel 3D vient de espace/scene3d.js (le même que Mon espace), l'ancienne salle d'arcade ne se dessine plus
  const gl = html.classList.contains("observatoire") ? null : canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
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
        if (uJour > 1.5) {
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
        if (uJour > 1.5) { gl_PointSize = (6.0 + fract(aT * 3.1) * 16.0) * uH / -v.z * 6.0; vA = .75; float k = fract(aT * 5.7);
          vC = k < .25 ? vec3(1.0, .55, .75) : k < .5 ? vec3(.45, .8, 1.0) : k < .75 ? vec3(1.0, .85, .35) : vec3(.5, .95, .75); } }`;
    const FS2 = `precision mediump float; varying float vA; varying vec3 vC; uniform float uJour; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.0;
      if (uJour > 1.5) { float bord = smoothstep(.7, .84, r) * smoothstep(1.0, .9, r); float reflet = smoothstep(.28, .0, length(d - vec2(-.16, -.16))) * .9; float a = clamp(bord + reflet + .12 * step(r, .9), 0.0, 1.0) * vA; gl_FragColor = vec4(mix(vC, vec3(1.0), reflet) * a, a); return; }
      float a = smoothstep(1.0, 0.0, r); a *= a; gl_FragColor = vec4(vC * a * vA, a * vA); }`;
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); return p; };
    const P = prog(VS, FS), P2 = prog(VS2, FS2);
    const loc = (p, n) => gl.getUniformLocation(p, n);
    const U = Object.fromEntries(["uM", "uV", "uP", "uC", "uCam", "uL0", "uL1", "uL2", "uC0", "uC1", "uC2", "uFond", "uBr", "uBrume", "uJour"].map((n) => [n, loc(P, n)]));
    const U2 = Object.fromEntries(["uV", "uP", "uH", "uTemps", "uC0", "uC1", "uC2", "uJour"].map((n) => [n, loc(P2, n)]));
    const tampons = {};
    for (const [nom, d] of Object.entries(F)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); tampons[nom] = { b, n: d.length / 6 }; }
    // étoiles : 260 points répartis dans le couloir + 3 halos (aT = 5, 6, 7 → couleurs des lumières)
    const NB = 200, etoiles = new Float32Array((NB + 3) * 4);
    for (let i = 0; i < NB; i++) etoiles.set([(rnd() - .5) * 40, (rnd() - .5) * HAUT * 1.4, -6 - rnd() * 18, rnd() * 4.9], i * 4);
    const bEt = gl.createBuffer();
    const aP = gl.getAttribLocation(P, "aP"), aN = gl.getAttribLocation(P, "aN"), aP2 = gl.getAttribLocation(P2, "aP"), aT2 = gl.getAttribLocation(P2, "aT");
    let L = 1, H = 1;
    let qualite = 1;
    const taille = () => { const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1 : 1.25) * qualite; L = innerWidth; H = innerHeight; canvas.width = Math.round(L * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); };
    taille(); addEventListener("resize", taille);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    let couleursBase = [hex(PAL.rose), hex(PAL.cyan), hex(PAL.or)];
    window.BS_SALLE.palette = (l) => { couleursBase = (l || [PAL.rose, PAL.cyan, PAL.or]).map(hex); };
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
      const cam = [etat.cx * 1.6 + fx + balance, camY + etat.cy * -1.0 + fy, 14];
      const V = M4.regard(cam, [etat.cx * .4 + fx * 1.25, camY + etat.cy * -.2, -4]), Pm = M4.persp(.78, L / H, .5, 60);
      projVue = M4.mul(Pm, V);
      // teinte de la salle (fiche de jeu, carte survolée)
      const cible0 = etat.teinteCible || couleursBase[0];
      lumieres[0] = melange(lumieres[0], cible0, .04);
      lumieres[1] = melange(lumieres[1], etat.teinteCible ? melange(couleursBase[1], etat.teinteCible, .45) : couleursBase[1], .04);
      const Lp = [[Math.cos(t * .23) * 9, camY + Math.sin(t * .31) * 6, 4 + Math.sin(t * .2) * 3], [Math.cos(t * .19 + 2) * 10, camY + Math.sin(t * .27 + 1) * 7, 3], [Math.sin(t * .15) * 6, camY + 6 + Math.cos(t * .21) * 3, 6]];
      const jour = etat.sombre ? 0 : 1, fond = etat.sombre ? [.03, .02, .1] : [.98, .94, 1];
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
      for (const o of objets) {
        // couloir sans fin : on replace l'objet autour de la caméra (le jour, tout s'envole doucement)
        let y = o.base[1];
        const rel = ((y - camY) % HAUT + HAUT * 1.5) % HAUT - HAUT / 2; y = camY + rel;
        const bob = Math.sin(t * o.vit + o.phase) * .45;
        const derive = jour ? Math.sin(t * o.vit * .7 + o.phase) * .7 : 0;
        const p = [o.base[0] + o.dx + derive, y + bob + o.dy, o.base[2]];
        // répulsion de la souris (en pixels écran → monde)
        if (!reduit) {
          const [ex, ey] = ecran(p), ddx = ex - sx, ddy = ey - sy, d = Math.hypot(ddx, ddy), R = 210;
          if (d < R && d > 1) { const f = (1 - d / R) ** 2 * .9; o.vx += ddx / d * f * .07; o.vy -= ddy / d * f * .07; o.spin += f * .05; }
          for (const w of etat.ondes) { const age = (now - w.t) / 1000, ray = age * 1400, dd = Math.hypot(ex - w.x, ey - w.y); if (Math.abs(dd - ray) < 90 && dd > 1) { const f = (1 - Math.abs(dd - ray) / 90) * .5; o.vx += (ex - w.x) / dd * f * .12; o.vy -= (ey - w.y) / dd * f * .12; o.spin += f * .12; } }
          o.vx += -o.dx * .012; o.vy += -o.dy * .012; o.vx *= .9; o.vy *= .9; o.dx += o.vx; o.dy += o.vy;
        }
        o.spin *= .96;
        o.an += (reduit ? 0 : (.004 + o.vit * .006) + Math.abs(etat.vitScroll) * .0009 + o.spin * .05);
        const s = o.taille * (o.forme === "tore" ? .9 : 1);
        gl.uniformMatrix4fv(U.uM, false, M4.objet(o.ax, o.an, s, p));
        gl.uniform3fv(U.uC, o.couleur); gl.uniform1f(U.uBr, o.brillance);
        if (courant !== o.forme) { courant = o.forme; const tb = tampons[o.forme]; gl.bindBuffer(gl.ARRAY_BUFFER, tb.b); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12); }
        gl.drawArrays(gl.TRIANGLES, 0, tampons[o.forme].n);
      }
      etat.ondes = etat.ondes.filter((w) => now - w.t < 1600);
      // halos + étoiles
      gl.disableVertexAttribArray(aN);
      gl.useProgram(P2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      for (let i = 0; i < 3; i++) etoiles.set([...Lp[i], 5 + i + .5], (NB + i) * 4);
      for (let i = 0; i < NB; i++) { const yy = etoiles[i * 4 + 1]; const H2 = HAUT * 1.4; etoiles[i * 4 + 1] = camY + (((yy - camY) % H2) + H2 * 1.5) % H2 - H2 / 2; }
      gl.bindBuffer(gl.ARRAY_BUFFER, bEt); gl.bufferData(gl.ARRAY_BUFFER, etoiles, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aP2); gl.vertexAttribPointer(aP2, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(aT2); gl.vertexAttribPointer(aT2, 1, gl.FLOAT, false, 16, 12);
      gl.uniformMatrix4fv(U2.uV, false, V); gl.uniformMatrix4fv(U2.uP, false, Pm); gl.uniform1f(U2.uH, canvas.height / 900); gl.uniform1f(U2.uTemps, t); gl.uniform1f(U2.uJour, jour);
      gl.uniform3fv(U2.uC0, lumieres[0].map((v) => v * (etat.sombre ? .5 : .35))); gl.uniform3fv(U2.uC1, lumieres[1].map((v) => v * (etat.sombre ? .45 : .3))); gl.uniform3fv(U2.uC2, lumieres[2].map((v) => v * (etat.sombre ? .4 : .3)));
      // la nuit : poussière d'étoiles + halos ; le jour : une bulle de savon sur trois
      gl.drawArrays(gl.POINTS, etat.sombre ? 0 : NB, etat.sombre ? NB + 3 : 3);
      gl.disableVertexAttribArray(aT2); gl.disable(gl.BLEND); gl.depthMask(true);
    };
    // Boucle : s'arrête quand l'onglet est caché ou qu'un jeu est ouvert (pas de lag pendant les parties)
    const lecteur = () => document.getElementById("lecteur");
    // Qualité adaptative : si l'appareil peine, on baisse la résolution puis on dessine une image sur deux
    let mesures = [], derniere = 0, economie = 0, saut = false;
    const boucle = (now) => {
      const enPause = document.hidden || (lecteur() && lecteur().open) || REG.fond === "off";
      if (!enPause) {
        if (derniere && now - derniere < 200) { mesures.push(now - derniere); if (mesures.length >= 90) { const moy = mesures.reduce((a, b) => a + b) / mesures.length; mesures = []; if (moy > 26 && economie < 2) { economie++; if (economie === 1) { qualite = .75; taille(); } } } }
        derniere = now; saut = !saut;
        if (REG.fond === "leger" ? saut : (economie < 2 || saut)) dessiner(now);
      } else derniere = 0;
      if (!reduit) requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
    if (reduit) { addEventListener("resize", () => requestAnimationFrame(dessiner)); new MutationObserver(() => requestAnimationFrame(dessiner)).observe(html, { attributes: true, attributeFilter: ["class"] }); }
    addEventListener("scroll", () => { const y = scrollY; etat.vitScroll += (y - etat.scroll) * .4; etat.scroll = y; if (reduit) requestAnimationFrame(dessiner); }, { passive: true });
  }

  // ---------- Souris : caméra et halo de lumière qui suit (déplacé par transform, sans recalcul de la page) ----------
  const lueur = document.createElement("div"); lueur.className = "lueur-souris"; lueur.setAttribute("aria-hidden", "true");
  if (!tactile) document.body.appendChild(lueur);
  let lueurEnAttente = false;
  addEventListener("pointermove", (e) => {
    etat.mx = e.clientX / innerWidth * 2 - 1; etat.my = e.clientY / innerHeight * 2 - 1; etat.px = e.clientX; etat.py = e.clientY;
    if (!lueurEnAttente) { lueurEnAttente = true; requestAnimationFrame(() => { lueurEnAttente = false; lueur.style.transform = `translate(${etat.px}px, ${etat.py}px)`; }); }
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

  // ---------- Cartes qui s'inclinent en 3D avec reflet holographique ----------
  const INCLINABLE = ".carte-jeu, .donne-carte, .atout, .etape, .tuile, .jeu-visuel, .galerie-case, .mosaique-case, .prochain, .carte-reseau, .coordonnee, .carte-classement, .podium-carte, .pourtoi-jeu, .reprise, .chrono-carte";
  if (!tactile && !reduit) {
    let actuel = null;
    const relacher = (el) => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); el.classList.remove("incline"); };
    let evI = null;
    document.addEventListener("pointermove", (ev) => { if (!evI) requestAnimationFrame(() => { const e = evI; evI = null; inclinerSur(e); }); evI = ev; }, { passive: true });
    const inclinerSur = (e) => {
      const el = e.target.closest?.(INCLINABLE);
      if (actuel && actuel !== el) { relacher(actuel); actuel = null; window.BS_SALLE.teinter(window.BS_TEINTE_PAGE || null); }
      if (!el) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (REG.survol === "aucun") return;
      const fort = REG.survol !== "inclinaison" ? 0 : el.matches(".jeu-visuel") ? 6 : el.matches(".carte-jeu, .donne-carte") ? 11 : 8;
      el.style.setProperty("--rx", ((.5 - y) * fort).toFixed(2) + "deg"); el.style.setProperty("--ry", ((x - .5) * fort).toFixed(2) + "deg");
      el.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      if (actuel !== el) {
        actuel = el; el.classList.add("incline");
        const c = getComputedStyle(el).getPropertyValue("--c").trim();
        if (/^#|^rgb|^hsl/.test(c)) window.BS_SALLE.teinter(couleurEnHex(c));
      }
    };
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
    let evA = null;
    document.addEventListener("pointermove", (ev) => { if (!evA) requestAnimationFrame(() => { const e = evA; evA = null; aimanter(e); }); evA = ev; }, { passive: true });
    const aimanter = (e) => {
      const el = e.target.closest?.(AIMANT);
      if (cible && cible !== el) { cible.style.removeProperty("--ax"); cible.style.removeProperty("--ay"); cible = null; }
      if (!el || REG.survol !== "inclinaison") return; cible = el;
      const r = el.getBoundingClientRect(), f = el.matches(".nav a") ? .12 : .28;
      el.style.setProperty("--ax", ((e.clientX - r.left - r.width / 2) * f).toFixed(1) + "px"); el.style.setProperty("--ay", ((e.clientY - r.top - r.height / 2) * f).toFixed(1) + "px");
      el.style.setProperty("--bx", (e.clientX - r.left) + "px"); el.style.setProperty("--by", (e.clientY - r.top) + "px");
    };
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest(".btn, .bouton-rond, .puce, .jouer-rapide"); if (!el || reduit) return;
    const r = el.getBoundingClientRect(), o = document.createElement("span"); o.className = "eclabousse";
    o.style.left = e.clientX - r.left + "px"; o.style.top = e.clientY - r.top + "px"; el.appendChild(o); setTimeout(() => o.remove(), 700);
  });

  // ---------- Sons d'arcade (coupés par défaut, interrupteur dans l'en-tête) ----------
  // Tout est synthétisé à la volée : aucun fichier à charger.
  const SON = { actif: false, ctx: null, dernier: 0 };
  try { SON.actif = localStorage.getItem("bs-sons") === "1"; } catch {}
  const audio = () => { if (!SON.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; SON.ctx = new C(); } if (SON.ctx.state === "suspended") SON.ctx.resume(); return SON.ctx; };
  const bip = (f1, f2, duree, type = "square", vol = .05, debut = 0) => { const c = audio(); if (!c) return; const t = c.currentTime + debut, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + duree); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + duree + .02); };
  const souffle = () => { const c = audio(); if (!c) return; const t = c.currentTime, n = c.sampleRate * .45, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + .42); g.gain.value = .12; s.connect(f).connect(g).connect(c.destination); s.start(t); };
  const SONS = {
    survol: () => bip(1250, 1600, .045, "triangle", .025),
    clic: () => bip(520, 880, .07, "square", .035),
    piece: () => { bip(988, 988, .09, "square", .05); bip(1319, 1319, .32, "square", .05, .085); },
    theme: () => souffle(),
    coche: () => { bip(660, 660, .07, "triangle", .05); bip(990, 990, .14, "triangle", .05, .07); },
  };
  window.BS_SONS = { jouer: (n) => { if (SON.actif && SONS[n]) try { SONS[n](); } catch {} } };
  const boutonSon = () => {
    if (document.getElementById("btnSons")) return;
    const ref = document.getElementById("btnTheme"); if (!ref) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "btnSons"; b.className = "bouton-rond btn-sons";
    const maj = () => { b.setAttribute("aria-pressed", SON.actif); b.title = SON.actif ? "Couper les sons" : "Activer les sons d'arcade"; b.setAttribute("aria-label", b.title);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>${SON.actif ? '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`; };
    maj(); ref.after(b);
    b.addEventListener("click", () => { SON.actif = !SON.actif; try { localStorage.setItem("bs-sons", SON.actif ? "1" : "0"); } catch {} maj(); if (SON.actif) SONS.piece(); });
  };
  boutonSon(); setTimeout(boutonSon, 1500);
  if (!tactile) document.addEventListener("pointerover", (e) => {
    if (!SON.actif) return; const el = e.target.closest?.(".btn, .bouton-rond, .nav a, .carte-jeu, .puce, .g6-nav button, .vitrine-point"); if (!el || el.contains(e.relatedTarget)) return;
    const now = performance.now(); if (now - SON.dernier < 70) return; SON.dernier = now; SONS.survol();
  });
  document.addEventListener("click", (e) => {
    if (!SON.actif) return;
    if (e.target.closest("[data-jouer], .jeu-visuel, .jouer-rapide")) SONS.piece();
    else if (e.target.closest("#btnTheme")) SONS.theme();
    else if (e.target.closest("input[type=checkbox]")) SONS.coche();
    else if (e.target.closest("a, button")) SONS.clic();
  }, true);

  // =========================================================
  // Réglages du visiteur : couleurs, souris, survol, fond, animations, thème
  // Gardés sur l'appareil, et sur le compte quand on est connecté (chaque profil a les siens).
  // =========================================================
  const ACCENTS = {
    neon: ["Observatoire", "#d2a65b", "#4db2cb", "#dcba7f"], lagon: ["Lagon", "#39aac6", "#72a5ca", "#dcba7f"], soleil: ["Coucher de soleil", "#ea7d2f", "#edc345", "#d5ad67"],
    acide: ["Acide", "#87b677", "#4db2cb", "#527e44"], royal: ["Royal", "#dcba7f", "#7faecf", "#d8b372"], rubis: ["Rubis", "#de714f", "#ee9e4e", "#a87b2e"], glace: ["Glace", "#9cd4e2", "#e7cfa7", "#7faecf"],
  };
  const teinteDecalee = (h, d) => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s2 = mx === mn ? 0 : l > .5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
    let t = mx === mn ? 0 : mx === r ? (g - b) / (mx - mn) + (g < b ? 6 : 0) : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; t = (t * 60 + d + 360) % 360; return `hsl(${t.toFixed(0)} ${Math.round(s2 * 100)}% ${Math.round(l * 100)}%)`; };
  const couleursAccent = () => REG.accent === "perso" ? [REG.perso, teinteDecalee(REG.perso, 150), teinteDecalee(REG.perso, -60)] : (ACCENTS[REG.accent] || ACCENTS.neon).slice(1);
  function appliquerAccent() {
    const r = html.style, [a, b, c] = couleursAccent();
    if (REG.accent === "neon") ["--rose", "--cyan", "--violet", "--principal"].forEach((k) => r.removeProperty(k));
    else { r.setProperty("--rose", a, "important"); r.setProperty("--cyan", b, "important"); r.setProperty("--violet", c, "important"); r.setProperty("--principal", a, "important"); }
    const enHex = (x) => { if (x.startsWith("#")) return x; const t = document.createElement("i"); t.style.color = x; document.body.appendChild(t); const m = getComputedStyle(t).color.match(/\d+/g); t.remove(); return "#" + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join(""); };
    try { window.BS_SALLE?.palette?.(REG.accent === "neon" ? null : [enHex(a), enHex(b), "#edc14e"]); } catch {}
  }
  // Souris : normale, halo, anneau, traînée, pixel
  const anneau = document.createElement("div"); anneau.className = "souris-anneau"; anneau.setAttribute("aria-hidden", "true");
  const trainee = Array.from({ length: 10 }, (_, i) => { const d = document.createElement("i"); d.className = "souris-trainee"; d.style.setProperty("--i", i); d.setAttribute("aria-hidden", "true"); return d; });
  const pts = Array.from({ length: 10 }, () => [innerWidth / 2, innerHeight / 2]); let sx2 = innerWidth / 2, sy2 = innerHeight / 2, ax2 = sx2, ay2 = sy2, anime = false, repos = 0;
  if (!tactile) { document.body.append(anneau, ...trainee); }
  const suivre = () => {
    anime = false; let bouge = false;
    if (REG.curseur === "anneau") { ax2 += (sx2 - ax2) * .25; ay2 += (sy2 - ay2) * .25; anneau.style.transform = `translate(${ax2}px, ${ay2}px)`; bouge = Math.hypot(sx2 - ax2, sy2 - ay2) > .5; }
    if (REG.curseur === "trainee") { pts[0] = [sx2, sy2]; for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[i - 1]; p[0] += (q[0] - p[0]) * .45; p[1] += (q[1] - p[1]) * .45; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > .5) bouge = true; } trainee.forEach((d, i) => (d.style.transform = `translate(${pts[i][0]}px, ${pts[i][1]}px)`)); }
    if (bouge && ++repos < 400) { anime = true; requestAnimationFrame(suivre); }
  };
  if (!tactile) addEventListener("pointermove", (e) => { sx2 = e.clientX; sy2 = e.clientY; repos = 0; if (!anime && (REG.curseur === "anneau" || REG.curseur === "trainee")) { anime = true; requestAnimationFrame(suivre); } }, { passive: true });
  if (!tactile) { document.addEventListener("pointerover", (e) => { if (REG.curseur !== "anneau") return; anneau.classList.toggle("actif", !!e.target.closest?.("a, button, [role=button], input, label, .carte-jeu")); }, { passive: true });
    document.addEventListener("pointerdown", () => anneau.classList.add("presse")); document.addEventListener("pointerup", () => anneau.classList.remove("presse")); }

  function appliquerReglages() {
    html.dataset.curseur = tactile ? "normal" : REG.curseur;
    html.dataset.survol = REG.survol;
    html.dataset.fond = REG.fond;
    html.classList.toggle("anim-reduites", REG.anim === "reduites");
    appliquerAccent();
  }
  // Le site ré-applique ses couleurs quand le thème change : on repasse nos réglages derrière
  if (typeof window.appliquerApparence === "function") { const orig = window.appliquerApparence; window.appliquerApparence = function () { const r = orig.apply(this, arguments); appliquerAccent(); return r; }; }
  appliquerReglages();

  const sauverReglages = (() => { let m = null; return () => {
    try { localStorage.setItem(cleReg(), JSON.stringify(REG)); } catch {}
    clearTimeout(m); m = setTimeout(() => { if (window.BS_PLATEFORME?.connecte?.()) window.BS_PLATEFORME.outilEcrire("reglages", { v: 1, R: REG }).then(() => majEtatReglages("compte")).catch(() => majEtatReglages("erreur")); }, 700);
    majEtatReglages(window.BS_PLATEFORME?.connecte?.() ? "envoi" : "local");
  }; })();
  async function chargerReglagesCompte() {
    try { REG = { ...REG_DEFAUT, ...JSON.parse(localStorage.getItem(cleReg()) || "{}") }; } catch {}
    if (window.BS_PLATEFORME?.connecte?.()) { try { const r = await window.BS_PLATEFORME.outilLire("reglages"); if (r?.donnees?.R) { REG = { ...REG_DEFAUT, ...r.donnees.R }; try { localStorage.setItem(cleReg(), JSON.stringify(REG)); } catch {} } } catch (e) { console.warn(e); } }
    if (REG.theme && REG.theme !== (localStorage.getItem("bs-theme") || "")) { try { localStorage.setItem("bs-theme", REG.theme); } catch {} if (typeof donnees !== "undefined" && donnees) window.appliquerApparence?.(donnees.apparence || {}); }
    appliquerReglages(); if (document.getElementById("reglages")?.open) dessinerReglages();
  }
  addEventListener("bs-session", chargerReglagesCompte);

  // ---------- Le panneau « Réglages » ----------
  const OPTIONS = [
    ["curseur", "Souris", [["normal", "Normale", "Le curseur de ton ordinateur, rien de plus"], ["halo", "Halo", "Une lueur douce suit la souris"], ["anneau", "Anneau", "Un anneau coloré suit le curseur"], ["trainee", "Traînée", "Une comète de points derrière la souris"], ["pixel", "Pixel", "Curseur rétro façon borne d'arcade"]]],
    ["survol", "Effet au survol des cartes", [["lueur", "Lueur", "Le bord s'illumine là où passe la souris"], ["inclinaison", "Inclinaison 3D", "Les cartes basculent et les boutons sont aimantés"], ["zoom", "Zoom", "Les cartes avancent doucement"], ["aucun", "Aucun", "Rien ne bouge au survol"]]],
    ["fond", "Fond 3D", [["complet", "Complet", "Tous les objets et les lumières"], ["leger", "Léger", "Moins d'images par seconde, plus économe"], ["off", "Désactivé", "Fond fixe, idéal sur un vieil ordi"]]],
    ["anim", "Animations", [["normales", "Normales", "Tout bouge"], ["reduites", "Réduites", "Presque tout s'arrête, pour le confort"]]],
    ["theme", "Mode", [["", "Celui du site", "Nuit par défaut"], ["clair", "Jour", ""], ["sombre", "Nuit", ""], ["auto", "Comme mon appareil", ""]]],
  ];
  function majEtatReglages(e) { const el = document.getElementById("regEtat"); if (!el) return; el.dataset.etat = e; el.textContent = { local: "Enregistré sur cet appareil · connecte-toi pour le garder sur ton compte", envoi: "Enregistrement sur ton compte…", compte: "Enregistré sur ton compte", erreur: "Gardé sur cet appareil (compte injoignable)" }[e]; }
  function dessinerReglages() {
    const d = document.getElementById("reglages"); if (!d) return;
    const pr = window.BS_PROFIL;
    d.innerHTML = `<header class="reg-tete"><div><p class="etiquette">Ton profil</p><h2>Réglages</h2><p class="reg-qui">${pr ? `Réglages de <b>${pr.pseudo.replace(/[<>&]/g, "")}</b>` : "Visiteur"} · <span id="regEtat"></span></p></div><button class="bouton-rond" type="button" data-fermer aria-label="Fermer">✕</button></header>
      <section class="reg-bloc"><h3>Couleur du site</h3><div class="reg-couleurs">${Object.entries(ACCENTS).map(([k, [n, a, b, c]]) => `<button type="button" class="reg-couleur${REG.accent === k ? " on" : ""}" data-accent="${k}" style="--a:${a};--b:${b};--c:${c}"><i></i><span>${n}</span></button>`).join("")}
        <label class="reg-couleur perso${REG.accent === "perso" ? " on" : ""}" style="--a:${REG.perso};--b:${teinteDecalee(REG.perso, 150)};--c:${teinteDecalee(REG.perso, -60)}"><i></i><span>Ma couleur</span><input type="color" value="${REG.perso}" data-perso></label></div></section>
      ${OPTIONS.map(([cle, titre, choix]) => (cle === "curseur" && tactile) ? "" : `<section class="reg-bloc"><h3>${titre}</h3><div class="reg-choix">${choix.map(([v, n, aide]) => `<button type="button" class="reg-opt${REG[cle] === v ? " on" : ""}" data-reg="${cle}" data-val="${v}"><b>${n}</b>${aide ? `<small>${aide}</small>` : ""}</button>`).join("")}</div></section>`).join("")}
      <footer class="reg-pied"><button class="btn petit" type="button" data-reg-defaut>Remettre par défaut</button><button class="btn plein petit" type="button" data-fermer>C'est bon</button></footer>`;
    majEtatReglages(window.BS_PLATEFORME?.connecte?.() ? "compte" : "local");
  }
  function ouvrirReglages() {
    let d = document.getElementById("reglages");
    if (!d) {
      d = document.createElement("dialog"); d.id = "reglages"; d.className = "reglages"; d.setAttribute("aria-label", "Réglages"); document.body.appendChild(d);
      d.addEventListener("click", (e) => {
        if (e.target === d || e.target.closest("[data-fermer]")) { d.close(); return; }
        const ac = e.target.closest("[data-accent]"); if (ac) { REG.accent = ac.dataset.accent; appliquerReglages(); sauverReglages(); dessinerReglages(); return; }
        const op = e.target.closest("[data-reg]"); if (op) {
          REG[op.dataset.reg] = op.dataset.val;
          if (op.dataset.reg === "theme") { try { op.dataset.val ? localStorage.setItem("bs-theme", op.dataset.val) : localStorage.removeItem("bs-theme"); } catch {} if (typeof donnees !== "undefined" && donnees) window.appliquerApparence?.(donnees.apparence || {}); }
          appliquerReglages(); sauverReglages(); dessinerReglages(); return; }
        if (e.target.closest("[data-reg-defaut]")) { REG = { ...REG_DEFAUT }; try { localStorage.removeItem("bs-theme"); } catch {} if (typeof donnees !== "undefined" && donnees) window.appliquerApparence?.(donnees.apparence || {}); appliquerReglages(); sauverReglages(); dessinerReglages(); }
      });
      d.addEventListener("input", (e) => { if (e.target.matches("[data-perso]")) { REG.accent = "perso"; REG.perso = e.target.value; appliquerReglages(); const l = e.target.closest(".reg-couleur"); l.style.setProperty("--a", REG.perso); d.querySelectorAll(".reg-couleur").forEach((x) => x.classList.toggle("on", x === l)); } });
      d.addEventListener("change", (e) => { if (e.target.matches("[data-perso]")) { sauverReglages(); dessinerReglages(); } });
    }
    dessinerReglages(); if (!d.open) d.showModal();
  }
  window.BS_REGLAGES = { ouvrir: ouvrirReglages };
  const boutonReglages = () => {
    if (document.getElementById("btnReglages")) return;
    const ref = document.getElementById("btnTheme"); if (!ref) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "btnReglages"; b.className = "bouton-rond btn-reglages"; b.title = "Réglages"; b.setAttribute("aria-label", "Réglages : couleurs, souris, effets");
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
    ref.before(b); b.addEventListener("click", ouvrirReglages);
  };
  boutonReglages(); setTimeout(boutonReglages, 1500);

  // ---------- Les chiffres défilent jusqu'à leur valeur quand ils arrivent à l'écran ----------
  const CHIFFRES = ".compteur-nb, .chiffres b, .chiffres strong, .chiffres dd, .jeu-chiffres dd, .points, .donne-compteur b, .pastille, .jp-case b, .to-resume b, .g6-nav em, .classement-score, .stat-nb";
  const animerNombre = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n = null;
    while (w.nextNode()) { if (/\d/.test(w.currentNode.nodeValue)) { n = w.currentNode; break; } }
    if (!n) return;
    const m = n.nodeValue.match(/^(\D*?)(\d(?:[\d\s  ]*\d)?(?:[.,]\d+)?)(.*)$/s); if (!m) return;
    const brut = m[2].replace(/[\s  ]/g, ""), dec = (brut.split(/[.,]/)[1] || "").length, fin = parseFloat(brut.replace(",", "."));
    if (!isFinite(fin) || fin < 2) return;
    const fmt = (v) => dec ? v.toFixed(dec).replace(".", m[2].includes(",") ? "," : ".") : Math.round(v).toLocaleString("fr-FR");
    const t0 = performance.now(), duree = Math.min(1400, 500 + Math.log10(fin + 1) * 260);
    const pas = (now) => { const p = Math.min(1, (now - t0) / duree), e = 1 - Math.pow(2, -10 * p); n.nodeValue = m[1] + fmt(fin * (p >= 1 ? 1 : e)) + m[3]; if (p < 1) requestAnimationFrame(pas); else { delete el.dataset.anim; el.dataset.chiffre = el.textContent; el.classList.remove("chiffre-pop"); void el.offsetWidth; el.classList.add("chiffre-pop"); } };
    el.dataset.anim = 1; n.nodeValue = m[1] + fmt(0) + m[3]; requestAnimationFrame(pas);
  };
  if (!reduit && "IntersectionObserver" in window) {
    const ioC = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { ioC.unobserve(e.target); animerNombre(e.target); } }), { threshold: .6 });
    let attente = false;
    const scanner = () => { attente = false; document.querySelectorAll(CHIFFRES).forEach((el) => { if (el.dataset.anim) return; const sig = el.textContent; if (el.dataset.chiffre === sig) return; el.dataset.chiffre = sig; ioC.observe(el); }); };
    new MutationObserver((ms) => { if (!attente) { attente = true; setTimeout(scanner, 60); } }).observe(document.body, { childList: true, subtree: true });
    scanner();
  }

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
  const majTitres = () => document.querySelectorAll("#vue h1:not(.g6 h1), #vue .section-tete h2").forEach(decouper);
  new MutationObserver(() => { clearTimeout(majTitres.t); majTitres.t = setTimeout(majTitres, 60); }).observe(document.documentElement, { childList: true, subtree: true });
})();
// La barre du navigateur (mobile) suit le thème jour / nuit
new MutationObserver(() => { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.classList.contains("theme-sombre") ? "#0b0e14" : "#f9f1ff"; }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
