// =====================================================================
// ZONE 67 — aliens réalistes animés (modèles Sketchfab CC-BY, squelette
// Mixamo). Remplace les personnages procéduraux en gardant la même
// interface : root, mode, look, walkAmt, phase, play(geste), update(dt)…
// =====================================================================
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SU from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// fusionne les petites pièces d'un accessoire : un seul appel de dessin par matière
function fusion(obj) {
  obj.updateMatrixWorld(!0);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), par = new Map();
  let n = 0;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    n++;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) ["position", "normal", "uv"].includes(k) || g.deleteAttribute(k);
    g.attributes.uv || g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    par.has(o.material) || par.set(o.material, []);
    par.get(o.material).push(g);
  });
  if (n < 2) return obj;
  const out = new THREE.Group();
  (out.position.copy(obj.position), out.quaternion.copy(obj.quaternion), out.scale.copy(obj.scale));
  for (const [m, gs] of par) {
    const g = mergeGeometries(gs, !1);
    gs.forEach((x) => x.dispose());
    g && out.add(new THREE.Mesh(g, m));
  }
  return out;
}

export const AL = { pret: false };
const norm = (n) => n.replace(/_\d+$/, "").replace(/^mixamorig\d*:?/, "");
const Y = new THREE.Vector3(0, 1, 0);
const tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion(), tq3 = new THREE.Quaternion(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lisse = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// transfère une animation d'un squelette Mixamo à un autre, en tenant compte des poses de repos
function retarget(clip, scene, src, att) {
  const noms = {}, restT = {}, restS = {};
  scene.traverse((o) => ((noms[norm(o.name)] = o.name), (restT[norm(o.name)] = o.quaternion.clone())));
  src && src.traverse((o) => (restS[norm(o.name)] = o.quaternion.clone()));
  const pistes = [], a = new THREE.Quaternion(), d = new THREE.Quaternion();
  for (const t of clip.tracks) {
    const i = t.name.lastIndexOf("."), nd = t.name.slice(0, i), prop = t.name.slice(i + 1);
    if (prop !== "quaternion") continue;
    const k = norm(nd), n2 = noms[k];
    if (!n2) continue;
    const c = t.clone();
    c.name = n2 + "." + prop;
    if (src && restS[k] && restT[k]) {
      d.copy(restT[k]).multiply(restS[k].clone().invert());
      const v = c.values;
      const f = att ? att(k) : 1;
      for (let j = 0; j < v.length; j += 4) (a.set(v[j], v[j + 1], v[j + 2], v[j + 3]).premultiply(d), f < 1 && a.slerp(restT[k], 1 - f), (v[j] = a.x), (v[j + 1] = a.y), (v[j + 2] = a.z), (v[j + 3] = a.w));
    }
    pistes.push(c);
  }
  return new THREE.AnimationClip(clip.name, clip.duration, pistes);
}
function preparer(g) {
  g.scene.traverse((o) => {
    if (o.isMesh) ((o.castShadow = !0), (o.receiveShadow = !0), (o.frustumCulled = !1));
  });
  g.scene.updateMatrixWorld(!0);
  const box = new THREE.Box3().setFromObject(g.scene);
  return { scene: g.scene, haut: box.max.y - box.min.y, bas: box.min.y, mats: {} };
}
export async function chargerAliens(base = "zone67/modeles/") {
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // le joueur humain se télécharge en même temps que les aliens
  AL._hp = L.loadAsync(base + "humain.glb", (e) => window.__zProg && window.__zProg("humain", e)).catch(() => null);
  const [a, b] = await Promise.all(["alien_a", "alien_b"].map((n) => L.loadAsync(base + n + ".glb", (e) => window.__zProg && window.__zProg(n, e))));
  AL.corps = [preparer(a), preparer(b)];
  const marche = a.animations[0], repos = b.animations[0];
  AL.srcMarche = a.scene.clone(!0);
  AL.srcRepos = b.scene.clone(!0);
  for (const c of AL.corps) ((c.marche = retarget(marche, c.scene)), (c.repos = retarget(repos, c.scene)));
  AL.clipMarche = marche;
  AL.clipRepos = repos;
  AL.pret = !0;
}

// ---------- accessoires (skins) ----------
const matA = {};
const mat = (k, o) => matA[k] || (matA[k] = new THREE.MeshPhysicalMaterial(o));
function chapeau(type) {
  const g = new THREE.Group();
  if (type === "fedora") {
    const m = mat("fedora", { color: 0x1a1a22, roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color(0x553366) });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 28), m).translateY(0.08));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.015, 32), m));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.035, 28), mat("ruban", { color: 0xff3d9a, roughness: 0.4, emissive: 0x5a0a30 })).translateY(0.03));
  } else if (type === "fez") {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 24), mat("fez", { color: 0xb3122e, roughness: 0.65, sheen: 0.8, sheenColor: new THREE.Color(0xff7088) })).translateY(0.1));
    const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat("or", { color: 0xffc43a, metalness: 1, roughness: 0.25 }));
    pompon.position.set(0.1, 0.12, 0.06);
    g.add(pompon);
  } else if (type === "visor") {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 28).rotateX(Math.PI / 2), mat("visiere", { color: 0x111111, roughness: 0.4 })));
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.01, 24, 1, !1, -1.2, 2.4), mat("visV", { color: 0x2ef2a0, transparent: !0, opacity: 0.6, roughness: 0.1, emissive: 0x0a5a3a }));
    ((v.position.z = 0.1), v.rotation.x = 0.3, g.add(v));
  }
  return g;
}
function cou(outfit) {
  const g = new THREE.Group();
  const coul = { tux: 0x111111, vest: 0x8a1f1a, suit: 0xa52a3a, velvet: 0xc9a12f, gold: 0x111111, blanc: 0x111111, alien: 0x7dff6a, noir: 0xa52a3a, rose: 0xffffff, neon: 0xff3d9a }[outfit];
  if (outfit === "hawaii") {
    const fl = [0xff4fa0, 0xffd23f, 0xff7a3a, 0xffffff];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), mat("fl" + (k % 4), { color: fl[k % 4], roughness: 0.6, sheen: 1 }));
      (s.position.set(Math.sin(a) * 0.1, -0.02 - Math.max(0, Math.cos(a)) * 0.05, Math.cos(a) * 0.08), g.add(s));
    }
  } else if (outfit === "gown") {
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat("perle", { color: 0xf4f0ff, roughness: 0.15, clearcoat: 1, iridescence: 0.6 }));
      (s.position.set(Math.sin(a) * 0.085, -0.01 - Math.max(0, Math.cos(a)) * 0.04, Math.cos(a) * 0.07), g.add(s));
    }
  } else if (coul !== undefined) {
    const m = mat("noeud" + coul, { color: coul, roughness: 0.45, sheen: 0.7, sheenColor: new THREE.Color(coul).lerp(new THREE.Color(0xffffff), 0.4), emissive: outfit === "neon" ? 0x5a0a30 : 0 });
    for (const s of [-1, 1]) {
      const n = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), m);
      (n.rotation.z = (s * Math.PI) / 2, n.position.set(s * 0.035, 0, 0.075), g.add(n));
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), m).translateZ(0.08));
    if (outfit === "gold") {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 30).rotateX(Math.PI / 2 - 0.3), mat("or", { color: 0xffc43a, metalness: 1, roughness: 0.25 }));
      ((c.position.y = -0.03), g.add(c));
    }
  }
  return g;
}

// ---------- création d'un alien ----------
export function creerAlien({ skin = 11054500, outfit = "tux", hat = null, scale = 1 } = {}) {
  const corps = AL.corps[(skin >> 3) % 2 === 0 ? 0 : 1];
  const obj = SU.clone(corps.scene);
  // teinte de peau
  const cle = "s" + skin;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const m0 = o.material;
    corps.mats[cle + m0.uuid] ||= (() => {
      const m = m0.clone();
      const c = new THREE.Color(skin);
      (m.color = new THREE.Color(1, 1, 1).lerp(c, 0.55).multiplyScalar(1.15), (m.roughness = 0.55), (m.metalness = 0));
      return m;
    })();
    o.material = corps.mats[cle + m0.uuid];
  });
  return construire(corps, obj, { H: 1.62 * scale, hat, cou: cou(outfit) });
}
function construire(corps, obj, { H, hat = null, cou: objCou = null, acc = [], hatY = 1.05 }) {
  const k = H / corps.haut;
  const racine = new THREE.Group(), inner = new THREE.Group();
  (inner.add(obj), (obj.scale.setScalar(k)), (obj.position.y = -corps.bas * k), racine.add(inner));
  const os = {};
  obj.traverse((o) => o.isBone && (os[norm(o.name)] = o));
  const mixer = new THREE.AnimationMixer(obj),
    aRepos = mixer.clipAction(corps.repos),
    aMarche = mixer.clipAction(corps.marche);
  (aRepos.play(), aMarche.play(), aMarche.setEffectiveWeight(0), (aRepos.time = Math.random() * corps.repos.duration), (aMarche.time = Math.random() * corps.marche.duration));
  // points d'accroche compensés en échelle
  const accroche = (bone) => {
    const h = new THREE.Object3D();
    if (bone) bone.add(h);
    h.userData.os = bone;
    return h;
  };
  const mainD = accroche(os.RightHand), mainG = accroche(os.LeftHand), tete = accroche(os.Head), nuque = accroche(os.Neck || os.Spine2);
  let compense = !1;
  const compenser = () => {
    racine.updateMatrixWorld(!0);
    for (const h of [mainD, mainG, tete, nuque]) {
      if (!h.parent) continue;
      h.parent.getWorldScale(tv);
      h.scale.set(1 / tv.x, 1 / tv.y, 1 / tv.z);
    }
    // chapeau au sommet du crâne
    let haut = 0.2;
    if (os.Head) {
      const top = os.HeadTop_End || os.Head;
      top.getWorldPosition(tv2);
      os.Head.getWorldPosition(tv3);
      haut = tv2.distanceTo(tv3) || 0.2;
    }
    if (hat && os.Head) {
      const c = fusion(chapeau(hat));
      (c.position.set(0, haut * hatY, 0.0), c.scale.setScalar(clamp(haut * 3.2, 0.7, 1.6)), tete.add(c));
    }
    objCou && nuque.add(fusion(objCou));
    for (const a of acc) ({ tete, nuque, mainD, mainG, poitrine: nuque }[a.sur] || tete).add(fusion(a.f(haut)));
    compense = !0;
  };
  const viser = (bone, dir, k) => {
    if (!bone || k <= 0) return;
    bone.updateWorldMatrix(!0, !1);
    bone.getWorldQuaternion(tq);
    tv.copy(Y).applyQuaternion(tq);
    racine.getWorldQuaternion(tq3);
    tv2.copy(dir).normalize().applyQuaternion(tq3);
    tq2.setFromUnitVectors(tv, tv2);
    tq2.slerp(new THREE.Quaternion(), 1 - k);
    tq.premultiply(tq2);
    bone.parent.getWorldQuaternion(tq2).invert();
    bone.quaternion.copy(tq2.multiply(tq));
    bone.updateMatrixWorld(!0);
  };
  const D = (x, y, z) => tv3.set(x, y, z);
  const q = {
    root: racine, head: tete, headP: tete, torso: inner, body: inner,
    aL: { hd: mainG, sh: os.LeftArm, el: os.LeftForeArm }, aR: { hd: mainD, sh: os.RightArm, el: os.RightForeArm },
    lL: { hip: os.LeftUpLeg || new THREE.Object3D(), kn: os.LeftLeg || new THREE.Object3D() }, lR: { hip: os.RightUpLeg || new THREE.Object3D(), kn: os.RightLeg || new THREE.Object3D() },
    mode: "idle", t: Math.random() * 10, yaw: 0, pitch: 0, look: null, gesture: null, gestureT: 0, gestureDur: 1, walkAmt: 0, seed: Math.random() * 10, cheer: 0,
    play(g, d = 1.2) { ((q.gesture = g), (q.gestureT = 0), (q.gestureDur = d)); },
    update(dt) {
      if (!compense) compenser();
      q.t += dt;
      const ce = q.t, assis = q.mode === "sit", deal = q.mode === "deal";
      const w = assis || deal ? 0 : clamp(q.walkAmt, 0, 1);
      (aMarche.setEffectiveWeight(w), aRepos.setEffectiveWeight(1 - w), (aMarche.timeScale = 0.9 + w * 0.3));
      (mixer.update(dt), AL.temps && (AL.temps.value += dt / 8));
      if (q.hanches === void 0 && os.Hips) { racine.updateMatrixWorld(!0); os.Hips.getWorldPosition(tv); q.hanches = tv.y - racine.position.y; }
      inner.position.y = lisse(inner.position.y, assis ? 0.9 - (q.hanches || 0.8) : 0, 8, dt);
      if (assis) {
        for (const s of ["Left", "Right"]) (viser(os[s + "UpLeg"], D(s === "Left" ? 0.08 : -0.08, -0.12, 1), 1), viser(os[s + "Leg"], D(0, -1, 0.12), 1));
        viser(os.Spine, D(0, 1, 0.12), 0.6);
        if (q.playing) {
          const p = Math.max(0, Math.sin(ce * 0.9 + q.seed) - 0.6) * 2.5;
          (viser(os.RightArm, D(-0.2, -0.4, 1), 0.55 + p * 0.3), viser(os.RightForeArm, D(0, 0.15, 1), 0.7));
        } else (viser(os.LeftArm, D(0.25, -1, 0.5), 0.6), viser(os.RightArm, D(-0.25, -1, 0.5), 0.6));
      }
      if (deal) for (const s of ["Left", "Right"]) (viser(os[s + "Arm"], D(s === "Left" ? 0.2 : -0.2, -0.65, 0.75), 0.9), viser(os[s + "ForeArm"], D(s === "Left" ? -0.1 : 0.1, -0.15, 1), 0.9));
      if (q.tray) (viser(os.RightArm, D(-0.25, -0.8, 0.45), 0.9), viser(os.RightForeArm, D(-0.1, 0.05, 1), 1));
      if (q.pianist)
        for (const s of ["Left", "Right"]) (viser(os[s + "Arm"], D(s === "Left" ? 0.15 : -0.15, -0.7, 0.7), 0.9), viser(os[s + "ForeArm"], D(0, -0.2 + Math.sin(ce * 8 + (s === "Left" ? 0 : 2)) * 0.12, 1), 0.9));
      if (q.gesture) {
        q.gestureT += dt;
        const T = q.gestureT / q.gestureDur, Hh = Math.sin(clamp(T, 0, 1) * Math.PI);
        if (q.gesture === "cheer")
          for (const s of ["Left", "Right"]) (viser(os[s + "Arm"], D((s === "Left" ? 0.35 : -0.35) + Math.sin(ce * 12) * 0.15, 1, 0.1), Hh), viser(os[s + "ForeArm"], D(s === "Left" ? 0.1 : -0.1, 1, 0), Hh));
        if (q.gesture === "wave") (viser(os.RightArm, D(-0.7, 0.7, 0.2), Hh), viser(os.RightForeArm, D(-0.3 + Math.sin(ce * 12) * 0.5, 1, 0.1), Hh));
        if (q.gesture === "point") (viser(os.RightArm, D(-0.1, 0.05, 1), Hh), viser(os.RightForeArm, D(-0.05, 0.1, 1), Hh));
        if (q.gesture === "deal") (viser(os.RightArm, D(-0.2, -0.4, 1), Hh), viser(os.RightForeArm, D(0.1, -0.1, 1), Hh));
        if (q.gesture === "nod" && os.Head) (os.Head.rotateX(Math.sin(T * Math.PI * 4) * 0.25 * Hh), os.Head.updateMatrixWorld(!0));
        if (q.gesture === "shake") q.yawOff = Math.sin(T * Math.PI * 5) * 0.4 * Hh;
        T >= 1 && ((q.gesture = null), (q.yawOff = 0));
      }
      // regard
      let by = 0, bp = 0;
      if (q.look && os.Head) {
        os.Head.getWorldPosition(tv);
        tv2.copy(q.look).sub(tv);
        const a = Math.atan2(tv2.x, tv2.z) - (racine.rotation.y + (q.rootYawExtra || 0));
        ((by = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1)), (bp = clamp(-Math.atan2(tv2.y, Math.hypot(tv2.x, tv2.z)), -0.5, 0.5)));
      } else by = Math.sin(ce * 0.3 + q.seed) * 0.3;
      ((q.yaw = lisse(q.yaw, by + (q.yawOff || 0), 6, dt)), (q.pitch = lisse(q.pitch, bp, 6, dt)));
      if (os.Neck) (os.Neck.rotateOnWorldAxis(Y, q.yaw * 0.4), os.Neck.updateMatrixWorld(!0));
      if (os.Head) {
        os.Head.rotateOnWorldAxis(Y, q.yaw * 0.6);
        os.Head.rotateX(q.pitch * 0.6);
        os.Head.updateMatrixWorld(!0);
      }
    },
  };
  return q;
}

// =====================================================================
// LE JOUEUR HUMAIN : un seul modèle (Sketchfab CC-BY, gbarzu), dont la
// tenue change selon le skin : couleurs, motifs, accessoires.
// =====================================================================
export const TENUES = {
  classique: { haut: "#16161c", bas: "#101014", chaus: "#050506", acc: ["noeud:#0a0a0a"] },
  costard: { haut: "#1e3a6e", motif: 4, c2: "#3a5a9a", bas: "#1a2a4a", chaus: "#3a2412", hat: "fedora", acc: ["cravate:#a52a3a"] },
  chemise: { haut: "#f4f1ea", motif: 1, c2: "#e8336a", c3: "#2aa84a", bas: "#d9c39a", chaus: "#ece6d4", acc: ["lunettes"] },
  robe: { haut: "#0f6a60", motif: 2, c2: "#7affd8", bas: "#101014", acc: ["chaine"] },
  pacha: { haut: "#5a0a1e", motif: 6, bas: "#1a0a10", hat: "fez", acc: ["chaine", "montre"] },
  jackpot: { haut: "#c99a3e", motif: 2, c2: "#fff0a0", bas: "#2a1a08", hat: "visor", acc: ["lunettes", "chaine"] },
  blanc: { haut: "#f2f2f2", bas: "#e6e6e6", chaus: "#f4f4f4", hat: "fedora", acc: ["noeud:#0a0a0a"] },
  alien: { haut: "#22ae42", motif: 5, c2: "#c8ff5a", bas: "#0a1a10", hat: "visor", acc: ["antennes"] },
  flamant: { haut: "#ff4fa3", motif: 1, c2: "#ffd0e8", c3: "#ffffff", bas: "#f4f1ea", hat: "fedora", acc: ["lunettes"] },
  neon: { haut: "#0a0a14", motif: 3, c2: "#22d3ee", bas: "#0a0a14", hat: "visor", acc: ["casque"] },
  croupier: { haut: "#f4f4f4", bas: "#12141a", hat: "fez", acc: ["noeud:#8a1f1a"] },
  parrain: { haut: "#0c0c0c", motif: 4, c2: "#2e2e2e", bas: "#0a0a0a", hat: "fedora", acc: ["cravate:#8a1010", "lunettes"] },
};
export async function chargerHumain(base = "zone67/modeles/") {
  if (!AL.corps) return;
  const g = (await AL._hp) || (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base + "humain.glb"));
  const c = preparer(g);
  // les aliens se tiennent voûtés : on redresse le dos et les jambes pour un humain
  const attR = (k) => (/Spine|Neck|Head|Hips/.test(k) ? 0.25 : /Leg|Foot|Toe/.test(k) ? 0.15 : /Shoulder/.test(k) ? 0.4 : 0.7);
  const attM = (k) => (/Spine|Neck|Head/.test(k) ? 0.3 : /Hips/.test(k) ? 0.5 : 0.9);
  ((c.marche = retarget(AL.clipMarche, c.scene, AL.srcMarche, attM)), (c.repos = retarget(AL.clipRepos, c.scene, AL.srcRepos, attR)));
  AL.humain = c;
}
function motifTissu(m, t) {
  const u = { uMotif: { value: t.motif || 0 }, uC2: { value: new THREE.Color(t.c2 || "#ffffff") }, uC3: { value: new THREE.Color(t.c3 || t.c2 || "#ffffff") }, uT: AL.temps || (AL.temps = { value: 0 }) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uMotif, uT; uniform vec3 uC2, uC3; float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }")
      .replace("#include <map_fragment>", `#include <map_fragment>
      float motifE = 0.;
      #ifdef USE_MAP
      { vec2 pu = vMapUv; float lum = dot(diffuseColor.rgb, vec3(.333)) / max(dot(diffuse, vec3(.333)), .02);
        if (uMotif > .5 && uMotif < 1.5) { vec2 g = pu * 9.; vec2 id = floor(g); vec2 c = fract(g) - .5 + (vec2(h21(id), h21(id + 7.)) - .5) * .35; float a = atan(c.y, c.x), r = length(c);
          float p = .3 + .09 * cos(a * 5. + h21(id) * 6.); float f = smoothstep(p, p - .04, r); float coeur = smoothstep(.09, .06, r);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uC2, uC3, step(.5, h21(id + 3.))) * lum, f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .85, .2) * lum, coeur); }
        if (uMotif > 1.5 && uMotif < 2.5) { vec2 g = pu * 70.; vec2 id = floor(g); float r = length(fract(g) - .5); float s = smoothstep(.45, .38, r);
          float scint = pow(max(0., sin(uT * 3. + h21(id) * 40.)), 18.); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35, s); motifE = s * scint; }
        if (uMotif > 2.5 && uMotif < 3.5) { float l = smoothstep(.035, 0., abs(fract(pu.y * 6. + pu.x * 2.) - .5) - .0); motifE = l * 2.5; diffuseColor.rgb = mix(diffuseColor.rgb, uC2, l * .6); }
        if (uMotif > 3.5 && uMotif < 4.5) { float l = smoothstep(.12, 0., abs(fract(pu.x * 40.) - .5)); diffuseColor.rgb = mix(diffuseColor.rgb, uC2 * lum, l * .7); }
        if (uMotif > 4.5 && uMotif < 5.5) { vec2 g = pu * 7.; vec2 c = fract(g) - .5; float tete = smoothstep(.2, .17, length(c * vec2(1., .8))); float yeux = smoothstep(.06, .04, length((c - vec2(.07, .02)) * vec2(1., 2.))) + smoothstep(.06, .04, length((c - vec2(-.07, .02)) * vec2(1., 2.)));
          diffuseColor.rgb = mix(diffuseColor.rgb, uC2 * lum, tete); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), yeux * tete); motifE = tete * .3; }
      }
      #endif`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += (uMotif > 2.5 && uMotif < 3.5 ? uC2 : vec3(1., .95, .8)) * motifE;");
  };
  m.customProgramCacheKey = () => "tissu" + (t.motif || 0);
}
function accessoire(nom) {
  const [type, coul] = nom.split(":");
  const noir = mat("lun", { color: 0x050505, roughness: 0.05, metalness: 0.4, clearcoat: 1 }),
    or = mat("or", { color: 0xffc43a, metalness: 1, roughness: 0.25 });
  if (type === "lunettes")
    return { sur: "tete", f: (h) => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 20).rotateX(Math.PI / 2), noir); (v.position.set(s * 0.034, 0, 0), g.add(v)); }
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.005, 0.005), or));
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.09), or); (b.position.set(s * 0.062, 0.004, -0.045), g.add(b)); }
      return (g.position.set(0, h * 0.4, h * 0.46), g);
    } };
  if (type === "noeud" || type === "cravate")
    return { sur: "nuque", f: (h) => {
      const g = new THREE.Group(), m = mat("n" + coul, { color: new THREE.Color(coul || "#111"), roughness: 0.45, sheen: 0.6 });
      if (type === "noeud") { for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 4), m); ((n.rotation.z = (s * Math.PI) / 2), n.position.set(s * 0.028, 0, 0), g.add(n)); } g.add(new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), m)); }
      else { const c = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.01), m); ((c.position.y = -0.17), (c.rotation.x = -0.08), g.add(c), g.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.02), m))); }
      return (g.position.set(0, -h * 0.05, h * 0.42), g);
    } };
  if (type === "chaine")
    return { sur: "nuque", f: (h) => { const c = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 6, 36).rotateX(Math.PI / 2 - 0.45), or); return (c.position.set(0, -h * 0.25, h * 0.2), c); } };
  if (type === "montre")
    return { sur: "mainG", f: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 20).rotateX(Math.PI / 2), or)); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 16).rotateZ(Math.PI / 2), or); (c.position.x = 0.038, g.add(c)); return (g.position.y = -0.04, g); } };
  if (type === "antennes")
    return { sur: "tete", f: (h) => { const g = new THREE.Group(), m = mat("ant", { color: 0x7dff6a, emissive: 0x3a8a20, roughness: 0.3 });
      for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), m); (t.position.set(s * 0.05, h * 1.1, 0), (t.rotation.z = -s * 0.3), g.add(t)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), m); (b.position.set(s * 0.075, h * 1.1 + 0.08, 0), g.add(b)); }
      return g; } };
  if (type === "casque")
    return { sur: "tete", f: (h) => { const g = new THREE.Group(), m = mat("casque", { color: 0x111118, roughness: 0.3, clearcoat: 1 }), led = mat("casqueL", { color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 2 });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(h * 0.62, 0.012, 8, 24, Math.PI), m); ((arc.position.y = h * 0.45), g.add(arc));
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20).rotateZ(Math.PI / 2), m); (e.position.set(s * h * 0.62, h * 0.4, 0), g.add(e)); const r = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 6, 20).rotateY(Math.PI / 2), led); (r.position.set(s * (h * 0.62 + 0.017), h * 0.4, 0), g.add(r)); }
      return g; } };
  return { sur: "tete", f: () => new THREE.Group() };
}
export function creerHumain(cle, { scale = 1 } = {}) {
  const corps = AL.humain, t = TENUES[cle] || TENUES.classique;
  const obj = SU.clone(corps.scene);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name || "", k = cle + "|" + n;
    corps.mats[k] ||= (() => {
      const m = o.material.clone();
      if (/Tshirt/.test(n)) ((m.color = new THREE.Color(t.haut).multiplyScalar(1.1)), (m.roughness = t.motif === 2 ? 0.35 : t.motif === 6 ? 0.9 : 0.7), (m.metalness = t.motif === 2 && cle === "jackpot" ? 0.6 : 0), motifTissu(m, t));
      else if (/Trousers/.test(n)) ((m.color = new THREE.Color(t.bas).multiplyScalar(1.1)), (m.roughness = 0.8));
      else if (/Shoes/.test(n)) ((m.color = new THREE.Color(t.chaus || "#1a1410")), (m.roughness = 0.25), (m.metalness = 0.1));
      else if (/Button/.test(n)) m.color = new THREE.Color("#c9a24a");
      else if (/Hair|Eyebrows/.test(n)) m.color = new THREE.Color(/Hair/.test(n) ? "#3a2618" : "#2a1a10");
      return m;
    })();
    o.material = corps.mats[k];
  });
  return construire(corps, obj, { H: 1.78 * scale, hat: t.hat || null, cou: null, acc: (t.acc || []).map(accessoire), hatY: 0.74 });
}
