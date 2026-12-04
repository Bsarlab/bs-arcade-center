// =====================================================================
// ZONE 67 — aliens réalistes animés (modèles Sketchfab CC-BY, squelette
// Mixamo). Remplace les personnages procéduraux en gardant la même
// interface : root, mode, look, walkAmt, phase, play(geste), update(dt)…
// =====================================================================
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SU from "three/addons/utils/SkeletonUtils.js";

export const AL = { pret: false };
const norm = (n) => n.replace(/_\d+$/, "").replace(/^mixamorig:?/, "");
const Y = new THREE.Vector3(0, 1, 0);
const tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion(), tq3 = new THREE.Quaternion(), tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lisse = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function retarget(clip, scene) {
  const noms = {};
  scene.traverse((o) => (noms[norm(o.name)] = o.name));
  const pistes = [];
  for (const t of clip.tracks) {
    const i = t.name.lastIndexOf("."), nd = t.name.slice(0, i), prop = t.name.slice(i + 1);
    if (prop !== "quaternion") continue;
    const n2 = noms[norm(nd)];
    if (!n2) continue;
    const c = t.clone();
    c.name = n2 + "." + prop;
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
  const L = new GLTFLoader();
  const [a, b] = await Promise.all(["alien_a", "alien_b"].map((n) => L.loadAsync(base + n + ".glb")));
  AL.corps = [preparer(a), preparer(b)];
  const marche = a.animations[0], repos = b.animations[0];
  for (const c of AL.corps) ((c.marche = retarget(marche, c.scene)), (c.repos = retarget(repos, c.scene)));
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
  const H = 1.62 * scale, k = H / corps.haut;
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
    if (hat && os.Head) {
      const top = os.HeadTop_End || os.Head;
      top.getWorldPosition(tv2);
      os.Head.getWorldPosition(tv3);
      const haut = tv2.distanceTo(tv3);
      const c = chapeau(hat);
      (c.position.set(0, (haut * 1.05) / 1, 0.0), c.scale.setScalar(clamp(haut * 3.2, 0.7, 1.6)), tete.add(c));
    }
    nuque.add(cou(outfit));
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
      mixer.update(dt);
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
