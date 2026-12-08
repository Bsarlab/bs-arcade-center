// Scène 3D de Mon espace : ciel profond, nébuleuses, étoiles filantes, planètes réalistes qui défilent, et système solaire de l'accueil.
// Les planètes sont de vraies sphères éclairées par l'atome central, avec surface, atmosphère et anneaux.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const petit = Math.min(innerWidth, innerHeight) < 700;
const racine = document.documentElement;

/* ---------------- Hasard reproductible ---------------- */
const graine = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6D2B79F5 >>> 0) / 4294967296);
const hachage = (t) => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const hsl = (h, s, l, a = 1) => `hsla(${Math.round(((h % 360) + 360) % 360)},${Math.round(s)}%,${Math.round(l)}%,${a})`;

/* ---------------- Rendu ---------------- */
const toile = document.createElement("canvas");
toile.id = "scene3d"; toile.setAttribute("aria-hidden", "true");
document.body.prepend(toile);
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: !petit, powerPreference: "high-performance" });
const ratio = Math.min(devicePixelRatio || 1, petit ? 1.5 : 1.75);
rendu.setPixelRatio(ratio);
rendu.setClearColor(0x050608, 1);
rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.05;
rendu.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050608, .0016);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 3000);
camera.position.set(0, 0, 12);

const composeur = new EffectComposer(rendu);
composeur.addPass(new RenderPass(scene, camera));
const lueur = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), petit ? .5 : .62, .55, .62);
composeur.addPass(lueur);
composeur.addPass(new OutputPass());

/* ---------------- Textures dessinées à la volée ---------------- */
function texteRadial(stops, taille = 256) {
  const c = document.createElement("canvas"); c.width = c.height = taille;
  const g = c.getContext("2d"), d = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  stops.forEach(([o, col]) => d.addColorStop(o, col)); g.fillStyle = d; g.fillRect(0, 0, taille, taille);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- Étoiles : trois profondeurs, qui scintillent ---------------- */
const etoilesMat = new THREE.ShaderMaterial({
  uniforms: { temps: { value: 0 }, pr: { value: ratio } },
  vertexShader: `attribute float taille; attribute vec3 couleur; attribute float phase; uniform float temps; uniform float pr;
    varying vec3 vCol; varying float vTw;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
      vTw = .55 + .45 * sin(temps * (.6 + fract(phase*7.13)*2.2) + phase*6.283);
      gl_PointSize = taille * pr * (260. / -mv.z); vCol = couleur; }`,
  fragmentShader: `varying vec3 vCol; varying float vTw;
    void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); a = a*a;
      float coeur = smoothstep(.16, .0, d); gl_FragColor = vec4(vCol * (vTw + coeur*1.6), a * vTw); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const ciel = new THREE.Group(); scene.add(ciel);
function champEtoiles(n, rMin, rMax, tMin, tMax) {
  const r = graine(n * 31 + rMin), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tai = new Float32Array(n), ph = new Float32Array(n);
  const teintes = [[1, 1, 1], [1, .97, .92], [.85, .92, 1], [.75, .9, .95], [1, .88, .7], [1, .93, .82], [.9, .95, 1]];
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = rMin + (rMax - rMin) * Math.pow(r(), .7), s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(a) * s * rr, u * rr * .7, Math.sin(a) * s * rr - 40], i * 3);
    const c = teintes[(r() * teintes.length) | 0]; col.set(c, i * 3);
    tai[i] = tMin + (tMax - tMin) * Math.pow(r(), 3); ph[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("couleur", new THREE.BufferAttribute(col, 3));
  g.setAttribute("taille", new THREE.BufferAttribute(tai, 1)); g.setAttribute("phase", new THREE.BufferAttribute(ph, 1));
  const p = new THREE.Points(g, etoilesMat); ciel.add(p); return p;
}
const couches = [champEtoiles(petit ? 2200 : 4200, 300, 900, 1.2, 3.2), champEtoiles(petit ? 900 : 1600, 120, 300, 1.4, 4.2), champEtoiles(petit ? 160 : 260, 40, 120, 2, 6)];

/* ---------------- Nébuleuses ---------------- */
const nebuleuses = new THREE.Group(); scene.add(nebuleuses);
[["60,96,140", -180, 60, -420, 520, .16], ["143,211,224", 230, -90, -480, 460, .07], ["217,178,111", 60, 160, -560, 420, .07], ["40,70,110", -260, -170, -520, 480, .14], ["233,121,90", 330, 190, -620, 520, .045], ["217,178,111", -60, -230, -600, 360, .05]]
  .forEach(([c, x, y, z, s, o], i) => {
    const tex = texteRadial([[0, `rgba(${c},${o})`], [.35, `rgba(${c},${o * .45})`], [1, `rgba(${c},0)`]], 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (.55 + (i % 3) * .18)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.set(x, y, z); m.rotation.z = i * .9; m.userData.v = (i % 2 ? 1 : -1) * (.004 + i * .0012); nebuleuses.add(m);
  });

/* ---------------- Étoiles filantes ---------------- */
const texFilante = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 8; const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 256, 0);
  d.addColorStop(0, "rgba(217,178,111,0)"); d.addColorStop(.7, "rgba(143,211,224,.45)"); d.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = d; g.fillRect(0, 3, 256, 2); return new THREE.CanvasTexture(c); })();
const filantes = [];
function lancerFilante() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14, .12), new THREE.MeshBasicMaterial({ map: texFilante, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const ang = -.35 - Math.random() * .4, sens = Math.random() < .5 ? -1 : 1;
  m.position.set((Math.random() - .5) * 60, 10 + Math.random() * 14, -40 - Math.random() * 20);
  m.rotation.z = sens > 0 ? ang : Math.PI - ang;
  m.userData = { vx: Math.cos(m.rotation.z) * 38, vy: Math.sin(m.rotation.z) * 38, vie: 1 };
  scene.add(m); filantes.push(m);
}

/* ---------------- Atome central : soleil du système ---------------- */
const systeme = new THREE.Group(); scene.add(systeme); systeme.visible = false;
const pivot = new THREE.Group(); systeme.add(pivot);
const atome = new THREE.Group(); pivot.add(atome);
const noyau = new THREE.Mesh(new THREE.SphereGeometry(.5, 48, 32), new THREE.MeshStandardMaterial({ color: 0xffb547, emissive: 0xff9a52, emissiveIntensity: 1.5, roughness: .4 }));
atome.add(noyau);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texteRadial([[0, "rgba(255,214,150,.7)"], [.22, "rgba(233,150,90,.28)"], [.6, "rgba(217,178,111,.06)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
halo.scale.set(3, 3, 1); atome.add(halo);
const anneauxAtome = [];
[[0x8fd3e0, 0], [0xd9b26f, Math.PI / 3], [0xe9795a, -Math.PI / 3]].forEach(([c, rot], i) => {
  const g = new THREE.Group(); g.rotation.z = rot; g.rotation.x = 1.25; atome.add(g);
  const tore = new THREE.Mesh(new THREE.TorusGeometry(1.15, .022, 12, 140), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  tore.material.color.multiplyScalar(1.15); g.add(tore);
  const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  e.material.color.multiplyScalar(1.8); g.add(e);
  anneauxAtome.push({ g, e, v: 1.6 + i * .45, p: i * 2.1 });
});
const soleil = new THREE.PointLight(0xffdcb0, 16, 0, 1.4); atome.add(soleil);
scene.add(new THREE.AmbientLight(0x5a5f70, .5));
const contre = new THREE.DirectionalLight(0x8fd3e0, .7); contre.position.set(-6, 4, -6); scene.add(contre);

/* ---------------- Surfaces de planètes (textures équirectangulaires) ---------------- */
function surface(teinte, style, cle) {
  const W = petit ? 384 : 512, H = W / 2, r = graine(hachage(cle));
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const e = style === "lave" ? document.createElement("canvas") : null; let ge = null;
  if (e) { e.width = W; e.height = H; ge = e.getContext("2d"); ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H); }
  const tache = (x, y, rx, ry, col, ctx = g) => { for (const dx of [-W, 0, W]) { ctx.beginPath(); ctx.ellipse(x + dx, y, rx, ry, 0, 0, 7); ctx.fillStyle = col; ctx.fill(); } };
  if (style === "gazeuse" || style === "anneaux") {
    for (let y = 0; y < H; y++) {
      const v = Math.sin(y * .09 + r() * .3) * .5 + Math.sin(y * .023 + 2) * .5;
      g.fillStyle = hsl(teinte + v * 22, 46 + v * 14, 50 + v * 20); g.fillRect(0, y, W, 1);
    }
    for (let i = 0; i < 90; i++) { const y = r() * H; g.fillStyle = hsl(teinte + (r() - .5) * 40, 70, 40 + r() * 40, .25); g.fillRect(0, y, W, 1 + r() * 4); }
    if (style === "gazeuse") { const x = r() * W, y = H * (.55 + r() * .15); tache(x, y, 34, 14, hsl(teinte + 28, 85, 62, .9)); tache(x, y, 18, 7, hsl(teinte + 28, 90, 82, .9)); }
  } else if (style === "oceane") {
    g.fillStyle = hsl(teinte, 70, 38); g.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { const cx = r() * W, cy = H * (.2 + r() * .6), n = 18 + r() * 26; for (let i = 0; i < n; i++) tache(cx + (r() - .5) * 90, cy + (r() - .5) * 45, 8 + r() * 22, 6 + r() * 14, hsl(teinte + 120 + r() * 30, 45, 38 + r() * 14)); }
    for (let i = 0; i < 60; i++) tache(r() * W, r() * H, 20 + r() * 50, 2 + r() * 4, "rgba(255,255,255,.35)");
    tache(W / 2, 0, W, 16, "rgba(240,250,255,.9)"); tache(W / 2, H, W, 14, "rgba(240,250,255,.85)");
  } else if (style === "rocheuse") {
    g.fillStyle = hsl(teinte, 22, 46); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = hsl(teinte, 18, 30 + r() * 35, .35); g.fillRect(r() * W, r() * H, 2, 2); }
    for (let i = 0; i < 9; i++) tache(r() * W, r() * H, 30 + r() * 50, 18 + r() * 28, hsl(teinte, 20, 32, .5));
    for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, rr = 2 + r() * 11; tache(x, y, rr, rr, hsl(teinte, 18, 26, .8)); tache(x - rr * .2, y - rr * .25, rr * .78, rr * .78, hsl(teinte, 16, 40, .7)); }
  } else if (style === "lave") {
    g.fillStyle = hsl(teinte + 10, 35, 13); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 600; i++) { g.fillStyle = hsl(teinte, 25, 8 + r() * 16, .5); g.fillRect(r() * W, r() * H, 3, 3); }
    for (let k = 0; k < 26; k++) {
      let x = r() * W, y = r() * H; const pts = [[x, y]];
      for (let i = 0; i < 9; i++) { x += 6 + r() * 22; y += (r() - .5) * 26; pts.push([x, y]); }
      for (const [ctx, col, w] of [[g, hsl(teinte + 25, 100, 55), 3.2], [ge, "#ff9a3d", 3.2], [ge, "#fff1c0", 1.1]]) {
        for (const dx of [-W, 0]) { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py))); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
      }
    }
  } else { // glace
    g.fillStyle = hsl(teinte, 45, 82); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) tache(r() * W, r() * H, 40 + r() * 60, 14 + r() * 20, hsl(teinte, 55, 72, .45));
    g.strokeStyle = hsl(teinte, 60, 55, .55); g.lineWidth = 1.2;
    for (let k = 0; k < 40; k++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5; i++) { x += (r() - .3) * 30; y += (r() - .5) * 18; g.lineTo(x, y); } g.stroke(); }
    tache(W / 2, 0, W, 26, "rgba(255,255,255,.95)"); tache(W / 2, H, W, 22, "rgba(255,255,255,.9)");
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  let te = null; if (e) { te = new THREE.CanvasTexture(e); te.colorSpace = THREE.SRGBColorSpace; te.wrapS = THREE.RepeatWrapping; }
  return { carte: t, lumineux: te };
}
function texAnneau(teinte, cle) {
  const r = graine(hachage(cle + "a")), c = document.createElement("canvas"); c.width = 512; c.height = 8; const g = c.getContext("2d");
  for (let x = 0; x < 512; x++) { const a = x < 30 ? 0 : (.25 + .6 * Math.abs(Math.sin(x * .05 + r() * .4))) * (x > 480 ? (512 - x) / 32 : 1); g.fillStyle = hsl(teinte + 25, 50, 70 + r() * 15, a); g.fillRect(x, 0, 1, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const atmosphereMat = (couleur, force) => new THREE.ShaderMaterial({
  uniforms: { couleur: { value: new THREE.Color(couleur) }, force: { value: force } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 couleur; uniform float force; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 2.6); gl_FragColor = vec4(couleur * force, f * min(force, 1.2)); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
});

/* ---------------- Planètes ---------------- */
let planetes = [];   // { cle, nom, bouton, objet, corps, atmo, orbite, angle, vitesse, rayon, inclinaison, apparition }
const orbitesLignes = new THREE.Group(); pivot.add(orbitesLignes);
function construirePlanetes(liste) {
  planetes.forEach((p) => { pivot.remove(p.objet); p.corps.geometry.dispose(); p.corps.material.map?.dispose(); });
  orbitesLignes.clear(); planetes = [];
  const n = liste.length, nbAnneaux = Math.min(3, Math.max(1, Math.ceil(n / 6)));
  const rayons = { 1: [2.6], 2: [2.15, 3.35], 3: [1.95, 2.85, 3.75] }[nbAnneaux];
  const parAnneau = rayons.map((r) => Math.round(n * r / rayons.reduce((a, b) => a + b, 0)));
  let ecart = n - parAnneau.reduce((a, b) => a + b, 0); for (let a = parAnneau.length - 1; ecart; a = (a + parAnneau.length - 1) % parAnneau.length) { if (ecart > 0) { parAnneau[a]++; ecart--; } else if (parAnneau[a] > 1) { parAnneau[a]--; ecart++; } }
  let idx = 0;
  parAnneau.forEach((nb, a) => {
    const R = rayons[a], incl = (a - 1) * .12;
    const pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * R, 0, Math.sin(t) * R)); }
    const ligne = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd9c9a8, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false }));
    ligne.rotation.z = incl; orbitesLignes.add(ligne);
    for (let j = 0; j < nb; j++, idx++) {
      const p = liste[idx], taille = (p.cle.startsWith("v:") ? .36 : .3) * (nbAnneaux === 3 ? .9 : 1);
      const { carte, lumineux } = surface(p.teinte, p.style, p.cle);
      const corps = new THREE.Mesh(new THREE.SphereGeometry(taille, 48, 32), new THREE.MeshStandardMaterial({
        map: carte, roughness: p.style === "glace" ? .35 : .85, metalness: 0,
        emissive: lumineux ? 0xffffff : new THREE.Color(`hsl(${p.teinte},80%,50%)`), emissiveMap: lumineux, emissiveIntensity: lumineux ? 2.2 : .06 }));
      const objet = new THREE.Group(); objet.add(corps);
      const atmo = new THREE.Mesh(new THREE.SphereGeometry(taille * 1.18, 32, 24), atmosphereMat(`hsl(${p.teinte},55%,66%)`, .45)); objet.add(atmo);
      if (p.style === "anneaux") {
        const g = new THREE.RingGeometry(taille * 1.45, taille * 2.3, 96, 1), uv = g.attributes.uv, pos = g.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - taille * 1.45) / (taille * .85), .5); }
        const anneau = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texAnneau(p.teinte, p.cle), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
        anneau.rotation.x = Math.PI / 2 - .45; objet.add(anneau);
      }
      if (hachage(p.cle) % 3 === 0) { const lune = new THREE.Mesh(new THREE.SphereGeometry(taille * .22, 16, 12), new THREE.MeshStandardMaterial({ color: 0xcfd6ff, roughness: .9 })); lune.userData.lune = true; objet.add(lune); }
      corps.rotation.z = .25; corps.userData.cle = p.cle;
      pivot.add(objet);
      planetes.push({ ...p, objet, corps, atmo, rayon: R, inclinaison: incl, angle: (a * .65) + j * Math.PI * 2 / nb, vitesse: (a % 2 ? -1 : 1) * (.05 - a * .01), apparition: performance.now() + 300 + idx * 140, echelle: 0, survol: 0 });
    }
  });
}

/* ---------------- Placement : le système s'aligne sur la zone de l'accueil ---------------- */
let vue = window.__vue3d || "accueil", visibleCible = 0, visibleVal = 0;
function placerSysteme() {
  const zone = document.getElementById("orbites");
  if (!zone || vue !== "accueil") return false;
  const b = zone.getBoundingClientRect(); if (!b.width) return false;
  const nx = ((b.left + b.width / 2) / innerWidth) * 2 - 1, ny = -(((b.top + b.height / 2) / innerHeight) * 2 - 1);
  const D = 12, hauteur = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const v = new THREE.Vector3(nx, ny, .5).unproject(camera).sub(camera.position).normalize();
  const dist = D / Math.max(.2, -v.z);
  systeme.position.copy(camera.position).add(v.multiplyScalar(dist));
  const s = (b.width / innerHeight) * hauteur / 9.4;
  systeme.scale.setScalar(s * Math.max(.0001, visibleVal));
  return true;
}

/* ---------------- Souris, survol et clic ---------------- */
const souris = { x: 0, y: 0, cx: 0, cy: 0 }, curseur = new THREE.Vector2(9, 9), lanceur = new THREE.Raycaster();
let survolee = null, focusClavier = null;
const etiquette = document.createElement("div"); etiquette.className = "etiquette-3d"; etiquette.setAttribute("aria-hidden", "true"); document.body.appendChild(etiquette);
function bouger(x, y) { souris.x = x / innerWidth * 2 - 1; souris.y = y / innerHeight * 2 - 1; curseur.set(souris.x, -souris.y); }
addEventListener("pointermove", (e) => bouger(e.clientX, e.clientY), { passive: true });
addEventListener("bs-souris", (e) => bouger(e.detail.x, e.detail.y));
function planeteSous() {
  if (!systeme.visible || visibleVal < .5) return null;
  lanceur.setFromCamera(curseur, camera);
  const hit = lanceur.intersectObjects(planetes.map((p) => p.corps), false)[0];
  return hit ? planetes.find((p) => p.corps === hit.object) : null;
}
function brancherZone() {
  const zone = document.getElementById("orbites"); if (!zone || zone.dataset.troisD) return;
  zone.dataset.troisD = "1";
  zone.addEventListener("click", (e) => { const p = planeteSous(); if (p && p.bouton && e.isTrusted) { e.preventDefault(); e.stopPropagation(); p.bouton.click(); } }, true);
  zone.addEventListener("focusin", (e) => { focusClavier = planetes.find((p) => p.bouton === e.target) || null; });
  zone.addEventListener("focusout", () => { focusClavier = null; });
}

/* ---------------- Liaison avec la page ---------------- */
function chargerListe() { const l = window.__planetes3d; if (l && l.length) { construirePlanetes(l); brancherZone(); } }
addEventListener("bs-planetes", chargerListe);
addEventListener("bs-vue", (e) => { const ancienne = vue; vue = e.detail; if (ancienne !== vue) saut = 1; });
chargerListe();

/* ---------------- Voyage : planètes réalistes qui défilent sur les côtés ---------------- */
// Chaque planète est calculée par shader (relief, océans, nuages, bandes, cratères, lave),
// éclairée par une étoile lointaine, avec atmosphère diffusante et anneaux ombrés.
const GLSL_BRUIT = `
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+10.)*x);}
vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=m289(i);
  vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=nm.x; p1*=nm.y; p2*=nm.z; p3*=nm.w;
  vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<7;i++){if(i>=o)break;s+=a*snoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float ridge(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=o)break;float n=1.-abs(snoise(p));s+=a*n*n;p=p*2.1+vec3(3.3,1.1,7.7);a*=.5;}return s;}
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float crateres(vec3 p){
  vec3 i=floor(p),f=fract(p); float h=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 g=vec3(x,y,z); vec3 o=h3(i+g); if(o.z>.62) continue;
    float d=length(g+.15+o*.7-f); float r=.14+.3*o.x; float u=d/r;
    h+=(u<1.?(u*u-1.)*.55*r:0.)+exp(-pow((u-1.)*4.5,2.))*.16*r;
  }
  return h;
}`;
const GLSL_SOMMETS = `
varying vec3 vObj; varying vec3 vPosW; varying vec3 vNorW;
void main(){ vObj=position; vec4 w=modelMatrix*vec4(position,1.); vPosW=w.xyz; vNorW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const SOLEIL = new THREE.Vector3(-.72, .38, .58).normalize();
const OCT = petit ? 4 : 6;
const lin = (r, g, b) => new THREE.Vector3(r ** 2.2, g ** 2.2, b ** 2.2);

const matPlanete = () => new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { uType: { value: 0 }, uSeed: { value: 0 }, uTime: { value: 0 }, uFade: { value: 0 }, uR: { value: 1 }, uSun: { value: SOLEIL },
    uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uC3: { value: new THREE.Vector3() }, uC4: { value: new THREE.Vector3() }, uAtmo: { value: new THREE.Vector3() }, uAtmoK: { value: 1 } },
  vertexShader: GLSL_SOMMETS,
  fragmentShader: `
  uniform int uType; uniform float uSeed,uTime,uFade,uR,uAtmoK; uniform vec3 uSun,uC1,uC2,uC3,uC4,uAtmo;
  varying vec3 vObj; varying vec3 vPosW; varying vec3 vNorW;
  ${GLSL_BRUIT}
  vec3 relief(vec3 N,vec3 P,float h){ vec3 dx=dFdx(P),dy=dFdy(P); float hx=dFdx(h),hy=dFdy(h); vec3 r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-g); }
  void main(){
    const int O=${OCT};
    vec3 p=normalize(vObj); vec3 q=p+uSeed; float lat=p.y;
    vec3 alb; float h=0.,spec=0.,brill=40.,limbe=0.; vec3 nuit=vec3(0.),feu=vec3(0.);
    if(uType==0){ // monde océan : continents, reliefs, glaces, villes la nuit
      vec3 w=q*1.7; w+=.4*vec3(fbm(w+3.1,3),fbm(w+7.7,3),fbm(w+1.3,3));
      float e=fbm(w,O)+.06; float terre=smoothstep(0.,.025,e);
      float hum=fbm(q*3.1+5.,4)*.5+.5;
      vec3 mer=mix(uC1*.45,uC1,smoothstep(-.35,0.,e)); mer=mix(mer,uC2,smoothstep(-.05,0.,e)*.7);
      vec3 sol=mix(uC3,uC4,smoothstep(.38,.62,hum)); sol=mix(sol,vec3(.18,.15,.12),smoothstep(.18,.34,e)); sol=mix(sol,vec3(.85,.87,.9),smoothstep(.36,.46,e));
      float glace=smoothstep(.74,.8,abs(lat)+fbm(q*4.,3)*.09);
      alb=mix(mer,sol,terre); alb=mix(alb,vec3(.86,.9,.94),glace);
      h=terre*max(e,0.)*.9+fbm(q*14.,3)*.02*terre; spec=(1.-terre)*(1.-glace)*.35; brill=90.;
      nuit=vec3(1.,.62,.28)*terre*(1.-glace)*smoothstep(.7,.9,fbm(q*30.,3)*.5+.5)*smoothstep(.35,.65,hum)*1.1;
    } else if(uType==1){ // géante gazeuse : bandes, turbulences, grande tache
      float tw=fbm(vec3(p.x*2.,lat*7.,p.z*2.)+uSeed+vec3(uTime*.012,0.,0.),O);
      float yy=lat+tw*.055+fbm(q*1.4,3)*.03;
      float b=sin(yy*15.+uSeed)*.5+.5, b2=sin(yy*37.+uSeed*2.3)*.5+.5, b3=fbm(vec3(p.x*1.2,yy*55.,p.z*1.2),4)*.5+.5;
      alb=mix(uC1,uC2,smoothstep(.25,.75,b)); alb=mix(alb,uC3,smoothstep(.55,.95,b2)*.55); alb=mix(alb,uC2*.7,smoothstep(.5,.85,b3)*.3);
      vec3 sc=normalize(vec3(sin(uSeed)*.8,-.3,cos(uSeed)*.8)); vec3 dv=(p-sc)*vec3(1.,2.1,1.); float d=length(dv);
      float ang=atan(dv.y,dv.x)+d*18.; float tache=smoothstep(.2,.04,d);
      alb=mix(alb,uC4*(.85+.25*sin(ang*3.)),tache*.85); alb=mix(alb,uC3,smoothstep(.17,.21,d)*smoothstep(.27,.21,d)*.5);
      h=b3*.12; limbe=1.;
    } else if(uType==2){ // lune : cratères sur trois échelles, mers sombres
      float c=crateres(q*3.)+crateres(q*7.+11.)*.55+crateres(q*16.+3.)*.3;
      float n=fbm(q*4.,O); float mers=smoothstep(.05,.35,fbm(q*1.3+2.,3));
      alb=mix(uC1,uC2,n*.5+.5); alb=mix(alb,uC3,mers*.65); alb*=.8+c*.9;
      h=c*1.4+n*.08;
    } else if(uType==3){ // lave : croûte fissurée qui rougeoie
      float n=fbm(q*2.5,O); float r=ridge(q*2.2,4); float fis=smoothstep(.68,.93,r); float c=crateres(q*4.);
      alb=mix(uC1,uC2,n*.5+.5)*(.8+c*.6); alb*=1.-fis*.85;
      float pouls=.7+.3*sin(uTime*1.1+n*7.);
      feu=mix(uC3,uC4,smoothstep(.85,1.,r))*fis*2.6*pouls; h=-fis*.35+n*.12+c*.7;
    } else if(uType==4){ // glace : banquise striée de failles bleues
      float n=fbm(q*2.,O); float r=ridge(q*3.,5); float f=smoothstep(.78,.97,r);
      alb=mix(uC1,uC2,n*.5+.5); alb=mix(alb,uC3,f*.75); alb*=.82; spec=.12; brill=60.; h=n*.18-f*.28;
    } else { // désert rouille : canyons, cratères, calottes
      vec3 w=q*1.6; float n=fbm(w+.35*fbm(w*2.,3),O); float can=smoothstep(.8,.97,ridge(q*2.6+5.,4));
      float c=crateres(q*5.)+crateres(q*11.)*.4;
      alb=mix(uC1,uC2,smoothstep(-.3,.4,n)); alb=mix(alb,uC3,smoothstep(.2,.6,n)*.5); alb*=1.-can*.45; alb*=.88+c*.5;
      float cal=smoothstep(.87,.91,abs(lat)+n*.05); alb=mix(alb,vec3(.85,.83,.8),cal);
      h=n*.35-can*.3+c;
    }
    vec3 N0=normalize(vNorW); vec3 N=relief(N0,vPosW,h*uR*.06);
    vec3 V=normalize(cameraPosition-vPosW); vec3 L=normalize(uSun);
    float g=dot(N0,L); float jour=smoothstep(-.06,.2,g);
    float dif=max(dot(N,L),0.)*jour;
    vec3 col=alb*(dif*1.08*vec3(1.,.96,.9)+vec3(.005,.008,.016));
    vec3 H=normalize(L+V); col+=spec*pow(max(dot(N,H),0.),brill)*jour*vec3(1.,.9,.75)*.55;
    col+=nuit*(1.-smoothstep(-.2,.02,g))+feu;
    if(limbe>0.) col*=mix(.45,1.,pow(max(dot(N0,V),0.),.45));
    float fr=pow(1.-max(dot(N0,V),0.),2.6);
    col+=uAtmo*fr*smoothstep(-.35,.45,g)*uAtmoK*.55;
    gl_FragColor=vec4(col,uFade);
  }`,
});
const matNuages = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uSeed: { value: 0 }, uTime: { value: 0 }, uFade: { value: 0 }, uSun: { value: SOLEIL }, uK: { value: 1 } },
  vertexShader: GLSL_SOMMETS,
  fragmentShader: `uniform float uSeed,uTime,uFade,uK; uniform vec3 uSun; varying vec3 vObj; varying vec3 vPosW; varying vec3 vNorW;
  ${GLSL_BRUIT}
  void main(){
    vec3 p=normalize(vObj)*2.3+uSeed+vec3(uTime*.006,0.,0.);
    vec3 w=p+.55*vec3(fbm(p*1.4,3),fbm(p*1.4+4.,3),fbm(p*1.4+9.,3));
    float c=fbm(w,${Math.min(OCT, 5)})*.5+.5; c+=pow(max(0.,snoise(p*.7+2.)),2.)*.15;
    float a=smoothstep(.52,.8,c)*uFade*uK;
    vec3 N=normalize(vNorW); float l=dot(N,normalize(uSun));
    vec3 col=vec3(.95)*(max(l,0.)*1.0+.008)*smoothstep(-.1,.25,l);
    gl_FragColor=vec4(col,a*smoothstep(-.35,.1,l)*.95+a*.05);
  }`,
});
const matAtmo = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
  uniforms: { uFade: { value: 0 }, uSun: { value: SOLEIL }, uAtmo: { value: new THREE.Vector3() }, uK: { value: 1 } },
  vertexShader: GLSL_SOMMETS,
  fragmentShader: `uniform float uFade,uK; uniform vec3 uSun,uAtmo; varying vec3 vObj; varying vec3 vPosW; varying vec3 vNorW;
  void main(){
    vec3 N=normalize(vNorW); vec3 V=normalize(cameraPosition-vPosW);
    float i=pow(smoothstep(0.,.3,-dot(N,V)),2.2);
    float l=smoothstep(-.45,.55,dot(N,normalize(uSun)));
    gl_FragColor=vec4(uAtmo*i*l*uK*uFade*.85,1.);
  }`,
});
const matAnneau = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uSeed: { value: 0 }, uFade: { value: 0 }, uSun: { value: SOLEIL }, uIn: { value: 1 }, uOut: { value: 2 }, uR: { value: 1 }, uCentre: { value: new THREE.Vector3() },
    uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() } },
  vertexShader: GLSL_SOMMETS,
  fragmentShader: `uniform float uSeed,uFade,uIn,uOut,uR; uniform vec3 uSun,uCentre,uC1,uC2; varying vec3 vObj; varying vec3 vPosW; varying vec3 vNorW;
  ${GLSL_BRUIT}
  void main(){
    float t=(length(vObj.xy)-uIn)/(uOut-uIn);
    float d=.55+.3*snoise(vec3(t*26.,uSeed,0.))+.15*snoise(vec3(t*90.,uSeed*2.,1.));
    d*=.75+.25*sin(t*210.+uSeed);
    d*=smoothstep(.02,.05,abs(t-.63)); d*=mix(.35,1.,smoothstep(.0,.25,t));
    d*=smoothstep(0.,.03,t)*smoothstep(1.,.93,t);
    vec3 col=mix(uC1,uC2,snoise(vec3(t*12.,uSeed+5.,2.))*.5+.5);
    vec3 L=normalize(uSun); vec3 oc=vPosW-uCentre; float b=dot(oc,L); float perp=sqrt(max(dot(oc,oc)-b*b,0.));
    float ombre=b<0.?smoothstep(uR*.9,uR*1.03,perp):1.;
    col*=.06+.85*ombre;
    gl_FragColor=vec4(col,clamp(d,0.,1.)*.92*uFade);
  }`,
});

// Familles de planètes et leurs palettes
const FAMILLES = [
  { type: 0, r: [3, 4.6], nuages: 1, atmo: lin(.42, .66, 1), atmoK: 1.1, pal: [[lin(.04, .14, .28), lin(.08, .36, .46), lin(.64, .52, .34), lin(.2, .32, .14)], [lin(.03, .17, .18), lin(.1, .44, .4), lin(.58, .42, .32), lin(.32, .36, .18)]] },
  { type: 1, r: [6.5, 9], anneau: .55, atmo: lin(.95, .8, .6), atmoK: .55, pal: [[lin(.8, .68, .52), lin(.56, .37, .24), lin(.94, .88, .78), lin(.72, .3, .16)], [lin(.86, .78, .6), lin(.7, .58, .4), lin(.96, .91, .8), lin(.62, .48, .3)]] },
  { type: 1, r: [5, 6.5], anneau: .35, atmo: lin(.45, .7, 1), atmoK: .9, pal: [[lin(.24, .44, .8), lin(.13, .26, .62), lin(.55, .74, .96), lin(.07, .12, .36)], [lin(.45, .72, .78), lin(.3, .56, .66), lin(.7, .88, .9), lin(.2, .36, .5)]] },
  { type: 2, r: [1.6, 2.6], atmo: lin(0, 0, 0), atmoK: 0, pal: [[lin(.42, .4, .38), lin(.66, .63, .58), lin(.22, .21, .2), lin(0, 0, 0)], [lin(.5, .44, .36), lin(.7, .64, .54), lin(.28, .24, .2), lin(0, 0, 0)]] },
  { type: 3, r: [2.4, 3.4], atmo: lin(1, .38, .12), atmoK: .5, pal: [[lin(.08, .06, .05), lin(.2, .13, .1), lin(1, .28, .04), lin(1, .78, .3)]] },
  { type: 4, r: [2.6, 4], atmo: lin(.62, .82, 1), atmoK: .8, pal: [[lin(.7, .78, .85), lin(.92, .95, .98), lin(.22, .44, .62), lin(0, 0, 0)]] },
  { type: 5, r: [2.5, 3.6], atmo: lin(.95, .58, .38), atmoK: .45, nuages: .25, pal: [[lin(.5, .22, .12), lin(.74, .44, .26), lin(.86, .64, .44), lin(0, 0, 0)]] },
];
const geoSphere = new THREE.SphereGeometry(1, petit ? 72 : 112, petit ? 48 : 72);
const LOIN = 260, ECART = 48, NB = 6;
const voyage = new THREE.Group(); scene.add(voyage);
const flotte = [];
let sac = [], dernierType = -1, cote = 1, alea = graine(hachage("voyage") ^ (Date.now() & 0xffff));
function tirerFamille() {
  if (!sac.length) sac = [0, 1, 2, 3, 4, 5, 6, 0, 1].sort(() => alea() - .5);
  let i = sac.findIndex((f) => FAMILLES[f].type !== dernierType); if (i < 0) i = 0;
  const f = FAMILLES[sac.splice(i, 1)[0]]; dernierType = f.type; return f;
}
function habiller(pl, dist, force) {
  const f = force != null ? FAMILLES[force] : tirerFamille(), pal = f.pal[Math.floor(alea() * f.pal.length)];
  const R = f.r[0] + alea() * (f.r[1] - f.r[0]); cote = -cote;
  pl.R = R; pl.dist = dist; pl.cote = cote; pl.decal = alea(); pl.yy = (alea() - .5) * 7; pl.spin = (.03 + alea() * .05) * (alea() < .2 ? -1 : 1);
  const u = pl.corps.material.uniforms; u.uType.value = f.type; u.uSeed.value = alea() * 50; u.uR.value = R; u.uAtmoK.value = f.atmoK; u.uAtmo.value.copy(f.atmo);
  [u.uC1, u.uC2, u.uC3, u.uC4].forEach((c, i) => c.value.copy(pal[i]));
  pl.corps.scale.setScalar(R);
  pl.nuages.visible = !!f.nuages; pl.nuages.scale.setScalar(R * 1.012); pl.nuages.material.uniforms.uSeed.value = alea() * 50; pl.nuages.material.uniforms.uK.value = f.nuages || 0;
  pl.atmo.visible = f.atmoK > 0; pl.atmo.scale.setScalar(R * (f.type === 1 ? 1.035 : 1.06)); pl.atmo.material.uniforms.uAtmo.value.copy(f.atmo); pl.atmo.material.uniforms.uK.value = f.atmoK;
  const anneau = f.anneau && alea() < f.anneau; pl.anneau.visible = !!anneau;
  if (anneau) { const a = pl.anneau.material.uniforms; a.uSeed.value = alea() * 50; a.uR.value = R; a.uC1.value.copy(pal[0]); a.uC2.value.copy(pal[2]); pl.anneau.scale.setScalar(R); }
  pl.incl.rotation.set((alea() - .5) * .9, 0, (alea() - .5) * .7 + (anneau ? .35 * cote : 0));
}
for (let i = 0; i < NB; i++) {
  const incl = new THREE.Group(), objet = new THREE.Group(); objet.add(incl); voyage.add(objet);
  const corps = new THREE.Mesh(geoSphere, matPlanete()); incl.add(corps);
  const nuages = new THREE.Mesh(geoSphere, matNuages()); incl.add(nuages);
  const atmo = new THREE.Mesh(geoSphere, matAtmo()); objet.add(atmo);
  const ga = new THREE.RingGeometry(1.35, 2.35, 180, 1); const anneau = new THREE.Mesh(ga, matAnneau()); anneau.rotation.x = -Math.PI / 2;
  anneau.material.uniforms.uIn.value = 1.35; anneau.material.uniforms.uOut.value = 2.35; incl.add(anneau);
  corps.renderOrder = 1; nuages.renderOrder = 2; atmo.renderOrder = 3; anneau.renderOrder = 4;
  const pl = { objet, incl, corps, nuages, atmo, anneau }; habiller(pl, 34 + i * ECART); flotte.push(pl);
}
window.__voyage = { flotte, habiller };
let tempsVoyage = 0;
function placerVoyage(dt, s, elan) {
  const aspect = camera.aspect, base = 3 + 5.5 * Math.min(1, aspect);
  // tout est figé tant qu'on ne navigue pas : le temps du voyage n'avance qu'avec le mouvement
  const pas = Math.abs(elan) * dt; tempsVoyage += pas * .08; s = tempsVoyage;
  for (const pl of flotte) {
    pl.dist -= elan * dt;
    if (pl.dist < -pl.R * 3) habiller(pl, Math.max(...flotte.map((x) => x.dist)) + ECART);
    else if (pl.dist > LOIN + ECART) { pl.dist = Math.min(...flotte.map((x) => x.dist)) - ECART; }
    const x = pl.cote * (base + pl.R * 1.05 + pl.decal * 4 * Math.min(1, aspect));
    pl.objet.position.set(x, pl.yy - scrollY * .0015, camera.position.z - pl.dist);
    const fade = THREE.MathUtils.smoothstep(LOIN - pl.dist, 0, 70);
    pl.corps.rotation.y += pl.spin * pas * .12; pl.nuages.rotation.y += pl.spin * 1.25 * pas * .12;
    pl.corps.material.uniforms.uFade.value = fade; pl.corps.material.uniforms.uTime.value = s;
    pl.nuages.material.uniforms.uFade.value = fade; pl.nuages.material.uniforms.uTime.value = s;
    pl.atmo.material.uniforms.uFade.value = fade;
    if (pl.anneau.visible) { const a = pl.anneau.material.uniforms; a.uFade.value = fade; pl.objet.getWorldPosition(a.uCentre.value); }
    pl.objet.visible = fade > .002 && pl.dist > -pl.R * 3;
  }
}

/* ---------------- Animation ---------------- */
let t0 = performance.now(), saut = 0, prochaineFilante = 2500, progres = 0, progresVu = 0, vitesseDef = 0, vitesseVue = 0;
let yDef = null, avanceDef = 0;
addEventListener("bs-defilement", (e) => { progres = e.detail.progres || 0; vitesseDef = e.detail.vitesse || 0;
  const y = e.detail.y || 0; if (yDef !== null && Math.abs(y - yDef) < 4000) avanceDef += (y - yDef) * .022; yDef = y; });
addEventListener("bs-vue", () => { yDef = null; });
function taille() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  rendu.setSize(innerWidth, innerHeight, false); composeur.setSize(innerWidth, innerHeight);
  lueur.resolution.set(innerWidth / 2, innerHeight / 2);
}
addEventListener("resize", taille); taille();

function image(t) {
  const dt = Math.min(.05, (t - t0) / 1000); t0 = t; const s = t / 1000;
  etoilesMat.uniforms.temps.value = s;
  // caméra : suit la souris comme un travelling de cinéma, et « saute » à chaque changement de page
  souris.cx += (souris.x - souris.cx) * .04; souris.cy += (souris.y - souris.cy) * .04;
  saut = Math.max(0, saut - dt * 1.4);
  progresVu += (progres - progresVu) * .06; vitesseVue += (vitesseDef - vitesseVue) * .08; vitesseDef *= .9;
  const impulsion = Math.sin(saut * Math.PI);
  camera.position.x = souris.cx * 1.3; camera.position.y = -souris.cy * .9 - scrollY * .0015;
  camera.position.z = 12 - impulsion * 2.2 - progresVu * 9;
  camera.fov = 50 + impulsion * 9 + Math.min(10, Math.abs(vitesseVue) * .35); camera.updateProjectionMatrix();
  camera.lookAt(souris.cx * .5, -souris.cy * .35 - scrollY * .0015, -30);
  couches.forEach((c, i) => { c.rotation.y = s * (.004 + i * .003) + souris.cx * (.02 + i * .03); c.rotation.x = souris.cy * (.01 + i * .02); c.position.z = impulsion * (6 + i * 10) + progresVu * (20 + i * 30); c.rotation.z = progresVu * (.05 + i * .04); });
  nebuleuses.children.forEach((m) => { m.rotation.z += m.userData.v * dt; });
  // voyage : on avance seulement quand on navigue (défilement, ou changement de page)
  const glisse = avanceDef * Math.min(1, dt * 5); avanceDef -= glisse;
  placerVoyage(calme ? 0 : dt, s, (dt > 0 ? glisse / dt : 0) + impulsion * 38);
  // étoiles filantes
  if (!calme && t > prochaineFilante) { prochaineFilante = t + 3500 + Math.random() * 6000; lancerFilante(); }
  for (let i = filantes.length - 1; i >= 0; i--) { const f = filantes[i], u = f.userData; f.position.x += u.vx * dt; f.position.y += u.vy * dt; u.vie -= dt * .9; f.material.opacity = Math.max(0, u.vie); if (u.vie <= 0) { scene.remove(f); f.geometry.dispose(); f.material.dispose(); filantes.splice(i, 1); } }

  // système solaire
  visibleCible = vue === "accueil" && planetes.length ? 1 : 0;
  visibleVal += (visibleCible - visibleVal) * (visibleCible ? .06 : .14);
  systeme.visible = visibleVal > .01 && placerSysteme();
  if (systeme.visible) {
    pivot.rotation.x = .95 + souris.cy * .2; pivot.rotation.y = souris.cx * .35; pivot.rotation.z = -.08;
    atome.rotation.y = s * .25;
    anneauxAtome.forEach((a) => { const ang = s * a.v + a.p; a.e.position.set(Math.cos(ang) * 1.15, Math.sin(ang) * 1.15, 0); a.g.rotation.y = s * .15; });
    noyau.scale.setScalar(1 + Math.sin(s * 2.2) * .04);
    const sous = planeteSous(), cible = focusClavier || sous;
    if (cible !== survolee) { survolee = cible; document.getElementById("orbites")?.classList.toggle("survol", !!sous); }
    for (const p of planetes) {
      p.angle += p.vitesse * dt * (p === survolee ? .15 : 1);
      const x = Math.cos(p.angle) * p.rayon, z = Math.sin(p.angle) * p.rayon;
      p.objet.position.set(x, -x * Math.sin(p.inclinaison), z);
      const ap = Math.min(1, Math.max(0, (t - p.apparition) / 700)), eo = 1 - Math.pow(1 - ap, 3) * (1 + 2.2 * (1 - ap));
      p.survol += ((p === survolee ? 1 : 0) - p.survol) * .15;
      p.objet.scale.setScalar(Math.max(.0001, eo) * (1 + p.survol * .35));
      p.corps.rotation.y += dt * .25;
      p.atmo.material.uniforms.force.value = .45 + p.survol * .9;
      p.objet.children.forEach((c) => { if (c.userData.lune) c.position.set(Math.cos(s * 1.4) * .55, Math.sin(s * 1.4) * .12, Math.sin(s * 1.4) * .55); });
    }
    if (survolee) {
      const v = survolee.objet.getWorldPosition(new THREE.Vector3()).project(camera);
      etiquette.textContent = survolee.nom; etiquette.style.left = ((v.x + 1) / 2 * innerWidth) + "px"; etiquette.style.top = ((1 - v.y) / 2 * innerHeight - 26 * (1 + survolee.survol)) + "px";
      etiquette.classList.add("on");
    } else etiquette.classList.remove("on");
  } else { etiquette.classList.remove("on"); }

  composeur.render();
  if (!calme && !document.hidden) requestAnimationFrame(image);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && !calme) { t0 = performance.now(); requestAnimationFrame(image); } });
if (calme) { addEventListener("resize", () => image(performance.now())); addEventListener("bs-vue", () => setTimeout(() => image(performance.now()), 50)); addEventListener("bs-planetes", () => setTimeout(() => image(performance.now() + 5000), 50)); }
requestAnimationFrame((t) => { image(t); racine.classList.add("has-3d"); });
