/* =========================================================
   Intro « Borne BS » : la caméra s'approche d'une borne d'arcade
   (modèle fait dans Blender : assets/borne-bs.glb), on appuie sur PLAY,
   on plonge dans l'écran et le site s'allume.
   Jouée seulement après 6 h sans visite (décision prise dans <head>).
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const html = document.documentElement;
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PHOSPHORE = "#8CF2B5", SAPIN = "#2F5D50", LAITON = "#D9B26F", CREME = "#EFE9DE", CERISE = "#E5484D";

function finir() {
  html.classList.remove("intro", "intro-monte");
  document.getElementById("intro")?.remove();
  if (/[?&]intro=1/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
}
window.BS_INTRO = { revoir: () => { try { localStorage.removeItem("bs-derniere-visite"); } catch {} location.href = location.pathname + "?intro=1"; } };

if (!html.classList.contains("intro")) { /* rien à jouer */ }
else if (reduit || !(() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })()) finir();
else demarrer().catch((e) => { console.warn("Intro sautée :", e); finir(); });

async function demarrer() {
  // ---------- calque HTML ----------
  const racine = document.createElement("div");
  racine.id = "intro";
  racine.setAttribute("role", "dialog");
  racine.setAttribute("aria-label", "Intro du site : borne d'arcade");
  racine.innerHTML = `
    <canvas class="intro-scene" aria-hidden="true"></canvas>
    <div class="intro-grain" aria-hidden="true"></div>
    <div class="intro-charge" aria-live="polite"><span class="intro-charge-txt">CHARGEMENT 0%</span><span class="intro-barre"><i></i></span></div>
    <button type="button" class="intro-passer">Passer l'intro</button>
    <button type="button" class="intro-play" hidden><span class="intro-play-anneau"></span><span>PLAY</span></button>
    <p class="intro-aide" hidden>Appuie sur PLAY</p>
    <div class="intro-flash" aria-hidden="true"></div>`;
  document.body.append(racine);
  html.classList.add("intro-monte");
  const $ = (s) => racine.querySelector(s);
  let fini = false;
  const quitter = () => { if (fini) return; fini = true; html.classList.remove("intro"); racine.classList.add("sortie-rapide"); setTimeout(() => { arreter(); finir(); }, 380); };
  $(".intro-passer").onclick = quitter;
  addEventListener("keydown", (e) => { if (e.key === "Escape") quitter(); });
  const secours = setTimeout(() => { if (!charge) quitter(); }, 9000); // connexion trop lente : on n'attend pas
  let charge = false;

  // ---------- rendu ----------
  const canvas = $(".intro-scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0B0D0C");
  scene.fog = new THREE.FogExp2("#0B0D0C", 0.13);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);

  // sol légèrement brillant + mur de fond
  const sol = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: "#111412", roughness: 0.32, metalness: 0.1 }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: "#0F1311", roughness: 0.9 }));
  mur.position.set(0, 5, -3.2); scene.add(mur);

  // lumières
  scene.add(new THREE.HemisphereLight("#2a3a33", "#050605", 0.35));
  const spot = new THREE.SpotLight("#FFD9A0", 38, 9, THREE.MathUtils.degToRad(30), 0.65, 1.6);
  spot.position.set(0.2, 3.6, 1.9); spot.target.position.set(0, 0.9, 0.1);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
  scene.add(spot, spot.target);
  const contre = new THREE.DirectionalLight("#3E7D69", 1.6); contre.position.set(-1.5, 2.6, -2.5); scene.add(contre);
  const lueur = new THREE.PointLight(PHOSPHORE, 0, 2.2, 1.6); lueur.position.set(0, 1.3, 0.55); scene.add(lueur);

  // poussière dans le faisceau
  const nP = 260, pos = new Float32Array(nP * 3), vit = new Float32Array(nP);
  for (let i = 0; i < nP; i++) { pos[i * 3] = (Math.random() - .5) * 2.2; pos[i * 3 + 1] = Math.random() * 3.2; pos[i * 3 + 2] = Math.random() * 2.4 - .4; vit[i] = .02 + Math.random() * .05; }
  const gP = new THREE.BufferGeometry(); gP.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const poussiere = new THREE.Points(gP, new THREE.PointsMaterial({ color: "#FFE2B8", size: 0.012, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(poussiere);

  // ---------- écrans dessinés (police pixel) ----------
  await document.fonts.load('16px "Silkscreen"').catch(() => {});
  const ecranC = document.createElement("canvas"); ecranC.width = 512; ecranC.height = 384;
  const ex = ecranC.getContext("2d");
  const texEcran = new THREE.CanvasTexture(ecranC); texEcran.colorSpace = THREE.SRGBColorSpace; texEcran.flipY = false;
  const bandC = document.createElement("canvas"); bandC.width = 1024; bandC.height = 320;
  const bx = bandC.getContext("2d");
  const texBande = new THREE.CanvasTexture(bandC); texBande.colorSpace = THREE.SRGBColorSpace; texBande.flipY = false;
  let record = 0; try { record = Math.max(0, ...Object.values(JSON.parse(localStorage.getItem("bs-records") || "{}")).map(Number).filter(Number.isFinite)); } catch {}
  const etoiles = Array.from({ length: 46 }, () => ({ x: Math.random() * 512, y: Math.random() * 384, v: 20 + Math.random() * 60 }));
  let modeEcran = "attract";
  function dessinerEcran(t, dt) {
    ex.fillStyle = "#050806"; ex.fillRect(0, 0, 512, 384);
    ex.fillStyle = "#1f4a38";
    etoiles.forEach((s) => { s.x -= s.v * dt; if (s.x < 0) s.x += 512; ex.fillRect(Math.round(s.x / 4) * 4, Math.round(s.y / 4) * 4, 4, 4); });
    ex.textAlign = "center"; ex.textBaseline = "middle";
    ex.fillStyle = PHOSPHORE; ex.font = '18px "Silkscreen", monospace';
    ex.fillText(`HI-SCORE ${String(record).padStart(6, "0")}`, 256, 34);
    if (modeEcran === "attract") {
      const y = 150 + Math.sin(t * 1.6) * 6;
      ex.shadowColor = PHOSPHORE; ex.shadowBlur = 18;
      ex.font = '64px "Silkscreen", monospace'; ex.fillText("BS", 256, y - 34);
      ex.font = '34px "Silkscreen", monospace'; ex.fillText("ARCADE", 256, y + 22);
      ex.shadowBlur = 0;
      if (Math.floor(t * 2) % 2 === 0) { ex.fillStyle = "#FFFFFF"; ex.font = '24px "Silkscreen", monospace'; ex.fillText(Math.floor(t / 4) % 2 ? "INSERT COIN" : "PRESS PLAY", 256, 280); }
      ex.fillStyle = "#4c8f72"; ex.font = '14px "Silkscreen", monospace'; ex.fillText("© BAPTISTE · BAPTSRLBT.FR", 256, 350);
    } else {
      ex.shadowColor = PHOSPHORE; ex.shadowBlur = 22; ex.fillStyle = "#FFFFFF";
      ex.font = '40px "Silkscreen", monospace'; ex.fillText("PLAYER 1", 256, 160); ex.fillText("READY", 256, 214); ex.shadowBlur = 0;
    }
    // lignes de balayage + vignette d'écran cathodique
    ex.fillStyle = "rgba(0,0,0,.28)"; for (let yy = 0; yy < 384; yy += 3) ex.fillRect(0, yy, 512, 1);
    const g = ex.createRadialGradient(256, 192, 120, 256, 192, 330); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.65)");
    ex.fillStyle = g; ex.fillRect(0, 0, 512, 384);
    texEcran.needsUpdate = true;
  }
  function dessinerBandeau(allume) {
    const g = bx.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, "#3d7a68"); g.addColorStop(1, SAPIN);
    bx.fillStyle = g; bx.fillRect(0, 0, 1024, 320);
    bx.strokeStyle = LAITON; bx.lineWidth = 10; bx.strokeRect(22, 22, 980, 276);
    bx.textAlign = "center"; bx.textBaseline = "middle";
    bx.shadowColor = allume ? "#FFF3D6" : "transparent"; bx.shadowBlur = allume ? 30 : 0;
    bx.fillStyle = allume ? CREME : "#6f8a80"; bx.font = '120px "Silkscreen", monospace'; bx.fillText("BS ARCADE", 512, 150);
    bx.shadowBlur = 0; bx.fillStyle = allume ? LAITON : "#55645c"; bx.font = '34px "Silkscreen", monospace'; bx.fillText("· CENTER ·", 512, 245);
    texBande.needsUpdate = true;
  }
  dessinerBandeau(false); dessinerEcran(0, 0);

  // ---------- la borne (Blender) ----------
  const borne = await new GLTFLoader().loadAsync("assets/borne-bs.glb?v=1", (e) => {
    if (!e.total) return;
    const p = Math.round(100 * e.loaded / e.total);
    $(".intro-charge-txt").textContent = `CHARGEMENT ${p}%`; $(".intro-barre i").style.width = p + "%";
  }).then((g) => g.scene);
  if (fini) return;
  charge = true; clearTimeout(secours);
  borne.getObjectByName("Cube")?.removeFromParent(); // reste d'export
  let ecran, bandeau, bouton;
  borne.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (o.material?.name === "Laiton") { o.material.roughness = 0.42; o.material.envMapIntensity = 0.45; o.material.color.multiplyScalar(0.8); }
    if (o.name === "Ecran") { ecran = o; o.material = new THREE.MeshBasicMaterial({ map: texEcran, toneMapped: false }); }
    if (o.name === "Bandeau") { bandeau = o; o.material = new THREE.MeshBasicMaterial({ map: texBande, toneMapped: false, color: "#555" }); }
    if (o.name === "BoutonPlay") { bouton = o; o.material = o.material.clone(); o.material.emissiveIntensity = 0.6; }
    if (/^Fente/.test(o.name)) { o.material = o.material.clone(); o.material.emissiveIntensity = 1.4; }
  });
  scene.add(borne);
  // deux bornes éteintes dans l'ombre pour la profondeur de la salle
  [[-1.5, -1.0, 0.38], [1.55, -1.25, -0.32]].forEach(([x, z, r]) => {
    const c = borne.clone(true); c.position.set(x, 0, z); c.rotation.y = r;
    c.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(0.35); if ("emissiveIntensity" in o.material) o.material.emissiveIntensity = 0.05; if (o.name === "Ecran") o.material = new THREE.MeshBasicMaterial({ color: x < 0 ? "#0f2a20" : "#251015" }); if (o.name === "Bandeau") o.material = new THREE.MeshBasicMaterial({ color: "#162420" }); } });
    scene.add(c);
  });
  // repères de l'écran et du bouton
  const centreEcran = new THREE.Vector3(), normaleEcran = new THREE.Vector3(0, 0.27, 0.96).normalize();
  ecran.updateWorldMatrix(true, false); new THREE.Box3().setFromObject(ecran).getCenter(centreEcran);
  const posBouton = new THREE.Vector3(); bouton.getWorldPosition(posBouton);
  const boutonRepos = bouton.position.clone();
  // vitre devant l'écran : reflet de la salle
  const vitre = new THREE.Mesh(ecran.geometry, new THREE.MeshPhysicalMaterial({ color: "#0b120e", transparent: true, opacity: 0.1, roughness: 0.12, metalness: 0, envMapIntensity: 0.12, depthWrite: false }));
  vitre.position.copy(ecran.position).addScaledVector(normaleEcran, 0.012); vitre.quaternion.copy(ecran.quaternion); vitre.scale.copy(ecran.scale);
  borne.add(vitre);
  // logo BS en pixels sur les deux flancs
  const logoC = document.createElement("canvas"); logoC.width = logoC.height = 256;
  const lx = logoC.getContext("2d"); lx.textAlign = "center"; lx.textBaseline = "middle";
  lx.fillStyle = LAITON; lx.font = '120px "Silkscreen", monospace'; lx.fillText("BS", 128, 112);
  lx.font = '26px "Silkscreen", monospace'; lx.fillStyle = CREME; lx.fillText("ARCADE", 128, 196);
  const texLogo = new THREE.CanvasTexture(logoC); texLogo.colorSpace = THREE.SRGBColorSpace;
  [-1, 1].forEach((c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: texLogo, transparent: true, roughness: 0.35, metalness: 0.6, emissive: "#3a2a10", emissiveMap: texLogo, emissiveIntensity: 0.5 }));
    m.position.set(c * 0.3672, 1.42, -0.5); m.rotation.y = c * Math.PI / 2; borne.add(m);
  });

  $(".intro-charge").classList.add("cachee");

  // ---------- caméra : travelling d'approche ----------
  const cible = new THREE.Vector3(), regard = new THREE.Vector3();
  const etat = { t0: performance.now(), phase: "approche", tPlay: 0 };
  const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeIn = (x) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10));
  const portrait = () => innerWidth / innerHeight < 0.8;
  const depart = new THREE.Vector3(2.4, 1.55, 5.6), regardDepart = new THREE.Vector3(0, 1.0, 0);
  const arrivee = () => portrait() ? new THREE.Vector3(0.0, 1.32, 2.15) : new THREE.Vector3(0.18, 1.3, 1.45);
  const regardArrivee = new THREE.Vector3(0, 1.2, 0.08);
  let souris = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener("pointermove", (e) => { souris.x = e.clientX / innerWidth - .5; souris.y = e.clientY / innerHeight - .5; }, { passive: true });

  // ---------- PLAY ----------
  const btn = $(".intro-play"), aide = $(".intro-aide");
  let audio;
  function piece() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const n = audio.currentTime;
      [[988, 0], [1319, .09]].forEach(([f, d]) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, n + d); g.gain.exponentialRampToValueAtTime(0.12, n + d + .01); g.gain.exponentialRampToValueAtTime(0.0001, n + d + .32);
        o.connect(g).connect(audio.destination); o.start(n + d); o.stop(n + d + .34);
      });
    } catch {}
  }
  function appuyer() {
    if (etat.phase !== "attente") return;
    etat.phase = "plongee"; etat.tPlay = performance.now();
    btn.classList.add("appuye"); aide.hidden = true;
    piece(); navigator.vibrate?.(12);
    modeEcran = "pret";
    setTimeout(() => btn.hidden = true, 220);
  }
  btn.onclick = appuyer;
  addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && etat.phase === "attente" && document.activeElement !== $(".intro-passer")) { e.preventDefault(); appuyer(); } });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("pointerdown", (e) => {
    if (etat.phase !== "attente") return;
    ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, camera);
    if (ray.intersectObjects([bouton, ecran], false).length) appuyer();
  });

  // ---------- boucle ----------
  // halo lumineux (écran, bandeau, boutons) : demi-résolution sur téléphone
  const petit = Math.min(innerWidth, innerHeight) < 600;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.5, 0.9);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  function taille() {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    composer.setSize(innerWidth, innerHeight); bloom.resolution.set(innerWidth * (petit ? .5 : 1), innerHeight * (petit ? .5 : 1));
  }
  taille(); addEventListener("resize", taille);
  let raf = 0, avant = performance.now(), dernierEcran = 0;
  const projete = new THREE.Vector3();
  function arreter() { cancelAnimationFrame(raf); removeEventListener("resize", taille); composer.dispose(); renderer.dispose(); pmrem.dispose(); }
  function image(now) {
    raf = requestAnimationFrame(image);
    const dt = Math.min(0.05, (now - avant) / 1000); avant = now;
    const t = (now - etat.t0) / 1000;
    // bandeau : deux ratés puis allumé
    const allume = t > 0.9 && !(t > 1.05 && t < 1.2) && !(t > 1.35 && t < 1.42);
    if (allume !== dessinerBandeau.etat) { dessinerBandeau.etat = allume; dessinerBandeau(allume); bandeau.material.color.set(allume ? "#ffffff" : "#555555"); }
    lueur.intensity = THREE.MathUtils.lerp(lueur.intensity, t > 0.6 ? 1.4 + Math.sin(t * 9) * 0.08 : 0, 0.08);
    if (now - dernierEcran > 33) { dessinerEcran(t, (now - dernierEcran) / 1000); dernierEcran = now; }
    // poussière
    for (let i = 0; i < nP; i++) { pos[i * 3 + 1] -= vit[i] * dt; pos[i * 3] += Math.sin(t * .3 + i) * .0006; if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 3.2; }
    gP.attributes.position.needsUpdate = true;
    souris.sx += (souris.x - souris.sx) * .06; souris.sy += (souris.y - souris.sy) * .06;

    if (etat.phase === "approche" || etat.phase === "attente") {
      const k = ease(Math.min(1, t / 3.2));
      cible.lerpVectors(depart, arrivee(), k); regard.lerpVectors(regardDepart, regardArrivee, k);
      cible.x += souris.sx * 0.12 * k; cible.y += -souris.sy * 0.06 * k + Math.sin(t * .8) * 0.015 * k;
      camera.position.copy(cible); camera.lookAt(regard);
      if (k >= 1 && etat.phase === "approche") { etat.phase = "attente"; btn.hidden = false; aide.hidden = false; btn.focus({ preventScroll: true }); }
      bouton.material.emissiveIntensity = 0.5 + (Math.sin(t * 5.2) * .5 + .5) * 1.4;
    } else if (etat.phase === "plongee") {
      const p = Math.min(1, (now - etat.tPlay) / 1150);
      // bouton enfoncé puis relâché
      const enf = p < .08 ? p / .08 : p < .2 ? 1 - (p - .08) / .12 : 0;
      bouton.position.copy(boutonRepos).addScaledVector(new THREE.Vector3(0, -1, -0.35).normalize(), 0.006 * enf);
      if (p > .2) {
        const q = easeIn((p - .2) / .8);
        const fin = centreEcran.clone().addScaledVector(normaleEcran, portrait() ? 0.8 : 0.42);
        camera.position.lerpVectors(cible, fin, q);
        regard.lerpVectors(regardArrivee, centreEcran, Math.min(1, q * 1.6));
        camera.lookAt(regard);
        camera.fov = 35 - 11 * q; camera.updateProjectionMatrix();
      }
      if (p >= 1 && !fini) { fini = true; html.classList.remove("intro"); racine.classList.add("sortie"); setTimeout(() => { arreter(); finir(); }, 900); }
    }
    // bouton HTML collé au bouton 3D
    if (!btn.hidden) {
      projete.copy(posBouton).project(camera);
      btn.style.transform = `translate(${(projete.x * .5 + .5) * innerWidth}px, ${(-projete.y * .5 + .5) * innerHeight}px) translate(-50%, -50%)`;
    }
    composer.render();
  }
  raf = requestAnimationFrame(image);
}
