// =========================================================
// ABYSSES — l'intérieur du Nautile : coque, poste de pilotage,
// cuisine, couchettes, infirmerie, table des cartes, soute
// Coordonnées locales : x = longueur (avant en +x), y = 0 au sol, z = largeur
// =========================================================
import * as THREE from "three";
import { patch, avecAux } from "./rendu.js?v=5";
import * as T from "./tex.js?v=5";
import { aTaille } from "./creatures.js?v=5";

const col = (h) => new THREE.Color(h);
const phys = (o, p = {}) => patch(new THREE.MeshPhysicalMaterial(o), p);
const fin = (g) => avecAux(g);
export const RAYON = 2.3, AXE_Y = 1.1, LONG = 16;

export function construireInterieur({ meubles, glb, chargerTex, hublot }) {
  const g = new THREE.Group(), obstacles = [], stations = [], lampes = [], ecrans = [];
  const m = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], ombre = true) => { const o = new THREE.Mesh(fin(geo), mat); o.position.set(...p); o.rotation.set(...r); o.castShadow = ombre; o.receiveShadow = true; g.add(o); return o; };
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const rouille = { map: chargerTex("rusty_metal_02_d"), normalMap: chargerTex("rusty_metal_02_n", false), roughnessMap: chargerTex("rusty_metal_02_r", false) };
  const mb = T.metalBrosse();
  // ---------- matériaux ----------
  const coque = phys({ color: col("#5f7378"), map: rep(rouille.map, 10, 5), normalMap: rep(rouille.normalMap, 10, 5), roughnessMap: rep(rouille.roughnessMap, 10, 5), metalness: 0.45, roughness: 0.75, side: THREE.BackSide }, { cle: "intCoque" });
  const peinture = phys({ color: col("#2f5560"), roughness: 0.55, metalness: 0.3, normalMap: mb.normalMap, roughnessMap: mb.roughnessMap, clearcoat: 0.3 }, { cle: "intPeint" });
  const acier = phys({ color: col("#5d676c"), metalness: 0.9, roughness: 0.38, normalMap: mb.normalMap, roughnessMap: mb.roughnessMap }, { cle: "intAcier" });
  const cuivre = phys({ color: col("#b8733f"), metalness: 1, roughness: 0.32 }, { cle: "intCuivre" });
  const jaune = phys({ color: col("#f2b21b"), roughness: 0.5, metalness: 0.2 }, { cle: "intJaune" });
  const noir = phys({ color: col("#121619"), roughness: 0.6, metalness: 0.4 }, { cle: "intNoir" });
  const bois = phys({ color: col("#6a4a32"), roughness: 0.7 }, { cle: "intBois" });
  const cuir = phys({ color: col("#7a2a1e"), roughness: 0.55, sheen: 0.6, sheenColor: col("#ff9a7a") }, { cle: "intCuir" });
  const lumBlanche = phys({ color: col("#fff2d8"), emissive: col("#ffe2b0"), emissiveIntensity: 2.6, roughness: 0.3 }, { cle: "intLum" });
  const ledRouge = phys({ color: col("#ff3020"), emissive: col("#ff2010"), emissiveIntensity: 8 }, { cle: "intLedR" });
  const ledVerte = phys({ color: col("#30ff90"), emissive: col("#20ff80"), emissiveIntensity: 6 }, { cle: "intLedV" });
  const ledCyan = phys({ color: col("#5ff7ff"), emissive: col("#40e8ff"), emissiveIntensity: 6 }, { cle: "intLedC" });
  const vitre = new THREE.MeshBasicMaterial({ map: hublot, toneMapped: true });

  // ---------- coque ----------
  const cyl = new THREE.CylinderGeometry(RAYON, RAYON, LONG, 48, 8, true).rotateZ(Math.PI / 2).translate(0, AXE_Y, 0);
  m(cyl, coque, [0, 0, 0], [0, 0, 0], false);
  // coque extérieure (pour les ombres) : jamais vue de l'intérieur
  const ext = m(new THREE.CylinderGeometry(RAYON + 0.15, RAYON + 0.15, LONG + 0.4, 32, 1, false).rotateZ(Math.PI / 2).translate(0, AXE_Y, 0), noir); ext.castShadow = true;
  // couples (anneaux de renfort) et lisses
  for (let x = -7.2; x <= 7.2; x += 1.6) {
    m(new THREE.TorusGeometry(RAYON - 0.06, 0.07, 8, 48).rotateY(Math.PI / 2), peinture, [x, AXE_Y, 0]);
    for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; m(new THREE.SphereGeometry(0.035, 6, 4), cuivre, [x + 0.08, AXE_Y + Math.sin(t) * (RAYON - 0.1), Math.cos(t) * (RAYON - 0.1)]); }
  }
  for (const a of [0.55, 2.6]) for (const s of [-1, 1]) m(new THREE.BoxGeometry(LONG - 0.4, 0.08, 0.08), peinture, [0, AXE_Y + Math.sin(a) * (RAYON - 0.08), s * Math.cos(a) * (RAYON - 0.08)]);
  // plancher : caillebotis + bandes jaunes
  const sol = m(new THREE.BoxGeometry(LONG - 0.3, 0.1, 3.9), acier, [0, -0.05, 0]);
  for (let x = -7.6; x < 7.6; x += 0.25) m(new THREE.BoxGeometry(0.04, 0.02, 3.86), noir, [x, 0.005, 0], [0, 0, 0], false);
  for (const s of [-1, 1]) for (let x = -7.6; x < 7.6; x += 0.5) m(new THREE.BoxGeometry(0.24, 0.012, 0.12), x % 1 < 0.01 ? jaune : noir, [x, 0.012, s * 1.82], [0, 0.6, 0], false);
  // plafond : tuyauterie, câbles, rampes lumineuses
  for (const [z, y, r, mat] of [[-0.9, 2.95, 0.09, cuivre], [-0.62, 3.05, 0.06, acier], [0.75, 3.0, 0.11, peinture], [1.05, 2.86, 0.05, cuivre], [0.2, 3.18, 0.05, noir], [0.32, 3.18, 0.04, jaune]]) m(new THREE.CylinderGeometry(r, r, LONG - 0.6, 12).rotateZ(Math.PI / 2), mat, [0, y, z]);
  for (let x = -6.4; x <= 6.4; x += 3.2) {
    m(new THREE.BoxGeometry(1.2, 0.05, 0.22), lumBlanche, [x, 3.08, 0], [0, 0, 0], false);
    m(new THREE.BoxGeometry(1.3, 0.08, 0.3), acier, [x, 3.13, 0], [0, 0, 0], false);
    lampes.push([x, 2.75, 0]);
  }
  for (let x = -6; x <= 6; x += 2) for (let k = 0; k < 6; k++) m(new THREE.TorusGeometry(0.14, 0.012, 6, 16).rotateY(Math.PI / 2), acier, [x + k * 0.02, 2.95, -0.9]);
  // vannes et manomètres le long des parois
  const mano = (x, y, z, ry) => { m(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 20).rotateX(Math.PI / 2), cuivre, [x, y, z], [0, ry, 0]); const c = m(new THREE.CircleGeometry(0.075, 20), phys({ color: col("#f4efe2"), roughness: 0.3, emissive: col("#302a20"), emissiveIntensity: 0.4 }, { cle: "intCadran" }), [x + Math.sin(ry) * 0.022, y, z + Math.cos(ry) * 0.022], [0, ry, 0], false); return c; };
  for (const [x, s] of [[-5.5, -1], [-3.1, 1], [0.6, -1], [4.6, 1], [-0.8, 1]]) { const z = s * 1.95; mano(x, 1.75, z - s * 0.02, s > 0 ? Math.PI : 0); m(new THREE.TorusGeometry(0.11, 0.02, 8, 20), ledRouge === null ? acier : peinture, [x + 0.35, 1.55, z], [0, 0, 0]); }
  // ---------- cloisons et hublots latéraux ----------
  for (const [x, s] of [[-2.6, 1], [1.2, -1], [-4.6, -1], [3.4, 1]]) {
    const z = s * 2.0, y = 1.65;
    m(new THREE.TorusGeometry(0.36, 0.07, 12, 32), cuivre, [x, y, z]);
    for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; m(new THREE.SphereGeometry(0.025, 6, 4), acier, [x + Math.cos(t) * 0.36, y + Math.sin(t) * 0.36, z - s * 0.05]); }
    const v = m(new THREE.CircleGeometry(0.33, 32), vitre, [x, y, z + s * 0.02], [0, s > 0 ? Math.PI : 0, 0], false); v.receiveShadow = false;
  }
  // ---------- POSTE DE PILOTAGE (avant) ----------
  // grand hublot avant
  const dome = m(new THREE.CircleGeometry(1.75, 64), vitre, [7.9, 1.35, 0], [0, -Math.PI / 2, 0], false); dome.receiveShadow = false;
  m(new THREE.TorusGeometry(1.78, 0.12, 14, 64).rotateY(Math.PI / 2), cuivre, [7.86, 1.35, 0]);
  for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; m(new THREE.SphereGeometry(0.04, 8, 6), acier, [7.78, 1.35 + Math.sin(t) * 1.78, Math.cos(t) * 1.78]); }
  // pupitre en arc
  const pup = new THREE.CylinderGeometry(1.5, 1.5, 0.95, 32, 1, false, -Math.PI * 0.35 + Math.PI / 2, Math.PI * 0.7);
  m(pup, peinture, [6.0, 0.48, 0]);
  m(new THREE.CylinderGeometry(1.56, 1.56, 0.06, 32, 1, false, -Math.PI * 0.35 + Math.PI / 2, Math.PI * 0.7), noir, [6.0, 0.98, 0]);
  const tEcran = T.ecran();
  for (const [a, w] of [[-0.62, 0.55], [-0.2, 0.62], [0.2, 0.62], [0.62, 0.55]]) {
    const x = 6.0 + Math.cos(a) * 1.4, z = Math.sin(a) * 1.4;
    const e = m(new THREE.PlaneGeometry(w, 0.34), phys({ map: tEcran, emissive: col("#ffffff"), emissiveMap: tEcran, emissiveIntensity: 2.2, roughness: 0.15, clearcoat: 1 }, { cle: "intEcran" }), [x - 0.05, 1.25, z], [0, -Math.PI / 2 - a, -0.35], false);
    ecrans.push(e);
    m(new THREE.BoxGeometry(0.06, 0.4, w + 0.08), noir, [x + 0.02, 1.25, z], [0, -a, -0.35 * 0], false).rotation.set(0, -a, 0.35);
  }
  for (let k = 0; k < 22; k++) { const a = -0.8 + (k / 21) * 1.6, x = 6.0 + Math.cos(a) * 1.25, z = Math.sin(a) * 1.25; m(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), [ledRouge, ledVerte, ledCyan, jaune][k % 4], [x, 1.02, z], [0, 0, 0], false); }
  // manettes des gaz
  for (const z of [-0.18, 0.18]) { m(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), acier, [6.6, 1.15, z], [0, 0, 0.4]); m(new THREE.SphereGeometry(0.05, 12, 8), z < 0 ? ledRouge : noir, [6.53, 1.31, z]); }
  // fauteuil du pilote
  const siege = new THREE.Group(); siege.position.set(5.15, 0, 0); g.add(siege);
  const sm2 = (geo, mat, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(fin(geo), mat); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; siege.add(o); };
  sm2(new THREE.CylinderGeometry(0.08, 0.16, 0.45, 12), acier, [0, 0.22, 0]);
  sm2(new THREE.BoxGeometry(0.6, 0.12, 0.6), cuir, [0, 0.5, 0]);
  sm2(new THREE.BoxGeometry(0.1, 0.75, 0.56), cuir, [-0.3, 0.92, 0], [0, 0, 0.12]);
  for (const z of [-0.31, 0.31]) sm2(new THREE.BoxGeometry(0.45, 0.06, 0.07), noir, [0.02, 0.72, z]);
  obstacles.push([4.85, 7.6, -1.6, 1.6, "pupitre"]);
  stations.push({ id: "pilote", p: [4.6, 0], txt: "Prendre les commandes" });

  // ---------- CUISINE (milieu, bâbord : z négatif) ----------
  if (meubles.frigo) { const f = aTaille(meubles.frigo.clone(), "y", 1.85); f.position.set(3.7, 0, -1.55); g.add(f); obstacles.push([3.25, 4.15, -2, -1.15]); }
  if (meubles.cuisiniere) { const c = aTaille(meubles.cuisiniere.clone(), "y", 0.92); c.position.set(2.6, 0, -1.6); g.add(c); obstacles.push([2.2, 3.0, -2, -1.18]); }
  if (meubles.ragout) { const r = aTaille(meubles.ragout.clone(), "x", 0.36); r.position.set(2.6, 0.92, -1.62); g.add(r); }
  // plan de travail
  m(new THREE.BoxGeometry(1.4, 0.9, 0.7), bois, [1.35, 0.45, -1.65]); m(new THREE.BoxGeometry(1.46, 0.05, 0.76), acier, [1.35, 0.92, -1.65]);
  obstacles.push([0.62, 2.08, -2, -1.28]);
  if (meubles.pain) { const p = aTaille(meubles.pain.clone(), "z", 0.3); p.position.set(1.1, 0.95, -1.6); p.rotation.y = 0.4; g.add(p); }
  for (let k = 0; k < 4; k++) m(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 14), phys({ color: col(["#e8e2d0", "#c84a2a", "#3a7ab0", "#e8e2d0"][k]), roughness: 0.3, clearcoat: 1 }, { cle: "intTasse" + k }), [1.55 + k * 0.12, 1.0, -1.85]);
  // étagère et bocaux
  m(new THREE.BoxGeometry(1.3, 0.04, 0.28), bois, [1.35, 1.75, -1.95]);
  for (let k = 0; k < 6; k++) m(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), phys({ color: col(["#d8a040", "#7ab040", "#c04030"][k % 3]), roughness: 0.15, transmission: 0.3, transparent: true, opacity: 0.85 }, { cle: "intBocal" + (k % 3) }), [0.85 + k * 0.2, 1.86, -1.95]);
  if (meubles.tabouret) { const t = aTaille(meubles.tabouret.clone(), "y", 0.62); t.position.set(1.9, 0, -0.75); g.add(t); }
  stations.push({ id: "frigo", p: [3.7, -0.85], txt: "Manger une ration" });
  stations.push({ id: "cuisine", p: [2.6, -0.85], txt: "Cuisiner un ragoût (2 rations)" });

  // ---------- COUCHETTES (milieu, tribord : z positif) ----------
  if (meubles.lit) { const l = aTaille(meubles.lit.clone(), "y", 2.05); l.rotation.y = Math.PI / 2; l.position.set(2.5, 0, 1.42); g.add(l); obstacles.push([1.45, 3.55, 0.95, 2]); }
  m(new THREE.BoxGeometry(0.02, 1.6, 1.1), phys({ color: col("#5a3a6a"), roughness: 0.9, sheen: 1, sheenColor: col("#a080c0"), side: THREE.DoubleSide }, { cle: "intRideau" }), [0.95, 1.5, 1.45]);
  stations.push({ id: "lit", p: [2.5, 0.55], txt: "Dormir dans la couchette" });

  // ---------- INFIRMERIE (arrière, bâbord) ----------
  if (meubles.glaciere) { const gl = aTaille(meubles.glaciere.clone(), "y", 0.62); gl.position.set(-1.3, 0, -1.6); gl.rotation.y = 0; g.add(gl); obstacles.push([-1.85, -0.75, -2, -1.2]); }
  // armoire murale à croix rouge
  m(new THREE.BoxGeometry(0.9, 0.7, 0.25), phys({ color: col("#eef0ea"), roughness: 0.35, clearcoat: 0.6 }, { cle: "intArmoire" }), [-1.3, 1.65, -1.88]);
  m(new THREE.BoxGeometry(0.3, 0.09, 0.02), ledRouge, [-1.3, 1.65, -1.75], [0, 0, 0], false); m(new THREE.BoxGeometry(0.09, 0.3, 0.02), ledRouge, [-1.3, 1.65, -1.75], [0, 0, 0], false);
  stations.push({ id: "soins", p: [-1.3, -0.85], txt: "Utiliser une trousse de soins" });

  // ---------- TABLE DES CARTES (arrière, tribord) ----------
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 512;
  const carteTex = new THREE.CanvasTexture(cv); carteTex.colorSpace = THREE.SRGBColorSpace;
  m(new THREE.BoxGeometry(1.2, 0.85, 0.85), bois, [-1.3, 0.425, 1.45]);
  const plateau = m(new THREE.PlaneGeometry(1.1, 0.75), phys({ map: carteTex, emissive: col("#ffffff"), emissiveMap: carteTex, emissiveIntensity: 0.9, roughness: 0.4, clearcoat: 1 }, { cle: "intCarte" }), [-1.3, 0.86, 1.45], [-Math.PI / 2, 0, Math.PI / 2], false);
  obstacles.push([-1.95, -0.65, 1.0, 2]);
  stations.push({ id: "carte", p: [-1.3, 0.7], txt: "Consulter la carte" });
  // ---------- PANNEAU ÉLECTRIQUE ----------
  if (meubles.panneau) { const p = aTaille(meubles.panneau.clone(), "y", 1.2); p.position.set(-3.6, 0, -1.6); g.add(p); obstacles.push([-4.15, -3.05, -2, -1.05]); }
  // ---------- SOUTE & SAS (arrière) ----------
  m(new THREE.CircleGeometry(RAYON, 48), peinture, [-7.95, AXE_Y, 0], [0, Math.PI / 2, 0]);
  m(new THREE.TorusGeometry(0.85, 0.12, 14, 40).rotateY(Math.PI / 2), acier, [-7.85, 1.1, 0]);
  m(new THREE.CircleGeometry(0.85, 40), acier, [-7.88, 1.1, 0], [0, Math.PI / 2, 0]);
  m(new THREE.TorusGeometry(0.35, 0.05, 10, 28).rotateY(Math.PI / 2), jaune, [-7.8, 1.1, 0]);
  for (let k = 0; k < 4; k++) m(new THREE.BoxGeometry(0.05, 0.05, 0.7), jaune, [-7.79, 1.1, 0], [k * Math.PI / 4, 0, 0]);
  const caisses = [];
  const xc = glb.wooden_crate_01;
  for (let i = 0; i < 12; i++) {
    let o;
    if (xc) { o = xc.clone(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), k = 0.5 / s.y; o.scale.multiplyScalar(k); const b2 = new THREE.Box3().setFromObject(o); o.position.y -= b2.min.y; const w = new THREE.Group(); w.add(o); o = w; }
    else o = new THREE.Mesh(fin(new THREE.BoxGeometry(0.5, 0.5, 0.5)), bois);
    const col2 = i % 3, ran = Math.floor(i / 3) % 2, et = Math.floor(i / 6);
    o.position.set(-6.9 + col2 * 0.56, et * 0.52, (ran ? 1 : -1) * (1.35 - 0) + (ran ? -0.05 : 0.05)); o.rotation.y = (i * 0.37) % 0.3;
    o.visible = false; g.add(o); caisses.push(o);
  }
  obstacles.push([-7.3, -5.3, 1.0, 2], [-7.3, -5.3, -2, -1.0]);
  stations.push({ id: "soute", p: [-5.0, 0], txt: "Inspecter la soute" });
  // établi (contre le panneau électrique) et sas de sortie
  stations.push({ id: "etabli", p: [-3.8, 0.85], txt: "Établi : fabriquer" }); obstacles.push([-4.45, -3.15, 1.3, 2]);
  stations.push({ id: "sas", p: [-6.75, 0], txt: "Sortir nager par le sas" });
  { const plateau = new THREE.Mesh(fin(new THREE.BoxGeometry(1.3, 0.06, 0.55)), bois); plateau.position.set(-3.8, 0.92, 1.62); g.add(plateau);
    for (const dx of [-0.58, 0.58]) { const pied = new THREE.Mesh(fin(new THREE.BoxGeometry(0.06, 0.9, 0.5)), acier); pied.position.set(-3.8 + dx, 0.45, 1.62); g.add(pied); }
    const outil = new THREE.Mesh(fin(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8)), jaune); outil.rotation.z = Math.PI / 2; outil.position.set(-3.95, 0.98, 1.55); g.add(outil); }
  return { groupe: g, obstacles, stations, lampes, caisses, carteTex, carteCanvas: cv, ecrans };
}
