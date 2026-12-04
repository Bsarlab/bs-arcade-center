// ZONE 67 — textures réalistes (Poly Haven, CC0) et mobilier
import * as THREE from "three";
const cache = {}, L = new THREE.TextureLoader();
export function tex(nom, rep = [1, 1], srgb = !0) {
  const k = nom + rep.join("x");
  if (cache[k]) return cache[k];
  const t = L.load("zone67/textures/" + nom + ".jpg");
  ((t.wrapS = t.wrapT = THREE.RepeatWrapping), t.repeat.set(rep[0], rep[1]), (t.anisotropy = 8), (t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace));
  return (cache[k] = t);
}
// bandeaux LED des murs : noir, filets néon rose et cyan, fentes lumineuses
export function ledMur() {
  const c = document.createElement("canvas");
  ((c.width = 512), (c.height = 512));
  const g = c.getContext("2d");
  ((g.fillStyle = "#000"), g.fillRect(0, 0, 512, 512));
  const ligne = (y, h, col, blur) => { ((g.shadowColor = col), (g.shadowBlur = blur), (g.fillStyle = col), g.fillRect(0, y, 512, h)); };
  (ligne(282, 5, "#ff3d9a", 14), ligne(20, 3, "#33e6ff", 10), ligne(500, 6, "#ff3d9a", 16));
  g.shadowBlur = 0;
  for (let x = 32; x < 512; x += 128) { const gr = g.createLinearGradient(0, 40, 0, 270); (gr.addColorStop(0, "rgba(255,180,255,0)"), gr.addColorStop(0.5, "rgba(255,120,220,.55)"), gr.addColorStop(1, "rgba(255,180,255,0)"), (g.fillStyle = gr), g.fillRect(x, 40, 3, 230)); }
  const t = new THREE.CanvasTexture(c);
  ((t.wrapS = THREE.RepeatWrapping), (t.colorSpace = THREE.SRGBColorSpace));
  return t;
}
// ---------- mobilier réaliste (Poly Haven CC0) et jetons (Sketchfab CC-BY) ----------
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export const MEUBLES = { pret: !1 };
const LISTE = ["bar_chair_round_01", "modern_arm_chair_01", "mid_century_lounge_chair", "sofa_03", "modern_coffee_table_01", "potted_plant_04", "wine_bottles_01", "modern_ceiling_lamp_01"];
export async function chargerMeubles() {
  const L2 = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(LISTE.map(async (n) => {
    try {
      const g = await L2.loadAsync("zone67/modeles/" + n + ".glb", (e) => window.__zProg && window.__zProg(n, e));
      g.scene.traverse((o) => { if (o.isMesh) ((o.castShadow = !0), (o.receiveShadow = !0)); });
      g.scene.updateMatrixWorld(!0);
      const b = new THREE.Box3().setFromObject(g.scene);
      MEUBLES[n] = { scene: g.scene, box: b, taille: b.getSize(new THREE.Vector3()) };
    } catch (e) { console.warn("meuble", n, e); }
  }));
  MEUBLES.pret = !0;
}
// copie posée au sol, mise à l'échelle sur une dimension ("y" = hauteur)
export function meuble(n, dim = "y", val = 1) {
  const m = MEUBLES[n];
  if (!m) return null;
  const o = m.scene.clone(!0), k = val / m.taille[dim], g = new THREE.Group();
  (o.scale.setScalar(k), o.position.set(-((m.box.min.x + m.box.max.x) / 2) * k, -m.box.min.y * k, -((m.box.min.z + m.box.max.z) / 2) * k), g.add(o));
  return g;
}
