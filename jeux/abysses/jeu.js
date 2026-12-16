// =========================================================
// ABYSSES — le jeu (three.js) : plongée, atelier, carnet,
// sanctuaires cachés, missions annexes, choix et fins multiples,
// sauvegardes, tutoriel, cinématiques
// =========================================================
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { U, patch, creerRendu, creerFond, creerOcean, creerRelief, creerNeige, creerSprites, cone, materiauFaisceau, creerRayons, environnement } from "./rendu.js?v=10";
import * as F from "./formes.js?v=11";
import * as T from "./tex.js?v=9";
import * as C from "./creatures.js?v=9";
import { construireInterieur } from "./interieur.js?v=9";
import * as SV from "./survie.js?v=10";
import * as NG from "./nage.js?v=10";
import { creerEau, uOndes, GLSL_ONDES } from "./eau.js?v=9";

const AB = window.AB, { V, Q, lisse } = AB;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const frame = () => new Promise((r) => requestAnimationFrame(r));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tactile = matchMedia("(pointer: coarse)").matches;
if (tactile) document.body.classList.add("tactile");
const fmt = (n) => Math.round(n).toLocaleString(window.BS_LOCALE || "fr-FR");
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const q4 = (q) => new THREE.Quaternion(q[0], q[1], q[2], q[3]);

/* =========================================================
   SAUVEGARDES : 3 emplacements + méta (synchronisés par le site)
   ========================================================= */
const CLE_META = "abysses-v2-meta", CLE_SLOT = (n) => "abysses-v2-slot-" + n;
const lireJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ecrireJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let META = lireJ(CLE_META, { dernier: 0, fins: {} });
META.fins = META.fins || {};
META.reg = Object.assign({ qualite: "auto", son: 1, musique: 1, inverse: 0 }, META.reg || {});
const sauverMeta = () => ecrireJ(CLE_META, META);
const NOUVELLE = () => ({ v: 2, credits: 0, donnees: 0, niv: { coque: 0, batterie: 0, moteur: 0, projecteurs: 0, sonar: 0, soute: 0 }, rech: {}, carnet: {}, pris: {}, obj: 0, glyphes: {}, eveil: 0, fin: null, intro: false, tuto: 0, zonesVues: {}, flags: {}, stats: { plongees: 0, profMax: 0, gains: 0, vendus: 0, temps: 0 }, perso: "femme", vie: 100, faim: 100, endu: 100, vivres: { rations: 4, trousses: 1 }, spot: "recif", sanct: {}, fragments: {}, bonus: {}, choix: {}, collectes: {}, plongee: null, creeLe: Date.now(), majLe: Date.now() });
function completer(d) { const b = NOUVELLE(); for (const k in b) if (d[k] !== undefined) b[k] = typeof b[k] === "object" && b[k] !== null && !Array.isArray(b[k]) ? Object.assign(b[k], d[k]) : d[k]; return b; }
(() => { const v1 = lireJ("abysses-v1", null); if (v1 && !localStorage.getItem(CLE_SLOT(1))) { const s = completer(v1); s.v = 2; s.fin = null; s.tuto = 99; ecrireJ(CLE_SLOT(1), s); META.dernier = 1; sauverMeta(); } })();
let S = null, SLOT = 0;
const slotLire = (n) => { const d = lireJ(CLE_SLOT(n), null); return d ? completer(d) : null; };
function sauver(silencieux) {
  if (!S || !SLOT) return;
  S.majLe = Date.now();
  if (mode === "plongee" || mode === "interieur" || mode === "nage") S.plongee = { pos: sm.pos.slice(), lacet: sm.lacet, batterie: sm.batterie, coque: sm.coque, soute: sm.soute.slice(), lum: sm.lum, int: mode === "interieur" ? Object.assign({}, INT.perso) : mode === "nage" ? { x: -6.6, z: 0, lacet: 0 } : null }; else if (mode === "base") S.plongee = null;
  ecrireJ(CLE_SLOT(SLOT), S); META.dernier = SLOT; sauverMeta();
  if (!silencieux) toast("Partie sauvegardée", "vert");
}
const etape = () => (S && S.rech.nautile3 ? 3 : S && S.rech.nautile2 ? 2 : 1);
const niv = (k) => AB.AMELIO[k].niv[S.niv[k]];
const capBatterie = () => niv("batterie") * (S.bonus.batterie ? 1.15 : 1);

/* =========================================================
   INITIALISATION
   ========================================================= */
const canvas = $("#c");
let R, fond, ocean, sol, neige, sprites, rayons, faisceaux = [], faisceauScan, EAU = null;
const SUBS = {}; let SUB = null, PILOTE = null, NAVIRE = null;
const GLB = {}, CAT = {};
const DECOR_MESH = [], DECOR_PAR_TYPE = {};
let COUTEAU = null;
const sansCouteau = () => !!S && SV.qte(S, "couteau") <= 0;
const FAUNE = {};
let GARDIENNE = null;
const TRESORS3D = new Map();
const MISSION3D = new Map();
let qualite = "haute";
let PILOTE_H = 1, PERSOS = {}, MEUBLES = {}, INT = null, rtHub = null, hubPret = false, compteurHub = 0;
const PILOTES = {}, PERSO_INT = {}, EQUIP_EXT = {}, EQUIP_INT = {};
const INT0 = [0, 600, -4200];
const nomPerso = () => (S && S.perso === "homme" ? "Taro" : "Nori");
const persoExt = () => PILOTES[(S && S.perso) || "femme"];
const persoInt = () => PERSO_INT[(S && S.perso) || "femme"];

function progression(p, t) { $("#progCharg").style.width = p + "%"; if (t) $("#txtCharg").textContent = t; }
async function initialiser() {
  qualite = META.reg.qualite === "auto" ? (tactile ? "moyenne" : "haute") : META.reg.qualite;
  progression(4, "Préparation du moteur…"); await frame();
  R = creerRendu(canvas, qualite);
  fond = creerFond(R.scene); ocean = creerOcean(R.scene, { uOndes, GLSL_ONDES }); EAU = creerEau(R.scene);
  progression(10, "Sculpture des fonds marins…"); await frame();
  AB.construireRelief();
  sol = await creerRelief(R.scene, "abysses/assets/textures");
  U.uSources.value.forEach((v, i) => v.set(AB.SOURCES[i][0], 0, AB.SOURCES[i][1]));
  progression(25, "Chargement des modèles scannés…"); await frame();
  await chargerGLB();
  progression(55, "Croissance des coraux et naissance des créatures…"); await frame();
  Object.assign(CAT, F.creerCatalogue());
  await C.chargerFaune(loader, CAT.K, (k) => progression(55 + k * 6));
  PERSOS = await C.chargerPersos(loader); MEUBLES = await C.chargerMeubles(loader);
  for (const k of ["femme", "homme"]) NG.ajouterClipsNage(PERSOS[k]);
  AB.construirePlacements(); AB.creerCreatures();
  progression(70, "Installation des décors…"); await frame();
  construireDecors();
  construireFaune();
  construireSanctuaires();
  progression(82, "Assemblage du Nautile…"); await frame();
  NAVIRE = F.navire(); R.scene.add(NAVIRE);
  { const ref = F.pilote(), bb = new THREE.Box3().setFromObject(ref), hP = bb.max.y - bb.min.y; PILOTE_H = hP;
    for (const k of ["femme", "homme"]) {
      const e = C.instancePerso(PERSOS[k], hP); e.obj.children[0].rotation.y = Math.PI / 2; e.obj.children[0].position.y += bb.min.y; e.obj.visible = false; R.scene.add(e.obj); PILOTES[k] = e;
      const i = C.instancePerso(PERSOS[k], 1.75); i.obj.children[0].rotation.y = Math.PI / 2; PERSO_INT[k] = i; i.lacet = 0;
      EQUIP_EXT[k] = NG.equiper(e, PERSOS[k]); EQUIP_INT[k] = NG.equiper(i, PERSOS[k]);
    } }
  PILOTE = PILOTES.femme.obj;
  rtHub = new THREE.WebGLRenderTarget(384, 384, { type: THREE.HalfFloatType });
  INT = construireInterieur({ meubles: MEUBLES, glb: GLB, chargerTex, hublot: rtHub.texture });
  INT.groupe.position.set(...INT0); R.scene.add(INT.groupe);
  for (const k of ["femme", "homme"]) { PERSO_INT[k].obj.visible = false; INT.groupe.add(PERSO_INT[k].obj); }
  INT.lumieres = INT.lampes.filter((_, i) => i !== 2).map((p) => { const l = new THREE.PointLight(0xffd8a8, 0, 9, 1.6); l.position.set(...p); INT.groupe.add(l); return l; });
  { const l = new THREE.PointLight(0x7fe8ff, 0, 6, 1.6); l.position.set(6.6, 1.6, 0); INT.groupe.add(l); INT.lumieres.push(l); }
  INT.perso = { x: 3, z: 0, lacet: 0 }; INT.proche = null; INT.court = false;
  COUTEAU = F.couteauSol(); COUTEAU.groupe.position.set(-5.55, 0.005, 0.95); COUTEAU.groupe.rotation.y = 0.7; COUTEAU.groupe.visible = false; INT.groupe.add(COUTEAU.groupe);
  INT.stations.push({ id: "couteau", p: [-5.55, 0.95], txt: "Ramasser le couteau de plongée" });
  neige = creerNeige(R.scene, qualite === "basse" ? 1200 : 2600);
  sprites = creerSprites(R.scene, 1400);
  rayons = creerRayons(R.scene);
  const gc = cone(), mf = materiauFaisceau();
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(gc, mf); m.frustumCulled = false; m.renderOrder = 6; R.scene.add(m); faisceaux.push(m); }
  faisceauScan = new THREE.Mesh(gc, materiauFaisceau()); faisceauScan.frustumCulled = false; faisceauScan.renderOrder = 7; faisceauScan.material.uniforms.uCoul.value.set(0.3, 1.6, 0.9); R.scene.add(faisceauScan);
  preparerAmbiance([0, 10, 0]);
  R.scene.environment = environnement(R.renderer);
  afficherSousMarin(1);
  progression(90, "Portraits du carnet…"); await frame();
  await faireVignettes();
  progression(100, "Prêt"); await attendre(200);
  setTimeout(prechauffer, 1200);
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const LISTE_GLB = ["rock_07", "rock_09", "moon_rock_01", "moon_rock_03", "moon_rock_05", "namaqualand_boulder_02", "bronze_ray_statue", "bronze_shark_statue", "bronze_whale_statue", "cannon_01", "wooden_crate_01", "dutch_ship_large_01", "antique_ceramic_vase_01", "ceramic_vase_02", "brass_vase_01", "lambis_shell", "seadogs_compass", "treasure_chest", "marble_bust_01"];
async function chargerGLB() {
  let fait = 0;
  await Promise.all(LISTE_GLB.map(async (n) => {
    const g = await loader.loadAsync("abysses/assets/modeles/" + n + ".glb");
    const skins = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) skins.push(o); });
    for (const o of skins) { const m = new THREE.Mesh(o.geometry, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); o.parent.remove(o); }
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const mats = Array.isArray(o.material) ? o.material : [o.material]; mats.forEach((m) => { if (!m.userData.u) patch(m, { cle: "glb" + (n === "dutch_ship_large_01" ? "epave" : ""), extraF: n === "dutch_ship_large_01" ? epaveF : null }); }); } });
    GLB[n] = g.scene; fait++; progression(25 + (fait / LISTE_GLB.length) * 28);
  }));
}
const epaveF = (fs) => fs.replace("#include <map_fragment>", `#include <map_fragment>
  { vec3 nW = inverseTransformDirection(normalize(vNormal), viewMatrix); float n = fbmE(vPosMonde.xz * .9 + vPosMonde.y * .5);
    diffuseColor.rgb *= 0.55;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .2, .1) * (.6 + n * .8), smoothstep(.15, .8, nW.y) * smoothstep(.3, .6, n));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .38, .32), smoothstep(.72, .9, fbmE(vPosMonde.xz * 3.)) * .5); }`);
function extraire(n, modeN) {
  const sc = GLB[n].clone(true); sc.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sc), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const meshes = []; sc.traverse((o) => { if (o.isMesh) meshes.push(o); });
  let k = 1, dy = -box.min.y;
  if (modeN === "roche") { const r = s.length() / 2; k = 1 / r; dy = -box.min.y - s.y * 0.18; }
  else if (modeN === "socle") { k = 1 / s.y; }
  const M = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, dy, -c.z));
  if (meshes.length === 1 && !Array.isArray(meshes[0].material)) { const g = meshes[0].geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, meshes[0].matrixWorld)); g.setAttribute("aux", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return { geo: g, mats: meshes[0].material }; }
  const grp = new THREE.Group(); sc.applyMatrix4(M); grp.add(sc); return { groupe: grp };
}

/* =========================================================
   DÉCORS INSTANCIÉS
   ========================================================= */
const MODE_GLB = { rock_07: "roche", rock_09: "roche", moon_rock_01: "roche", moon_rock_03: "roche", moon_rock_05: "roche", namaqualand_boulder_02: "roche", bronze_ray_statue: "socle", bronze_shark_statue: "socle", bronze_whale_statue: "socle", cannon_01: "objet", wooden_crate_01: "objet" };
const TEINTE_ROCHE = (z) => (z < 300 ? [1, 0.95, 0.88] : z < 700 ? [0.75, 0.78, 0.7] : z < 1160 ? [0.62, 0.62, 0.66] : z < 1790 ? [0.3, 0.28, 0.3] : [0.55, 0.6, 0.62]);
let matCheminee;
const texCache = {};
function chargerTex(n, srgb = true) { if (texCache[n]) return texCache[n]; const t = new THREE.TextureLoader().load("abysses/assets/textures/" + n + ".jpg"); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (texCache[n] = t); }
function construireDecors() {
  const dr = { map: chargerTex("dark_rock_d"), normalMap: chargerTex("dark_rock_n", false), roughnessMap: chargerTex("dark_rock_r", false) };
  matCheminee = F.phys({ ...dr, roughness: 1, emissive: new THREE.Color("#ff5a10"), emissiveIntensity: 1 }, { cle: "cheminee", extraVD: "varying float vUvH;", extraV: "vUvH = uv.y;", extraF: (fs) => fs.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
    { vec3 nW = inverseTransformDirection(normalize(vNormal), viewMatrix);
      float fis = smoothstep(.82, .97, bruitE(vec2(atan(nW.z, nW.x) * 3., vPosMonde.y * 1.4))) * smoothstep(.3, .9, vUvH);
      totalEmissiveRadiance = vec3(1., .32, .06) * (fis * 2.5 + smoothstep(.86, 1., vUvH) * 3.5); }`).replace("void main() {", "varying float vUvH;\nvoid main() {") });
  for (const [type, liste] of Object.entries(AB.PLACEMENTS)) {
    let geo, mats, groupe = null;
    if (type === "epave") { construireEpave(liste[0]); continue; }
    if (CAT.D[type]) { geo = CAT.D[type].geo; mats = type === "cheminee" ? matCheminee : CAT.D[type].mats; }
    else if (GLB[type]) { const x = extraire(type, MODE_GLB[type] || "objet"); if (x.groupe) groupe = x.groupe; else { geo = x.geo; mats = x.mats; } }
    else continue;
    if (groupe) { for (const it of liste) { const o = groupe.clone(true); o.position.set(...it.p); o.quaternion.copy(q4(it.q)); o.scale.setScalar(it.e); R.scene.add(o); } continue; }
    const TR = 140, chunks = new Map();
    liste.forEach((it) => { const k = Math.floor(it.p[2] / TR); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(it); });
    const roche = MODE_GLB[type] === "roche", ombre = !["posidonie", "anemone", "crinoide", "plume", "lys", "riftia"].includes(type);
    const entree = { type, chunks: [] };
    for (const [k, l] of chunks) {
      const m = new THREE.InstancedMesh(geo, mats, l.length);
      const mat = new THREE.Matrix4(), col = new THREE.Color();
      l.forEach((it, i) => { mat.compose(v3(it.p), q4(it.q), new THREE.Vector3(it.e, it.e, it.e)); m.setMatrixAt(i, mat); if (roche) { const t = TEINTE_ROCHE(it.p[2]); col.setRGB(t[0] * it.t[0], t[1] * it.t[1], t[2] * it.t[2]); } else col.setRGB(it.t[0], it.t[1], it.t[2]); m.setColorAt(i, col); });
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere(); m.castShadow = ombre; m.receiveShadow = true;
      R.scene.add(m); entree.chunks.push({ mesh: m, z0: k * TR, z1: (k + 1) * TR, l });
    }
    DECOR_MESH.push(entree); DECOR_PAR_TYPE[type] = entree;
  }
}
let EPAVE3D;
function construireEpave(it) {
  const g = GLB.dutch_ship_large_01.clone(true);
  g.traverse((o) => { if (o.isMesh && /sail/i.test(((o.material && o.material.name) || "") + o.name)) o.visible = false; });
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); g.position.set(-c.x, -box.min.y, -c.z); w.add(g);
  w.position.set(...it.p); w.rotation.set(0.32, 0.4, 0.12); w.scale.setScalar(0.75);
  R.scene.add(w); EPAVE3D = w; w.updateMatrixWorld(true);
}
function construireFaune() {
  const parEsp = {};
  for (const c of AB.FAUNE) (parEsp[c.esp] = parEsp[c.esp] || []).push(c);
  for (const [esp, l] of Object.entries(parEsp)) {
    const K = CAT.K[esp]; if (!K) continue;
    const g = K.geo.clone(); const ph = new Float32Array(l.length); l.forEach((c, i) => (ph[i] = c.ph));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(ph, 1));
    const m = new THREE.InstancedMesh(g, K.mats, l.length); m.frustumCulled = false; m.castShadow = ["tortue", "manta", "requin", "calmar", "merou"].includes(esp); m.receiveShadow = true;
    m.userData = { l }; m.count = 0; R.scene.add(m); FAUNE[esp] = m;
  }
  const g = CAT.K.gardienne;
  GARDIENNE = new THREE.Mesh(g.geo, g.mats); GARDIENNE.visible = false; GARDIENNE.frustumCulled = false; R.scene.add(GARDIENNE);
}
const MAT = new THREE.Matrix4(), QT = new THREE.Quaternion(), VT = new THREE.Vector3(), ET = new THREE.Vector3();
function majFaune(portee, zc) {
  for (const m of Object.values(FAUNE)) {
    const l = m.userData.l, ph = m.geometry.attributes.aPhase; let n = 0;
    for (const c of l) { if (c.loin || c.cache > temps || Math.abs(c.p[2] - zc) > portee + 30) continue; MAT.compose(VT.set(c.p[0], c.p[1], c.p[2]), QT.set(c.q[0], c.q[1], c.q[2], c.q[3]), ET.setScalar(c.e)); m.setMatrixAt(n, MAT); ph.array[n] = c.ph; n++; }
    m.count = n; m.instanceMatrix.needsUpdate = true; ph.needsUpdate = true;
  }
}
const SANCT3D = {};
function construireSanctuaires() {
  const pg = T.pierreGravee();
  const pierre = F.phys({ map: pg.map, normalMap: pg.normalMap, roughness: 0.85, emissive: new THREE.Color("#2be8ff"), emissiveMap: pg.emissiveMap, emissiveIntensity: 0.6 }, { cle: "sanct" });
  const bronze = (n, e) => { const x = extraire(n, "socle"); const o = x.groupe || new THREE.Mesh(x.geo, x.mats); o.scale.setScalar(e); o.traverse((c) => { if (c.isMesh) c.castShadow = true; }); return o; };
  for (const s of AB.SANCTUAIRES) {
    const g = new THREE.Group(), y = AB.sol(s.x, s.z); g.position.set(s.x, y, s.z);
    const m = (geo, mat, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    if (s.id === "tortues") { for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; m(F.fin(new THREE.BoxGeometry(1.4, 4.2, 0.6, 2, 4, 1)), pierre, [Math.cos(a) * 9, 1.6, Math.sin(a) * 9], [0.05, -a + Math.PI / 2, 0.04]); } const t = new THREE.Mesh(CAT.K.tortue.geo, CAT.K.tortue.mats); t.scale.setScalar(2.2); t.position.set(0, 0.6, 0); g.add(t); }
    if (s.id === "autel") { m(F.fin(new THREE.BoxGeometry(5, 1.4, 3, 3, 2, 2)), pierre, [0, 0.7, 0]); m(F.fin(new THREE.BoxGeometry(1.2, 2.4, 1.2)), pierre, [-1.8, 1.2, 0]); m(F.fin(new THREE.BoxGeometry(1.2, 2.4, 1.2)), pierre, [1.8, 1.2, 0]); const b = bronze("bronze_ray_statue", 2.4); b.position.set(0, 1.4, 0); g.add(b); }
    if (s.id === "echos") { const x = extraire("namaqualand_boulder_02", "roche"); for (let k = 0; k < 9; k++) { const a = Math.PI * (k / 8); const o = new THREE.Mesh(x.geo, x.mats); o.scale.setScalar(4 + (k % 3)); o.position.set(Math.cos(a) * 11, Math.sin(a) * 10, 0); o.rotation.set(k, k * 2, 0); o.castShadow = true; g.add(o); } }
    if (s.id === "jardin") { for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; const o = new THREE.Mesh(CAT.D.verre.geo, CAT.D.verre.mats); o.position.set(Math.cos(a) * 10, 0, Math.sin(a) * 10); o.scale.setScalar(1.6 + (k % 3) * 0.3); g.add(o); } const c = new THREE.Mesh(CAT.D.cristalB.geo, CAT.D.cristalB.mats); c.scale.setScalar(1.6); g.add(c); }
    if (s.id === "ancres") { const fer = F.phys({ color: 0x3a2a22, metalness: 0.8, roughness: 0.75 }, { cle: "ancre" }); for (let k = 0; k < 4; k++) { const a = new THREE.Group(); const tige = new THREE.Mesh(F.fin(new THREE.CylinderGeometry(0.18, 0.18, 6, 10)), fer); tige.position.y = 3; a.add(tige); const bras = new THREE.Mesh(F.fin(new THREE.TorusGeometry(1.8, 0.2, 8, 24, Math.PI)), fer); bras.rotation.z = Math.PI; bras.position.y = 1.4; a.add(bras); const anneau = new THREE.Mesh(F.fin(new THREE.TorusGeometry(0.5, 0.1, 8, 16)), fer); anneau.position.y = 6.3; a.add(anneau); a.position.set(-8 + k * 5, 0, (k % 2) * 4 - 2); a.rotation.set(0.5 + k * 0.3, k, 0.8); a.traverse((c) => { if (c.isMesh) c.castShadow = true; }); g.add(a); } }
    if (s.id === "temple") { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const o = new THREE.Mesh(CAT.D.colonne.geo, CAT.D.colonne.mats); o.position.set(Math.cos(a) * 12, 0, Math.sin(a) * 12); o.scale.setScalar(1.2); o.castShadow = true; g.add(o); } const ch = new THREE.Mesh(CAT.D.cheminee.geo, matCheminee); ch.scale.setScalar(0.8); g.add(ch); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; m(F.fin(F.latheY([[0, 0.5], [0.8, 0.6], [1.2, 1.4], [1.3, 1.5], [1.25, 0.05]], 24)), pierre, [Math.cos(a) * 6, 0, Math.sin(a) * 6]); } }
    if (s.id === "biblio") { for (let k = 0; k < 5; k++) { const a = Math.PI * (0.2 + k * 0.16); m(F.fin(new THREE.BoxGeometry(8, 9, 1.2, 4, 4, 1)), pierre, [Math.cos(a) * 12, 4.5, Math.sin(a) * 12], [0, -a + Math.PI / 2, 0]); } for (const [x, z] of s.mission.points) { const t = new THREE.Mesh(CAT.D.tablette.geo, CAT.D.tablette.mats); t.position.set(x - s.x, AB.sol(x, z) - y, z - s.z); t.scale.setScalar(2.4); g.add(t); } }
    R.scene.add(g); SANCT3D[s.id] = g;
  }
}

/* =========================================================
   AMBIANCE / LUMIÈRES
   ========================================================= */
const SOL_EAU = new THREE.Vector3(0.22, 1, 0.14).normalize(), SOL_AIR = new THREE.Vector3(0.62, 0.2, 0.42).normalize();
let AMBI = AB.ambiance(0, 0);
function preparerAmbiance(p, cib) {
  cib = cib || cam.cible;
  const air = p[1] > 0.15, m = AB.prof(p[1]);
  AMBI = AB.ambiance(m, S ? S.eveil : 0);
  U.uAir.value = air ? 1 : 0;
  U.uSigma.value.set(...AMBI.sigma); U.uInsH.value.set(...AMBI.insH); U.uInsB.value.set(...AMBI.insB);
  U.uCaus.value = air ? 0 : AMBI.caus;
  if (air) { U.uSolDir.value.copy(SOL_AIR); U.uSolCol.value.set(5.2, 3.4, 2.0); U.uSolColC.value.set(0, 0, 0); }
  else { U.uSolDir.value.copy(SOL_EAU); U.uSolCol.value.set(2.6 * AMBI.sol, 2.5 * AMBI.sol, 2.3 * AMBI.sol); U.uSolColC.value.set(1.6 * AMBI.sol, 1.7 * AMBI.sol, 1.6 * AMBI.sol); }
  const so = R.soleil;
  if (air) { so.color.setRGB(1, 0.78, 0.55); so.intensity = 3.2; R.hemi.color.setRGB(0.45, 0.55, 0.75); R.hemi.groundColor.setRGB(0.25, 0.2, 0.16); R.hemi.intensity = 1.2; R.scene.environmentIntensity = 0.9; }
  else {
    const at = AMBI.sigma.map((s) => Math.exp(-s * Math.max(0, -p[1]) * 0.5));
    so.color.setRGB(at[0], at[1], at[2]); so.intensity = 3.4 * AMBI.sol;
    R.hemi.color.setRGB(AMBI.insH[0] * 3 + 0.002, AMBI.insH[1] * 3 + 0.004, AMBI.insH[2] * 3 + 0.008); R.hemi.groundColor.setRGB(AMBI.insB[0] * 2, AMBI.insB[1] * 2, AMBI.insB[2] * 2 + 0.002); R.hemi.intensity = 1.6;
    R.scene.environmentIntensity = 0.15 * AMBI.sol + 0.02;
  }
  const dir = air ? SOL_AIR : SOL_EAU;
  so.position.set(cib[0] + dir.x * 120, cib[1] + dir.y * 120, cib[2] + dir.z * 120); so.target.position.set(cib[0], cib[1], cib[2]); so.target.updateMatrixWorld();
  R.renderer.toneMappingExposure = air ? 0.95 : AMBI.expo * 0.95;
  R.bloom.strength = air ? 0.25 : AMBI.bloom * 0.55; R.bloom.threshold = air ? 1.4 : 0.75;
  const gu = R.grade.uniforms; gu.uSat.value = air ? 1.08 : AMBI.sat; gu.uLift.value.set(...(air ? [0, 0, 0.01] : AMBI.lift)); gu.uGain.value.set(...(air ? [1.02, 1, 0.97] : AMBI.gain)); gu.uOndule.value = air ? 0 : 1; gu.uVign.value = air ? 0.35 : 0.55;
}

/* =========================================================
   ÉTAT DU JEU
   ========================================================= */
const SPOTS = [
  { id: "recif", nom: "Le Récif turquoise", x: 0, z: 30, y: -6, req: 0, c: "#3fd8e0" },
  { id: "kelp", nom: "Lisière de la forêt de kelp", x: -10, z: 315, y: -48, req: 220, c: "#b49a2a" },
  { id: "tombant", nom: "Le Grand Tombant", x: 0, z: 742, y: -180, req: 700, c: "#2a5fa8" },
  { id: "plaine", nom: "La Plaine abyssale", x: 0, z: 1185, y: -470, req: 1850, c: "#3a2a6a" },
  { id: "fosse", nom: "Le Bord de la fosse", x: 0, z: 1740, y: -690, req: 2700, c: "#0f3a4a" },
];
const sm = { pos: [0, -6, 30], vel: [0, 0, 0], lacet: 0, tang: 0, roul: 0, helice: 0, batterie: 1, coque: 1, soute: [], lum: true, uv: false, scanT: 0, cible: null, alerte: 0, grince: 0, choc: 0, sonarT: -99, immobile: 0 };
let mode = "chargement", enPause = false, temps = 0;
const cam = { pos: [0, 5, 60], cible: [0, 0, 0], fov: 62, lacetOff: 0, tangOff: 0.22, dist: 9 };
const navire = { pos: [23, 0, 30] };
let pilotePose = { surPont: true, salut: 0, lacet: 2.2 };
const gardienne = { actif: false, p: [0, -960, 2380], q: [0, 0, 0, 1], t: 0 };
let tresorsMonde = [];
function placerTresors() {
  for (const o of TRESORS3D.values()) R.scene.remove(o);
  TRESORS3D.clear(); tresorsMonde = [];
  const liste = AB.TRESORS.slice();
  const sa = AB.SANCTUAIRES.find((s) => s.id === "ancres"); if (S.sanct.ancres) liste.push(sa.mission.tresor);
  if (S.flags.coeurDonne) liste.push(["s0", "coeur", 0, 2366]);
  for (const [id, type, x, z] of liste) {
    const p = [x, AB.sol(x, z) + 0.1, z];
    tresorsMonde.push({ id, type, p, rot: (x * 13.7 + z) % 6.28 });
    const T0 = AB.TYPES_TRESOR[type]; let o;
    if (GLB[T0.m]) { const x2 = extraire(T0.m, "objet"); o = x2.groupe || new THREE.Mesh(x2.geo, x2.mats); o.scale.setScalar(T0.e); }
    else { const d = CAT.D[T0.m]; o = new THREE.Mesh(d.geo, d.mats); o.scale.setScalar(type === "coeur" ? 1.2 : 0.9); }
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    o.position.set(...p); o.rotation.y = tresorsMonde.at(-1).rot; if (["porcelaine", "jarre", "laiton"].includes(type) && id.charCodeAt(1) % 2) o.rotation.z = 1.35;
    R.scene.add(o); TRESORS3D.set(id, o);
  }
  majVisibiliteTresors();
}
const prisOuSoute = (id) => !S || S.pris[id] || sm.soute.some((s) => s.id === id);
function majVisibiliteTresors() { for (const [id, o] of TRESORS3D) o.visible = !prisOuSoute(id); }
let objetsMission = [];
function placerObjetsMission() {
  for (const o of MISSION3D.values()) R.scene.remove(o);
  MISSION3D.clear(); objetsMission = [];
  for (const s of AB.SANCTUAIRES) {
    const st = S.sanct[s.id]; if (!st || st.fait || s.mission.type !== "collecte") continue;
    s.mission.objets.forEach(([x, z], i) => {
      const id = s.id + ":" + i; if (S.collectes[id]) return;
      const p = [x, AB.sol(x, z) + 0.4, z]; let o;
      if (s.id === "tortues") { const x2 = extraire("lambis_shell", "objet"); o = new THREE.Mesh(x2.geo, F.phys({ color: 0xf6f0ff, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.8, clearcoat: 1, emissive: 0x403850, emissiveIntensity: 0.6 }, { cle: "nacre" })); o.scale.setScalar(3.2); }
      else { const pc = T.peindre(128, 160, (u, v) => { const n = AB.fbm(u * 6, v * 6, 3); const l = Math.abs(Math.sin(v * 60)) > 0.96 && u > 0.1 && u < 0.9 ? 0.55 : 1; return [196 * n * l + 40, 170 * n * l + 30, 120 * n * l + 20]; }); o = new THREE.Mesh(F.fin(new THREE.PlaneGeometry(0.6, 0.75)), F.phys({ map: T.texture(pc.c), roughness: 0.8, side: THREE.DoubleSide, emissive: 0x302010, emissiveIntensity: 0.3 }, { cle: "page" })); o.rotation.set(-1.2, 0, 0.3); }
      o.position.set(...p); R.scene.add(o); MISSION3D.set(id, o);
      objetsMission.push({ id, s: s.id, p, nom: s.mission.nom });
    });
  }
}

/* =========================================================
   ENTRÉES
   ========================================================= */
const touches = new Set();
const ent = { scan: false, descT: 0, tjx: 0, tjy: 0 };
addEventListener("keydown", (e) => {
  if (e.repeat) { if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); return; }
  touches.add(e.code);
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  AB.son.demarrer();
  if (mode === "cine") { if (e.code === "Escape" || e.code === "Enter" || e.code === "Space") { e.preventDefault(); passerCine(); } return; }
  if (sacOuvert) { if (e.code === "Escape" || e.code === "KeyI" || e.code === "Tab") { e.preventDefault(); fermerSac(); } return; }
  if ((mode === "interieur" || mode === "plongee" || mode === "nage") && !enPause) {
    if (e.code === "KeyI" || e.code === "Tab") { e.preventDefault(); ouvrirSac("sac"); return; }
    const dg = /^Digit([1-8])$/.exec(e.code); if (dg) { utiliserSlot(+dg[1] - 1); return; }
  }
  if (mode === "nage") {
    if (e.code === "Escape" || e.code === "KeyP") basculerPause();
    if (enPause) return;
    if (e.code === "KeyX" || e.code === "Enter") rentrerABord();
    if (e.code === "KeyF") ramasser();
    if (e.code === "KeyM") ouvrirCarte();
    return;
  }
  if (mode === "interieur") {
    if (e.code === "Escape" || e.code === "KeyP") basculerPause();
    if (enPause) return;
    if (e.code === "KeyE" || e.code === "KeyF" || e.code === "Enter") interagir();
    if (e.code === "KeyM") ouvrirCarte();
    return;
  }
  if (mode !== "plongee") return;
  if (e.code === "Escape" || e.code === "KeyP") basculerPause();
  if (enPause) return;
  if (e.code === "KeyT") quitterCommandes();
  if (e.code === "KeyX") sortirNager();
  if (e.code === "KeyF") ramasser();
  if (e.code === "KeyR") sonar();
  if (e.code === "KeyL") { sm.lum = !sm.lum; AB.son.bip(sm.lum ? 1200 : 700, 0.05); majBoutonsT(); }
  if (e.code === "KeyU") basculerUV();
  if (e.code === "KeyM") ouvrirCarte();
});
addEventListener("keyup", (e) => touches.delete(e.code));
addEventListener("blur", () => touches.clear());
function lireClavier() {
  const t = (...c) => c.some((x) => touches.has(x));
  let av = 0, to = 0, mo = 0;
  if (t("KeyW", "KeyZ", "ArrowUp")) av += 1; if (t("KeyS", "ArrowDown")) av -= 1;
  if (t("KeyA", "KeyQ", "ArrowLeft")) to += 1; if (t("KeyD", "ArrowRight")) to -= 1;
  if (t("Space")) mo += 1; if (t("ShiftLeft", "ShiftRight", "ControlLeft", "KeyC")) mo -= 1;
  return { av, to, mo, scan: t("KeyE") };
}
let drag = null, camBougee = 0;
canvas.addEventListener("pointerdown", (e) => { AB.son.demarrer(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; cam.lacetOff -= dx * 0.005; cam.tangOff = Math.max(-0.6, Math.min(1.2, cam.tangOff + dy * 0.004 * (META.reg.inverse ? -1 : 1))); camBougee += Math.abs(dx) + Math.abs(dy); });
canvas.addEventListener("pointerup", () => (drag = null)); canvas.addEventListener("pointercancel", () => (drag = null));
canvas.addEventListener("wheel", (e) => { cam.dist = Math.max(5, Math.min(22, cam.dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: true });
const manette = $("#manette"), bouton = $("#manette i"); let jt = null;
manette.addEventListener("pointerdown", (e) => { jt = { id: e.pointerId, r: manette.getBoundingClientRect() }; manette.setPointerCapture(e.pointerId); bougerJ(e); AB.son.demarrer(); });
manette.addEventListener("pointermove", (e) => { if (jt && jt.id === e.pointerId) bougerJ(e); });
const finJ = () => { jt = null; bouton.style.transform = ""; ent.tjx = 0; ent.tjy = 0; };
manette.addEventListener("pointerup", finJ); manette.addEventListener("pointercancel", finJ);
function bougerJ(e) { const r = jt.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } bouton.style.transform = `translate(${dx * 44}px, ${dy * 44}px)`; ent.tjx = dx; ent.tjy = dy; }
const tBoutons = { monte: false, descend: false, scan: false };
$$("#boutonsT button").forEach((b) => {
  const k = b.dataset.t;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); AB.son.demarrer(); if (k in tBoutons) tBoutons[k] = true; else if (k === "prendre") ramasser(); else if (k === "agir") interagir(); else if (k === "nager") sortirNager(); else if (k === "bord") rentrerABord(); else if (k === "sac") ouvrirSac("sac"); else if (k === "poste") quitterCommandes(); else if (k === "sonar") sonar(); else if (k === "lum") { if (S.rech.uv && sm.lum && !sm.uv) basculerUV(); else if (sm.uv) { basculerUV(); sm.lum = false; } else sm.lum = !sm.lum; majBoutonsT(); } });
  const up = () => { if (k in tBoutons) tBoutons[k] = false; };
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
});
function majBoutonsT() { const b = $('#boutonsT [data-t="lum"]'); b.classList.toggle("on", sm.lum); b.style.color = sm.uv ? "#c08aff" : ""; }

/* =========================================================
   RENDU D'UNE IMAGE
   ========================================================= */
const TYPES_CITE = { colonne: 1, bloc: 1, obelisque: 1, statue: 1, porte: 1, arche: 1 };
const X_AXE = new THREE.Vector3(1, 0, 0), Z_AXE = new THREE.Vector3(0, 0, 1), Y_AXE = new THREE.Vector3(0, 1, 0);
function majScene(cv, hub = false, interieur = false) {
  const t = temps;
  R.camera.position.set(...cv.pos); R.camera.fov = cv.fov; R.camera.lookAt(...cv.cible);
  U.uCam.value.set(...cv.pos); U.uTemps.value = t; U.uEveil.value = S ? S.eveil : 0; U.uUV.value = sm.uv ? 1 : 0;
  preparerAmbiance(cv.pos, cv.cible);
  const air = U.uAir.value > 0.5, zc = cv.pos[2];
  const portee = air ? 400 : Math.min(260, 40 + (1 / Math.max(0.012, AMBI.sigma[2])) * 3);
  R.camera.near = air ? 0.25 : 0.12; R.camera.far = air ? 7000 : 900; R.camera.updateProjectionMatrix();
  const glow = 0.25 + (S ? S.eveil : 0) * 0.9 + (sm.uv ? 0.6 : 0);
  for (const d of DECOR_MESH) {
    for (const c of d.chunks) c.mesh.visible = c.z1 > zc - portee - 30 && c.z0 < zc + portee + 30;
    if (TYPES_CITE[d.type] && d.chunks[0]) { const m = d.chunks[0].mesh.material; (Array.isArray(m) ? m : [m]).forEach((x) => (x.emissiveIntensity = glow * 1.4)); }
  }
  majFaune(portee, zc);
  const etp = etape(); afficherSousMarin(etp); if (hub) SUB.visible = false;
  const qSub = q4(Q.euler(sm.lacet, sm.tang, sm.roul));
  SUB.position.set(...sm.pos); SUB.quaternion.copy(qSub);
  SUB.userData.helice.rotation.x = sm.helice;
  { const P = persoExt(); for (const k in PILOTES) PILOTES[k].obj.visible = PILOTES[k] === P;
    PILOTE = P.obj;
    if (pilotePose.nage) { if (PILOTE.parent !== R.scene) R.scene.add(PILOTE); poserPlongeur(P, hub); }
    else if (pilotePose.surPont) { if (PILOTE.parent !== R.scene) R.scene.add(PILOTE); PILOTE.position.set(...(pilotePose.pos || [navire.pos[0] - 8.6, 3.38, navire.pos[2] + 3])); PILOTE.quaternion.setFromAxisAngle(Y_AXE, pilotePose.lacet ?? 2.4); PILOTE.scale.setScalar(0.62); }
    else { if (PILOTE.parent !== SUB) SUB.add(PILOTE); PILOTE.position.set(SUB.userData.xd - 0.3, -0.32, 0); PILOTE.quaternion.identity(); PILOTE.scale.setScalar(0.5); }
    for (const k in PILOTES) if (PILOTES[k] !== P && PILOTES[k].obj.parent && PILOTES[k].obj.parent !== R.scene) R.scene.add(PILOTES[k].obj);
    if (!hub && !pilotePose.nage) P.jouer(pilotePose.salut ? "Wave" : "Idle"); }
  NAVIRE.visible = cv.pos[1] > -110 && !interieur;
  NAVIRE.position.set(navire.pos[0], Math.sin(t * 0.6) * 0.2, navire.pos[2]); if (NAVIRE.userData.radar) NAVIRE.userData.radar.rotation.y = t * 1.4; NAVIRE.rotation.set(Math.sin(t * 0.7) * 0.015, 0, Math.sin(t * 0.5) * 0.01);
  ocean.visible = cv.pos[1] > -95 && !interieur;
  const etu = SUB.userData, fwd = X_AXE.clone().applyQuaternion(qSub);
  const lumOn = sm.lum && !air && sm.pos[1] < -1 && mode !== "titre" && mode !== "base";
  const pl = S ? AB.AMELIO.projecteurs.niv[S.niv.projecteurs] || 1 : 1, force = [55, 85, 120][pl - 1] * (etp === 3 ? 1.15 : 1);
  const dirL = fwd.clone().add(new THREE.Vector3(0, -0.12, 0)).normalize();
  R.spots.forEach((s, i) => {
    const lp = etu.lampes[i] ? etu.lampes[i].clone().applyQuaternion(qSub).add(SUB.position) : SUB.position.clone();
    s.position.copy(lp); s.target.position.copy(lp).addScaledVector(dirL, 10); s.target.updateMatrixWorld();
    s.intensity = lumOn ? force : 0; s.distance = [55, 75, 100][pl - 1]; s.color.setRGB(...(sm.uv ? [0.42, 0.16, 1.25] : [1, 0.95, 0.86]));
    U.uSpP.value[i].copy(lp); U.uSpD.value[i].copy(dirL);
  });
  if (mode === "nage" && S.inv.lampe) { const s = R.spots[1], d = [Math.cos(nageur.lacet), -0.25, -Math.sin(nageur.lacet)]; s.position.set(nageur.pos[0], nageur.pos[1] + 0.4, nageur.pos[2]); s.target.position.set(nageur.pos[0] + d[0] * 10, nageur.pos[1] + d[1] * 10, nageur.pos[2] + d[2] * 10); s.target.updateMatrixWorld(); s.intensity = 60; s.distance = 45; s.color.setRGB(0.75, 1, 0.95); }
  U.uSpC.value.set(...(lumOn ? (sm.uv ? [7, 2.7, 21] : [16, 15, 14]).map((x) => (x * force) / 85) : [0, 0, 0])); U.uSpCos.value = Math.cos(0.44);
  R.halo.position.set(sm.pos[0], sm.pos[1] + 1.4, sm.pos[2]); R.halo.intensity = air ? 0 : 0.6 + lisse(300, 2000, AB.prof(sm.pos[1])) * 3;
  if (mode === "nage") { const lp = S.inv.lampe; R.halo.position.set(nageur.pos[0], nageur.pos[1] + 0.7, nageur.pos[2]); R.halo.intensity = (lp ? 2.2 : 0.7) + lisse(200, 2000, AB.prof(nageur.pos[1])) * (lp ? 5 : 1.6); R.halo.distance = lp ? 22 : 12; } else R.halo.distance = 14;
  const dens = 0.035 + lisse(60, 900, AB.prof(sm.pos[1])) * 0.11, Lb = [26, 36, 48][pl - 1];
  const qL = qSub.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXE, -0.12));
  faisceaux.forEach((f, i) => { const on = lumOn && i < etu.lampes.length; f.visible = on; if (!on) return; f.position.copy(etu.lampes[i].clone().applyQuaternion(qSub).add(SUB.position)); f.quaternion.copy(qL); f.scale.setScalar(Lb); f.material.uniforms.uForce.value = dens; f.material.uniforms.uCoul.value.set(...(sm.uv ? [0.5, 0.2, 1.4] : [1, 0.95, 0.85])); });
  faisceauScan.visible = sm.scanT > 0 && !!sm.cible && mode === "plongee";
  if (faisceauScan.visible) { const o = new THREE.Vector3(etu.xd, -0.3, 0).applyQuaternion(qSub).add(SUB.position), d = v3(sm.cible.p).sub(o), L = d.length(); faisceauScan.position.copy(o); faisceauScan.quaternion.setFromUnitVectors(X_AXE, d.normalize()); faisceauScan.scale.set(L, 0.25, 0.25); faisceauScan.material.uniforms.uForce.value = 0.3 + Math.sin(t * 30) * 0.06; }
  const cand = [];
  if (!air) {
    for (const it of AB.PLACEMENTS.cheminee || []) if (Math.abs(it.p[2] - zc) < 90) cand.push([[it.p[0], it.p[1] + 8.6 * it.e + 1, it.p[2]], [1, 0.4, 0.12], 40, 28 * it.e]);
    for (const c of FAUNE.baudroie ? FAUNE.baudroie.userData.l : []) if (!c.loin && Math.abs(c.p[2] - zc) < 60) { const lu = CAT.K.baudroie.leurre || [0.76, 0.62, 0]; cand.push([V.add(c.p, Q.rot(c.q, [lu[0] * c.e, lu[1] * c.e, lu[2] * c.e])), [0.5, 1, 1.2], 8, 9]); }
    if (gardienne.actif) cand.push([V.add(gardienne.p, Q.rot(gardienne.q, [3.4, 0.7, 0])), [1, 0.8, 0.3], 120, 40]);
    for (const tr of tresorsMonde) if (!prisOuSoute(tr.id) && Math.abs(tr.p[2] - zc) < 40 && /cristal|coeur/.test(tr.type)) cand.push([[tr.p[0], tr.p[1] + 1.2, tr.p[2]], tr.type === "cristal" ? [1, 0.45, 0.12] : [0.3, 0.9, 1], 18, 10]);
    const tp = SANCT3D.temple; if (tp && S && S.sanct.temple && S.sanct.temple.fait) cand.push([[tp.position.x, tp.position.y + 3, tp.position.z], [1, 0.5, 0.15], 60, 25]);
  }
  cand.forEach((c) => (c.d = V.dist(c[0], cv.pos))); cand.sort((a, b) => a.d - b.d);
  R.points.forEach((p, i) => { const c = cand[i]; if (!c) { p.intensity = 0; return; } p.position.set(...c[0]); p.color.setRGB(...c[1]); p.intensity = c[2]; p.distance = c[3]; });
  GARDIENNE.visible = gardienne.actif; if (gardienne.actif) { GARDIENNE.position.set(...gardienne.p); GARDIENNE.quaternion.copy(q4(gardienne.q)); }
  const coeur = TRESORS3D.get("s0"); if (coeur) { coeur.position.y = AB.sol(0, 2366) + 2.2 + Math.sin(t * 1.3) * 0.3; coeur.rotation.y = t * 0.4; }
  neige.visible = !air; INT.groupe.visible = interieur; eclairerInterieur(interieur); rayons.visible = !air && U.uCaus.value > 0.05; rayons.material.uniforms.uForce.value = U.uCaus.value * 1.3; if (rayons.visible) rayons.userData.maj(R.camera.position);
  const px = (hub ? 384 : innerHeight) * 0.9 * (hub ? 1 : R.renderer.getPixelRatio()); neige.material.uniforms.uPx.value = px; sprites.material.uniforms.uPx.value = px;
  remplirSprites(t, cv);
  if (interieur) { R.soleil.intensity = 0; R.hemi.color.setRGB(0.55, 0.62, 0.7); R.hemi.groundColor.setRGB(0.18, 0.14, 0.1); R.hemi.intensity = 0.55; R.scene.environmentIntensity = 0.3; R.renderer.toneMappingExposure = 0.9; R.bloom.strength = 0.3; R.bloom.threshold = 1.2; const gu = R.grade.uniforms; gu.uVign.value = 0.6; gu.uSat.value = 0.95; gu.uLift.value.set(0.004, 0.008, 0.012); gu.uGain.value.set(0.98, 1, 1.02); }
}
// ---------- ambiance à bord ----------
const alerteBord = () => !!S && (sm.batterie < 0.2 || sm.coque < 0.35 || AB.prof(sm.pos[1]) > niv("coque") || S.vie < 25);
function eclairerInterieur(on) {
  const al = on && alerteBord(), n = INT.lumieres.length;
  INT.lumieres.forEach((l, i) => {
    l.visible = on; if (!on) { l.intensity = 0; return; }
    const cyan = i === n - 1;
    let f = 1; if (i === 1 && (Math.sin(temps * 23) * Math.sin(temps * 7.3) > 0.9 || (Math.sin(temps * 0.37) > 0.96 && Math.random() < 0.45))) f = 0.22;
    if (al && !cyan) { l.color.setRGB(1, 0.16, 0.1); l.intensity = 4.4 * (0.45 + 0.55 * Math.max(0, Math.sin(temps * 4))); }
    else { l.color.set(cyan ? 0x7fe8ff : 0xffd8a8); l.intensity = (cyan ? 2.6 : 4.5) * f; }
  });
}
function etatInt() {
  const p = AB.prof(sm.pos[1]); let cib = 0; for (const c of AB.FAUNE) if (!c.loin && Math.abs(c.p[2] - sm.pos[2]) < 40) cib++;
  return { prof: p, bat: Math.max(0, sm.batterie), coque: Math.max(0, sm.coque), alerte: alerteBord(), temp: Math.max(2, 24 - p / 55), cap: (((-sm.lacet * 180) / Math.PI) % 360 + 360) % 360, cibles: cib, proche: INT.proche && mode === "interieur" ? INT.proche.p : null, px: innerHeight * R.renderer.getPixelRatio() };
}
// Prépare en tâche de fond les shaders de l'intérieur, du plongeur et de son équipement :
// sans ça, le premier passage à bord ou dehors (surtout en passant une cinématique) fige l'écran.
// Préchauffage des shaders, découpé en petites tâches réparties dans le temps libre du navigateur :
// plus de gel de plusieurs secondes sur le menu, et les cinématiques ne compilent plus rien au moment de les passer.
let chauffe = null;
function prechauffer() {
  if (!R || !INT || !PILOTES.femme) return;
  if (chauffe) chauffe.annule = true;
  const job = (chauffe = { annule: false }), taches = [];
  const persos = S ? [kPerso()] : ["femme", "homme"], niv = S ? NG.niveauTenue(S.inv) : 0;
  const interieur = (v) => { INT.groupe.visible = v; for (const l of INT.lumieres) l.visible = v; };
  for (const k of persos) if (PERSO_INT[k]) taches.push({ obj: PERSO_INT[k].obj, int: true, eq: EQUIP_INT[k] });
  for (const c of INT.groupe.children) if (c.isMesh || c.children.length) taches.push({ obj: c, int: true });
  for (const k of persos) if (PILOTES[k]) taches.push({ obj: PILOTES[k].obj, eq: EQUIP_EXT[k] });
  for (const d of DECOR_MESH) if (d.chunks[0]) taches.push({ obj: d.chunks[0].mesh });
  const libre = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 700 }) : setTimeout(fn, 90));
  const pas = () => {
    if (job.annule || !taches.length) { if (chauffe === job) chauffe = null; return; }
    if (mode === "cine" && cine && cine.t < 0.3) return libre(pas); // jamais pendant un changement de plan
    const t = taches.shift(), rtA = R.renderer.getRenderTarget(), vG = INT.groupe.visible, vL = INT.lumieres.map((l) => l.visible);
    let p = null;
    try { if (t.int) interieur(true); const eqOk = t.eq && (mode === "titre" || mode === "base"); if (eqOk) t.eq.regler(niv, 1); R.renderer.setRenderTarget(rtHub); p = R.renderer.compileAsync(t.obj, R.camera, R.scene); }
    catch (e) { console.warn("préchauffage", e); }
    finally { if (t.eq && (mode === "titre" || mode === "base")) try { t.eq.regler(niv, 0); } catch (e) {} R.renderer.setRenderTarget(rtA); INT.groupe.visible = vG; INT.lumieres.forEach((l, i) => (l.visible = vL[i])); }
    Promise.resolve(p).catch(() => {}).then(() => setTimeout(() => libre(pas), 60));
  };
  libre(pas);
}
function rendre(dt) {
  if (mode === "interieur" || (mode === "cine" && cine && cine.modeAvant === "interieur" && cine.opts.ensuite !== "base" && !cine.opts.dehors)) {
    if ((compteurHub++ & 1) === 0 || !hubPret) {
      const q = Q.euler(sm.lacet, sm.tang, 0), fwd = Q.rot(q, [1, 0, 0]);
      const p = V.add(sm.pos, V.add(V.mul(fwd, SUB.userData.L / 2 + 0.9), [0, 0.1, 0]));
      const asp = R.camera.aspect; R.camera.aspect = 1;
      majScene({ pos: p, cible: V.add(p, V.add(fwd, [0, -0.1, 0])), fov: 78 }, true, false);
      R.renderer.shadowMap.autoUpdate = false;
      R.renderer.setRenderTarget(rtHub); R.renderer.render(R.scene, R.camera); R.renderer.setRenderTarget(null);
      R.renderer.shadowMap.autoUpdate = true; R.camera.aspect = asp; hubPret = true;
    }
    majScene(cam, false, true);
    if (INT.maj) INT.maj(temps, etatInt());
  } else majScene(cam);
  const gu = R.grade.uniforms; gu.uT.value = temps; gu.uFlash.value = POST.flash; gu.uFlashCol.value.set(...POST.flashCol); gu.uDegat.value = POST.degat; gu.uNoir.value = POST.noir;
  R.composer.render(dt);
}
const POST = { flash: 0, flashCol: [1, 1, 1], degat: 0, noir: 0 };
function afficherSousMarin(etp) {
  if (!SUBS[etp]) { SUBS[etp] = F.sousMarin(etp); R.scene.add(SUBS[etp]); }
  if (SUB !== SUBS[etp]) { if (PILOTE && SUB && PILOTE.parent === SUB) SUB.remove(PILOTE); SUB = SUBS[etp]; }
  for (const k in SUBS) SUBS[k].visible = SUBS[k] === SUB;
}

/* ---------- Particules ---------- */
const bulles = [], etincelles = [];
function emettreBulles(p, n, disp = 0.3, vit = 1) { for (let i = 0; i < n; i++) bulles.push({ p: [p[0] + (Math.random() - 0.5) * disp, p[1] + (Math.random() - 0.5) * disp, p[2] + (Math.random() - 0.5) * disp], v: [(Math.random() - 0.5) * 0.4, (0.8 + Math.random()) * vit, (Math.random() - 0.5) * 0.4], s: 0.04 + Math.random() * 0.09, vie: 3 + Math.random() * 3 }); if (bulles.length > 600) bulles.splice(0, bulles.length - 600); }
function majParticules(dt) {
  for (let i = bulles.length - 1; i >= 0; i--) { const b = bulles[i]; b.vie -= dt; b.v[1] += dt * 0.6; b.p[0] += b.v[0] * dt + Math.sin(temps * 3 + i) * dt * 0.2; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; if (b.vie <= 0 || b.p[1] > -0.2) bulles.splice(i, 1); }
  for (let i = etincelles.length - 1; i >= 0; i--) { const s = etincelles[i]; s.vie -= dt; s.p = V.add(s.p, V.mul(s.v, dt)); s.v = V.mul(s.v, 1 - dt * 1.5); if (s.vie <= 0) etincelles.splice(i, 1); }
}
// ---------- l'eau réagit : remous, gouttes, embruns, sable soulevé, poissons qui sautent ----------
const eauT = { sub: 0, nav: 0, nag: 0, sable: 0, subY: null, nagY: null };
function majEau() {
  if (!EAU || !SUB) return;
  EAU.taillePx(innerHeight * R.renderer.getPixelRatio());
  const t = temps, R0 = SUB.userData.R || 0.8, prochesSurface = cam.pos[1] > -40 && cam.pos[1] < 60 && mode !== "interieur";
  // le Nautile : passage de la surface, sillage, embrun d'étrave
  const yS = sm.pos[1], vS = V.len(sm.vel);
  if (prochesSurface && mode !== "base" && mode !== "titre") {
    if (eauT.subY !== null && (eauT.subY > -R0 * 0.6) !== (yS > -R0 * 0.6) && Math.abs(yS - eauT.subY) < 2) EAU.eclabousser([sm.pos[0], 0, sm.pos[2]], 2.2);
    if (yS > -R0 * 2.4 && yS < R0 + 0.6 && vS > 0.3 && t - eauT.sub > 0.35) {
      eauT.sub = t; const d = [Math.cos(sm.lacet), 0, -Math.sin(sm.lacet)];
      EAU.onde(sm.pos[0] - d[0] * SUB.userData.L * 0.4, sm.pos[2] - d[2] * SUB.userData.L * 0.4, 0.35 + Math.min(1.2, vS * 0.22));
      if (vS > 2.2 && yS > -R0 * 1.2) EAU.embrun(V.add(sm.pos, V.mul(d, SUB.userData.L / 2)), d, vS);
    }
  }
  eauT.subY = yS;
  // le navire qui tangue fait des vaguelettes contre sa coque
  if (prochesSurface && t - eauT.nav > 0.9 && V.dist(cam.pos, navire.pos) < 160) { eauT.nav = t; EAU.onde(navire.pos[0] + (Math.random() - 0.5) * 26, navire.pos[2] + (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random()), 0.3); }
  // le plongeur près de la surface, et quand il la traverse
  if (mode === "nage") {
    const y = nageur.pos[1], v = V.len(nageur.vel);
    if (eauT.nagY !== null && (eauT.nagY > -0.35) !== (y > -0.35)) EAU.eclabousser([nageur.pos[0], 0, nageur.pos[2]], 0.8);
    if (y > -1.4 && v > 0.3 && t - eauT.nag > 0.4) { eauT.nag = t; EAU.onde(nageur.pos[0], nageur.pos[2], 0.25 + v * 0.12); }
    const h = y - AB.sol(nageur.pos[0], nageur.pos[2]);
    if (h < 1 && v > 0.5 && t - eauT.sable > 0.22) { eauT.sable = t; EAU.soulever([nageur.pos[0], AB.sol(nageur.pos[0], nageur.pos[2]), nageur.pos[2]], 0.5 + v * 0.15); }
    eauT.nagY = y;
  } else eauT.nagY = null;
  // le Nautile qui rase le fond soulève un nuage de sable
  if (mode === "plongee") {
    const sol0 = AB.sol(sm.pos[0], sm.pos[2]), h = yS - R0 - sol0;
    if (h < 1.8 && vS > 0.7 && t - eauT.sable > 0.14) { eauT.sable = t; EAU.soulever([sm.pos[0] + (Math.random() - 0.5) * SUB.userData.L * 0.6, sol0, sm.pos[2] + (Math.random() - 0.5) * 1.2], Math.min(2, 0.5 + vS * 0.35) * (1 - h / 2.2)); }
  }
  // poissons volants : seulement quand on voit la surface de près
  EAU.majSauteurs(cam, prochesSurface && cam.pos[1] > -3 && U.uAir.value > 0.5);
}
function remplirSprites(t, cv) {
  const u = sprites.userData, zc = cv.pos[2], air = U.uAir.value > 0.5; let n = 0;
  const push = (p, s, c, type) => { if (n >= u.max) return; u.pos[n * 3] = p[0]; u.pos[n * 3 + 1] = p[1]; u.pos[n * 3 + 2] = p[2]; u.col[n * 4] = c[0]; u.col[n * 4 + 1] = c[1]; u.col[n * 4 + 2] = c[2]; u.col[n * 4 + 3] = type; u.sz[n] = s; n++; };
  if (!air) for (const b of bulles) push(b.p, b.s, [1, 1, 1], 0);
  for (const s of etincelles) push(s.p, s.s * Math.min(1, s.vie * 2), s.c, s.type ?? 1);
  if (!air && S) {
    for (const tr of tresorsMonde) { if (prisOuSoute(tr.id) || Math.abs(tr.p[2] - zc) > 120) continue; const k = Math.sin(t * 2.3 + tr.rot * 5); push([tr.p[0], tr.p[1] + 1.1, tr.p[2]], 0.5 + k * 0.25, [2.2, 1.7, 0.7], 1); push([tr.p[0], tr.p[1] + 0.6, tr.p[2]], 3.5, [0.1, 0.08, 0.03], 2); }
    for (const o of objetsMission) { const k = Math.sin(t * 3 + o.p[0]); push([o.p[0], o.p[1] + 0.6, o.p[2]], 0.6 + k * 0.2, [1.6, 1.8, 2.4], 1); }
    for (const it of AB.PLACEMENTS.cheminee || []) { if (Math.abs(it.p[2] - zc) > 140) continue; const top = [it.p[0], it.p[1] + 8.6 * it.e, it.p[2]]; push(top, 6 * it.e, [1.4, 0.45, 0.1], 2); for (let k = 0; k < 8; k++) { const ph = (t * 0.25 + k / 8 + it.ph) % 1; push([top[0] + Math.sin(k * 3 + t) * ph * 1.5, top[1] + ph * 12, top[2] + Math.cos(k * 2 + t) * ph * 1.5], 1.5 + ph * 4, [0.4 * (1 - ph), 0.13 * (1 - ph), 0.03], 2); } }
    if (zc > 1800) for (const it of AB.PLACEMENTS.lys || []) { if (Math.abs(it.p[2] - zc) > 90) continue; push([it.p[0], it.p[1] + 1.75 * it.e, it.p[2]], 2.2 * it.e, [0.12, 0.55 + S.eveil * 0.4, 0.65 + S.eveil * 0.4], 2); }
    if (FAUNE.atolla) for (const c of FAUNE.atolla.userData.l) if (!c.loin) push(c.p, 1.6 * c.e, [0.06, 0.12, 0.5], 2);
    if (gardienne.actif) for (const z of [-1.05, 1.05]) push(V.add(gardienne.p, Q.rot(gardienne.q, [3.15, 0.65, z])), 3.5, [1.6, 1.2, 0.3], 2);
    if (sm.lum && mode === "plongee") for (const l of SUB.userData.lampes) { const p = l.clone().applyQuaternion(SUB.quaternion).add(SUB.position); push([p.x, p.y, p.z], 1.1, sm.uv ? [0.5, 0.2, 1.2] : [1.4, 1.3, 1.1], 2); }
  }
  sprites.geometry.setDrawRange(0, n);
  for (const k of ["position", "aC", "aT"]) sprites.geometry.attributes[k].needsUpdate = true;
}

/* =========================================================
   VIGNETTES DU CARNET
   ========================================================= */
const VIGNETTES = {};
async function faireVignettes() {
  const w = 256, h = 176, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0x9fd8ff, 0x203040, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 2.6); dl.position.set(2, 4, 3); sc.add(dl); const dl2 = new THREE.DirectionalLight(0x5ff7ff, 1.2); dl2.position.set(-3, 1, -2); sc.add(dl2);
  sc.environment = R.scene.environment;
  const camV = new THREE.PerspectiveCamera(35, w / h, 0.01, 500);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const ctx = cv.getContext("2d"); const px = new Uint8Array(w * h * 4);
  const sauve = [U.uAir.value, U.uCaus.value]; U.uAir.value = 1; U.uCaus.value = 0; U.uCam.value.set(0, 1e5, 0);
  const liste = AB.ESPECES.map((e) => [e.id, e.t === "faune" ? CAT.K[e.id] : e.id === "cheminee" ? { geo: CAT.D.cheminee.geo, mats: matCheminee } : CAT.D[e.id], e.t === "faune"]);
  for (const k of Object.keys(AB.TYPES_TRESOR)) liste.push(["t:" + k, null, false, k]);
  let i = 0;
  for (const [id, def, faune, tk] of liste) {
    let o;
    if (tk) { const T0 = AB.TYPES_TRESOR[tk]; if (GLB[T0.m]) { const x = extraire(T0.m, "objet"); o = x.groupe || new THREE.Mesh(x.geo, x.mats); } else { const d = CAT.D[T0.m]; o = new THREE.Mesh(d.geo, d.mats); } }
    else if (def) o = new THREE.Mesh(def.geo, def.mats);
    else continue;
    sc.add(o); o.rotation.y = faune ? 0.4 : 0.5; o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
    camV.position.set(c.x + r * (faune ? 0.4 : 0.9), c.y + r * 0.45, c.z + r * (faune ? 2.3 : 2.0)); camV.near = r / 50; camV.far = r * 20; camV.updateProjectionMatrix(); camV.lookAt(c);
    R.renderer.setRenderTarget(rt); R.renderer.setClearColor(0x000000, 0); R.renderer.clear(); R.renderer.render(sc, camV);
    R.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4; for (let k = 0; k < 4; k++) img.data[d + k] = px[s + k]; }
    ctx.clearRect(0, 0, w, h); ctx.putImageData(img, 0, 0);
    VIGNETTES[id] = cv.toDataURL("image/webp", 0.85);
    sc.remove(o);
    if (++i % 5 === 0) await frame();
  }
  R.renderer.setRenderTarget(null); [U.uAir.value, U.uCaus.value] = sauve; rt.dispose();
}

/* =========================================================
   PLONGÉE : PHYSIQUE
   ========================================================= */
const COLL = { cheminee: 1.6, colonne: 1.0, statue: 1.6, obelisque: 1.1, rock_07: 0.8, rock_09: 0.8, moon_rock_01: 0.8, moon_rock_03: 0.8, moon_rock_05: 0.8, namaqualand_boulder_02: 0.75 };
const ROCHES = { rock_07: 1, rock_09: 1, moon_rock_01: 1, moon_rock_03: 1, moon_rock_05: 1, namaqualand_boulder_02: 1 };
function fenetreZ(liste, z0, z1) { let a = 0, b = liste.length; while (a < b) { const m = (a + b) >> 1; if (liste[m].p[2] < z0) a = m + 1; else b = m; } let c = a; while (c < liste.length && liste[c].p[2] <= z1) c++; return [a, c]; }
function collisions(p, r) {
  const sl = AB.sol(p[0], p[2]); let choc = 0;
  if (p[1] < sl + r) { choc = Math.max(choc, sl + r - p[1]); p[1] = sl + r; }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = AB.sol(p[0] + dx * r, p[2] + dz * r); if (p[1] < s + r * 0.6) { p[0] -= dx * 0.08; p[2] -= dz * 0.08; } }
  p[0] = Math.max(-236, Math.min(236, p[0])); p[2] = Math.max(-120, Math.min(2500, p[2]));
  if (p[1] > -1.4) p[1] = -1.4;
  for (const [type, rr] of Object.entries(COLL)) {
    const l = AB.PLACEMENTS[type]; if (!l) continue;
    const [a, b] = fenetreZ(l, p[2] - 30, p[2] + 30);
    for (let i = a; i < b; i++) {
      const it = l[i], rad = rr * it.e + r;
      if (ROCHES[type]) { const c = [it.p[0], it.p[1] + it.e * 0.3, it.p[2]], dd = V.dist(p, c); if (dd < rad) { const n = V.norm(V.sub(p, c)), k = rad - dd; p[0] += n[0] * k; p[1] += n[1] * k; p[2] += n[2] * k; choc = Math.max(choc, k); } }
      else { const dx = p[0] - it.p[0], dz = p[2] - it.p[2], dd = Math.hypot(dx, dz), haut = type === "cheminee" ? 8.6 * it.e : type === "colonne" ? 7.6 * it.e : 7 * it.e; if (dd < rad && p[1] < it.p[1] + haut) { const k = (rad - dd) / (dd || 1); p[0] += dx * k; p[2] += dz * k; choc = Math.max(choc, rad - dd); } }
    }
  }
  if (EPAVE3D && Math.hypot(p[0] - AB.EPAVE[0], p[2] - AB.EPAVE[1]) < 40) {
    const lp = EPAVE3D.worldToLocal(new THREE.Vector3(...p)), hx = 24, hy = 10, hz = 6;
    const cx = Math.max(-hx, Math.min(hx, lp.x)), cy = Math.max(0, Math.min(hy, lp.y)), cz = Math.max(-hz, Math.min(hz, lp.z));
    const w = EPAVE3D.localToWorld(new THREE.Vector3(cx, cy, cz)), d = V.dist(p, [w.x, w.y, w.z]);
    if (d < r) { const n = d > 1e-3 ? V.norm(V.sub(p, [w.x, w.y, w.z])) : [0, 1, 0], k = r - d; p[0] += n[0] * k; p[1] += n[1] * k; p[2] += n[2] * k; choc = Math.max(choc, k); }
  }
  if (Math.abs(p[2] - AB.PORTE[1]) < 6) { const yp = AB.sol(AB.PORTE[0], AB.PORTE[1]); for (const x of [-12.6, 12.6]) { const dx = p[0] - x; if (Math.abs(dx) < 3 + r && p[1] < yp + 34) p[0] = x + Math.sign(dx || 1) * (3 + r); } }
  return choc;
}
let secousse = 0;
function majSousMarin(dt) {
  const k = lireClavier();
  let av = k.av, to = k.to, mo = k.mo;
  if (ent.tjx || ent.tjy) { av = -ent.tjy; to = -ent.tjx * 0.9; }
  if (tBoutons.monte) mo = 1; if (tBoutons.descend) mo = -1;
  ent.scan = k.scan || tBoutons.scan;
  const nm = S.niv.moteur, fat = S.endu < 15 ? 0.65 : 1, vH = [6, 7.5, 9.5, 12][nm] * fat, vV = [4, 5, 6.5, 8.5][nm] * fat;
  if (mo < 0) ent.descT += dt; else ent.descT = 0;
  const lest = ent.descT > 0.9 ? 1.7 : 1;
  sm.lacet += to * dt * 1.25;
  const fwd = [Math.cos(sm.lacet), 0, -Math.sin(sm.lacet)];
  const cibleV = V.add(V.mul(fwd, av * vH * (av < 0 ? 0.5 : 1)), [0, mo * vV * (mo < 0 ? lest : 1), 0]);
  sm.vel = V.lerp(sm.vel, cibleV, Math.min(1, dt * 1.1));
  const avant = sm.pos.slice();
  sm.pos = V.add(sm.pos, V.mul(sm.vel, dt));
  const choc = collisions(sm.pos, etape() === 3 ? 1.5 : etape() === 2 ? 1.25 : 1.05);
  const vi = V.len(sm.vel);
  if (choc > 0.05 && vi > 3.2 && temps - sm.choc > 0.8) { sm.choc = temps; sm.coque = Math.max(0, sm.coque - (vi - 3) * 0.012); S.vie = Math.max(0, S.vie - (vi - 3) * 3); secousse = 0.5; AB.son.grince(0.6); emettreBulles(sm.pos, 12, 1.2); }
  if (choc > 0) sm.vel = V.mul(V.sub(sm.pos, avant), 1 / Math.max(dt, 1e-3));
  const vf = V.dot(sm.vel, fwd);
  sm.tang += (Math.max(-0.35, Math.min(0.35, sm.vel[1] * 0.05 + mo * 0.12)) - sm.tang) * Math.min(1, dt * 2);
  sm.roul += (-to * 0.22 * Math.min(1, Math.abs(vf) / 3 + 0.3) - sm.roul) * Math.min(1, dt * 2.5);
  sm.helice += dt * (2 + Math.abs(av) * 22 + Math.abs(mo) * 6);
  if (Math.abs(av) > 0.1 && Math.random() < dt * 30) emettreBulles(V.add(sm.pos, Q.rot(Q.euler(sm.lacet, sm.tang, 0), [-SUB.userData.L / 2 - 0.4, 0, 0])), 1, 0.4, 0.6);
  if (mo > 0.1 && Math.random() < dt * 14) emettreBulles(V.add(sm.pos, [0, -0.6, 0]), 1, 1, 0.8);
  sm.immobile = vi < 0.35 && !av && !mo ? sm.immobile + dt : 0;
  sm.batterie -= (dt / capBatterie()) * (0.85 + Math.abs(av) * 0.35 + Math.abs(mo) * 0.15 + (sm.lum ? 0.12 : 0) + (sm.uv ? 0.12 : 0));
  verifierPression(dt);
  if (sm.batterie <= 0 || sm.coque <= 0) { sm.batterie = Math.max(0, sm.batterie); remontee(true); }
}

/* ---------- Scan ---------- */
function chercherCible() {
  const dir = V.norm(V.sub(cam.cible, cam.pos)), portee = S.rech.scanner ? 22 : 14;
  let best = null, bs = 0;
  const tester = (p, info) => { const L = V.dist(p, sm.pos); if (L > portee) return; const c = V.dot(V.norm(V.sub(p, cam.pos)), dir); if (c < 0.86) return; const s = c * 2 - L / portee + (info.connu ? -0.6 : 0); if (s > bs) { bs = s; best = Object.assign({ p, L }, info); } };
  const zc = sm.pos[2];
  for (const c of AB.FAUNE) { if (c.loin || c.cache > temps || Math.abs(c.p[2] - zc) > portee + 2) continue; tester(c.p, { id: c.esp, connu: !!S.carnet[c.esp], ref: c }); }
  if (gardienne.actif) tester(gardienne.p, { id: "gardienne", connu: !!S.carnet.gardienne, ref: gardienne });
  for (const e of AB.ESPECES) {
    if (e.t !== "flore") continue; const l = AB.PLACEMENTS[e.id]; if (!l) continue;
    const [a, b] = fenetreZ(l, zc - portee, zc + portee);
    for (let i = a; i < b; i++) { const it = l[i]; tester([it.p[0], it.p[1] + (e.id === "kelp" ? 6 : e.id === "cheminee" ? 5 : 0.8) * it.e, it.p[2]], { id: e.id, connu: !!S.carnet[e.id] }); }
  }
  if (sm.uv) {
    AB.GLYPHES.forEach(([x, z], i) => tester([x, AB.sol(x, z) + 7.7, z], { id: "glyphe", glyphe: i, connu: !!S.glyphes[i] }));
    const bi = AB.SANCTUAIRES.find((s) => s.id === "biblio"); if (S.sanct.biblio && !S.sanct.biblio.fait) bi.mission.points.forEach(([x, z], i) => tester([x, AB.sol(x, z) + 1.4, z], { id: "tablette", tab: i, connu: !!(S.sanct.biblio.prog || {})[i] }));
  }
  return best;
}
const memeCible = (a, b) => a && b && a.id === b.id && a.glyphe === b.glyphe && a.tab === b.tab;
function majScan(dt) {
  let c = chercherCible();
  if (sm.cible && ent.scan && sm.scanT > 0 && c && !memeCible(c, sm.cible)) { const o = sm.cible, p = o.ref && o.ref.p ? o.ref.p : o.p; if (V.dist(p, sm.pos) < (S.rech.scanner ? 24 : 16)) c = Object.assign({}, o, { p }); }
  if (!c || (sm.cible && !memeCible(c, sm.cible))) sm.scanT = 0;
  sm.cible = c;
  if (c && !c.connu && ent.scan) {
    const duree = (S.rech.scanner ? 1.1 : 2.2) / (etape() === 3 ? 1.5 : 1);
    if (sm.scanT === 0) AB.son.bip(1500, 0.05, 0.05);
    sm.scanT += dt / duree;
    if (Math.random() < dt * 8) AB.son.bip(1800 + sm.scanT * 900, 0.03, 0.03);
    if (sm.scanT >= 1) { sm.scanT = 0; if (c.id === "glyphe") scannerGlyphe(c.glyphe); else if (c.id === "tablette") scannerTablette(c.tab); else decouvrir(c.id, c.ref); tuto("scan"); }
  } else sm.scanT = Math.max(0, sm.scanT - dt * 2);
}
function decouvrir(id, ref) {
  const e = AB.ESP[id]; if (!e || S.carnet[id]) return;
  S.carnet[id] = Date.now(); S.donnees += e.d; sauver(true);
  AB.son.decouverte(); afficherFiche(e);
  for (let i = 0; i < 30; i++) etincelles.push({ p: ref && ref.p ? ref.p.slice() : V.add(sm.pos, [3, 0, 0]), v: [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5], s: 0.35, vie: 1 + Math.random(), c: [0.6, 2.2, 1.2], type: 1 });
  verifierObjectifs(); majRessources();
  if (e.rare && ref && id !== "gardienne") cineRare(e, ref);
}
let ficheMin = 0;
function afficherFiche(e) {
  const f = $("#fiche"); $("img", f).src = VIGNETTES[e.id] || ""; $("h3", f).textContent = e.nom; $("em", f).textContent = e.latin; $("p", f).textContent = e.desc; $(".gain", f).textContent = e.d ? `+${e.d} données de recherche` : "";
  $("small", f).textContent = e.inconnue ? "ESPÈCE INCONNUE DE LA SCIENCE" : e.t === "flore" ? "NOUVELLE DÉCOUVERTE" : e.t === "tresor" ? "TRÉSOR" : "NOUVELLE ESPÈCE";
  f.classList.add("on"); clearTimeout(ficheMin); ficheMin = setTimeout(() => f.classList.remove("on"), 6500);
}
function scannerGlyphe(i) {
  if (S.glyphes[i]) return;
  S.glyphes[i] = 1; S.donnees += 15; sauver(true); AB.son.decouverte();
  const n = Object.keys(S.glyphes).length; toast(`Obélisque ${n}/3 déchiffré`, "vert");
  if (n >= 3) { verifierObjectifs(); cineEveil(); }
}
function scannerTablette(i) { const st = S.sanct.biblio; st.prog = st.prog || {}; if (st.prog[i]) return; st.prog[i] = 1; AB.son.decouverte(); const n = Object.keys(st.prog).length; toast(`Tablette ${n}/4 déchiffrée`, "vert"); majMissionsHUD(); if (n >= 4) terminerMission("biblio"); else sauver(true); }

/* ---------- Trésors & objets ---------- */
function plusProche() {
  const nage = mode === "nage", pos = nage ? nageur.pos : sm.pos, portee = nage ? 2.4 : etape() >= 2 ? 8 : 5.5; let best = null, bd = portee;
  for (const tr of tresorsMonde) { if (prisOuSoute(tr.id)) continue; const d = V.dist(pos, tr.p); if (d < bd) { bd = d; best = { k: "t", o: tr }; } }
  for (const ob of objetsMission) { const d = V.dist(pos, ob.p); if (d < bd) { bd = d; best = { k: "m", o: ob }; } }
  return best;
}
function ramasser() {
  if ((mode !== "plongee" && mode !== "nage") || enPause) return;
  const pr = plusProche(); if (!pr) return;
  if (pr.k === "t" && mode === "plongee") { toast("Sors nager pour le ramasser : X (ou NAGER)", ""); return; }
  if (pr.k === "m") {
    const ob = pr.o; S.collectes[ob.id] = 1; const m = MISSION3D.get(ob.id); if (m) R.scene.remove(m); MISSION3D.delete(ob.id); objetsMission = objetsMission.filter((x) => x !== ob);
    AB.son.tresor(); emettreBulles(ob.p, 20, 1, 1.2);
    const s = AB.SANCTUAIRES.find((x) => x.id === ob.s), n = s.mission.objets.filter((_, i) => S.collectes[s.id + ":" + i]).length;
    toast(`${ob.nom} ${n}/${s.mission.objets.length}`, "vert");
    if (n >= s.mission.objets.length) terminerMission(s.id); else sauver(true);
    majMissionsHUD(); return;
  }
  const tr = pr.o, cap = niv("soute");
  if (mode === "nage" && V.dist(nageur.pos, sm.pos) > 30) { toast("Trop loin du Nautile pour hisser le trésor", "rouge"); return; }
  if (sm.soute.length >= cap) { toast("Soute pleine : remonte vendre tes trésors", "rouge"); AB.son.alarme(); return; }
  sm.soute.push({ id: tr.id, type: tr.type });
  AB.son.tresor(); emettreBulles(tr.p, 25, 1.2, 1.2);
  for (let i = 0; i < 26; i++) etincelles.push({ p: [tr.p[0], tr.p[1] + 0.6, tr.p[2]], v: [(Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4], s: 0.4, vie: 1.2, c: [2.4, 1.8, 0.6], type: 1 });
  const T0 = AB.TYPES_TRESOR[tr.type];
  toast(`${T0.nom} récupéré · ${fmt(T0.valeur)} crédits à la vente`, "or");
  majVisibiliteTresors(); majSoute(); tuto("tresor");
}
const marqueurs = [];
function sonar() {
  if (mode !== "plongee" || enPause) return;
  if (temps - sm.sonarT < 4) return;
  sm.sonarT = temps; AB.son.ping(); tuto("sonar");
  const o = $("#onde"); o.classList.remove("go"); void o.offsetWidth; o.classList.add("go");
  const nv = Math.max(S.niv.sonar, S.bonus.sonar ? 1 : 0); marqueurs.length = 0;
  if (!nv) { toast("Sonar de base : améliore-le à l'atelier pour repérer les trésors", ""); return; }
  const portee = (nv >= 2 ? 300 : 130) * (S.bonus.sonar ? 1.5 : 1);
  for (const tr of tresorsMonde) if (!prisOuSoute(tr.id) && V.dist(tr.p, sm.pos) < portee) marqueurs.push({ p: [tr.p[0], tr.p[1] + 1, tr.p[2]], c: "tr", fin: temps + 12 });
  for (const ob of objetsMission) if (V.dist(ob.p, sm.pos) < portee) marqueurs.push({ p: ob.p, c: "gl", fin: temps + 12 });
  if (nv >= 2) { const vus = new Set(); for (const c of AB.FAUNE) if (!S.carnet[c.esp] && !vus.has(c.esp) && V.dist(c.p, sm.pos) < portee) { vus.add(c.esp); marqueurs.push({ ref: c, c: "es", fin: temps + 12 }); } }
  if (S.rech.uv) AB.GLYPHES.forEach(([x, z], i) => { if (!S.glyphes[i] && Math.hypot(x - sm.pos[0], z - sm.pos[2]) < 400) marqueurs.push({ p: [x, AB.sol(x, z) + 8, z], c: "gl", fin: temps + 12 }); });
  toast(`Sonar : ${marqueurs.length} signal${marqueurs.length > 1 ? "s" : ""} détecté${marqueurs.length > 1 ? "s" : ""}`, "");
}
function basculerUV() { if (!S.rech.uv) { toast("Recherche les projecteurs UV à la surface", ""); return; } sm.uv = !sm.uv; if (sm.uv) sm.lum = true; AB.son.bip(sm.uv ? 600 : 400, 0.12, 0.06); majBoutonsT(); }

/* =========================================================
   SANCTUAIRES & MISSIONS ANNEXES
   ========================================================= */
function majSanctuaires(dt) {
  for (const s of AB.SANCTUAIRES) {
    const d = Math.hypot(sm.pos[0] - s.x, sm.pos[2] - s.z), st = S.sanct[s.id];
    if (!st && d < s.r && mode === "plongee") { decouvrirSanctuaire(s); return; }
    if (!st || st.fait) continue;
    const m = s.mission, dedans = d < s.r + 4;
    if (m.type === "silence" && dedans) {
      if (!sm.lum && sm.immobile > 0.5) { st.t = (st.t || 0) + dt; afficherProg(`Écoute… ${Math.ceil(m.duree - st.t)} s`, st.t / m.duree); if (st.t >= m.duree) { AB.son.chant(); setTimeout(() => AB.son.chant(), 900); terminerMission(s.id); } }
      else { afficherProg(sm.lum ? "Éteins tes lumières (L) et ne bouge plus" : "Ne bouge plus…", (st.t || 0) / m.duree); st.t = Math.max(0, (st.t || 0) - dt * 2); }
    }
    if (m.type === "uv" && dedans && d < 9) { if (sm.uv) { st.t = (st.t || 0) + dt; afficherProg("Les éponges réagissent aux UV…", st.t / 3); if (st.t >= 3) terminerMission(s.id); } else afficherProg(S.rech.uv ? "Allume les UV (U) au centre du jardin" : "Il faudrait une lumière spéciale… (recherche UV)", 0); }
    if (m.type === "offrande" && dedans && d < 12) { const cr = sm.soute.filter((x) => x.type === "cristal"); if (cr.length >= m.n) { const don = cr.slice(0, m.n); sm.soute = sm.soute.filter((x) => !don.includes(x)); for (const x of don) S.pris[x.id] = 1; majSoute(); terminerMission(s.id); } else afficherProg(`Les vasques attendent ${m.n} cristaux de source (${cr.length}/${m.n} dans la soute)`, cr.length / m.n); }
    if (m.type === "tresor" && S.pris[m.tresor[0]]) terminerMission(s.id);
  }
}
let progMin = 0;
function afficherProg(txt, k) { const p = $("#progMission"); p.classList.remove("cache"); $("span", p).textContent = txt; $("i", p).style.width = Math.round(Math.max(0, Math.min(1, k)) * 100) + "%"; clearTimeout(progMin); progMin = setTimeout(() => p.classList.add("cache"), 600); }
function decouvrirSanctuaire(s) {
  S.sanct[s.id] = { decouvert: Date.now(), fait: false };
  if (s.mission.type === "tresor") placerTresors();
  placerObjetsMission(); sauver(true);
  AB.son.decouverte(); setTimeout(() => AB.son.chant(), 600);
  const c = [s.x, AB.sol(s.x, s.z) + 3, s.z], a0 = Math.random() * 6;
  sm.vel = [0, 0, 0];
  lancerCine([{ d: 5, st: `<b>SANCTUAIRE DÉCOUVERT</b>${s.nom}`, cam: (k) => ({ pos: [c[0] + Math.cos(a0 + k * 1.2) * 24, c[1] + 8 - k * 3, c[2] + Math.sin(a0 + k * 1.2) * 24], cible: c, fov: 55 }) }],
    () => dialogue({ titre: s.nom, sur: "Sanctuaire caché", texte: `${s.decouverte}<br><br><b>Mission annexe : ${s.mission.titre}</b><br>${s.mission.txt}.`, boutons: [{ txt: "Accepter la mission", plein: true }] }).then(majMissionsHUD), { ensuite: "plongee" });
}
function terminerMission(id) {
  const s = AB.SANCTUAIRES.find((x) => x.id === id), st = S.sanct[id]; if (!st || st.fait) return;
  st.fait = true; const r = s.recompense;
  if (r.credits) S.credits += r.credits; if (r.donnees) S.donnees += r.donnees;
  if (r.bonus) S.bonus[r.bonus] = 1; if (r.fragment) S.fragments[r.fragment] = 1;
  sauver(true); majRessources(); majMissionsHUD(); placerObjetsMission();
  AB.son.decouverte(); POST.flash = 0.35; POST.flashCol = [0.6, 1, 0.9];
  const gains = [r.credits ? `+${fmt(r.credits)} crédits` : "", r.donnees ? `+${r.donnees} données` : ""].filter(Boolean).join(" · ");
  dialogue({ titre: "Mission accomplie", sur: s.mission.titre, texte: `${r.txt}<br><br><span style="color:var(--vert)">${gains}</span>${r.fragment ? `<br><span style="color:#c08aff">Fragment de mémoire ${Object.keys(S.fragments).length}/${AB.FRAGMENTS.length}</span>` : ""}`, boutons: [{ txt: "Continuer", plein: true }] });
}
function majMissionsHUD() {
  const box = $("#missions"); if (!S) return;
  const act = AB.SANCTUAIRES.filter((s) => S.sanct[s.id] && !S.sanct[s.id].fait);
  box.innerHTML = act.slice(0, 3).map((s) => { let p = ""; if (s.mission.type === "collecte") p = ` ${s.mission.objets.filter((_, i) => S.collectes[s.id + ":" + i]).length}/${s.mission.objets.length}`; if (s.mission.type === "glyphes") p = ` ${Object.keys(S.sanct[s.id].prog || {}).length}/4`; return `<div><b>${s.mission.titre}${p}</b><span>${s.mission.txt}</span></div>`; }).join("");
  box.classList.toggle("cache", !act.length);
}

/* =========================================================
   OBJECTIFS
   ========================================================= */
const COND = {
  scan3: () => AB.ESPECES.filter((e) => e.z === "recif" && S.carnet[e.id]).length >= 3, tresor2: () => S.stats.vendus >= 2, coque2: () => S.niv.coque >= 1, epave: () => S.flags.epave, coffre: () => S.pris.k2,
  crepus: () => S.stats.profMax >= 700, atolla: () => S.carnet.atolla, nautile2: () => S.rech.nautile2, abysses: () => S.stats.profMax >= 1850, sources: () => S.flags.sources,
  cristal: () => ["a1", "a2", "a3"].some((k) => S.pris[k]), nautile3: () => S.rech.nautile3, uv: () => S.rech.uv, cite: () => S.stats.profMax >= 3800, glyphes: () => Object.keys(S.glyphes).length >= 3,
  porte: () => !!S.fin, carnet: () => AB.ESPECES.every((e) => S.carnet[e.id]),
};
/* ---------- Radio de l'Albatros (navire de soutien) ---------- */
const QUI_RADIO = "Inès · radio de l'Albatros";
const RADIO_OBJ = {
  scan3: () => `${nomPerso()}, ici Inès, sur l'Albatros. Je te reçois cinq sur cinq. Le récif grouille de vie : scanne trois espèces, on ouvre le carnet.`,
  tresor2: () => "Joli début. Le musée de la marine rachète tout ce qui vient du fond. Ramène-nous deux trésors, ça paiera le carburant.",
  coque2: () => "Ta coque grince déjà. Passe à l'atelier : on la renforce pour descendre jusqu'à 800 mètres.",
  epave: () => "Les vieux pêcheurs du port parlent d'un galion coulé dans la forêt de kelp. Le San Lucar. Va voir si c'est une légende.",
  coffre: () => "C'est bien lui… Le San Lucar, coulé en 1741. Son coffre est encore dans la cale. Remonte-le, tout doucement.",
  crepus: () => "Dans le coffre, une carte. Elle descend plus bas, dans la zone crépusculaire, là où la lumière abandonne.",
  atolla: () => "Le sonar capte des éclairs bleus autour de toi. Une méduse Atolla. Elle se défend avec la lumière : il nous la faut dans le carnet.",
  nautile2: () => "Le Nautile est trop petit pour ce qui nous attend. Passe à la recherche : il est temps de l'agrandir.",
  abysses: () => "Cap sur les abysses, 1 850 mètres. Personne de l'équipage n'est jamais descendu aussi bas. Je reste à l'écoute.",
  sources: () => "J'entends de l'eau qui bout, quelque part au fond. Des sources hydrothermales. Suis la chaleur.",
  cristal: () => "Les cristaux autour des sources brillent tout seuls. Remonte-en un, je veux comprendre d'où vient cette lumière.",
  nautile3: () => "Ce cristal porte des motifs gravés. Quelqu'un les a taillés, il y a très longtemps. Il nous faut un vrai labo : le Nautile III.",
  uv: () => "Sous lumière UV, les gravures du cristal s'allument. Équipe les projecteurs UV et regarde le fond autrement.",
  cite: () => `Les gravures dessinent une carte, et elle pointe vers 3 800 mètres. ${nomPerso()}… je crois qu'il y a une cité là-dessous.`,
  glyphes: () => "Trois obélisques entourent la cité. Allume les UV et lis-les. Prudence : le sonar détecte quelque chose de très grand qui bouge.",
  porte: () => "La cité répond. Les lumières montent jusqu'à la grande porte… Vas-y. Je reste avec toi, quoi qu'il arrive.",
  carnet: () => "Il reste des espèces que personne n'a jamais vues. Le carnet des profondeurs t'attend.",
};
const fileRadio = []; let radioOcc = false, radioTic = 0;
function radio(texte, qui = QUI_RADIO) { if (!texte) return; fileRadio.push([qui, texte]); if (!radioOcc) radioSuivant(); }
function radioObjectif() { const o = S && AB.OBJECTIFS[S.obj]; if (o && RADIO_OBJ[o.id]) radio(RADIO_OBJ[o.id]()); }
function radioSuivant() {
  const el = $("#radio"); clearInterval(radioTic);
  if (!S || !fileRadio.length) { radioOcc = false; el.classList.remove("on"); return; }
  radioOcc = true;
  if (mode === "cine" || mode === "titre" || mode === "base" || enPause) { setTimeout(radioSuivant, 900); return; }
  let [qui, txt] = fileRadio.shift(), p = $("p", el);
  $(".qui", el).textContent = qui; p.textContent = ""; el.classList.add("on"); try { AB.son.bip(880, 0.05, 0.035); setTimeout(() => AB.son.bip(660, 0.05, 0.03), 90); } catch (e) {}
  if (window.TR) txt = TR(txt); let i = 0;
  radioTic = setInterval(() => {
    i = Math.min(txt.length, i + 2); p.textContent = txt.slice(0, i);
    if (i >= txt.length) { clearInterval(radioTic); setTimeout(() => { el.classList.remove("on"); setTimeout(radioSuivant, 800); }, 2800 + txt.length * 38); }
  }, 26);
}
function verifierObjectifs() {
  if (!S) return;
  let change = false;
  while (S.obj < AB.OBJECTIFS.length) { const o = AB.OBJECTIFS[S.obj]; if (!COND[o.id] || !COND[o.id]()) break; S.obj++; change = true; if (o.rec) S.credits += o.rec; if (o.id !== "carnet") toast(`Objectif accompli${o.rec ? ` · +${o.rec} crédits` : ""}`, "vert"); try { window.BS && BS.evenement && BS.evenement("objectif"); } catch {} }
  if (change) { sauver(true); majObjectif(true); majRessources(); setTimeout(radioObjectif, 1600); }
}
function majObjectif(flash) {
  const o = AB.OBJECTIFS[S.obj]; let txt = o ? o.txt : "Le carnet est complet. Bravo, explorateur.";
  if (o && o.id === "carnet") txt += ` (${AB.ESPECES.filter((e) => S.carnet[e.id]).length}/${AB.ESPECES.length})`;
  $("#objTxt").textContent = txt;
  if (flash) { const el = $("#objectif"); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
}

/* =========================================================
   HUD
   ========================================================= */
function toast(t, c = "") { const d = document.createElement("div"); d.className = "toast panneau " + c; d.textContent = t; $("#toasts").appendChild(d); setTimeout(() => d.remove(), 3700); while ($("#toasts").children.length > 3) $("#toasts").firstChild.remove(); }
function majRessources() { $("#credits").textContent = fmt(S.credits); $("#donnees").textContent = fmt(S.donnees); }
function majSoute() { const cap = niv("soute"), el = $("#soute"); el.innerHTML = `<span style="width:62px">Soute</span>` + Array.from({ length: cap }, (_, i) => `<i class="${i < sm.soute.length ? "plein" : ""}"></i>`).join(""); }
const projeter = (p) => { const v = new THREE.Vector3(...p).project(R.camera); if (v.z > 1) return null; return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
let zoneAff = null;
function majHUD() {
  const m = AB.prof(sm.pos[1]), lim = niv("coque"), MAXJ = 4300;
  $("#profTxt").textContent = fmt(m) + " m"; $("#profTxt").classList.toggle("danger", m > lim);
  const z = AB.zoneDe(m); $("#zoneTxt").textContent = z.nom; $("#limTxt").textContent = `Coque : ${fmt(lim)} m max`;
  $("#jaugeCurseur").style.top = Math.min(100, (m / MAXJ) * 100) + "%"; $("#jaugeLimite").style.top = Math.min(100, (lim / MAXJ) * 100) + "%";
  majBarres(); const bat = Math.max(0, sm.batterie);
  if (bat < 0.15 && !sm.alerteBat) { sm.alerteBat = 1; toast("Batterie faible : pense à remonter", "rouge"); AB.son.alarme(); }
  const cb = $("#cible");
  if (sm.cible && mode === "plongee") {
    const s = projeter(sm.cible.p);
    if (s) {
      cb.classList.remove("cache"); cb.style.transform = `translate(${s[0]}px, ${s[1]}px)`;
      const c = sm.cible, e = AB.ESP[c.id];
      const nom = c.id === "glyphe" ? (c.connu ? "Obélisque déchiffré" : "Glyphe inconnu") : c.id === "tablette" ? (c.connu ? "Tablette lue" : "Grande tablette") : c.connu ? e.nom : "Espèce inconnue";
      $(".nom", cb).innerHTML = `${nom}<small>${c.connu ? "✓ connu" : tactile ? "maintiens SCAN" : "maintiens E"}</small>`;
      $("#anneau").style.strokeDashoffset = 188.5 * (1 - sm.scanT); cb.style.opacity = c.connu ? 0.45 : 1;
    } else cb.classList.add("cache");
  } else cb.classList.add("cache");
  const pr = mode === "plongee" ? plusProche() : null, inv = $("#invite");
  if (pr) { inv.classList.remove("cache"); if (pr.k === "m") inv.innerHTML = `${tactile ? "" : "<kbd>F</kbd>"} Prendre : ${pr.o.nom}`; else { const T0 = AB.TYPES_TRESOR[pr.o.type]; inv.innerHTML = `${tactile ? "" : "<kbd>X</kbd>"} Sortir nager pour ramasser : ${T0.nom} <span style="color:var(--or)">${fmt(T0.valeur)}</span>`; } }
  else inv.classList.add("cache");
  const box = $("#marqueurs"); let html = "";
  for (let i = marqueurs.length - 1; i >= 0; i--) { const mk = marqueurs[i]; if (temps > mk.fin || (mk.ref && S.carnet[mk.ref.esp])) { marqueurs.splice(i, 1); continue; } const p = mk.ref ? mk.ref.p : mk.p, s = projeter(p); if (!s) continue; html += `<i class="${mk.c}" style="left:${Math.max(16, Math.min(innerWidth - 16, s[0]))}px;top:${Math.max(16, Math.min(innerHeight - 16, s[1]))}px" data-d="${Math.round(V.dist(p, sm.pos) * 4)} m"></i>`; }
  if (box.innerHTML !== html) box.innerHTML = html;
  if (zoneAff !== z.id) { const avant = zoneAff; zoneAff = z.id; AB.son.accord(AB.ZONES.indexOf(z)); if (avant !== null) { banniere(z.nom, z.sous); if (!S.zonesVues[z.id]) { S.zonesVues[z.id] = 1; sauver(true); cineZone(z); } } else S.zonesVues[z.id] = 1; }
  if (!S.flags.epave && Math.hypot(sm.pos[0] - AB.EPAVE[0], sm.pos[2] - AB.EPAVE[1]) < 34) { S.flags.epave = 1; toast("L'épave du San Lucar ! Coulée en 1741.", "or"); verifierObjectifs(); }
  if (!S.flags.sources && AB.SOURCES.some(([x, zz]) => Math.hypot(sm.pos[0] - x, sm.pos[2] - zz) < 30)) { S.flags.sources = 1; toast("Sources hydrothermales : de l'eau à 350 °C", "or"); verifierObjectifs(); }
  verifierObjectifs();
  if (!enPause && !S.fin && Object.keys(S.glyphes).length >= 3 && Math.hypot(sm.pos[0] - AB.PORTE[0], sm.pos[2] - AB.PORTE[1]) < 48 && mode === "plongee") cineFinale();
}
function banniere(t, s) { const b = $("#banniere"); $("h2", b).textContent = t; $("p", b).textContent = s || ""; b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }

/* ---------- Dialogues (choix) ---------- */
function dialogue({ titre, sur, texte, boutons }) {
  return new Promise((res) => {
    const m = $("#dialogue"); $("h2", m).textContent = titre; $(".sur", m).textContent = sur || ""; $(".txt", m).innerHTML = texte;
    const bx = $(".boutons", m); bx.innerHTML = "";
    const pauseAvant = enPause; enPause = true;
    boutons.forEach((b, i) => { const e = document.createElement("button"); e.className = "btn" + (b.plein ? " plein" : ""); e.innerHTML = b.txt + (b.sous ? `<small>${b.sous}</small>` : ""); e.disabled = !!b.off; e.onclick = () => { m.classList.add("cache"); enPause = pauseAvant; res(i); }; bx.appendChild(e); });
    m.classList.remove("cache");
  });
}


/* =========================================================
   À BORD : intérieur du Nautile, survie (vie, faim, endurance)
   ========================================================= */
let fondu = null;
function transition(fn, duree = 0.45) { if (fondu) return; fondu = { t: 0, fn, fait: false, d: duree }; }
function majFondu(dt) {
  if (!fondu) return; const f = fondu; f.t += Math.min(dt, 0.05) || 0.016;
  POST.noir = f.t < f.d ? doux(f.t / f.d) : 1 - doux(Math.min(1, (f.t - f.d) / (f.d * 1.6)));
  if (!f.fait && f.t >= f.d) { f.fait = true; f.fn(); }
  if (f.t > f.d * 2.6) { fondu = null; POST.noir = 0; }
}
function entrerInterieur(ou) {
  mode = "interieur"; document.body.classList.add("interieur");
  const P = INT.perso;
  if (ou === "siege") Object.assign(P, { x: 4.35, z: 0, lacet: Math.PI });
  else if (ou && ou.x !== undefined) Object.assign(P, ou);
  else Object.assign(P, { x: 2.2, z: 0, lacet: 0 });
  cam.lacetOff = P.lacet; cam.tangOff = 0.28; sm.vel = [0, 0, 0]; hubPret = false;
  for (const k in PERSO_INT) PERSO_INT[k].obj.visible = PERSO_INT[k] === persoInt();
  const ch = V.add(INT0, [P.x, 1.45, P.z]); cam.pos = V.add(ch, [-Math.cos(P.lacet) * 2.4, 0.6, Math.sin(P.lacet) * 2.4]); cam.cible = ch;
  dessinerCarte(INT.carteCanvas); INT.carteTex.needsUpdate = true;
  $("#hud").classList.remove("off"); $("#tactile").style.display = ""; $("#cible").classList.add("cache");
  majBoutonsT(); afficherTuto(); majBarres(); majBarreInv();
  if (!S.flags.survieInfo && S.tuto >= TUTO.length) { setTimeout(() => mode === "interieur" && !S.flags.survieInfo && ((S.flags.survieInfo = 1), dialogue({ titre: "Le Nautile, ton camp de base", sur: "Nouveau : survie et fabrication", texte: "Le sous-marin te transporte, mais c'est à la nage que tu récoltes ce dont tu as besoin.<br><br><b>Sortir nager</b> : le sas au fond du Nautile, ou <kbd>X</kbd> aux commandes.<br><b>Récolter</b> : maintiens <kbd>E</kbd> près des algues, coraux, éponges, anémones et rochers. Avec un filet, attrape poissons et méduses.<br><b>Trésors</b> : ils se ramassent à la nage (<kbd>F</kbd>), le treuil les hisse dans la soute.<br><b>Air</b> : surveille ta réserve et rentre à temps (<kbd>X</kbd> près du Nautile).<br><b>Fabriquer</b> : à l'établi du Nautile ou au port. <kbd>I</kbd> ouvre le sac, <kbd>1</kbd>…<kbd>8</kbd> utilisent la barre d'objets.", boutons: [{ txt: "C'est parti", plein: true }] })), 600); }
}
function prendreCommandes() {
  if (mode !== "interieur" || fondu) return;
  persoInt().jouer("Interact", 0.15, true);
  transition(() => {
    mode = "plongee"; document.body.classList.remove("interieur");
    cam.lacetOff = 0; cam.tangOff = 0.22; const fwd = [Math.cos(sm.lacet), 0, -Math.sin(sm.lacet)];
    cam.pos = V.add(sm.pos, [-fwd[0] * 9, 3, -fwd[2] * 9]); cam.cible = sm.pos.slice(); zoneAff = AB.zoneDe(AB.prof(sm.pos[1])).id;
    $("#invite").classList.remove("cliquable"); tuto("commandes"); afficherTuto(); majBoutonsT();
  });
}
function quitterCommandes() {
  if (mode !== "plongee" || enPause || fondu) return;
  transition(() => { entrerInterieur("siege"); tuto("poste"); });
}
$("#btnPoste").onclick = () => quitterCommandes();
$("#invite").addEventListener("click", () => { if (mode === "interieur") interagir(); });
const OBST_R = 0.28;
function majInterieur(dt) {
  const P = INT.perso, perso = persoInt(), k = lireClavier();
  let av = k.av, la = -k.to;
  if (ent.tjx || ent.tjy) { av = -ent.tjy; la = ent.tjx; }
  const yaw = cam.lacetOff, f = [Math.cos(yaw), 0, -Math.sin(yaw)], r = [Math.sin(yaw), 0, Math.cos(yaw)];
  let mx = f[0] * av + r[0] * la, mz = f[2] * av + r[2] * la; const n = Math.hypot(mx, mz);
  const bouge = n > 0.1 && !INT.action;
  INT.court = bouge && (touches.has("ShiftLeft") || touches.has("ShiftRight") || Math.hypot(ent.tjx, ent.tjy) > 0.95) && S.endu > 3;
  if (bouge) {
    mx /= Math.max(1, n); mz /= Math.max(1, n);
    const v = (INT.court ? 3.4 : 1.7) * (S.endu < 15 ? 0.7 : 1);
    const ax = P.x, az = P.z;
    P.x += mx * v * dt; P.z += mz * v * dt;
    P.x = Math.max(-7.3, Math.min(7.3, P.x)); P.z = Math.max(-1.6, Math.min(1.6, P.z));
    for (const [x0, x1, z0, z1] of INT.obstacles) {
      if (P.x > x0 - OBST_R && P.x < x1 + OBST_R && P.z > z0 - OBST_R && P.z < z1 + OBST_R) {
        const px = Math.min(P.x - (x0 - OBST_R), x1 + OBST_R - P.x), pz = Math.min(P.z - (z0 - OBST_R), z1 + OBST_R - P.z);
        if (px < pz) P.x = P.x - (x0 - OBST_R) < x1 + OBST_R - P.x ? x0 - OBST_R : x1 + OBST_R; else P.z = P.z - (z0 - OBST_R) < z1 + OBST_R - P.z ? z0 - OBST_R : z1 + OBST_R;
      }
    }
    INT.dist = (INT.dist || 0) + Math.hypot(P.x - ax, P.z - az);
    if (INT.dist > 2.5) tuto("marcher");
    const cible = Math.atan2(-mz, mx); let d = cible - P.lacet; d = Math.atan2(Math.sin(d), Math.cos(d)); P.lacet += d * Math.min(1, dt * 10);
    if (!drag) { let dc = P.lacet - cam.lacetOff; dc = Math.atan2(Math.sin(dc), Math.cos(dc)); if (Math.abs(av) < 0.2) cam.lacetOff += dc * dt * 0.8; }
  }
  if (INT.action) { INT.action.t -= dt; if (INT.action.t <= 0) { const a = INT.action; INT.action = null; a.fin && a.fin(); } }
  else perso.jouer(bouge ? (INT.court ? "Run" : "Walk") : "Idle", 0.2);
  perso.obj.position.set(P.x, 0, P.z); perso.obj.rotation.set(0, P.lacet, 0);
  perso.maj(dt);
  // caméra à l'épaule
  const tg = [P.x, 1.5, P.z], d = 2.3, ch = Math.cos(cam.tangOff), sh = Math.sin(cam.tangOff);
  const eye = [tg[0] - f[0] * d * ch, tg[1] + d * sh, tg[2] - f[2] * d * ch];
  eye[0] = Math.max(-7.6, Math.min(7.55, eye[0])); const zr = Math.sqrt(Math.max(0, 2.05 ** 2 - (eye[1] - 1.1) ** 2)); eye[2] = Math.max(-zr, Math.min(zr, eye[2])); eye[1] = Math.max(0.35, Math.min(2.75, eye[1]));
  cam.pos = V.lerp(cam.pos, V.add(INT0, eye), 1 - Math.exp(-dt * 8)); cam.cible = V.lerp(cam.cible, V.add(INT0, [tg[0] + f[0] * 0.6, tg[1] - 0.1, tg[2] + f[2] * 0.6]), 1 - Math.exp(-dt * 10)); cam.fov = 70;
  if (window.__camI) { const v = window.__camI; cam.pos = V.add(INT0, v[0]); cam.cible = V.add(INT0, v[1]); cam.fov = v[2] || 70; }
  // stations à portée
  const nc = sansCouteau(); if (COUTEAU) { COUTEAU.groupe.visible = nc; if (nc) COUTEAU.acier.emissiveIntensity = 0.25 + 0.25 * Math.sin(temps * 3.2); }
  if (nc && !S.flags.couteauAvis) { S.flags.couteauAvis = 1; setTimeout(() => radio("Avant de sortir nager, ramasse ton couteau de plongée : il traîne par terre à l'arrière, près du sas. Approche-toi et appuie sur E."), 2500); }
  let best = null, bd = 1.05; for (const st of INT.stations) { if (st.id === "couteau" && !nc) continue; const dd = Math.hypot(P.x - st.p[0], P.z - st.p[1]); if (dd < bd) { bd = dd; best = st; } }
  INT.proche = INT.action ? null : best;
  INT.caisses.forEach((c, i) => (c.visible = i < sm.soute.length));
  for (const e of INT.ecrans) e.material.emissiveIntensity = 2 + Math.sin(temps * 3 + e.id) * 0.25;
}
function majSousMarinAuto(dt) {
  sm.vel = V.mul(sm.vel, Math.max(0, 1 - dt * 1.5)); sm.pos = V.add(sm.pos, V.mul(sm.vel, dt));
  collisions(sm.pos, etape() === 3 ? 1.5 : etape() === 2 ? 1.25 : 1.05);
  sm.helice += dt * 1.5; sm.tang *= 1 - dt; sm.roul = Math.sin(temps * 0.6) * 0.02;
  sm.batterie -= (dt / capBatterie()) * (0.3 + (sm.lum ? 0.06 : 0));
  verifierPression(dt);
  if (sm.batterie <= 0 || sm.coque <= 0) { sm.batterie = Math.max(0, sm.batterie); remontee(true); }
}
function verifierPression(dt) {
  const m = AB.prof(sm.pos[1]), lim = niv("coque");
  if (m > lim) {
    sm.coque -= dt * (0.015 + ((m - lim) / 1000) * 0.35);
    if (temps - sm.grince > 2.2 - Math.min(1.6, (m - lim) / 150)) { sm.grince = temps; AB.son.grince(1); secousse = Math.max(secousse, 0.25); }
    if (!sm.alerte) { sm.alerte = 1; toast("La coque n'est pas faite pour cette profondeur !", "rouge"); AB.son.alarme(); }
  } else if (m < lim - 30) sm.alerte = 0;
  POST.degat += ((m > lim ? 0.5 + Math.sin(temps * 6) * 0.2 : sm.coque < 0.3 || S.vie < 25 ? 0.25 : S.endu < 10 ? 0.15 : 0) - POST.degat) * Math.min(1, dt * 3);
  if (m > S.stats.profMax) S.stats.profMax = Math.round(m);
}
const alertes = {};
function alerte(cle, cond, reset, txt) { if (cond && !alertes[cle]) { alertes[cle] = 1; toast(txt, "rouge"); AB.son.alarme(); } else if (reset) alertes[cle] = 0; }
function majStats(dt) {
  S.faim = Math.max(0, S.faim - dt * (100 / 900) * (mode === "nage" ? 1.4 : 1));
  S.endu = Math.max(0, S.endu - dt * (100 / 1300 + (INT.court && mode === "interieur" ? 2.2 : 0)));
  let dv = 0;
  if (S.faim <= 0) dv -= 0.6;
  if (S.endu <= 0) dv -= 0.35;
  if (AB.prof(sm.pos[1]) > niv("coque")) dv -= 1.2;
  if (dv === 0 && S.faim > 50 && S.endu > 30) dv = 0.12;
  S.vie = Math.max(0, Math.min(100, S.vie + dv * dt));
  const poste = mode === "plongee" ? " (T pour quitter le poste)" : "";
  alerte("faim", S.faim < 20, S.faim > 35, "Tu as faim : va manger au frigo" + poste);
  alerte("endu", S.endu < 20, S.endu > 35, "Tu tombes de fatigue : va dormir dans la couchette" + poste);
  alerte("vie", S.vie < 30, S.vie > 45, "Ta santé est basse : soigne-toi à l'infirmerie" + poste);
  if (S.vie <= 0 && mode !== "cine") { S.vie = 0; remontee(true, "evanoui"); }
}
function majBarres() {
  if (!S) return;
  const b = (id, v, seuil) => { const e = $(id); $("i", e).style.width = Math.max(0, v) + "%"; $("b", e).textContent = Math.round(v); e.classList.toggle("alerte", v < seuil); };
  b("#barreVie", S.vie, 30); b("#barreFaim", S.faim, 20); b("#barreEndu", S.endu, 20);
  const bat = Math.max(0, sm.batterie), bb = $("#barreBat"); $("i", bb).style.width = bat * 100 + "%"; $("b", bb).textContent = Math.round(bat * 100) + "%"; bb.classList.toggle("alerte", bat < 0.2);
  const co = Math.max(0, sm.coque), bc = $("#barreCoque"); $("i", bc).style.width = co * 100 + "%"; $("b", bc).textContent = Math.round(co * 100) + "%"; bc.classList.toggle("alerte", co < 0.35);
}
function majHUDInt() {
  majBarres();
  const inv = $("#invite"), st = INT.proche;
  if (st) { inv.classList.remove("cache"); inv.classList.add("cliquable"); let extra = ""; if (st.id === "frigo") extra = ` <span style="opacity:.7">${S.vivres.rations} ration${S.vivres.rations > 1 ? "s" : ""}</span>`; if (st.id === "soins") extra = ` <span style="opacity:.7">${S.vivres.trousses} trousse${S.vivres.trousses > 1 ? "s" : ""}</span>`; inv.innerHTML = `${tactile ? "" : "<kbd>E</kbd>"} ${st.txt}${extra}`; }
  else { inv.classList.add("cache"); inv.classList.remove("cliquable"); }
  const m = AB.prof(sm.pos[1]); $("#profTxt").textContent = fmt(m) + " m";
}
function actionInt(duree, anim, fin) { INT.action = { t: duree, fin }; persoInt().jouer(anim || "Interact", 0.2, true); }
function interagir() {
  const st = INT.proche; if (!st || INT.action || mode !== "interieur") return;
  const V0 = S.vivres;
  if (st.id === "pilote") return prendreCommandes();
  if (st.id === "couteau") { actionInt(0.9, "Interact", () => { SV.ajouter(S, "couteau", 1); majBarreInv(); AB.son.bip(1300, 0.08, 0.05); toast("🔪 Couteau de plongée récupéré : tu peux couper algues, coraux et éponges", ""); sauver(true); }); return; }
  if (st.id === "frigo") { if (V0.rations <= 0) { toast("Le frigo est vide : achète des rations à la surface", "rouge"); return; } actionInt(1.4, "Interact", () => { V0.rations--; S.faim = Math.min(100, S.faim + 35); S.vie = Math.min(100, S.vie + 3); AB.son.bip(700, 0.08, 0.05); toast(`Une ration avalée · faim ${Math.round(S.faim)}`, "vert"); }); return; }
  if (st.id === "cuisine") { if (V0.rations < 2) { toast("Il faut 2 rations pour cuisiner un ragoût", "rouge"); return; } toast("Le ragoût mijote…", ""); actionInt(3.2, "Interact", () => { V0.rations -= 2; S.faim = 100; S.vie = Math.min(100, S.vie + 20); S.endu = Math.min(100, S.endu + 10); AB.son.tresor(); toast("Un vrai repas chaud ! Faim 100 · +20 vie", "vert"); }); return; }
  if (st.id === "soins") { if (V0.trousses <= 0) { toast("Plus de trousse de soins : il y en a à la surface", "rouge"); return; } actionInt(1.6, "Interact", () => { V0.trousses--; S.vie = Math.min(100, S.vie + 50); AB.son.bip(1000, 0.1, 0.05); toast(`Bandages et antiseptique · vie ${Math.round(S.vie)}`, "vert"); }); return; }
  if (st.id === "carte") { ouvrirCarte(); return; }
  if (st.id === "soute") { toast(sm.soute.length ? "Soute : " + sm.soute.map((x) => AB.TYPES_TRESOR[x.type].nom).join(", ") : "La soute est vide pour l'instant", ""); return; }
  if (st.id === "lit") dormir();
  if (st.id === "etabli") ouvrirSac("fab", true);
  if (st.id === "sas") sortirNager();
}
function dormir() {
  const P = INT.perso; const c0 = V.add(INT0, [2.5, 1.2, 0.2]);
  lancerCine([{ d: 4, st: `<b>REPOS</b>${nomPerso()} dort quelques heures dans la couchette. Le Nautile veille.`,
    maj: (k) => { POST.noir = k < 0.25 ? k / 0.25 : k > 0.8 ? (1 - k) / 0.2 : 1; },
    cam: (k) => ({ pos: V.add(c0, [-1.4 + k * 0.3, 0.6, -1.4]), cible: V.add(INT0, [2.5, 0.9, 1.4]), fov: 60 }) }],
  () => { POST.noir = 0; S.endu = 100; S.vie = Math.min(100, S.vie + 15); S.faim = Math.max(0, S.faim - 12); sm.batterie = Math.max(0.02, sm.batterie - 0.03); Object.assign(P, { x: 2.5, z: 0.45, lacet: -Math.PI / 2 }); cam.lacetOff = -Math.PI / 2; sauver(true); toast("Bien reposé · endurance 100", "vert"); }, { ensuite: "interieur" });
}

/* =========================================================
   NAGE, RÉCOLTE, INVENTAIRE ET FABRICATION
   ========================================================= */
const nageur = { pos: [0, 0, 0], vel: [0, 0, 0], lacet: 0, tilt: 0.3, o2: 75, cible: null, prog: 0, grince: 0, averti: 0 };
const recoltes = new Set(), cachesDecor = [];
let selBarre = 0, sacOuvert = false, sacOnglet = "sac", sacChoix = null, sacAtelier = false, barreHTML = "";
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
function positionSas() { const q = Q.euler(sm.lacet, 0, 0); return V.add(sm.pos, Q.rot(q, [-SUB.userData.L / 2 - 1.8, -0.1, 0])); }
const kPerso = () => (S && S.perso) || "femme";
function sortirNager() {
  if (fondu || enPause || !S || cine) return;
  if (mode !== "interieur" && mode !== "plongee") return;
  if (V.len(sm.vel) > 1.8) { toast("Ralentis le Nautile avant d'ouvrir le sas", "rouge"); return; }
  const lim = SV.profNage(S), m = AB.prof(sm.pos[1]);
  if (m > lim + 200) { toast(`Trop profond pour nager : ta tenue tient ${fmt(lim)} m. Fabrique une meilleure combinaison.`, "rouge"); AB.son.alarme(); return; }
  const niv = NG.niveauTenue(S.inv), eq = EQUIP_INT[kPerso()], P = INT.perso, perso = persoInt(), nom = nomPerso();
  const tenue = ["sa combinaison", "sa combinaison isotherme", "son scaphandre pressurisé", "son exo-armure"][niv];
  sm.vel = [0, 0, 0];
  const demarrer = () => {
    Object.assign(P, { x: -6.15, z: 0.15, lacet: Math.PI }); for (const k in PERSO_INT) PERSO_INT[k].obj.visible = PERSO_INT[k] === perso;
    perso.obj.position.set(P.x, 0, P.z); perso.obj.rotation.set(0, P.lacet, 0); perso.jouer("Interact", 0.2);
    const sas = V.add(INT0, [-7.6, 1.1, 0]);
    lancerCine([
      { d: 3.2, st: `<b>PRÉPARATION</b>${nom} enfile ${tenue}, la bouteille et les palmes.`,
        debut: () => { AB.son.bip(520, 0.08, 0.05); },
        maj: (k, dt) => { eq.regler(niv, k); perso.obj.position.set(P.x, 0, P.z); perso.obj.rotation.set(0, Math.PI - 0.9 + k * 0.5, 0); if (k > 0.35 && !perso._a2) { perso._a2 = 1; perso.jouer("Interact", 0.3, true); AB.son.bip(380, 0.1, 0.06); } if (k > 0.78 && !perso._a3) { perso._a3 = 1; perso.jouer("Idle", 0.4); AB.son.bip(900, 0.05, 0.05); } perso.maj(dt || 0); },
        cam: (k) => { const a = 2.55 - k * 0.55, c = V.add(INT0, [P.x, 1.1, P.z]); return { pos: V.add(c, [Math.cos(a) * 1.75, 0.3 - k * 0.1, Math.sin(a) * 1.75]), cible: V.add(c, [0, 0.05 + k * 0.12, 0]), fov: 52 }; } },
      { d: 2.2, st: `<b>LE SAS</b>Le sas se remplit. ${nom} vérifie son détendeur.`,
        debut: () => { perso._a2 = perso._a3 = 0; AB.son.bulles(26); POST.flashCol = [0.15, 0.55, 1]; },
        maj: (k, dt) => { eq.regler(niv, 1); perso.obj.position.set(P.x - k * 0.9, 0, P.z); perso.obj.rotation.set(0, Math.PI, 0); perso.jouer("Walk", 0.3); perso.maj(dt || 0); POST.flash = 0.18 * Math.sin(Math.min(1, k) * Math.PI); if (Math.random() < 0.7) emettreBulles(V.add(sas, [Math.random() * 0.8, -0.9 + k * 1.6, (Math.random() - 0.5) * 1.6]), 2, 0.3, 1.4); POST.noir = lisse(0.7, 1, k); },
        cam: (k) => ({ pos: V.add(INT0, [-4.2 + k * 0.4, 1.55, -0.9]), cible: V.add(sas, [0, -0.1, 0]), fov: 58 }) },
    ], () => { perso._a2 = perso._a3 = 0; POST.noir = 0; POST.flash = 0; passerEnNage(niv); }, { ensuite: "interieur" });
  };
  if (mode === "plongee") transition(() => { entrerInterieur({ x: -6.15, z: 0.15, lacet: Math.PI }); demarrer(); });
  else demarrer();
}
function passerEnNage(niv) {
  const k = kPerso();
  EQUIP_INT[k].regler(niv, 0); EQUIP_EXT[k].regler(niv, 1);
  mode = "nage"; document.body.classList.remove("interieur"); document.body.classList.add("nage");
  nageur.pos = positionSas(); nageur.vel = [0, 0, 0]; nageur.lacet = sm.lacet + Math.PI; nageur.tilt = 0.35; nageur.o2 = SV.capO2(S); nageur.cible = null; nageur.prog = 0; nageur.bulle = temps + 1;
  alertes.o2 = 0; alertes.profN = 0; alertes.lien = 0;
  cam.lacetOff = nageur.lacet + Math.PI * 0.75; cam.tangOff = 0.15; cam.pos = V.add(nageur.pos, [-Math.cos(cam.lacetOff) * 2.5, 0.6, Math.sin(cam.lacetOff) * 2.5]); cam.cible = nageur.pos.slice();
  pilotePose = { surPont: false, nage: true };
  emettreBulles(nageur.pos, 40, 0.9, 1.2); AB.son.bulles(18);
  $("#hud").classList.remove("off"); $("#tactile").style.display = ""; $("#cible").classList.add("cache");
  const lim = SV.profNage(S); if (AB.prof(sm.pos[1]) > lim) toast(`Au-delà de ${fmt(lim)} m, la pression te blesse : fais vite`, "rouge");
  if (!S.flags.nage1) { S.flags.nage1 = 1; setTimeout(() => radio("Je te vois sur le sonar. Surveille ton air : quand la jauge baisse, reviens vers le sas du Nautile."), 4500); banniere("À l'eau !", tactile ? "Maintiens SCAN près des algues, coraux et rochers pour récolter" : "Maintiens E près des algues, coraux et rochers pour récolter"); }
  afficherTuto(); majBarreInv(); majBoutonsT();
}
function rentrerABord() {
  if (mode !== "nage" || fondu || enPause || cine) return;
  if (V.dist(nageur.pos, sm.pos) > SUB.userData.L / 2 + 3.5) { toast("Rapproche-toi du Nautile pour remonter à bord", ""); return; }
  const k = kPerso(), niv = NG.niveauTenue(S.inv), eq = EQUIP_INT[k], P = INT.perso, perso = persoInt();
  emettreBulles(nageur.pos, 30, 0.8, 1.2); AB.son.bulles(14);
  document.body.classList.remove("nage"); pilotePose = { surPont: false }; EQUIP_EXT[k].regler(niv, 0);
  mode = "interieur"; document.body.classList.add("interieur");
  Object.assign(P, { x: -6.9, z: 0.1, lacet: 0 }); for (const kk in PERSO_INT) PERSO_INT[kk].obj.visible = PERSO_INT[kk] === perso;
  INT.groupe.visible = true; hubPret = false;
  lancerCine([{ d: 2.6, st: `<b>RETOUR À BORD</b>Le sas se vide. ${nomPerso()} retire son équipement.`,
    debut: () => { AB.son.bulles(20); perso.jouer("Interact", 0.2, true); },
    maj: (kk, dt) => { eq.regler(niv, 1 - lisse(0.25, 1, kk)); perso.obj.position.set(P.x + kk * 0.7, 0, P.z); perso.obj.rotation.set(0, 0.3, 0); perso.maj(dt || 0); POST.noir = 1 - lisse(0, 0.25, kk); },
    cam: (kk) => { const c = V.add(INT0, [P.x + kk * 0.7, 1.2, P.z]); return { pos: V.add(c, [1.9, 0.25, 1.1 - kk * 0.3]), cible: c, fov: 52 }; } }],
  () => { POST.noir = 0; eq.regler(niv, 0); entrerInterieur({ x: -6.2, z: 0.1, lacet: 0 }); toast("De retour à bord · air rechargé", "vert"); sauver(true); }, { ensuite: "interieur" });
}
function poserPlongeur(P, hub) {
  const qy = new THREE.Quaternion().setFromAxisAngle(Y_AXE, nageur.lacet), qt = new THREE.Quaternion().setFromAxisAngle(Z_AXE, -nageur.tilt);
  PILOTE.quaternion.copy(qy).multiply(qt); PILOTE.scale.setScalar(1);
  const c = new THREE.Vector3(0, PILOTE_H * 0.5, 0).applyQuaternion(PILOTE.quaternion);
  PILOTE.position.set(nageur.pos[0] - c.x, nageur.pos[1] - c.y, nageur.pos[2] - c.z);
  if (!hub) {
    const vit = V.len(nageur.vel), nom = vit < 0.3 ? "Flotte" : nageur.vel[1] > 0.8 ? "Nage" : "Palmes";
    P.jouer(nom, 0.45); const a = P.actions[nom]; if (a) a.timeScale = nom === "Flotte" ? 1 : 0.65 + vit * 0.22;
    const eq = EQUIP_EXT[kPerso()], b = eq && eq.bouche;
    if (b && temps > (nageur.bulle || 0)) { nageur.bulle = temps + 3 + Math.random() * 1.5; const w = b.getWorldPosition(new THREE.Vector3()); emettreBulles([w.x, w.y, w.z], 9, 0.1, 1.1); if (Math.random() < 0.5) AB.son.bulles(4); }
  }
}
function majNage(dt) {
  const k = lireClavier();
  let av = k.av, la = -k.to, mo = k.mo;
  if (ent.tjx || ent.tjy) { av = -ent.tjy; la = ent.tjx; }
  if (tBoutons.monte) mo = 1; if (tBoutons.descend) mo = -1;
  ent.scan = k.scan || tBoutons.scan;
  const yaw = cam.lacetOff, f = [Math.cos(yaw), 0, -Math.sin(yaw)], r = [Math.sin(yaw), 0, Math.cos(yaw)];
  let dir = [f[0] * av + r[0] * la, mo - Math.sin(cam.tangOff) * av * 0.5, f[2] * av + r[2] * la];
  const n = V.len(dir); if (n > 1) dir = V.mul(dir, 1 / n);
  const vmax = 2.3 * SV.vitNage(S) * (S.endu < 15 ? 0.6 : 1);
  nageur.vel = V.lerp(nageur.vel, V.mul(dir, vmax), Math.min(1, dt * 2.4));
  nageur.pos = V.add(nageur.pos, V.mul(nageur.vel, dt));
  collisions(nageur.pos, 0.35);
  const dSub = V.dist(nageur.pos, sm.pos), LIEN = 34;
  if (dSub > LIEN) { const u = V.norm(V.sub(nageur.pos, sm.pos)); nageur.pos = V.add(sm.pos, V.mul(u, LIEN)); nageur.vel = V.mul(nageur.vel, 0.4); }
  alerte("lien", dSub > LIEN - 3, dSub < LIEN - 8, "Câble de sécurité au bout : reviens vers le Nautile");
  const vit = V.len(nageur.vel);
  if (vit > 0.3) { const c = Math.atan2(-nageur.vel[2], nageur.vel[0]); let d = c - nageur.lacet; d = Math.atan2(Math.sin(d), Math.cos(d)); nageur.lacet += d * Math.min(1, dt * 6); }
  nageur.tilt += ((vit > 0.3 ? 1.45 - Math.max(-0.7, Math.min(0.7, nageur.vel[1] * 0.35)) : 0.35) - nageur.tilt) * Math.min(1, dt * 2.2);
  // air, pression, effort
  const m = AB.prof(nageur.pos[1]), lim = SV.profNage(S), trop = m > lim, cap = SV.capO2(S);
  nageur.o2 -= dt * (1 + vit * 0.12) * (trop ? 1.8 : 1);
  if (nageur.o2 <= 0) { nageur.o2 = 0; S.vie = Math.max(0, S.vie - dt * 7); POST.degat = Math.max(POST.degat, 0.55); }
  if (trop) { S.vie = Math.max(0, S.vie - dt * (1.5 + (m - lim) / 120)); POST.degat = Math.max(POST.degat, 0.35 + Math.sin(temps * 6) * 0.1); if (temps - nageur.grince > 2.4) { nageur.grince = temps; AB.son.grince(0.5); } }
  else POST.degat += ((nageur.o2 < cap * 0.15 ? 0.3 : 0) - POST.degat) * Math.min(1, dt * 3);
  alerte("o2", nageur.o2 < cap * 0.25, nageur.o2 > cap * 0.4, "Réserve d'air faible : rentre au Nautile ou utilise une bouteille");
  alerte("profN", trop, m < lim - 20, `Trop profond pour ta tenue (${fmt(lim)} m) : la pression te blesse`);
  S.endu = Math.max(0, S.endu - dt * vit * 0.05);
  if (m > S.stats.profMax) S.stats.profMax = Math.round(m);
  if (Math.random() < dt * (1.5 + vit * 1.5)) emettreBulles(V.add(nageur.pos, [Math.cos(nageur.lacet) * 0.3, 0.3, -Math.sin(nageur.lacet) * 0.3]), 1, 0.12, 0.7);
  majRecolte(dt);
  majSousMarinAuto(dt);
  // caméra derrière le plongeur
  if (!drag && Math.abs(av) > 0.2) { let dc = nageur.lacet - cam.lacetOff; dc = Math.atan2(Math.sin(dc), Math.cos(dc)); cam.lacetOff += dc * dt * 0.8; }
  const tg = V.add(nageur.pos, [0, 0.25, 0]), cf = [Math.cos(cam.lacetOff), 0, -Math.sin(cam.lacetOff)], d = 2.5 * (cam.dist / 9), ct = Math.cos(cam.tangOff), st = Math.sin(cam.tangOff);
  const eye = [tg[0] - cf[0] * d * ct, tg[1] + d * st + 0.25, tg[2] - cf[2] * d * ct];
  const se = AB.sol(eye[0], eye[2]); if (eye[1] < se + 0.5) eye[1] = se + 0.5; if (eye[1] > -0.8) eye[1] = -0.8;
  if (window.__camF) { const v = window.__camF(nageur); cam.pos = v.pos; cam.cible = v.cible; }
  else { cam.pos = V.lerp(cam.pos, eye, 1 - Math.exp(-dt * 6)); cam.cible = V.lerp(cam.cible, V.add(tg, [cf[0] * 0.9, 0, cf[2] * 0.9]), 1 - Math.exp(-dt * 8)); }
  cam.fov = 64;
}
// ---------- récolte ----------
function chercherRecolte() {
  const p = nageur.pos; let best = null, bd = 1.7;
  for (const type in SV.RECOLTE_DECOR) {
    const l = AB.PLACEMENTS[type]; if (!l) continue;
    const def = SV.RECOLTE_DECOR[type], [a, b] = fenetreZ(l, p[2] - 6, p[2] + 6), roche = ROCHES[type];
    for (let i = a; i < b; i++) {
      const it = l[i], cle = type + ":" + i; if (recoltes.has(cle)) continue;
      const q = [it.p[0], it.p[1] + (SV.HAUT_DECOR[type] ?? 0.45) * it.e, it.p[2]];
      const dd = V.dist(p, q) - (roche ? 0.9 * it.e : type === "cheminee" ? 1.4 * it.e : 0.35 * it.e);
      if (dd < bd) { bd = dd; best = { k: "d", type, it, cle, q, def }; }
    }
  }
  if (S.inv.filet) for (const c of AB.FAUNE) {
    if (c.loin || c.cache > temps || Math.abs(c.p[2] - p[2]) > 5) continue;
    const res = SV.recolteFaune(c.esp); if (!res) continue;
    const dd = V.dist(p, c.p) - 0.4 * c.e - 0.5; if (dd < bd) { bd = dd; best = { k: "f", c, res, q: c.p, cle: "f" }; }
  }
  return best;
}
function infoRecolte(c) {
  if (c.k === "f") return { res: c.res, n: 1, outil: "filet", duree: 0.45 };
  let [res, n, outil] = c.def;
  if (ROCHES[c.type] && AB.prof(c.it.p[1]) > 1700) { res = "nodule"; n = 1; outil = "pioche"; }
  return { res, n, outil, duree: outil === "pioche" ? 1.5 : ROCHES[c.type] ? 1.2 : 0.8 };
}
function majRecolte(dt) {
  const c = chercherRecolte();
  if (!c || !nageur.cible || c.cle !== nageur.cible.cle || c.c !== nageur.cible.c) nageur.prog = 0;
  nageur.cible = c; if (!c) return;
  const inf = (c.inf = infoRecolte(c));
  c.manque = inf.outil && !SV.qte(S, inf.outil) ? inf.outil : null;
  if (c.manque) { if (ent.scan && !nageur.averti) { nageur.averti = 1; toast(`Il te faut : ${SV.OBJETS[c.manque].ico} ${SV.OBJETS[c.manque].nom}${c.manque === "couteau" ? " (il est par terre dans le Nautile, près du sas)" : ""}`, "rouge"); } if (!ent.scan) nageur.averti = 0; return; }
  if (ent.scan) {
    if (nageur.prog === 0) AB.son.bip(900, 0.04, 0.04);
    nageur.prog += dt / inf.duree;
    if (Math.random() < dt * 12) emettreBulles(c.q, 1, 0.3, 0.6);
    if (nageur.prog >= 1) { nageur.prog = 0; recolter(c, inf); }
  } else nageur.prog = Math.max(0, nageur.prog - dt * 2);
}
function recolter(c, inf) {
  SV.ajouter(S, inf.res, inf.n);
  if (c.k === "f") c.c.cache = temps + 120;
  else { recoltes.add(c.cle); if (c.def[3]) cacherDecor(c.type, c.it); }
  if (inf.res === "gel" && !S.inv.combinaison) { S.vie = Math.max(0, S.vie - 4); toast("Aïe, ça pique ! (une combinaison protège)", "rouge"); }
  AB.son.bip(1250, 0.06, 0.05); setTimeout(() => AB.son.bip(1650, 0.07, 0.05), 70);
  const col = { res: [0.6, 2.2, 1.7] }.res;
  for (let i = 0; i < 16; i++) etincelles.push({ p: c.q.slice(), v: [(Math.random() - 0.5) * 2.5, Math.random() * 2.5, (Math.random() - 0.5) * 2.5], s: 0.16, vie: 0.7 + Math.random() * 0.5, c: col, type: 1 });
  S.stats.recoltes = (S.stats.recoltes || 0) + inf.n;
  popInv(inf.res, inf.n); tuto("recolte");
}
function cacherDecor(type, it) {
  const e = DECOR_PAR_TYPE[type]; if (!e) return;
  for (const ch of e.chunks) { const i = ch.l.indexOf(it); if (i < 0) continue; const m0 = new THREE.Matrix4(); ch.mesh.getMatrixAt(i, m0); cachesDecor.push([ch.mesh, i, m0]); ch.mesh.setMatrixAt(i, ZERO_M); ch.mesh.instanceMatrix.needsUpdate = true; return; }
}
function restaurerDecors() {
  for (const [m, i, m0] of cachesDecor) { m.setMatrixAt(i, m0); m.instanceMatrix.needsUpdate = true; }
  cachesDecor.length = 0; recoltes.clear();
}
// ---------- HUD de la nage ----------
function majHUDNage() {
  const m = AB.prof(nageur.pos[1]), lim = SV.profNage(S), MAXJ = 4300;
  $("#profTxt").textContent = fmt(m) + " m"; $("#profTxt").classList.toggle("danger", m > lim);
  $("#zoneTxt").textContent = AB.zoneDe(m).nom; $("#limTxt").textContent = `Tenue : ${fmt(lim)} m max`;
  $("#jaugeCurseur").style.top = Math.min(100, (m / MAXJ) * 100) + "%"; $("#jaugeLimite").style.top = Math.min(100, (lim / MAXJ) * 100) + "%";
  majBarres();
  const cap = SV.capO2(S), b = $("#barreO2"); $("i", b).style.width = (nageur.o2 / cap) * 100 + "%"; $("b", b).textContent = Math.ceil(nageur.o2) + " s"; b.classList.toggle("alerte", nageur.o2 < cap * 0.25);
  const inv = $("#invite"), dSub = V.dist(nageur.pos, sm.pos), pr = plusProche();
  let txt = "";
  if (dSub < SUB.userData.L / 2 + 3.5) txt = `${tactile ? "" : "<kbd>X</kbd>"} Remonter à bord du Nautile`;
  else if (pr) txt = pr.k === "m" ? `${tactile ? "" : "<kbd>F</kbd>"} Prendre : ${pr.o.nom}` : `${tactile ? "" : "<kbd>F</kbd>"} Ramasser : ${AB.TYPES_TRESOR[pr.o.type].nom} <span style="color:var(--or)">${fmt(AB.TYPES_TRESOR[pr.o.type].valeur)}</span>`;
  if (txt) { inv.classList.remove("cache"); if (inv.innerHTML !== txt) inv.innerHTML = txt; } else inv.classList.add("cache");
  const cb = $("#cible"), c = nageur.cible;
  if (c && c.inf) {
    const s = projeter(c.q);
    if (s) {
      cb.classList.remove("cache"); cb.style.transform = `translate(${s[0]}px, ${s[1]}px)`;
      const o = SV.OBJETS[c.inf.res];
      const h = c.manque ? `${o.ico} ${o.nom}<small style="color:var(--corail)">il faut : ${SV.OBJETS[c.manque].nom}</small>` : `${o.ico} ${o.nom} ×${c.inf.n}<small>${tactile ? "maintiens SCAN" : "maintiens E"}</small>`;
      const nm = $(".nom", cb); if (nm.innerHTML !== h) nm.innerHTML = h;
      $("#anneau").style.strokeDashoffset = 188.5 * (1 - nageur.prog); cb.style.opacity = c.manque ? 0.55 : 1;
    } else cb.classList.add("cache");
  } else cb.classList.add("cache");
  const z = AB.zoneDe(m); if (zoneAff !== z.id) { zoneAff = z.id; AB.son.accord(AB.ZONES.indexOf(z)); }
}
// ---------- barre d'objets ----------
function majBarreInv() {
  if (!S) return; SV.invInit(S);
  const h = SV.htmlBarre(S, selBarre, tactile);
  if (h !== barreHTML) { barreHTML = h; $("#barreInv").innerHTML = h; }
}
function popInv(id, n) {
  majBarreInv();
  const i = S.barre.indexOf(id), el = i >= 0 ? $(`#barreInv [data-slot="${i}"]`) : $("#barreInv");
  if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  const r = (el || $("#barreInv")).getBoundingClientRect(), g = document.createElement("div");
  g.className = "gainInv"; g.innerHTML = `+${n} <span>${SV.OBJETS[id].ico}</span>`; g.style.left = r.left + r.width / 2 + "px"; g.style.top = r.top + "px";
  $("#hud").appendChild(g); setTimeout(() => g.remove(), 1300);
}
function utiliserSlot(i) { const id = S && S.barre[i]; selBarre = i; if (id) utiliserObjet(id); else majBarreInv(); }
const EFFET_TXT = { faim: "faim", vie: "vie", endu: "endurance" };
function utiliserObjet(id) {
  const o = SV.OBJETS[id]; if (!o || !S || SV.qte(S, id) <= 0) return;
  if (o.cat !== "conso") { toast(`${o.ico} ${o.nom} : ${o.desc}`, ""); majBarreInv(); return; }
  const e = o.effet, enPlongee = mode === "interieur" || mode === "plongee" || mode === "nage";
  if (e.o2 && mode !== "nage") { toast("La bouteille s'utilise pendant la nage", ""); return; }
  if ((e.coque || e.bat) && !enPlongee) { toast("À utiliser pendant une plongée", ""); return; }
  if (e.coque && sm.coque > 0.97) { toast("La coque est intacte", ""); return; }
  if (e.bat && sm.batterie > 0.97) { toast("La batterie est pleine", ""); return; }
  if (!e.o2 && !e.coque && !e.bat && (!e.faim || S.faim > 97) && (!e.vie || S.vie > 97) && (!e.endu || S.endu > 97)) { toast("Tu n'en as pas besoin pour l'instant", ""); return; }
  if (e.faim) S.faim = Math.min(100, S.faim + e.faim);
  if (e.vie) S.vie = Math.min(100, S.vie + e.vie);
  if (e.endu) S.endu = Math.min(100, S.endu + e.endu);
  if (e.o2) nageur.o2 = Math.min(SV.capO2(S), nageur.o2 + SV.capO2(S) * e.o2);
  if (e.coque) sm.coque = Math.min(1, sm.coque + e.coque);
  if (e.bat) sm.batterie = Math.min(1, sm.batterie + e.bat);
  SV.retirer(S, id, 1); AB.son.bip(780, 0.07, 0.05);
  toast(`${o.ico} ${o.nom} · ${Object.entries(e).map(([k, v]) => (EFFET_TXT[k] ? `${EFFET_TXT[k]} ${Math.round(k === "faim" ? S.faim : k === "vie" ? S.vie : S.endu)}` : k === "o2" ? "air rechargé" : k === "coque" ? `coque ${Math.round(sm.coque * 100)} %` : `batterie ${Math.round(sm.batterie * 100)} %`)).join(" · ")}`, "vert");
  majBarreInv(); majBarres(); if (sacOuvert) dessinerSac(); if (mode === "base") majBase();
}
$("#barreInv").addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-slot]"); if (!b) return; e.preventDefault(); AB.son.demarrer(); utiliserSlot(+b.dataset.slot); });
// ---------- sac et fabrication ----------
function ouvrirSac(onglet, atelier = false) {
  if (!S || sacOuvert) return; SV.invInit(S);
  sacOuvert = true; sacOnglet = onglet || "sac"; sacAtelier = atelier || mode === "base"; sacChoix = null;
  if (mode !== "base") enPause = true;
  $("#sacM").classList.remove("cache"); dessinerSac(); AB.son.bip(900, 0.03, 0.04);
}
function fermerSac() { sacOuvert = false; $("#sacM").classList.add("cache"); if (mode !== "base") enPause = false; majBarreInv(); }
function dessinerSac() { const C = $("#sacC"); C.innerHTML = SV.htmlSac(S, { onglet: sacOnglet, atelier: sacAtelier, choix: sacChoix }); brancherSac(C, dessinerSac); }
function brancherSac(C, redessiner) {
  $$("[data-sac]", C).forEach((b) => (b.onclick = () => { sacOnglet = b.dataset.sac; redessiner(); }));
  $$("[data-obj]", C).forEach((b) => (b.onclick = () => { sacChoix = b.dataset.obj; redessiner(); }));
  $$("[data-utiliser]", C).forEach((b) => (b.onclick = () => { utiliserObjet(b.dataset.utiliser); redessiner(); }));
  $$("[data-epingle]", C).forEach((b) => (b.onclick = () => { const id = b.dataset.epingle, i = S.barre.indexOf(id); if (i >= 0) S.barre[i] = null; else if (S.barre.includes(null)) SV.epingler(S, id); else toast("La barre est pleine : retires-en un objet", ""); majBarreInv(); redessiner(); }));
  $$("[data-fab]", C).forEach((b) => (b.onclick = () => {
    const r = SV.RECETTES.find((x) => x.id === b.dataset.fab);
    if (!SV.fabriquer(S, r)) return;
    const o = SV.OBJETS[r.id]; AB.son.tresor(); toast(`${o.ico} ${o.nom} fabriqué${o.cat === "outil" ? " : " + o.desc : ""}`, "vert");
    S.stats.fabrications = (S.stats.fabrications || 0) + 1; sauver(true); majBarreInv(); redessiner();
    const el = $(`[data-fab="${r.id}"]`, C); if (el) { const card = el.closest(".recette"); card && card.classList.add("flash"); }
  }));
}
$("#sacFermer").onclick = () => fermerSac();
$("#sacM").addEventListener("pointerdown", (e) => { if (e.target.id === "sacM") fermerSac(); });

/* ---------- Pause, carte, réglages ---------- */
function basculerPause(force) {
  enPause = force ?? !enPause;
  $("#pause").classList.toggle("cache", !enPause);
  if (enPause) $("#aideTouches").innerHTML = tactile ? `<span>Manette</span><span>avancer, tourner</span><span>▲ ▼</span><span>monter, descendre</span><span>SCAN</span><span>maintenir sur une espèce</span><span>Glisser</span><span>tourner la caméra</span>`
    : `<kbd>Z Q S D</kbd><span>avancer, tourner</span><kbd>Espace / Maj</kbd><span>monter, descendre</span><kbd>E</kbd><span>scanner (maintenir)</span><kbd>F</kbd><span>ramasser</span><kbd>R</kbd><span>sonar</span><kbd>L / U</kbd><span>projecteurs / UV</span><kbd>M</kbd><span>carte</span><kbd>Souris</kbd><span>caméra, molette : zoom</span>`;
}
$("#btnMenu").onclick = () => basculerPause(true);
$("#btnReprendre").onclick = () => basculerPause(false);
$("#btnSauver").onclick = () => sauver();
$("#btnRemonter").onclick = () => { basculerPause(false); remontee(false); };
$("#btnCartePause").onclick = () => ouvrirCarte();
$("#btnQuitterMenu").onclick = async () => { const r = await dialogue({ titre: "Retour au menu", texte: "Sauvegarder avant de quitter ?", boutons: [{ txt: "Sauvegarder et quitter", plein: true }, { txt: "Quitter sans sauvegarder" }, { txt: "Annuler" }] }); if (r === 2) return; if (r === 0) sauver(true); basculerPause(false); allerTitre(); };
$("#btnSurface").onclick = () => remontee(false);
function ouvrirCarte() {
  if (!S) return;
  $("#carteM").classList.remove("cache"); dessinerCarte($("#carteC"));
}
function dessinerCarte(cv) {
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  const img = ctx.createImageData(W, H);
  const zx = (x) => ((x + 160) / 320) * W, zz = (z) => ((z + 60) / 2560) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const wx = (x / W) * 320 - 160, wz = (y / H) * 2560 - 60, h = AB.sol(wx, wz), p = Math.min(1, -h / 1050), k = (y * W + x) * 4, vu = S.stats.profMax >= -h * 4 - 80, f = vu ? 1 : 0.22; img.data[k] = (20 + (1 - p) * 70) * f; img.data[k + 1] = (60 + (1 - p) * 160) * f; img.data[k + 2] = (110 + (1 - p) * 130) * f; img.data[k + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  ctx.font = "600 11px 'Sora', sans-serif"; ctx.textAlign = "left";
  for (const s of SPOTS) if (S.stats.profMax >= s.req) { ctx.fillStyle = "#5ff7ff"; ctx.beginPath(); ctx.arc(zx(s.x), zz(s.z), 4, 0, 7); ctx.fill(); ctx.fillText(s.nom, zx(s.x) + 7, zz(s.z) + 4); }
  for (const s of AB.SANCTUAIRES) if (S.sanct[s.id]) { ctx.fillStyle = S.sanct[s.id].fait ? "#7dffb0" : "#c08aff"; ctx.fillRect(zx(s.x) - 4, zz(s.z) - 4, 8, 8); ctx.fillText(s.nom, zx(s.x) + 7, zz(s.z) + 4); }
  if (S.flags.epave) { ctx.fillStyle = "#ffcf4a"; ctx.fillText("✕ San Lucar", zx(AB.EPAVE[0]) + 6, zz(AB.EPAVE[1])); }
  if (mode === "plongee" || mode === "interieur" || mode === "nage") { ctx.fillStyle = "#ff6a4a"; ctx.beginPath(); ctx.arc(zx(sm.pos[0]), zz(sm.pos[2]), 5, 0, 7); ctx.fill(); }
}
$("#btnFermerCarte").onclick = () => $("#carteM").classList.add("cache");
function ouvrirReglages() { const m = $("#reglagesM"); m.classList.remove("cache"); $$(".choix", m).forEach((c) => { const k = c.dataset.r; $$("button", c).forEach((b) => b.classList.toggle("on", String(META.reg[k]) === b.dataset.v)); }); }
$$("#reglagesM .choix").forEach((c) => c.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const k = c.dataset.r; META.reg[k] = k === "qualite" ? b.dataset.v : +b.dataset.v; sauverMeta(); AB.son.vol = META.reg.son ? 0.8 : 0; ouvrirReglages(); if (k === "qualite") toast("La qualité s'appliquera au prochain lancement", ""); }));
$("#btnFermerReglages").onclick = () => $("#reglagesM").classList.add("cache");
$("#btnReglages").onclick = ouvrirReglages; $("#btnReglagesBase").onclick = ouvrirReglages;

/* =========================================================
   TUTORIEL
   ========================================================= */
const TUTO = [
  { id: "marcher", txt: tactile ? "Tu es à bord du Nautile. Déplace-toi avec la manette." : "Tu es à bord du Nautile. Déplace-toi avec <kbd>Z</kbd> <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd>, <kbd>Maj</kbd> pour courir, souris pour regarder." },
  { id: "commandes", txt: tactile ? "Va au poste de pilotage, à l'avant, et touche « Prendre les commandes »." : "Va au poste de pilotage, à l'avant, et appuie sur <kbd>E</kbd> pour prendre les commandes." },
  { id: "bouger", txt: tactile ? "Avance et tourne avec la manette à gauche." : "Tu pilotes ! Avance et tourne avec <kbd>Z</kbd> <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd> (ou les flèches)." },
  { id: "vertical", txt: tactile ? "Monte et descends avec ▲ et ▼." : "Monte avec <kbd>Espace</kbd>, descends avec <kbd>Maj</kbd>. Maintiens <kbd>Maj</kbd> pour plonger vite." },
  { id: "camera", txt: tactile ? "Glisse le doigt sur l'écran pour tourner la caméra." : "Clique-glisse avec la souris pour tourner la caméra. Molette : zoom." },
  { id: "scan", txt: tactile ? "Vise un poisson ou un corail et maintiens SCAN pour l'ajouter au carnet." : "Vise un poisson ou un corail et maintiens <kbd>E</kbd> pour le scanner : il rejoint ton carnet." },
  { id: "tresor", txt: tactile ? "Les étincelles dorées sont des trésors : approche-toi, touche NAGER pour sortir du Nautile, puis PRENDRE." : "Les étincelles dorées sont des trésors : approche-toi, appuie sur <kbd>X</kbd> pour sortir nager, puis <kbd>F</kbd> pour le ramasser. Maintiens <kbd>E</kbd> pour récolter algues et coraux, <kbd>X</kbd> près du Nautile pour rentrer." },
  { id: "sonar", txt: tactile ? "Le bouton sonar envoie une onde qui repère ce qui t'entoure." : "<kbd>R</kbd> lance le sonar. Améliore-le à la surface pour repérer les trésors." },
  { id: "poste", txt: tactile ? "Touche POSTE pour quitter les commandes et retourner dans la cabine." : "Appuie sur <kbd>T</kbd> pour quitter le poste et retourner dans la cabine." },
  { id: "fin", txt: "À bord : mange au frigo, dors dans la couchette, soigne-toi à l'infirmerie, fabrique à l'établi (<kbd>I</kbd> ouvre le sac). Dehors, surveille ton air. Et explore : certains lieux ne figurent sur aucune carte." },
];
function tuto(evt) {
  if (!S || S.tuto >= TUTO.length || (mode !== "plongee" && mode !== "interieur" && mode !== "nage")) return;
  const idx = TUTO.findIndex((t, i) => i >= S.tuto && t.id === evt);
  if (idx >= 0) { S.tuto = idx + 1; AB.son.bip(1300, 0.06, 0.05); afficherTuto(); if (S.tuto === TUTO.length - 1) setTimeout(() => { if (S && S.tuto === TUTO.length - 1) { S.tuto++; afficherTuto(); } }, 10000); }
}
let tutoRef = { pos: null, prof: null };
function verifierTuto() {
  if (!S || S.tuto >= TUTO.length) return;
  const id = TUTO[S.tuto].id;
  if (id === "bouger") { if (!tutoRef.pos) tutoRef.pos = sm.pos.slice(); if (Math.hypot(sm.pos[0] - tutoRef.pos[0], sm.pos[2] - tutoRef.pos[2]) > 8) tuto("bouger"); }
  if (id === "vertical") { if (tutoRef.prof === null) tutoRef.prof = sm.pos[1]; if (Math.abs(sm.pos[1] - tutoRef.prof) > 3) tuto("vertical"); }
  if (id === "camera" && camBougee > 250) tuto("camera");
}
function afficherTuto() {
  const b = $("#tuto");
  if (!S || S.tuto >= TUTO.length || (mode !== "plongee" && mode !== "interieur")) { b.classList.add("cache"); return; }
  b.classList.remove("cache"); $(".etape", b).textContent = `Tutoriel ${S.tuto + 1}/${TUTO.length}`; $(".txt", b).innerHTML = TUTO[S.tuto].txt;
  b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
}
$("#tutoPasser").onclick = () => { S.tuto = TUTO.length; afficherTuto(); sauver(true); };

/* =========================================================
   CINÉMATIQUES
   ========================================================= */
let cine = null;
function catmull(pts, k) { const n = pts.length - 1, x = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(x), t = x - i; const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[Math.min(n, i + 1)], p3 = pts[Math.min(n, i + 2)]; return p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t)); }
const doux = (k) => k * k * (3 - 2 * k);
const camPlan = (p, k, t) => { const v = p.cam(k, t); return { pos: v.pos, cible: v.cible, fov: v.fov || 60 }; };
const instantane = (d) => ({ pos: cam.pos.slice(), cible: cam.cible.slice(), fov: cam.fov || 60, t: 0, d });
const LOIN = 34;
function lancerCine(plans, fin, opts = {}) {
  const modeAvant = mode;
  cine = { plans, i: 0, t: 0, fin, modeAvant, opts };
  // entrée : on glisse depuis la caméra actuelle si elle est proche, sinon on ouvre au noir
  try { const p0 = plans[0]; if (p0.cam && modeAvant !== "titre") { const v = camPlan(p0, 0, 0); if (V.dist(v.pos, cam.pos) < LOIN) cine.mel = instantane(Math.min(1.3, p0.d * 0.5)); else cine.ouvre = 1; } } catch (e) {}
  mode = "cine"; $("#cine").classList.add("on"); $("#hud").classList.add("off"); $("#tactile").style.display = "none"; $("#tuto").classList.add("cache");
  if (plans[0].debut) plans[0].debut(); sousTitre(plans[0].st);
}
let stMin = 0;
function sousTitre(t) {
  const s = $("#sousTitre"); clearTimeout(stMin); const avait = s.classList.contains("on"); s.classList.remove("on"); if (!t) return;
  stMin = setTimeout(() => { s.innerHTML = t; void s.offsetWidth; s.classList.add("on"); }, avait ? 480 : 160);
}
function majCine(dt) {
  const c = cine, p = c.plans[c.i]; c.t += dt; const k = Math.min(1, c.t / p.d);
  POST.noir = 0;
  if (p.maj) p.maj(k, dt, c.t);
  if (p.cam) {
    let v = camPlan(p, k, c.t);
    if (c.mel) { const m = c.mel; m.t += dt; const e = doux(Math.min(1, m.t / m.d)); const pos = V.lerp(m.pos, v.pos, e); if (m.arc === undefined) m.arc = c.modeAvant === "interieur" || c.opts.ensuite === "interieur" ? 0 : Math.min(9, V.dist(m.pos, v.pos) * 0.35); pos[1] += Math.sin(e * Math.PI) * m.arc; v = { pos, cible: V.lerp(m.cible, v.cible, e), fov: m.fov + (v.fov - m.fov) * e }; if (m.t >= m.d) c.mel = null; }
    cam.pos = v.pos; cam.cible = v.cible; cam.fov = v.fov;
  }
  // coupe vers un plan éloigné : la scène s'assombrit doucement avant, et se rouvre après
  const n = c.plans[c.i + 1], reste = p.d - c.t;
  if (n && n.cam && reste < 0.45) {
    if (c.loin === undefined) { c.loin = false; try { c.loin = !n.coupe && V.dist(camPlan(n, 0, 0).pos, cam.pos) > LOIN; } catch (e) {} }
    if (c.loin) POST.noir = Math.max(POST.noir, doux(1 - reste / 0.45));
  }
  if (c.ouvre > 0) { c.ouvre = Math.max(0, c.ouvre - dt / 0.6); POST.noir = Math.max(POST.noir, doux(c.ouvre)); }
  if (k >= 1) {
    if (p.fin) p.fin(); const loin = c.loin; c.loin = undefined; c.i++; c.t = 0;
    if (c.i >= c.plans.length) return terminerCine();
    const nn = c.plans[c.i]; if (nn.debut) nn.debut(); sousTitre(nn.st);
    if (loin) { c.ouvre = 1; c.mel = null; } else if (!nn.coupe && p.cam) c.mel = instantane(Math.min(nn.mel || 1.1, nn.d * 0.5));
  }
}
function terminerCine() {
  const c = cine; cine = null; const noir = POST.noir;
  $("#cine").classList.remove("on"); sousTitre(null); $("#grandTitre").classList.remove("on"); POST.flash = 0; POST.noir = 0;
  if (noir > 0.02 && !sautEnCours) voileSaut = Math.max(voileSaut, noir);
  mode = c.opts.ensuite || c.modeAvant;
  if (mode === "plongee" || mode === "interieur") { $("#hud").classList.remove("off"); $("#tactile").style.display = ""; afficherTuto(); }
  if (c.fin) { try { c.fin(); } catch (e) { console.warn("suite de cinématique", e); } }
}
// Passer une cinématique : un écran noir s'affiche d'abord (une image), puis on saute à la fin.
// Les doubles clics sont ignorés, et une erreur dans un plan ne peut plus bloquer le jeu.
let sautEnCours = false, voileSaut = 0;
function passerCine() {
  if (!cine || sautEnCours) return;
  sautEnCours = true; POST.noir = 1; try { $("#passer").blur(); } catch (e) {}
  const c0 = cine;
  setTimeout(() => requestAnimationFrame(() => {
    try {
      if (cine !== c0) return;
      const c = cine;
      for (let i = c.i; i < c.plans.length; i++) { const p = c.plans[i]; try { if (i > c.i && p.debut) p.debut(); if (p.maj) p.maj(1, 0, p.d); if (p.fin) p.fin(); } catch (e) { console.warn("cinématique", e); } }
      c.i = c.plans.length;
      try { terminerCine(); } catch (e) { console.warn("fin de cinématique", e); if (cine === c) { cine = null; mode = c.opts.ensuite || c.modeAvant; } }
    } finally { sautEnCours = false; voileSaut = 1; POST.noir = 1; }
  }), 40);
}
$("#passer").onclick = passerCine;
const posPont = () => { const R0 = SUB ? SUB.userData.R : 0.78; return V.add(navire.pos, [-12, 3.2 + R0 + 0.28 + Math.sin(temps * 0.6) * 0.2, 0]); };

function cineMiseAEau(spot, intro) {
  navire.pos = [spot.x + 23, 0, spot.z]; const drop = [spot.x, 0, spot.z];
  sm.lacet = 0; sm.tang = 0; sm.roul = 0; sm.vel = [0, 0, 0]; sm.lum = true; sm.uv = false;
  pilotePose = { surPont: true, salut: 0, lacet: 2.2 };
  const plans = [];
  if (intro) {
    plans.push({ d: 7, st: "<b>PACIFIQUE SUD · 05 H 42</b>Quelque part sous ces vagues, il y a un endroit que personne n'a jamais vu.", debut: () => { sm.pos = posPont(); AB.son.accord(0); }, maj: () => { sm.pos = posPont(); }, cam: (k) => ({ pos: catmull([[navire.pos[0] - 150, 30, navire.pos[2] - 110], [navire.pos[0] - 90, 14, navire.pos[2] - 70], [navire.pos[0] - 42, 7, navire.pos[2] - 34]], doux(k)), cible: [navire.pos[0] - 2, 4, navire.pos[2]], fov: 42 }) });
    plans.push({ d: 5.5, st: `${nomPerso()}, pilote du <i>Nautile</i>. À bord de l'<i>Albatros</i>, tout l'équipage retient son souffle.`, debut: () => { pilotePose = { surPont: true, salut: 1, lacet: 1.0, pos: V.add(navire.pos, [-8.5, 3.38, 2.8]) }; }, maj: () => { sm.pos = posPont(); }, cam: (k) => { const c = V.add(navire.pos, [-8.5, 4, 2.8]); return { pos: V.add(c, [3.2 - k * 0.8, 0.4 + k * 0.2, 2.4 - k * 0.3]), cible: V.add(c, [0, 0.2, 0]), fov: 36 }; } });
  }
  plans.push({ d: intro ? 5 : 4, st: intro ? "<b>RADIO · ALBATROS</b>« Portique prêt. Nautile, on te met à l'eau. Bonne plongée. »" : null, debut: () => { pilotePose = { surPont: false }; }, maj: (k) => { const a = posPont(), b = V.add(navire.pos, [-19.5, 6.4, 0]), c2 = [drop[0], 5.5, drop[2]]; sm.pos = k < 0.5 ? V.lerp(a, b, doux(k * 2)) : V.lerp(b, c2, doux((k - 0.5) * 2)); sm.roul = Math.sin(temps * 1.5) * 0.04; }, cam: (k) => ({ pos: V.add(navire.pos, [-30 + k * 4, 6 + k * 2, 18 - k * 4]), cible: V.add(sm.pos, [2, -1, 0]), fov: 50 }) });
  plans.push({ d: 2.4, maj: (k) => { sm.pos = [drop[0], 5.5 - doux(k) * 9.5, drop[2]]; if (k > 0.55 && !sm.plouf) { sm.plouf = 1; AB.son.plouf(); POST.flash = 0.7; POST.flashCol = [1, 1, 1]; emettreBulles([drop[0], -1, drop[2]], 120, 3, 1.4); } POST.flash = Math.max(0, POST.flash - 0.02); }, fin: () => { sm.plouf = 0; }, cam: (k) => ({ pos: [drop[0] + 9, 0.6 + Math.sin(temps * 1.2) * 0.3, drop[2] + 7], cible: [drop[0], 1 - k * 2, drop[2]], fov: 52 }) });
  plans.push({ d: intro ? 6 : 3.2, debut: () => { if (intro) { const c0 = cine; setTimeout(() => { if (cine === c0) $("#grandTitre").classList.add("on"); }, 1200); } }, maj: (k) => { sm.pos = [drop[0], -4 - doux(k) * 4, drop[2]]; sm.tang = -0.15; if (Math.random() < 0.5) emettreBulles(V.add(sm.pos, [0, 1, 0]), 2, 2, 1); POST.flash = Math.max(0, POST.flash - 0.03); }, cam: (k) => ({ pos: [drop[0] + 6 - k * 2, -10 - k * 2, drop[2] + 8 - k * 3], cible: sm.pos, fov: 58 }) });
  if (spot.y < -12) {
    plans.push({ d: 3.5, st: `<b>DESCENTE</b>${spot.nom} · ${fmt(-spot.y * AB.METRES)} m`, debut: () => $("#grandTitre").classList.remove("on"), maj: (k) => { POST.noir = k < 0.3 ? k / 0.3 : k > 0.7 ? (1 - k) / 0.3 : 1; if (k > 0.3 && k < 0.7) sm.pos = [spot.x, spot.y + (1 - (k - 0.3) / 0.4) * 10, spot.z]; }, cam: () => ({ pos: V.add(sm.pos, [5, 2, 7]), cible: sm.pos, fov: 58 }) });
    plans.push({ d: 2.5, maj: (k) => { sm.pos = [spot.x, spot.y + (1 - doux(k)) * 6, spot.z]; POST.noir = 0; }, cam: (k) => ({ pos: V.add(sm.pos, [-7 + k * 2, 2.5, 6]), cible: sm.pos, fov: 58 }) });
  }
  lancerCine(plans, () => { $("#grandTitre").classList.remove("on"); if (spot.y < -12) sm.pos = [spot.x, spot.y, spot.z]; demarrerPlongee(); if (intro) { S.intro = true; sauver(true); setTimeout(radioObjectif, 5000); } }, { ensuite: "plongee" });
}
function remontee(urgence, cause) {
  if (mode !== "plongee" && mode !== "interieur" && mode !== "nage") return;
  if (mode === "nage") { document.body.classList.remove("nage"); pilotePose = { surPont: false }; EQUIP_EXT[kPerso()].regler(0, 0); }
  document.body.classList.remove("interieur"); fondu = null; POST.noir = 0;
  if (cause === "evanoui") S.flags.evanoui = 1;
  marqueurs.length = 0;
  let perdus = [];
  if (urgence) { const n = Math.floor(sm.soute.length / 2); perdus = sm.soute.splice(sm.soute.length - n, n); majVisibiliteTresors(); }
  const depart = sm.pos.slice(); AB.son.bulles(20);
  lancerCine([{ d: urgence ? 4.2 : 3.4, opts0: 0, st: cause === "evanoui" ? `<b>ÉVANOUISSEMENT</b>${nomPerso()} perd connaissance. Le pilote automatique ramène le Nautile à la surface.` : urgence ? `<b>REMONTÉE D'URGENCE</b>${sm.coque <= 0 ? "La coque cède : on largue le lest !" : "Batterie vide : on largue le lest !"}${perdus.length ? ` ${perdus.length} trésor${perdus.length > 1 ? "s" : ""} perdu${perdus.length > 1 ? "s" : ""} en route.` : ""}` : "<b>REMONTÉE</b>Cap sur la surface.",
    debut: () => { if (urgence) { AB.son.alarme(); POST.flashCol = [1, 0.1, 0.05]; } },
    maj: (k) => { sm.pos = [depart[0], depart[1] + Math.max(-4, -depart[1] * 0.1) * k, depart[2]]; sm.tang = 0.3; if (Math.random() < 0.7) emettreBulles(V.add(sm.pos, [0, -0.5, 0]), 3, 1.5, 1.5); if (urgence) POST.flash = 0.15 + Math.sin(temps * 8) * 0.1; POST.noir = lisse(0.6, 1, k); },
    cam: (k) => ({ pos: V.add(sm.pos, [6, -5 + k * 2, 5]), cible: V.add(sm.pos, [0, 2, 0]), fov: 60 }) }],
  () => { POST.noir = 0; POST.flash = 0; POST.degat = 0; arriverSurface(urgence, perdus); }, { ensuite: "base", dehors: true });
}
function arriverSurface(urgence, perdus) {
  const vente = sm.soute.slice(); let total = 0;
  for (const it of vente) { S.pris[it.id] = 1; total += AB.TYPES_TRESOR[it.type].valeur; }
  S.credits += total; S.stats.gains += total; S.stats.vendus += vente.length; sm.soute = [];
  S.vie = S.flags.evanoui ? 60 : 100; S.faim = 100; S.endu = 100; S.flags.evanoui = 0; for (const k in alertes) alertes[k] = 0;
  try { if (window.BS) { if (total) BS.score(S.stats.gains); BS.evenement && BS.evenement("partie"); } } catch {}
  allerBase(); verifierObjectifs(); sauver(true);
  const L = $("#venteListe");
  $("#venteTitre").textContent = urgence ? "Sauvé de justesse" : "De retour à bord";
  $("#venteSous").textContent = vente.length ? "Les trésors remontés ont été vendus au musée de la marine." : perdus.length ? "Les trésors perdus sont retombés au fond : tu pourras retourner les chercher." : "Aucun trésor cette fois. Le carnet, lui, s'est peut-être enrichi.";
  L.innerHTML = vente.map((it) => `<div><span>${AB.TYPES_TRESOR[it.type].nom}</span><span>${fmt(AB.TYPES_TRESOR[it.type].valeur)}</span></div>`).join("") + (vente.length ? `<div class="total"><span>Total</span><span>+${fmt(total)} crédits</span></div>` : "") + perdus.map((it) => `<div style="opacity:.6"><span>${AB.TYPES_TRESOR[it.type].nom} (perdu)</span><span>—</span></div>`).join("");
  $("#venteM").classList.remove("cache");
  $("#btnVente").onclick = () => { $("#venteM").classList.add("cache"); radioConsortium(); };
}
async function radioConsortium() {
  if (!S.pris.k2 || S.choix.consortium) return;
  const r = await dialogue({ titre: "Message radio", sur: "Consortium Abyssal · canal crypté", texte: "« Bonjour, pilote. Nous savons que vous avez remonté le coffre du San Lucar, et la carte qu'il contenait. Notre compagnie exploite les grands fonds. Vendez-nous cette carte : 3 000 crédits, tout de suite, et personne n'en saura rien. »<br><br><i>La carte montre un gouffre… et quelque chose tout au fond.</i>", boutons: [{ txt: "Vendre la carte", sous: "+3 000 crédits" }, { txt: "Refuser et garder le secret", plein: true }] });
  if (r === 0) { S.choix.consortium = "vendu"; S.credits += 3000; toast("+3 000 crédits. Le Consortium a la carte.", "or"); }
  else { S.choix.consortium = "refuse"; toast("Tu as gardé le secret.", "vert"); }
  sauver(true); majBase();
}
function cineZone(z) { const c0 = sm.pos.slice(), a = sm.lacet + 2.2; sm.vel = [0, 0, 0]; lancerCine([{ d: 4.6, st: `<b>${z.nom.toUpperCase()}</b>${z.sous}`, cam: (k) => { const d = 12 + doux(k) * 26; return { pos: [c0[0] + Math.cos(a + k * 0.5) * d, c0[1] + 3 + doux(k) * 12, c0[2] + Math.sin(a + k * 0.5) * d], cible: V.add(c0, [0, -2 * k, 0]), fov: 58 + k * 8 }; } }], null, { ensuite: "plongee" }); }
function cineRare(e, ref) { sm.vel = [0, 0, 0]; const a0 = Math.random() * 6; lancerCine([{ d: 5.2, st: `<b>RENCONTRE RARE</b>${e.nom}`, cam: (k) => { const p = ref.p, d = Math.max(6, (ref.e || 1) * 2.4); return { pos: [p[0] + Math.cos(a0 + k * 1.6) * d, p[1] + d * 0.3, p[2] + Math.sin(a0 + k * 1.6) * d], cible: p, fov: 46 }; } }], null, { ensuite: "plongee" }); }
function cineEveil() {
  const c0 = [0, AB.sol(0, 2150), 2150];
  lancerCine([
    { d: 3.5, st: "<b>LES TROIS GLYPHES BRILLENT</b>Quelque chose répond, très loin dans la cité…", cam: (k) => ({ pos: [c0[0] + 60 - k * 20, c0[1] + 40, c0[2] - 90 + k * 20], cible: c0, fov: 62 }), maj: () => { S.eveil = Math.min(0.3, S.eveil + 0.004); } },
    { d: 5, st: "Les dalles s'allument une à une. La cité s'éveille.", maj: (k) => { S.eveil = 0.3 + doux(k) * 0.7; if (k > 0.2 && !cine.son) { cine.son = 1; AB.son.gardienne(); } }, cam: (k) => ({ pos: [c0[0] - 50 + k * 30, c0[1] + 50 + k * 10, c0[2] + 40], cible: [0, c0[1], AB.PORTE[1]], fov: 62 }) },
  ], () => { S.eveil = 1; sauver(true); toast("Rejoins la grande porte de la cité", "vert"); verifierObjectifs(); }, { ensuite: "plongee" });
}
let finaleLancee = false;
function cineFinale() {
  if (finaleLancee) return; finaleLancee = true;
  const yp = AB.sol(AB.PORTE[0], AB.PORTE[1]), porte = [AB.PORTE[0], yp + 14, AB.PORTE[1]];
  sm.vel = [0, 0, 0];
  const chemin = (k) => { const a = -1.2 + k * 4.2, r = 30 - k * 8; return [porte[0] + Math.cos(a) * r, porte[1] + 4 + Math.sin(k * 6) * 3, porte[2] - 18 + Math.sin(a) * r * 0.6]; };
  const orient = (k) => { const p = chemin(k), q = chemin(Math.min(1, k + 0.01)), d = V.norm(V.sub(q, p)); return Q.euler(Math.atan2(-d[2], d[0]), Math.asin(Math.max(-0.5, Math.min(0.5, d[1]))), 0); };
  const coeurP = [porte[0], yp + 0.5, porte[2] - 14];
  lancerCine([
    { d: 5, st: "<b>LA GRANDE PORTE</b>Elle n'est pas fermée. Elle attend.", debut: () => { sm.pos = [porte[0], porte[1] - 6, porte[2] - 32]; sm.lacet = -Math.PI / 2; }, cam: (k) => ({ pos: [porte[0] - 14 + k * 6, porte[1] - 4, porte[2] - 48 + k * 6], cible: porte, fov: 60 }) },
    { d: 5, st: "Le sol tremble. Quelque chose d'immense passe sous nos pieds.", debut: () => { AB.son.gardienne(); gardienne.actif = true; secousse = 1; }, maj: (k) => { const kk = k * 0.25; gardienne.p = chemin(kk); gardienne.q = orient(kk); secousse = Math.max(secousse, 0.3 * (1 - k)); }, cam: () => ({ pos: V.add(sm.pos, [-3, 1.5, -5]), cible: gardienne.p, fov: 56 }) },
    { d: 6, st: "Elle nous tourne autour, lentement. Elle n'attaque pas…", maj: (k) => { const kk = 0.25 + k * 0.4; gardienne.p = chemin(kk); gardienne.q = orient(kk); }, cam: (k) => ({ pos: [porte[0] + Math.cos(k * 2) * 60, porte[1] + 20, porte[2] - 30 + Math.sin(k * 2) * 40], cible: V.lerp(gardienne.p, sm.pos, 0.3), fov: 64 }) },
    { d: 4.5, st: "Elle nous regarde. Et elle se souvient de quelqu'un.", maj: (k) => { const kk = 0.65 + k * 0.15; gardienne.p = chemin(kk); gardienne.q = orient(kk); }, cam: (k) => { const tete = V.add(gardienne.p, Q.rot(gardienne.q, [5, 1.5, 0])); return { pos: V.add(tete, Q.rot(gardienne.q, [6 - k * 2, 1, 4])), cible: tete, fov: 40 }; } },
    { d: 5.5, st: "Elle dépose devant nous le Cœur de la cité.", debut: () => { POST.flashCol = [0.6, 1, 1]; }, maj: (k) => { const kk = 0.8 + k * 0.2; gardienne.p = chemin(kk); gardienne.q = orient(kk); POST.flash = Math.max(0, Math.sin(k * Math.PI) * 0.5); if (k > 0.5 && !S.flags.coeurDonne) { S.flags.coeurDonne = 1; placerTresors(); AB.son.decouverte(); } }, cam: () => ({ pos: [porte[0] + 10, porte[1] - 2, porte[2] - 34], cible: [coeurP[0], coeurP[1] + 2.5, coeurP[2]], fov: 52 }) },
  ], () => choixFinal(), { ensuite: "plongee" });
}
async function choixFinal() {
  POST.flash = 0;
  const frag = Object.keys(S.fragments).length, tous = frag >= AB.FRAGMENTS.length;
  const opts = [
    { txt: "Prendre le Cœur", sous: "et le remonter à la surface" },
    { txt: "Laisser le Cœur à la cité", sous: "et repartir en silence", plein: !tous },
    { txt: "Chanter le chant de la cité", sous: tous ? "les cinq fragments de mémoire résonnent" : `fragments de mémoire : ${frag}/${AB.FRAGMENTS.length}`, off: !tous, plein: tous },
  ];
  const r = await dialogue({ titre: "Le Cœur de la cité", sur: "Ton choix décidera de la fin", texte: "La Gardienne attend, immobile. Le Cœur pulse doucement devant elle.<br><br>Ce que tu feras maintenant ne pourra pas être défait.", boutons: opts });
  const vendu = S.choix.consortium === "vendu";
  const cle = r === 0 ? (vendu ? "pilleur" : "prix") : r === 1 ? (vendu ? "tard" : "gardien") : vendu ? "exil" : "eveil";
  S.fin = cle; META.fins[cle] = Date.now(); sauverMeta();
  if (r === 0) { sm.soute.push({ id: "s0", type: "coeur" }); majVisibiliteTresors(); }
  try { window.BS && BS.victoire(); } catch {}
  cineFin(cle);
}
function cineFin(cle) {
  const yp = AB.sol(0, AB.PORTE[1]), porte = [0, yp + 14, AB.PORTE[1]];
  const sombre = cle === "pilleur" || cle === "prix", eveil = cle === "eveil" || cle === "exil";
  const plans = [
    { d: 6, st: sombre ? "Le Cœur quitte son socle. Une à une, les lumières de la cité s'éteignent." : eveil ? "Le chant monte. Les ruines répondent, toutes ensemble." : "Le Cœur reste à sa place. La Gardienne incline la tête.", maj: (k) => { if (sombre) S.eveil = 1 - doux(k) * 0.95; if (eveil) S.eveil = 1 + doux(k) * 0.6; }, cam: (k) => ({ pos: [porte[0] + 50 - k * 30, porte[1] + 25 + k * 30, porte[2] - 70], cible: porte, fov: 64 }) },
    { d: 6, st: cle === "eveil" ? "La mer s'allume, jusqu'à la surface. La Gardienne nous raccompagne." : cle === "exil" ? "La cité glisse vers une fosse plus profonde encore, à l'abri des foreuses." : cle === "tard" ? "Au loin, le bruit des moteurs du Consortium. La Gardienne emporte la cité." : cle === "pilleur" ? "Là-haut, les navires du Consortium attendent déjà." : cle === "prix" ? "Elle disparaît dans le noir. Elle ne reviendra pas." : "Nous repartons. Le secret descend avec nous.", maj: (k) => { if (cle === "exil" || cle === "tard" || sombre) gardienne.p = V.add(gardienne.p, [0, -0.08, 0.25]); if (cle === "eveil") { gardienne.p = V.add(gardienne.p, [0, 0.4, 0]); POST.flash = doux(k) * 0.4; POST.flashCol = [0.5, 1, 1]; } }, cam: (k) => ({ pos: V.add(sm.pos, [10 - k * 4, 6 + k * 10, -12]), cible: gardienne.actif ? gardienne.p : porte, fov: 60 }) },
  ];
  lancerCine(plans, () => afficherFin(cle), { ensuite: "plongee" });
}
function afficherFin(cle) {
  const F0 = AB.FINS[cle], vues = Object.keys(META.fins).length;
  POST.flash = 0; S.eveil = cle === "pilleur" || cle === "prix" ? 0.05 : 1;
  gardienne.actif = !["prix", "pilleur", "exil", "tard"].includes(cle);
  if (cle === "exil") S.credits += 4000;
  verifierObjectifs(); sauver(true);
  const m = $("#finM"); $("h2", m).textContent = F0.titre; $(".txt", m).textContent = F0.txt; $(".compte", m).textContent = `Fin découverte : ${vues}/${Object.keys(AB.FINS).length}`;
  m.classList.remove("cache"); enPause = true;
  $("#btnFinContinuer").onclick = () => { m.classList.add("cache"); enPause = false; toast("Tu peux continuer à explorer et compléter le carnet.", "vert"); };
  $("#btnFinMenu").onclick = () => { m.classList.add("cache"); enPause = false; allerTitre(); };
}
function cineAgrandir(n) {
  afficherSousMarin(n); const c0 = posPont();
  lancerCine([
    { d: 3.2, st: `<b>ATELIER</b>Soudures, câbles, nouvelles nacelles…`, maj: () => { if (Math.random() < 0.6) etincelles.push({ p: V.add(posPont(), [(Math.random() - 0.5) * 4, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 2]), v: [(Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6], s: 0.15, vie: 0.6, c: [3, 2, 0.8], type: 1 }); sm.pos = posPont(); }, cam: (k) => ({ pos: V.add(c0, [6 - k * 2, 2.5, 7 - k * 2]), cible: c0, fov: 46 }) },
    { d: 3.6, st: `<b>NAUTILE ${n === 2 ? "II" : "III"}</b>${n === 2 ? "Plus grand, plus solide, et un bras pour attraper les trésors de plus loin." : "Un vrai laboratoire des profondeurs."}`, debut: () => { POST.flash = 0.9; POST.flashCol = [1, 1, 1]; AB.son.decouverte(); }, maj: () => { POST.flash = Math.max(0, POST.flash - 0.03); sm.pos = posPont(); }, cam: (k) => { const a = 0.6 + k * 1.4; return { pos: V.add(posPont(), [Math.cos(a) * 11, 3.5, Math.sin(a) * 11]), cible: posPont(), fov: 46 }; } },
  ], () => { $("#base").classList.remove("cache"); majBase(); }, { ensuite: "base" });
}

/* =========================================================
   BASE (SURFACE)
   ========================================================= */
let onglet = "plonger", spotChoisi = null;
function allerBase() {
  mode = "base"; S.plongee = null; document.body.classList.remove("interieur");
  const spot = SPOTS.find((s) => s.id === S.spot) || SPOTS[0];
  navire.pos = [spot.x + 23, 0, spot.z];
  sm.pos = posPont(); sm.lacet = 0; sm.tang = 0; sm.roul = 0; sm.batterie = 1; sm.coque = 1; sm.lum = true; sm.uv = false; sm.alerteBat = 0; sm.alerte = 0;
  pilotePose = { surPont: true, salut: 0, lacet: 2.4, pos: V.add(navire.pos, [-8.6, 3.38, 3]) };
  gardienne.actif = !!S.fin && !["prix", "pilleur", "exil", "tard"].includes(S.fin);
  $("#hud").classList.add("off"); $("#tactile").style.display = "none"; $("#titre").classList.add("cache"); $("#tuto").classList.add("cache");
  $("#base").classList.remove("cache"); AB.son.accord(0); majBase();
}
function majBase() {
  if (!S) return;
  $("#baseSous").textContent = `Nautile ${["I", "II", "III"][etape() - 1]} · record ${fmt(S.stats.profMax)} m · ${AB.ESPECES.filter((e) => S.carnet[e.id]).length}/${AB.ESPECES.length} espèces`;
  $("#baseRes").innerHTML = `<span style="color:var(--or)">${fmt(S.credits)}</span> crédits · <span style="color:var(--vert)">${fmt(S.donnees)}</span> données`;
  $$("#base .onglets button").forEach((b) => b.classList.toggle("on", b.dataset.o === onglet));
  const C = $("#baseContenu"), B = $("#baseBas"), obj = AB.OBJECTIFS[S.obj];
  B.innerHTML = `<div style="font-size:12px;opacity:.75;margin-bottom:8px">Objectif : <b style="opacity:1">${obj ? obj.txt : "Voyage accompli"}</b></div><div class="lignebtn" style="flex-wrap:nowrap"><button class="btn plein" id="btnPlonger" style="flex:1">Plonger : ${(SPOTS.find((s) => s.id === (spotChoisi || S.spot)) || SPOTS[0]).nom}</button><button class="btn" id="btnSauverBase" title="Sauvegarder">Sauvegarder</button></div>`;
  $("#btnPlonger").onclick = () => plonger(spotChoisi || S.spot); $("#btnSauverBase").onclick = () => sauver();
  if (onglet === "plonger") {
    C.innerHTML = `<div class="zone-titre"><span>POINTS DE PLONGÉE</span></div>` + SPOTS.map((s) => { const ok = S.stats.profMax >= s.req, lim = niv("coque"), prof = -s.y * AB.METRES; return `<button class="spot ${(spotChoisi || S.spot) === s.id ? "on" : ""}" data-spot="${s.id}" ${ok ? "" : "disabled"}><span class="pastille" style="background:linear-gradient(160deg, ${s.c}, #02080d)"></span><span><b>${s.nom}</b><small>${ok ? `départ à ${fmt(prof)} m${prof > lim ? " · coque trop faible !" : ""}` : `atteins ${fmt(s.req)} m pour débloquer`}</small></span></button>`; }).join("")
      + `<div class="zone-titre"><span>PROVISIONS DE BORD</span></div>`
      + `<div class="stat"><span>Rations de survie · ${S.vivres.rations}/8</span><button class="btn petit" data-viv="rations" ${S.vivres.rations >= 8 || S.credits < 40 ? "disabled" : ""}>+1 · <span class="prix">40</span> cr</button></div>`
      + `<div class="stat"><span>Trousses de soins · ${S.vivres.trousses}/3</span><button class="btn petit" data-viv="trousses" ${S.vivres.trousses >= 3 || S.credits < 150 ? "disabled" : ""}>+1 · <span class="prix">150</span> cr</button></div>`
      + `<div class="stat"><span>Pilote : ${nomPerso()}</span><button class="btn petit" id="btnPerso">Changer</button></div>`
      + `<div class="zone-titre"><span>CARNET DE BORD</span></div><div class="stat"><span>Plongées</span><b>${S.stats.plongees}</b></div><div class="stat"><span>Record de profondeur</span><b>${fmt(S.stats.profMax)} m</b></div><div class="stat"><span>Trésors vendus</span><b>${S.stats.vendus} · ${fmt(S.stats.gains)} cr</b></div><div class="stat"><span>Sanctuaires découverts</span><b>${Object.keys(S.sanct).length}/${AB.SANCTUAIRES.length}</b></div><div class="stat"><span>Temps de jeu</span><b>${Math.floor(S.stats.temps / 3600)} h ${Math.floor((S.stats.temps % 3600) / 60)} min</b></div>`;
    $$("[data-viv]", C).forEach((b) => (b.onclick = () => { const k = b.dataset.viv, prix = k === "rations" ? 40 : 150; if (S.credits < prix) return; S.credits -= prix; S.vivres[k]++; AB.son.bip(900, 0.05, 0.05); sauver(true); majBase(); }));
    $("#btnPerso").onclick = () => { S.perso = S.perso === "homme" ? "femme" : "homme"; sauver(true); majBase(); toast(`${nomPerso()} prend la relève`, "vert"); };
    $$("[data-spot]", C).forEach((b) => (b.onclick = () => { spotChoisi = b.dataset.spot; S.spot = spotChoisi; const sp = SPOTS.find((s) => s.id === spotChoisi); navire.pos = [sp.x + 23, 0, sp.z]; majBase(); }));
  } else if (onglet === "port") {
    const barre = (nom, v, c) => `<div class="stat"><span>${nom}</span><span class="mini"><i style="width:${Math.round(v)}%;background:${c}"></i></span><b>${Math.round(v)}</b></div>`;
    const svc = [["cantine", "🍽️", "Cantine du port", "Un vrai repas chaud : faim au maximum.", 25, S.faim > 97], ["auberge", "🛏️", "Auberge des plongeurs", "Une nuit dans un vrai lit : endurance au maximum, +20 vie.", 35, S.endu > 97 && S.vie > 97], ["infirmerie", "🏥", "Infirmerie", "Le médecin du port te remet sur pied : vie au maximum.", 70, S.vie > 97]];
    const res = Object.keys(SV.OBJETS).filter((id) => SV.OBJETS[id].cat === "res" && SV.qte(S, id) > 0);
    const total = res.reduce((t, id) => t + SV.qte(S, id) * SV.OBJETS[id].prix, 0);
    C.innerHTML = `<div class="zone-titre"><span>TON ÉTAT</span></div>` + barre("Vie", S.vie, "#ff6a7a") + barre("Faim", S.faim, "#ffb04a") + barre("Endurance", S.endu, "#b8ff6a")
      + `<p style="font-size:12px;opacity:.7;margin:6px 0 0">Repose-toi avant de replonger : en bas, la faim et la fatigue usent vite.</p>`
      + `<div class="zone-titre"><span>SERVICES DU PORT</span></div>` + svc.map(([k, ico, nom, d, prix, inutile]) => `<div class="carte"><h3>${ico} ${nom} <small>${prix} cr</small></h3><p>${d}</p><div class="acheter"><span></span><button class="btn petit plein" data-svc="${k}" ${S.credits < prix || inutile ? "disabled" : ""}>${inutile ? "Pas besoin" : "Payer"}</button></div></div>`).join("")
      + `<div class="zone-titre"><span>MARCHÉ AUX RESSOURCES</span><span>${res.length ? fmt(total) + " cr" : ""}</span></div>`
      + (res.length ? res.map((id) => { const o = SV.OBJETS[id], n = SV.qte(S, id); return `<div class="stat"><span>${o.ico} ${o.nom} ×${n}</span><span style="display:flex;gap:6px;align-items:center"><span style="opacity:.7">${o.prix} cr/u</span><button class="btn petit" data-vendre="${id}">Vendre 1</button><button class="btn petit" data-vendre="${id}" data-tout="1">Tout · ${fmt(n * o.prix)}</button></span></div>`; }).join("") + `<p style="font-size:12px;opacity:.65;margin-top:6px">Garde ce qu'il te faut pour fabriquer : regarde l'onglet Sac.</p>` : `<p style="font-size:12.5px;opacity:.7">Rien à vendre. Les ressources se récoltent à la nage.</p>`)
      + `<div class="zone-titre"><span>BOUTIQUE DU PORT</span></div>` + [["bouteille", 60], ["kit", 90], ["filet", 140]].map(([id, prix]) => { const o = SV.OBJETS[id], deja = o.cat === "outil" && SV.qte(S, id) > 0; return `<div class="stat"><span>${o.ico} ${o.nom}${o.cat !== "outil" ? ` · ${SV.qte(S, id)} en stock` : ""}</span><button class="btn petit" data-boutique="${id}" data-prix="${prix}" ${S.credits < prix || deja ? "disabled" : ""}>${deja ? "✓ Possédé" : `+1 · <span class="prix">${prix}</span> cr`}</button></div>`; }).join("");
    $$("[data-svc]", C).forEach((b) => (b.onclick = () => { const k = b.dataset.svc, prix = { cantine: 25, auberge: 35, infirmerie: 70 }[k]; if (S.credits < prix) return; S.credits -= prix; if (k === "cantine") S.faim = 100; if (k === "auberge") { S.endu = 100; S.vie = Math.min(100, S.vie + 20); } if (k === "infirmerie") S.vie = 100; AB.son.tresor(); toast({ cantine: "Rassasié !", auberge: "Une vraie nuit de sommeil", infirmerie: "Remis sur pied" }[k], "vert"); sauver(true); majBase(); }));
    $$("[data-vendre]", C).forEach((b) => (b.onclick = () => { const id = b.dataset.vendre, n = b.dataset.tout ? SV.qte(S, id) : 1, g = n * SV.OBJETS[id].prix; SV.retirer(S, id, n); S.credits += g; S.stats.gains += g; AB.son.bip(1100, 0.05, 0.05); sauver(true); majBase(); }));
    $$("[data-boutique]", C).forEach((b) => (b.onclick = () => { const id = b.dataset.boutique, prix = +b.dataset.prix; if (S.credits < prix) return; S.credits -= prix; SV.ajouter(S, id, 1); AB.son.bip(900, 0.05, 0.05); toast(`${SV.OBJETS[id].ico} ${SV.OBJETS[id].nom} acheté`, "vert"); sauver(true); majBase(); }));
  } else if (onglet === "sac") {
    SV.invInit(S);
    const dess = () => { C.innerHTML = SV.htmlSac(S, { onglet: sacOnglet, atelier: true, choix: sacChoix }); brancherSac(C, dess); $("#baseRes").innerHTML = `<span style="color:var(--or)">${fmt(S.credits)}</span> crédits · <span style="color:var(--vert)">${fmt(S.donnees)}</span> données`; };
    dess();
  } else if (onglet === "atelier") {
    C.innerHTML = Object.entries(AB.AMELIO).map(([k, a]) => { const n = S.niv[k], max = a.niv.length - 1, suiv = n < max ? n + 1 : null, req = suiv !== null ? a.req[suiv] : null, bloque = req && !S.rech[req]; const val = (i) => (a.unite === "m" ? fmt(a.niv[i]) + " m" : a.unite === "s" ? Math.round(a.niv[i] / 6) / 10 + " min" : a.unite ? a.niv[i] + " " + a.unite : "niv. " + (i + 1)); return `<div class="carte ${suiv === null ? "fait" : ""}"><h3>${a.nom} <small>${val(n)}</small></h3><p>${a.desc}</p><div class="niveaux">${a.niv.map((_, i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><div class="acheter">${suiv === null ? "<span>Niveau maximum</span>" : bloque ? `<span style="opacity:.7">Nécessite ${AB.RECHERCHES.find((r) => r.id === req).nom}</span>` : `<span>→ ${val(suiv)}</span><button class="btn petit" data-ach="${k}" ${S.credits < a.prix[suiv] ? "disabled" : ""}><span class="prix">${fmt(a.prix[suiv])}</span> crédits</button>`}</div></div>`; }).join("");
    $$("[data-ach]", C).forEach((b) => (b.onclick = () => acheter(b.dataset.ach)));
  } else if (onglet === "recherche") {
    C.innerHTML = AB.RECHERCHES.map((r) => { const fait = S.rech[r.id], bloque = r.req && !S.rech[r.req], ok = S.donnees >= r.donnees && S.credits >= r.prix; return `<div class="carte ${fait ? "fait" : ""}"><h3>${r.nom} <small>${fait ? "✓ installé" : ""}</small></h3><p>${r.desc}</p><div class="acheter">${fait ? "<span style='color:var(--vert)'>Disponible</span>" : bloque ? `<span style="opacity:.7">Nécessite ${AB.RECHERCHES.find((x) => x.id === r.req).nom}</span>` : `<span><span class="prix d">${r.donnees}</span> données · <span class="prix">${fmt(r.prix)}</span> cr</span><button class="btn petit" data-rech="${r.id}" ${ok ? "" : "disabled"}>Lancer</button>`}</div></div>`; }).join("") + `<p style="font-size:12px;opacity:.6;margin:4px 2px">Les données s'obtiennent en scannant de nouvelles espèces et en accomplissant des missions.</p>`;
    $$("[data-rech]", C).forEach((b) => (b.onclick = () => rechercher(b.dataset.rech)));
  } else if (onglet === "carnet") {
    let h = "";
    for (const z of AB.ZONES) { const l = AB.ESPECES.filter((e) => e.z === z.id), n = l.filter((e) => S.carnet[e.id]).length; h += `<div class="zone-titre"><span>${z.nom.toUpperCase()}</span><span>${n}/${l.length}</span></div><div class="grille-carnet">` + l.map((e) => { const c = S.carnet[e.id]; return `<button class="espece ${c ? "" : "inconnu"}" data-esp="${e.id}">${c ? `<img src="${VIGNETTES[e.id] || ""}" alt="">` : `<span class="vide">?</span>`}<span>${c ? e.nom : e.cache ? "???" : "Inconnu"}</span></button>`; }).join("") + `</div>`; }
    const tr = Object.keys(AB.TYPES_TRESOR).filter((k) => [...AB.TRESORS, ["x1", "caisseScellee"], ["s0", "coeur"]].some(([id, t]) => t === k && S.pris[id]));
    h += `<div class="zone-titre"><span>TRÉSORS</span><span>${tr.length}/${Object.keys(AB.TYPES_TRESOR).length}</span></div><div class="grille-carnet">` + Object.entries(AB.TYPES_TRESOR).map(([k, t]) => { const c = tr.includes(k); return `<button class="espece ${c ? "" : "inconnu"}" data-tr="${k}">${c ? `<img src="${VIGNETTES["t:" + k] || ""}" alt="">` : `<span class="vide">?</span>`}<span>${c ? t.nom : "Inconnu"}</span></button>`; }).join("") + `</div>`;
    C.innerHTML = h;
    $$("[data-esp]", C).forEach((b) => (b.onclick = () => { const e = AB.ESP[b.dataset.esp]; if (S.carnet[e.id]) afficherFiche(e); }));
    $$("[data-tr]", C).forEach((b) => (b.onclick = () => { const k = b.dataset.tr, t = AB.TYPES_TRESOR[k]; if (!b.classList.contains("inconnu")) afficherFiche({ id: "t:" + k, nom: t.nom, latin: `Valeur : ${fmt(t.valeur)} crédits`, desc: t.desc, d: 0, t: "tresor" }); }));
  } else if (onglet === "journal") {
    const sa = AB.SANCTUAIRES.filter((s) => S.sanct[s.id]);
    C.innerHTML = `<div class="zone-titre"><span>MISSIONS ANNEXES</span><span>${sa.filter((s) => S.sanct[s.id].fait).length}/${AB.SANCTUAIRES.length}</span></div>` + (sa.length ? sa.map((s) => `<div class="carte ${S.sanct[s.id].fait ? "fait" : ""}"><h3>${s.mission.titre} <small>${S.sanct[s.id].fait ? "✓ accomplie" : "en cours"}</small></h3><p>${s.nom} — ${S.sanct[s.id].fait ? s.recompense.txt : s.mission.txt}</p></div>`).join("") : `<p style="opacity:.7;font-size:13px">Aucun sanctuaire découvert. Ils ne figurent sur aucune carte : explore les recoins du récif, de la forêt de kelp, des falaises, des abysses et de la cité.</p>`)
      + `<div class="zone-titre"><span>FRAGMENTS DE MÉMOIRE</span><span>${Object.keys(S.fragments).length}/${AB.FRAGMENTS.length}</span></div><p style="font-size:12.5px;opacity:.75">Réunis-les tous pour connaître le chant de la cité.</p>`
      + `<div class="zone-titre"><span>CHOIX</span></div><div class="stat"><span>Carte du San Lucar</span><b>${S.choix.consortium === "vendu" ? "vendue au Consortium" : S.choix.consortium === "refuse" ? "gardée secrète" : "—"}</b></div>`
      + `<div class="zone-titre"><span>FINS DÉCOUVERTES</span><span>${Object.keys(META.fins).length}/${Object.keys(AB.FINS).length}</span></div>` + Object.entries(AB.FINS).map(([k, f]) => `<div class="stat"><span>${META.fins[k] ? f.titre : "???"}</span><b>${S.fin === k ? "cette partie" : META.fins[k] ? "✓" : ""}</b></div>`).join("")
      + `<button class="btn petit" id="btnCarteBase" style="margin-top:12px">Voir la carte</button>`;
    $("#btnCarteBase").onclick = ouvrirCarte;
  }
}
$$("#base .onglets button").forEach((b) => (b.onclick = () => { onglet = b.dataset.o; majBase(); AB.son.bip(900, 0.03, 0.04); }));
function acheter(k) { const a = AB.AMELIO[k], n = S.niv[k] + 1, p = a.prix[n]; if (S.credits < p) return; S.credits -= p; S.niv[k] = n; sauver(true); AB.son.tresor(); toast(`${a.nom} améliorée`, "vert"); verifierObjectifs(); majBase(); }
function rechercher(id) {
  const r = AB.RECHERCHES.find((x) => x.id === id); if (S.donnees < r.donnees || S.credits < r.prix) return;
  S.donnees -= r.donnees; S.credits -= r.prix; S.rech[id] = 1; sauver(true); verifierObjectifs();
  if (id === "nautile2" || id === "nautile3") { $("#base").classList.add("cache"); cineAgrandir(id === "nautile2" ? 2 : 3); }
  else { AB.son.decouverte(); toast(`${r.nom} : recherche terminée`, "vert"); majBase(); }
}
function plonger(id) { const spot = SPOTS.find((s) => s.id === id) || SPOTS[0]; $("#base").classList.add("cache"); $("#venteM").classList.add("cache"); S.stats.plongees++; sauver(true); cineMiseAEau(spot, false); }
function demarrerPlongee(reprise) {
  mode = "plongee"; zoneAff = null;
  if (!reprise) { sm.batterie = 1; sm.coque = 1; sm.soute = []; }
  restaurerDecors(); SV.invInit(S); majBarreInv();
  sm.alerte = 0; sm.alerteBat = 0; sm.vel = [0, 0, 0]; cam.lacetOff = 0; cam.tangOff = 0.22;
  pilotePose = { surPont: false };
  $("#hud").classList.remove("off"); $("#tactile").style.display = ""; $("#base").classList.add("cache"); $("#titre").classList.add("cache");
  majObjectif(); majRessources(); majSoute(); majBoutonsT(); majMissionsHUD(); majVisibiliteTresors();
  tutoRef = { pos: null, prof: null }; camBougee = 0;
  if (!reprise || (S.plongee && S.plongee.int)) entrerInterieur(reprise && S.plongee ? S.plongee.int : null); else afficherTuto();
}

/* =========================================================
   MENU PRINCIPAL & EMPLACEMENTS
   ========================================================= */
function resumeSlot(d) { if (!d) return null; const n = AB.ESPECES.filter((e) => d.carnet[e.id]).length; return `${fmt(d.stats.profMax)} m · ${n}/${AB.ESPECES.length} espèces · ${Math.floor((d.stats.temps || 0) / 3600)} h ${Math.floor(((d.stats.temps || 0) % 3600) / 60)} min${d.fin ? " · " + AB.FINS[d.fin].titre : ""}`; }
function allerTitre() {
  mode = "titre"; enPause = false; S = null; SLOT = 0; document.body.classList.remove("interieur");
  $("#hud").classList.add("off"); $("#base").classList.add("cache"); $("#tactile").style.display = "none"; $("#tuto").classList.add("cache"); $("#pause").classList.add("cache");
  const spot = SPOTS[0]; navire.pos = [spot.x + 23, 0, spot.z]; pilotePose = { surPont: true, salut: 0, lacet: 2.4, pos: V.add(navire.pos, [-8.6, 3.38, 3]) }; sm.pos = posPont();
  gardienne.actif = false;
  $("#titre").classList.remove("cache"); majMenu();
}
function majMenu() {
  const der = META.dernier && slotLire(META.dernier);
  $("#mContinuer").classList.toggle("cache", !der);
  if (der) $("#mContinuer small").textContent = `Emplacement ${META.dernier} · ${resumeSlot(der)}`;
  $("#mFins small").textContent = `${Object.keys(META.fins).length}/${Object.keys(AB.FINS).length} découvertes`;
}
function ouvrirSlots(nouvelle) {
  const m = $("#slotsM"); m.classList.remove("cache"); $("h2", m).textContent = nouvelle ? "Nouvelle partie" : "Charger une partie";
  const L = $("#slotsListe"); L.innerHTML = [1, 2, 3].map((n) => { const d = slotLire(n); return `<div class="slot ${!nouvelle && !d ? "off" : ""}" data-n="${n}" role="button" tabindex="0"><b>Emplacement ${n}</b><small>${d ? resumeSlot(d) + "<br>Sauvegardé le " + new Date(d.majLe).toLocaleString(window.BS_LOCALE || "fr-FR", { dateStyle: "short", timeStyle: "short" }) : "Vide"}</small>${d && !nouvelle ? `<button class="suppr" data-sup="${n}" title="Supprimer">✕</button>` : ""}</div>`; }).join("");
  $$(".slot", L).forEach((b) => (b.onclick = async (e) => {
    const n = +b.dataset.n;
    if (e.target.dataset.sup) { e.stopPropagation(); const r = await dialogue({ titre: "Supprimer ?", texte: `Effacer définitivement l'emplacement ${n} ?`, boutons: [{ txt: "Supprimer" }, { txt: "Annuler", plein: true }] }); if (r === 0) { localStorage.removeItem(CLE_SLOT(n)); if (META.dernier === n) META.dernier = 0; sauverMeta(); ouvrirSlots(false); majMenu(); } return; }
    if (b.classList.contains("off")) return;
    if (nouvelle && slotLire(n)) { const r = await dialogue({ titre: "Écraser ?", texte: `L'emplacement ${n} contient déjà une partie. La remplacer ?`, boutons: [{ txt: "Remplacer" }, { txt: "Annuler", plein: true }] }); if (r !== 0) return; }
    m.classList.add("cache"); demarrerPartie(n, nouvelle);
  }));
}
function fondreNoir(d) {
  return new Promise((res) => { const t0 = performance.now(); const pas = () => { const k = Math.min(1, (performance.now() - t0) / 1000 / d); POST.noir = doux(k); if (k < 1) requestAnimationFrame(pas); else res(); }; requestAnimationFrame(pas); });
}
async function demarrerPartie(n, nouvelle) {
  finaleLancee = false;
  SLOT = n; S = nouvelle ? NOUVELLE() : slotLire(n); META.dernier = n; sauverMeta();
  if (!nouvelle && S.inv && NG.niveauTenue(S.inv) > 0) setTimeout(prechauffer, 200);
  if (nouvelle) {
    const r = await dialogue({ titre: "Qui pilote le Nautile ?", sur: "Choisis ton personnage", texte: "Tu pourras en changer plus tard, à bord du navire.", boutons: [{ txt: "Nori", sous: "exploratrice, ancienne biologiste marine", plein: true }, { txt: "Taro", sous: "explorateur, ancien scaphandrier" }] });
    S.perso = r === 1 ? "homme" : "femme";
    ecrireJ(CLE_SLOT(n), S);
  }
  placerTresors(); placerObjetsMission();
  AB.son.demarrer(); fileRadio.length = 0;
  $("#titre").classList.add("sortie"); await fondreNoir(0.6); $("#titre").classList.add("cache"); $("#titre").classList.remove("sortie"); voileSaut = 1;
  if (!S.intro) { S.stats.plongees++; cineMiseAEau(SPOTS[0], true); }
  else if (S.plongee) { sm.pos = S.plongee.pos.slice(); sm.lacet = S.plongee.lacet; sm.batterie = S.plongee.batterie; sm.coque = S.plongee.coque; sm.soute = S.plongee.soute || []; sm.lum = S.plongee.lum !== false; demarrerPlongee(true); if (mode === "plongee") cam.pos = V.add(sm.pos, [-8, 3, 0]); toast("Partie reprise là où tu l'avais laissée", "vert"); }
  else allerBase();
}
$("#mContinuer").onclick = () => demarrerPartie(META.dernier, false);
$("#mNouvelle").onclick = () => ouvrirSlots(true);
$("#mCharger").onclick = () => ouvrirSlots(false);
$("#mOptions").onclick = ouvrirReglages;
$("#mFins").onclick = () => { dialogue({ titre: "Fins découvertes", sur: `${Object.keys(META.fins).length}/${Object.keys(AB.FINS).length}`, texte: Object.entries(AB.FINS).map(([k, f]) => (META.fins[k] ? `<b>${f.titre}</b><br><span style="opacity:.75">${f.txt}</span>` : `<b>???</b><br><span style="opacity:.5">Une fin encore cachée.</span>`)).join("<br><br>"), boutons: [{ txt: "Fermer", plein: true }] }); };
$("#mCredits").onclick = () => { dialogue({ titre: "Crédits", texte: "Un jeu du BS arcade center.<br><br><b>Modèles et textures scannés</b> : Poly Haven (polyhaven.com), licence CC0 — rochers, galion, coffre, canon, vases, compas, conque, statues de bronze, buste, textures de sable, gravier de corail, roche, vase et ruines.<br><br><b>Personnages, poissons, raie, requin et mobilier</b> : Quaternius, Kenney, Kay Lousberg, MilkAndBanana (CC0, via poly.pizza).<br><br><b>Modèles sous licence CC-BY 3.0</b> (via poly.pizza) : Turtle, Octopus, Jellyfish, Seahorse, Crab et Sperm Whale par Poly by Google ; Control Panel par Nicholas Dauchot ; Loaf of Bread par Jarlan Perez.<br><br><b>Moteur 3D</b> : three.js (licence MIT).<br><br>Créatures, coraux, sous-marin, musique et sons : générés en code.", boutons: [{ txt: "Fermer", plein: true }] }); };
$("#slotsFermer").onclick = () => $("#slotsM").classList.add("cache");

/* =========================================================
   BOUCLE
   ========================================================= */
let avant = performance.now(), moyDt = 16, compteur = 0;
function boucle(now) {
  requestAnimationFrame(boucle);
  let dt = Math.min(0.05, (now - avant) / 1000); avant = now;
  if (document.hidden || mode === "chargement") return;
  moyDt = moyDt * 0.95 + dt * 1000 * 0.05;
  if (META.reg.qualite === "auto" && ++compteur > 75) { compteur = 0; const pr = R.renderer.getPixelRatio(); if (moyDt > 21 && pr > 0.55) { R.renderer.setPixelRatio(pr * 0.82); R.redim(); if (moyDt > 30 && pr < 0.8 && R.renderer.shadowMap.enabled && R.soleil.shadow.mapSize.x > 512) { R.soleil.shadow.mapSize.set(512, 512); R.soleil.shadow.map && (R.soleil.shadow.map.dispose(), (R.soleil.shadow.map = null)); } } else if (moyDt < 14 && pr < Math.min(devicePixelRatio, 1.25)) { R.renderer.setPixelRatio(Math.min(devicePixelRatio, pr * 1.06)); R.redim(); } }
  if (enPause) dt = 0;
  temps += dt; if (S && mode !== "titre") S.stats.temps += dt;
  if (mode === "cine") { try { majCine(dt); } catch (e) { console.warn("cinématique", e); if (cine) { const c = cine; cine = null; mode = c.opts.ensuite || c.modeAvant; $("#cine").classList.remove("on"); } } }
  if (sautEnCours) POST.noir = 1;
  else if (voileSaut > 0) { voileSaut = Math.max(0, voileSaut - (Math.min(dt, 0.05) || 0.016) * 1.7); POST.noir = mode === "cine" ? Math.max(POST.noir, doux(voileSaut)) : doux(voileSaut); }
  majFondu(dt);
  if (mode === "interieur" && !enPause) { majInterieur(dt); majSousMarinAuto(dt); majStats(dt); }
  if (mode === "plongee" && !enPause) majStats(dt);
  if (mode === "nage" && !enPause) { majNage(dt); majStats(dt); }
  if (mode === "plongee") {
    majSousMarin(dt); majScan(dt); majSanctuaires(dt); verifierTuto();
    const lac = sm.lacet + cam.lacetOff, fwd = [Math.cos(lac), 0, -Math.sin(lac)];
    const ch = Math.cos(cam.tangOff), shh = Math.sin(cam.tangOff), d = cam.dist * (etape() === 3 ? 1.35 : etape() === 2 ? 1.15 : 1);
    const eye = V.add(sm.pos, [-fwd[0] * d * ch, d * shh + 1.2, -fwd[2] * d * ch]);
    const solE = AB.sol(eye[0], eye[2]); if (eye[1] < solE + 1.2) eye[1] = solE + 1.2; if (eye[1] > -0.8) eye[1] = -0.8;
    cam.pos = V.lerp(cam.pos, eye, 1 - Math.exp(-dt * 5)); cam.cible = V.lerp(cam.cible, V.add(sm.pos, [fwd[0] * 3, 0.6, fwd[2] * 3]), 1 - Math.exp(-dt * 8));
    if (!drag && Math.abs(lireClavier().av) + Math.abs(ent.tjy || 0) > 0) cam.lacetOff *= 1 - dt * 1.2;
    cam.fov += (62 + Math.min(7, V.len(sm.vel) * 0.6) - cam.fov) * dt * 2;
  }
  if (mode === "base" || mode === "titre") {
    // soleil dans le dos : tout le navire est éclairé, sans reflet éblouissant ; le navire est cadré à droite du menu
    const c = posPont(), ctr = [navire.pos[0] - 1, 3.2, navire.pos[2]], a = 1.2 + Math.sin(temps * 0.035) * 0.22, R0 = innerWidth < innerHeight ? 82 : 62;
    cam.pos = V.add(ctr, [Math.cos(a) * R0, 10 + Math.sin(temps * 0.2) * 0.6, Math.sin(a) * R0]);
    const d = V.norm(V.sub(ctr, cam.pos)), droite = V.norm([-d[2], 0, d[0]]), dec = innerWidth < innerHeight ? 0 : 12;
    cam.cible = V.add(ctr, V.mul(droite, -dec)); cam.fov = 42; sm.pos = c; sm.lacet = 0; sm.tang = 0; sm.roul = 0; }
  if (secousse > 0) { const s = secousse * 0.35; cam.pos = V.add(cam.pos, [(Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s]); secousse = Math.max(0, secousse - dt * 1.4); }
  AB.majCreatures(dt, cam.pos, mode === "plongee" ? sm.pos : mode === "nage" ? nageur.pos : null, temps);
  if (gardienne.actif && mode !== "cine") { gardienne.t += dt * 0.05; const a = gardienne.t; gardienne.p = [Math.cos(a) * 70, AB.sol(0, 2200) + 18 + Math.sin(a * 3) * 4, 2200 + Math.sin(a) * 110]; const dd = [-Math.sin(a) * 70, 0, Math.cos(a) * 110]; gardienne.q = Q.euler(Math.atan2(-dd[2], dd[0]), 0, 0); }
  majParticules(dt); try { majEau(); } catch (e) { console.warn("eau", e); }
  rendre(dt);
  if (mode === "plongee") majHUD(); else if (mode === "interieur") majHUDInt(); else if (mode === "nage") majHUDNage();
  for (const k in PILOTES) PILOTES[k].maj(dt);
  AB.son.maj(dt, { prof: AB.prof(mode === "interieur" ? sm.pos[1] : cam.pos[1]), surface: mode !== "interieur" && cam.pos[1] > 0, vitesse: mode === "plongee" ? V.len(sm.vel) : 0, moteur: mode === "plongee" || mode === "interieur", musique: !!META.reg.musique, muet: !META.reg.son });
}
setInterval(() => { if (S && SLOT && (mode === "plongee" || mode === "base" || mode === "interieur" || mode === "nage") && !enPause) sauver(true); }, 120000);
addEventListener("pagehide", () => { if (S && SLOT && (mode === "plongee" || mode === "base" || mode === "interieur" || mode === "nage")) sauver(true); });

/* =========================================================
   DÉMARRAGE
   ========================================================= */
(async () => {
  try { await initialiser(); }
  catch (e) { console.error(e); $("#txtCharg").textContent = "Erreur au chargement : " + e.message; return; }
  AB.son.vol = META.reg.son ? 0.8 : 0;
  $("#chargement").classList.add("fini");
  S = NOUVELLE(); placerTresors(); S = null;
  allerTitre();
  requestAnimationFrame(boucle);
  window.ABYSSES = { radio, radioObjectif, get POST() { return POST; }, get cine() { return cine; }, cineZone, dbg: { TRESORS3D, DECOR_MESH, FAUNE, SANCT3D, get sprites() { return sprites; }, get neige() { return neige; }, get rayons() { return rayons; }, faisceaux, get sol() { return sol; }, get ocean() { return ocean; }, get fond() { return fond; }, get SUB() { return SUB; } }, get S() { return S; }, sm, cam, gardienne, get mode() { return mode; }, cineT: () => (cine ? cine.t + (cine.i ? 3.2 : 0) : 99), demarrerPartie, allerBase, demarrerPlongee, remontee, sauver, cineFinale, choixFinal, plonger, SPOTS, decouvrir, R, U, majMissionsHUD, placerTresors, placerObjetsMission,
    get EAU() { return EAU; }, EQUIP_EXT, EQUIP_INT, NG, PILOTES, sortirNager, rentrerABord, pl: nageur, ouvrirSac, fermerSac, utiliserObjet, SV, recoltes,
    INT: () => INT, get enPause() { return enPause; }, get fondu() { return fondu; }, interagir, prendreCommandes, quitterCommandes, entrerInterieur,
    tp: (x, y, z) => { sm.pos = [x, y, z]; cam.pos = [x - 8, y + 3, z]; },
    photo: (cp, cc, sp, lac, fov) => { mode = "photo"; $("#hud").classList.add("off"); $("#titre").classList.add("cache"); $("#base").classList.add("cache"); $("#tuto").classList.add("cache"); pilotePose = { surPont: false }; if (sp) { sm.pos = sp; sm.lacet = lac || 0; } cam.pos = cp; cam.cible = cc; cam.fov = fov || 60; } };
})();
