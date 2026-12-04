// =========================================================
// ABYSSES — modèles détaillés générés en code (three.js)
// créatures, coraux, plantes, sous-marin, pilote, navire, ruines
// =========================================================
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { patch } from "./rendu.js?v=5";
import * as T from "./tex.js?v=5";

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
  const rouille = T.peauTachee("#14324d", "#3a2a20", 14, 0.72);
  const coque = phys({ map: rouille.map, normalMap: rouille.normalMap, roughness: 0.6, metalness: 0.3, clearcoat: 0.2 }, { cle: "navcoque" });
  const blanc = phys({ color: 0xe9edef, roughness: 0.5, metalness: 0.1 }, { cle: "navblanc" });
  const rouge = phys({ color: 0xa3241d, roughness: 0.6 }, { cle: "navrouge" });
  const pont = phys({ color: 0x6d6257, roughness: 0.85 }, { cle: "navpont" });
  const orange = phys({ color: 0xff7a1a, roughness: 0.45, metalness: 0.3, clearcoat: 0.4 }, { cle: "navor" });
  const gris = phys({ color: 0x5b646b, roughness: 0.5, metalness: 0.6 }, { cle: "navgris" });
  const vitre = phys({ color: 0x223040, emissive: 0xffd79a, emissiveIntensity: 1.6, roughness: 0.05, metalness: 0.2 }, { cle: "navvitre" });
  const m = (geo, mat) => { const o = new THREE.Mesh(fin(geo), mat); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const h = latheX([[-20, 0.4], [-19, 3.4], [6, 3.7], [14, 2.6], [19, 0.3]], 48, 1, 1.25); const p = h.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), 2.2)); h.computeVertexNormals(); h.translate(0, 0.3, 0); m(h, coque);
  const flot = latheX([[-19.5, 3.42], [18, 3.42]], 48, 1, 1.25); const pf = flot.attributes.position; for (let i = 0; i < pf.count; i++) pf.setY(i, Math.max(-0.4, Math.min(pf.getY(i), 0.6))); m(flot.translate(0, 0.3, 0), rouge);
  m(new THREE.BoxGeometry(38, 0.25, 8.2).translate(-0.5, 2.5, 0), pont);
  m(new THREE.BoxGeometry(9, 3.4, 6.6).translate(6, 4.3, 0), blanc); m(new THREE.BoxGeometry(6, 2.6, 5.4).translate(7, 7.2, 0), blanc); m(new THREE.BoxGeometry(6.4, 0.2, 5.8).translate(7, 8.6, 0), gris);
  for (let k = -3; k <= 3; k++) { m(new THREE.BoxGeometry(0.05, 0.7, 0.7).translate(10.03, 7.4, k * 0.72), vitre); m(new THREE.BoxGeometry(0.8, 0.6, 0.05).translate(6 + k * 1.1, 4.8, 3.33), vitre); m(new THREE.BoxGeometry(0.8, 0.6, 0.05).translate(6 + k * 1.1, 4.8, -3.33), vitre); }
  m(new THREE.CylinderGeometry(0.12, 0.08, 6, 10).translate(7, 11.6, 0), gris); m(new THREE.BoxGeometry(2.4, 0.08, 0.08).translate(7, 12.5, 0), gris);
  m(new THREE.SphereGeometry(0.18, 10, 8).translate(7, 14.6, 0), phys({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 10 }, { cle: "navfeu" }));
  m(new THREE.SphereGeometry(0.9, 20, 14).translate(5, 9.6, 0), blanc);
  for (const z of [-3.2, 3.2]) m(tube([[-17, 2.6, z], [-19.5, 10, z * 0.4]], 0.28, 12, 8), orange);
  m(tube([[-19.5, 10, -1.4], [-19.5, 10, 1.4]], 0.32, 12, 6), orange); m(tube([[-19.5, 9.7, 0], [-19.5, 6.2, 0]], 0.04, 6, 4), gris);
  m(new THREE.BoxGeometry(4, 0.6, 2.4).translate(-12, 2.9, 0), gris);
  // bastingage
  for (const z of [-4.05, 4.05]) { m(tube([[-18, 3.6, z], [12, 3.6, z]], 0.04, 6, 8), blanc); for (let x = -18; x <= 12; x += 1.5) m(tube([[x, 2.6, z], [x, 3.6, z]], 0.03, 5, 2), blanc); }
  // conteneurs nervurés
  for (const [x, z, c] of [[-4, 2.4, "#2a7bc0"], [-4, -2.4, "#d9a21b"]]) { const mc = phys({ color: col(c), roughness: 0.55, metalness: 0.4 }, { cle: "cont" + c }); m(new THREE.BoxGeometry(4, 2.2, 2.2).translate(x, 3.7, z), mc); for (let k = 0; k < 14; k++) m(new THREE.BoxGeometry(0.06, 2.1, 2.26).translate(x - 1.9 + k * 0.29, 3.7, z), mc); }
  // bouées
  for (const z of [-4.1, 4.1]) m(new THREE.TorusGeometry(0.35, 0.1, 10, 20).rotateY(PI / 2).translate(1, 3.2, z), orange);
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
