// =========================================================
// ABYSSES — modèles Poly Pizza : créatures (instanciées, nage
// animée dans le shader) et personnages animés (squelette)
// =========================================================
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { patch, avecAux } from "./rendu.js?v=10";

const DOSSIER = "abysses/assets/modeles/pp/";
// avant : axe du museau dans le fichier ; taille : dimension visée ; mesure : axe mesuré (x = longueur après rotation, y = hauteur, max = plus grande)
const DEF = {
  clown: { f: "clown", avant: "+z", taille: 1.05, mesure: "x", anim: "poisson" },
  chirurgien: { f: "chirurgien", avant: "+z", taille: 1.05, mesure: "x", anim: "poisson" },
  perroquet: { f: "poisson", avant: "+z", taille: 1.1, mesure: "x", anim: "poisson" },
  requin: { f: "requin", avant: "+z", taille: 1.1, mesure: "x", anim: "poisson", vit: 0.45 },
  baudroie: { f: "baudroieQ", avant: "+z", taille: 1.0, mesure: "x", anim: "poisson", vit: 0.6, leurre: true },
  rascasse: { f: "rascasse", avant: "+z", taille: 1.05, mesure: "x", anim: "poisson", vit: 0.7 },
  espadon: { f: "espadon", avant: "+z", taille: 1.15, mesure: "x", anim: "poisson", vit: 0.8 },
  blobfish: { f: "blobfish", avant: "+z", taille: 1.0, mesure: "x", anim: "poisson", vit: 0.4 },
  cachalot: { f: "cachalot", avant: "+z", taille: 1.0, mesure: "x", anim: "poisson", vit: 0.25 },
  manta: { f: "manta", avant: "+z", taille: 2.1, mesure: "z", anim: "raie", vit: 0.5 },
  tortue: { f: "tortue", avant: "+x", taille: 1.35, mesure: "x", anim: "tortue", teinte: "#7f9a6a" },
  lune: { f: "meduse", avant: "+x", taille: 1.25, mesure: "y", anim: "meduse", vit: 0.8 },
  dumbo: { f: "pieuvre", avant: "+x", taille: 1.5, mesure: "max", anim: "tentacules" },
  hippocampe: { f: "hippocampe", avant: "+z", taille: 1.0, mesure: "y", anim: "tortue" },
  crabe: { f: "crabe", avant: "+z", taille: 1.0, mesure: "max", anim: "aucune" },
};
const ROT = { "+z": new THREE.Matrix4().makeRotationY(Math.PI / 2), "+x": new THREE.Matrix4(), "-z": new THREE.Matrix4().makeRotationY(-Math.PI / 2), "-x": new THREE.Matrix4().makeRotationY(Math.PI) };

// fusionne toutes les géométries d'une scène GLB (pose de repos) en une seule, un groupe par matériau
export function fusionner(scene, rot) {
  scene.updateMatrixWorld(true);
  const geos = [], mats = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const ml = Array.isArray(o.material) ? o.material : [o.material];
    let g = o.geometry.clone();
    if (o.isSkinnedMesh) g.applyMatrix4(o.bindMatrix);
    g.applyMatrix4(o.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    if (ml.length > 1 && g.groups.length) {
      for (const gr of g.groups) { const s = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; s.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize)); } geos.push(s); mats.push(ml[gr.materialIndex]); }
    } else { geos.push(g); mats.push(ml[0]); }
  });
  const couleurs = geos.some((g) => g.attributes.color);
  for (const g of geos) {
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (couleurs && !g.attributes.color) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    if (g.attributes.color && g.attributes.color.itemSize === 4) { const a = g.attributes.color, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = a.getX(i); c[i * 3 + 1] = a.getY(i); c[i * 3 + 2] = a.getZ(i); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); }
    if (g.attributes.color && !(g.attributes.color.array instanceof Float32Array)) { const a = g.attributes.color, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = a.getX(i); c[i * 3 + 1] = a.getY(i); c[i * 3 + 2] = a.getZ(i); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); }
    if (g.attributes.uv.array instanceof Float32Array === false) { const a = g.attributes.uv, c = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c[i * 2] = a.getX(i); c[i * 2 + 1] = a.getY(i); } g.setAttribute("uv", new THREE.BufferAttribute(c, 2)); }
    if (rot) g.applyMatrix4(rot);
  }
  const geo = mergeGeometries(geos, true);
  return { geo, mats };
}
function normaliser(geo, mesure, taille) {
  geo.computeBoundingBox(); const b = geo.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const ref = mesure === "max" ? Math.max(s.x, s.y, s.z) : s[mesure];
  const k = taille / ref;
  geo.translate(-c.x, -c.y, -c.z); geo.scale(k, k, k); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}
function calculerAux(geo, anim) {
  const b = geo.boundingBox, L = b.max.x - b.min.x, H = b.max.y - b.min.y, Wz = b.max.z - b.min.z;
  avecAux(geo, (x, y, z) => {
    if (anim === "poisson") return Math.max(0, Math.min(1.1, (b.max.x - x) / L));
    if (anim === "tortue") return Math.max(0, (Math.abs(z) - Wz * 0.18) / (Wz * 0.32));
    if (anim === "meduse") { const yb = b.max.y - H * 0.4; return y > yb ? Math.max(0, Math.min(1, (b.max.y - y) / (H * 0.4))) : 2 + (yb - y) / (H * 0.6); }
    if (anim === "tentacules") { const yb = b.min.y + H * 0.45, r = Math.hypot(x, z); return y < yb || r > Math.max(L, Wz) * 0.25 ? 1 + Math.min(1, r / (Math.max(L, Wz) * 0.5)) : 0.5; }
    return 0;
  });
}
const cache = {};
async function charger(loader, f) { if (!cache[f]) cache[f] = loader.loadAsync(DOSSIER + f + ".glb"); return cache[f]; }

// remplace les créatures du catalogue par les modèles Poly Pizza
export async function chargerFaune(loader, K, progression) {
  let n = 0; const ids = Object.keys(DEF);
  await Promise.all(ids.map(async (id) => {
    const d = DEF[id], g = await charger(loader, d.f);
    const { geo, mats } = fusionner(g.scene, ROT[d.avant]);
    normaliser(geo, d.mesure, d.taille); calculerAux(geo, d.anim);
    const m2 = mats.map((m, i) => { const c = m.clone(); if (d.teinte && c.color) c.color.multiply(new THREE.Color(d.teinte)); c.side = THREE.FrontSide; if (c.roughness !== undefined) c.roughness = Math.min(0.85, c.roughness ?? 0.7); if (geo.attributes.color && !c.vertexColors && !c.map) c.vertexColors = false; return patch(c, { anim: d.anim, instPhase: true, vit: d.vit ?? 1, amp: d.amp ?? 1, cle: "pp_" + id + i }); });
    const entree = { geo, mats: m2, pp: true };
    if (d.leurre) { const p = geo.attributes.position; let best = -1e9, bp = [0.5, 0.3, 0]; for (let i = 0; i < p.count; i++) { const s = p.getX(i) * 0.6 + p.getY(i); if (s > best) { best = s; bp = [p.getX(i), p.getY(i), p.getZ(i)]; } } entree.leurre = bp; }
    K[id] = entree; n++; if (progression) progression(n / ids.length);
  }));
}

// ---------- décor intérieur (meubles) ----------
export async function chargerMeubles(loader) {
  const R = {};
  for (const f of ["lit", "frigo", "cuisiniere", "tabouret", "ragout", "glaciere", "pain", "panneau"]) {
    const g = await charger(loader, f), sc = g.scene.clone(true);
    sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = patch(o.material.clone(), { cle: "meuble" + f + o.material.name }); if (!o.geometry.attributes.aux) avecAux(o.geometry); } });
    const box = new THREE.Box3().setFromObject(sc), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const grp = new THREE.Group(); sc.position.set(-c.x, -box.min.y, -c.z); grp.add(sc); grp.userData.taille = s;
    R[f] = grp;
  }
  return R;
}
// redimensionne un meuble pour une hauteur (ou largeur) donnée
export function aTaille(o, dim, val) { const s = o.userData.taille; o.scale.setScalar(val / s[dim]); return o; }

// ---------- personnages ----------
const PERSOS = { femme: "femme", homme: "homme" };
export async function chargerPersos(loader) {
  const R = {};
  for (const [k, f] of Object.entries(PERSOS)) {
    const g = await charger(loader, f);
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (!o.geometry.attributes.aux) avecAux(o.geometry); o.material = patch(o.material.clone(), { cle: "perso" + k + o.material.name }); o.frustumCulled = false; } });
    const box = new THREE.Box3().setFromObject(g.scene);
    R[k] = { scene: g.scene, anims: g.animations, haut: box.max.y - box.min.y, bas: box.min.y };
  }
  return R;
}
// instance animée : { obj, jouer(nom, fondu), maj(dt) }
export function instancePerso(def, hauteur) {
  const obj = SkeletonUtils.clone(def.scene);
  const racine = new THREE.Group(); const k = hauteur / def.haut; obj.scale.setScalar(k); obj.position.y = -def.bas * k; racine.add(obj);
  const mixer = new THREE.AnimationMixer(obj), actions = {};
  for (const a of def.anims) actions[a.name.split("|").pop()] = mixer.clipAction(a);
  let cour = null;
  const jouer = (nom, fondu = 0.25, unique = false) => {
    const a = actions[nom] || actions.Idle; if (!a || a === cour) return a;
    a.reset(); a.setLoop(unique ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = unique; a.enabled = true; a.setEffectiveWeight(1);
    if (cour) a.crossFadeFrom(cour, fondu, false); a.play(); cour = a; return a;
  };
  jouer("Idle", 0);
  return { obj: racine, mixer, actions, jouer, maj: (dt) => mixer.update(dt), get cour() { return cour; } };
}
