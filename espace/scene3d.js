// Scène 3D de Mon espace : ciel profond, nébuleuses, étoiles filantes, et système solaire de l'accueil.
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
const lueur = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), petit ? .5 : .62, .55, .32);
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

/* ---------------- Animation ---------------- */
let t0 = performance.now(), saut = 0, prochaineFilante = 2500, progres = 0, progresVu = 0, vitesseDef = 0, vitesseVue = 0;
addEventListener("bs-defilement", (e) => { progres = e.detail.progres || 0; vitesseDef = e.detail.vitesse || 0; });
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
