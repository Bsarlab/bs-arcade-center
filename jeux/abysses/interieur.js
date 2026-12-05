// =========================================================
// ABYSSES — l'intérieur du Nautile : coque, poste de pilotage,
// cuisine, couchettes, infirmerie, table des cartes, soute
// Coordonnées locales : x = longueur (avant en +x), y = 0 au sol, z = largeur
// =========================================================
import * as THREE from "three";
import { patch, avecAux } from "./rendu.js?v=10";
import * as T from "./tex.js?v=9";
import { aTaille } from "./creatures.js?v=9";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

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
  // coussin aux bords arrondis (extrusion biseautée), centré
  const coussin = (w, h, d, r) => { const sh = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; sh.moveTo(-x, -h / 2); sh.lineTo(x, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); sh.lineTo(w / 2, y); sh.quadraticCurveTo(w / 2, h / 2, x, h / 2); sh.lineTo(-x, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); sh.lineTo(-w / 2, -y); sh.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 4, curveSegments: 6 }); gg.translate(0, 0, -(d - r * 2) / 2); return gg; };
  const cuirC = phys({ color: col("#6a1f16"), roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.7, sheenColor: col("#ff9a7a") }, { cle: "intCuirC" });
  sm2(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 16), acier, [0, 0.24, 0]);
  sm2(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), noir, [0, 0.44, 0]);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; sm2(new THREE.BoxGeometry(0.34, 0.035, 0.05), acier, [Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17], [0, -a, 0]); sm2(new THREE.SphereGeometry(0.035, 10, 8), noir, [Math.cos(a) * 0.33, 0.035, Math.sin(a) * 0.33]); }
  sm2(coussin(0.62, 0.6, 0.13, 0.05), cuirC, [0.02, 0.53, 0], [Math.PI / 2, 0, 0]);
  sm2(coussin(0.58, 0.8, 0.12, 0.05), cuirC, [-0.3, 0.98, 0], [0, Math.PI / 2, 0.14]);
  sm2(coussin(0.36, 0.2, 0.1, 0.04), cuirC, [-0.36, 1.48, 0], [0, Math.PI / 2, 0.14]);
  for (const z of [-0.33, 0.33]) { sm2(coussin(0.42, 0.07, 0.08, 0.03), noir, [0.02, 0.76, z], [Math.PI / 2, 0, 0]); sm2(new THREE.BoxGeometry(0.04, 0.2, 0.04), acier, [-0.06, 0.65, z]); }
  for (let k = 0; k < 3; k++) sm2(new THREE.BoxGeometry(0.012, 0.7, 0.5), noir, [-0.235 + k * 0.001, 0.98, 0], [0, 0, 0.14]);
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

  // ================= AMBIANCE : capitonnage, écrans vivants, lumière de l'océan =================
  // capitonnage matelassé entre les couples, là où il n'y a ni hublot ni meuble haut
  {
    const q = T.peindre(256, 256, (u, v) => { const a = Math.abs(((u * 4 + v * 4) % 1) - 0.5), b = Math.abs(((u * 4 - v * 4 + 8) % 1) - 0.5), h = Math.min(a, b); const bombe = Math.min(1, h * 5); const bouton = Math.hypot(((u * 4 + 0.5) % 1) - 0.5, ((v * 4 + 0.5) % 1) - 0.5) < 0.06 ? 0 : 1; return [255, 255, 255, 255, bombe * 0.9 * bouton]; });
    const nq = T.texture(T.normale(q.hauteur, 256, 256, 6), false, true); nq.repeat.set(1.5, 1.2);
    const capi = phys({ color: col("#1d4a52"), roughness: 0.62, sheen: 0.8, sheenColor: col("#7fd8e0"), normalMap: nq, normalScale: new THREE.Vector2(1.2, 1.2), side: THREE.BackSide }, { cle: "intCapi" });
    const libre = (x, s) => !(s > 0 && (Math.abs(x + 2.6) < 0.8 || Math.abs(x - 3.4) < 0.8 || (x > 1.2 && x < 3.8) || x < -5)) && !(s < 0 && (Math.abs(x - 1.2) < 0.8 || Math.abs(x + 4.6) < 0.8 || (x > 0.5 && x < 4.3) || (x > -4.3 && x < -3) || x < -5));
    for (let x0 = -7.2; x0 < 4.4; x0 += 1.6) {
      const xc = x0 + 0.8;
      for (const s of [1, -1]) {
        if (!libre(xc, s)) continue;
        const t0 = s > 0 ? Math.PI * 0.08 : Math.PI * 1.08, geo = new THREE.CylinderGeometry(RAYON - 0.07, RAYON - 0.07, 1.42, 18, 1, true, t0, Math.PI * 0.34).rotateZ(Math.PI / 2).translate(xc, AXE_Y, 0);
        m(geo, capi, [0, 0, 0], [0, 0, 0], false);
      }
    }
  }
  // bande de guidage lumineuse au sol (pulsation qui court vers l'avant)
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(LONG - 1.2, 0.05).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0.25, 1.6, 1.8) } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uT; uniform vec3 uC; varying vec2 vU; void main(){ float p = pow(clamp(.5 + .5 * sin(vU.x * 60. - uT * 4.), 0., 1.), 6.); float bord = smoothstep(0., .35, vU.y) * smoothstep(1., .65, vU.y); gl_FragColor = vec4(uC * (0.18 + p * .9) * bord, 1.); }" }));
  for (const z of [-1.2, 1.2]) { const gg = guide.clone(); gg.position.set(0, 0.03, z); g.add(gg); }
  // écrans vivants : sonar et télémétrie dessinés en direct
  const toileE = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, x: c.getContext("2d"), t }; };
  const sonar = toileE(256, 160), tele = toileE(256, 160);
  ecrans.forEach((e, i) => { const t = i % 3 === 0 ? sonar.t : tele.t; e.material.map = t; e.material.emissiveMap = t; e.material.needsUpdate = true; });
  const blips = Array.from({ length: 7 }, () => ({ a: Math.random() * 6.28, r: 0.25 + Math.random() * 0.7, vie: 0 }));
  const histo = new Array(64).fill(0);
  const dessinerEcrans = (t, e) => {
    const S2 = sonar.x, w = 256, h = 160, cx = 80, cy = 80, R0 = 70;
    S2.fillStyle = "rgba(2,14,20,0.22)"; S2.fillRect(0, 0, w, h);
    S2.strokeStyle = "rgba(95,247,255,.25)"; S2.lineWidth = 1; for (const r of [0.33, 0.66, 1]) { S2.beginPath(); S2.arc(cx, cy, R0 * r, 0, 6.29); S2.stroke(); }
    S2.beginPath(); S2.moveTo(cx - R0, cy); S2.lineTo(cx + R0, cy); S2.moveTo(cx, cy - R0); S2.lineTo(cx, cy + R0); S2.stroke();
    const a = (t * 1.6) % (Math.PI * 2); S2.strokeStyle = "#7dffb0"; S2.lineWidth = 2.5; S2.beginPath(); S2.moveTo(cx, cy); S2.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); S2.stroke();
    for (const b of blips) { const d = Math.abs(((a - b.a + 6.283) % 6.283)); if (d < 0.08) b.vie = 1; if (b.vie > 0) { S2.fillStyle = `rgba(125,255,176,${b.vie})`; S2.beginPath(); S2.arc(cx + Math.cos(b.a) * R0 * b.r, cy + Math.sin(b.a) * R0 * b.r, 3.2, 0, 6.29); S2.fill(); b.vie -= 0.025; } if (Math.random() < 0.002) { b.a = Math.random() * 6.28; b.r = 0.2 + Math.random() * 0.75; } }
    S2.fillStyle = "#05141c"; S2.fillRect(160, 0, 96, h); S2.fillStyle = "#5ff7ff"; S2.font = "600 13px Sora, monospace"; S2.fillText("SONAR", 172, 24); S2.fillStyle = "#7dffb0"; S2.fillText(`${Math.round((t * 7) % 360)}°`, 172, 46); S2.fillStyle = "#ffcf4a"; S2.fillText(`${e.cibles} éch.`, 172, 68);
    sonar.t.needsUpdate = true;
    const X = tele.x; X.fillStyle = "#031018"; X.fillRect(0, 0, w, h);
    histo.push(e.prof); histo.shift(); const mx = Math.max(50, ...histo);
    X.strokeStyle = "rgba(95,247,255,.18)"; for (let y = 20; y < 110; y += 22) { X.beginPath(); X.moveTo(8, y); X.lineTo(150, y); X.stroke(); }
    X.strokeStyle = "#3ff7ff"; X.lineWidth = 2; X.beginPath(); histo.forEach((v, i) => X.lineTo(8 + i * 2.25, 20 + (v / mx) * 88)); X.stroke();
    const barre = (y, nom, v, c) => { X.fillStyle = "rgba(255,255,255,.08)"; X.fillRect(160, y, 86, 8); X.fillStyle = c; X.fillRect(160, y, 86 * Math.max(0, Math.min(1, v)), 8); X.fillStyle = "#cfe9ee"; X.font = "600 10px monospace"; X.fillText(nom, 160, y - 3); };
    X.fillStyle = e.alerte ? "#ff5a4a" : "#ffcf4a"; X.font = "700 19px Sora, monospace"; X.fillText(`${Math.round(e.prof)} m`, 158, 30);
    barre(54, "BATTERIE", e.bat, e.bat < 0.2 ? "#ff5a4a" : "#7dffb0"); barre(84, "COQUE", e.coque, e.coque < 0.35 ? "#ff5a4a" : "#5ff7ff"); barre(114, "O2 CABINE", 0.97 + Math.sin(t * 0.3) * 0.02, "#9fd8ff");
    X.fillStyle = "#5ff7ff"; X.font = "600 11px monospace"; X.fillText(`T° EAU ${e.temp.toFixed(1)} °C`, 8, 140); X.fillText(`CAP ${Math.round(e.cap)}°`, 8, 154);
    if (e.alerte && Math.sin(t * 8) > 0) { X.strokeStyle = "#ff3a2a"; X.lineWidth = 4; X.strokeRect(2, 2, w - 4, h - 4); }
    tele.t.needsUpdate = true;
  };
  // manomètres : aiguilles qui vivent
  const aiguilles = [];
  for (const [x, sd] of [[-5.5, -1], [-3.1, 1], [0.6, -1], [4.6, 1], [-0.8, 1]]) {
    const z = sd * 1.95 - sd * 0.02, ry = sd > 0 ? Math.PI : 0;
    const a0 = new THREE.Group(); a0.position.set(x + Math.sin(ry) * 0.03, 1.75, z + Math.cos(ry) * 0.03); a0.rotation.y = ry; g.add(a0);
    const ai = new THREE.Mesh(fin(new THREE.BoxGeometry(0.006, 0.062, 0.004).translate(0, 0.026, 0)), ledRouge); a0.add(ai); aiguilles.push({ ai, base: Math.random() * 2 - 1, ph: Math.random() * 9 });
  }
  // lumière de l'océan : faisceaux des hublots et caustiques au sol
  const matRayon = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uC: { value: new THREE.Color(0.25, 0.75, 1) } },
    vertexShader: "varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uT, uF; uniform vec3 uC; varying vec2 vU; varying vec3 vP; void main(){ float y = clamp(vU.y, 0., 1.); float l = smoothstep(0., .25, y) * pow(y + 1e-4, .6); float bord = 1. - abs(vU.x - .5) * 2.; float n = .65 + .35 * sin(vP.y * 7. + uT * 1.3 + vU.x * 9.) * sin(vU.x * 13. - uT * .8); gl_FragColor = vec4(uC * l * bord * bord * n * .16 * uF, 1.); }" });
  const matCaus = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uF: { value: 1 }, uC: { value: new THREE.Color(0.35, 0.85, 1) } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float uT, uF; uniform vec3 uC; varying vec2 vU;
      float c(vec2 p){ float t = uT * .5; vec2 q = p; float v = 0.; for (int n = 0; n < 3; n++) { q += vec2(sin(q.y * 1.3 + t), cos(q.x * 1.1 - t * 1.2)) * .6; v += abs(sin(q.x + q.y)); } return pow(max(1. - clamp(v / 3., 0., 1.), 0.), 5.); }
      void main(){ float d = 1. - smoothstep(.25, .5, length(vU - .5)); gl_FragColor = vec4(uC * c(vU * 9.) * d * .55 * uF, 1.); }` });
  const rayons = [], caus = [];
  for (const [x, sd] of [[-2.6, 1], [1.2, -1], [-4.6, -1], [3.4, 1]]) {
    const L = 2.4, geo = new THREE.CylinderGeometry(0.34, 0.7, L, 20, 1, true).translate(0, -L / 2, 0); // uv.y = 1 en haut (au hublot)
    const r = new THREE.Mesh(geo, matRayon); r.position.set(x, 1.65, sd * 1.98); r.rotation.x = sd * 1.0; r.renderOrder = 5; g.add(r); rayons.push(r);
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), matCaus); cp.position.set(x, 0.035, sd * 0.95); cp.renderOrder = 4; g.add(cp); caus.push(cp);
  }
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 3.2, 28, 1, true).translate(0, -1.6, 0), matRayon); r.position.set(7.85, 1.35, 0); r.rotation.z = Math.PI / 2 + 0.25; r.renderOrder = 5; g.add(r); rayons.push(r);
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), matCaus); cp.position.set(6.0, 0.035, 0); g.add(cp); caus.push(cp); }
  // poussière en suspension dans la lumière
  const NP = 260, pp = new Float32Array(NP * 3), pr = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * (LONG - 1); pp[i * 3 + 1] = 0.2 + Math.random() * 2.6; pp[i * 3 + 2] = (Math.random() - 0.5) * 3.4; pr[i] = Math.random(); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(pp, 3)); gp.setAttribute("aR", new THREE.BufferAttribute(pr, 1));
  const poussiere = new THREE.Points(gp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 600 } },
    vertexShader: "attribute float aR; uniform float uT, uPx; varying float vA; void main(){ vec3 p = position; p.x += sin(uT * .13 + aR * 40.) * .25; p.y += sin(uT * .21 + aR * 23.) * .18; p.z += cos(uT * .17 + aR * 31.) * .2; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (.008 + aR * .01) / -mv.z; vA = .35 + .65 * (.5 + .5 * sin(uT * 1.7 + aR * 60.)); }",
    fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .93, .8) * smoothstep(.5, 0., d) * vA * .5, 1.); }" }));
  poussiere.frustumCulled = false; g.add(poussiere);
  // vapeur au-dessus de la marmite
  const NV = 26, vp = new Float32Array(NV * 3), vr = new Float32Array(NV); for (let i = 0; i < NV; i++) { vr[i] = Math.random(); }
  const gv = new THREE.BufferGeometry(); gv.setAttribute("position", new THREE.BufferAttribute(vp, 3)); gv.setAttribute("aR", new THREE.BufferAttribute(vr, 1));
  const vapeur = new THREE.Points(gv, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 600 } },
    vertexShader: "attribute float aR; uniform float uT, uPx; varying float vA; void main(){ float k = fract(uT * .25 + aR); vec3 p = vec3(2.6 + sin(aR * 30. + uT) * .06 * k, 1.05 + k * .9, -1.62 + cos(aR * 20. + uT) * .06 * k); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (.06 + k * .16) / -mv.z; vA = sin(k * 3.1416) * .22; }",
    fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.92, .95, 1.), smoothstep(.5, .05, d) * vA); }" }));
  vapeur.frustumCulled = false; g.add(vapeur);
  // anneau lumineux sous la station la plus proche
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uT; varying vec2 vU; void main(){ float a = atan(vU.y - .5, vU.x - .5); float d = .55 + .45 * sin(a * 6. - uT * 3.); gl_FragColor = vec4(vec3(.3, 1.4, 1.5) * d * .8, 1.); }" }));
  anneau.position.y = 0.04; anneau.visible = false; g.add(anneau);

  // ================= OPTIMISATION : fusion des pièces fixes par matière =================
  const fusionner = (g) => {
    g.updateMatrixWorld(true);
    const par = new Map(), retirer = [];
    for (const o of g.children) {
      if (!o.isMesh || o.isPoints || o.isInstancedMesh || Array.isArray(o.material) || o.material.isShaderMaterial || o.userData.garder) continue;
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      const n = geo.attributes.position.count;
      for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv", "aux"].includes(k)) geo.deleteAttribute(k);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!geo.attributes.aux) geo.setAttribute("aux", new THREE.BufferAttribute(new Float32Array(n), 1));
      geo.applyMatrix4(o.matrix);
      if (!par.has(o.material)) par.set(o.material, { geos: [], ombre: false });
      const e = par.get(o.material); e.geos.push(geo); e.ombre = e.ombre || o.castShadow; retirer.push(o);
    }
    for (const o of retirer) g.remove(o);
    for (const [mat, e] of par) { const mg = mergeGeometries(e.geos, false); e.geos.forEach((x) => x.dispose()); if (!mg) continue; const mm = new THREE.Mesh(mg, mat); mm.castShadow = e.ombre; mm.receiveShadow = true; g.add(mm); }
  };
  fusionner(siege); fusionner(g);

  // animation de l'intérieur (appelée à chaque image quand on est à bord)
  let dernierEcran = 0;
  const maj = (t, e) => {
    guide.material.uniforms.uT.value = t; matRayon.uniforms.uT.value = t; matCaus.uniforms.uT.value = t;
    poussiere.material.uniforms.uT.value = t; vapeur.material.uniforms.uT.value = t; anneau.material.uniforms.uT.value = t;
    poussiere.material.uniforms.uPx.value = vapeur.material.uniforms.uPx.value = e.px;
    const jour = Math.max(0.08, Math.min(1, 1 - e.prof / 900));
    matRayon.uniforms.uF.value = jour * (e.alerte ? 0.6 : 1); matCaus.uniforms.uF.value = jour;
    guide.material.uniforms.uC.value.setRGB(...(e.alerte ? [1.8, 0.2, 0.15] : [0.25, 1.6, 1.8]));
    for (const a of aiguilles) a.ai.rotation.z = -(a.base + Math.sin(t * 0.7 + a.ph) * 0.15 + (Math.random() - 0.5) * 0.03 + (e.alerte ? Math.sin(t * 9 + a.ph) * 0.4 : 0));
    if (e.proche) { anneau.visible = true; anneau.position.x = e.proche[0]; anneau.position.z = e.proche[1]; const k = 1 + Math.sin(t * 4) * 0.06; anneau.scale.set(k, 1, k); } else anneau.visible = false;
    if (t - dernierEcran > 0.08) { dernierEcran = t; dessinerEcrans(t, e); }
  };
  return { groupe: g, obstacles, stations, lampes, caisses, carteTex, carteCanvas: cv, ecrans, maj };
}
