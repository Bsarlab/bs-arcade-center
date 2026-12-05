// =========================================================
// ABYSSES — modèles détaillés générés en code (three.js)
// créatures, coraux, plantes, sous-marin, pilote, navire, ruines
// =========================================================
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { patch } from "./rendu.js?v=10";
import * as T from "./tex.js?v=9";

const AB = window.AB;
const PI = Math.PI, TAU = PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const col = (h) => new THREE.Color(h);

/* =========================================================
   Constructeurs de géométrie (position, normal, uv, aux)
   ========================================================= */
function fin(g, auxFn) {
  if (!g.index) g = g.toNonIndexed ? g : g;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count, a = new Float32Array(n), p = g.attributes.position;
  for (let i = 0; i < n; i++) a[i] = auxFn ? auxFn(p.getX(i), p.getY(i), p.getZ(i)) : 0;
  g.setAttribute("aux", new THREE.BufferAttribute(a, 1));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "aux"].includes(k)) g.deleteAttribute(k);
  return g;
}
// tour le long de X : profil [[x, r]], section elliptique (ry, rz), uv : u le long, v autour
function latheX(prof, segs, ry = 1, rz = 1, forme) {
  const n = prof.length, P = [], UV = [], I = [];
  for (let i = 0; i < n; i++) {
    const [x, r] = prof[i], t = i / (n - 1);
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * TAU; let y = Math.sin(a) * r * ry, z = Math.cos(a) * r * rz;
      if (forme) [y, z] = forme(t, a, y, z, r);
      P.push(x, y, z); UV.push(t, j / segs);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// tour autour de Y : profil [[y, r]]
function latheY(prof, segs) { const g = new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(Math.max(r, 0.0005), y)), segs); return g; }
// tube à rayon variable le long d'un chemin
function tube(pts, rfn, segs = 8, rings) {
  const courbe = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V3(...p))));
  const n = rings || Math.max(4, pts.length * 4), P = [], UV = [], I = [];
  const fr = courbe.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = courbe.getPointAt(t), r = typeof rfn === "function" ? rfn(t) : rfn, N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= segs; j++) { const a = (j / segs) * TAU, d = N.clone().multiplyScalar(Math.cos(a)).add(B.clone().multiplyScalar(Math.sin(a))); P.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); UV.push(t, j / segs); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// ruban (feuille, nageoire souple)
function ruban(pts, wfn, cote, n = 10) {
  const courbe = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V3(...p)))), P = [], UV = [], I = [];
  const c0 = cote.isVector3 ? cote : V3(...cote);
  for (let i = 0; i <= n; i++) { const t = i / n, c = courbe.getPointAt(t), w = typeof wfn === "function" ? wfn(t) : wfn; P.push(c.x - c0.x * w / 2, c.y - c0.y * w / 2, c.z - c0.z * w / 2, c.x + c0.x * w / 2, c.y + c0.y * w / 2, c.z + c0.z * w / 2); UV.push(0, t, 1, t); }
  for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// voile plane subdivisée (nageoire) : contour polygonal -> triangulation en éventail subdivisée
function voile(contour, sub = 6) {
  const P = [], UV = [], I = [];
  const c = contour.map((p) => V3(...p)), o = c[0];
  let bb = new THREE.Box3().setFromPoints(c), sz = bb.getSize(V3()), base = 0;
  for (let k = 1; k < c.length - 1; k++) {
    const a = c[k], b = c[k + 1];
    for (let i = 0; i <= sub; i++) for (let j = 0; j <= sub - i; j++) { const u = i / sub, v = j / sub; const p = o.clone().multiplyScalar(1 - u - v).add(a.clone().multiplyScalar(u)).add(b.clone().multiplyScalar(v)); P.push(p.x, p.y, p.z); UV.push((p.x - bb.min.x) / (sz.x || 1), (p.y - bb.min.y) / (sz.y || 1)); }
    let id = 0; const idx = []; for (let i = 0; i <= sub; i++) { idx.push([]); for (let j = 0; j <= sub - i; j++) idx[i].push(base + id++); }
    for (let i = 0; i < sub; i++) for (let j = 0; j < sub - i; j++) { I.push(idx[i][j], idx[i + 1][j], idx[i][j + 1]); if (j < sub - i - 1) I.push(idx[i + 1][j], idx[i + 1][j + 1], idx[i][j + 1]); }
    base += id;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const place = (g, p = [0, 0, 0], r = [0, 0, 0], e = 1) => { const m = new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof e === "number" ? V3(e, e, e) : V3(...e)); g.applyMatrix4(m); return g; };
const fus = (list) => mergeGeometries(list, true);

/* =========================================================
   Matériaux
   ========================================================= */
function phys(o, p = {}) { return patch(new THREE.MeshPhysicalMaterial(o), p); }
function std(o, p = {}) { return patch(new THREE.MeshStandardMaterial(o), p); }

/* =========================================================
   POISSONS
   ========================================================= */
const ESP_POISSON = {
  clown: { L: 1, H: 0.3, W: 0.13, nag: ["#ff6a0a", "#111111"], iris: "#ff9a40", forme: 0.65, dorsale: 1.45, queue: 0.45 },
  chirurgien: { L: 1, H: 0.4, W: 0.1, nag: ["#1a4dff", "#0a1030"], queueC: ["#ffd21a", "#e8a000"], iris: "#ffe04a", forme: 0.6, dorsale: 1.3 },
  sardine: { L: 1, H: 0.17, W: 0.09, nag: ["#b8cad6", "#7b8f9e"], iris: "#d6d6d6", forme: 0.55, dorsale: 1.35, fourche: 1 },
  perroquet: { L: 1, H: 0.34, W: 0.15, nag: ["#ff8fc0", "#21c7a8"], iris: "#ffcf4a", forme: 0.6 },
  merou: { L: 1, H: 0.3, W: 0.17, nag: ["#5b3b25", "#2a1a10"], iris: "#c9a227", forme: 0.5, dorsale: 1.25, oeil: 0.05 },
  hache: { L: 1, H: 0.58, W: 0.06, nag: ["#d9e3ea", "#ffffff"], iris: "#9ad8ff", forme: 0.42, oeil: 0.13 },
  lanterne: { L: 1, H: 0.2, W: 0.1, nag: ["#1d2330", "#3a4660"], iris: "#bfe8ff", oeil: 0.11 },
  chimere: { L: 1, H: 0.22, W: 0.12, nag: ["#b7aec2", "#8a809a"], iris: "#68f0ff", forme: 0.35, queue: 0.12, oeil: 0.12, longueQueue: 1 },
  requin: { L: 1, H: 0.15, W: 0.15, nag: ["#3d5566", "#2a3c48"], iris: "#2a2a2a", forme: 0.48, dorsale: 2.4, oeil: 0.018, queue: 1.15, tete: "plate" },
  crevette: { L: 1, H: 0.14, W: 0.1, nag: ["#ffb3a5", "#ff6a50"], iris: "#111111", dorsale: false, oeil: 0.06, pattes: 1 },
  baudroie: { L: 1, H: 0.46, W: 0.34, nag: ["#1c1618", "#0b0809"], iris: "#cfd8a0", forme: 0.3, oeil: 0.04, dorsale: false, leurre: 1, dents: 1 },
  lumivore: { L: 1, H: 0.08, W: 0.05, nag: ["#3ff7ff", "#0a2a40"], iris: "#ffffff", forme: 0.4, queue: 0.8, dorsale: 1.8 },
};
function geoPoisson(o) {
  const L = o.L, H = o.H, W = o.W, prof = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40; let r = Math.pow(Math.sin(PI * Math.min(1, Math.pow(t, o.forme || 0.65))), 0.8) * 0.5 + 0.012;
    if (o.longueQueue && t > 0.6) r *= 1 - (t - 0.6) * 1.8;
    prof.push([L / 2 - t * L, r]);
  }
  const corps = latheX(prof, 36, H * 2, W * 2, (t, a, y, z) => {
    // ventre légèrement aplati, museau pointu, bouche
    if (y < 0) y *= 0.86;
    if (o.tete === "plate" && t < 0.18) { y *= 0.65 + t * 2; z *= 1.25 - t; }
    if (t < 0.06 && Math.abs(y) < H * 0.12) z *= 0.85;
    return [y, z];
  });
  const parts = [fin(corps, (x) => Math.max(0, Math.min(1.1, (L / 2 - x) / L)))];
  const nag = [];
  const qx = -L / 2, qh = (o.queue || 0.5) * H * 2;
  // caudale (fourchue)
  const f = o.fourche ? 0.35 : 0.12;
  nag.push(fin(voile([[qx + 0.03 * L, 0, 0], [qx - L * 0.25, qh * 0.68, 0], [qx - L * (0.25 - f * 0.4), qh * 0.12, 0], [qx - L * 0.13 + f * 0.05, 0, 0], [qx - L * (0.25 - f * 0.4), -qh * 0.12, 0], [qx - L * 0.25, -qh * 0.68, 0]], 6), () => 1.12));
  if (o.dorsale !== false) nag.push(fin(voile([[L * 0.16, H * 0.9, 0], [L * 0.1, H * (o.dorsale || 1.5), 0], [-L * 0.1, H * (o.dorsale || 1.5) * 0.9, 0], [-L * 0.28, H * 0.8, 0]], 6), (x) => Math.max(0, (L / 2 - x) / L)));
  nag.push(fin(voile([[L * 0.02, -H * 0.82, 0], [-L * 0.08, -H * 1.3, 0], [-L * 0.24, -H * 0.72, 0]], 5), (x) => Math.max(0, (L / 2 - x) / L)));
  for (const s of [-1, 1]) {
    nag.push(fin(voile([[L * 0.22, -H * 0.15, s * W * 0.85], [L * 0.05, -H * 0.35, s * W * 2.4], [L * 0.02, -H * 0.05, s * W * 2.1]], 4), () => 0.25));
    nag.push(fin(voile([[L * 0.12, -H * 0.8, s * W * 0.4], [L * 0.0, -H * 1.15, s * W * 1.0], [-L * 0.04, -H * 0.82, s * W * 0.5]], 3), () => 0.35));
  }
  if (o.pattes) for (let k = 0; k < 6; k++) for (const s of [-1, 1]) nag.push(fin(tube([[L * 0.2 - k * 0.07, -H * 0.5, s * W * 0.5], [L * 0.22 - k * 0.07, -H * 1.1, s * W * 1.2]], 0.008, 4, 3), () => 0.3));
  if (o.pattes) for (const s of [-1, 1]) nag.push(fin(tube([[L * 0.5, H * 0.1, s * W * 0.3], [L * 0.9, H * 0.6, s * W * 1.5], [L * 1.3, H * 0.2, s * W * 2.5]], 0.006, 4, 8), () => 0));
  const yeux = [];
  const oe = o.oeil || 0.07;
  for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(oe * L, 16, 12); g.rotateY(s > 0 ? -0.35 : PI + 0.35); place(g, [L * 0.35, H * 0.22, s * W * 0.92]); yeux.push(fin(g, () => 0)); }
  if (o.leurre) {
    nag.push(fin(tube([[L * 0.3, H * 0.92, 0], [L * 0.5, H * 1.7, 0], [L * 0.75, H * 1.4, 0]], (t) => 0.014 * (1 - t * 0.5), 5, 12), () => 0));
    yeux.push(fin(place(new THREE.SphereGeometry(0.055, 14, 10), [L * 0.76, H * 1.36, 0]), () => 0));
  }
  if (o.dents) for (let k = -5; k <= 5; k++) for (const s of [1, -1]) nag.push(fin(place(new THREE.ConeGeometry(0.012, 0.09, 5), [L * 0.49, s * H * 0.08, k * 0.045], [s > 0 ? PI : 0, 0, 0]), () => 0));
  return fus([fus(parts), fus(nag), fus(yeux)].map((g) => { g.clearGroups(); return g; }));
}
function matsPoisson(esp, o) {
  const p = T.peau(esp), n = T.nageoire(o.nag[0], o.nag[1]), nq = o.queueC ? T.nageoire(o.queueC[0], o.queueC[1]) : n;
  const base = { instPhase: true, anim: "poisson", vit: o.vit || 1, cle: "poisson" };
  const corps = phys({ map: p.map, normalMap: p.normalMap, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.35, iridescence: p.brillant, iridescenceIOR: 1.6, metalness: p.brillant * 0.25, emissiveMap: p.emissiveMap, emissive: p.emissiveMap ? col("#7fe0ff") : col(0), emissiveIntensity: p.emissiveMap ? 3 : 0, sheen: 0.2 }, base);
  const nageo = std({ map: nq.map, normalMap: n.normalMap, roughness: 0.55, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, depthWrite: false, opacity: 0.95, emissive: esp === "lumivore" ? col("#3ff7ff") : col(0), emissiveIntensity: esp === "lumivore" ? 1.2 : 0 }, Object.assign({}, base, { cle: "nageoire" }));
  const yeux = phys({ map: T.oeil(o.iris), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, emissive: o.leurre ? col("#c8fbff") : col(0), emissiveIntensity: o.leurre ? 8 : 0 }, Object.assign({}, base, { cle: "oeil" }));
  return [corps, nageo, yeux];
}

/* =========================================================
   AUTRES CRÉATURES
   ========================================================= */
function geoTortue() {
  const g = [], ca = T.carapace();
  const dos = new THREE.SphereGeometry(0.5, 40, 20, 0, TAU, 0, PI / 2); dos.scale(1.05, 0.42, 0.82);
  // uv planaire vue du dessus
  const p = dos.attributes.position, uv = dos.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.05 + 0.5, p.getZ(i) / 0.82 + 0.5);
  g.push([fin(dos), 0]);
  const vent = new THREE.SphereGeometry(0.49, 32, 10, 0, TAU, PI / 2, PI / 2); vent.scale(1.02, 0.2, 0.8); g.push([fin(vent), 1]);
  const tete = latheX([[0.92, 0.01], [0.88, 0.1], [0.78, 0.15], [0.62, 0.13], [0.5, 0.11]], 20, 0.85, 1); g.push([fin(tete), 1]);
  for (const s of [-1, 1]) { const o = place(new THREE.SphereGeometry(0.03, 10, 8), [0.8, 0.07, s * 0.08]); g.push([fin(o), 2]); }
  const nage = (x, z, l, w, r) => { const f = new THREE.SphereGeometry(0.5, 18, 8); f.scale(l, 0.06, w); f.translate(l * 0.45, 0, 0); f.rotateY(r); f.translate(x, -0.04, z); return fin(f, () => 1); };
  g.push([nage(0.3, 0.42, 0.9, 0.26, -2.4), 1], [nage(0.3, -0.42, 0.9, 0.26, 2.4), 1], [nage(-0.42, 0.3, 0.35, 0.16, -2.8), 1], [nage(-0.42, -0.3, 0.35, 0.16, 2.8), 1]);
  const queue = latheX([[-0.5, 0.06], [-0.68, 0.01]], 8); g.push([fin(queue), 1]);
  const parGroupe = [0, 1, 2].map((k) => fus(g.filter(([, i]) => i === k).map(([x]) => x)));
  const geo = fus(parGroupe.map((x) => { x.clearGroups(); return x; }));
  const peau = T.peauTachee("#6f7a48", "#d8c98a", 26, 0.58);
  const base = { instPhase: true, anim: "tortue", vit: 0.6, cle: "tortue" };
  return { geo, mats: [phys({ map: ca.map, normalMap: ca.normalMap, roughness: 0.45, clearcoat: 0.6 }, base), phys({ map: peau.map, normalMap: peau.normalMap, roughness: 0.6, clearcoat: 0.2 }, base), phys({ color: 0x080808, roughness: 0.05, clearcoat: 1 }, base)] };
}
function geoRaie(spectre) {
  const n = 40, m = 20, P = [], UV = [], I = [];
  for (const face of [1, -1]) {
    const b = P.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n, v = (j / m) * 2 - 1;
      const x = 1.2 - u * 2.4, demi = Math.sin(Math.pow(u, 0.8) * PI) * 2.4 * (1 - Math.pow(Math.abs(u - 0.38), 2) * 0.6);
      const ep = 0.2 * (1 - v * v) * Math.sin(u * PI) * face * (face < 0 ? 0.6 : 1);
      P.push(x, ep, v * demi); UV.push(u, j / m);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j, bb = a + 1, c = a + m + 1, d = c + 1; if (face > 0) I.push(a, c, bb, bb, c, d); else I.push(a, bb, c, bb, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  const parts = [fin(g)];
  parts.push(fin(tube([[-1.15, 0, 0], [-2.2, 0.05, 0], [-3.4, 0.1, 0]], (t) => 0.06 * (1 - t) + 0.008, 6, 12)));
  for (const s of [-1, 1]) parts.push(fin(ruban([[1.05, 0.05, s * 0.32], [1.5, 0.02, s * 0.42], [1.75, -0.12, s * 0.38]], (t) => 0.14 * (1 - t * 0.5), V3(0, 1, 0))));
  const geo = fus(parts.map((x) => { x.clearGroups(); return x; }));
  const d = T.dosManta(spectre);
  const mat = phys({ map: d.map, normalMap: d.normalMap, roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide, emissive: spectre ? col("#58f2ff") : col(0), emissiveMap: spectre ? d.map : null, emissiveIntensity: spectre ? 1.5 : 0, transparent: !!spectre, opacity: spectre ? 0.75 : 1, depthWrite: !spectre }, { instPhase: true, anim: "raie", vit: 0.5, cle: "raie" + (spectre ? "s" : "") });
  return { geo, mats: mat };
}
function geoMeduse(c1, c2, nt, lumiere) {
  const prof = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * PI * 0.55; prof.push([Math.sin(a) * 0.62, Math.cos(a) * 0.5]); }
  prof.reverse();
  const bell = fin(latheY(prof.map(([r, y]) => [y, r]), 40), (x, y) => Math.max(0, 1 - y / 0.5));
  const inner = fin(latheY(prof.map(([r, y]) => [y - 0.05, r * 0.9]), 40), (x, y) => Math.max(0, 1 - y / 0.5));
  const tent = [];
  for (let k = 0; k < nt; k++) { const a = (k / nt) * TAU, r = 0.6; tent.push(fin(tube(Array.from({ length: 10 }, (_, i) => [Math.cos(a) * r * (1 - i * 0.03), -i * 0.34, Math.sin(a) * r * (1 - i * 0.03)]), 0.012, 4, 20), (x, y) => 2 + Math.min(1, -y / 3))); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; tent.push(fin(ruban(Array.from({ length: 8 }, (_, i) => [Math.cos(a) * 0.12 + Math.sin(i) * 0.04, -i * 0.22, Math.sin(a) * 0.12]), (t) => 0.16 * (1 - t * 0.6), V3(Math.cos(a + 1.5), 0, Math.sin(a + 1.5)), 14), (x, y) => 2 + Math.min(1, -y / 2))); }
  const geo = fus([fus([bell, inner]), fus(tent)].map((x) => { x.clearGroups(); return x; }));
  const cl = T.cloche(c1, c2);
  const base = { instPhase: true, anim: "meduse", vit: 0.7, cle: "meduse" };
  return { geo, mats: [phys({ map: cl.map, normalMap: cl.normalMap, roughness: 0.2, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, emissive: col(lumiere), emissiveMap: cl.map, emissiveIntensity: 1.6, clearcoat: 1 }, base), phys({ color: col(lumiere), roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, emissive: col(lumiere), emissiveIntensity: 1.2, side: THREE.DoubleSide }, base)] };
}
function geoCalmar() {
  const parts = [];
  parts.push(fin(latheX([[-4.2, 0.02], [-3.9, 0.45], [-1.7, 0.5], [-0.2, 0.06]], 28), (x) => 0.5));
  for (const s of [-1, 1]) parts.push(fin(voile([[-4.1, 0, 0], [-3.4, 0, s * 1.3], [-2.6, 0, 0]], 5)));
  parts.push(fin(place(new THREE.SphereGeometry(0.58, 28, 18), [0.1, 0, 0], [0, 0, 0], [1, 0.85, 0.85])));
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, lg = k < 2 ? 9 : 4.4, pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([0.5 + t * lg, Math.cos(a) * (0.28 + t * 0.3), Math.sin(a) * (0.28 + t * 0.3)]); } parts.push(fin(tube(pts, (t) => (k < 2 ? 0.06 + (t > 0.85 ? 0.09 : 0) : 0.11 * (1 - t) + 0.02), 7, 30), (x) => 1 + Math.min(1, (x - 0.5) / 8))); }
  const yeux = []; for (const s of [-1, 1]) yeux.push(fin(place(new THREE.SphereGeometry(0.24, 20, 14), [0.2, 0.1, s * 0.42])));
  const geo = fus([fus(parts), fus(yeux)].map((x) => { x.clearGroups(); return x; }));
  const pt = T.peauTachee("#b2382a", "#f08a6c", 30, 0.55);
  const base = { instPhase: true, anim: "tentacules", vit: 0.5, cle: "calmar" };
  return { geo, mats: [phys({ map: pt.map, normalMap: pt.normalMap, roughness: 0.35, clearcoat: 0.8, sheen: 0.4, sheenColor: col("#ff9a80") }, base), phys({ map: T.oeil("#e8d070"), roughness: 0.05, clearcoat: 1 }, base)] };
}
function geoDumbo() {
  const parts = [fin(place(new THREE.SphereGeometry(0.5, 32, 24), [0, 0.3, 0], [0, 0, 0], [0.9, 1.1, 0.9]))];
  for (const s of [-1, 1]) parts.push(fin(place(new THREE.SphereGeometry(0.26, 16, 10), [0, 0.68, s * 0.5], [0, 0, 0], [0.6, 0.12, 0.95]), () => 1.5));
  const toile = latheY([[0.05, 0.42], [-0.15, 0.6], [-0.3, 0.68], [-0.34, 0.5]], 36); parts.push(fin(toile, () => 1.6));
  const yeux = []; for (const s of [-1, 1]) yeux.push(fin(place(new THREE.SphereGeometry(0.07, 12, 10), [0.38, 0.42, s * 0.18])));
  const geo = fus([fus(parts), fus(yeux)].map((x) => { x.clearGroups(); return x; }));
  const base = { instPhase: true, anim: "tentacules", vit: 0.7, cle: "dumbo" };
  return { geo, mats: [phys({ color: col("#f3b4c6"), roughness: 0.3, transmission: 0, transparent: true, opacity: 0.92, sheen: 0.6, sheenColor: col("#ffd0e0"), clearcoat: 0.7, emissive: col("#401018"), emissiveIntensity: 0.4 }, base), phys({ color: 0x080808, roughness: 0.05, clearcoat: 1 }, base)] };
}
function geoIsopode() {
  const parts = [];
  for (let i = 0; i < 10; i++) { const x = 0.48 - i * 0.105, r = 0.3 * Math.sin(((i + 1) / 11) * PI) + 0.08; const g = new THREE.SphereGeometry(r, 24, 12, 0, TAU, 0, PI * 0.55); g.scale(0.42, 0.55, 1.25); g.translate(x, -0.05, 0); parts.push(fin(g)); }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) parts.push(fin(tube([[0.36 - i * 0.11, -0.06, s * 0.25], [0.38 - i * 0.11, -0.18, s * 0.38], [0.36 - i * 0.11, -0.24, s * 0.46]], 0.018, 5, 6)));
  for (const s of [-1, 1]) parts.push(fin(tube([[0.52, 0.02, s * 0.05], [0.7, 0.1, s * 0.22], [0.9, 0.06, s * 0.36]], 0.012, 4, 8)));
  const geo = fus(parts); geo.clearGroups();
  const pt = T.peauTachee("#a898aa", "#d8cbd8", 18, 0.6);
  return { geo, mats: phys({ map: pt.map, normalMap: pt.normalMap, roughness: 0.4, clearcoat: 0.6, iridescence: 0.25 }, { instPhase: true, cle: "isopode" }) };
}
function geoSiphono() {
  const pts = []; for (let i = 0; i <= 60; i++) pts.push([-i * 0.35, Math.sin(i * 0.3) * 0.2, 0]);
  const parts = [fin(tube(pts, 0.03, 6, 120), (x) => Math.min(1, -x / 21))];
  const bulbes = [];
  for (let i = 2; i < 60; i += 2) { const g = place(new THREE.SphereGeometry(0.12, 12, 8), pts[i]); bulbes.push(fin(g, () => i / 60)); for (let k = 0; k < 3; k++) bulbes.push(fin(tube([pts[i], [pts[i][0] - 0.1, pts[i][1] - 0.4 - k * 0.2, (k - 1) * 0.15]], 0.006, 3, 4), () => i / 60)); }
  const geo = fus([fus(parts), fus(bulbes)].map((x) => { x.clearGroups(); return x; }));
  const base = { instPhase: true, anim: "serpent", vit: 0.3, amp: 0.25, cle: "siphono" };
  return { geo, mats: [phys({ color: col("#ffe3f6"), roughness: 0.3, transparent: true, opacity: 0.7, emissive: col("#ff9ae0"), emissiveIntensity: 1.2 }, base), phys({ color: col("#ff7ad9"), roughness: 0.2, emissive: col("#c07aff"), emissiveIntensity: 3.5, transparent: true, opacity: 0.85 }, base)] };
}
function geoGardienne() {
  const N = 90, pts = []; for (let i = 0; i <= N; i++) pts.push([-i, 0, 0]);
  const corps = fin(tube(pts, (t) => (t < 0.06 ? 1.2 + t * 30 : 3.0 * Math.pow(1 - t, 0.7) + 0.2), 28, 220), (x) => Math.min(1, -x / 30));
  const tete = fin(place(new THREE.SphereGeometry(2.3, 40, 28), [1.3, 0.2, 0], [0, 0, 0], [1.75, 0.72, 1.02]));
  const machoire = fin(place(new THREE.SphereGeometry(1.8, 30, 16, 0, TAU, PI / 2, PI / 2), [1.8, -0.2, 0], [0, 0, 0], [1.6, 0.6, 0.95]));
  const crete = [];
  for (let i = 4; i < N - 6; i += 4) { const t = i / N, h = 2.6 * Math.pow(1 - t, 0.7); crete.push(fin(voile([[-i, h, 0], [-i - 1.4, h + 2.6 * (1 - t), 0], [-i - 4.5, h * 0.95, 0]], 4), () => t)); }
  for (const s of [-1, 1]) { crete.push(fin(voile([[-6, -1, s * 2.4], [-9, -1.6, s * 9.5], [-15, -1, s * 2.8]], 6), () => 0.15)); crete.push(fin(voile([[-40, -0.6, s * 1.4], [-43, -1, s * 5], [-48, -0.6, s * 1.5]], 4), () => 0.5)); }
  for (const s of [-1, 1]) crete.push(fin(tube([[3, 1.2, s * 0.9], [1, 2.9, s * 2.3], [-2.4, 3.8, s * 3.6], [-5, 3.6, s * 4.2]], (t) => 0.32 * (1 - t) + 0.05, 10, 24), () => 0));
  const yeux = []; for (const s of [-1, 1]) yeux.push(fin(place(new THREE.SphereGeometry(0.4, 18, 14), [3.15, 0.65, s * 1.05])));
  const geo = fus([fus([corps, tete, machoire]), fus(crete), fus(yeux)].map((x) => { x.clearGroups(); return x; }));
  // peau : écailles sombres et lignes lumineuses
  const p = T.peindre(1024, 256, (u, v) => { const ec = Math.abs(Math.sin(u * 900)) * Math.abs(Math.sin(v * 120)); const ligne = Math.abs(Math.sin(u * 90)) > 0.94 && Math.sin(v * TAU) > -0.2 ? 1 : 0; const c = ligne ? [60, 230, 255] : [12 + ec * 20, 20 + ec * 25, 40 + ec * 40]; return [...c, 255, ec]; });
  const em = T.peindre(512, 128, (u, v) => (Math.abs(Math.sin(u * 90)) > 0.94 && Math.sin(v * TAU) > -0.2 ? [255, 255, 255] : [0, 0, 0]));
  const base = { anim: "serpent", vit: 0.6, cle: "gardienne" };
  return { geo, mats: [
    phys({ map: T.texture(p.c), normalMap: T.texture(T.normale(p.hauteur, 1024, 256, 3), false), roughness: 0.3, clearcoat: 0.8, iridescence: 0.5, emissive: col("#55f6ff"), emissiveMap: T.texture(em.c), emissiveIntensity: 2.5 }, base),
    phys({ color: col("#5a3aff"), roughness: 0.3, transparent: true, opacity: 0.8, side: THREE.DoubleSide, emissive: col("#7b4dff"), emissiveIntensity: 1.6, depthWrite: false }, base),
    phys({ color: col("#ffe27a"), emissive: col("#ffd24a"), emissiveIntensity: 12, roughness: 0.1 }, base)] };
}

/* =========================================================
   FLORE
   ========================================================= */
function geoCerf(r) {
  const parts = [];
  const br = (p, d, l, rr, prof) => { const q = p.clone().add(d.clone().multiplyScalar(l)); const mid = p.clone().lerp(q, 0.5).add(V3((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08)); parts.push(fin(tube([p, mid, q], (t) => rr * (1 - t * 0.3), 8, 6), (x, y) => Math.min(1, y / 2.2))); if (prof < 3) for (let i = 0; i < 2 + (prof < 1 ? 1 : 0); i++) { const nd = d.clone().add(V3((r() - 0.5) * 1.3, 0.35 + r() * 0.3, (r() - 0.5) * 1.3)).normalize(); br(q, nd, l * 0.72, rr * 0.72, prof + 1); } else { const g = place(new THREE.SphereGeometry(rr * 0.9, 8, 6), [q.x, q.y, q.z]); parts.push(fin(g, () => 1)); } };
  for (let i = 0; i < 4; i++) br(V3(0, 0, 0), V3(r() - 0.5, 1, r() - 0.5).normalize(), 0.9, 0.12, 0);
  const g = fus(parts); g.clearGroups(); return g;
}
function geoCerveau() {
  const g = new THREE.SphereGeometry(1, 72, 48, 0, TAU, 0, PI * 0.56);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)); const s = Math.abs(Math.sin(v.x * 14 + Math.sin(v.z * 9) * 2) * Math.sin(v.z * 13 + Math.sin(v.x * 7))); v.multiplyScalar(1 + s * 0.04); v.y *= 0.78; p.setXYZ(i, v.x, v.y - 0.08, v.z); }
  g.computeVertexNormals(); return fin(g);
}
function geoTable() { const parts = [fin(latheY([[0, 0.14], [0.6, 0.09], [0.8, 0.12]], 12))]; const pl = latheY([[0.78, 0.02], [0.82, 1.6], [0.86, 1.72], [0.9, 1.5], [0.92, 0.05]], 48); parts.push(fin(pl)); const g = fus(parts); g.clearGroups(); return g; }
function geoGorgone(r) {
  const parts = [];
  const br = (p, d, l, rr, prof) => { const q = p.clone().add(d.clone().multiplyScalar(l)); parts.push(fin(tube([p, q], rr, 4, 2), (x, y) => Math.min(1, y / 3))); if (prof < 6) for (let i = 0; i < 2; i++) { const a = Math.atan2(d.y, d.x) + (i ? 0.42 : -0.42) + (r() - 0.5) * 0.3; br(q, V3(Math.cos(a), Math.sin(a), (r() - 0.5) * 0.08).normalize(), l * 0.78, rr * 0.78, prof + 1); } };
  br(V3(0, 0, 0), V3(0, 1, 0), 0.7, 0.06, 0);
  const g = fus(parts); g.clearGroups(); return g;
}
function geoAnemone(r) {
  const base = fin(latheY([[0, 0.38], [0.15, 0.36], [0.3, 0.42], [0.32, 0.05]], 28));
  const t = [];
  for (let k = 0; k < 90; k++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.36, b = V3(Math.cos(a) * rr, 0.3, Math.sin(a) * rr), h = 0.45 + r() * 0.4; t.push(fin(tube([b, b.clone().add(V3(Math.cos(a) * 0.12, h * 0.55, Math.sin(a) * 0.12)), b.clone().add(V3(Math.cos(a) * 0.28, h, Math.sin(a) * 0.28))], (s) => 0.035 * (1 - s * 0.5), 5, 6), (x, y) => Math.min(1, (y - 0.3) / 0.8))); }
  const g = fus([base, fus(t)].map((x) => { x.clearGroups(); return x; })); return g;
}
function geoKelp(r) {
  const H = 26, pts = []; for (let i = 0; i <= 18; i++) pts.push([Math.sin(i * 0.5) * 0.3, (i / 18) * H, Math.cos(i * 0.4) * 0.25]);
  const tige = fin(tube(pts, 0.07, 6, 50), (x, y) => y / H);
  const lames = [], flot = [];
  for (let i = 3; i < 36; i++) { const t = i / 36, p = V3(Math.sin(t * 9) * 0.3, t * H, Math.cos(t * 7.2) * 0.25), a = i * 2.4, d = V3(Math.cos(a), 0.45, Math.sin(a)).normalize(), l = 1.8 + r() * 1.2; const lp = []; for (let k = 0; k <= 6; k++) lp.push(p.clone().add(d.clone().add(V3(0, -k * 0.1, 0)).normalize().multiplyScalar((k / 6) * l))); lames.push(fin(ruban(lp, (s) => 0.55 * Math.sin(s * PI) + 0.04, V3(-Math.sin(a), 0, Math.cos(a)), 10), () => t)); flot.push(fin(place(new THREE.SphereGeometry(0.09, 8, 6), [p.x, p.y, p.z], [0, 0, 0], [1, 1.4, 1]), () => t)); }
  const g = fus([fus([tige, fus(flot)]), fus(lames)].map((x) => { x.clearGroups(); return x; })); return g;
}
function geoPosidonie(r) { const parts = []; for (let k = 0; k < 34; k++) { const a = r() * TAU, rr = r() * 0.6, b = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr), h = 0.8 + r() * 1, d = V3(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2).normalize(); const lp = []; for (let i = 0; i <= 6; i++) lp.push(b.clone().add(d.clone().add(V3(Math.cos(a) * i * 0.05, 0, Math.sin(a) * i * 0.05)).normalize().multiplyScalar((i / 6) * h))); parts.push(fin(ruban(lp, (t) => 0.07 * (1 - t * 0.3), V3(-Math.sin(a), 0, Math.cos(a)), 8), (x, y) => y / 1.8)); } const g = fus(parts); g.clearGroups(); return g; }
function geoEponge(r) { const parts = []; for (let k = 0; k < 6; k++) { const a = r() * TAU, rr = r() * 0.45, h = 0.6 + r() * 1.3; parts.push(fin(place(latheY([[0, 0.12], [h * 0.6, 0.17], [h, 0.21], [h, 0.16], [h * 0.15, 0.11]], 20), [Math.cos(a) * rr, 0, Math.sin(a) * rr], [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2]))); } const g = fus(parts); g.clearGroups(); return g; }
function geoVerre() { return fin(latheY([[0, 0.08], [0.6, 0.22], [1.6, 0.28], [2.1, 0.31], [2.16, 0.22]], 32), (x, y) => y / 2.2); }
function geoCrinoide(r) { const parts = [fin(tube([[0, 0, 0], [0.1, 1, 0], [0, 2, 0.1]], 0.04, 6, 12), (x, y) => y / 2.6)]; const bras = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, lp = []; for (let i = 0; i <= 8; i++) { const t = i / 8; lp.push([Math.cos(a) * t * 0.75, 2 + Math.sin(t * PI) * 0.5 - t * 0.25, Math.sin(a) * t * 0.75]); } bras.push(fin(ruban(lp, 0.1, V3(-Math.sin(a), 0, Math.cos(a)), 10), () => 1)); } const g = fus([fus(parts), fus(bras)].map((x) => { x.clearGroups(); return x; })); return g; }
function geoPlume() { const parts = [fin(tube([[0, 0, 0], [0, 1.4, 0]], 0.05, 6, 6), (x, y) => y / 1.4)]; const f = []; for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const y = 0.4 + i * 0.075; f.push(fin(ruban([[0, y, 0], [s * 0.18, y + 0.07, 0], [s * 0.3, y + 0.18, 0]], 0.08, V3(0, 0, 1), 4), () => y / 1.4)); } const g = fus([fus(parts), fus(f)].map((x) => { x.clearGroups(); return x; })); return g; }
function geoRiftia(r) { const tu = [], pl = []; for (let k = 0; k < 16; k++) { const a = r() * TAU, rr = r() * 0.55, h = 1 + r() * 1.5, b = V3(Math.cos(a) * rr, 0, Math.sin(a) * rr); tu.push(fin(tube([b, b.clone().add(V3(0.05, h * 0.5, 0.02)), b.clone().add(V3(0.04, h, 0.03))], 0.075, 8, 6), (x, y) => y / 3)); pl.push(fin(place(new THREE.SphereGeometry(0.12, 12, 10), [b.x + 0.04, b.y + h + 0.14, b.z + 0.03], [0, 0, 0], [1, 1.7, 1]), () => 0.6)); } const g = fus([fus(tu), fus(pl)].map((x) => { x.clearGroups(); return x; })); return g; }
function geoCheminee() { const g = latheY([[0, 2.3], [1.5, 1.8], [3, 1.4], [5.5, 1.0], [7.5, 0.72], [8.4, 0.55], [8.6, 0.35], [8.5, 0.18]], 36); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = AB.fbm(x * 1.2 + y * 0.7, z * 1.2 + y * 0.5, 4); p.setXYZ(i, x * (0.7 + n * 0.65), y, z * (0.7 + n * 0.65)); } g.computeVertexNormals(); return fin(g); }
function geoLys() { const parts = [fin(tube([[0, 0, 0], [0.15, 0.8, 0], [0, 1.6, 0.1]], 0.04, 6, 10), (x, y) => y / 2)]; const p = []; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, lp = []; for (let i = 0; i <= 6; i++) { const t = i / 6; lp.push([Math.cos(a) * t * 0.55, 1.6 + Math.sin(t * PI * 0.8) * 0.45, Math.sin(a) * t * 0.55]); } p.push(fin(ruban(lp, (t) => 0.32 * Math.sin(t * PI), V3(-Math.sin(a), 0, Math.cos(a)), 8), () => 1)); } p.push(fin(place(new THREE.SphereGeometry(0.12, 12, 8), [0, 1.75, 0]), () => 1)); const g = fus([fus(parts), fus(p)].map((x) => { x.clearGroups(); return x; })); return g; }

/* =========================================================
   RUINES & OBJETS DE LA CITÉ
   ========================================================= */
function geoColonne() { const g = latheY([[0, 1.0], [0.4, 1.0], [0.5, 0.72], [7, 0.64], [7.2, 0.9], [7.6, 0.95], [7.6, 0.05]], 24); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i); if (y > 0.5 && y < 7) { const k = 1 + Math.abs(Math.sin(a * 8)) * 0.05; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return fin(g); }
function geoBloc() { return fin(new THREE.BoxGeometry(3, 2, 2, 4, 3, 3)); }
function geoArche() { const parts = []; for (const x of [-4, 4]) parts.push(fin(place(new THREE.BoxGeometry(1.6, 9, 1.6, 2, 6, 2), [x, 4.5, 0]))); const arc = []; for (let i = 0; i <= 16; i++) { const a = PI - (i / 16) * PI; arc.push([Math.cos(a) * 4, 9 + Math.sin(a) * 3, 0]); } parts.push(fin(tube(arc, 0.85, 10, 40))); const g = fus(parts); g.clearGroups(); return g; }
function geoObelisque() { const g = latheY([[0, 1], [6, 0.7], [7, 0.05]], 4); g.rotateY(PI / 4); return fin(g); }
function geoStatue() { const parts = [fin(new THREE.BoxGeometry(2.4, 1, 2.4)), fin(place(latheY([[0.5, 0.9], [2.5, 0.75], [4, 0.95], [4.5, 0.5]], 16), [0, 0, 0])), fin(place(new THREE.SphereGeometry(0.7, 20, 14), [0, 5.1, 0], [0, 0, 0], [1, 1.2, 1]))]; for (const z of [-1, 1]) parts.push(fin(tube([[0, 4, z * 0.9], [0.4, 3, z * 1.2], [0.6, 2, z * 1.1]], 0.25, 8, 10))); const g = fus(parts); g.clearGroups(); return g; }
function geoPorte() { const parts = []; for (const x of [-9, 9]) parts.push(fin(place(new THREE.BoxGeometry(4, 24, 4, 2, 8, 2), [x, 12, 0]))); parts.push(fin(place(new THREE.BoxGeometry(24, 4, 4.4, 8, 2, 2), [0, 25, 0]))); parts.push(fin(place(new THREE.BoxGeometry(14, 20, 1, 6, 8, 1), [0, 10, 0]))); const g = fus(parts); g.clearGroups(); return g; }
function geoCristal(r) { const parts = []; for (let k = 0; k < 9; k++) { const a = r() * TAU, inc = 0.2 + r() * 0.5, h = 0.8 + r() * 1.4; const g = latheY([[0, 0.14], [h * 0.8, 0.14], [h, 0.01]], 6); g.rotateZ(inc); g.rotateY(a); parts.push(fin(g)); } const g = fus(parts); g.clearGroups(); return g; }
function geoTablette() { return fin(new THREE.BoxGeometry(0.9, 1.2, 0.18).translate(0, 0.6, 0)); }

/* =========================================================
   SOUS-MARIN « NAUTILE » (3 étapes) & PILOTE
   ========================================================= */
export function sousMarin(etape) {
  const grp = new THREE.Group();
  const L = [3.4, 4.6, 6.2][etape - 1], R = [0.78, 0.9, 1.05][etape - 1];
  const tc = T.coqueNautile(), mb = T.metalBrosse();
  const peinture = phys({ map: tc.map, normalMap: tc.normalMap, roughnessMap: tc.roughnessMap, roughness: 0.55, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 }, { cle: "coque" });
  const blanc = phys({ color: 0xe9eef0, roughness: 0.35, clearcoat: 0.6, normalMap: tc.normalMap }, { cle: "coqueb" });
  const acier = phys({ color: 0x9aa6ae, metalness: 0.9, roughness: 0.32, roughnessMap: mb.roughnessMap, normalMap: mb.normalMap }, { cle: "acier" });
  const sombre = phys({ color: 0x1c2126, metalness: 0.6, roughness: 0.45 }, { cle: "sombre" });
  const caoutchouc = std({ color: 0x0c0d0f, roughness: 0.8 }, { cle: "caout" });
  const rouge = phys({ color: 0xd02a22, roughness: 0.4, clearcoat: 0.5 }, { cle: "rouge" });
  const verre = phys({ color: 0xc8ecff, metalness: 0, roughness: 0.02, transmission: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.5, depthWrite: false, side: THREE.DoubleSide }, { cle: "verre" });
  const lampeM = phys({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 9, roughness: 0.1 }, { cle: "lampe" });
  const ajout = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; grp.add(o); return o; };
  // coque
  const prof = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, x = -L / 2 + t * L * 0.86; let r = R * Math.pow(Math.sin(Math.min(1, t * 1.35) * PI / 2), 0.55); if (t < 0.25) r = R * (0.28 + 0.72 * Math.pow(t / 0.25, 0.6)); prof.push([x, Math.max(0.05, r)]); }
  ajout(fin(latheX(prof, 56, 1, 0.92)), peinture);
  // capot clair
  const capot = latheX(prof.slice(8, 34).map(([x, r]) => [x, r * 1.012]), 40, 1, 0.92); const pc = capot.attributes.position; for (let i = 0; i < pc.count; i++) if (pc.getY(i) < R * 0.55) pc.setY(i, R * 0.55); capot.computeVertexNormals(); ajout(fin(capot), blanc);
  ajout(fin(latheX([[-L * 0.1, R * 1.006], [L * 0.04, R * 1.006]], 56, 1, 0.92)), rouge);
  const xd = -L / 2 + L * 0.86;
  // dôme, anneau, intérieur (siège, console)
  const dome = new THREE.SphereGeometry(R * 0.93, 48, 32); dome.translate(xd, 0.02, 0); ajout(fin(dome), verre, false).renderOrder = 20;
  ajout(fin(latheX([[xd - 0.14, R * 0.99], [xd - 0.02, R * 0.99], [xd - 0.02, R * 0.86], [xd - 0.14, R * 0.86]], 48, 1, 0.92)), acier);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; ajout(fin(place(new THREE.SphereGeometry(0.022, 6, 4), [xd - 0.08, Math.sin(a) * R * 0.99, Math.cos(a) * R * 0.92])), acier, false); }
  ajout(fin(place(new THREE.BoxGeometry(0.06, 0.5, 0.55), [xd - 0.55, -0.1, 0])), sombre);
  const ecranM = phys({ map: T.ecran(), emissive: 0xffffff, emissiveMap: T.ecran(), emissiveIntensity: 1.6, roughness: 0.2 }, { cle: "ecran" });
  ajout(fin(place(new THREE.PlaneGeometry(0.42, 0.21), [xd + 0.25, -0.38, 0], [0, -PI / 2, 0.35])), ecranM, false);
  // ailerons
  ajout(fin(voile([[-L * 0.16, R * 0.95, 0], [-L * 0.02, R * 1.5, 0], [-L * 0.22, R * 1.45, 0]], 3)), peinture);
  for (const [w, h, d] of [[L * 0.13, 0.05, R * 2.3], [L * 0.13, R * 2.1, 0.05]]) ajout(fin(place(new THREE.BoxGeometry(w, h, d, 2, 2, 2), [-L * 0.42, 0, 0])), peinture);
  // tuyère + hélice
  ajout(fin(latheX([[0, R * 0.52], [0.38, R * 0.57], [0.38, R * 0.48], [0, R * 0.44]], 36)).translate(-L / 2 - 0.32, 0, 0), sombre);
  const helice = new THREE.Group(); helice.position.set(-L / 2 - 0.14, 0, 0); grp.add(helice);
  helice.add(new THREE.Mesh(fin(place(new THREE.CylinderGeometry(0.06, 0.09, 0.22, 16), [0, 0, 0], [0, 0, PI / 2])), acier));
  for (let k = 0; k < 5; k++) { const g = new THREE.BoxGeometry(0.03, R * 0.4, 0.15); g.translate(0, R * 0.22, 0); g.rotateY(0.45); g.rotateX((k / 5) * TAU); helice.add(new THREE.Mesh(fin(g), acier)); }
  // patins, bras de levage, poignées
  for (const z of [-0.45, 0.45]) {
    ajout(fin(tube([[-L * 0.36, -R - 0.22, z * R], [L * 0.25, -R - 0.22, z * R], [L * 0.34, -R - 0.05, z * R]], 0.055, 10, 20)), acier);
    for (const x of [-L * 0.22, L * 0.14]) ajout(fin(tube([[x, -R - 0.2, z * R], [x + 0.05, -R * 0.75, z * R * 0.85]], 0.04, 8, 4)), acier);
  }
  ajout(fin(tube([[-L * 0.05, R * 0.98, -0.15], [-L * 0.05, R * 1.22, -0.12], [L * 0.05, R * 1.22, 0.12], [L * 0.05, R * 0.98, 0.15]], 0.035, 8, 20)), acier);
  // projecteurs
  const lampes = [];
  const nl = etape === 3 ? 4 : 2;
  for (let k = 0; k < nl; k++) {
    const z = (k % 2 ? 1 : -1) * R * 0.8, y = k < 2 ? -R * 0.38 : R * 0.6, x = xd - 0.06;
    ajout(fin(place(new THREE.CylinderGeometry(0.15, 0.17, 0.36, 20), [x - 0.2, y, z], [0, 0, PI / 2])), sombre);
    ajout(fin(place(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 20), [x - 0.01, y, z], [0, 0, PI / 2])), lampeM, false);
    ajout(fin(place(new THREE.TorusGeometry(0.15, 0.02, 8, 24), [x, y, z], [0, PI / 2, 0])), acier);
    lampes.push(V3(x + 0.03, y, z));
  }
  // propulseurs latéraux
  for (const z of [-1, 1]) ajout(fin(latheX([[0, 0.19], [0.55, 0.21], [0.55, 0.16], [0, 0.15]], 24)).translate(-L * 0.3, -R * 0.1, z * (R * 0.95 + 0.14)), sombre);
  // tuyaux et détails
  for (const s of [-1, 1]) ajout(fin(tube([[-L * 0.38, R * 0.2, s * R * 0.9], [-L * 0.1, R * 0.45, s * R * 0.9], [L * 0.2, R * 0.38, s * R * 0.88]], 0.025, 6, 24)), caoutchouc);
  if (etape >= 2) {
    for (const z of [-1, 1]) {
      ajout(fin(latheX([[-1.25, 0.05], [-1.12, 0.27], [0.92, 0.31], [1.18, 0.05]], 32)).translate(-L * 0.05, -R * 0.55, z * (R * 0.95 + 0.27)), blanc);
      ajout(fin(latheX([[-0.1, 0.315], [0.1, 0.315]], 32)).translate(-L * 0.05, -R * 0.55, z * (R * 0.95 + 0.27)), rouge);
      ajout(fin(place(new THREE.BoxGeometry(0.5, 0.1, 0.32), [-L * 0.05, -R * 0.44, z * (R * 0.95 + 0.08)])), sombre);
    }
    const bras = [[xd - 0.3, -R * 0.75, 0.25], [xd + 0.3, -R * 0.98, 0.3], [xd + 0.8, -R * 0.78, 0.35]];
    ajout(fin(tube(bras, 0.07, 10, 20)), acier);
    for (const b of bras) ajout(fin(place(new THREE.SphereGeometry(0.11, 14, 10), b)), sombre);
    ajout(fin(place(new THREE.BoxGeometry(0.24, 0.05, 0.05), [xd + 0.96, -R * 0.74, 0.38], [0, 0, -0.2])), acier); ajout(fin(place(new THREE.BoxGeometry(0.24, 0.05, 0.05), [xd + 0.96, -R * 0.84, 0.32], [0, 0, 0.2])), acier);
  }
  if (etape >= 3) {
    const lab = latheX([[-1.6, 0.05], [-1.45, 0.48], [1.1, 0.5], [1.4, 0.05]], 40); lab.translate(-L * 0.12, R * 0.98, 0); ajout(fin(lab), blanc);
    const hub = phys({ color: 0xffd79a, emissive: 0xffc37a, emissiveIntensity: 2.2, roughness: 0.1 }, { cle: "hublot" });
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) ajout(fin(place(new THREE.CircleGeometry(0.09, 16), [-L * 0.12 - 1.1 + k * 0.5, R * 0.98 + 0.05, s * 0.5], [0, s > 0 ? 0 : PI, 0])), hub, false);
    ajout(fin(tube([[-L * 0.3, R * 1.45, 0], [-L * 0.32, R * 2.25, 0]], 0.025, 6, 4)), acier);
    ajout(fin(place(new THREE.SphereGeometry(0.06, 10, 8), [-L * 0.32, R * 2.28, 0])), phys({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 6 }, { cle: "balise" }), false);
    for (const z of [-1, 1]) ajout(fin(latheX([[0, 0.27], [0.75, 0.31], [0.75, 0.22], [0, 0.2]], 28)).translate(-L * 0.45, R * 0.4, z * (R + 0.16)), sombre);
  }
  grp.userData = { L, R, xd, lampes, helice };
  return grp;
}
export function pilote() {
  const g = new THREE.Group();
  const peau = phys({ color: 0xf0c09a, roughness: 0.55, sheen: 0.5, sheenColor: col("#ffb0a0") }, { cle: "peau" });
  const cheveux = phys({ color: 0x3b2418, roughness: 0.6, sheen: 1, sheenColor: col("#7a4a30") }, { cle: "cheveux" });
  const combi = phys({ color: 0xff7a1a, roughness: 0.6, sheen: 0.4 }, { cle: "combi" });
  const combi2 = phys({ color: 0x1f3d55, roughness: 0.6 }, { cle: "combi2" });
  const noir = phys({ color: 0x0b0b0b, roughness: 0.05, clearcoat: 1 }, { cle: "noir" });
  const blanc = phys({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 }, { cle: "brille" });
  const m = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], e = 1, parent = g) => { const o = new THREE.Mesh(fin(place(geo, p, r, e)), mat); o.castShadow = true; parent.add(o); return o; };
  const tete = new THREE.Group(); tete.position.y = 0.46; g.add(tete);
  m(new THREE.SphereGeometry(0.26, 32, 24), peau, [0, 0, 0], [0, 0, 0], 1, tete);
  const ch = new THREE.SphereGeometry(0.275, 32, 20, 0, TAU, 0, PI * 0.55); m(ch, cheveux, [-0.02, 0.02, 0], [0, 0, 0.25], 1, tete);
  for (const z of [-0.09, 0.09]) { m(new THREE.SphereGeometry(0.05, 16, 12), noir, [0.225, 0, z], [0, 0, 0], 1, tete); m(new THREE.SphereGeometry(0.015, 8, 6), blanc, [0.265, 0.02, z + 0.012], [0, 0, 0], 1, tete); }
  m(new THREE.SphereGeometry(0.03, 10, 8), phys({ color: 0xe08070, roughness: 0.4 }, { cle: "joue" }), [0.25, -0.08, 0], [0, 0, 0], 1, tete);
  m(new THREE.TorusGeometry(0.29, 0.022, 8, 32, PI), combi2, [0, 0.02, 0], [0, PI / 2, 0], 1, tete);
  for (const z of [-0.29, 0.29]) m(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 20), combi2, [0, 0.02, z], [PI / 2, 0, 0], 1, tete);
  m(latheY([[-0.5, 0.05], [-0.45, 0.2], [-0.1, 0.24], [0.15, 0.2], [0.2, 0.08]], 24), combi);
  m(new THREE.BoxGeometry(0.1, 0.12, 0.02), blanc, [0.2, -0.05, 0.12]);
  for (const z of [-0.1, 0.1]) { m(new THREE.CylinderGeometry(0.07, 0.085, 0.42, 14), combi2, [0, -0.7, z]); m(new THREE.SphereGeometry(0.1, 12, 8), noir, [0.05, -0.93, z], [0, 0, 0], [1.4, 0.6, 1]); }
  const brasG = new THREE.Group(), brasD = new THREE.Group(); brasG.position.set(0, 0.12, -0.25); brasD.position.set(0, 0.12, 0.25); g.add(brasG, brasD);
  for (const b of [brasG, brasD]) { m(new THREE.CylinderGeometry(0.05, 0.06, 0.36, 12), combi, [0, -0.18, 0], [0, 0, 0], 1, b); m(new THREE.SphereGeometry(0.065, 12, 8), peau, [0, -0.38, 0], [0, 0, 0], 1, b); }
  g.userData = { tete, brasG, brasD };
  return g;
}
export function navire() {
  const g = new THREE.Group();
  const DECK = 2.62, LONG = 39.5, X0 = -20;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // ---------- forme de la coque ----------
  const B = (s) => (s < 0.56 ? 4.1 - 0.15 * ss(0.08, 0, s) : Math.max(0.05, 4.1 * Math.pow(Math.max(0, 1 - Math.pow((s - 0.56) / 0.44, 1.6)), 0.75)));
  const quille = (s) => -2.3 + ss(0.9, 1, s) * 1.9;
  const haut = (s) => DECK + 0.38 + 1.35 * Math.pow(ss(0.66, 1, s), 1.4);
  const xDe = (s, y) => X0 + LONG * s + ss(0.84, 1, s) * (y - quille(s)) * 0.42;
  const vH = (y) => ((y + 2.6) / 7.4) * 0.96;
  const NS = 64, P = [], UV = [], I = [];
  let nPts = 0;
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, b = B(s), yk = quille(s), top = haut(s), vf = ss(0.5, 0.95, s);
    const bw = b * (1 - 0.5 * vf), rb = Math.min(bw * 0.9, 1.5 * (1 - vf) + 0.15);
    const demi = [];
    demi.push([b - 0.16, DECK, 0.985], [b - 0.16, top - 0.02, 0.985], [b - 0.16, top, 0.985], [b - 0.08, top + 0.04, 0.985], [b, top, vH(top)], [b, top, vH(top)], [b, DECK, vH(DECK)], [b * (1 - 0.06 * vf), 1.1, vH(1.1)], [bw, 0, vH(0)]);
    const cz = bw - rb, cy = yk + rb;
    for (let k = 0; k <= 5; k++) { const a = (k / 5) * (PI / 2); demi.push([cz + Math.cos(a) * rb, cy - Math.sin(a) * rb, 0]); }
    demi.push([0, yk, 0]);
    for (const d of demi) if (d[2] === 0) d[2] = vH(d[1]);
    const sec = [];
    for (const d of demi) sec.push([d[0], d[1], d[2], s * 0.5]);
    const port = demi.slice().reverse().map((d) => [-d[0], d[1], d[2], 0.5 + (1 - s) * 0.5]);
    const tous = sec.concat(port);
    nPts = tous.length;
    for (const [z, y, v, u] of tous) { P.push(xDe(s, y), y, z); UV.push(u, v); }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < nPts - 1; j++) { const a = i * nPts + j, b2 = a + 1, c = a + nPts, d = c + 1; I.push(a, b2, c, b2, d, c); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); hg.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); hg.setIndex(I); hg.computeVertexNormals();
  // tableau arrière (miroir)
  { const sh = new THREE.Shape(), b = B(0), yk = quille(0), top = haut(0); sh.moveTo(-b, top); sh.lineTo(b, top); sh.lineTo(b, DECK); sh.lineTo(b * 0.98, 0); sh.quadraticCurveTo(b * 0.95, yk, 0, yk); sh.quadraticCurveTo(-b * 0.95, yk, -b * 0.98, 0); sh.lineTo(-b, DECK); sh.closePath();
    const tg = new THREE.ShapeGeometry(sh, 6); const tp = tg.attributes.position, tu = tg.attributes.uv; for (let k = 0; k < tp.count; k++) tu.setXY(k, 0.5, vH(tp.getY(k))); tg.rotateY(-PI / 2).translate(X0, 0, 0);
    var tableau = tg; }
  // ---------- textures peintes ----------
  const peint = (w, h, fn) => { const c = T.toile(w, h); fn(c.getContext("2d"), w, h); return c; };
  const rnd = AB.graine(41);
  const ctex = peint(3072, 512, (x, W, H) => {
    const Y = (y) => (1 - vH(y)) * H;
    x.fillStyle = "#16324f"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#8f2b22"; x.fillRect(0, Y(-0.25), W, H);
    x.fillStyle = "#16171b"; x.fillRect(0, Y(0.32), W, Y(-0.25) - Y(0.32));
    x.fillStyle = "#e9edef"; x.fillRect(0, Y(1.72), W, Y(1.6) - Y(1.72));
    x.fillStyle = "#c9cfd2"; x.fillRect(0, 0, W, H * 0.03);
    x.globalAlpha = 0.16; x.fillStyle = "#000"; for (let yy = -2; yy < 5; yy += 1.25) x.fillRect(0, Y(yy), W, 2); for (let u = 0; u < W; u += 3 * (W / 2 / LONG)) x.fillRect(u, Y(4.2), 2, H);
    for (let k = 0; k < 180; k++) { const u = rnd() * W, y0 = Y(DECK + 0.3 + rnd() * 1.2), l = 20 + rnd() * 120, gr = x.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, "rgba(120,60,30,.55)"); gr.addColorStop(1, "rgba(120,60,30,0)"); x.globalAlpha = 0.3 + rnd() * 0.4; x.fillStyle = gr; x.fillRect(u, y0, 1 + rnd() * 3, l); }
    x.globalAlpha = 0.12; for (let k = 0; k < 400; k++) { x.fillStyle = rnd() < 0.5 ? "#fff" : "#000"; x.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 30, 1 + rnd() * 6); }
    x.globalAlpha = 1; x.fillStyle = "#f2f4f5"; x.textBaseline = "middle"; x.textAlign = "center";
    for (const u of [0.39, 0.61]) { x.font = "700 64px Sora, Arial, sans-serif"; x.fillText("ALBATROS", u * W, Y(2.55)); x.font = "600 22px Sora, Arial, sans-serif"; x.fillText("OCÉANOGRAPHIE  ·  PAPEETE", u * W, Y(2.05)); }
    x.font = "600 16px Arial"; for (const u of [0.018, 0.482, 0.518, 0.982]) for (let m = 0; m < 4; m++) x.fillText(String(m * 2 + 2), u * W, Y(-1.6 + m * 0.7));
  });
  const dtex = peint(1024, 256, (x, W, H) => {
    const U = (xx) => ((xx - X0) / LONG) * W, Vz = (z) => (1 - (z + 4.2) / 8.4) * H;
    x.fillStyle = "#56615c"; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.25; for (let k = 0; k < 500; k++) { x.fillStyle = rnd() < 0.5 ? "#7c8781" : "#3c4541"; x.fillRect(rnd() * W, rnd() * H, 3 + rnd() * 40, 1 + rnd() * 12); }
    x.globalAlpha = 0.35; x.fillStyle = "#1f2624"; for (let u = 0; u < W; u += 2 * (W / LONG)) x.fillRect(u, 0, 1, H); for (let z = -4; z <= 4; z += 1.6) x.fillRect(0, Vz(z), W, 1);
    x.globalAlpha = 0.9; x.fillStyle = "#e6c22a"; for (const z of [3.3, -3.3]) x.fillRect(U(-18.5), Vz(z) - 2, U(10) - U(-18.5), 4);
    const x1 = U(-15.2), x2 = U(-8.8), y1 = Vz(1.9), y2 = Vz(-1.9);
    x.save(); x.beginPath(); x.rect(x1, y1, x2 - x1, y2 - y1); x.clip(); x.fillStyle = "#e6c22a"; x.fillRect(x1, y1, x2 - x1, y2 - y1); x.fillStyle = "#1a1a1a"; for (let k = -40; k < 80; k += 9) { x.beginPath(); x.moveTo(x1 + k, y1); x.lineTo(x1 + k + 4, y1); x.lineTo(x1 + k + 4 - 40, y2); x.lineTo(x1 + k - 40, y2); x.fill(); } x.restore();
    x.fillStyle = "#56615c"; x.fillRect(x1 + 6, y1 + 6, x2 - x1 - 12, y2 - y1 - 12);
  });
  const ktex = peint(1024, 1024, (x, W, H) => {
    const cols = ["#1f5fa8", "#a5342a", "#2e7d4f", "#d98a1c", "#d9dcd6"], N = 28;
    cols.forEach((c, r) => {
      const y0 = (r / 5) * H, h = H / 5; x.fillStyle = c; x.fillRect(0, y0, W, h);
      for (let k = 0; k < N; k++) { const gr = x.createLinearGradient((k / N) * W, 0, ((k + 1) / N) * W, 0); gr.addColorStop(0, "rgba(255,255,255,.16)"); gr.addColorStop(0.45, "rgba(0,0,0,0)"); gr.addColorStop(0.55, "rgba(0,0,0,.22)"); gr.addColorStop(1, "rgba(255,255,255,.05)"); x.fillStyle = gr; x.fillRect((k / N) * W, y0, W / N, h); }
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, y0, W, h * 0.06); x.fillRect(0, y0 + h * 0.94, W, h * 0.06);
      for (let k = 0; k < 40; k++) { const u = rnd() * W, l = h * (0.15 + rnd() * 0.5), gr = x.createLinearGradient(0, y0 + h * 0.06, 0, y0 + h * 0.06 + l); gr.addColorStop(0, "rgba(110,55,25,.6)"); gr.addColorStop(1, "rgba(110,55,25,0)"); x.fillStyle = gr; x.fillRect(u, y0 + h * 0.06, 1 + rnd() * 3, l); }
      x.fillStyle = r === 4 ? "#2a2f33" : "#f2f2ee"; x.font = "700 30px Arial"; x.textAlign = "right"; x.fillText(["ALBU 204518 2", "TRIU 771032 5", "OCNU 450921 7", "ALBU 318840 1", "SEAU 662207 4"][r], W * 0.95, y0 + h * 0.24); x.font = "600 20px Arial"; x.fillText("22G1", W * 0.95, y0 + h * 0.36);
    });
  });
  const kn = peint(512, 4, (x, W, H) => { const img = x.createImageData(W, H); for (let i = 0; i < W; i++) { const nx = Math.cos((i / W) * 28 * TAU) * 0.55; for (let j = 0; j < H; j++) { const k = (j * W + i) * 4; img.data[k] = 128 + nx * 127; img.data[k + 1] = 128; img.data[k + 2] = 230; img.data[k + 3] = 255; } } x.putImageData(img, 0, 0); });
  // ---------- matériaux ----------
  const mCoque = phys({ map: T.texture(ctex), roughness: 0.55, metalness: 0.25, clearcoat: 0.35, clearcoatRoughness: 0.4 }, { cle: "navcoque2" });
  const mPont = phys({ map: T.texture(dtex), roughness: 0.85, metalness: 0.2 }, { cle: "navpont2" });
  const mCont = phys({ map: T.texture(ktex), normalMap: T.texture(kn, false, true), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.6, metalness: 0.35 }, { cle: "navcont" });
  const MAT = {
    blanc: phys({ color: 0xeef1f2, roughness: 0.45, metalness: 0.1, clearcoat: 0.3 }, { cle: "navblanc" }),
    gris: phys({ color: 0x59636a, roughness: 0.45, metalness: 0.65 }, { cle: "navgris" }),
    sombre: phys({ color: 0x23282c, roughness: 0.5, metalness: 0.5 }, { cle: "navsombre" }),
    orange: phys({ color: 0xff6a12, roughness: 0.4, metalness: 0.25, clearcoat: 0.5 }, { cle: "navor" }),
    jaune: phys({ color: 0xf2b707, roughness: 0.45, metalness: 0.3, clearcoat: 0.4 }, { cle: "navjaune" }),
    bleu: phys({ color: 0x1d4f8c, roughness: 0.45, metalness: 0.2, clearcoat: 0.4 }, { cle: "navbleu" }),
    vitre: phys({ color: 0x0a1622, emissive: 0x6a8aa0, emissiveIntensity: 0.08, roughness: 0.03, metalness: 0.85, clearcoat: 1 }, { cle: "navvitre2" }),
    feuB: phys({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 10 }, { cle: "navfeu" }),
    feuR: phys({ color: 0xff2a1a, emissive: 0xff2010, emissiveIntensity: 8 }, { cle: "navfeuR" }),
    feuV: phys({ color: 0x2aff6a, emissive: 0x10ff50, emissiveIntensity: 8 }, { cle: "navfeuV" }),
  };
  const L = {}; for (const k in MAT) L[k] = [];
  const net = (geo) => { let q = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k); if (!q.attributes.normal) q.computeVertexNormals(); if (!q.attributes.uv) q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; };
  const a = (k, geo) => { L[k].push(net(geo)); return geo; };
  const boite = (w, h, d, r = 0.08) => { r = Math.min(r, w / 3, h / 3, d / 3); const sh = new THREE.Shape(); const x = w / 2 - r, y = h / 2 - r; sh.moveTo(-x, -y); sh.lineTo(x, -y); sh.lineTo(x, y); sh.lineTo(-x, y); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -(d - 2 * r) / 2); };
  const bx = (k, w, h, d, p, r = 0.06, rot = [0, 0, 0]) => a(k, place(boite(w, h, d, r), p, rot));
  const tb = (k, pts, rr, segs = 8) => a(k, tube(pts, rr, segs, Math.max(2, pts.length * 3)));
  const cyl = (k, r1, r2, h, p, rot = [0, 0, 0], n = 14) => a(k, place(new THREE.CylinderGeometry(r1, r2, h, n), p, rot));
  // ---------- superstructure ----------
  const D = DECK;
  bx("blanc", 9, 2.9, 7.0, [7, D + 1.45, 0], 0.15);
  bx("blanc", 7.4, 2.6, 6.4, [7.6, D + 4.2, 0], 0.15);
  bx("blanc", 5.4, 2.3, 6.8, [8.9, D + 6.65, 0], 0.15);
  bx("blanc", 1.4, 0.25, 9.2, [10.7, D + 5.55, 0], 0.05);
  for (const z of [-1, 1]) { bx("blanc", 1.4, 1.1, 0.12, [10.7, D + 6.15, z * 4.55], 0.04); bx("blanc", 0.12, 1.1, 1.0, [11.35, D + 6.15, z * 4.05], 0.04); }
  bx("gris", 6.0, 0.18, 7.4, [8.9, D + 7.9, 0], 0.05);
  // vitrages : passerelle inclinée, côtés, hublots
  bx("vitre", 0.12, 1.15, 6.2, [11.66, D + 6.85, 0], 0.03, [0, 0, -0.22]);
  for (const z of [-1, 1]) {
    for (let k = 0; k < 4; k++) bx("vitre", 0.95, 0.9, 0.08, [7.1 + k * 1.15, D + 6.9, z * 3.41], 0.03);
    for (let k = 0; k < 5; k++) bx("vitre", 0.85, 0.7, 0.08, [4.7 + k * 1.3, D + 4.45, z * 3.21], 0.03);
    for (let k = 0; k < 6; k++) a("vitre", place(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), [3.4 + k * 1.3, D + 1.7, z * 3.51], [PI / 2, 0, 0]));
    bx("gris", 0.9, 1.9, 0.08, [10.6, D + 1.05, z * 3.51], 0.03);
  }
  for (let k = 0; k < 4; k++) bx("vitre", 0.08, 0.8, 0.9, [11.31, D + 4.4, -1.8 + k * 1.2], 0.03);
  // cheminée
  { const ch = new THREE.CylinderGeometry(0.95, 1.15, 3.2, 20); ch.scale(1.2, 1, 0.75); a("blanc", place(ch, [4.6, D + 6.7, 0], [0, 0, 0.14]));
    const bd = new THREE.CylinderGeometry(1.0, 1.02, 0.55, 20); bd.scale(1.2, 1, 0.75); a("bleu", place(bd, [4.75, D + 7.4, 0], [0, 0, 0.14]));
    const ct = new THREE.CylinderGeometry(0.93, 0.95, 0.35, 20); ct.scale(1.2, 1, 0.75); a("sombre", place(ct, [4.9, D + 8.3, 0], [0, 0, 0.14])); }
  // mât, radar, antennes, feux
  tb("gris", [[9.4, D + 8, 0], [9.6, D + 12.2, 0]], 0.12); for (const z of [-1, 1]) tb("gris", [[8.4, D + 8, z * 1.2], [9.55, D + 11.4, 0]], 0.06);
  bx("gris", 1.6, 0.08, 1.0, [9.55, D + 10.3, 0], 0.02); bx("gris", 0.06, 0.06, 3.0, [9.6, D + 11.6, 0], 0.02);
  a("blanc", place(new THREE.SphereGeometry(0.62, 18, 12), [7.3, D + 8.75, -2.1])); cyl("gris", 0.08, 0.08, 0.6, [7.3, D + 8.25, -2.1]);
  a("blanc", place(new THREE.SphereGeometry(0.42, 16, 10), [7.3, D + 8.5, 2.2])); cyl("gris", 0.06, 0.06, 0.4, [7.3, D + 8.15, 2.2]);
  for (const z of [-1.6, 1.4]) cyl("blanc", 0.03, 0.05, 3.2, [6.6, D + 9.6, z], [0, 0, 0], 6);
  a("feuB", place(new THREE.SphereGeometry(0.16, 10, 8), [9.6, D + 12.35, 0]));
  a("feuR", place(new THREE.SphereGeometry(0.14, 10, 8), [11.3, D + 6.85, -4.55])); a("feuV", place(new THREE.SphereGeometry(0.14, 10, 8), [11.3, D + 6.85, 4.55]));
  // canots de sauvetage fermés sur bossoirs
  for (const z of [-1, 1]) {
    const cn = latheX([[-2.1, 0.05], [-1.9, 0.62], [-0.8, 0.8], [1.2, 0.8], [2.0, 0.5], [2.25, 0.05]], 18, 0.95, 1.0); a("orange", place(cn, [6.6, D + 3.5, z * 4.05]));
    a("blanc", place(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, PI / 2), [6.6, D + 3.62, z * 4.05], [0, 0, 0], [2.0, 0.55, 0.72]));
    for (const dx of [-1.5, 1.5]) tb("gris", [[6.6 + dx, D + 2.9, z * 3.5], [6.6 + dx, D + 4.6, z * 3.7], [6.6 + dx, D + 4.4, z * 4.1]], 0.07);
  }
  // ---------- pont arrière : portique, treuil, berceau, grue ----------
  for (const z of [-3.2, 3.2]) { tb("orange", [[-17, D, z], [-19.5, 10, z * 0.44]], 0.3, 12); tb("gris", [[-15.6, D + 0.2, z * 0.95], [-18.4, 6.4, z * 0.66]], 0.12); a("gris", place(boite(1.2, 0.5, 1.0, 0.05), [-17, D + 0.25, z])); }
  tb("orange", [[-19.5, 10, -1.6], [-19.5, 10, 1.6]], 0.34, 12); bx("sombre", 0.6, 0.7, 0.5, [-19.5, 9.4, 0], 0.08); tb("gris", [[-19.5, 9.1, 0], [-19.5, 6.2, 0]], 0.04, 6);
  bx("gris", 1.8, 1.0, 2.2, [-6.9, D + 0.5, 1.8], 0.08); cyl("sombre", 0.55, 0.55, 1.6, [-6.9, D + 0.85, -0.7], [PI / 2, 0, 0], 18);
  for (const dx of [-1.4, 1.4]) bx("gris", 0.5, 0.8, 2.6, [-12 + dx, D + 0.4, 0], 0.08);
  bx("gris", 4.2, 0.18, 0.4, [-12, D + 0.12, 1.2], 0.03); bx("gris", 4.2, 0.18, 0.4, [-12, D + 0.12, -1.2], 0.03);
  cyl("jaune", 0.55, 0.7, 1.4, [1.3, D + 0.7, -3.0], [0, 0, 0], 16); tb("jaune", [[1.3, D + 1.4, -3.0], [0.2, D + 4.5, -2.2], [-3.4, D + 6.4, -0.8]], 0.26, 10); tb("gris", [[-3.4, D + 6.4, -0.8], [-3.4, D + 5.2, -0.8]], 0.03, 5); bx("sombre", 0.4, 0.5, 0.4, [-3.4, D + 5.0, -0.8], 0.06);
  // bittes d'amarrage, manches à air
  for (const [x, z] of [[-18, 3.4], [-18, -3.4], [-9, 3.4], [-9, -3.4], [13.5, 2.3], [13.5, -2.3], [16.5, 1.2], [16.5, -1.2]]) { cyl("sombre", 0.17, 0.17, 0.55, [x, D + 0.27, z - 0.22]); cyl("sombre", 0.17, 0.17, 0.55, [x, D + 0.27, z + 0.22]); }
  for (const z of [-2.8, 2.8]) { cyl("blanc", 0.18, 0.18, 1.2, [2.1, D + 3.5, z]); a("blanc", place(new THREE.TorusGeometry(0.22, 0.12, 8, 12, PI), [2.1, D + 4.1, z], [0, PI / 2, 0])); }
  // guindeau à l'avant
  for (const z of [-0.8, 0.8]) cyl("sombre", 0.4, 0.4, 0.5, [15.3, D + 0.55, z], [PI / 2, 0, 0], 16); bx("gris", 1.4, 0.5, 2.6, [15.3, D + 0.25, 0], 0.06);
  // garde-corps (pont arrière et passerelle)
  for (const z of [-1, 1]) {
    const zz = z * 3.98; tb("blanc", [[-19.8, D + 1.05, zz], [1.8, D + 1.05, zz]], 0.035, 6); tb("blanc", [[-19.8, D + 0.62, zz], [1.8, D + 0.62, zz]], 0.022, 5);
    for (let x = -19.8; x <= 1.9; x += 1.55) tb("blanc", [[x, D + 0.38, zz], [x, D + 1.05, zz]], 0.025, 5);
    tb("blanc", [[3.3, D + 3.95, z * 3.15], [11.2, D + 3.95, z * 3.15]], 0.03, 5); for (let x = 3.3; x <= 11.3; x += 1.6) tb("blanc", [[x, D + 2.9, z * 3.15], [x, D + 3.95, z * 3.15]], 0.022, 5);
  }
  tb("blanc", [[-19.8, D + 1.05, -3.98], [-19.8, D + 1.05, 3.98]], 0.035, 6);
  for (const k in L) if (L[k].length) { const m = new THREE.Mesh(fin(mergeGeometries(L[k], false)), MAT[k]); m.castShadow = !k.startsWith("feu"); m.receiveShadow = true; g.add(m); }
  // ---------- conteneurs (un seul maillage, atlas de couleurs) ----------
  const KL = [], cont = (lx, x, y, z, row) => { const ge = new THREE.BoxGeometry(lx, 2.59, 2.44); const uv = ge.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (row + 1) / 5 + (0.01 + uv.getY(k) * 0.98) / 5); KL.push(net(place(ge, [x, y + 1.295, z]))); };
  [[-3.05, D, -2.55, 0], [-3.05, D, 0, 1], [-3.05, D, 2.55, 3], [-3.05, D + 2.6, -2.55, 2], [-3.05, D + 2.6, 0, 4]].forEach(([x, y, z, r]) => cont(6.06, x, y, z, r));
  [[13.4, D, -1.28, 1], [13.4, D, 1.28, 0]].forEach(([x, y, z, r]) => cont(2.99, x, y, z, r));
  const km = new THREE.Mesh(fin(mergeGeometries(KL, false)), mCont); km.castShadow = km.receiveShadow = true; g.add(km);
  // saisines des conteneurs
  const SL = []; for (const x of [-6.12, 0.02]) for (const z of [-2.55, 0, 2.55]) for (const s of [-1, 1]) SL.push(net(tube([[x, D + 0.1, z + s * 1.1], [x, D + 2.5, z - s * 1.0]], 0.025, 4, 2)));
  const sm = new THREE.Mesh(fin(mergeGeometries(SL, false)), MAT.gris); g.add(sm);
  // ---------- coque, tableau, pont ----------
  const hm = new THREE.Mesh(fin(hg), mCoque); hm.castShadow = hm.receiveShadow = true; g.add(hm);
  const tm = new THREE.Mesh(fin(tableau), mCoque); g.add(tm);
  { const DP = [], DU = [], DI = []; const n = 48; for (let i = 0; i <= n; i++) { const s = (i / n) * 0.985, b = B(s) - 0.15, x = X0 + LONG * s; DP.push(x, DECK, -b, x, DECK, b); DU.push(s, (1 - (-b + 4.2) / 8.4) , s, 1 - (b + 4.2) / 8.4); }
    for (let i = 0; i < n; i++) { const k = i * 2; DI.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(DP, 3)); dg.setAttribute("uv", new THREE.Float32BufferAttribute(DU, 2)); dg.setIndex(DI); dg.computeVertexNormals();
    if (dg.attributes.normal.getY(0) < 0) { const idx = dg.index.array; for (let k = 0; k < idx.length; k += 3) { const t = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = t; } dg.computeVertexNormals(); }
    const dm = new THREE.Mesh(fin(dg), mPont); dm.receiveShadow = true; g.add(dm); }
  // gouvernail et hélice (vus depuis le fond)
  { const RL = [net(place(boite(1.6, 2.2, 0.25, 0.08), [-19.3, -1.3, 0])), net(place(new THREE.CylinderGeometry(0.2, 0.3, 1.0, 12), [-18.2, -1.5, 0], [0, 0, PI / 2]))];
    for (let k = 0; k < 4; k++) RL.push(net(place(boite(0.12, 1.5, 0.45, 0.05), [-18.6, -1.5, 0], [k * PI / 2, 0, 0.3]).translate(0, 0, 0)));
    g.add(new THREE.Mesh(fin(mergeGeometries(RL, false)), MAT.sombre)); }
  // radar tournant
  const radar = new THREE.Mesh(fin(net(place(boite(2.6, 0.12, 0.28, 0.04), [0, 0, 0]))), MAT.sombre); radar.position.set(9.55, D + 10.5, 0); g.add(radar);
  g.userData = { radar };
  return g;
}

/* =========================================================
   CATALOGUE : créatures et décors (géométrie + matériaux)
   ========================================================= */
export function creerCatalogue() {
  const r = AB.graine(7), K = {}, D = {};
  for (const [esp, o] of Object.entries(ESP_POISSON)) K[esp] = { geo: geoPoisson(o), mats: matsPoisson(esp, o) };
  K.tortue = geoTortue();
  K.manta = geoRaie(false); K.spectre = geoRaie(true);
  K.atolla = geoMeduse("#6a0a12", "#9a1a22", 18, "#3a6bff");
  K.lune = geoMeduse("#f2d6e6", "#ffffff", 34, "#ffd0ea");
  K.calmar = geoCalmar(); K.dumbo = geoDumbo(); K.isopode = geoIsopode(); K.siphono = geoSiphono(); K.gardienne = geoGardienne();
  // flore
  const pol = (a, b) => T.polypes(a, b);
  const algue = (o) => Object.assign({ anim: "algue", instPhase: true, cle: "algue" }, o);
  { const t = pol("#e9dccb", "#b88a6a"); D.cerf = { geo: geoCerf(r), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.7, sheen: 0.3, sheenColor: col("#ffffff") }, { instPhase: true, cle: "corail" }) }; }
  { const t = T.cerveau(); D.cerveau = { geo: geoCerveau(), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.75 }, { instPhase: true, cle: "cerveau" }) }; }
  { const t = pol("#efe2c8", "#9a7a5a"); D.table = { geo: geoTable(), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.7 }, { instPhase: true, cle: "corail" }) }; }
  { const t = pol("#c0306a", "#ffd0e0"); D.gorgone = { geo: geoGorgone(r), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.6, sheen: 0.5, sheenColor: col("#ff8ab0") }, algue({ amp: 0.6 })) }; }
  D.anemone = { geo: geoAnemone(r), mats: [phys({ color: 0x7a2b4a, roughness: 0.6, clearcoat: 0.3 }, algue({})), phys({ color: 0xf08ac8, roughness: 0.35, sheen: 1, sheenColor: col("#ffd0ff"), emissive: col("#c6ff8a"), emissiveIntensity: 0.25, clearcoat: 0.5 }, algue({}))] };
  { const lk = T.lameKelp(); D.kelp = { geo: geoKelp(r), mats: [phys({ color: 0x6b5a1f, roughness: 0.6 }, algue({})), phys({ map: lk.map, normalMap: lk.normalMap, roughness: 0.55, side: THREE.DoubleSide, alphaTest: 0.4, transparent: false, sheen: 0.5, sheenColor: col("#ffe08a") }, algue({}))] }; }
  D.posidonie = { geo: geoPosidonie(r), mats: phys({ color: 0x3f7a2a, roughness: 0.6, side: THREE.DoubleSide, sheen: 0.4, sheenColor: col("#9adf6a") }, algue({})) };
  { const t = pol("#f0a01a", "#ff5a1a"); D.eponge = { geo: geoEponge(r), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.85, side: THREE.DoubleSide }, { instPhase: true, cle: "eponge" }) }; }
  { const t = T.treillis(); D.verre = { geo: geoVerre(), mats: phys({ map: t.map, normalMap: t.normalMap, roughness: 0.2, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, emissive: col("#cfe8ff"), emissiveMap: t.map, emissiveIntensity: 0.9, clearcoat: 1 }, { instPhase: true, cle: "verre" }) }; }
  D.crinoide = { geo: geoCrinoide(r), mats: [phys({ color: 0xd8b65a, roughness: 0.5 }, algue({})), phys({ color: 0xffd36a, roughness: 0.4, side: THREE.DoubleSide, sheen: 1, sheenColor: col("#fff0a0"), emissive: col("#ffb000"), emissiveIntensity: 0.25 }, algue({}))] };
  D.plume = { geo: geoPlume(), mats: [phys({ color: 0xe6a2c8, roughness: 0.4 }, algue({})), phys({ color: 0xc78aff, emissive: col("#b070ff"), emissiveIntensity: 2.6, roughness: 0.3, side: THREE.DoubleSide }, algue({}))] };
  D.riftia = { geo: geoRiftia(r), mats: [phys({ color: 0xefe9dc, roughness: 0.45, clearcoat: 0.5 }, algue({ amp: 0.4 })), phys({ color: 0xe0261c, emissive: col("#701008"), emissiveIntensity: 0.6, roughness: 0.4, sheen: 1, sheenColor: col("#ff6040") }, algue({ amp: 0.4 }))] };
  D.lys = { geo: geoLys(), mats: [phys({ color: 0x2a5a6a, roughness: 0.4 }, algue({})), phys({ color: 0x7a5cff, emissive: col("#5ff7ff"), emissiveIntensity: 3, roughness: 0.2, side: THREE.DoubleSide }, algue({}))] };
  // ruines (pierre gravée)
  const pg = T.pierreGravee();
  const pierre = (k) => phys({ map: pg.map, normalMap: pg.normalMap, roughness: 0.85, emissive: col("#2be8ff"), emissiveMap: pg.emissiveMap, emissiveIntensity: 0.4 }, { cle: "pierre" + k, emisPlus: 0 });
  D.colonne = { geo: geoColonne(), mats: pierre("c"), cite: 1 }; D.bloc = { geo: geoBloc(), mats: pierre("b"), cite: 1 }; D.arche = { geo: geoArche(), mats: pierre("a"), cite: 1 };
  D.obelisque = { geo: geoObelisque(), mats: pierre("o"), cite: 1 }; D.statue = { geo: geoStatue(), mats: pierre("s"), cite: 1 }; D.porte = { geo: geoPorte(), mats: pierre("p"), cite: 1 };
  D.cristal = { geo: geoCristal(r), mats: phys({ color: 0xff8a2a, emissive: 0xff6a10, emissiveIntensity: 3.5, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.9 }, { cle: "cristal" }) };
  D.cristalB = { geo: geoCristal(r), mats: phys({ color: 0x5ff7ff, emissive: 0x30d8ff, emissiveIntensity: 4, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.9 }, { cle: "cristalb" }) };
  D.tablette = { geo: geoTablette(), mats: phys({ map: pg.map, normalMap: pg.normalMap, roughness: 0.8, emissive: col("#2be8ff"), emissiveMap: pg.emissiveMap, emissiveIntensity: 2.2 }, { cle: "tablette" }) };
  D.coeur = { geo: fin(new THREE.IcosahedronGeometry(1, 3)), mats: phys({ color: 0x8af7ff, emissive: 0x6ad8ff, emissiveIntensity: 6, roughness: 0.05, clearcoat: 1, iridescence: 1, transparent: true, opacity: 0.85 }, { cle: "coeur" }) };
  D.cheminee = { geo: geoCheminee(), mats: null };
  return { K, D };
}
export { fin, place, latheY, latheX, tube, ruban, phys, std };

/* Couteau de plongée posé au sol dans le Nautile (à ramasser en début de partie) */
export function couteauSol() {
  const g = new THREE.Group();
  const acier = phys({ color: 0xdfe4e8, metalness: 1, roughness: 0.16, emissive: 0x9fdfff, emissiveIntensity: 0 }, { cle: "couteauAcier" });
  const caout = phys({ color: 0x1c2024, roughness: 0.7, metalness: 0.1 }, { cle: "couteauManche" });
  const orange = phys({ color: 0xff6a12, roughness: 0.45, clearcoat: 0.5 }, { cle: "couteauOr" });
  const mk = (geo, mat) => { const m = new THREE.Mesh(fin(geo.index ? geo.toNonIndexed() : geo), mat); m.castShadow = true; g.add(m); return m; };
  const sh = new THREE.Shape(); sh.moveTo(0, -0.013); sh.lineTo(0.15, -0.015); sh.quadraticCurveTo(0.205, -0.01, 0.222, 0.012); sh.quadraticCurveTo(0.175, 0.016, 0.125, 0.019); sh.lineTo(0, 0.019); sh.closePath();
  mk(place(new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0022, bevelSegments: 1, curveSegments: 8 }), [0.008, 0.02, -0.0015], [-PI / 2, 0, 0]), acier);
  mk(place(new THREE.BoxGeometry(0.012, 0.018, 0.075), [0.004, 0.02, -0.003]), acier);
  mk(place(new THREE.CylinderGeometry(0.016, 0.019, 0.125, 14), [-0.064, 0.02, -0.003], [0, 0, PI / 2]), caout);
  for (const x of [-0.02, -0.108]) mk(place(new THREE.CylinderGeometry(0.0195, 0.0195, 0.008, 14), [x, 0.02, -0.003], [0, 0, PI / 2]), orange);
  mk(place(new THREE.SphereGeometry(0.019, 12, 8), [-0.13, 0.02, -0.003]), acier);
  mk(tube([[-0.14, 0.012, -0.003], [-0.19, 0.008, 0.03], [-0.23, 0.006, 0.0], [-0.19, 0.008, -0.04], [-0.14, 0.012, -0.003]], 0.004, 5, 14), orange);
  g.scale.setScalar(1.5);
  return { groupe: g, acier };
}
