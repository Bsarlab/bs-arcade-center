// =========================================================
// ABYSSES — modèles 3D procéduraux
// Tout est construit en code : sous-marin, pilote, bateau,
// créatures, plantes, roches, ruines, trésors.
// =========================================================
"use strict";
(function (AB) {
const { Q, V } = AB;
const PI = Math.PI, TAU = PI * 2;

// couleur : "#rrggbb" -> linéaire, + émissif
const C = (hex, e = 0) => { const n = parseInt(hex.slice(1), 16); return [Math.pow(((n >> 16) & 255) / 255, 2.2), Math.pow(((n >> 8) & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2), e]; };
const MIX = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t];
AB.C = C; AB.MIX = MIX;

class F {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.aux = []; this.idx = []; }
  get nv() { return this.pos.length / 3; }
  s(p, c, a = 0, n = [0, 1, 0]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c[0], c[1], c[2], c[3] || 0); this.aux.push(a); return this.nv - 1; }
  normales() {
    const n = new Float32Array(this.pos.length), P = this.pos;
    for (let i = 0; i < this.idx.length; i += 3) {
      const a = this.idx[i] * 3, b = this.idx[i + 1] * 3, c = this.idx[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
    }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; this.nor[i] = n[i] / l; this.nor[i + 1] = n[i + 1] / l; this.nor[i + 2] = n[i + 2] / l; }
    return this;
  }
  // oriente les normales vers l'extérieur d'un centre (ou d'un axe)
  orienter(centreDe) {
    let s = 0; for (let i = 0; i < this.nv; i++) { const p = [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], c = centreDe(p); s += (p[0] - c[0]) * this.nor[i * 3] + (p[1] - c[1]) * this.nor[i * 3 + 1] + (p[2] - c[2]) * this.nor[i * 3 + 2]; }
    if (s < 0) for (let i = 0; i < this.nor.length; i++) this.nor[i] = -this.nor[i];
    return this;
  }
  // ajoute une autre forme transformée (p: position, q: rotation, e: échelle nombre ou [x,y,z])
  aj(o, p = [0, 0, 0], q = null, e = 1) {
    const b = this.nv, es = typeof e === "number" ? [e, e, e] : e;
    for (let i = 0; i < o.nv; i++) {
      let v = [o.pos[i * 3] * es[0], o.pos[i * 3 + 1] * es[1], o.pos[i * 3 + 2] * es[2]];
      let n = [o.nor[i * 3] / es[0], o.nor[i * 3 + 1] / es[1], o.nor[i * 3 + 2] / es[2]];
      if (q) { v = Q.rot(q, v); n = Q.rot(q, n); }
      n = V.norm(n);
      this.pos.push(v[0] + p[0], v[1] + p[1], v[2] + p[2]); this.nor.push(n[0], n[1], n[2]);
      this.col.push(o.col[i * 4], o.col[i * 4 + 1], o.col[i * 4 + 2], o.col[i * 4 + 3]); this.aux.push(o.aux[i]);
    }
    for (const k of o.idx) this.idx.push(k + b);
    return this;
  }
  deformer(fn, renorm = true) { for (let i = 0; i < this.nv; i++) { const p = fn([this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], [this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]], i); this.pos[i * 3] = p[0]; this.pos[i * 3 + 1] = p[1]; this.pos[i * 3 + 2] = p[2]; } if (renorm) this.normales(); return this; }
  peindre(fn) { for (let i = 0; i < this.nv; i++) { const c = fn([this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], [this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]], this.aux[i], i); if (c) { this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = c[3] || 0; } } return this; }
  auxer(fn) { for (let i = 0; i < this.nv; i++) this.aux[i] = fn([this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], this.aux[i]); return this; }
  gl() { return AB.maillage(this); }
}
AB.F = F;

// ---------- primitives ----------
// tour : profil [[h, r], ...] autour de l'axe y (ou x)
function tour(prof, segs, o = {}) {
  const f = new F(), n = prof.length, axe = o.axe || "y", ry = o.ry || 1, rz = o.rz || 1;
  for (let i = 0; i < n; i++) {
    const [h, r] = prof[i], t = i / (n - 1);
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const p = axe === "y" ? [r * ca, h, r * sa * rz] : [h, r * ca * ry, r * sa * rz];
      const c = typeof o.c === "function" ? o.c(t, a, p) : o.c || [1, 1, 1, 0];
      f.s(p, c, o.aux ? o.aux(t, a, p) : 0);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + ((j + 1) % segs), c = a + segs, d = b + segs; f.idx.push(a, b, c, b, d, c); }
  f.normales();
  return f.orienter((p) => (axe === "y" ? [0, p[1], 0] : [p[0], 0, 0]));
}
const sphere = (r, segs = 16, c, o = {}) => { const prof = []; const k = Math.max(6, segs >> 1); for (let i = 0; i <= k; i++) { const a = -PI / 2 + (i / k) * PI; prof.push([Math.sin(a) * r, Math.cos(a) * r + 1e-4]); } return tour(prof, segs, Object.assign({ c }, o)); };
const cyl = (r1, r2, h, segs, c, cap = true) => tour(cap ? [[0, 1e-4], [0, r1], [0, r1], [h, r2], [h, r2], [h, 1e-4]] : [[0, r1], [h, r2]], segs, { c });
function boite(w, h, d, c) {
  const f = new F(), x = w / 2, y = h / 2, z = d / 2;
  const faces = [[[1, 0, 0], [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]]], [[-1, 0, 0], [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]]], [[0, 1, 0], [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]]], [[0, -1, 0], [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]]], [[0, 0, 1], [[x, -y, z], [x, y, z], [-x, y, z], [-x, -y, z]]], [[0, 0, -1], [[-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z]]]];
  for (const [n, q] of faces) { const b = f.nv; for (const p of q) f.s(p, typeof c === "function" ? c(p, n) : c, 0, n); f.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return f;
}
// tube le long d'un chemin (repères transportés)
function tube(pts, rfn, segs, c, auxfn) {
  const f = new F(), n = pts.length;
  let up = [0, 1, 0];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const T = V.norm(V.sub(b, a)); if (Math.abs(V.dot(T, up)) > 0.95) up = [1, 0, 0];
    const X = V.norm(V.cross(up, T)), Y = V.cross(T, X); up = Y;
    const r = typeof rfn === "function" ? rfn(t) : rfn;
    for (let j = 0; j < segs; j++) { const an = (j / segs) * TAU, d = V.add(V.mul(X, Math.cos(an)), V.mul(Y, Math.sin(an))); f.s(V.add(pts[i], V.mul(d, r)), typeof c === "function" ? c(t, an) : c, auxfn ? auxfn(t) : 0, d); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + ((j + 1) % segs), cc = a + segs, d = b + segs; f.idx.push(a, b, cc, b, d, cc); }
  return f;
}
// ruban (feuille, nageoire) : chemin + largeur, plan défini par "cote"
function ruban(pts, wfn, cote, c, auxfn) {
  const f = new F(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = typeof wfn === "function" ? wfn(t) : wfn, a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const T = V.norm(V.sub(b, a)), N = V.norm(V.cross(T, cote)), cc = typeof c === "function" ? c(t) : c, ax = auxfn ? auxfn(t) : 0;
    f.s(V.add(pts[i], V.mul(cote, -w / 2)), cc, ax, N); f.s(V.add(pts[i], V.mul(cote, w / 2)), cc, ax, N);
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; f.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  return f;
}
// nageoire triangulaire / éventail
function voile(pts, c, aux = 0) { const f = new F(); const b = pts.map((p) => f.s(p, c, aux)); for (let i = 1; i < b.length - 1; i++) f.idx.push(b[0], b[i], b[i + 1]); return f.normales(); }
const rd = (r) => (a, b) => a + r() * (b - a);
AB.prim = { tour, sphere, cyl, boite, tube, ruban, voile };

/* =========================================================
   SOUS-MARIN « NAUTILE » — 3 étapes
   avant = +X, haut = +Y
   ========================================================= */
AB.sousMarin = function (etape) {
  const jaune = C("#ffb21a"), jaune2 = C("#f29a0c"), blanc = C("#eef2f4"), gris = C("#3a4148"), noir = C("#16191c"), metal = C("#9aa4ab"), lampe = C("#fff6dc", 14), rouge = C("#d8322a");
  const L = [3.4, 4.6, 6.2][etape - 1], R = [0.78, 0.9, 1.05][etape - 1];
  const coque = new F(), verre = new F(), helice = new F();
  // coque principale : profil hydrodynamique
  const prof = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, x = -L / 2 + t * L * 0.86; let r = R * Math.pow(Math.sin(Math.min(1, t * 1.35) * PI / 2), 0.55); if (t < 0.25) r = R * (0.28 + 0.72 * Math.pow(t / 0.25, 0.6)); prof.push([x, Math.max(0.05, r)]); }
  coque.aj(tour(prof, 40, { axe: "x", ry: 1, rz: 0.92, c: (t, a, p) => (t > 0.95 ? metal : t < 0.12 ? jaune2 : jaune) }));
  // capot clair sur le dessus
  coque.aj(tour(prof.slice(5, 22).map(([x, r]) => [x, r * 1.012]), 40, { axe: "x", ry: 1, rz: 0.92, c: blanc }).deformer((p) => (p[1] < R * 0.52 ? [p[0], R * 0.52, p[2] * 0.3] : p), false));
  // bande décorative
  coque.aj(tour([[-L * 0.1, R * 1.005], [L * 0.05, R * 1.005]], 28, { axe: "x", rz: 0.92, c: rouge }));
  // dôme de verre et son anneau
  const xd = -L / 2 + L * 0.86;
  verre.aj(sphere(R * 0.93, 26, C("#9fd7ff")), [xd, 0.02, 0]);
  coque.aj(tour([[0, R * 0.98], [0.12, R * 0.98], [0.12, R * 0.86]], 28, { axe: "x", rz: 0.92, c: metal }), [xd - 0.12, 0, 0]);
  // aileron dorsal, ailerons de queue
  coque.aj(voile([[-L * 0.15, R * 0.95, 0], [L * 0.12, R * 0.95, 0], [-L * 0.02, R * 1.45, 0], [-L * 0.2, R * 1.4, 0]], jaune2));
  coque.aj(boite(L * 0.12, 0.05, R * 2.2, jaune2), [-L * 0.42, 0, 0]);
  coque.aj(boite(L * 0.12, R * 2, 0.05, jaune2), [-L * 0.42, 0, 0]);
  // tuyère d'hélice
  coque.aj(tour([[0, R * 0.5], [0.35, R * 0.55], [0.35, R * 0.47], [0, R * 0.42]], 24, { axe: "x", c: gris }), [-L / 2 - 0.3, 0, 0]);
  // hélice (pièce mobile) : pales tournées autour de l'axe
  const pales = new F(); pales.aj(cyl(0.08, 0.06, 0.18, 10, metal), [-0.09, 0, 0], Q.axe([0, 0, 1], -PI / 2));
  for (let k = 0; k < 4; k++) { const q = Q.mul(Q.axe([1, 0, 0], (k * PI) / 2), Q.axe([0, 1, 0], 0.5)); pales.aj(boite(0.04, R * 0.4, 0.16, metal), Q.rot(q, [0, R * 0.22, 0]), q); }
  // patins
  for (const z of [-0.45, 0.45]) {
    coque.aj(tube([[-L * 0.35, -R - 0.2, z * R], [L * 0.25, -R - 0.2, z * R], [L * 0.33, -R - 0.05, z * R]], 0.06, 8, gris));
    coque.aj(boite(0.06, 0.25, 0.06, gris), [-L * 0.2, -R - 0.08, z * R]); coque.aj(boite(0.06, 0.25, 0.06, gris), [L * 0.15, -R - 0.08, z * R]);
  }
  // projecteurs
  const lampes = [];
  const nl = etape === 1 ? 2 : etape === 2 ? 2 : 4;
  for (let k = 0; k < nl; k++) {
    const z = (k % 2 ? 1 : -1) * R * 0.78, y = k < 2 ? -R * 0.35 : R * 0.55, x = xd - 0.05;
    coque.aj(cyl(0.16, 0.13, 0.32, 12, noir), [x - 0.2, y, z], Q.axe([0, 0, 1], -PI / 2));
    coque.aj(cyl(0.12, 0.12, 0.02, 12, lampe), [x + 0.12, y, z], Q.axe([0, 0, 1], -PI / 2));
    lampes.push([x + 0.15, y, z]);
  }
  // propulseurs latéraux
  for (const z of [-1, 1]) { coque.aj(tour([[0, 0.18], [0.5, 0.2], [0.5, 0.16]], 14, { axe: "x", c: gris }), [-L * 0.3, -R * 0.1, z * (R * 0.95 + 0.12)]); }
  if (etape >= 2) {
    // nacelles de batteries
    for (const z of [-1, 1]) {
      const pod = tour([[-1.2, 0.05], [-1.1, 0.26], [0.9, 0.3], [1.15, 0.05]], 16, { axe: "x", c: (t) => (t > 0.45 && t < 0.55 ? rouge : blanc) });
      coque.aj(pod, [-L * 0.05, -R * 0.55, z * (R * 0.95 + 0.25)]);
      coque.aj(boite(0.5, 0.1, 0.3, gris), [-L * 0.05, -R * 0.45, z * (R * 0.95 + 0.08)]);
    }
    // bras manipulateur (repos)
    const bras = tube([[xd - 0.3, -R * 0.75, 0.25], [xd + 0.3, -R * 0.95, 0.3], [xd + 0.75, -R * 0.75, 0.35]], 0.07, 8, metal);
    coque.aj(bras); coque.aj(sphere(0.12, 10, gris), [xd + 0.75, -R * 0.75, 0.35]);
    coque.aj(boite(0.22, 0.06, 0.05, metal), [xd + 0.9, -R * 0.72, 0.38]); coque.aj(boite(0.22, 0.06, 0.05, metal), [xd + 0.9, -R * 0.82, 0.32]);
  }
  if (etape >= 3) {
    // module laboratoire sur le dos
    const lab = tour([[-1.6, 0.05], [-1.45, 0.48], [1.1, 0.5], [1.4, 0.05]], 20, { axe: "x", c: (t, a, p) => (Math.abs(p[2]) > 0.42 && p[1] > -0.05 && p[1] < 0.18 && Math.sin(p[0] * 7) > 0.2 ? C("#ffd79a", 3) : blanc) });
    coque.aj(lab, [-L * 0.12, R * 0.98, 0]);
    coque.aj(tube([[-L * 0.3, R * 1.4, 0], [-L * 0.32, R * 2.2, 0]], 0.03, 6, metal)); coque.aj(sphere(0.07, 8, C("#ff4030", 8)), [-L * 0.32, R * 2.22, 0]);
    // gros propulseurs vectoriels
    for (const z of [-1, 1]) coque.aj(tour([[0, 0.26], [0.7, 0.3], [0.7, 0.22]], 16, { axe: "x", c: gris }), [-L * 0.45, R * 0.4, z * (R + 0.15)]);
  }
  return { coque: coque.gl(), verre: verre.gl(), helice: pales.gl(), lampes, L, R, xd, rayon: L * 0.5 + 0.3 };
};

/* ---------- Pilote (petit personnage) ---------- */
AB.pilote = function () {
  const peau = C("#f2c29b"), cheveux = C("#3b2418"), combi = C("#ff7a1a"), combi2 = C("#1f3d55"), blanc = C("#f4f4f4"), noir = C("#121212"), casque = C("#cfd8dc");
  const tete = new F(), corps = new F(), brasG = new F(), brasD = new F();
  tete.aj(sphere(0.26, 20, peau));
  tete.aj(sphere(0.275, 20, cheveux).deformer((p) => (p[1] < 0.02 && p[0] > -0.05 ? [p[0], Math.max(p[1], 0.02), p[2]] : p)), [-0.015, 0.02, 0]);
  // yeux brillants
  for (const z of [-0.09, 0.09]) { tete.aj(sphere(0.05, 10, noir), [0.225, 0.0, z]); tete.aj(sphere(0.016, 6, C("#ffffff", 3)), [0.262, 0.018, z + 0.012]); }
  tete.aj(sphere(0.03, 8, C("#ef8f7a")), [0.25, -0.08, 0]);
  // casque audio
  tete.aj(tube([[0, 0.1, -0.29], [0, 0.31, 0], [0, 0.1, 0.29]].map((p, i, a) => p), 0.025, 8, casque));
  for (const z of [-0.29, 0.29]) tete.aj(cyl(0.08, 0.08, 0.06, 12, combi2), [0, 0.02, z - (z > 0 ? 0 : 0.06)], Q.axe([1, 0, 0], PI / 2));
  // corps
  corps.aj(tour([[-0.5, 0.05], [-0.45, 0.2], [-0.1, 0.24], [0.15, 0.2], [0.2, 0.08]], 16, { c: (t) => (t < 0.25 ? combi2 : combi) }));
  corps.aj(boite(0.1, 0.12, 0.02, blanc), [0.2, -0.05, 0.12]);
  for (const z of [-0.1, 0.1]) { corps.aj(cyl(0.085, 0.07, 0.42, 10, combi2), [0, -0.9, z]); corps.aj(sphere(0.1, 10, noir), [0.05, -0.93, z], null, [1.4, 0.6, 1]); }
  const bras = (f, s) => { f.aj(cyl(0.06, 0.05, 0.36, 10, combi), [0, -0.36, 0]); f.aj(sphere(0.065, 10, peau), [0, -0.38, 0]); };
  bras(brasG); bras(brasD);
  return { tete: tete.gl(), corps: corps.gl(), brasG: brasG.gl(), brasD: brasD.gl() };
};

/* ---------- Navire de soutien ---------- */
AB.navire = function () {
  const f = new F(), coqueB = C("#14324d"), coqueR = C("#a3241d"), blanc = C("#e9edef"), orange = C("#ff7a1a"), gris = C("#5b646b"), vitre = C("#ffe2a8", 2.5), pont = C("#6d6257");
  f.aj(tour([[-20, 0.4], [-19, 3.4], [6, 3.7], [14, 2.6], [19, 0.3]], 30, { axe: "x", ry: 1.0, rz: 1.25, c: (t, a, p) => (p[1] < 0.2 ? coqueR : p[1] < 0.7 ? blanc : coqueB) }).deformer((p) => [p[0], Math.min(p[1], 2.2), p[2]]), [0, 0.3, 0]);
  f.aj(boite(38, 0.25, 8.2, pont), [-0.5, 2.5, 0]);
  f.aj(boite(9, 3.4, 6.6, blanc), [6, 4.3, 0]); f.aj(boite(6, 2.6, 5.4, blanc), [7, 7.2, 0]);
  for (let k = -3; k <= 3; k++) { f.aj(boite(0.05, 0.6, 0.8, vitre), [10.53, 7.4, k * 0.72]); }
  for (let k = -3; k <= 3; k++) { f.aj(boite(0.8, 0.6, 0.05, vitre), [6 + k * 1.1, 4.8, 3.33]); f.aj(boite(0.8, 0.6, 0.05, vitre), [6 + k * 1.1, 4.8, -3.33]); }
  f.aj(cyl(0.12, 0.08, 6, 8, gris), [7, 8.5, 0]); f.aj(boite(2.4, 0.08, 0.08, gris), [7, 12.5, 0]); f.aj(sphere(0.18, 8, C("#ffffff", 10)), [7, 14.5, 0]);
  f.aj(sphere(0.9, 14, blanc), [5, 9.5, 0]);
  // portique arrière (A-frame)
  for (const z of [-3.2, 3.2]) f.aj(tube([[-17, 2.6, z], [-19.5, 10, z * 0.4]], 0.28, 10, orange));
  f.aj(tube([[-19.5, 10, -1.4], [-19.5, 10, 1.4]], 0.32, 10, orange));
  f.aj(tube([[-19.5, 9.7, 0], [-19.5, 6.2, 0]], 0.04, 6, gris));
  // berceau du sous-marin
  f.aj(boite(4, 0.6, 2.4, gris), [-12, 2.9, 0]);
  // conteneurs
  f.aj(boite(4, 2.2, 2.2, C("#2a7bc0")), [-4, 3.7, 2.4]); f.aj(boite(4, 2.2, 2.2, C("#d9a21b")), [-4, 3.7, -2.4]);
  return f.gl();
};

/* =========================================================
   CRÉATURES
   ========================================================= */
// poisson générique : X = tête (+) -> queue (-), aux 0 tête -> 1 queue
function poisson(o) {
  const L = o.L || 1, H = o.H || 0.35, W = o.W || 0.16, f = new F();
  const prof = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; const r = Math.pow(Math.sin(PI * Math.min(1, Math.pow(t, o.forme || 0.65))), 0.8) * 0.5 + 0.015; prof.push([L / 2 - t * L, r]); }
  const corps = tour(prof, 16, { axe: "x", ry: H * 2, rz: W * 2, c: (t, a, p) => o.peau(t, p[1] / H, p[2] / W), aux: (t) => t });
  f.aj(corps);
  // queue
  const qx = -L / 2, qh = (o.queue || 0.45) * H * 2, cq = o.cQueue || o.peau(1, 0, 0);
  f.aj(voile([[qx + 0.04 * L, 0, 0], [qx - L * 0.22, qh * 0.62, 0], [qx - L * 0.15, 0, 0], [qx - L * 0.22, -qh * 0.62, 0]], cq, 1.15));
  // nageoires
  const cn = o.cNag || o.peau(0.5, 1, 0);
  if (o.dorsale !== false) f.aj(voile([[L * 0.15, H * 0.92, 0], [-L * 0.25, H * 0.82, 0], [-L * 0.08, H * (o.dorsale || 1.5), 0]], cn, 0.5));
  f.aj(voile([[L * 0.05, -H * 0.85, 0], [-L * 0.2, -H * 0.7, 0], [-L * 0.12, -H * 1.25, 0]], cn, 0.6));
  for (const s of [-1, 1]) f.aj(voile([[L * 0.2, -H * 0.2, s * W * 0.85], [L * 0.02, -H * 0.35, s * W * 2.2], [L * 0.05, -H * 0.05, s * W * 1.9]], cn, 0.25));
  // yeux
  const oe = o.oeil || 0.07;
  for (const s of [-1, 1]) { f.aj(sphere(oe * L, 8, C("#0b0b0b")), [L * 0.36, H * 0.25, s * W * 0.95]); f.aj(sphere(oe * L * 0.35, 6, C("#ffffff", o.oeilBrille || 0.6)), [L * 0.36 + oe * L * 0.4, H * 0.3, s * (W * 0.95 + oe * L * 0.6)]); }
  if (o.extra) o.extra(f, L, H, W);
  return f.auxer((p, a) => (a > 1.05 ? 1.1 : Math.max(0, Math.min(1.1, (L / 2 - p[0]) / L))));
}
const PEAUX = {
  clown: (t, y) => { const b = (t > 0.18 && t < 0.27) || (t > 0.47 && t < 0.57) || (t > 0.8 && t < 0.86); const e = (t > 0.16 && t < 0.18) || (t > 0.27 && t < 0.29) || (t > 0.45 && t < 0.47) || (t > 0.57 && t < 0.59); return b ? C("#ffffff") : e ? C("#111111") : C("#ff6a0a"); },
  chirurgien: (t, y) => (t > 0.86 ? C("#ffd21a") : y > 0.1 && t > 0.3 && t < 0.8 && y < 0.7 ? C("#0d1530") : C("#1f5bff")),
  sardine: (t, y) => MIX(C("#1d4f7a"), C("#e8f1f6"), Math.max(0, Math.min(1, 0.5 - y * 0.9))),
  perroquet: (t, y) => MIX(C("#21c7a8"), C("#ff6fa8"), (Math.sin(t * 30) * 0.5 + 0.5) * 0.35 + (y < -0.3 ? 0.4 : 0)),
  merou: (t, y, z) => MIX(C("#5b3b25"), C("#a07850"), AB.bruit(t * 18, y * 6 + z * 3)),
  hache: (t, y) => (y < -0.55 && Math.sin(t * 40) > 0.6 ? C("#7fd0ff", 4) : MIX(C("#cfd8e0"), C("#6f7d8a"), Math.max(0, y))),
  lanterne: (t, y) => (Math.sin(t * 34) > 0.75 && y < 0 ? C("#79e2ff", 5) : C("#1d2330")),
  chimere: (t, y) => MIX(C("#9b93a6"), C("#d8d2dc"), Math.max(0, -y)),
  requin: (t, y, z) => (y < -0.1 ? C("#e9eef0") : AB.bruit(t * 40, z * 9 + y * 9) > 0.78 ? C("#f2f6f7") : C("#3d5566")),
  baudroie: (t, y) => MIX(C("#141012"), C("#2b2124"), AB.bruit(t * 20, y * 7)),
  lumivore: (t, y) => (Math.abs(Math.sin(t * 22 + y * 3)) > 0.85 ? C("#3ff7ff", 6) : C("#120f2a")),
  crevette: (t) => MIX(C("#ffd9d0"), C("#ff8a75"), t),
};
AB.CREATURES = {};
AB.construireCreatures = function () {
  const K = AB.CREATURES;
  K.clown = { m: poisson({ L: 1, H: 0.3, W: 0.13, peau: PEAUX.clown, cNag: C("#ff6a0a"), dorsale: 1.4 }).gl(), anim: 1, vit: 1.2 };
  K.chirurgien = { m: poisson({ L: 1, H: 0.38, W: 0.1, peau: PEAUX.chirurgien, cQueue: C("#ffd21a"), cNag: C("#1f5bff") }).gl(), anim: 1, vit: 1.1 };
  K.sardine = { m: poisson({ L: 1, H: 0.17, W: 0.09, peau: PEAUX.sardine, cNag: C("#9fb7c8"), dorsale: 1.3, forme: 0.55 }).gl(), anim: 1, vit: 1.6, brill: 1.5 };
  K.perroquet = { m: poisson({ L: 1, H: 0.32, W: 0.15, peau: PEAUX.perroquet, cNag: C("#ff6fa8") }).gl(), anim: 1, vit: 0.9 };
  K.merou = { m: poisson({ L: 1, H: 0.3, W: 0.17, peau: PEAUX.merou, cNag: C("#5b3b25"), oeil: 0.05, forme: 0.5 }).gl(), anim: 1, vit: 0.5 };
  K.hache = { m: poisson({ L: 1, H: 0.55, W: 0.06, peau: PEAUX.hache, cNag: C("#d0dde6"), oeil: 0.12, forme: 0.45, dorsale: 1.2 }).gl(), anim: 1, vit: 1.2, brill: 1.8 };
  K.lanterne = { m: poisson({ L: 1, H: 0.2, W: 0.1, peau: PEAUX.lanterne, cNag: C("#1d2330"), oeil: 0.1 }).gl(), anim: 1, vit: 1.4 };
  K.chimere = { m: poisson({ L: 1, H: 0.22, W: 0.12, peau: PEAUX.chimere, cNag: C("#b7aec2"), oeil: 0.1, forme: 0.35, queue: 0.15, oeilBrille: 3 }).gl(), anim: 1, vit: 0.6 };
  K.requin = { m: poisson({ L: 1, H: 0.16, W: 0.14, peau: PEAUX.requin, cNag: C("#3d5566"), forme: 0.5, dorsale: 2.4, oeil: 0.02, queue: 1.1 }).gl(), anim: 1, vit: 0.35 };
  K.crevette = { m: poisson({ L: 1, H: 0.14, W: 0.1, peau: PEAUX.crevette, cNag: C("#ffb3a5"), dorsale: false, oeil: 0.05 }).gl(), anim: 1, vit: 2.2 };
  K.baudroie = { m: poisson({ L: 1, H: 0.45, W: 0.32, peau: PEAUX.baudroie, cNag: C("#1c1618"), forme: 0.3, oeil: 0.04, dorsale: false, extra: (f, L, H, W) => {
    f.aj(tube([[L * 0.3, H * 0.9, 0], [L * 0.5, H * 1.6, 0], [L * 0.72, H * 1.35, 0]], 0.012, 5, C("#2b2124")));
    f.aj(sphere(0.05, 10, C("#bff7ff", 14)), [L * 0.73, H * 1.3, 0]);
    for (let k = -4; k <= 4; k++) f.aj(voile([[L * 0.48, -H * 0.05, k * 0.04], [L * 0.47, -H * 0.3, k * 0.04 + 0.01], [L * 0.49, -H * 0.2, k * 0.04 + 0.02]], C("#e8e2d4")));
  } }).gl(), anim: 1, vit: 0.4, lueur: [0.6, 1, 1.1] };
  K.lumivore = { m: poisson({ L: 1, H: 0.08, W: 0.05, peau: PEAUX.lumivore, cNag: C("#3ff7ff", 3), forme: 0.4, queue: 0.8, dorsale: 1.8 }).gl(), anim: 1, vit: 0.8 };

  // tortue verte
  { const f = new F(), ec = (p) => MIX(C("#4a5a2a"), C("#8a6a32"), AB.bruit(p[0] * 7, p[2] * 7) * 0.8 + (Math.abs(Math.sin(p[0] * 9) * Math.sin(p[2] * 9)) < 0.08 ? 0.5 : 0));
    f.aj(sphere(0.5, 22, null).peindre(ec), [0, 0, 0], null, [1.05, 0.38, 0.8]);
    f.aj(sphere(0.48, 18, C("#e1d39a")), [0, -0.05, 0], null, [1, 0.25, 0.75]);
    f.aj(sphere(0.17, 14, C("#6f7a48")), [0.62, 0.02, 0], null, [1.3, 0.9, 0.9]);
    for (const z of [-0.07, 0.07]) f.aj(sphere(0.03, 6, C("#0c0c0c")), [0.75, 0.07, z]);
    const nag = (x, z, l, w) => { const g = sphere(0.5, 12, C("#6f7a48")).auxer(() => 1); f.aj(g, [x, -0.03, z], Q.axe([0, 1, 0], z > 0 ? -0.5 : 0.5), [l * 0.5, 0.05, w]); };
    nag(0.32, 0.62, 1.2, 0.42); nag(0.32, -0.62, 1.2, 0.42); nag(-0.42, 0.35, 0.5, 0.25); nag(-0.42, -0.35, 0.5, 0.25);
    K.tortue = { m: f.gl(), anim: 5, vit: 0.6 }; }
  // raie manta (ailes le long de Z)
  K.manta = { m: raie(C("#191d24"), C("#eef0f2"), 0).gl(), anim: 4, vit: 0.5 };
  K.spectre = { m: raie(C("#0a1a2a", 0.4), C("#2a7fa0", 1.5), 1).gl(), anim: 4, vit: 0.45 };
  // méduses
  K.atolla = { m: meduse(C("#7a0d14"), C("#3a6bff", 6), 16).gl(), anim: 3, vit: 0.7 };
  K.lune = { m: meduse(C("#f2d6e6", 0.6), C("#ffd0ea", 0.8), 30).gl(), anim: 3, vit: 0.6 };
  // siphonophore : longue chaîne lumineuse
  { const f = new F(), pts = []; for (let i = 0; i <= 60; i++) pts.push([-i * 0.35, Math.sin(i * 0.3) * 0.2, 0]);
    f.aj(tube(pts, 0.03, 6, C("#ffe3f6", 1.5), (t) => t));
    for (let i = 2; i < 60; i += 2) { f.aj(sphere(0.12, 8, C(i % 4 ? "#ff7ad9" : "#8a7bff", 5)).auxer(() => i / 60), pts[i]); }
    K.siphono = { m: f.gl(), anim: 6, vit: 0.4 }; }
  // calmar géant
  { const f = new F(), r = C("#b2382a"), r2 = C("#e57a5c");
    f.aj(tour([[0, 0.02], [0.4, 0.45], [2.5, 0.5], [4.0, 0.05]], 18, { axe: "x", c: (t, a, p) => MIX(r, r2, AB.bruit(p[0] * 3, p[2] * 5) * 0.6) }), [-4.2, 0, 0]);
    f.aj(voile([[-4.1, 0, 0], [-3.2, 0, 1.2], [-2.6, 0, 0], [-3.2, 0, -1.2]], r));
    f.aj(sphere(0.55, 16, r2), [0.1, 0, 0], null, [1, 0.85, 0.85]);
    for (const z of [-0.42, 0.42]) { f.aj(sphere(0.22, 12, C("#0a0a0a")), [0.2, 0.1, z]); f.aj(sphere(0.07, 6, C("#ffffff", 2)), [0.33, 0.15, z * 1.1]); }
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, long = k < 2 ? 9 : 4.2, pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([0.5 + t * long, Math.cos(a) * (0.25 + t * 0.3), Math.sin(a) * (0.25 + t * 0.3)]); } f.aj(tube(pts, (t) => (k < 2 ? 0.06 + (t > 0.85 ? 0.08 : 0) : 0.1 * (1 - t) + 0.02), 6, r, (t) => 1 + t)); }
    K.calmar = { m: f.gl(), anim: 7, vit: 0.5 }; }
  // pieuvre dumbo
  { const f = new F(), p = C("#f3b4c6", 0.15);
    f.aj(sphere(0.5, 18, p), [0, 0.3, 0], null, [0.9, 1.1, 0.9]);
    for (const z of [-1, 1]) f.aj(sphere(0.25, 10, C("#ffc8d6")).auxer(() => 1.5), [0, 0.65, z * 0.48], null, [0.6, 0.15, 0.9]);
    for (const z of [-0.18, 0.18]) f.aj(sphere(0.06, 8, C("#111111")), [0.38, 0.4, z]);
    f.aj(tour([[0.05, 0.42], [-0.25, 0.62], [-0.32, 0.5]], 16, { c: C("#f6c7d4"), aux: () => 1.6 }));
    K.dumbo = { m: f.gl(), anim: 7, vit: 0.7 }; }
  // isopode géant
  { const f = new F(), c = C("#b8a9b8");
    for (let i = 0; i < 9; i++) { const x = 0.45 - i * 0.11, r = 0.3 * Math.sin(((i + 1) / 10) * PI) + 0.08; f.aj(sphere(r, 14, MIX(c, C("#8e7f90"), i % 2 * 0.4)), [x, 0, 0], null, [0.35, 0.55, 1.2]); }
    for (let i = 0; i < 7; i++) for (const z of [-1, 1]) f.aj(tube([[0.35 - i * 0.11, -0.05, z * 0.25], [0.35 - i * 0.11, -0.2, z * 0.42]], 0.02, 4, c));
    f.aj(tube([[0.5, 0.02, 0.05], [0.8, 0.1, 0.25]], 0.015, 4, c)); f.aj(tube([[0.5, 0.02, -0.05], [0.8, 0.1, -0.25]], 0.015, 4, c));
    K.isopode = { m: f.gl(), anim: 0, vit: 0 }; }
  // La Gardienne : léviathan des abysses
  { const f = new F(), pts = [], N = 90, Lg = 1;
    for (let i = 0; i <= N; i++) pts.push([-i * Lg, 0, 0]);
    f.aj(tube(pts, (t) => (t < 0.06 ? 1.2 + t * 30 : 3.0 * Math.pow(1 - t, 0.7) + 0.2), 22, (t, a) => { const s = Math.sin(a); const ligne = Math.abs(Math.sin(t * 90)) > 0.93 && s > -0.2; return ligne ? C("#55f6ff", 7) : s > 0.3 ? MIX(C("#0d1a2e"), C("#241040"), t) : C("#0a0f18"); }, (t) => Math.min(1, t * 3)));
    // tête
    f.aj(sphere(2.3, 22, C("#0d1a2e")), [1.3, 0.2, 0], null, [1.7, 0.75, 1]);
    for (const z of [-1.1, 1.1]) { f.aj(sphere(0.38, 12, C("#ffe27a", 18)), [3.1, 0.65, z]); }
    // crêtes et nageoires
    for (let i = 4; i < N - 6; i += 5) { const t = i / N; f.aj(voile([[-i, 2.6 * Math.pow(1 - t, 0.7), 0], [-i - 4, 2.4 * Math.pow(1 - t, 0.7), 0], [-i - 1.5, 2.6 * Math.pow(1 - t, 0.7) + 2.5 * (1 - t), 0]], C("#7b4dff", 2.5), t * 1)); }
    for (const z of [-1, 1]) { f.aj(voile([[-6, -1, z * 2.5], [-14, -1, z * 2.8], [-9, -1.6, z * 9]], C("#1a2a50", 1.2), 0.15)); }
    for (const z of [-1, 1]) f.aj(tube([[3, 1.2, z * 0.9], [1, 2.8, z * 2.2], [-2, 3.6, z * 3.4]], (t) => 0.3 * (1 - t) + 0.05, 8, C("#55f6ff", 4)));
    K.gardienne = { m: f.gl(), anim: 6, vit: 0.6 }; }
};
function raie(dos, ventre, spectre) {
  const f = new F(), n = 22, m = 10;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const u = i / n, v = j / m * 2 - 1;
    const x = 1.2 - u * 2.4, demi = Math.sin(Math.pow(u, 0.8) * PI) * 2.4 * (1 - Math.pow(Math.abs(u - 0.38), 2) * 0.6), z = v * demi;
    const ep = 0.18 * (1 - v * v) * Math.sin(u * PI);
    f.s([x, ep, z], spectre ? MIX(dos, C("#58f2ff", 4), Math.pow(Math.abs(v), 6)) : dos);
  }
  const b = f.nv;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = [f.pos[(i * (m + 1) + j) * 3], f.pos[(i * (m + 1) + j) * 3 + 1], f.pos[(i * (m + 1) + j) * 3 + 2]]; f.s([p[0], -p[1] * 0.6, p[2]], ventre); }
  for (const o of [0, b]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, bb = a + 1, c = a + m + 1, d = c + 1; f.idx.push(a, c, bb, bb, c, d); }
  f.normales().orienter(() => [0, 0, 0]);
  f.aj(tube([[-1.15, 0, 0], [-3.2, 0.1, 0]], (t) => 0.06 * (1 - t) + 0.01, 5, dos));
  for (const z of [-0.35, 0.35]) f.aj(voile([[1.1, 0.05, z], [1.6, 0.05, z * 1.2], [1.5, -0.2, z * 1.4]], dos));
  return f;
}
function meduse(cloche, lumiere, nt) {
  const f = new F(), prof = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * PI * 0.55; prof.push([Math.cos(a) * 0.5, Math.sin(a) * 0.62 + 1e-3]); }
  f.aj(tour(prof, 24, { c: (t) => (t > 0.86 ? lumiere : cloche), aux: (t) => t }));
  f.aj(tour(prof.map(([h, r]) => [h - 0.04, r * 0.9]), 24, { c: MIX(cloche, C("#000000"), 0.3), aux: (t) => t }));
  for (let k = 0; k < nt; k++) { const a = (k / nt) * TAU, r = 0.55, pts = []; for (let i = 0; i <= 10; i++) pts.push([Math.cos(a) * r * (1 - i * 0.03), -i * 0.28, Math.sin(a) * r * (1 - i * 0.03)]); f.aj(tube(pts, 0.012, 4, MIX(lumiere, cloche, 0.4), (t) => 2 + t)); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, pts = []; for (let i = 0; i <= 8; i++) pts.push([Math.cos(a) * 0.12, -i * 0.18, Math.sin(a) * 0.12]); f.aj(tube(pts, 0.04, 6, cloche, (t) => 2 + t * 0.6)); }
  return f;
}

/* =========================================================
   FLORE, ROCHES, DÉCORS
   ========================================================= */
AB.DECORS = {};
AB.construireDecors = function () {
  const D = AB.DECORS, r = AB.graine(7);
  // roches (3 variantes)
  for (let k = 0; k < 3; k++) {
    const g = sphere(1, 22, C("#7a736b")).deformer((p) => { const n = AB.fbm(p[0] * 1.6 + k * 7, p[2] * 1.6 + p[1] * 1.3, 4); const s = 0.65 + n * 0.75; return [p[0] * s * (1 + k * 0.2), Math.max(-0.35, p[1] * s * (0.7 - k * 0.1)), p[2] * s]; });
    g.peindre((p, n) => MIX(MIX(C("#5e5852"), C("#8d857a"), AB.bruit(p[0] * 4, p[2] * 4)), C("#4c6b3a"), n[1] > 0.6 ? 0.35 : 0));
    D["roche" + k] = { m: g.gl() };
  }
  // corail corne de cerf (branches)
  { const f = new F(); const br = (p, d, l, rr, prof) => { const q = V.add(p, V.mul(d, l)); f.aj(tube([p, V.lerp(p, q, 0.5), q], (t) => rr * (1 - t * 0.35), 7, (t) => (prof > 2 && t > 0.7 ? C("#f4f8ff", 0.35) : C("#d9c2a8")), () => 0)); if (prof < 3) for (let i = 0; i < 2 + (prof < 1 ? 1 : 0); i++) { const nd = V.norm(V.add(d, [(r() - 0.5) * 1.3, 0.35 + r() * 0.3, (r() - 0.5) * 1.3])); br(q, nd, l * 0.72, rr * 0.7, prof + 1); } };
    for (let i = 0; i < 4; i++) br([0, 0, 0], V.norm([(r() - 0.5), 1, (r() - 0.5)]), 0.9, 0.12, 0);
    D.cerf = { m: f.gl() }; }
  // corail cerveau
  D.cerveau = { m: sphere(1, 30, C("#b89a5a")).deformer((p) => [p[0], Math.max(-0.1, p[1] * 0.75), p[2]]).peindre((p) => { const g = Math.sin(p[0] * 14 + Math.sin(p[2] * 9) * 2) * Math.sin(p[2] * 13 + Math.sin(p[0] * 7)); return MIX(C("#7e8a3c"), C("#d6c27a"), g * 0.5 + 0.5); }).gl() };
  // corail table
  { const f = new F(); f.aj(cyl(0.12, 0.08, 0.8, 8, C("#9c8a6a"))); f.aj(cyl(1.5, 1.7, 0.12, 24, null).peindre((p) => MIX(C("#c9b8a0"), C("#efe2c8"), AB.bruit(p[0] * 3, p[2] * 3))), [0, 0.8, 0]); D.table = { m: f.gl() }; }
  // gorgone (éventail)
  { const f = new F(); const br = (p, d, l, rr, prof) => { const q = V.add(p, V.mul(d, l)); f.aj(tube([p, q], rr, 4, C("#b0225a"), () => (p[1] + q[1]) * 0.25)); if (prof < 5) for (let i = 0; i < 2; i++) { const a = Math.atan2(d[1], d[0]) + (i ? 0.45 : -0.45) + (r() - 0.5) * 0.3; br(q, [Math.cos(a), Math.sin(a), (r() - 0.5) * 0.1], l * 0.78, rr * 0.75, prof + 1); } };
    br([0, 0, 0], [0, 1, 0], 0.7, 0.06, 0); f.auxer((p) => Math.min(1, p[1] / 3)); D.gorgone = { m: f.gl(), anim: 2 }; }
  // anémone
  { const f = new F(); f.aj(cyl(0.35, 0.4, 0.3, 16, C("#7a2b4a")));
    for (let k = 0; k < 46; k++) { const a = r() * TAU, rr = r() * 0.34, base = [Math.cos(a) * rr, 0.3, Math.sin(a) * rr], h = 0.5 + r() * 0.35; f.aj(tube([base, V.add(base, [Math.cos(a) * 0.15, h * 0.6, Math.sin(a) * 0.15]), V.add(base, [Math.cos(a) * 0.3, h, Math.sin(a) * 0.3])], (t) => 0.035 * (1 - t * 0.5), 5, (t) => (t > 0.85 ? C("#c6ff8a", 1.2) : C("#e07ab8")), (t) => t)); }
    D.anemone = { m: f.gl(), anim: 2 }; }
  // kelp géant
  { const f = new F(), H = 26;
    const pts = []; for (let i = 0; i <= 26; i++) pts.push([Math.sin(i * 0.4) * 0.25, (i / 26) * H, Math.cos(i * 0.3) * 0.2]);
    f.aj(tube(pts, 0.07, 5, C("#6b5a1f"), (t) => t));
    for (let i = 2; i < 26; i++) { const p = pts[i], a = i * 2.4, d = [Math.cos(a), 0.4, Math.sin(a)], l = 1.6 + r() * 0.8, lp = []; for (let k = 0; k <= 5; k++) lp.push(V.add(p, V.mul(V.norm(V.add(d, [0, -k * 0.12, 0])), (k / 5) * l))); f.aj(ruban(lp, (t) => 0.35 * Math.sin(t * PI) + 0.05, V.norm(V.cross(d, [0, 1, 0])), (t) => MIX(C("#7a6a1a"), C("#b49a2a"), t), () => i / 26)); f.aj(sphere(0.09, 6, C("#8a7a22")), p, null, 1); }
    D.kelp = { m: f.gl(), anim: 2 }; }
  // posidonie (herbier)
  { const f = new F(); for (let k = 0; k < 26; k++) { const a = r() * TAU, rr = r() * 0.6, b = [Math.cos(a) * rr, 0, Math.sin(a) * rr], h = 0.8 + r() * 0.9, d = [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2]; const lp = []; for (let i = 0; i <= 6; i++) lp.push(V.add(b, V.mul(V.norm(V.add(d, [Math.cos(a) * i * 0.05, 0, Math.sin(a) * i * 0.05])), (i / 6) * h))); f.aj(ruban(lp, 0.07, [-Math.sin(a), 0, Math.cos(a)], (t) => MIX(C("#2f5a22"), C("#6f9a3a"), t), (t) => t)); }
    D.posidonie = { m: f.gl(), anim: 2 }; }
  // éponges tubes
  { const f = new F(); for (let k = 0; k < 5; k++) { const a = r() * TAU, rr = r() * 0.4, h = 0.6 + r() * 1.1; f.aj(tour([[0, 0.12], [h * 0.6, 0.17], [h, 0.2], [h, 0.15], [h * 0.2, 0.1]], 12, { c: (t) => MIX(C("#e6a21a"), C("#ff6a2a"), t) }), [Math.cos(a) * rr, 0, Math.sin(a) * rr]); } D.eponge = { m: f.gl() }; }
  // éponge de verre (Euplectella)
  { const f = tour([[0, 0.08], [0.6, 0.22], [1.6, 0.28], [2.1, 0.3], [2.15, 0.2]], 20, { c: (t, a, p) => (Math.abs(Math.sin(a * 6 + p[1] * 3)) > 0.88 || Math.abs(Math.sin(a * 6 - p[1] * 3)) > 0.88 ? C("#eaf6ff", 1.6) : C("#9fb0bb")) }); D.verre = { m: f.gl() }; }
  // crinoïde (lys de mer)
  { const f = new F(); f.aj(tube([[0, 0, 0], [0.1, 1, 0], [0, 2, 0.1]], 0.04, 5, C("#d8b65a"), (t) => t * 0.8));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, lp = []; for (let i = 0; i <= 8; i++) { const t = i / 8; lp.push([Math.cos(a) * t * 0.7, 2 + Math.sin(t * PI) * 0.5 - t * 0.2, Math.sin(a) * t * 0.7]); } f.aj(ruban(lp, 0.09, [-Math.sin(a), 0, Math.cos(a)], C("#ffd36a", 0.3), () => 1)); }
    D.crinoide = { m: f.gl(), anim: 2 }; }
  // plume de mer bioluminescente
  { const f = new F(); f.aj(tube([[0, 0, 0], [0, 1.4, 0]], 0.05, 6, C("#e6a2c8"), (t) => t));
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const y = 0.4 + i * 0.09; f.aj(ruban([[0, y, 0], [s * 0.18, y + 0.08, 0], [s * 0.3, y + 0.2, 0]], 0.08, [0, 0, 1], C("#c78aff", 2.2), () => y / 1.4)); }
    D.plume = { m: f.gl(), anim: 2 }; }
  // vers géants (Riftia)
  { const f = new F(); for (let k = 0; k < 14; k++) { const a = r() * TAU, rr = r() * 0.5, h = 1 + r() * 1.4, b = [Math.cos(a) * rr, 0, Math.sin(a) * rr]; f.aj(tube([b, V.add(b, [0.05, h, 0.03])], 0.07, 7, C("#efe9dc"), (t) => t * 0.3)); f.aj(sphere(0.12, 10, C("#e0261c", 0.3)).auxer(() => 0.5), V.add(b, [0.05, h + 0.12, 0.03]), null, [1, 1.6, 1]); } D.riftia = { m: f.gl(), anim: 2 }; }
  // cheminée hydrothermale
  { const f = tour([[0, 2.2], [3, 1.4], [6, 1.0], [8, 0.7], [8.6, 0.5], [8.6, 0.3]], 18, { c: (t, a) => (t > 0.85 ? C("#ff7a1a", 2.5) : MIX(C("#1a1412"), C("#4a2f20"), AB.bruit(a * 3, t * 20))) }).deformer((p) => { const n = AB.fbm(p[0] * 1.2 + p[1] * 0.7, p[2] * 1.2 + p[1] * 0.5, 3); return [p[0] * (0.75 + n * 0.6), p[1], p[2] * (0.75 + n * 0.6)]; });
    f.peindre((p, n, a, i) => { const c = [f.col[i * 4], f.col[i * 4 + 1], f.col[i * 4 + 2], f.col[i * 4 + 3]]; const fis = AB.bruit(p[1] * 2, Math.atan2(p[2], p[0]) * 3) > 0.82 && p[1] > 3 ? C("#ff5a10", 3) : null; return fis || c; });
    D.cheminee = { m: f.gl() }; }
  // lys des abysses (inventé) : fleur lumineuse de la cité
  { const f = new F(); f.aj(tube([[0, 0, 0], [0.15, 0.8, 0], [0, 1.6, 0.1]], 0.04, 6, C("#2a5a6a"), (t) => t));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, lp = []; for (let i = 0; i <= 6; i++) { const t = i / 6; lp.push([Math.cos(a) * t * 0.5, 1.6 + Math.sin(t * PI * 0.8) * 0.45, Math.sin(a) * t * 0.5]); } f.aj(ruban(lp, (t) => 0.3 * Math.sin(t * PI), [-Math.sin(a), 0, Math.cos(a)], (t) => MIX(C("#7a5cff", 3), C("#5ff7ff", 5), t), () => 1)); }
    f.aj(sphere(0.12, 10, C("#ffffff", 8)), [0, 1.75, 0]);
    D.lys = { m: f.gl(), anim: 2 }; }

  // ---- Ruines de la cité ----
  const pierre = (p) => MIX(C("#5a6468"), C("#7d8a8e"), AB.bruit(p[0] * 2 + p[2], p[1] * 2));
  { const f = new F(); f.aj(tour([[0, 0.9], [0.4, 0.9], [0.5, 0.7], [7, 0.62], [7.2, 0.85], [7.6, 0.9], [7.6, 0.05]], 16, { c: (t, a, p) => MIX(pierre(p), C("#3a4448"), Math.abs(Math.sin(a * 8)) > 0.92 ? 0.6 : 0) })); D.colonne = { m: f.gl() }; }
  { const f = new F(); f.aj(boite(3, 2, 2, pierre)); f.aj(boite(1.2, 0.3, 2.02, (p) => C("#2be8ff", 3)), [0, 0.3, 0]); D.bloc = { m: f.gl() }; }
  { const f = new F(); for (const x of [-4, 4]) f.aj(boite(1.6, 9, 1.6, pierre), [x, 4.5, 0]);
    const arc = []; for (let i = 0; i <= 16; i++) { const a = PI - (i / 16) * PI; arc.push([Math.cos(a) * 4, 9 + Math.sin(a) * 3, 0]); } f.aj(tube(arc, 0.85, 8, C("#6a767a")));
    D.arche = { m: f.gl() }; }
  // obélisque à glyphe (à scanner aux UV)
  { const f = new F(); f.aj(tour([[0, 1], [6, 0.7], [7, 0.05]], 4, { c: pierre }), [0, 0, 0], Q.axe([0, 1, 0], PI / 4));
    f.aj(boite(0.05, 1.4, 1, (p) => C("#2be8ff", 5)), [0.62, 3.5, 0]); f.aj(boite(1, 1.4, 0.05, (p) => C("#2be8ff", 5)), [0, 3.5, 0.62]);
    D.obelisque = { m: f.gl() }; }
  // statue (gardien de pierre)
  { const f = new F(); f.aj(boite(2.4, 1, 2.4, pierre)); f.aj(tour([[0.5, 0.9], [2.5, 0.75], [4, 0.95], [4.5, 0.5]], 12, { c: pierre })); f.aj(sphere(0.7, 14, null).peindre(pierre), [0, 5.1, 0], null, [1, 1.2, 1]);
    for (const z of [-0.25, 0.25]) f.aj(sphere(0.1, 6, C("#2be8ff", 6)), [0.62, 5.2, z]);
    for (const z of [-1, 1]) f.aj(tube([[0, 4, z * 0.9], [0.4, 3, z * 1.2], [0.6, 2, z * 1.1]], 0.25, 8, C("#6a767a")));
    D.statue = { m: f.gl() }; }
  // la grande porte
  { const f = new F(); for (const x of [-9, 9]) f.aj(boite(4, 24, 4, pierre), [x, 12, 0]); f.aj(boite(24, 4, 4.4, pierre), [0, 25, 0]);
    f.aj(boite(14, 20, 1, (p) => MIX(C("#1c2428"), C("#2be8ff", 2.5), Math.abs(Math.sin(p[0] * 1.3) * Math.sin(p[1] * 1.1)) > 0.93 ? 1 : 0)), [0, 10, 0]);
    f.aj(tour([[0, 2.4], [0.3, 2.4], [0.3, 0.05]], 24, { c: C("#55f6ff", 8) }), [0, 15, 0.6], Q.axe([1, 0, 0], PI / 2));
    D.porte = { m: f.gl() }; }

  // ---- Épave du San Lucar ----
  { const f = new F(), bois = (p) => MIX(C("#3a2a1c"), C("#5d4630"), AB.bruit(p[0] * 0.8, p[1] * 4)), algue = C("#3d5a2a");
    const h = tour([[-14, 0.3], [-12, 3.2], [6, 3.6], [12, 2.2], [15, 0.4]], 26, { axe: "x", ry: 1.1, rz: 0.95, c: (t, a, p) => (p[1] > 2.4 ? algue : bois(p)) }).deformer((p) => [p[0], Math.min(p[1], 2.8) + (p[0] > 4 ? 0 : 0), p[2]]);
    // coque brisée : on enfonce une partie
    h.deformer((p) => (p[0] > 3 && p[0] < 7 && p[1] > 0 ? [p[0], p[1] * 0.3, p[2] * 1.05] : p));
    f.aj(h);
    f.aj(boite(26, 0.3, 6, (p) => MIX(bois(p), algue, 0.4)), [0, 2.6, 0]);
    f.aj(boite(6, 4, 6.4, bois), [-10, 4.5, 0]);
    f.aj(tube([[-3, 2.6, 0], [-3.5, 13, 0.4]], 0.4, 8, C("#4a3624"))); f.aj(tube([[-3.4, 11, -3], [-3.4, 11.2, 3]], 0.18, 6, C("#4a3624")));
    f.aj(tube([[9, 2.6, 0], [12, 7, 0.3]], 0.35, 8, C("#4a3624")));
    for (let k = 0; k < 4; k++) for (const z of [-1, 1]) f.aj(cyl(0.22, 0.18, 2, 8, C("#2a2d30")), [-6 + k * 3, 1.8, z * 3.4], Q.axe([1, 0, 0], z * PI / 2));
    D.epave = { m: f.gl() }; }
  // ---- Trésors ----
  D.amphore = { m: tour([[0, 0.05], [0.1, 0.22], [0.5, 0.38], [0.9, 0.3], [1.1, 0.12], [1.3, 0.1], [1.35, 0.16], [1.36, 0.05]], 16, { c: (t) => MIX(C("#a2532a"), C("#c77a45"), t) }).aj(tube([[0.1, 1.15, 0], [0.32, 1.1, 0], [0.33, 0.85, 0]], 0.035, 5, C("#a2532a"))).aj(tube([[-0.1, 1.15, 0], [-0.32, 1.1, 0], [-0.33, 0.85, 0]], 0.035, 5, C("#a2532a"))).gl() };
  { const f = new F(), bois = C("#5a3a1c"), or = C("#ffcf4a", 0.8); f.aj(boite(1.2, 0.7, 0.8, bois), [0, 0.35, 0]); f.aj(tour([[-0.6, 0.4], [0.6, 0.4]], 14, { axe: "x", rz: 1, c: bois }).deformer((p) => [p[0], Math.max(0, p[1]), p[2]]), [0, 0.7, 0]); for (const x of [-0.45, 0.45]) f.aj(boite(0.08, 1.12, 0.84, or), [x, 0.55, 0]); f.aj(boite(0.2, 0.25, 0.05, or), [0, 0.55, 0.42]); for (let k = 0; k < 8; k++) f.aj(sphere(0.08, 6, C("#ffd75a", 3)), [-0.4 + k * 0.11, 0.78, (k % 3 - 1) * 0.15]); D.coffre = { m: f.gl() }; }
  D.cloche = { m: tour([[0, 0.55], [0.1, 0.5], [0.6, 0.35], [0.9, 0.3], [1, 0.15], [1.1, 0.05]], 18, { c: C("#8a6a2a") }).aj(cyl(0.05, 0.05, 0.25, 6, C("#8a6a2a")), [0, 1.05, 0]).gl() };
  { const f = new F(), or = C("#e8b83a", 0.6); for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; pts.push([Math.cos(a) * (0.6 - k * 0.12), Math.sin(a) * (0.6 - k * 0.12), 0]); } f.aj(tube(pts, 0.04, 6, or), [0, 0.7, 0], Q.axe([0, 1, 0], k * 0.7)); } f.aj(sphere(0.12, 10, C("#ffe9a0", 3)), [0, 0.7, 0]); D.astrolabe = { m: f.gl() }; }
  { const f = new F(); f.aj(sphere(0.5, 16, C("#b9a7a0")).deformer((p) => [p[0], Math.max(0, p[1]) * 0.3, p[2]]), [0, 0, 0]); f.aj(sphere(0.5, 16, C("#e6dcd6")).deformer((p) => [p[0], Math.max(0, p[1]) * 0.3, p[2]]), [-0.2, 0.15, 0], Q.axe([0, 0, 1], 1.0)); f.aj(sphere(0.16, 14, C("#20242c", 1.2)), [0.05, 0.16, 0]); D.perle = { m: f.gl() }; }
  { const f = new F(), or = C("#ffcf4a", 0.6); for (let k = 0; k < 22; k++) { const a = r() * TAU, rr = r() * 0.5; f.aj(cyl(0.12, 0.12, 0.03, 10, or), [Math.cos(a) * rr, k * 0.012, Math.sin(a) * rr], Q.axe([1, 0, 0], (r() - 0.5) * 0.6)); } D.pieces = { m: f.gl() }; }
  { const f = new F(); for (let k = 0; k < 9; k++) { const a = r() * TAU, inc = 0.2 + r() * 0.5, h = 0.8 + r() * 1.4, q = Q.mul(Q.axe([0, 1, 0], a), Q.axe([0, 0, 1], inc)); f.aj(tour([[0, 0.14], [h * 0.8, 0.14], [h, 0.01]], 6, { c: C("#ff8a2a", 4) }), [0, 0, 0], q); } D.cristal = { m: f.gl() }; }
  { const f = new F(); for (let k = 0; k < 9; k++) { const a = r() * TAU, inc = 0.2 + r() * 0.5, h = 0.8 + r() * 1.4, q = Q.mul(Q.axe([0, 1, 0], a), Q.axe([0, 0, 1], inc)); f.aj(tour([[0, 0.14], [h * 0.8, 0.14], [h, 0.01]], 6, { c: C("#5ff7ff", 5) }), [0, 0, 0], q); } D.cristalB = { m: f.gl() }; }
  { const f = new F(), jade = C("#2f9a6a", 0.3); f.aj(boite(0.5, 0.2, 0.5, jade), [0, 0.1, 0]); f.aj(tour([[0.2, 0.2], [0.8, 0.18], [1, 0.22], [1.1, 0.05]], 10, { c: jade })); f.aj(sphere(0.2, 10, jade), [0, 1.25, 0]); for (const z of [-0.07, 0.07]) f.aj(sphere(0.04, 6, C("#ff3a3a", 8)), [0.17, 1.28, z]); D.idole = { m: f.gl() }; }
  { const f = new F(); f.aj(boite(0.9, 1.2, 0.18, (p) => C("#4a5458")), [0, 0.6, 0]); for (let k = 0; k < 5; k++) f.aj(boite(0.6, 0.06, 0.02, C("#2be8ff", 5)), [0, 0.3 + k * 0.2, 0.1]); D.tablette = { m: f.gl() }; }
  D.coeur = { m: sphere(1, 26, null).peindre((p) => MIX(C("#5ff7ff", 6), C("#a07aff", 6), Math.sin(p[1] * 5 + p[0] * 3) * 0.5 + 0.5)).gl() };

  // faisceau (cône le long de +X, longueur 1)
  { const f = new F(), seg = 20, ang = 0.42, n = 12; for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU, rr = Math.tan(ang) * t + 0.02; f.s([t, Math.cos(a) * rr, Math.sin(a) * rr], [1, 1, 1, 0], t, V.norm([-Math.tan(ang), Math.cos(a), Math.sin(a)])); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); f.idx.push(a, b, a + seg, b, b + seg, a + seg); }
    D.faisceau = { m: f.gl(), angle: ang }; }
};

})(window.AB);
