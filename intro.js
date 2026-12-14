/* =========================================================
   Intro « Borne BS » v3 — salle d'arcade vivante.
   La borne vient de Blender (assets/borne-bs.glb). Sol mouillé qui reflète
   les néons, rangée de bornes qui tournent toutes seules, travelling de cinéma,
   joystick et vaisseau pilotés à la souris/au doigt, PLAY = plongée en
   distorsion + explosion de pixels, puis le site se dévoile pixel par pixel.
   Jouée seulement après 6 h sans visite (décision prise dans <head>).
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const html = document.documentElement;
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PHOSPHORE = "#8CF2B5", SAPIN = "#2F5D50", LAITON = "#D9B26F", CREME = "#EFE9DE", CERISE = "#E5484D", AMBRE = "#FFB547", GLACIER = "#8FD3E0";
const POLICE = '"Silkscreen", monospace';
// ?capture=1 : horloge pas à pas (pour filmer l'intro image par image), sinon l'heure réelle
const CAPTURE = /[?&]capture=1/.test(location.search);
let horlogeFixe = 0;
const maintenant = () => (CAPTURE ? horlogeFixe : performance.now());

function finir() {
  html.classList.remove("intro", "intro-monte");
  document.getElementById("intro")?.remove();
  if (/[?&]intro=1/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
}
window.BS_INTRO = { revoir: () => { location.href = location.pathname + "?intro=1"; } };

if (!html.classList.contains("intro")) { /* rien à jouer */ }
else if (reduit || !(() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })()) finir();
else demarrer().catch((e) => { console.warn("Intro sautée :", e); finir(); });

/* ---------- son (Web Audio, seulement après un geste) ---------- */
const Son = {
  ctx: null, ambiance: null, actif: false,
  ouvrir() { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === "suspended") this.ctx.resume(); } catch {} return this.ctx; },
  bip(f, d = 0, duree = .12, type = "square", vol = .08) {
    const c = this.ouvrir(); if (!c) return;
    const n = c.currentTime + d, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, n); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(vol, n + .01); g.gain.exponentialRampToValueAtTime(.0001, n + duree);
    o.connect(g).connect(c.destination); o.start(n); o.stop(n + duree + .02);
  },
  piece() { this.bip(988, 0, .1); this.bip(1319, .08, .35); },
  jingle() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.bip(f, .18 + i * .07, .16, "square", .06)); },
  souffle() {
    const c = this.ouvrir(); if (!c) return;
    const n = c.currentTime, len = Math.floor(c.sampleRate * 1.4), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, n); f.frequency.exponentialRampToValueAtTime(5200, n + 1.2);
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.22, n + .9); g.gain.exponentialRampToValueAtTime(.0001, n + 1.4);
    s.connect(f).connect(g).connect(c.destination); s.start(n);
  },
  basculerAmbiance(on) {
    if (!on && !this.ctx) return;
    const c = this.ouvrir(); if (!c) return;
    this.actif = on;
    if (on && !this.ambiance) {
      const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.value = 50; o2.type = "sawtooth"; o2.frequency.value = 100.6;
      f.type = "lowpass"; f.frequency.value = 180; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start();
      this.ambiance = g;
    }
    if (this.ambiance) this.ambiance.gain.setTargetAtTime(on ? .035 : 0, c.currentTime, .3);
  },
  arcade() { if (this.actif && Math.random() < .5) this.bip([392, 523, 659, 880, 1175][Math.floor(Math.random() * 5)], 0, .07, "square", .015); },
};

async function demarrer() {
  /* ---------- calque HTML ---------- */
  const racine = document.createElement("div");
  racine.id = "intro";
  racine.setAttribute("role", "dialog");
  racine.setAttribute("aria-label", "Intro du site : salle d'arcade");
  racine.innerHTML = `
    <canvas class="intro-scene" aria-hidden="true"></canvas>
    <div class="intro-grain" aria-hidden="true"></div>
    <div class="intro-charge" aria-live="polite"><span class="intro-charge-txt">CHARGEMENT 0%</span><span class="intro-barre"><i></i></span></div>
    <button type="button" class="intro-son" aria-pressed="false"><span class="intro-son-ico" aria-hidden="true"></span><span class="intro-son-txt">SON OFF</span></button>
    <button type="button" class="intro-passer">Passer l'intro</button>
    <div class="intro-titre" aria-hidden="true"><span>BS</span><span>ARCADE</span><small>CENTER</small></div>
    <button type="button" class="intro-play" hidden><span class="intro-play-anneau"></span><span class="intro-play-anneau b"></span><span class="intro-play-txt">PLAY</span></button>
    <p class="intro-aide" hidden><span class="souris">Bouge la souris pour piloter</span><span class="doigt">Glisse le doigt pour piloter</span> · Appuie sur PLAY</p>
    <p class="intro-credit" aria-hidden="true">CREDIT <b>00</b></p>
    <div class="intro-flash" aria-hidden="true"></div>
    <canvas class="intro-pixels" aria-hidden="true"></canvas>`;
  document.body.append(racine);
  html.classList.add("intro-monte");
  const $ = (s) => racine.querySelector(s);
  let fini = false, charge = false;
  const quitter = () => { if (fini) return; fini = true; html.classList.remove("intro"); racine.classList.add("sortie-rapide"); Son.basculerAmbiance(false); setTimeout(() => { arreter(); finir(); }, 380); };
  $(".intro-passer").onclick = quitter;
  addEventListener("keydown", (e) => { if (e.key === "Escape") quitter(); });
  const secours = setTimeout(() => { if (!charge) quitter(); }, 9000);
  $(".intro-son").onclick = (e) => { const on = !Son.actif; Son.basculerAmbiance(on); e.currentTarget.setAttribute("aria-pressed", on); $(".intro-son-txt").textContent = on ? "SON ON" : "SON OFF"; if (on) Son.bip(880, 0, .08); };

  /* ---------- rendu ---------- */
  const petit = Math.min(innerWidth, innerHeight) < 600;
  const canvas = $(".intro-scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !petit, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, petit ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#070908");
  scene.fog = new THREE.FogExp2("#070908", .11);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .18;
  const camera = new THREE.PerspectiveCamera(35, 1, .03, 60);

  // sol mouillé : miroir + voile sombre par-dessus = reflets doux des néons
  const miroir = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: innerWidth * (petit ? .5 : .8), textureHeight: innerHeight * (petit ? .5 : .8), color: 0x889999, clipBias: .003 });
  miroir.rotation.x = -Math.PI / 2; scene.add(miroir);
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: "#0b0e0c", roughness: .55, metalness: .2, transparent: true, opacity: .8 }));
  voile.rotation.x = -Math.PI / 2; voile.position.y = .002; voile.receiveShadow = true; scene.add(voile);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshStandardMaterial({ color: "#0d100e", roughness: .95 }));
  mur.position.set(0, 6, -3.6); scene.add(mur);

  // enseigne néon au mur + tubes
  await document.fonts.load(`16px ${POLICE}`).catch(() => {});
  const neonC = document.createElement("canvas"); neonC.width = 1024; neonC.height = 256;
  const nx = neonC.getContext("2d");
  const texNeon = new THREE.CanvasTexture(neonC); texNeon.colorSpace = THREE.SRGBColorSpace;
  function dessinerNeon(allume, rouge) {
    nx.clearRect(0, 0, 1024, 256); nx.textAlign = "center"; nx.textBaseline = "middle";
    nx.font = `150px ${POLICE}`; nx.shadowBlur = allume ? 28 : 0; nx.shadowColor = PHOSPHORE;
    nx.fillStyle = allume ? "#d9ffe9" : "#1d2b24"; nx.fillText("GAME ON", 420, 128);
    nx.shadowBlur = rouge ? 24 : 0; nx.shadowColor = CERISE; nx.fillStyle = rouge ? "#ffd4d6" : "#2a1517"; nx.font = `70px ${POLICE}`; nx.fillText("24/7", 900, 128);
    texNeon.needsUpdate = true;
  }
  dessinerNeon(false, false);
  const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: texNeon, transparent: true, toneMapped: false }));
  enseigne.position.set(0, 3.05, -3.55); scene.add(enseigne);
  const tubes = [];
  [[2.35, PHOSPHORE], [3.85, CERISE]].forEach(([y, c]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 8.4, 8), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    t.rotation.z = Math.PI / 2; t.position.set(0, y, -3.5); t.userData.c = new THREE.Color(c); t.material.color.setRGB(0, 0, 0); scene.add(t); tubes.push(t);
  });

  // lumières
  scene.add(new THREE.HemisphereLight("#20302a", "#030403", .3));
  const spot = new THREE.SpotLight("#FFD9A0", 0, 9, THREE.MathUtils.degToRad(26), .55, 1.5);
  spot.position.set(.15, 3.7, 1.7); spot.target.position.set(0, .9, .1);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0004; spot.shadow.radius = 4;
  scene.add(spot, spot.target);
  const contre = new THREE.DirectionalLight("#3E7D69", 1.4); contre.position.set(-1.5, 2.6, -2.5); scene.add(contre);
  const lueur = new THREE.PointLight(PHOSPHORE, 0, 2, 1.8); lueur.position.set(0, 1.3, .6); scene.add(lueur);
  const rougeMur = new THREE.PointLight(CERISE, 0, 6, 2); rougeMur.position.set(0, 3.6, -2.8); scene.add(rougeMur);

  // cône de lumière volumétrique sous le spot
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.2, 48, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { force: { value: 0 } },
    vertexShader: "varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float force; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float bord = pow(abs(dot(vN, vV)), 1.6); float a = smoothstep(0., .9, vY) * bord * .085 * force; gl_FragColor = vec4(1., .86, .64, a); }",
  }));
  // le cône pointe du spot vers la borne
  const dirCone = new THREE.Vector3(0, .9, .1).sub(spot.position).normalize();
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirCone);
  cone.position.copy(spot.position).addScaledVector(dirCone, 1.6); scene.add(cone);

  // poussière dans le faisceau
  const nP = petit ? 160 : 320, pos = new Float32Array(nP * 3), vit = new Float32Array(nP);
  for (let i = 0; i < nP; i++) { pos[i * 3] = (Math.random() - .5) * 2.2; pos[i * 3 + 1] = Math.random() * 3.4; pos[i * 3 + 2] = Math.random() * 2.6 - .4; vit[i] = .02 + Math.random() * .05; }
  const gP = new THREE.BufferGeometry(); gP.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(gP, new THREE.PointsMaterial({ color: "#FFE2B8", size: .013, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending })));

  /* ---------- écran principal : un vrai petit jeu ---------- */
  const ecranC = document.createElement("canvas"); ecranC.width = 512; ecranC.height = 384;
  const ex = ecranC.getContext("2d");
  const texEcran = new THREE.CanvasTexture(ecranC); texEcran.colorSpace = THREE.SRGBColorSpace; texEcran.flipY = false;
  let record = 0; try { record = Math.max(0, ...Object.values(JSON.parse(localStorage.getItem("bs-records") || "{}")).map(Number).filter(Number.isFinite)); } catch {}
  const jeu = { x: 256, score: 0, tirs: [], ennemis: [], eclats: [], cadence: 0, mode: "attract", decompte: 0 };
  const etoiles = Array.from({ length: 60 }, () => ({ x: Math.random() * 512, y: Math.random() * 384, v: 30 + Math.random() * 90 }));
  const vaisseau = ["..#..", ".###.", "##.##", "#####", "#.#.#"], alien = [".#.#.", "#####", "#.#.#", "#####", "#...#"];
  const sprite = (m, x, y, t, c) => { ex.fillStyle = c; m.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === "#") ex.fillRect(x + i * t, y + j * t, t, t); })); };
  function dessinerEcran(t, dt, cibleX) {
    ex.fillStyle = "#040706"; ex.fillRect(0, 0, 512, 384);
    ex.fillStyle = "#1f4a38";
    etoiles.forEach((s) => { s.y += s.v * dt; if (s.y > 384) { s.y = 0; s.x = Math.random() * 512; } ex.fillRect(Math.round(s.x / 4) * 4, Math.round(s.y / 4) * 4, 3, 3); });
    ex.textBaseline = "middle"; ex.font = `16px ${POLICE}`; ex.fillStyle = PHOSPHORE;
    ex.textAlign = "left"; ex.fillText(`SCORE ${String(jeu.score).padStart(5, "0")}`, 16, 22);
    ex.textAlign = "right"; ex.fillText(`HI ${String(Math.max(record, jeu.score)).padStart(5, "0")}`, 496, 22);
    ex.textAlign = "center";
    if (jeu.mode === "attract") {
      // le vaisseau suit le joystick, tire tout seul, les aliens descendent
      jeu.x += (cibleX - jeu.x) * Math.min(1, dt * 8);
      jeu.cadence -= dt; if (jeu.cadence <= 0) { jeu.tirs.push({ x: jeu.x, y: 330 }); jeu.cadence = .22; }
      if (Math.random() < dt * 1.6) jeu.ennemis.push({ x: 40 + Math.random() * 432, y: 40, v: 40 + Math.random() * 40, ph: Math.random() * 6 });
      jeu.tirs.forEach((b) => (b.y -= 420 * dt));
      jeu.ennemis.forEach((e) => { e.y += e.v * dt; e.x += Math.sin(t * 3 + e.ph) * 40 * dt; });
      jeu.ennemis.forEach((e) => jeu.tirs.forEach((b) => { if (!e.mort && !b.mort && Math.abs(b.x - e.x) < 16 && Math.abs(b.y - e.y) < 14) { e.mort = b.mort = true; jeu.score += 50; for (let k = 0; k < 10; k++) jeu.eclats.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 220, vy: (Math.random() - .5) * 220, v: .5 }); } }));
      jeu.tirs = jeu.tirs.filter((b) => !b.mort && b.y > 30); jeu.ennemis = jeu.ennemis.filter((e) => !e.mort && e.y < 360);
      jeu.ennemis.forEach((e) => sprite(alien, e.x - 10, e.y - 10, 4, CERISE));
      ex.fillStyle = "#ffffff"; jeu.tirs.forEach((b) => ex.fillRect(b.x - 2, b.y - 8, 4, 10));
      sprite(vaisseau, jeu.x - 10, 326, 4, PHOSPHORE);
      if (Math.floor(t * 2) % 2 === 0) { ex.fillStyle = "#ffffff"; ex.font = `22px ${POLICE}`; ex.shadowColor = PHOSPHORE; ex.shadowBlur = 14; ex.fillText("PRESS PLAY", 256, 190); ex.shadowBlur = 0; }
    } else {
      ex.shadowColor = PHOSPHORE; ex.shadowBlur = 24; ex.fillStyle = "#ffffff";
      ex.font = `44px ${POLICE}`; ex.fillText("GET READY", 256, 150);
      ex.font = `90px ${POLICE}`; ex.fillText(String(Math.max(1, 3 - Math.floor(jeu.decompte / .4))), 256, 250); ex.shadowBlur = 0;
    }
    jeu.eclats.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.v -= dt; ex.fillStyle = `rgba(229,72,77,${Math.max(0, p.v * 2)})`; ex.fillRect(p.x, p.y, 4, 4); });
    jeu.eclats = jeu.eclats.filter((p) => p.v > 0);
    ex.fillStyle = "rgba(0,0,0,.26)"; for (let y = 0; y < 384; y += 3) ex.fillRect(0, y, 512, 1);
    const g = ex.createRadialGradient(256, 192, 130, 256, 192, 330); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)");
    ex.fillStyle = g; ex.fillRect(0, 0, 512, 384);
    texEcran.needsUpdate = true;
  }

  // bandeau de la borne principale
  const bandC = document.createElement("canvas"); bandC.width = 1024; bandC.height = 320;
  const bx = bandC.getContext("2d");
  const texBande = new THREE.CanvasTexture(bandC); texBande.colorSpace = THREE.SRGBColorSpace; texBande.flipY = false;
  function dessinerBandeau(allume) {
    const g = bx.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, "#3d7a68"); g.addColorStop(1, SAPIN);
    bx.fillStyle = g; bx.fillRect(0, 0, 1024, 320);
    bx.strokeStyle = LAITON; bx.lineWidth = 10; bx.strokeRect(22, 22, 980, 276);
    bx.textAlign = "center"; bx.textBaseline = "middle";
    bx.shadowColor = allume ? "#FFF3D6" : "transparent"; bx.shadowBlur = allume ? 30 : 0;
    bx.fillStyle = allume ? CREME : "#6f8a80"; bx.font = `120px ${POLICE}`; bx.fillText("BS ARCADE", 512, 150);
    bx.shadowBlur = 0; bx.fillStyle = allume ? LAITON : "#55645c"; bx.font = `34px ${POLICE}`; bx.fillText("· CENTER ·", 512, 245);
    texBande.needsUpdate = true;
  }
  dessinerBandeau(false);

  // mini-jeux des autres bornes (petits écrans, 12 images/s)
  const MINI = ["invaders", "serpent", "pong", "briques", "pong", "invaders"];
  function miniEcran(type, coul) {
    const c = document.createElement("canvas"); c.width = 160; c.height = 120;
    const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
    const s = { t: Math.random() * 10, serpent: [[10, 7]], dir: [1, 0], balle: [80, 60, 70, 50] };
    return { tex, maj(dt) {
      s.t += dt; x.fillStyle = "#030504"; x.fillRect(0, 0, 160, 120); x.fillStyle = coul;
      if (type === "invaders") for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) x.fillRect(20 + k * 20 + Math.sin(s.t) * 12, 20 + r * 14 + (s.t * 4 % 30), 10, 8);
      if (type === "serpent") { if (Math.random() < .2) s.dir = [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(Math.random() * 4)]; const h = s.serpent[0]; s.serpent.unshift([(h[0] + s.dir[0] + 20) % 20, (h[1] + s.dir[1] + 15) % 15]); if (s.serpent.length > 14) s.serpent.pop(); s.serpent.forEach(([a, b]) => x.fillRect(a * 8, b * 8, 7, 7)); }
      if (type === "pong" || type === "briques") {
        const b = s.balle; b[0] += b[2] * dt; b[1] += b[3] * dt; if (b[0] < 8 || b[0] > 152) b[2] *= -1; if (b[1] < 8 || b[1] > 112) b[3] *= -1;
        x.fillRect(b[0] - 3, b[1] - 3, 6, 6);
        if (type === "pong") { x.fillRect(4, b[1] - 12, 4, 24); x.fillRect(152, 120 - b[1] - 12, 4, 24); }
        else { for (let k = 0; k < 8; k++) for (let r = 0; r < 3; r++) x.fillRect(4 + k * 19, 6 + r * 8, 17, 6); x.fillRect(b[0] - 14, 110, 28, 4); }
      }
      x.fillStyle = "rgba(0,0,0,.3)"; for (let y = 0; y < 120; y += 3) x.fillRect(0, y, 160, 1);
      tex.needsUpdate = true;
    } };
  }

  /* ---------- la borne (Blender) ---------- */
  const borne = await new GLTFLoader().loadAsync("assets/borne-bs.glb?v=1", (e) => {
    if (!e.total) return;
    const p = Math.round(100 * e.loaded / e.total);
    $(".intro-charge-txt").textContent = `CHARGEMENT ${p}%`; $(".intro-barre i").style.width = p + "%";
  }).then((g) => g.scene);
  if (fini) return;
  charge = true; clearTimeout(secours);
  borne.getObjectByName("Cube")?.removeFromParent();
  let ecran, bandeau, bouton;
  borne.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (o.material?.name === "Laiton") { o.material.roughness = .42; o.material.envMapIntensity = .45; o.material.color.multiplyScalar(.8); }
    if (o.name === "Ecran") { ecran = o; o.material = new THREE.MeshBasicMaterial({ map: texEcran, toneMapped: false }); }
    if (o.name === "Bandeau") { bandeau = o; o.material = new THREE.MeshBasicMaterial({ map: texBande, toneMapped: false, color: "#555" }); }
    if (o.name === "BoutonPlay") { bouton = o; o.material = o.material.clone(); }
    if (/^Fente/.test(o.name)) { o.material = o.material.clone(); o.material.emissiveIntensity = 1.4; }
  });
  // la rangée de bornes (clonées avant les ajouts propres à la borne principale), chacune avec son mini-jeu
  const COULS = [PHOSPHORE, AMBRE, CERISE, GLACIER, LAITON, PHOSPHORE];
  const places = petit ? [[-1.45, -.9, .42], [1.5, -1.1, -.38], [-2.6, -1.8, .55], [2.65, -1.9, -.5]]
    : [[-1.45, -.9, .42], [1.5, -1.1, -.38], [-2.6, -1.8, .55], [2.65, -1.9, -.5], [-3.7, -2.4, .7], [3.75, -2.5, -.65]];
  const minis = [];
  places.forEach(([x, z, r], i) => {
    const c = borne.clone(true); c.position.set(x, 0, z); c.rotation.y = r;
    const m = miniEcran(MINI[i], COULS[i]); minis.push(m);
    c.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      if (o.name === "Ecran") o.material = new THREE.MeshBasicMaterial({ map: m.tex, toneMapped: false });
      else if (o.name === "Bandeau") o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(COULS[i]).multiplyScalar(.45), toneMapped: false });
      else { o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(.45); }
    });
    scene.add(c);
  });
  scene.add(borne);
  const normaleEcran = new THREE.Vector3(0, .27, .96).normalize(), normalePanneau = new THREE.Vector3(0, .936, .351).normalize();
  const centreEcran = new THREE.Vector3(); new THREE.Box3().setFromObject(ecran).getCenter(centreEcran);
  const vitre = new THREE.Mesh(ecran.geometry, new THREE.MeshPhysicalMaterial({ color: "#0b120e", transparent: true, opacity: .1, roughness: .12, envMapIntensity: .12, depthWrite: false }));
  vitre.position.copy(ecran.position).addScaledVector(normaleEcran, .012); vitre.quaternion.copy(ecran.quaternion); borne.add(vitre);
  // logo BS sur les flancs
  const logoC = document.createElement("canvas"); logoC.width = logoC.height = 256;
  const lx = logoC.getContext("2d"); lx.textAlign = "center"; lx.textBaseline = "middle";
  lx.fillStyle = LAITON; lx.font = `120px ${POLICE}`; lx.fillText("BS", 128, 112); lx.font = `26px ${POLICE}`; lx.fillStyle = CREME; lx.fillText("ARCADE", 128, 196);
  const texLogo = new THREE.CanvasTexture(logoC); texLogo.colorSpace = THREE.SRGBColorSpace;
  [-1, 1].forEach((c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ map: texLogo, transparent: true, roughness: .35, metalness: .6, emissive: "#3a2a10", emissiveMap: texLogo, emissiveIntensity: .5 })); m.position.set(c * .3672, 1.42, -.5); m.rotation.y = c * Math.PI / 2; borne.add(m); });
  // joystick monté sur pivot : il penche vers la souris
  const base = borne.getObjectByName("JoyBase"), pivot = new THREE.Object3D();
  base.getWorldPosition(pivot.position); pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalePanneau); borne.add(pivot);
  ["JoyTige", "JoyBoule"].forEach((n) => { const o = borne.getObjectByName(n); if (o) pivot.attach(o); });
  const repos = pivot.quaternion.clone(), qTilt = new THREE.Quaternion(), eTilt = new THREE.Euler();
  const boutonRepos = bouton.position.clone(), posBouton = new THREE.Vector3(); bouton.getWorldPosition(posBouton);

  // explosion de pixels au moment de la plongée
  const nX = 420, pxPos = new Float32Array(nX * 3), pxVit = [];
  const gX = new THREE.BufferGeometry(); gX.setAttribute("position", new THREE.BufferAttribute(pxPos, 3));
  const pixels = new THREE.Points(gX, new THREE.PointsMaterial({ color: PHOSPHORE, size: .02, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  scene.add(pixels);
  function exploser() {
    for (let i = 0; i < nX; i++) {
      const u = (Math.random() - .5) * .5, v = (Math.random() - .5) * .38;
      const p = centreEcran.clone().add(new THREE.Vector3(u, v * .96, -v * .27));
      pxPos.set([p.x, p.y, p.z], i * 3);
      pxVit[i] = normaleEcran.clone().multiplyScalar(.6 + Math.random() * 1.6).add(new THREE.Vector3(u * 2, v * 2, 0));
    }
    pixels.material.opacity = 1;
  }

  $(".intro-charge").classList.add("cachee");

  /* ---------- post-traitement : halo + aberration chromatique + grain + vignette ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .5, .88);
  composer.addPass(bloom);
  const fx = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, aberr: { value: .0012 }, temps: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float aberr, temps; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + temps) * 43758.5453); }
      void main(){ vec2 d = vUv - .5; float r2 = dot(d,d);
        vec2 o = d * aberr * (1. + r2 * 6.);
        vec4 c = vec4(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b, 1.);
        c.rgb *= mix(1., smoothstep(.85, .2, r2 * 2.2), .55);
        c.rgb += (h(vUv * 1000.) - .5) * .035;
        gl_FragColor = c; }`,
  });
  composer.addPass(fx);
  composer.addPass(new OutputPass());

  /* ---------- caméra : travelling de cinéma ---------- */
  const portrait = () => innerWidth / innerHeight < .8;
  const finale = () => portrait() ? new THREE.Vector3(0, 1.32, 2.2) : new THREE.Vector3(.2, 1.3, 1.48);
  const regardFinal = new THREE.Vector3(0, 1.2, .08);
  const chemin = () => new THREE.CatmullRomCurve3([new THREE.Vector3(-3.4, .45, 4.2), new THREE.Vector3(-2.2, .9, 3.4), new THREE.Vector3(.6, 1.55, 3.3), new THREE.Vector3(1.4, 1.5, 2.3), finale()], false, "catmullrom", .4);
  let courbe = chemin();
  const regardChemin = new THREE.CatmullRomCurve3([new THREE.Vector3(-.6, 1.6, -2.4), new THREE.Vector3(0, 1.2, -.6), regardFinal]);
  const cible = new THREE.Vector3(), regard = new THREE.Vector3();
  const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const DUREE = 4.6, ALLUMAGE = .9;
  const etat = { t0: maintenant(), phase: "approche", tPlay: 0, credits: 0 };
  const souris = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener("pointermove", (e) => { souris.x = e.clientX / innerWidth - .5; souris.y = e.clientY / innerHeight - .5; }, { passive: true });
  const toucheDir = { g: 0, d: 0 };
  addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") toucheDir.g = 1; if (e.key === "ArrowRight") toucheDir.d = 1; });
  addEventListener("keyup", (e) => { if (e.key === "ArrowLeft") toucheDir.g = 0; if (e.key === "ArrowRight") toucheDir.d = 0; });

  /* ---------- PLAY ---------- */
  const btn = $(".intro-play"), aide = $(".intro-aide");
  function appuyer() {
    if (etat.phase !== "attente") return;
    etat.phase = "plongee"; etat.tPlay = maintenant();
    btn.classList.add("appuye"); aide.hidden = true;
    etat.credits++; $(".intro-credit b").textContent = String(etat.credits).padStart(2, "0"); $(".intro-credit").classList.add("pop");
    Son.piece(); Son.jingle(); setTimeout(() => Son.souffle(), 380);
    navigator.vibrate?.([12, 40, 20]);
    jeu.mode = "pret"; jeu.decompte = 0;
    setTimeout(() => (btn.hidden = true), 220);
  }
  btn.onclick = appuyer;
  addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && etat.phase === "attente" && document.activeElement !== $(".intro-passer") && document.activeElement !== $(".intro-son")) { e.preventDefault(); appuyer(); } });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("pointerdown", (e) => {
    if (etat.phase !== "attente") return;
    ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera);
    if (ray.intersectObjects([bouton], false).length) appuyer();
  });

  /* ---------- dévoilement du site pixel par pixel ---------- */
  function devoiler() {
    const pc = $(".intro-pixels"), c = pc.getContext("2d"), T = petit ? 22 : 28;
    pc.width = innerWidth; pc.height = innerHeight;
    const cols = Math.ceil(innerWidth / T), rows = Math.ceil(innerHeight / T), cases = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const dx = x / cols - .5, dy = y / rows - .5;
      cases.push({ x, y, k: Math.sqrt(dx * dx + dy * dy) * 1.3 + Math.random() * .45 });
    }
    cases.sort((a, b) => a.k - b.k);
    const couleurs = ["#8CF2B5", "#5fcf95", "#2F5D50", "#d9ffe9"];
    cases.forEach((q) => { c.fillStyle = couleurs[(q.x * 7 + q.y * 3) % 4]; c.fillRect(q.x * T, q.y * T, T, T); });
    cancelAnimationFrame(raf);
    canvas.style.visibility = "hidden"; racine.classList.add("devoile");
    html.classList.remove("intro");
    const t0 = maintenant(), D = 760;
    let fait = 0;
    (function pas() {
      const now = maintenant();
      const k = Math.min(1, (now - t0) / D), n = Math.floor(cases.length * (k * k * (3 - 2 * k)));
      for (let i = fait; i < n; i++) c.clearRect(cases[i].x * T, cases[i].y * T, T, T);
      fait = n;
      if (k < 1) { if (CAPTURE) window.__introPas = pas; else requestAnimationFrame(pas); } else { window.__introPas = null; arreter(); finir(); }
    })();
  }

  /* ---------- boucle ---------- */
  function taille() {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth * (petit ? .5 : 1), innerHeight * (petit ? .5 : 1));
    courbe = chemin();
  }
  taille(); addEventListener("resize", taille);
  let raf = 0, avant = maintenant(), dernierEcran = 0, dernierMini = 0, dernierBip = 0;
  const projete = new THREE.Vector3(), tmp = new THREE.Vector3();
  function arreter() { cancelAnimationFrame(raf); removeEventListener("resize", taille); Son.basculerAmbiance(false); composer.dispose(); miroir.dispose?.(); renderer.dispose(); pmrem.dispose(); }
  const titre = $(".intro-titre");
  function image() {
    const now = maintenant();
    if (!CAPTURE) raf = requestAnimationFrame(image);
    const dt = Math.min(.05, (now - avant) / 1000); avant = now;
    const t = (now - etat.t0) / 1000;
    fx.uniforms.temps.value = t % 10;

    // allumage de la salle : néons qui grésillent, spot qui claque, bandeau qui s'allume
    const neonOn = t > .35 && !(t > .5 && t < .62) && !(t > .8 && t < .86) && !(t > 1.7 && t < 1.74);
    const rougeOn = t > 1.1 && !(t > 1.3 && t < 1.42);
    if (neonOn !== dessinerNeon.on || rougeOn !== dessinerNeon.rouge) { dessinerNeon.on = neonOn; dessinerNeon.rouge = rougeOn; dessinerNeon(neonOn, rougeOn); }
    tubes[0].material.color.copy(tubes[0].userData.c).multiplyScalar(neonOn ? 1 : .05);
    tubes[1].material.color.copy(tubes[1].userData.c).multiplyScalar(rougeOn ? 1 : .05);
    rougeMur.intensity = rougeOn ? 2.2 : 0;
    spot.intensity = THREE.MathUtils.lerp(spot.intensity, t > ALLUMAGE ? 40 : 0, .25); cone.material.uniforms.force.value = spot.intensity / 40;
    const bandOn = t > ALLUMAGE + .25 && !(t > ALLUMAGE + .4 && t < ALLUMAGE + .5);
    if (bandOn !== dessinerBandeau.on) { dessinerBandeau.on = bandOn; dessinerBandeau(bandOn); bandeau.material.color.set(bandOn ? "#ffffff" : "#555555"); }
    lueur.intensity = THREE.MathUtils.lerp(lueur.intensity, t > ALLUMAGE ? 1.4 + Math.sin(t * 9) * .08 : 0, .08);
    titre.classList.toggle("vu", t > 1.6 && t < 4 && etat.phase === "approche");

    souris.sx += (souris.x - souris.sx) * .08; souris.sy += (souris.y - souris.sy) * .08;
    const pilote = THREE.MathUtils.clamp(souris.sx * 2.2 + (toucheDir.d - toucheDir.g) * .6, -1, 1);
    eTilt.set(THREE.MathUtils.clamp(souris.sy * .9, -.32, .32), 0, -pilote * .32);
    pivot.quaternion.copy(repos).multiply(qTilt.setFromEuler(eTilt));

    if (now - dernierEcran > 33) { dessinerEcran(t, Math.min(.1, (now - dernierEcran) / 1000), 256 + pilote * 200); dernierEcran = now; }
    if (now - dernierMini > 83) { minis.forEach((m) => m.maj(Math.min(.2, (now - dernierMini) / 1000))); dernierMini = now; }
    if (now - dernierBip > 380) { Son.arcade(); dernierBip = now; }
    for (let i = 0; i < nP; i++) { pos[i * 3 + 1] -= vit[i] * dt; pos[i * 3] += Math.sin(t * .3 + i) * .0006; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 3.4; }
    gP.attributes.position.needsUpdate = true;

    if (etat.phase === "approche" || etat.phase === "attente") {
      const k = ease(Math.min(1, t / DUREE));
      courbe.getPoint(k, cible); regardChemin.getPoint(k, regard);
      cible.x += souris.sx * .14 * k; cible.y += -souris.sy * .07 * k + Math.sin(t * .8) * .012 * k;
      camera.position.copy(cible); camera.lookAt(regard);
      camera.rotateZ(THREE.MathUtils.degToRad(-9) * (1 - k) + souris.sx * -.02);
      camera.fov = 30 + 10 * (1 - k); camera.updateProjectionMatrix();
      fx.uniforms.aberr.value = .0012 + (1 - k) * .004;
      if (k >= 1 && etat.phase === "approche") { etat.phase = "attente"; btn.hidden = false; aide.hidden = false; $(".intro-credit").classList.add("vu"); btn.focus({ preventScroll: true }); }
      if (bouton.material.emissive) { bouton.material.emissive.set(CERISE); bouton.material.emissiveIntensity = .4 + (Math.sin(t * 6) * .5 + .5) * 1.6; }
    } else if (etat.phase === "plongee") {
      const ms = now - etat.tPlay;
      jeu.decompte = ms / 1000;
      const enf = ms < 90 ? ms / 90 : ms < 250 ? 1 - (ms - 90) / 160 : 0;
      bouton.position.copy(boutonRepos).addScaledVector(normalePanneau, -.006 * enf);
      if (ms > 200) {
        const q = Math.pow(Math.min(1, (ms - 200) / 1000), 2.2);
        if (!pixels.userData.parti) { pixels.userData.parti = true; exploser(); }
        const fin = centreEcran.clone().addScaledVector(normaleEcran, portrait() ? .3 : .16);
        tmp.copy(courbe.getPoint(1)); camera.position.lerpVectors(tmp, fin, q);
        regard.lerpVectors(regardFinal, centreEcran, Math.min(1, q * 1.5));
        camera.lookAt(regard);
        camera.rotateZ(THREE.MathUtils.degToRad(14) * q);
        camera.fov = 30 + 10 * q; camera.updateProjectionMatrix(); // on fonce dans l'écran pendant que l'objectif s'élargit
        const sec = .012 * q; camera.position.x += (Math.random() - .5) * sec; camera.position.y += (Math.random() - .5) * sec;
        fx.uniforms.aberr.value = .0012 + q * .03;
        bloom.strength = .55 + q * 1.4;
      }
      if (pixels.userData.parti) { for (let i = 0; i < nX; i++) { pxPos[i * 3] += pxVit[i].x * dt; pxPos[i * 3 + 1] += pxVit[i].y * dt; pxPos[i * 3 + 2] += pxVit[i].z * dt; } gX.attributes.position.needsUpdate = true; }
      if (ms > 1080) racine.classList.add("flash");
      if (ms >= 1400 && !fini) { fini = true; devoiler(); return; }
    }
    if (!btn.hidden) {
      projete.copy(posBouton).project(camera);
      btn.style.transform = `translate(${(projete.x * .5 + .5) * innerWidth}px, ${(-projete.y * .5 + .5) * innerHeight}px) translate(-50%, -50%)`;
    }
    composer.render();
  }
  if (CAPTURE) { window.__introPas = image; window.__introAvance = (ms) => { horlogeFixe += ms; window.__introPas?.(); }; }
  else raf = requestAnimationFrame(image);
}
