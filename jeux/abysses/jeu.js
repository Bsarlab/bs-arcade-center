// =========================================================
// ABYSSES — le jeu : rendu, sous-marin, plongées, atelier,
// carnet, cinématiques, interface et sauvegarde
// =========================================================
"use strict";
(function (AB) {
const { V, Q, M4, lisse } = AB;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const canvas = $("#c");
const gl = AB.initGL(canvas);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(r));
if (!gl) { $("#txtCharg").textContent = "Ton navigateur ne gère pas la 3D (WebGL 2). Essaie Chrome, Edge, Firefox ou Safari récent."; return; }
const tactile = matchMedia("(pointer: coarse)").matches;
if (tactile) document.body.classList.add("tactile");

/* =========================================================
   SAUVEGARDE (synchronisée avec le compte par le site)
   ========================================================= */
const CLE = "abysses-v1";
const DEFAUT = () => ({ v: 1, credits: 0, donnees: 0, niv: { coque: 0, batterie: 0, moteur: 0, projecteurs: 0, sonar: 0, soute: 0 }, rech: {}, carnet: {}, pris: {}, obj: 0, glyphes: {}, eveil: 0, fin: false, intro: false, zonesVues: {}, flags: {}, stats: { plongees: 0, profMax: 0, gains: 0, vendus: 0 }, spot: "recif", reg: { qualite: "auto", son: 1, musique: 1, inverse: 0 } });
const charger = () => { try { const d = JSON.parse(localStorage.getItem(CLE)); if (d && d.v === 1) { const b = DEFAUT(); for (const k in b) if (d[k] !== undefined) b[k] = typeof b[k] === "object" && !Array.isArray(b[k]) ? Object.assign(b[k], d[k]) : d[k]; return b; } } catch {} return DEFAUT(); };
let S = charger();
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const etape = () => (S.rech.nautile3 ? 3 : S.rech.nautile2 ? 2 : 1);
const niv = (k) => AB.AMELIO[k].niv[S.niv[k]];

/* =========================================================
   RESSOURCES
   ========================================================= */
const R = { subs: {}, decors: {}, faune: {}, vignettes: {} };
let cibleScene, bloom = [], W = 1, H = 1, echelle = 1, qualite = "haute";
let grilleSol, grilleMer, neige, rayons, sprites, spritesData;
const NB_NEIGE = 2200, NB_SPRITES = 900;

async function initialiser() {
  const prog = (p, t) => { $("#progCharg").style.width = p + "%"; if (t) $("#txtCharg").textContent = t; };
  prog(5, "Compilation des shaders…"); await frame();
  AB.creerShaders();
  prog(15, "Sculpture des fonds marins…"); await frame();
  AB.construireRelief();
  prog(35, "Croissance des coraux…"); await frame();
  AB.construireDecors();
  prog(50, "Naissance des créatures…"); await frame();
  AB.construireCreatures();
  AB.construirePlacements();
  AB.creerCreatures();
  prog(65, "Assemblage du Nautile…"); await frame();
  R.subs[etape()] = AB.sousMarin(etape());
  R.pilote = AB.pilote();
  R.navire = AB.navire();
  // tampons d'instances des décors (triés par z)
  for (const [type, liste] of Object.entries(AB.PLACEMENTS)) {
    const t = AB.tamponInstances(liste.length, false);
    liste.forEach((it, i) => { t.data.set([it.p[0], it.p[1], it.p[2], it.e, ...it.q, ...it.t, it.ph], i * AB.INST); });
    AB.envoyer(t);
    R.decors[type] = { t, zs: liste.map((x) => x.p[2]), rayon: (AB.DECORS[type] && AB.DECORS[type].m.rayon) || 3, liste };
  }
  // tampons des créatures
  const parEsp = {};
  for (const c of AB.FAUNE) (parEsp[c.esp] = parEsp[c.esp] || []).push(c);
  for (const [esp, l] of Object.entries(parEsp)) R.faune[esp] = { l, t: AB.tamponInstances(l.length, true) };
  R.faune.gardienne = { l: [], t: AB.tamponInstances(1, true) };
  prog(78, "Remplissage de l'océan…"); await frame();
  grilleSol = AB.grille(200); grilleMer = AB.grille(160);
  const nd = new Float32Array(NB_NEIGE * 4); for (let i = 0; i < NB_NEIGE; i++) nd.set([Math.random(), Math.random(), Math.random(), 0.04 + Math.random() * 0.09], i * 4);
  neige = AB.points(nd, [4]);
  rayons = AB.points(new Float32Array(64 * 4), [4]); gl.bindVertexArray(rayons.vao); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
  spritesData = new Float32Array(NB_SPRITES * 8); sprites = AB.points(spritesData, [4, 4]);
  redimensionner();
  prog(88, "Portraits du carnet…"); await frame();
  await faireVignettes();
  prog(100, "Prêt"); await pause(250);
}

function redimensionner() {
  const dpr = Math.min(window.devicePixelRatio || 1, qualite === "haute" ? 1.75 : 1.25);
  const w = Math.max(320, Math.round(innerWidth * dpr * echelle)), h = Math.max(200, Math.round(innerHeight * dpr * echelle));
  canvas.width = Math.round(innerWidth * Math.min(dpr, 1.5)); canvas.height = Math.round(innerHeight * Math.min(dpr, 1.5));
  if (cibleScene && cibleScene.w === w && cibleScene.h === h) return;
  if (cibleScene) cibleScene.liberer(); bloom.forEach((b) => b.liberer()); bloom = [];
  W = w; H = h; cibleScene = AB.cible(w, h, true, true);
  let bw = w >> 1, bh = h >> 1; const n = qualite === "basse" ? 4 : 6;
  for (let i = 0; i < n && bw > 8 && bh > 8; i++) { bloom.push(AB.cible(bw, bh, true, false)); bw >>= 1; bh >>= 1; }
}
addEventListener("resize", () => redimensionner());

/* =========================================================
   ÉCLAIRAGE / AMBIANCE
   ========================================================= */
const SOL_EAU = V.norm([0.22, 1, 0.14]), SOL_AIR = V.norm([0.62, 0.2, 0.42]);
const E = { cam: [0, 0, 0], temps: 0, spP: new Float32Array(6), spD: new Float32Array(6), ptP: new Float32Array(32), ptC: new Float32Array(24), nbPt: 0, halo: [0, 0, 0, 0] };
let AMBI = AB.ambiance(0, 0);
function preparerEnv(camPos, t) {
  E.cam = camPos; E.temps = t;
  const air = camPos[1] > 0.15;
  const m = AB.prof(camPos[1]);
  AMBI = AB.ambiance(m, S.eveil);
  E.air = air ? 1 : 0;
  E.cielH = [0.07, 0.17, 0.46]; E.cielB = [1.05, 0.5, 0.24];
  if (air) {
    E.solDir = SOL_AIR; E.solCol = [5.2, 3.4, 2.0]; E.ambH = [0.32, 0.42, 0.6]; E.ambB = [0.2, 0.16, 0.13];
    E.sigma = AMBI.sigma; E.insH = AMBI.insH; E.insB = AMBI.insB; E.caus = 0;
  } else {
    E.solDir = SOL_EAU; E.solCol = [2.6 * AMBI.sol, 2.5 * AMBI.sol, 2.3 * AMBI.sol];
    E.sigma = AMBI.sigma; E.insH = AMBI.insH; E.insB = AMBI.insB; E.caus = AMBI.caus;
    E.ambH = AMBI.insH.map((v, i) => v * 1.9 + [0.002, 0.003, 0.006][i]); E.ambB = AMBI.insB.map((v, i) => v * 1.4 + [0.001, 0.002, 0.004][i]);
  }
  E.spOn = 0; E.spCos = Math.cos(0.4); E.spC = [0, 0, 0]; E.halo = [0, 0, 0, 0]; E.nbPt = 0;
}
// lumières ponctuelles : les 8 plus proches de la caméra
const LUM = [];
function ajouterLum(p, c, r) { LUM.push({ p, c, r, d: V.dist(p, E.cam) }); }
function envoyerLums() {
  LUM.sort((a, b) => a.d - b.d);
  const n = Math.min(8, LUM.length); E.nbPt = n;
  for (let i = 0; i < n; i++) { const l = LUM[i]; E.ptP.set([l.p[0], l.p[1], l.p[2], l.r], i * 4); E.ptC.set(l.c, i * 3); }
  LUM.length = 0;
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
const sm = { pos: [0, -6, 30], vel: [0, 0, 0], lacet: 0, tang: 0, roul: 0, helice: 0, batterie: 1, coque: 1, soute: [], lum: true, uv: false, scanT: 0, cible: null, alerte: 0, grince: 0, choc: 0, sonar: 0, sonarT: -99 };
let mode = "chargement", enPause = false, temps = 0;
const cam = { pos: [0, 5, 60], cible: [0, 0, 0], fov: 1.08, lacetOff: 0, tangOff: 0.22, dist: 9 };
let navire = { pos: [23, 0, 30] };
let pilotePose = { visible: true, surPont: true, salut: 0 };
let gardienne = { actif: false, p: [0, -960, 2380], q: Q.id(), ph: 0, t: 0 };
const tresorsMonde = [];
function placerTresors() {
  tresorsMonde.length = 0;
  const qe = Q.axe([0, 1, 0], 0.4), ye = AB.sol(AB.EPAVE[0], AB.EPAVE[1]) + 0.8;
  const surEpave = { k1: [8, 2.75], k2: [-2, 2.75], k3: [-10, 6.5] };
  for (const [id, type, x, z] of AB.TRESORS) {
    let p;
    if (surEpave[id]) { const [lx, ly] = surEpave[id]; const o = Q.rot(qe, [lx, 0, 0]); p = [AB.EPAVE[0] + o[0], ye + ly, AB.EPAVE[1] + o[2]]; }
    else p = [x, AB.sol(x, z) + 0.15, z];
    tresorsMonde.push({ id, type, p, rot: (x * 13.7 + z) % 6.28 });
  }
}
const prisOuSoute = (id) => S.pris[id] || sm.soute.some((s) => s.id === id);

/* =========================================================
   ENTRÉES
   ========================================================= */
const touches = new Set();
const ent = { avance: 0, tourne: 0, monte: 0, scan: false, descT: 0 };
addEventListener("keydown", (e) => {
  if (e.repeat) { if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); return; }
  touches.add(e.code);
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  AB.son.demarrer();
  if (mode === "cine" && (e.code === "Escape" || e.code === "Enter")) { passerCine(); return; }
  if (mode !== "plongee") return;
  if (e.code === "Escape" || e.code === "KeyP") basculerPause();
  if (enPause) return;
  if (e.code === "KeyF") ramasser();
  if (e.code === "KeyR") sonar();
  if (e.code === "KeyL") { sm.lum = !sm.lum; AB.son.bip(sm.lum ? 1200 : 700, 0.05); majBoutonsT(); }
  if (e.code === "KeyU") basculerUV();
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
// souris / doigt : orbite caméra
let drag = null;
canvas.addEventListener("pointerdown", (e) => { AB.son.demarrer(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; cam.lacetOff -= dx * 0.005; cam.tangOff = Math.max(-0.6, Math.min(1.2, cam.tangOff + dy * 0.004 * (S.reg.inverse ? -1 : 1))); });
canvas.addEventListener("pointerup", () => (drag = null)); canvas.addEventListener("pointercancel", () => (drag = null));
canvas.addEventListener("wheel", (e) => { cam.dist = Math.max(5, Math.min(22, cam.dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: true });
// manette tactile
const manette = $("#manette"), bouton = $("#manette i"); let jt = null;
manette.addEventListener("pointerdown", (e) => { jt = { id: e.pointerId, r: manette.getBoundingClientRect() }; manette.setPointerCapture(e.pointerId); bougerJ(e); AB.son.demarrer(); });
manette.addEventListener("pointermove", (e) => { if (jt && jt.id === e.pointerId) bougerJ(e); });
const finJ = () => { jt = null; bouton.style.transform = ""; ent.tjx = 0; ent.tjy = 0; };
manette.addEventListener("pointerup", finJ); manette.addEventListener("pointercancel", finJ);
function bougerJ(e) { const r = jt.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } bouton.style.transform = `translate(${dx * 44}px, ${dy * 44}px)`; ent.tjx = dx; ent.tjy = dy; }
const tBoutons = { monte: false, descend: false, scan: false };
$$("#boutonsT button").forEach((b) => {
  const k = b.dataset.t;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); AB.son.demarrer(); if (k in tBoutons) tBoutons[k] = true; else if (k === "prendre") ramasser(); else if (k === "sonar") sonar(); else if (k === "lum") { if (S.rech.uv && sm.lum && !sm.uv) basculerUV(); else if (sm.uv) { basculerUV(); sm.lum = false; } else sm.lum = !sm.lum; majBoutonsT(); } });
  const up = () => { if (k in tBoutons) tBoutons[k] = false; };
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
});
function majBoutonsT() { const b = $('#boutonsT [data-t="lum"]'); b.classList.toggle("on", sm.lum); b.style.color = sm.uv ? "#c08aff" : ""; }

/* =========================================================
   RENDU
   ========================================================= */
let VP, invVP;
function fenetreZ(zs, z0, z1) { let a = 0, b = zs.length; while (a < b) { const m = (a + b) >> 1; if (zs[m] < z0) a = m + 1; else b = m; } let c = a, d = zs.length; while (c < d) { const m = (c + d) >> 1; if (zs[m] <= z1) c = m + 1; else d = m; } return [a, c - a]; }
const TYPES_CITE = { colonne: 1, bloc: 1, obelisque: 1, statue: 1, porte: 1, arche: 1, lys: 1 };
function rendreMonde(dt, opts = {}) {
  const t = temps, sh = AB.sh;
  const P = M4.persp(cam.fov, W / H, cam.pos[1] > 0.15 ? 0.25 : 0.12, cam.pos[1] > 0.15 ? 7000 : 1200), Vm = M4.regard(cam.pos, cam.cible, [0, 1, 0]);
  VP = M4.mul(P, Vm); invVP = M4.inv(VP);
  preparerEnv(cam.pos, t);
  // projecteurs du sous-marin
  const etp = etape(), sub = R.subs[etp];
  const qSub = Q.euler(sm.lacet, sm.tang, sm.roul);
  const fwd = Q.rot(qSub, [1, 0, 0]);
  const subVisible = opts.sub !== false;
  if (subVisible && sm.lum && !E.air && sm.pos[1] < -1) {
    const pl = AB.AMELIO.projecteurs.niv[S.niv.projecteurs] || 1, force = [16, 24, 34][pl - 1] * (etp === 3 ? 1.15 : 1);
    E.spOn = 1; E.spC = sm.uv ? [force * 0.42, force * 0.16, force * 1.25] : [force, force * 0.95, force * 0.86];
    const dirL = V.norm(V.add(fwd, [0, -0.1, 0]));
    const l0 = Q.rot(qSub, sub.lampes[0]), l1 = Q.rot(qSub, sub.lampes[1] || sub.lampes[0]);
    E.spP.set([sm.pos[0] + l0[0], sm.pos[1] + l0[1], sm.pos[2] + l0[2], sm.pos[0] + l1[0], sm.pos[1] + l1[1], sm.pos[2] + l1[2]]);
    E.spD.set([...dirL, ...dirL]);
    E.spCos = Math.cos(0.44);
  }
  if (subVisible && !E.air) E.halo = [sm.pos[0], sm.pos[1] + 1.5, sm.pos[2], 0.1 + lisse(300, 2000, AB.prof(sm.pos[1])) * 0.55];
  // lumières ponctuelles
  const zc = cam.pos[2];
  if (!E.air) {
    for (const it of AB.PLACEMENTS.cheminee || []) if (Math.abs(it.p[2] - zc) < 90) ajouterLum([it.p[0], it.p[1] + 8.6 * it.e, it.p[2]], [3.2, 1.1, 0.25], 26 * it.e);
    if (zc > 1800) for (const it of AB.PLACEMENTS.lys || []) if (Math.abs(it.p[2] - zc) < 40) ajouterLum([it.p[0], it.p[1] + 1.8 * it.e, it.p[2]], [0.25, 0.9 + S.eveil * 0.6, 1.1 + S.eveil * 0.6], 7);
    for (const c of R.faune.baudroie ? R.faune.baudroie.l : []) if (!c.loin) { const o = Q.rot(c.q, [0.73 * c.e, 0.58 * c.e, 0]); ajouterLum(V.add(c.p, o), [0.5, 1.4, 1.6], 7); }
    for (const tr of tresorsMonde) if (!prisOuSoute(tr.id) && Math.abs(tr.p[2] - zc) < 40) ajouterLum([tr.p[0], tr.p[1] + 1, tr.p[2]], tr.type.startsWith("cristal") || tr.type === "coeur" ? (tr.type === "cristal" ? [2.4, 0.9, 0.3] : [0.4, 2, 2.4]) : [1.4, 1.1, 0.5], 5);
    if (gardienne.actif) { const o = Q.rot(gardienne.q, [3.1, 0.65, 0]); ajouterLum(V.add(gardienne.p, o), [3, 2.4, 0.8], 30); }
  }
  if ((window.ABDBG || {}).lums) LUM.length = 0;
  envoyerLums();

  gl.bindFramebuffer(gl.FRAMEBUFFER, cibleScene.fb); gl.viewport(0, 0, W, H);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  // fond
  gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
  sh.fond.use(); AB.envoyerEclairage(sh.fond, E); sh.fond.f("uInvVP", invVP);
  gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  // relief
  const prof = -cam.pos[1];
  {
    const p = sh.sol.use(); AB.envoyerEclairage(p, E);
    const pas = 2, n = grilleSol.cotes, ox = Math.floor(cam.pos[0] / pas) * pas - (n / 2) * pas, oz = Math.floor(cam.pos[2] / pas) * pas - (n / 2) * pas;
    p.f("uVP", VP).f("uOrig", ox, oz).f("uPas", pas).f("uMonde", AB.GRILLE.X0, AB.GRILLE.Z0, AB.GRILLE.PAS, AB.GRILLE.NX).f("uEveil", S.eveil).f("uUV", sm.uv ? 1 : 0);
    gl.uniform3fv(p.loc("uSources[0]"), AB.SOURCES.flatMap(([x, z]) => [x, 0, z]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, AB.texRelief); p.i("uH", 0);
    gl.bindVertexArray(grilleSol.vao); gl.drawElements(gl.TRIANGLES, grilleSol.n, gl.UNSIGNED_INT, 0);
  }
  // objets
  const po = sh.obj.use(); AB.envoyerEclairage(po, E);
  po.f("uVP", VP).f("uT", t).f("uEmisMul", 1).f("uBrill", 0.3).f("uOpac", 1).f("uEmisCol", [0, 0, 0]);
  const portee = E.air ? 220 : Math.min(260, 40 + 1 / Math.max(0.012, E.sigma[2]) * 3);
  const glowCite = 0.25 + S.eveil * 0.9 + (sm.uv ? 0.6 : 0);
  for (const [type, d] of Object.entries(R.decors)) {
    const def = AB.DECORS[type]; if (!def) continue;
    const marge = d.rayon * 2.5 + 10;
    const [a, nb] = fenetreZ(d.zs, zc - portee - marge, zc + portee + marge);
    if (!nb || ((window.ABDBG || {}).decors) || ((window.ABDBG || {}).skip || []).includes(type)) continue;
    po.i("uAnim", def.anim || 0).f("uVit", 1).f("uEmisMul", TYPES_CITE[type] ? glowCite : 1);
    AB.dessinerInst(def.m, d.t, a, nb);
  }
  po.f("uEmisMul", 1);
  // créatures
  for (const [esp, F] of Object.entries(R.faune)) {
    const K = AB.CREATURES[esp]; if (!K) continue;
    let n = 0;
    for (const c of F.l) { if (c.loin || Math.abs(c.p[2] - zc) > portee + 20) continue; F.t.data.set([c.p[0], c.p[1], c.p[2], c.e, ...c.q, 1, 1, 1, c.ph + c.vit * 0], n * AB.INST); n++; }
    if (!n || (window.ABDBG || {}).faune) continue;
    AB.envoyer(F.t, n);
    po.i("uAnim", K.anim).f("uVit", K.vit).f("uBrill", K.brill || 0.4);
    AB.dessinerInst(K.m, F.t, 0, n);
  }
  if (gardienne.actif) { po.i("uAnim", 6).f("uVit", 0.6).f("uBrill", 0.6); AB.dessiner(AB.CREATURES.gardienne.m, gardienne.p, gardienne.q, 1, [1, 1, 1], gardienne.ph); }
  // trésors
  po.i("uAnim", 0).f("uVit", 1).f("uBrill", 1.2);
  for (const tr of tresorsMonde) {
    if (prisOuSoute(tr.id) || Math.abs(tr.p[2] - zc) > portee || (window.ABDBG || {}).tresors) continue;
    const m = AB.DECORS[tr.type]; if (!m) continue;
    const ech = tr.type === "coeur" ? 1.2 : tr.type === "cristal" || tr.type === "cristalB" ? 0.9 : 1;
    const yb = tr.type === "coeur" ? 2.2 + Math.sin(t * 1.3) * 0.3 : 0;
    AB.dessiner(m.m, [tr.p[0], tr.p[1] + yb, tr.p[2]], Q.axe([0, 1, 0], tr.rot + (tr.type === "coeur" ? t * 0.4 : 0)), ech);
  }
  po.f("uBrill", 0.35);
  // navire
  if (cam.pos[1] > -110) {
    const qn = Q.mul(Q.axe([1, 0, 0], Math.sin(t * 0.7) * 0.015), Q.axe([0, 0, 1], Math.sin(t * 0.5) * 0.01));
    AB.dessiner(R.navire, [navire.pos[0], navire.pos[1] + Math.sin(t * 0.6) * 0.2, navire.pos[2]], qn, 1);
    navire.q = qn;
  }
  // pilote sur le pont
  if (pilotePose.surPont) dessinerPilote(po, pilotePose.pos || [navire.pos[0] - 8, 3.4, navire.pos[2] + 2.6], Q.axe([0, 1, 0], pilotePose.lacet ?? 2.2), 0.62, pilotePose.salut);
  // sous-marin
  if (subVisible) {
    po.f("uBrill", 1.4);
    AB.dessiner(sub.coque, sm.pos, qSub, 1);
    const pH = Q.rot(qSub, [-sub.L / 2 - 0.12, 0, 0]);
    AB.dessiner(sub.helice, V.add(sm.pos, pH), Q.mul(qSub, Q.axe([1, 0, 0], sm.helice)), 1);
    if (!pilotePose.surPont) dessinerPilote(po, V.add(sm.pos, Q.rot(qSub, [sub.xd - 0.28, -0.32, 0])), qSub, 0.5, 0);
  }
  // océan
  if (cam.pos[1] > -95) {
    const pm = sh.mer.use(); AB.envoyerEclairage(pm, E);
    const pas = 3, n = grilleMer.cotes, ox = Math.floor(cam.pos[0] / pas) * pas - (n / 2) * pas, oz = Math.floor(cam.pos[2] / pas) * pas - (n / 2) * pas;
    pm.f("uVP", VP).f("uOrig", ox, oz).f("uPas", pas).f("uT", t).f("uLoin", 0).f("uCamM", cam.pos);
    gl.bindVertexArray(grilleMer.vao); gl.drawElements(gl.TRIANGLES, grilleMer.n, gl.UNSIGNED_INT, 0);
    if (E.air) { const pl = 60, ol = Math.floor(cam.pos[0] / pl) * pl - (n / 2) * pl, zl = Math.floor(cam.pos[2] / pl) * pl - (n / 2) * pl; pm.f("uOrig", ol, zl).f("uPas", pl).f("uLoin", 1); gl.drawElements(gl.TRIANGLES, grilleMer.n, gl.UNSIGNED_INT, 0); }
  }
  // dôme de verre (transparent)
  if (subVisible) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const pv = sh.obj.use(); pv.i("uAnim", 0).f("uOpac", 0.26).f("uBrill", 4);
    AB.dessiner(sub.verre, sm.pos, qSub, 1);
    pv.f("uOpac", 1);
  }
  // passes additives
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  if (!E.air) {
    // rayons de soleil
    if (E.caus > 0.05) {
      const pr = sh.rayon.use(); AB.envoyerEclairage(pr, E); pr.f("uVP", VP).f("uCam", cam.pos).f("uT", t).f("uH", 90).f("uForce", E.caus * 1.3);
      const d = new Float32Array(49 * 4); let k = 0; const cell = 22;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const gx = Math.floor(cam.pos[0] / cell) + i, gz = Math.floor(cam.pos[2] / cell) + j, h = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1; d.set([gx * cell + h * cell, gz * cell + ((h * 7.1) % 1) * cell, 3 + h * 7, h], k * 4); k++; }
      AB.majPoints(rayons, d, 49); gl.bindVertexArray(rayons.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 49);
    }
    // faisceaux des projecteurs
    if (E.spOn) {
      const pf = sh.fais.use(); AB.envoyerEclairage(pf, E);
      const pl = AB.AMELIO.projecteurs.niv[S.niv.projecteurs] || 1, Lb = [26, 36, 48][pl - 1];
      const dens = 0.03 + lisse(60, 900, AB.prof(sm.pos[1])) * 0.1;
      pf.f("uVP", VP).f("uForce", dens).f("uCoul", sm.uv ? [0.5, 0.2, 1.4] : [1, 0.95, 0.85]);
      const qL = Q.mul(qSub, Q.axe([0, 0, 1], -0.1));
      for (const l of sub.lampes) AB.dessiner(AB.DECORS.faisceau.m, V.add(sm.pos, Q.rot(qSub, l)), qL, Lb);
    }
    // rayon de scan
    if (sm.scanT > 0 && sm.cible) {
      const pf = sh.fais.use(); AB.envoyerEclairage(pf, E);
      const o = V.add(sm.pos, Q.rot(qSub, [sub.xd, -0.3, 0])), d = V.sub(sm.cible.p, o), L = V.len(d), dn = V.mul(d, 1 / L);
      const lac = Math.atan2(-dn[2], dn[0]), tg = Math.asin(Math.max(-1, Math.min(1, dn[1])));
      pf.f("uVP", VP).f("uForce", 0.25 + Math.sin(t * 30) * 0.05).f("uCoul", [0.3, 1.6, 0.9]);
      AB.dessiner(AB.DECORS.faisceau.m, o, Q.euler(lac, tg, t * 3), L);
    }
    // neige marine
    const pn = sh.neige.use(); AB.envoyerEclairage(pn, E); pn.f("uVP", VP).f("uCam", cam.pos).f("uT", t).f("uBoite", 46).f("uPx", H * 0.9);
    gl.bindVertexArray(neige.vao); gl.drawArrays(gl.POINTS, 0, qualite === "basse" ? NB_NEIGE >> 1 : NB_NEIGE);
  }
  // sprites (bulles, étincelles, lueurs)
  const DBG = window.ABDBG || {};
  const ns = DBG.sprites ? 0 : remplirSprites(t);
  if (ns) { const ps = sh.sprite.use(); AB.envoyerEclairage(ps, E); ps.f("uVP", VP).f("uPx", H * 0.9); AB.majPoints(sprites, spritesData, ns); gl.bindVertexArray(sprites.vao); gl.drawArrays(gl.POINTS, 0, ns); }
  gl.disable(gl.BLEND); gl.depthMask(true);
  postTraitement(t, opts);
}
function dessinerPilote(po, pos, q, e, salut) {
  const P = R.pilote, at = (l) => V.add(pos, Q.rot(q, V.mul(l, e)));
  po.i("uAnim", 0);
  AB.dessiner(P.corps, pos, q, e);
  AB.dessiner(P.tete, at([0, 0.46 + Math.sin(temps * 1.6) * 0.01, 0]), Q.mul(q, Q.axe([0, 1, 0], Math.sin(temps * 0.5) * 0.25)), e);
  AB.dessiner(P.brasG, at([0, 0.12, -0.25]), Q.mul(q, Q.axe([1, 0, 0], 0.15)), e);
  const lev = salut ? -2.5 + Math.sin(temps * 9) * 0.35 : -0.15;
  AB.dessiner(P.brasD, at([0, 0.12, 0.25]), Q.mul(q, Q.axe([1, 0, 0], -lev)), e);
}

// ---------- Particules ----------
const bulles = [];
function emettreBulles(p, n, dispersion = 0.3, vit = 1) { for (let i = 0; i < n; i++) bulles.push({ p: [p[0] + (Math.random() - 0.5) * dispersion, p[1] + (Math.random() - 0.5) * dispersion, p[2] + (Math.random() - 0.5) * dispersion], v: [(Math.random() - 0.5) * 0.4, (0.8 + Math.random()) * vit, (Math.random() - 0.5) * 0.4], s: 0.04 + Math.random() * 0.09, vie: 3 + Math.random() * 3 }); if (bulles.length > 500) bulles.splice(0, bulles.length - 500); }
const etincelles = [];
function majParticules(dt) {
  for (let i = bulles.length - 1; i >= 0; i--) { const b = bulles[i]; b.vie -= dt; b.v[1] += dt * 0.6; b.p[0] += b.v[0] * dt + Math.sin(temps * 3 + i) * dt * 0.2; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; if (b.vie <= 0 || b.p[1] > -0.2) bulles.splice(i, 1); }
  for (let i = etincelles.length - 1; i >= 0; i--) { const s = etincelles[i]; s.vie -= dt; s.p = V.add(s.p, V.mul(s.v, dt)); s.v = V.mul(s.v, 1 - dt * 1.5); if (s.vie <= 0) etincelles.splice(i, 1); }
}
function remplirSprites(t) {
  let n = 0; const d = spritesData, zc = cam.pos[2];
  const push = (p, s, c, type) => { if (n >= NB_SPRITES) return; d.set([p[0], p[1], p[2], s, c[0], c[1], c[2], type], n * 8); n++; };
  if (!E.air) for (const b of bulles) push(b.p, b.s, [1, 1, 1], 0);
  for (const s of etincelles) push(s.p, s.s * Math.min(1, s.vie * 2), s.c, s.type ?? 1);
  if (!E.air) {
    for (const tr of tresorsMonde) { if (prisOuSoute(tr.id) || Math.abs(tr.p[2] - zc) > 120) continue; const k = Math.sin(t * 2.3 + tr.rot * 5); push([tr.p[0], tr.p[1] + 0.9, tr.p[2]], 0.5 + k * 0.25, [2.2, 1.7, 0.7], 1); push([tr.p[0], tr.p[1] + 0.6, tr.p[2]], 3.5, [0.12, 0.09, 0.03], 2); }
    for (const it of AB.PLACEMENTS.cheminee || []) { if (Math.abs(it.p[2] - zc) > 140) continue; const top = [it.p[0], it.p[1] + 8.6 * it.e, it.p[2]]; push(top, 6 * it.e, [1.4, 0.45, 0.1], 2); for (let k = 0; k < 6; k++) { const ph = (t * 0.25 + k / 6 + it.ph) % 1; push([top[0] + Math.sin(k * 3 + t) * ph, top[1] + ph * 10, top[2] + Math.cos(k * 2 + t) * ph], 1.5 + ph * 3, [0.5 * (1 - ph), 0.16 * (1 - ph), 0.03], 2); } }
    if (zc > 1800) for (const it of AB.PLACEMENTS.lys || []) { if (Math.abs(it.p[2] - zc) > 90) continue; push([it.p[0], it.p[1] + 1.75 * it.e, it.p[2]], 2.2 * it.e, [0.15, 0.6 + S.eveil * 0.4, 0.7 + S.eveil * 0.4], 2); }
    if (R.faune.atolla) for (const c of R.faune.atolla.l) if (!c.loin) push(c.p, 1.6 * c.e, [0.08, 0.16, 0.6], 2);
    if (R.faune.baudroie) for (const c of R.faune.baudroie.l) if (!c.loin) push(V.add(c.p, Q.rot(c.q, [0.73 * c.e, 0.58 * c.e, 0])), 0.9, [0.4, 1.2, 1.4], 2);
    if (gardienne.actif) for (const z of [-1.1, 1.1]) push(V.add(gardienne.p, Q.rot(gardienne.q, [3.1, 0.65, z])), 3, [1.6, 1.2, 0.3], 2);
  }
  return n;
}

// ---------- Post-traitement ----------
const POST = { flash: 0, flashCol: [1, 1, 1], degat: 0, noir: 0 };
function postTraitement(t, opts) {
  const sh = AB.sh;
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  let src = cibleScene;
  sh.seuil.use(); gl.bindFramebuffer(gl.FRAMEBUFFER, bloom[0].fb); gl.viewport(0, 0, bloom[0].w, bloom[0].h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); sh.seuil.i("uTex", 0).f("uSeuil", E.air ? 1.6 : 0.85); gl.drawArrays(gl.TRIANGLES, 0, 3);
  sh.bas.use();
  for (let i = 1; i < bloom.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, bloom[i].fb); gl.viewport(0, 0, bloom[i].w, bloom[i].h); gl.bindTexture(gl.TEXTURE_2D, bloom[i - 1].tex); sh.bas.i("uTex", 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  sh.haut.use(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = bloom.length - 2; i >= 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, bloom[i].fb); gl.viewport(0, 0, bloom[i].w, bloom[i].h); gl.bindTexture(gl.TEXTURE_2D, bloom[i + 1].tex); sh.haut.i("uTex", 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  const f = sh.final.use();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); f.i("uTex", 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom[0].tex); f.i("uBloom", 1);
  const air = E.air;
  f.f("uExpo", air ? 0.95 : AMBI.expo).f("uBloomF", air ? 0.25 : AMBI.bloom * 0.5).f("uT", t).f("uVign", air ? 0.35 : 0.55).f("uSat", air ? 1.08 : AMBI.sat)
    .f("uFlash", POST.flash).f("uFlashCol", POST.flashCol).f("uDegat", POST.degat).f("uGrain", 0.035).f("uOndule", air ? 0 : 1).f("uNoir", POST.noir)
    .f("uLift", air ? [0.0, 0.0, 0.01] : AMBI.lift).f("uGain", air ? [1.02, 1.0, 0.97] : AMBI.gain);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.activeTexture(gl.TEXTURE0);
}

/* =========================================================
   VIGNETTES DU CARNET (rendues en 3D au chargement)
   ========================================================= */
async function faireVignettes() {
  const w = 256, h = 176, c = AB.cible(w, h, false, true), cv = document.createElement("canvas"); cv.width = w; cv.height = h; const ctx = cv.getContext("2d"); const px = new Uint8Array(w * h * 4);
  const liste = [];
  for (const e of AB.ESPECES) liste.push([e.id, e.t === "faune" ? AB.CREATURES[e.id] : AB.DECORS[e.id], e.t === "faune", e.id === "gardienne" ? 0.42 : 1]);
  for (const k of Object.keys(AB.TYPES_TRESOR)) liste.push(["t:" + k, AB.DECORS[k], false, 1]);
  let i = 0;
  for (const [id, def, faune, zoom] of liste) {
    if (!def) continue;
    const m = def.m, r = m.rayon * zoom;
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const cy = faune ? 0 : r * 0.45, eye = faune ? [r * 0.55, r * 0.32, r * 1.95] : [r * 0.7, cy + r * 0.45, r * 1.75];
    const VPv = M4.mul(M4.persp(0.7, w / h, 0.05, r * 20), M4.regard(eye, [faune ? -r * 0.05 : 0, cy, 0], [0, 1, 0]));
    const p = AB.sh.obj.use();
    const Ev = { cam: eye, temps: 1.3, solDir: V.norm([0.4, 0.9, 0.6]), solCol: [0.55, 0.55, 0.52], ambH: [0.16, 0.2, 0.25], ambB: [0.05, 0.05, 0.07], sigma: [0, 0, 0], insH: [0, 0, 0], insB: [0, 0, 0], air: 1, caus: 0, spP: new Float32Array(6), spD: new Float32Array(6), spC: [0, 0, 0], spCos: 1, spOn: 0, ptP: new Float32Array(32), ptC: new Float32Array(24), nbPt: 1, halo: [0, 0, 0, 0], cielH: [0, 0, 0], cielB: [0, 0, 0] };
    Ev.ptP.set([-r * 1.5, r * 0.5, r * 1.2, r * 6]); Ev.ptC.set([0.1, 0.35, 0.45]);
    AB.envoyerEclairage(p, Ev);
    p.f("uVP", VPv).f("uT", 1.3).i("uAnim", def.anim || 0).f("uVit", 1).f("uEmisMul", 0.28).f("uBrill", 0.5).f("uOpac", 1).f("uEmisCol", [0, 0, 0]);
    AB.dessiner(m, [0, 0, 0], faune ? Q.axe([0, 1, 0], 0.35) : Q.axe([0, 1, 0], 0.5), 1);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4; for (let k = 0; k < 3; k++) img.data[d + k] = Math.min(255, Math.pow(px[s + k] / 255 * 1.35, 1 / 2.2) * 255); img.data[d + 3] = px[s + 3]; }
    ctx.clearRect(0, 0, w, h); ctx.putImageData(img, 0, 0);
    R.vignettes[id] = cv.toDataURL("image/png");
    if (++i % 6 === 0) await frame();
  }
  c.liberer(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

/* =========================================================
   PLONGÉE : PHYSIQUE ET RÈGLES
   ========================================================= */
const COLLISIONS = { cheminee: 1.6, colonne: 1.0, statue: 1.6, obelisque: 1.1, roche0: 0.85, roche1: 0.85, roche2: 0.85, arche: 0 };
function collisions(p, r) {
  // relief
  const sol = AB.sol(p[0], p[2]);
  let choc = 0;
  if (p[1] < sol + r) { choc = Math.max(choc, sol + r - p[1]); p[1] = sol + r; }
  // parois : on teste autour
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = AB.sol(p[0] + dx * r, p[2] + dz * r); if (p[1] < s + r * 0.6) { p[0] -= dx * 0.08; p[2] -= dz * 0.08; } }
  p[0] = Math.max(-236, Math.min(236, p[0])); p[2] = Math.max(-120, Math.min(2500, p[2]));
  if (p[1] > -1.4) p[1] = -1.4;
  // objets
  for (const [type, rr] of Object.entries(COLLISIONS)) {
    const d = R.decors[type]; if (!d) continue;
    const [a, nb] = fenetreZ(d.zs, p[2] - 30, p[2] + 30);
    for (let i = a; i < a + nb; i++) {
      const it = d.liste[i], rad = rr * it.e + r;
      if (type.startsWith("roche")) { const dd = V.dist(p, it.p); if (dd < rad) { const n = V.norm(V.sub(p, it.p)); const k = rad - dd; p[0] += n[0] * k; p[1] += n[1] * k; p[2] += n[2] * k; choc = Math.max(choc, k); } }
      else { const dx = p[0] - it.p[0], dz = p[2] - it.p[2], dd = Math.hypot(dx, dz), haut = type === "cheminee" ? 8.6 * it.e : type === "colonne" ? 7.6 * it.e : 7 * it.e; if (dd < rad && p[1] < it.p[1] + haut) { const k = (rad - dd) / (dd || 1); p[0] += dx * k; p[2] += dz * k; choc = Math.max(choc, rad - dd); } }
    }
  }
  // épave : chapelet de sphères
  const de = Math.hypot(p[0] - AB.EPAVE[0], p[2] - AB.EPAVE[1]);
  if (de < 22) { const qe = Q.axe([0, 1, 0], 0.4), ye = AB.sol(AB.EPAVE[0], AB.EPAVE[1]) + 0.8; for (let x = -12; x <= 12; x += 4) { const o = Q.rot(qe, [x, 0, 0]), c = [AB.EPAVE[0] + o[0], ye + 1.2, AB.EPAVE[1] + o[2]], dd = V.dist(p, c), rad = 3.3 + r; if (dd < rad) { const n = V.norm(V.sub(p, c)), k = rad - dd; p[0] += n[0] * k; p[1] += n[1] * k; p[2] += n[2] * k; } } }
  // porte de la cité
  if (Math.abs(p[2] - AB.PORTE[1]) < 6) { const yp = AB.sol(AB.PORTE[0], AB.PORTE[1]); for (const x of [-12.6, 12.6]) { const dx = p[0] - x; if (Math.abs(dx) < 3 + r && p[1] < yp + 34) p[0] = x + Math.sign(dx || 1) * (3 + r); } }
  return choc;
}
function majSousMarin(dt) {
  const k = lireClavier();
  let av = k.av, to = k.to, mo = k.mo;
  if (ent.tjx || ent.tjy) { av = -ent.tjy; to = -ent.tjx * 0.9; }
  if (tBoutons.monte) mo = 1; if (tBoutons.descend) mo = -1;
  ent.scan = k.scan || tBoutons.scan;
  const nm = S.niv.moteur, vH = [6, 7.5, 9.5, 12][nm], vV = [4, 5, 6.5, 8.5][nm];
  if (mo < 0) ent.descT += dt; else ent.descT = 0;
  const lest = ent.descT > 0.9 ? 1.7 : 1;
  sm.lacet += to * dt * 1.25;
  const fwd = [Math.cos(sm.lacet), 0, -Math.sin(sm.lacet)];
  const cibleV = V.add(V.mul(fwd, av * vH * (av < 0 ? 0.5 : 1)), [0, mo * vV * (mo < 0 ? lest : 1), 0]);
  sm.vel = V.lerp(sm.vel, cibleV, Math.min(1, dt * 1.1));
  const avant = sm.pos.slice();
  sm.pos = V.add(sm.pos, V.mul(sm.vel, dt));
  const choc = collisions(sm.pos, etape() === 3 ? 1.5 : etape() === 2 ? 1.25 : 1.05);
  const vitImpact = V.len(sm.vel);
  if (choc > 0.05 && vitImpact > 3.2 && temps - sm.choc > 0.8) { sm.choc = temps; sm.coque = Math.max(0, sm.coque - (vitImpact - 3) * 0.012); secousse = 0.5; AB.son.grince(0.6); emettreBulles(sm.pos, 12, 1.2); }
  if (choc > 0) sm.vel = V.mul(V.sub(sm.pos, avant), 1 / Math.max(dt, 1e-3));
  // attitude visuelle
  const vf = V.dot(sm.vel, fwd);
  sm.tang += ((Math.max(-0.35, Math.min(0.35, sm.vel[1] * 0.05 + (mo * 0.12)))) - sm.tang) * Math.min(1, dt * 2);
  sm.roul += ((-to * 0.22 * Math.min(1, Math.abs(vf) / 3 + 0.3)) - sm.roul) * Math.min(1, dt * 2.5);
  sm.helice += dt * (2 + Math.abs(av) * 22 + Math.abs(mo) * 6);
  // bulles d'hélice
  if (Math.abs(av) > 0.1 && Math.random() < dt * 30) emettreBulles(V.add(sm.pos, Q.rot(Q.euler(sm.lacet, sm.tang, 0), [-R.subs[etape()].L / 2 - 0.4, 0, 0])), 1, 0.4, 0.6);
  if (mo > 0.1 && Math.random() < dt * 14) emettreBulles(V.add(sm.pos, [0, -0.6, 0]), 1, 1, 0.8);
  // batterie
  const cap = niv("batterie");
  sm.batterie -= (dt / cap) * (0.85 + Math.abs(av) * 0.35 + Math.abs(mo) * 0.15 + (sm.lum ? 0.12 : 0) + (sm.uv ? 0.12 : 0));
  // pression
  const m = AB.prof(sm.pos[1]), lim = niv("coque");
  if (m > lim) {
    sm.coque -= dt * (0.015 + ((m - lim) / 1000) * 0.35);
    if (temps - sm.grince > 2.2 - Math.min(1.6, (m - lim) / 150)) { sm.grince = temps; AB.son.grince(1); secousse = Math.max(secousse, 0.25); }
    if (!sm.alerte) { sm.alerte = 1; toast("La coque n'est pas faite pour cette profondeur !", "rouge"); AB.son.alarme(); }
  } else if (m < lim - 30) sm.alerte = 0;
  POST.degat += ((m > lim ? 0.5 + Math.sin(temps * 6) * 0.2 : sm.coque < 0.3 ? 0.25 : 0) - POST.degat) * Math.min(1, dt * 3);
  if (m > S.stats.profMax) S.stats.profMax = Math.round(m);
  if (sm.batterie <= 0 || sm.coque <= 0) { sm.batterie = Math.max(0, sm.batterie); remontee(true); }
}
let secousse = 0;

// ---- scan ----
function chercherCible() {
  const dir = V.norm(V.sub(cam.cible, cam.pos)), portee = S.rech.scanner ? 22 : 14;
  let best = null, bs = 0;
  const tester = (p, info) => { const d = V.sub(p, sm.pos), L = V.len(d); if (L > portee) return; const dc = V.norm(V.sub(p, cam.pos)), c = V.dot(dc, dir); if (c < 0.86) return; const s = c * 2 - L / portee + (info.connu ? -0.6 : 0); if (s > bs) { bs = s; best = Object.assign({ p, L }, info); } };
  const zc = sm.pos[2];
  for (const c of AB.FAUNE) { if (c.loin || Math.abs(c.p[2] - zc) > portee + 2) continue; tester(c.p, { id: c.esp, connu: !!S.carnet[c.esp], ref: c }); }
  if (gardienne.actif) tester(V.add(gardienne.p, Q.rot(gardienne.q, [0, 0, 0])), { id: "gardienne", connu: !!S.carnet.gardienne, ref: gardienne });
  for (const e of AB.ESPECES) {
    if (e.t !== "flore") continue; const d = R.decors[e.id]; if (!d) continue;
    const [a, nb] = fenetreZ(d.zs, zc - portee, zc + portee);
    for (let i = a; i < a + nb; i++) { const it = d.liste[i]; tester([it.p[0], it.p[1] + (e.id === "kelp" ? 6 : e.id === "cheminee" ? 5 : 0.8) * it.e, it.p[2]], { id: e.id, connu: !!S.carnet[e.id] }); }
  }
  if (sm.uv) AB.GLYPHES.forEach(([x, z], i) => { const y = AB.sol(x, z) + 7.7; tester([x, y, z], { id: "glyphe", glyphe: i, connu: !!S.glyphes[i] }); });
  return best;
}
function majScan(dt) {
  let c = chercherCible();
  if (sm.cible && ent.scan && sm.scanT > 0 && c && c.id !== sm.cible.id) {
    const old = sm.cible, p = old.ref && old.ref.p ? old.ref.p : old.p, L = V.dist(p, sm.pos);
    if (L < (S.rech.scanner ? 24 : 16)) c = Object.assign({}, old, { p, L });
  }
  if (!c || (sm.cible && c.id !== sm.cible.id) || (sm.cible && c.glyphe !== sm.cible.glyphe)) sm.scanT = 0;
  sm.cible = c;
  if (c && !c.connu && ent.scan) {
    const duree = (S.rech.scanner ? 1.1 : 2.2) / (etape() === 3 ? 1.5 : 1);
    if (sm.scanT === 0) AB.son.bip(1500, 0.05, 0.05);
    sm.scanT += dt / duree;
    if (Math.random() < dt * 8) AB.son.bip(1800 + sm.scanT * 900, 0.03, 0.03);
    if (sm.scanT >= 1) { sm.scanT = 0; if (c.id === "glyphe") scannerGlyphe(c.glyphe); else decouvrir(c.id, c.ref); }
  } else sm.scanT = Math.max(0, sm.scanT - dt * 2);
}
function decouvrir(id, ref) {
  const e = AB.ESP[id]; if (!e || S.carnet[id]) return;
  S.carnet[id] = Date.now(); S.donnees += e.d; sauver();
  AB.son.decouverte(); afficherFiche(e);
  for (let i = 0; i < 30; i++) etincelles.push({ p: ref && ref.p ? ref.p.slice() : V.add(sm.pos, [3, 0, 0]), v: [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5], s: 0.35, vie: 1 + Math.random(), c: [0.6, 2.2, 1.2], type: 1 });
  verifierObjectifs();
  if (e.rare && ref && id !== "gardienne") cineRare(e, ref);
}
let ficheMin = 0;
function afficherFiche(e) {
  const f = $("#fiche"); $("img", f).src = R.vignettes[e.id] || ""; $("h3", f).textContent = e.nom; $("em", f).textContent = e.latin; $("p", f).textContent = e.desc; $(".gain", f).textContent = `+${e.d} données de recherche`;
  $("small", f).textContent = e.inconnue ? "ESPÈCE INCONNUE DE LA SCIENCE" : e.t === "flore" ? "NOUVELLE DÉCOUVERTE" : "NOUVELLE ESPÈCE";
  f.classList.add("on"); clearTimeout(ficheMin); ficheMin = setTimeout(() => f.classList.remove("on"), 6500);
}
function scannerGlyphe(i) {
  if (S.glyphes[i]) return;
  S.glyphes[i] = 1; S.donnees += 15; sauver(); AB.son.decouverte();
  const n = Object.keys(S.glyphes).length;
  toast(`Obélisque ${n}/3 déchiffré`, "vert");
  if (n >= 3) { verifierObjectifs(); cineEveil(); }
}
// ---- trésors ----
function tresorProche() {
  const portee = etape() >= 2 ? 8 : 5.5; let best = null, bd = portee;
  for (const tr of tresorsMonde) { if (prisOuSoute(tr.id)) continue; const d = V.dist(sm.pos, tr.p); if (d < bd) { bd = d; best = tr; } }
  return best;
}
function ramasser() {
  if (mode !== "plongee" || enPause) return;
  const tr = tresorProche(); if (!tr) return;
  const cap = niv("soute");
  if (sm.soute.length >= cap) { toast("Soute pleine : remonte vendre tes trésors", "rouge"); AB.son.alarme(); return; }
  sm.soute.push({ id: tr.id, type: tr.type });
  AB.son.tresor(); emettreBulles(tr.p, 25, 1.2, 1.2);
  for (let i = 0; i < 26; i++) etincelles.push({ p: [tr.p[0], tr.p[1] + 0.6, tr.p[2]], v: [(Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4], s: 0.4, vie: 1.2, c: [2.4, 1.8, 0.6], type: 1 });
  const T = AB.TYPES_TRESOR[tr.type];
  toast(`${T.nom} récupéré · ${T.valeur} crédits à la vente`, "or");
  if (tr.type === "coeur") { /* fin du voyage */ }
  majSoute();
}
// ---- sonar ----
const marqueurs = [];
function sonar() {
  if (mode !== "plongee" || enPause) return;
  if (temps - sm.sonarT < 4) return;
  sm.sonarT = temps; AB.son.ping();
  const o = $("#onde"); o.classList.remove("go"); void o.offsetWidth; o.classList.add("go");
  const nv = S.niv.sonar; marqueurs.length = 0;
  if (!nv) { toast("Sonar de base : améliore-le à l'atelier pour repérer les trésors", ""); return; }
  const portee = nv >= 2 ? 300 : 130;
  for (const tr of tresorsMonde) if (!prisOuSoute(tr.id) && V.dist(tr.p, sm.pos) < portee) marqueurs.push({ p: [tr.p[0], tr.p[1] + 1, tr.p[2]], c: "tr", fin: temps + 12 });
  if (nv >= 2) { const vus = new Set(); for (const c of AB.FAUNE) if (!S.carnet[c.esp] && !vus.has(c.esp) && V.dist(c.p, sm.pos) < portee) { vus.add(c.esp); marqueurs.push({ ref: c, c: "es", fin: temps + 12 }); } }
  if (sm.uv || S.rech.uv) AB.GLYPHES.forEach(([x, z], i) => { if (!S.glyphes[i] && Math.hypot(x - sm.pos[0], z - sm.pos[2]) < 400) marqueurs.push({ p: [x, AB.sol(x, z) + 8, z], c: "gl", fin: temps + 12 }); });
  toast(`Sonar : ${marqueurs.length} signal${marqueurs.length > 1 ? "s" : ""} détecté${marqueurs.length > 1 ? "s" : ""}`, "");
}
function basculerUV() {
  if (!S.rech.uv) { toast("Recherche les projecteurs UV à la surface", ""); return; }
  sm.uv = !sm.uv; if (sm.uv) sm.lum = true; AB.son.bip(sm.uv ? 600 : 400, 0.12, 0.06); majBoutonsT();
}

/* =========================================================
   OBJECTIFS
   ========================================================= */
const vendusDe = (pref) => Object.keys(S.pris).some((id) => id.startsWith(pref));
const COND = {
  scan3: () => AB.ESPECES.filter((e) => e.z === "recif" && S.carnet[e.id]).length >= 3,
  tresor2: () => S.stats.vendus >= 2,
  coque2: () => S.niv.coque >= 1,
  epave: () => S.flags.epave,
  coffre: () => S.pris.k2,
  crepus: () => S.stats.profMax >= 700,
  atolla: () => S.carnet.atolla,
  nautile2: () => S.rech.nautile2,
  abysses: () => S.stats.profMax >= 1850,
  sources: () => S.flags.sources,
  cristal: () => ["a1", "a2", "a3"].some((k) => S.pris[k]),
  nautile3: () => S.rech.nautile3,
  uv: () => S.rech.uv,
  cite: () => S.stats.profMax >= 3800,
  glyphes: () => Object.keys(S.glyphes).length >= 3,
  porte: () => S.fin,
  carnet: () => AB.ESPECES.every((e) => S.carnet[e.id]),
};
function verifierObjectifs() {
  let change = false;
  while (S.obj < AB.OBJECTIFS.length) {
    const o = AB.OBJECTIFS[S.obj];
    if (!COND[o.id] || !COND[o.id]()) break;
    S.obj++; change = true;
    if (o.rec) S.credits += o.rec;
    if (o.id !== "carnet") toast(`Objectif accompli${o.rec ? ` · +${o.rec} crédits` : ""}`, "vert");
    try { window.BS && BS.evenement && BS.evenement("objectif"); } catch {}
  }
  if (change) { sauver(); majObjectif(true); majRessources(); }
}
function majObjectif(flash) {
  const o = AB.OBJECTIFS[S.obj];
  let txt = o ? o.txt : "Le carnet est complet. Bravo, explorateur.";
  if (o && o.id === "carnet") { const n = AB.ESPECES.filter((e) => S.carnet[e.id]).length; txt += ` (${n}/${AB.ESPECES.length})`; }
  $("#objTxt").textContent = txt;
  if (flash) { const el = $("#objectif"); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
}

/* =========================================================
   INTERFACE (HUD)
   ========================================================= */
const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
function toast(t, c = "") { const d = document.createElement("div"); d.className = "toast panneau " + c; d.textContent = t; $("#toasts").appendChild(d); setTimeout(() => d.remove(), 3700); while ($("#toasts").children.length > 3) $("#toasts").firstChild.remove(); }
function majRessources() { $("#credits").textContent = fmt(S.credits); $("#donnees").textContent = fmt(S.donnees); }
function majSoute() { const cap = niv("soute"), el = $("#soute"); el.innerHTML = `<span style="width:62px">Soute</span>` + Array.from({ length: cap }, (_, i) => `<i class="${i < sm.soute.length ? "plein" : ""}"></i>`).join(""); }
const projeter = (p) => { const s = M4.proj(VP, p); if (s[2] <= 0) return null; return [(s[0] * 0.5 + 0.5) * innerWidth, (0.5 - s[1] * 0.5) * innerHeight, s[2]]; };
let zoneAff = null;
function majHUD() {
  const m = AB.prof(sm.pos[1]), lim = niv("coque"), MAXJ = 4300;
  $("#profTxt").textContent = fmt(m) + " m";
  $("#profTxt").classList.toggle("danger", m > lim);
  const z = AB.zoneDe(m); $("#zoneTxt").textContent = z.nom; $("#limTxt").textContent = `Coque : ${fmt(lim)} m max`;
  $("#jaugeCurseur").style.top = Math.min(100, (m / MAXJ) * 100) + "%"; $("#jaugeLimite").style.top = Math.min(100, (lim / MAXJ) * 100) + "%";
  const bat = Math.max(0, sm.batterie), bb = $("#barreBat"); $("i", bb).style.width = bat * 100 + "%"; $("b", bb).textContent = Math.round(bat * 100) + "%"; bb.classList.toggle("alerte", bat < 0.2);
  const co = Math.max(0, sm.coque), bc = $("#barreCoque"); $("i", bc).style.width = co * 100 + "%"; $("b", bc).textContent = Math.round(co * 100) + "%"; bc.classList.toggle("alerte", co < 0.35);
  if (bat < 0.15 && !sm.alerteBat) { sm.alerteBat = 1; toast("Batterie faible : pense à remonter", "rouge"); AB.son.alarme(); }
  // cible de scan
  const cb = $("#cible");
  if (sm.cible && mode === "plongee") {
    const s = projeter(sm.cible.p);
    if (s) {
      cb.classList.remove("cache"); cb.style.transform = `translate(${s[0]}px, ${s[1]}px)`;
      const e = sm.cible.id === "glyphe" ? null : AB.ESP[sm.cible.id];
      const nom = sm.cible.id === "glyphe" ? (sm.cible.connu ? "Obélisque déchiffré" : "Glyphe inconnu") : sm.cible.connu ? e.nom : "Espèce inconnue";
      const sous = sm.cible.connu ? "✓ connu" : tactile ? "maintiens SCAN" : "maintiens E";
      $(".nom", cb).innerHTML = `${nom}<small>${sous}</small>`;
      $("#anneau").style.strokeDashoffset = 188.5 * (1 - sm.scanT);
      cb.style.opacity = sm.cible.connu ? 0.45 : 1;
    } else cb.classList.add("cache");
  } else cb.classList.add("cache");
  // invite trésor
  const tr = mode === "plongee" ? tresorProche() : null, inv = $("#invite");
  if (tr) { const T = AB.TYPES_TRESOR[tr.type]; inv.classList.remove("cache"); inv.innerHTML = `${tactile ? "" : "<kbd>F</kbd>"} Ramasser : ${T.nom} <span style="color:var(--or)">${fmt(T.valeur)}</span>`; }
  else inv.classList.add("cache");
  // marqueurs du sonar
  const box = $("#marqueurs"); let html = "";
  for (let i = marqueurs.length - 1; i >= 0; i--) { const mk = marqueurs[i]; if (temps > mk.fin || (mk.ref && S.carnet[mk.ref.esp])) { marqueurs.splice(i, 1); continue; } const p = mk.ref ? mk.ref.p : mk.p; const s = projeter(p); if (!s) continue; const x = Math.max(16, Math.min(innerWidth - 16, s[0])), y = Math.max(16, Math.min(innerHeight - 16, s[1])); html += `<i class="${mk.c}" style="left:${x}px;top:${y}px" data-d="${Math.round(V.dist(p, sm.pos) * 4)} m"></i>`; }
  if (box.innerHTML !== html) box.innerHTML = html;
  // entrée dans une nouvelle zone
  if (zoneAff !== z.id) {
    const avant = zoneAff; zoneAff = z.id;
    AB.son.accord(AB.ZONES.indexOf(z));
    if (avant !== null) { banniere(z.nom, z.sous); if (!S.zonesVues[z.id]) { S.zonesVues[z.id] = 1; sauver(); cineZone(z); } }
    else S.zonesVues[z.id] = 1;
  }
  // lieux remarquables
  if (!S.flags.epave && Math.hypot(sm.pos[0] - AB.EPAVE[0], sm.pos[2] - AB.EPAVE[1]) < 32) { S.flags.epave = 1; toast("L'épave du San Lucar ! Coulée en 1741.", "or"); verifierObjectifs(); }
  if (!S.flags.sources && AB.SOURCES.some(([x, z]) => Math.hypot(sm.pos[0] - x, sm.pos[2] - z) < 30)) { S.flags.sources = 1; toast("Sources hydrothermales : de l'eau à 350 °C", "or"); verifierObjectifs(); }
  if (S.stats.profMax >= 700 || S.stats.profMax >= 1850 || S.stats.profMax >= 3800) verifierObjectifs();
  if (S.fin === false && Object.keys(S.glyphes).length >= 3 && Math.hypot(sm.pos[0] - AB.PORTE[0], sm.pos[2] - AB.PORTE[1]) < 48 && mode === "plongee") cineFinale();
}
function banniere(t, s) { const b = $("#banniere"); $("h2", b).textContent = t; $("p", b).textContent = s || ""; b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
function basculerPause(force) {
  enPause = force ?? !enPause;
  $("#pause").classList.toggle("cache", !enPause);
  if (enPause) $("#aideTouches").innerHTML = tactile ? `<span>Manette</span><span>avancer, tourner</span><span>▲ ▼</span><span>monter, descendre</span><span>SCAN</span><span>maintenir sur une espèce</span><span>Glisser</span><span>tourner la caméra</span>`
    : `<kbd>Z Q S D</kbd><span>avancer, tourner</span><kbd>Espace / Maj</kbd><span>monter, descendre (maintenir Maj : plongée rapide)</span><kbd>E</kbd><span>scanner (maintenir)</span><kbd>F</kbd><span>ramasser un trésor</span><kbd>R</kbd><span>sonar</span><kbd>L / U</kbd><span>projecteurs / UV</span><kbd>Souris</kbd><span>tourner la caméra, molette : zoom</span>`;
}
$("#btnMenu").onclick = () => basculerPause(true);
$("#btnReprendre").onclick = () => basculerPause(false);
$("#btnRemonter").onclick = () => { basculerPause(false); remontee(false); };
$("#btnSurface").onclick = () => remontee(false);

/* ---------- Réglages ---------- */
function ouvrirReglages() {
  const m = $("#reglagesM"); m.classList.remove("cache");
  $$(".choix", m).forEach((c) => { const k = c.dataset.r; $$("button", c).forEach((b) => b.classList.toggle("on", String(S.reg[k]) === b.dataset.v)); });
}
$$("#reglagesM .choix").forEach((c) => c.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const k = c.dataset.r; S.reg[k] = k === "qualite" ? b.dataset.v : +b.dataset.v; sauver(); appliquerReglages(); ouvrirReglages(); }));
$("#btnFermerReglages").onclick = () => $("#reglagesM").classList.add("cache");
$("#btnReglages").onclick = ouvrirReglages; $("#btnReglagesBase").onclick = ouvrirReglages;
function appliquerReglages() {
  if (S.reg.qualite !== "auto") { qualite = S.reg.qualite; echelle = qualite === "haute" ? 1 : qualite === "moyenne" ? 0.78 : 0.58; redimensionner(); }
  AB.son.vol = S.reg.son ? 0.8 : 0;
}

/* =========================================================
   CINÉMATIQUES
   ========================================================= */
let cine = null;
function catmull(pts, k) {
  const n = pts.length - 1, x = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(x), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[Math.min(n, i + 1)], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t));
}
const doux = (k) => k * k * (3 - 2 * k);
function lancerCine(plans, fin, opts = {}) {
  cine = { plans, i: 0, t: 0, fin, modeAvant: mode, opts };
  mode = "cine";
  $("#cine").classList.add("on"); $("#hud").classList.add("off"); $("#tactile").style.display = "none";
  if (plans[0].debut) plans[0].debut();
  sousTitre(plans[0].st);
}
function sousTitre(t) { const s = $("#sousTitre"); if (!t) { s.classList.remove("on"); return; } s.classList.remove("on"); setTimeout(() => { s.innerHTML = t; s.classList.add("on"); }, 250); }
function majCine(dt) {
  const c = cine, p = c.plans[c.i]; c.t += dt;
  const k = Math.min(1, c.t / p.d);
  if (p.maj) p.maj(k, dt, c.t);
  if (p.cam) { const v = p.cam(k, c.t); cam.pos = v.pos; cam.cible = v.cible; cam.fov = v.fov || 1.0; }
  if (k >= 1) {
    if (p.fin) p.fin();
    c.i++; c.t = 0;
    if (c.i >= c.plans.length) return terminerCine();
    const n = c.plans[c.i]; if (n.debut) n.debut(); sousTitre(n.st);
  }
}
function terminerCine() {
  const c = cine; cine = null;
  $("#cine").classList.remove("on"); sousTitre(null); $("#grandTitre").classList.remove("on");
  POST.flash = 0; POST.noir = 0;
  mode = c.opts.ensuite || c.modeAvant;
  if (mode === "plongee") { $("#hud").classList.remove("off"); $("#tactile").style.display = ""; }
  if (c.fin) c.fin();
}
function passerCine() {
  if (!cine) return;
  const c = cine;
  for (let i = c.i; i < c.plans.length; i++) { const p = c.plans[i]; if (i > c.i && p.debut) p.debut(); if (p.maj) p.maj(1, 0, p.d); if (p.fin) p.fin(); }
  c.i = c.plans.length; terminerCine();
}
$("#passer").onclick = passerCine;

// position du sous-marin sur le pont
const posPont = () => { const sub = R.subs[etape()]; return V.add(navire.pos, [-12, 3.2 + sub.R + 0.28 + Math.sin(temps * 0.6) * 0.2, 0]); };
const auDessus = (p, d, h, a) => [p[0] + Math.cos(a) * d, p[1] + h, p[2] + Math.sin(a) * d];

// ---- Mise à l'eau (et intro la première fois) ----
function cineMiseAEau(spot, intro) {
  navire.pos = [spot.x + 23, 0, spot.z];
  const drop = [spot.x, 0, spot.z];
  sm.lacet = 0; sm.tang = 0; sm.roul = 0; sm.vel = [0, 0, 0]; sm.lum = true; sm.uv = false;
  pilotePose = { surPont: true, salut: 0, lacet: 2.2 };
  const plans = [];
  if (intro) {
    plans.push({ d: 7, st: "<b>OCÉAN PACIFIQUE SUD · 05 H 42</b>Quelque part sous ces vagues, il y a un endroit que personne n'a jamais vu.",
      debut: () => { sm.pos = posPont(); AB.son.accord(0); },
      maj: () => { sm.pos = posPont(); }, cam: (k) => ({ pos: catmull([[navire.pos[0] - 150, 30, navire.pos[2] - 110], [navire.pos[0] - 90, 14, navire.pos[2] - 70], [navire.pos[0] - 42, 7, navire.pos[2] - 34]], doux(k)), cible: [navire.pos[0] - 2, 4, navire.pos[2]], fov: 0.72 }) });
    plans.push({ d: 5.5, st: "Nori, pilote du <i>Nautile</i>. Première plongée d'une longue série.",
      debut: () => { pilotePose = { surPont: true, salut: 1, lacet: 1.0, pos: V.add(navire.pos, [-8.5, 3.38, 2.8]) }; },
      maj: () => { sm.pos = posPont(); }, cam: (k) => { const c = V.add(navire.pos, [-8.5, 4, 2.8]); return { pos: V.add(c, [3.2 - k * 0.8, 0.4 + k * 0.2, 2.4 - k * 0.3]), cible: V.add(c, [0, 0.2, 0]), fov: 0.6 }; } });
  }
  plans.push({ d: intro ? 5 : 4, st: intro ? "Le portique soulève le sous-marin au-dessus de l'eau…" : null,
    debut: () => { pilotePose = { surPont: false }; },
    maj: (k) => { const a = posPont(), b = V.add(navire.pos, [-19.5, 6.4, 0]), c2 = [drop[0], 5.5, drop[2]]; sm.pos = k < 0.5 ? V.lerp(a, b, doux(k * 2)) : V.lerp(b, c2, doux((k - 0.5) * 2)); sm.roul = Math.sin(temps * 1.5) * 0.04; },
    cam: (k) => ({ pos: V.add(navire.pos, [-30 + k * 4, 6 + k * 2, 18 - k * 4]), cible: V.add(sm.pos, [2, -1, 0]), fov: 0.85 }) });
  plans.push({ d: 2.4, st: null,
    maj: (k) => { sm.pos = [drop[0], 5.5 - doux(k) * 9.5, drop[2]]; if (k > 0.55 && !sm.plouf) { sm.plouf = 1; AB.son.plouf(); POST.flash = 0.7; POST.flashCol = [1, 1, 1]; emettreBulles([drop[0], -1, drop[2]], 120, 3, 1.4); } POST.flash = Math.max(0, POST.flash - 0.02); },
    fin: () => { sm.plouf = 0; },
    cam: (k) => ({ pos: [drop[0] + 9, 0.6 + Math.sin(temps * 1.2) * 0.3, drop[2] + 7], cible: [drop[0], 1 - k * 2, drop[2]], fov: 0.9 }) });
  plans.push({ d: intro ? 6 : 3.2, st: intro ? null : null,
    debut: () => { if (intro) { const c0 = cine; setTimeout(() => { if (cine && cine === c0) $("#grandTitre").classList.add("on"); }, 1200); } },
    maj: (k) => { sm.pos = [drop[0], -4 - doux(k) * 4, drop[2]]; sm.tang = -0.15; if (Math.random() < 0.5) emettreBulles(V.add(sm.pos, [0, 1, 0]), 2, 2, 1); POST.flash = Math.max(0, POST.flash - 0.03); },
    cam: (k) => ({ pos: [drop[0] + 6 - k * 2, -10 - k * 2, drop[2] + 8 - k * 3], cible: sm.pos, fov: 1.0 }) });
  if (spot.y < -12) {
    plans.push({ d: 3.5, st: `<b>DESCENTE</b>${spot.nom} · ${fmt(-spot.y * AB.METRES)} m`,
      debut: () => { $("#grandTitre").classList.remove("on"); },
      maj: (k) => { POST.noir = k < 0.3 ? k / 0.3 : k > 0.7 ? (1 - k) / 0.3 : 1; if (k > 0.3 && k < 0.7) { sm.pos = [spot.x, spot.y + (1 - (k - 0.3) / 0.4) * 10, spot.z]; } },
      cam: () => ({ pos: V.add(sm.pos, [5, 2, 7]), cible: sm.pos, fov: 1 }) });
    plans.push({ d: 2.5, maj: (k) => { sm.pos = [spot.x, spot.y + (1 - doux(k)) * 6, spot.z]; POST.noir = 0; }, cam: (k) => ({ pos: V.add(sm.pos, [-7 + k * 2, 2.5, 6]), cible: sm.pos, fov: 1 }) });
  }
  lancerCine(plans, () => { $("#grandTitre").classList.remove("on"); sm.pos = spot.y < -12 ? [spot.x, spot.y, spot.z] : sm.pos; demarrerPlongee(); if (intro) { S.intro = true; sauver(); } }, { ensuite: "plongee" });
}
// ---- Remontée ----
function remontee(urgence) {
  if (mode !== "plongee") return;
  marqueurs.length = 0;
  let perdus = [];
  if (urgence) { const n = Math.floor(sm.soute.length / 2); perdus = sm.soute.splice(sm.soute.length - n, n); }
  const depart = sm.pos.slice();
  AB.son.bulles(20);
  lancerCine([
    { d: urgence ? 4.2 : 3.4, st: urgence ? `<b>REMONTÉE D'URGENCE</b>${sm.coque <= 0 ? "La coque cède : on largue le lest !" : "Batterie vide : on largue le lest !"}${perdus.length ? ` ${perdus.length} trésor${perdus.length > 1 ? "s" : ""} perdu${perdus.length > 1 ? "s" : ""} en route.` : ""}` : "<b>REMONTÉE</b>Cap sur la surface.",
      debut: () => { if (urgence) { AB.son.alarme(); POST.flashCol = [1, 0.1, 0.05]; } },
      maj: (k) => { sm.pos = [depart[0], depart[1] + (Math.max(-4, -depart[1] * 0.1) * k), depart[2]]; sm.tang = 0.3; if (Math.random() < 0.7) emettreBulles(V.add(sm.pos, [0, -0.5, 0]), 3, 1.5, 1.5); if (urgence) POST.flash = 0.15 + Math.sin(temps * 8) * 0.1; POST.noir = lisse(0.6, 1, k); },
      cam: (k) => ({ pos: V.add(sm.pos, [6, -5 + k * 2, 5]), cible: V.add(sm.pos, [0, 2, 0]), fov: 1.05 }) },
  ], () => { POST.noir = 0; POST.flash = 0; POST.degat = 0; arriverSurface(urgence, perdus); }, { ensuite: "base" });
}
function arriverSurface(urgence, perdus) {
  const vente = sm.soute.slice(); let total = 0;
  for (const it of vente) { S.pris[it.id] = 1; total += AB.TYPES_TRESOR[it.type].valeur; }
  S.credits += total; S.stats.gains += total; S.stats.vendus += vente.length;
  sm.soute = []; sauver();
  try { if (window.BS) { if (total) BS.score(S.stats.gains); BS.evenement && BS.evenement("partie"); } } catch {}
  allerBase();
  verifierObjectifs();
  // récap
  const L = $("#venteListe");
  $("#venteTitre").textContent = urgence ? "Sauvé de justesse" : "De retour à bord";
  $("#venteSous").textContent = vente.length ? "Les trésors remontés ont été vendus au musée de la marine." : perdus.length ? "Les trésors perdus sont retombés au fond : tu pourras retourner les chercher." : "Aucun trésor cette fois. Le carnet, lui, s'est peut-être enrichi.";
  L.innerHTML = vente.map((it) => `<div><span>${AB.TYPES_TRESOR[it.type].nom}</span><span>${fmt(AB.TYPES_TRESOR[it.type].valeur)}</span></div>`).join("") + (vente.length ? `<div class="total"><span>Total</span><span>+${fmt(total)} crédits</span></div>` : "") + perdus.map((it) => `<div style="opacity:.6"><span>${AB.TYPES_TRESOR[it.type].nom} (perdu)</span><span>—</span></div>`).join("");
  $("#venteM").classList.remove("cache");
}
$("#btnVente").onclick = () => $("#venteM").classList.add("cache");
// ---- Entrée dans une zone ----
function cineZone(z) {
  const c0 = sm.pos.slice(), a = sm.lacet + 2.2;
  sm.vel = [0, 0, 0];
  lancerCine([{ d: 4.6, st: `<b>${z.nom.toUpperCase()}</b>${z.sous}`,
    cam: (k) => { const d = 12 + doux(k) * 26; return { pos: [c0[0] + Math.cos(a + k * 0.5) * d, c0[1] + 3 + doux(k) * 12, c0[2] + Math.sin(a + k * 0.5) * d], cible: V.add(c0, [0, -2 * k, 0]), fov: 1.0 + k * 0.15 }; } }], null, { ensuite: "plongee" });
}
// ---- Découverte rare ----
function cineRare(e, ref) {
  sm.vel = [0, 0, 0];
  const a0 = Math.random() * 6;
  lancerCine([{ d: 5.2, st: `<b>RENCONTRE RARE</b>${e.nom}`,
    cam: (k) => { const p = ref.p, d = Math.max(6, (ref.e || 1) * 2.4); return { pos: [p[0] + Math.cos(a0 + k * 1.6) * d, p[1] + d * 0.3, p[2] + Math.sin(a0 + k * 1.6) * d], cible: p, fov: 0.8 }; } }], null, { ensuite: "plongee" });
}
// ---- La cité s'éveille ----
function cineEveil() {
  const c0 = [0, AB.sol(0, 2150), 2150];
  lancerCine([
    { d: 3.5, st: "<b>LES TROIS GLYPHES BRILLENT</b>Quelque chose répond, très loin dans la cité…", cam: (k) => ({ pos: [c0[0] + 60 - k * 20, c0[1] + 40, c0[2] - 90 + k * 20], cible: c0, fov: 1.1 }), maj: () => { S.eveil = Math.min(0.3, S.eveil + 0.004); } },
    { d: 5, st: "Les dalles s'allument une à une. La cité s'éveille.", maj: (k) => { S.eveil = 0.3 + doux(k) * 0.7; if (k > 0.2 && !cine.son) { cine.son = 1; AB.son.gardienne(); } }, cam: (k) => ({ pos: [c0[0] - 50 + k * 30, c0[1] + 50 + k * 10, c0[2] + 40], cible: [0, c0[1], AB.PORTE[1]], fov: 1.1 }) },
  ], () => { S.eveil = 1; sauver(); toast("Rejoins la grande porte de la cité", "vert"); verifierObjectifs(); }, { ensuite: "plongee" });
}
// ---- Finale : la Gardienne ----
function cineFinale() {
  const yp = AB.sol(AB.PORTE[0], AB.PORTE[1]);
  const porte = [AB.PORTE[0], yp + 14, AB.PORTE[1]];
  sm.vel = [0, 0, 0];
  const s0 = sm.pos.slice();
  const chemin = (k) => { const a = -1.2 + k * 4.2, r = 30 - k * 8; return [porte[0] + Math.cos(a) * r, porte[1] + 4 + Math.sin(k * 6) * 3, porte[2] - 18 + Math.sin(a) * r * 0.6]; };
  const orient = (k) => { const p = chemin(k), q = chemin(Math.min(1, k + 0.01)), d = V.norm(V.sub(q, p)); return Q.euler(Math.atan2(-d[2], d[0]), Math.asin(Math.max(-0.5, Math.min(0.5, d[1]))), 0); };
  lancerCine([
    { d: 5, st: "<b>LA GRANDE PORTE</b>Elle n'est pas fermée. Elle attend.", debut: () => { sm.pos = [porte[0], porte[1] - 6, porte[2] - 32]; sm.lacet = Math.PI / 2; }, cam: (k) => ({ pos: [porte[0] - 14 + k * 6, porte[1] - 4, porte[2] - 48 + k * 6], cible: porte, fov: 1.05 }) },
    { d: 5, st: "Le sol tremble. Quelque chose d'immense passe sous nos pieds.", debut: () => { AB.son.gardienne(); gardienne.actif = true; gardienne.ph = 0; secousse = 1; }, maj: (k) => { const kk = k * 0.25; gardienne.p = chemin(kk); gardienne.q = orient(kk); secousse = Math.max(secousse, 0.3 * (1 - k)); }, cam: (k) => ({ pos: V.add(sm.pos, [-3, 1.5, -5]), cible: gardienne.p, fov: 0.95 }) },
    { d: 6, st: "Elle nous tourne autour, lentement. Elle n'attaque pas…", maj: (k) => { const kk = 0.25 + k * 0.4; gardienne.p = chemin(kk); gardienne.q = orient(kk); }, cam: (k) => ({ pos: [porte[0] + Math.cos(k * 2) * 60, porte[1] + 20, porte[2] - 30 + Math.sin(k * 2) * 40], cible: V.lerp(gardienne.p, sm.pos, 0.3), fov: 1.15 }) },
    { d: 4.5, st: "Elle nous regarde. Et elle se souvient de quelqu'un.", maj: (k) => { const kk = 0.65 + k * 0.15; gardienne.p = chemin(kk); gardienne.q = orient(kk); }, cam: (k) => { const tete = V.add(gardienne.p, Q.rot(gardienne.q, [5, 1.5, 0])); return { pos: V.add(tete, Q.rot(gardienne.q, [6 - k * 2, 1, 4])), cible: tete, fov: 0.7 }; } },
    { d: 5.5, st: "Le cœur de la cité. Elle nous le confie.", debut: () => { POST.flashCol = [0.6, 1, 1]; }, maj: (k) => { const kk = 0.8 + k * 0.2; gardienne.p = chemin(kk); gardienne.q = orient(kk); POST.flash = Math.max(0, Math.sin(k * Math.PI) * 0.6); if (k > 0.5 && !tresorsMonde.find((t) => t.id === "s0")) { tresorsMonde.push({ id: "s0", type: "coeur", p: [porte[0], yp + 0.5, porte[2] - 14], rot: 0 }); AB.son.decouverte(); } }, cam: (k) => ({ pos: [porte[0] + 10, porte[1] - 2, porte[2] - 34], cible: [porte[0], yp + 3, porte[2] - 14], fov: 0.9 }) },
    { d: 4, st: "<b>FIN DU PREMIER VOYAGE</b>Mais le carnet n'est pas complet, et l'océan garde encore des secrets.", debut: () => { $("#grandTitre").classList.add("on"); }, maj: (k) => { POST.flash = 0; }, cam: (k) => ({ pos: [porte[0], porte[1] + 30 + k * 20, porte[2] - 80 - k * 20], cible: porte, fov: 1.1 }) },
  ], () => { S.fin = true; sauver(); verifierObjectifs(); sm.pos = [porte[0], porte[1] - 6, porte[2] - 30]; try { window.BS && BS.victoire(); } catch {} toast("La Gardienne veille sur la cité. Tu peux la scanner.", "vert"); }, { ensuite: "plongee" });
}
// ---- Agrandissement du sous-marin ----
function cineAgrandir(n) {
  R.subs[n] = R.subs[n] || AB.sousMarin(n);
  const c0 = posPont();
  lancerCine([
    { d: 3.2, st: `<b>ATELIER</b>Soudures, câbles, nouvelles nacelles…`, maj: (k) => { if (Math.random() < 0.6) etincelles.push({ p: V.add(posPont(), [(Math.random() - 0.5) * 4, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 2]), v: [(Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6], s: 0.15, vie: 0.6, c: [3, 2, 0.8], type: 1 }); }, cam: (k) => ({ pos: V.add(c0, [6 - k * 2, 2.5, 7 - k * 2]), cible: c0, fov: 0.8 }) },
    { d: 3.6, st: `<b>NAUTILE ${n === 2 ? "II" : "III"}</b>${n === 2 ? "Plus grand, plus solide, et un bras pour attraper les trésors de plus loin." : "Un vrai laboratoire des profondeurs."}`, debut: () => { POST.flash = 0.9; POST.flashCol = [1, 1, 1]; AB.son.decouverte(); }, maj: (k) => { POST.flash = Math.max(0, POST.flash - 0.03); sm.pos = posPont(); }, cam: (k) => { const a = 0.6 + k * 1.4; return { pos: V.add(posPont(), [Math.cos(a) * 11, 3.5, Math.sin(a) * 11]), cible: posPont(), fov: 0.8 }; } },
  ], () => { majBase(); }, { ensuite: "base" });
}

/* =========================================================
   BASE (SURFACE)
   ========================================================= */
let onglet = "plonger", spotChoisi = null;
function allerBase() {
  mode = "base";
  const spot = SPOTS.find((s) => s.id === S.spot) || SPOTS[0];
  navire.pos = [spot.x + 23, 0, spot.z];
  sm.pos = posPont(); sm.lacet = 0; sm.tang = 0; sm.roul = 0; sm.batterie = 1; sm.coque = 1; sm.lum = true; sm.uv = false; sm.alerteBat = 0; sm.alerte = 0;
  pilotePose = { surPont: true, salut: 0, lacet: 2.4, pos: V.add(navire.pos, [-8.6, 3.38, 3]) };
  gardienne.actif = !!S.fin;
  $("#hud").classList.add("off"); $("#tactile").style.display = "none"; $("#titre").classList.add("cache");
  $("#base").classList.remove("cache");
  AB.son.accord(0);
  majBase();
}
function majBase() {
  $("#baseSous").textContent = `Nautile ${["I", "II", "III"][etape() - 1]} · record ${fmt(S.stats.profMax)} m · ${AB.ESPECES.filter((e) => S.carnet[e.id]).length}/${AB.ESPECES.length} espèces`;
  $("#baseRes").innerHTML = `<span style="color:var(--or)">${fmt(S.credits)}</span> crédits · <span style="color:var(--vert)">${fmt(S.donnees)}</span> données`;
  $$("#base .onglets button").forEach((b) => b.classList.toggle("on", b.dataset.o === onglet));
  const C = $("#baseContenu"), B = $("#baseBas");
  const obj = AB.OBJECTIFS[S.obj];
  B.innerHTML = `<div style="font-size:12px;opacity:.75;margin-bottom:8px">Objectif : <b style="opacity:1">${obj ? obj.txt : "Voyage accompli"}</b></div><button class="btn plein" id="btnPlonger">Plonger : ${(SPOTS.find((s) => s.id === (spotChoisi || S.spot)) || SPOTS[0]).nom}</button>`;
  $("#btnPlonger").onclick = () => plonger(spotChoisi || S.spot);
  if (onglet === "plonger") {
    C.innerHTML = `<div class="zone-titre"><span>POINTS DE PLONGÉE</span></div>` + SPOTS.map((s) => {
      const ok = S.stats.profMax >= s.req, lim = niv("coque"), prof = -s.y * AB.METRES;
      return `<button class="spot ${(spotChoisi || S.spot) === s.id ? "on" : ""}" data-spot="${s.id}" ${ok ? "" : "disabled"}><span class="pastille" style="background:linear-gradient(160deg, ${s.c}, #02080d)"></span><span><b>${s.nom}</b><small>${ok ? `départ à ${fmt(prof)} m${prof > lim ? " · coque trop faible !" : ""}` : `atteins ${fmt(s.req)} m pour débloquer`}</small></span></button>`;
    }).join("") + `<div class="zone-titre"><span>CARNET DE BORD</span></div>
      <div class="stat"><span>Plongées</span><b>${S.stats.plongees}</b></div><div class="stat"><span>Record de profondeur</span><b>${fmt(S.stats.profMax)} m</b></div><div class="stat"><span>Trésors vendus</span><b>${S.stats.vendus} · ${fmt(S.stats.gains)} cr</b></div><div class="stat"><span>Trésors restants</span><b>${AB.TRESORS.length - Object.keys(S.pris).length}</b></div>`;
    $$("[data-spot]", C).forEach((b) => (b.onclick = () => { spotChoisi = b.dataset.spot; S.spot = spotChoisi; sauver(); majBase(); }));
  } else if (onglet === "atelier") {
    C.innerHTML = Object.entries(AB.AMELIO).map(([k, a]) => {
      const n = S.niv[k], max = a.niv.length - 1, suiv = n < max ? n + 1 : null, req = suiv !== null ? a.req[suiv] : null, bloque = req && !S.rech[req];
      const val = (i) => (a.unite === "m" ? fmt(a.niv[i]) + " m" : a.unite === "s" ? Math.round(a.niv[i] / 60 * 10) / 10 + " min" : a.unite ? a.niv[i] + " " + a.unite : "niv. " + (i + 1));
      return `<div class="carte ${suiv === null ? "fait" : ""}"><h3>${a.nom} <small>${val(n)}</small></h3><p>${a.desc}</p><div class="niveaux">${a.niv.map((_, i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>
        <div class="acheter">${suiv === null ? "<span>Niveau maximum</span>" : bloque ? `<span style="opacity:.7">Nécessite ${AB.RECHERCHES.find((r) => r.id === req).nom}</span>` : `<span>→ ${val(suiv)}</span><button class="btn petit" data-ach="${k}" ${S.credits < a.prix[suiv] ? "disabled" : ""}><span class="prix">${fmt(a.prix[suiv])}</span> crédits</button>`}</div></div>`;
    }).join("");
    $$("[data-ach]", C).forEach((b) => (b.onclick = () => acheter(b.dataset.ach)));
  } else if (onglet === "recherche") {
    C.innerHTML = AB.RECHERCHES.map((r) => {
      const fait = S.rech[r.id], bloque = r.req && !S.rech[r.req], ok = S.donnees >= r.donnees && S.credits >= r.prix;
      return `<div class="carte ${fait ? "fait" : ""}"><h3>${r.nom} <small>${fait ? "✓ installé" : ""}</small></h3><p>${r.desc}</p><div class="acheter">${fait ? "<span style='color:var(--vert)'>Disponible</span>" : bloque ? `<span style="opacity:.7">Nécessite ${AB.RECHERCHES.find((x) => x.id === r.req).nom}</span>` : `<span><span class="prix d">${r.donnees}</span> données · <span class="prix">${fmt(r.prix)}</span> cr</span><button class="btn petit" data-rech="${r.id}" ${ok ? "" : "disabled"}>Lancer</button>`}</div></div>`;
    }).join("") + `<p style="font-size:12px;opacity:.6;margin:4px 2px">Les données s'obtiennent en scannant de nouvelles espèces.</p>`;
    $$("[data-rech]", C).forEach((b) => (b.onclick = () => rechercher(b.dataset.rech)));
  } else if (onglet === "carnet") {
    let h = "";
    for (const z of AB.ZONES) {
      const l = AB.ESPECES.filter((e) => e.z === z.id), n = l.filter((e) => S.carnet[e.id]).length;
      h += `<div class="zone-titre"><span>${z.nom.toUpperCase()}</span><span>${n}/${l.length}</span></div><div class="grille-carnet">` + l.map((e) => { const c = S.carnet[e.id]; return `<button class="espece ${c ? "" : "inconnu"}" data-esp="${e.id}">${c ? `<img src="${R.vignettes[e.id] || ""}" alt="">` : `<span class="vide">?</span>`}<span>${c ? e.nom : e.cache ? "???" : "Inconnu"}</span></button>`; }).join("") + `</div>`;
    }
    const tr = Object.keys(AB.TYPES_TRESOR).filter((k) => AB.TRESORS.some(([id, t]) => t === k && S.pris[id]) || (k === "coeur" && S.pris.s0));
    h += `<div class="zone-titre"><span>TRÉSORS</span><span>${tr.length}/${Object.keys(AB.TYPES_TRESOR).length}</span></div><div class="grille-carnet">` + Object.entries(AB.TYPES_TRESOR).map(([k, t]) => { const c = tr.includes(k); return `<button class="espece ${c ? "" : "inconnu"}" data-tr="${k}">${c ? `<img src="${R.vignettes["t:" + k] || ""}" alt="">` : `<span class="vide">?</span>`}<span>${c ? t.nom : "Inconnu"}</span></button>`; }).join("") + `</div>`;
    C.innerHTML = h;
    $$("[data-esp]", C).forEach((b) => (b.onclick = () => { const e = AB.ESP[b.dataset.esp]; if (S.carnet[e.id]) afficherFiche(e); }));
    $$("[data-tr]", C).forEach((b) => (b.onclick = () => { const k = b.dataset.tr, t = AB.TYPES_TRESOR[k]; if (!b.classList.contains("inconnu")) afficherFiche({ id: "t:" + k, nom: t.nom, latin: `Valeur : ${fmt(t.valeur)} crédits`, desc: t.desc, d: 0, t: "tresor" }); }));
  }
}
$$("#base .onglets button").forEach((b) => (b.onclick = () => { onglet = b.dataset.o; majBase(); AB.son.bip(900, 0.03, 0.04); }));
function acheter(k) {
  const a = AB.AMELIO[k], n = S.niv[k] + 1, p = a.prix[n];
  if (S.credits < p) return;
  S.credits -= p; S.niv[k] = n; sauver(); AB.son.tresor(); toast(`${a.nom} améliorée`, "vert");
  verifierObjectifs(); majBase();
}
function rechercher(id) {
  const r = AB.RECHERCHES.find((x) => x.id === id);
  if (S.donnees < r.donnees || S.credits < r.prix) return;
  S.donnees -= r.donnees; S.credits -= r.prix; S.rech[id] = 1; sauver(); verifierObjectifs();
  if (id === "nautile2" || id === "nautile3") { $("#base").classList.add("cache"); cineAgrandir(id === "nautile2" ? 2 : 3); setTimeout(() => $("#base").classList.remove("cache"), 7000); }
  else { AB.son.decouverte(); toast(`${r.nom} : recherche terminée`, "vert"); majBase(); }
}
function plonger(id) {
  const spot = SPOTS.find((s) => s.id === id) || SPOTS[0];
  $("#base").classList.add("cache"); $("#venteM").classList.add("cache");
  R.subs[etape()] = R.subs[etape()] || AB.sousMarin(etape());
  S.stats.plongees++; sauver();
  cineMiseAEau(spot, false);
}
function demarrerPlongee() {
  mode = "plongee"; sm.batterie = 1; sm.coque = 1; sm.soute = []; sm.alerte = 0; sm.alerteBat = 0; sm.vel = [0, 0, 0];
  cam.lacetOff = 0; cam.tangOff = 0.22; zoneAff = null;
  pilotePose = { surPont: false };
  $("#hud").classList.remove("off"); $("#tactile").style.display = "";
  majObjectif(); majRessources(); majSoute(); majBoutonsT();
}

/* =========================================================
   BOUCLE PRINCIPALE
   ========================================================= */
let avant = performance.now(), moyDt = 16, compteurQ = 0;
function boucle(now) {
  requestAnimationFrame(boucle);
  let dt = Math.min(0.05, (now - avant) / 1000); avant = now;
  if (document.hidden) return;
  // qualité automatique
  moyDt = moyDt * 0.95 + dt * 1000 * 0.05;
  if (S.reg.qualite === "auto" && ++compteurQ > 90) { compteurQ = 0; if (moyDt > 24 && echelle > 0.55) { echelle = Math.max(0.55, echelle - 0.1); redimensionner(); } else if (moyDt < 15 && echelle < 1) { echelle = Math.min(1, echelle + 0.05); redimensionner(); } }
  if (enPause) dt = 0;
  temps += dt;
  if (mode === "chargement") return;
  if (mode === "cine") majCine(dt);
  if (mode === "plongee") {
    majSousMarin(dt); majScan(dt);
    // caméra de poursuite
    const lac = sm.lacet + cam.lacetOff, fwd = [Math.cos(lac), 0, -Math.sin(lac)];
    const ch = Math.cos(cam.tangOff), sh = Math.sin(cam.tangOff), d = cam.dist * (etape() === 3 ? 1.35 : etape() === 2 ? 1.15 : 1);
    let eye = V.add(sm.pos, [-fwd[0] * d * ch, d * sh + 1.2, -fwd[2] * d * ch]);
    const solE = AB.sol(eye[0], eye[2]); if (eye[1] < solE + 1.2) eye[1] = solE + 1.2;
    if (eye[1] > -0.8) eye[1] = -0.8;
    const lerpK = 1 - Math.exp(-dt * 5);
    cam.pos = V.lerp(cam.pos, eye, lerpK); cam.cible = V.lerp(cam.cible, V.add(sm.pos, [fwd[0] * 3, 0.6, fwd[2] * 3]), 1 - Math.exp(-dt * 8));
    if (!drag && Math.abs(lireClavier().av) + Math.abs(ent.tjy || 0) > 0) cam.lacetOff *= 1 - dt * 1.2;
    cam.fov += (1.08 + Math.min(0.12, V.len(sm.vel) * 0.01) - cam.fov) * dt * 2;
  }
  if (mode === "base" || mode === "titre") {
    const c = posPont(), a = 3.75 + Math.sin(temps * 0.035) * 0.35;
    cam.pos = V.add(c, [Math.cos(a) * 30, 7 + Math.sin(temps * 0.2) * 0.6, Math.sin(a) * 30]); cam.cible = V.add(c, [7 * Math.cos(a + 1.9), 1.5, 7 * Math.sin(a + 1.9)]); cam.fov = 0.78;
    sm.pos = c;
  }
  // secousse
  if (secousse > 0) { const s = secousse * 0.35; cam.pos = V.add(cam.pos, [(Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s]); secousse = Math.max(0, secousse - dt * 1.4); }
  // monde vivant
  AB.majCreatures(dt, cam.pos, mode === "plongee" ? sm.pos : null, temps);
  if (gardienne.actif && mode !== "cine") { gardienne.t += dt * 0.05; const a = gardienne.t; gardienne.p = [Math.cos(a) * 70, AB.sol(0, 2200) + 18 + Math.sin(a * 3) * 4, 2200 + Math.sin(a) * 110]; const d = [-Math.sin(a) * 70, 0, Math.cos(a) * 110]; gardienne.q = Q.euler(Math.atan2(-d[2], d[0]), 0, 0); }
  majParticules(dt);
  rendreMonde(dt, { sub: mode !== "titre" || true });
  if (mode === "plongee") majHUD();
  AB.son.maj(dt, { prof: AB.prof(cam.pos[1]), surface: cam.pos[1] > 0, vitesse: mode === "plongee" ? V.len(sm.vel) : 0, moteur: mode === "plongee", musique: !!S.reg.musique && mode !== "chargement", muet: !S.reg.son });
}

/* =========================================================
   DÉMARRAGE
   ========================================================= */
(async () => {
  try { await initialiser(); }
  catch (e) { console.error(e); $("#txtCharg").textContent = "Erreur au chargement de la 3D : " + e.message; return; }
  placerTresors();
  appliquerReglages();
  $("#chargement").classList.add("fini");
  // écran titre au-dessus de l'océan
  const spot = SPOTS.find((s) => s.id === S.spot) || SPOTS[0];
  navire.pos = [spot.x + 23, 0, spot.z]; sm.pos = posPont();
  pilotePose = { surPont: true, salut: 0, lacet: 2.4, pos: V.add(navire.pos, [-8.6, 3.38, 3]) };
  mode = "titre";
  $("#titre").classList.remove("cache");
  if (S.intro) { $("#btnJouer").textContent = "Reprendre"; $("#btnNouvelle").classList.remove("cache"); }
  $("#btnJouer").onclick = () => {
    AB.son.demarrer(); $("#titre").classList.add("cache");
    if (!S.intro) { S.stats.plongees++; cineMiseAEau(SPOTS[0], true); }
    else allerBase();
  };
  $("#btnNouvelle").onclick = () => { if (!confirm("Effacer ta progression et recommencer ?")) return; const reg = S.reg; S = DEFAUT(); S.reg = reg; sauver(); location.reload(); };
  requestAnimationFrame(boucle);
  // accès de test
  $("#tactile").style.display = "none";
  window.ABYSSES = { gardienne, photo: (cp, cc, sp, lac, fov) => { mode = "photo"; $("#hud").classList.add("off"); $("#tactile").style.display = "none"; $("#titre").classList.add("cache"); $("#base").classList.add("cache"); pilotePose = { surPont: false }; if (sp) { sm.pos = sp; sm.lacet = lac || 0; } cam.pos = cp; cam.cible = cc; cam.fov = fov || 1; }, S, sm, cam, allerBase, plonger, SPOTS, decouvrir, get mode() { return mode; }, tp: (x, y, z) => { sm.pos = [x, y, z]; cam.pos = [x - 8, y + 3, z]; }, demarrerPlongee, cineFinale, remontee, sauver, etat: () => S };
})();

})(window.AB);
