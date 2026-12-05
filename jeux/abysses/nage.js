// =========================================================
// ABYSSES — plongeur : animations de nage générées sur le
// squelette des personnages, et équipement de plongée modélisé
// (combinaison, bouteille, harnais, détendeur, masque, palmes,
// casques) qui se fixe sur les os.
// =========================================================
import * as THREE from "three";
import { patch, avecAux } from "./rendu.js?v=10";

const cle = (n) => n.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
function osDe(obj) { const o = {}; obj.traverse((b) => { const k = cle(b.name || ""); if (k && !(k in o)) o[k] = b; }); return o; }
const Y = new THREE.Vector3(0, 1, 0);
const doux = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------------- repère du personnage (pose de repos) ---------------- */
function repere(def) {
  if (def._rep) return def._rep;
  const sc = def.scene; sc.updateMatrixWorld(true);
  const B = osDe(sc), wp = (b) => b.getWorldPosition(new THREE.Vector3());
  const U = new THREE.Vector3(0, 1, 0);
  // les personnages regardent vers +Z (le jeu les tourne ensuite de 90°)
  const F = new THREE.Vector3(0, 0, 1);
  const S = new THREE.Vector3().crossVectors(U, F).normalize();
  if (wp(B.shoulderl).sub(wp(B.chest)).dot(S) < 0) S.negate();
  const sol = Math.min(wp(B.footl).y, wp(B.footr).y), H = wp(B.headend).y - sol;
  // visage mesuré sur le maillage de la tête (peau) : hauteur des yeux, avant du visage, largeur
  const hb = new THREE.Box3(); sc.traverse((o) => { if (o.isMesh && /head/i.test(o.name) && /skin/i.test(o.material.name || "")) hb.expandByObject(o); });
  if (hb.isEmpty()) hb.setFromCenterAndSize(wp(B.head).add(new THREE.Vector3(0, H * 0.06, 0)), new THREE.Vector3(H * 0.14, H * 0.16, H * 0.14));
  const visage = { yeux: hb.min.y + (hb.max.y - hb.min.y) * 0.56, bouche: hb.min.y + (hb.max.y - hb.min.y) * 0.24, avant: hb.max.z, larg: hb.max.x - hb.min.x, haut: hb.max.y - hb.min.y, cy: (hb.min.y + hb.max.y) / 2, cz: (hb.min.z + hb.max.z) / 2 };
  return (def._rep = { sc, B, wp, U, F, S, H, sol, visage });
}

/* ---------------- animations de nage ---------------- */
export function ajouterClipsNage(def) {
  if (def._clipsNage) return;
  const { sc, B, wp, U, F, S } = repere(def);
  const bind = []; sc.traverse((o) => bind.push([o, o.position.clone(), o.quaternion.clone()]));
  const reset = () => { for (const [o, p, q] of bind) { o.position.copy(p); o.quaternion.copy(q); } sc.updateMatrixWorld(true); };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), tv = new THREE.Vector3();
  const d = (u, f, s, c = 1) => new THREE.Vector3().addScaledVector(U, u).addScaledVector(F, f).addScaledVector(S, s * c).normalize();
  const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const axesPied = {}; for (const k of ["footl", "footr"]) { const q = B[k].getWorldQuaternion(new THREE.Quaternion()); axesPied[k] = F.clone().applyQuaternion(q.invert()).normalize(); }
  const viser = (b, dir, axe = Y) => {
    if (!b) return; b.updateWorldMatrix(true, false); b.getWorldQuaternion(qa);
    tv.copy(axe).applyQuaternion(qa).normalize(); qb.setFromUnitVectors(tv, dir).multiply(qa);
    b.parent.getWorldQuaternion(qa); b.quaternion.copy(qa.invert().multiply(qb)); b.updateMatrixWorld(true);
  };
  const jambe = (c, haut, bas, pied) => {
    const ul = c > 0 ? B.upperlegl : B.upperlegr, ll = c > 0 ? B.lowerlegl : B.lowerlegr, ft = c > 0 ? B.footl : B.footr, fin = c > 0 ? B.lowerleglend : B.lowerlegrend;
    viser(ul, haut); viser(ll, bas);
    const p = wp(fin); ft.parent.worldToLocal(p); ft.position.copy(p); ft.updateMatrixWorld(true); viser(ft, pied, axesPied[c > 0 ? "footl" : "footr"]);
  };
  const bras = (c, haut, bas) => {
    viser(c > 0 ? B.upperarml : B.upperarmr, haut); viser(c > 0 ? B.lowerarml : B.lowerarmr, bas); viser(c > 0 ? B.wristl : B.wristr, bas);
  };
  const suivis = ["abdomen", "torso", "chest", "neck", "head", "upperarml", "lowerarml", "wristl", "upperarmr", "lowerarmr", "wristr", "upperlegl", "lowerlegl", "upperlegr", "lowerlegr", "footl", "footr"].filter((k) => B[k]);
  const faire = (nom, periode, pose, n = 32) => {
    const tq = {}, tp = { footl: [], footr: [] }, times = [];
    for (const k of suivis) tq[k] = [];
    for (let i = 0; i <= n; i++) {
      reset(); pose((i % n) / n); times.push((i / n) * periode);
      for (const k of suivis) tq[k].push(...B[k].quaternion.toArray());
      tp.footl.push(...B.footl.position.toArray()); tp.footr.push(...B.footr.position.toArray());
    }
    reset();
    const tr = suivis.map((k) => new THREE.QuaternionKeyframeTrack(B[k].name + ".quaternion", times, tq[k]));
    tr.push(new THREE.VectorKeyframeTrack(B.footl.name + ".position", times, tp.footl), new THREE.VectorKeyframeTrack(B.footr.name + ".position", times, tp.footr));
    return new THREE.AnimationClip("CharacterArmature|" + nom, periode, tr);
  };
  const T = Math.PI * 2;
  // brasse : glisse bras tendus, écartement, ramené sous la poitrine, retour devant
  const P0 = [[1, 0.22, 0.14], [1, 0.18, 0.04]], P1 = [[0.55, 0.32, 0.95], [0.45, 0.5, 0.75]], P2 = [[0.05, 0.55, 0.85], [-0.25, 0.95, 0.12]], P3 = [[0.6, 0.75, 0.3], [0.85, 0.5, 0.12]];
  const brasse = (ph) => {
    const seg = [[0, 0.3, P0, P0], [0.3, 0.5, P0, P1], [0.5, 0.68, P1, P2], [0.68, 0.85, P2, P3], [0.85, 1.0001, P3, P0]].find(([a, b]) => ph >= a && ph < b);
    const k = doux(seg[0], seg[1], ph);
    return [mix(seg[2][0], seg[3][0], k), mix(seg[2][1], seg[3][1], k)];
  };
  // Nage : brasse des bras + battements de palmes alternés
  const nage = faire("Nage", 1.6, (ph) => {
    const t = ph * T;
    viser(B.chest, d(1, 0.05 * Math.sin(t * 2), 0));
    viser(B.neck, d(1, -0.35, 0)); viser(B.head, d(1, -0.75, 0));
    const [h, b] = brasse(ph);
    for (const c of [1, -1]) bras(c, d(h[0], h[1], h[2], c), d(b[0], b[1], b[2], c));
    for (const c of [1, -1]) {
      const a = Math.sin(t * 3 + (c > 0 ? 0 : Math.PI)), pl = Math.max(0, Math.sin(t * 3 + (c > 0 ? 0 : Math.PI) + 1.2));
      const haut = d(-1, 0.3 * a, 0.06, c), bas = d(-1, 0.3 * a - 0.32 * pl - 0.06, 0.04, c);
      jambe(c, haut, bas, d(-1, 0.3 * a - 0.2 * pl - 0.35, 0.02, c));
    }
  });
  // tourne un os autour d'un axe du monde (roulis du buste)
  const qr = new THREE.Quaternion();
  const tourner = (b, axe, ang) => { if (!b) return; b.updateWorldMatrix(true, false); b.getWorldQuaternion(qa); qr.setFromAxisAngle(axe, ang); qb.copy(qr).multiply(qa); b.parent.getWorldQuaternion(qa); b.quaternion.copy(qa.invert().multiply(qb)); b.updateMatrixWorld(true); };
  // courbe périodique lisse (Catmull-Rom) entre des poses clés [t, [brasHaut, avantBras]]
  const courbe = (K, ph) => {
    const n = K.length; let i = n - 1; for (let j = 0; j < n; j++) if (K[j][0] <= ph) i = j;
    const i0 = (i - 1 + n) % n, i2 = (i + 1) % n, i3 = (i + 2) % n, t1 = K[i][0], t2 = i2 === 0 ? 1 + K[0][0] : K[i2][0], u = (ph - t1) / (t2 - t1);
    const cr = (a, b, c, e) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (-a + 3 * b - 3 * c + e) * u * u * u);
    return K[i][1].map((v, k) => v.map((_, m) => cr(K[i0][1][k][m], K[i][1][k][m], K[i2][1][k][m], K[i3][1][k][m])));
  };
  // un cycle de bras : allonge devant, prise d'appui, traction sous le corps, poussée jusqu'à la hanche,
  // retour par le côté sous l'eau (jamais croisé devant la poitrine)
  const CRAWL = [
    [0.0, [[1, 0.14, 0.16], [1, 0.18, 0.1]]],
    [0.14, [[0.78, 0.58, 0.22], [0.25, 1, 0.14]]],
    [0.32, [[0.08, 1, 0.24], [-0.55, 0.85, 0.06]]],
    [0.48, [[-0.9, 0.32, 0.26], [-1, 0.12, 0.16]]],
    [0.64, [[-0.35, -0.12, 0.95], [0.15, 0.05, 1]]],
    [0.82, [[0.6, -0.02, 0.8], [0.95, 0.08, 0.38]]],
  ];
  // Palmes : nage dynamique, bras en alternance, roulis du buste, battements de palmes (6 par cycle)
  const palmes = faire("Palmes", 2.2, (ph) => {
    const t = ph * T, roul = Math.sin(t) * 0.24;
    viser(B.abdomen, d(1, 0.05 * Math.sin(t * 3), 0)); tourner(B.abdomen, U, -roul * 0.35);
    viser(B.chest, d(1, 0.04 * Math.sin(t * 3 + 0.6), 0)); tourner(B.chest, U, roul);
    viser(B.neck, d(1, -0.38, 0)); viser(B.head, d(1, -0.78, 0)); tourner(B.head, U, -roul * 0.6);
    for (const c of [1, -1]) { const [h, b] = courbe(CRAWL, (ph + (c > 0 ? 0 : 0.5)) % 1); bras(c, d(h[0], h[1], h[2], c), d(b[0], b[1], b[2], c)); }
    for (const c of [1, -1]) {
      const a = Math.sin(t * 3 + (c > 0 ? 0 : Math.PI)), pl = Math.max(0, Math.sin(t * 3 + (c > 0 ? 0 : Math.PI) + 1.3));
      const haut = d(-1, 0.36 * a, 0.07, c), bas = d(-1, 0.36 * a - 0.42 * pl - 0.05, 0.05, c);
      jambe(c, haut, bas, d(-1, 0.36 * a - 0.26 * pl - 0.4, 0.02, c));
    }
  });
  // Flotte : sur place, godille des mains, ciseaux lents
  const flotte = faire("Flotte", 2.6, (ph) => {
    const t = ph * T;
    viser(B.chest, d(1, 0.08, 0)); viser(B.head, d(1, -0.15, 0.05 * Math.sin(t)));
    for (const c of [1, -1]) { const g = Math.sin(t * 2 + (c > 0 ? 0 : 0.6)); bras(c, d(-0.5, 0.35, 0.8, c), d(-0.1 + 0.1 * g, 0.9, 0.3 + 0.3 * g, c)); }
    for (const c of [1, -1]) {
      const a = Math.sin(t + (c > 0 ? 0 : Math.PI)), pl = Math.max(0, Math.sin(t + (c > 0 ? 0 : Math.PI) + 1));
      const haut = d(-1, 0.22 * a + 0.05, 0.09, c), bas = d(-1, 0.22 * a - 0.3 - 0.12 * pl, 0.05, c);
      jambe(c, haut, bas, d(-1, 0.22 * a - 0.55, 0.02, c));
    }
  });
  def.anims.push(nage, palmes, flotte);
  def._clipsNage = true;
}

/* ---------------- équipement de plongée ---------------- */
const MATS = {};
const M = (k, o) => MATS[k] || (MATS[k] = patch(new THREE.MeshPhysicalMaterial(o), { cle: "equip" }));
const G = (g) => avecAux(g);
const NIV = [
  { suit: 0x14191d, accent: 0x1fd3e6, bouteille: 0xf2c12e, palme: 0x13c6d8, cagoule: false },
  { suit: 0x111417, accent: 0xff6a1a, bouteille: 0xe8e8e8, palme: 0xff6a1a, cagoule: true },
  { suit: 0x2a2f33, accent: 0xc8862e, bouteille: 0xb87333, palme: 0x2a2f33, cagoule: true, casque: "cuivre" },
  { suit: 0x0c0f13, accent: 0x5ff7ff, bouteille: 0x1a1f26, palme: 0x0c0f13, cagoule: true, casque: "exo" },
];

// construit les pièces dans le repère du modèle (debout, F devant, S à gauche)
function construirePieces(def, niv) {
  const R = repere(def), { B, wp, U, F, S, H } = R, N = NIV[niv];
  const tete = wp(B.head), haut = wp(B.headend); let hh = haut.distanceTo(tete); const poitrine = wp(B.chest), bassin = wp(B.hips);
  const base = (x) => new THREE.Matrix4().makeBasis(S, U, F).setPosition(x); // x→gauche, y→haut, z→devant
  const pieces = { chest: [], head: [], footl: [], footr: [], upperarml: [], upperarmr: [], hips: [] };
  const metal = M("chrome", { color: 0xdfe6ea, metalness: 1, roughness: 0.18 });
  const noir = M("caoutchouc", { color: 0x0b0d0f, roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color(0x334455) });
  const peint = M("bouteille" + niv, { color: N.bouteille, metalness: niv === 2 ? 0.95 : 0.15, roughness: niv === 2 ? 0.28 : 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const accent = M("accent" + niv, { color: N.accent, roughness: 0.4, clearcoat: 0.6, emissive: niv === 3 ? N.accent : 0, emissiveIntensity: niv === 3 ? 0.6 : 0 });
  const verre = M("verreMasque", { color: 0xbfefff, roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.32, clearcoat: 1, envMapIntensity: 2 });
  const ajout = (os, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, ombre = true) => {
    const m = new THREE.Mesh(G(geo), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = ombre; pieces[os].push(m); return m;
  };
  // --- bouteille, robinetterie et harnais (dans le dos) ---
  {
    const L = H * 0.31, r = H * 0.058, prof = [[0, 0], [r * 0.6, 0], [r * 0.95, r * 0.08], [r, r * 0.35], [r, L - r * 0.9], [r * 0.9, L - r * 0.45], [r * 0.6, L - r * 0.12], [r * 0.28, L], [0, L]].map(([a, b]) => new THREE.Vector2(a, b));
    const cx = 0, cy = poitrine.y - R.sol - H * 0.235, cz = -H * 0.115;
    const g = new THREE.Group(); g.position.set(cx, cy, cz);
    const corps = new THREE.Mesh(G(new THREE.LatheGeometry(prof, 32)), peint); corps.castShadow = true; g.add(corps);
    for (const y of [L * 0.18, L * 0.62]) { const s = new THREE.Mesh(G(new THREE.CylinderGeometry(r * 1.04, r * 1.04, H * 0.022, 32, 1, true)), noir); s.position.y = y; g.add(s); const bc = new THREE.Mesh(G(new THREE.BoxGeometry(r * 0.5, H * 0.03, r * 0.3)), metal); bc.position.set(0, y, r * 1.05); g.add(bc); }
    const col = new THREE.Mesh(G(new THREE.CylinderGeometry(r * 0.22, r * 0.26, H * 0.035, 16)), metal); col.position.y = L + H * 0.015; g.add(col);
    const rob = new THREE.Mesh(G(new THREE.CylinderGeometry(r * 0.2, r * 0.2, r * 1.1, 16)), metal); rob.rotation.z = Math.PI / 2; rob.position.y = L + H * 0.03; g.add(rob);
    for (const sx of [-1, 1]) { const v = new THREE.Mesh(G(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.12, 20)), noir); v.rotation.z = Math.PI / 2; v.position.set(sx * r * 0.62, L + H * 0.03, 0); g.add(v); }
    const etage = new THREE.Mesh(G(new THREE.CylinderGeometry(r * 0.26, r * 0.26, r * 0.55, 16)), metal); etage.position.set(-r * 0.35, L + H * 0.06, r * 0.1); g.add(etage);
    if (niv === 3) for (const y of [L * 0.3, L * 0.45, L * 0.75]) { const l = new THREE.Mesh(G(new THREE.TorusGeometry(r * 1.01, r * 0.035, 6, 32)), accent); l.rotation.x = Math.PI / 2; l.position.y = y; g.add(l); }
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    pieces.chest.push(g);
    // flexible du détendeur : du premier étage à la bouche, par-dessus l'épaule droite
    const bouche = new THREE.Vector3(0, R.visage.bouche - R.sol, R.visage.avant - R.visage.larg * 0.08);
    const pts = [new THREE.Vector3(-r * 0.35, cy + L + H * 0.06, cz + r * 0.1), new THREE.Vector3(-H * 0.07, cy + L + H * 0.1, cz + H * 0.02), new THREE.Vector3(-H * 0.075, tete.y - R.sol - hh * 0.05, H * 0.02), new THREE.Vector3(-R.visage.larg * 0.48, bouche.y - R.visage.larg * 0.12, bouche.z - R.visage.larg * 0.18), bouche.clone().add(new THREE.Vector3(-R.visage.larg * 0.14, -R.visage.larg * 0.03, -R.visage.larg * 0.02))];
    const tuyau = new THREE.Mesh(G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, H * 0.0085, 8)), noir); tuyau.castShadow = true; pieces.chest.push(tuyau);
    // harnais : bretelles, sangle ventrale, plaque
    const yC = poitrine.y - R.sol, ep = H * 0.085, larg = H * 0.075;
    for (const sx of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * larg * 0.5, cy + L * 0.2, cz + r * 0.7), new THREE.Vector3(sx * larg * 0.75, yC + H * 0.06, -ep * 0.85), new THREE.Vector3(sx * larg * 0.85, yC + H * 0.085, 0), new THREE.Vector3(sx * larg * 0.75, yC + H * 0.03, ep * 0.95), new THREE.Vector3(sx * larg * 0.55, yC - H * 0.12, ep * 1.05)]);
      const b = new THREE.Mesh(G(new THREE.TubeGeometry(c, 30, H * 0.012, 6)), noir); b.scale.set(1, 1, 1); pieces.chest.push(b);
      const anneau = new THREE.Mesh(G(new THREE.TorusGeometry(H * 0.012, H * 0.003, 6, 16)), metal); anneau.position.set(sx * larg * 0.72, yC + H * 0.02, ep * 1.0); pieces.chest.push(anneau);
    }
    const plaque = new THREE.Mesh(G(new THREE.BoxGeometry(H * 0.13, H * 0.24, H * 0.012)), noir); plaque.position.set(0, cy + L * 0.45, cz + r * 1.02); pieces.chest.push(plaque);
    // ceinture de lest au bassin
    const yB = bassin.y - R.sol + H * 0.01;
    const ceint = new THREE.Mesh(G(new THREE.TorusGeometry(1, 0.11, 8, 40)), noir); ceint.rotation.x = Math.PI / 2; ceint.scale.set(H * 0.105, H * 0.08, H * 0.1); ceint.position.set(0, yB, 0); pieces.hips.push(ceint);
    const boucle = new THREE.Mesh(G(new THREE.BoxGeometry(H * 0.045, H * 0.03, H * 0.012)), metal); boucle.position.set(0, yB, H * 0.083); pieces.hips.push(boucle);
    for (const a of [0.9, 2.2, -0.9, -2.2]) { const l = new THREE.Mesh(G(new THREE.BoxGeometry(H * 0.03, H * 0.028, H * 0.022)), M("plomb", { color: 0x555b60, metalness: 0.6, roughness: 0.55 })); l.position.set(Math.sin(a) * H * 0.105, yB, Math.cos(a) * H * 0.085); l.rotation.y = a; pieces.hips.push(l); }
  }
  // --- tête : masque + embout, ou casque ---
  {
    const VI = R.visage, yE = VI.yeux - R.sol, zF = VI.avant + hh * 0.02, hhm = VI.larg / 0.75;
    if (!N.casque) {
      const sh = new THREE.Shape(), w = VI.larg * 0.36, h = VI.larg * 0.2, rr = VI.larg * 0.085;
      sh.moveTo(-w + rr, -h); sh.lineTo(-hh * 0.06, -h); sh.quadraticCurveTo(0, -h + hh * 0.08, hh * 0.06, -h); sh.lineTo(w - rr, -h); sh.quadraticCurveTo(w, -h, w, -h + rr); sh.lineTo(w, h - rr); sh.quadraticCurveTo(w, h, w - rr, h); sh.lineTo(-w + rr, h); sh.quadraticCurveTo(-w, h, -w, h - rr); sh.lineTo(-w, -h + rr); sh.quadraticCurveTo(-w, -h, -w + rr, -h);
      const trou = new THREE.Path(); const wi = w * 0.84, hi = h * 0.78, ri = rr * 0.8;
      trou.moveTo(-wi + ri, -hi); trou.lineTo(wi - ri, -hi); trou.quadraticCurveTo(wi, -hi, wi, -hi + ri); trou.lineTo(wi, hi - ri); trou.quadraticCurveTo(wi, hi, wi - ri, hi); trou.lineTo(-wi + ri, hi); trou.quadraticCurveTo(-wi, hi, -wi, hi - ri); trou.lineTo(-wi, -hi + ri); trou.quadraticCurveTo(-wi, -hi, -wi + ri, -hi);
      sh.holes.push(trou);
      const cadre = new THREE.ExtrudeGeometry(sh, { depth: hh * 0.07, bevelEnabled: true, bevelThickness: hh * 0.025, bevelSize: hh * 0.02, bevelSegments: 3, curveSegments: 10 });
      const jupe = new THREE.Mesh(G(cadre), M("silicone" + niv, { color: niv === 1 ? 0x101214 : 0x16232a, roughness: 0.5, clearcoat: 0.3, transparent: niv !== 1, opacity: niv === 1 ? 1 : 0.92 }));
      const e = VI.larg;
      jupe.scale.z = 1.2; jupe.position.set(0, yE, zF - e * 0.11); pieces.head.push(jupe);
      const vitre = new THREE.Mesh(G(new THREE.PlaneGeometry(wi * 2, hi * 2)), verre); vitre.position.set(0, yE, zF + e * 0.035); pieces.head.push(vitre);
      const liseré = new THREE.Mesh(G(new THREE.TorusGeometry(1, 0.06, 6, 40)), accent); liseré.scale.set(w * 0.98, h * 1.02, e * 0.2); liseré.position.set(0, yE, zF + e * 0.04); pieces.head.push(liseré);
      const sangle = new THREE.Mesh(G(new THREE.TorusGeometry(1, 0.045, 6, 48)), noir); sangle.rotation.x = Math.PI / 2 - 0.12; sangle.scale.set(e * 0.53, (zF - VI.cz) * 1.02, 1); sangle.position.set(0, yE + e * 0.01, VI.cz - e * 0.02); pieces.head.push(sangle);
      const yB = VI.bouche - R.sol;
      const embout = new THREE.Mesh(G(new THREE.CylinderGeometry(e * 0.075, e * 0.09, e * 0.13, 16)), noir); embout.rotation.x = Math.PI / 2; embout.position.set(0, yB, zF - e * 0.06); embout.name = "bouche"; pieces.head.push(embout);
      const purge = new THREE.Mesh(G(new THREE.CylinderGeometry(e * 0.065, e * 0.065, e * 0.04, 18)), accent); purge.rotation.x = Math.PI / 2; purge.position.set(0, yB, zF + e * 0.02); pieces.head.push(purge);
      const valve = new THREE.Mesh(G(new THREE.BoxGeometry(e * 0.16, e * 0.05, e * 0.06)), noir); valve.position.set(0, yB - e * 0.08, zF - e * 0.02); pieces.head.push(valve);
    }
    const n0 = pieces.head.length;
    if (!N.casque) {} else if (N.casque === "cuivre") {
      const cuivre = M("cuivre", { color: 0xc07a3a, metalness: 1, roughness: 0.3, clearcoat: 0.6 }), laiton = M("laiton", { color: 0xd9a441, metalness: 1, roughness: 0.25 });
      const yC = R.visage.cy - R.sol; hh = Math.max(R.visage.haut, R.visage.larg) * 0.82;
      const dome = new THREE.Mesh(G(new THREE.SphereGeometry(hh * 0.78, 40, 28)), cuivre); dome.position.set(0, yC, R.visage.cz); pieces.head.push(dome);
      const col = new THREE.Mesh(G(new THREE.CylinderGeometry(hh * 0.62, hh * 0.8, hh * 0.3, 32)), laiton); col.position.set(0, yC - hh * 0.75, R.visage.cz); pieces.head.push(col);
      for (const [rx, ry, s] of [[0, 0, 1], [0, Math.PI / 2, 0.7], [0, -Math.PI / 2, 0.7], [-0.9, 0, 0.55]]) {
        const p = new THREE.Group(); p.rotation.set(rx, ry, 0);
        const bague = new THREE.Mesh(G(new THREE.TorusGeometry(hh * 0.3 * s, hh * 0.06 * s, 12, 36)), laiton); bague.position.z = hh * 0.74; p.add(bague);
        const vit = new THREE.Mesh(G(new THREE.CircleGeometry(hh * 0.3 * s, 32)), verre); vit.position.z = hh * 0.76; p.add(vit);
        if (s === 1) for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(G(new THREE.BoxGeometry(hh * 0.03, hh * 0.62, hh * 0.03)), laiton); b.position.z = hh * 0.82; b.rotation.z = (i * Math.PI) / 4; p.add(b); }
        for (let i = 0; i < 8; i++) { const v = new THREE.Mesh(G(new THREE.SphereGeometry(hh * 0.035 * s, 8, 6)), laiton); const a = (i / 8) * Math.PI * 2; v.position.set(Math.cos(a) * hh * 0.4 * s, Math.sin(a) * hh * 0.4 * s, hh * 0.72); p.add(v); }
        p.position.set(0, yC, R.visage.cz); pieces.head.push(p);
      }
      const embout = new THREE.Object3D(); embout.position.set(0, yC + hh * 0.75, R.visage.cz); embout.name = "bouche"; pieces.head.push(embout);
    } else {
      const coque = M("exoCoque", { color: 0x1a2028, metalness: 0.7, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
      const yC = R.visage.cy - R.sol; hh = Math.max(R.visage.haut, R.visage.larg) * 0.82;
      const casque = new THREE.Mesh(G(new THREE.SphereGeometry(hh * 0.74, 40, 28)), coque); casque.scale.set(1, 1.08, 1.05); casque.position.set(0, yC, R.visage.cz); pieces.head.push(casque);
      const visiere = new THREE.Mesh(G(new THREE.SphereGeometry(hh * 0.76, 40, 16, -1.1, 2.2, 1.15, 0.75)), M("visiereExo", { color: 0x04121a, emissive: 0x2fd8ff, emissiveIntensity: 0.28, roughness: 0.04, metalness: 0.7, clearcoat: 1 })); visiere.rotation.y = Math.PI / 2; visiere.scale.set(1, 1.08, 1.05); visiere.position.set(0, yC, R.visage.cz + hh * 0.02); pieces.head.push(visiere);
      const crete = new THREE.Mesh(G(new THREE.BoxGeometry(hh * 0.12, hh * 0.1, hh * 1.2)), accent); crete.position.set(0, yC + hh * 0.78, R.visage.cz); pieces.head.push(crete);
      const col = new THREE.Mesh(G(new THREE.CylinderGeometry(hh * 0.6, hh * 0.85, hh * 0.28, 32)), coque); col.position.set(0, yC - hh * 0.78, R.visage.cz); pieces.head.push(col);
      const embout = new THREE.Object3D(); embout.position.set(0, yC + hh * 0.75, R.visage.cz); embout.name = "bouche"; pieces.head.push(embout);
      for (const c of [1, -1]) {
        const ep = new THREE.Mesh(G(new THREE.SphereGeometry(H * 0.055, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)), coque); ep.scale.set(1.15, 0.75, 1.15);
        const sh = wp(c > 0 ? B.upperarml : B.upperarmr); ep.position.set(c * Math.abs(sh.clone().sub(new THREE.Vector3(0, sh.y, 0)).dot(S)) * 1.05, sh.y - R.sol + H * 0.01, 0); pieces[c > 0 ? "upperarml" : "upperarmr"].push(ep);
        const l = new THREE.Mesh(G(new THREE.BoxGeometry(H * 0.012, H * 0.02, H * 0.05)), accent); l.position.set(c * Math.abs(sh.clone().sub(new THREE.Vector3(0, sh.y, 0)).dot(S)) * 1.05, sh.y - R.sol + H * 0.045, 0); pieces[c > 0 ? "upperarml" : "upperarmr"].push(l);
      }
      const plastron = new THREE.Mesh(G(new THREE.SphereGeometry(H * 0.1, 32, 16, -1.1, 2.2, 0.75, 0.9)), coque); plastron.rotation.y = Math.PI / 2; plastron.scale.set(1, 1.1, 0.8); plastron.position.set(0, poitrine.y - R.sol - H * 0.02, -H * 0.01); pieces.chest.push(plastron);
      const coeur = new THREE.Mesh(G(new THREE.CircleGeometry(H * 0.016, 24)), accent); coeur.position.set(0, poitrine.y - R.sol - H * 0.005, H * 0.082); pieces.chest.push(coeur);
    }
  }
  if (N.casque) { const c = new THREE.Vector3(0, R.visage.cy - R.sol, R.visage.cz); for (const p of pieces.head) { p.position.sub(c).multiplyScalar(0.92).add(c); p.scale.multiplyScalar(0.92); } }
  // --- palmes ---
  for (const c of [1, -1]) {
    const ft = wp(c > 0 ? B.footl : B.footr), sh = new THREE.Shape(), Lp = H * 0.3, w0 = H * 0.05, w1 = H * 0.085;
    sh.moveTo(-w0, 0); sh.bezierCurveTo(-w0 * 1.05, Lp * 0.35, -w1, Lp * 0.75, -w1, Lp); sh.quadraticCurveTo(-w1 * 0.35, Lp * 0.94, 0, Lp * 0.9); sh.quadraticCurveTo(w1 * 0.35, Lp * 0.94, w1, Lp); sh.bezierCurveTo(w1, Lp * 0.75, w0 * 1.05, Lp * 0.35, w0, 0); sh.lineTo(-w0, 0);
    const lame = new THREE.ExtrudeGeometry(sh, { depth: H * 0.006, bevelEnabled: true, bevelThickness: H * 0.003, bevelSize: H * 0.003, bevelSegments: 2, curveSegments: 16 });
    lame.rotateX(Math.PI / 2);
    const g = new THREE.Group();
    const m = new THREE.Mesh(G(lame), M("palme" + niv, { color: N.palme, roughness: 0.45, clearcoat: 0.6, transparent: niv === 0, opacity: niv === 0 ? 0.9 : 1, side: THREE.DoubleSide })); m.position.z = H * 0.06; m.castShadow = true; g.add(m);
    for (const sx of [-1, 1]) { const rail = new THREE.Mesh(G(new THREE.BoxGeometry(H * 0.008, H * 0.014, Lp * 0.85)), noir); rail.position.set(sx * w0 * 1.05, H * 0.006, H * 0.06 + Lp * 0.42); rail.rotation.y = -sx * 0.06; g.add(rail); }
    const chausson = new THREE.Mesh(G(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)), noir); chausson.scale.set(w0 * 1.05, H * 0.045, H * 0.085); chausson.position.set(0, 0, H * 0.045); g.add(chausson);
    g.position.set(ft.dot(S) * (c > 0 ? 1 : 1), 0.004 * H, ft.dot(F) - H * 0.02);
    pieces[c > 0 ? "footl" : "footr"].push(g);
  }
  return { pieces, base, N };
}

// fixe les pièces sur les os d'une instance ; renvoie un contrôleur
export function equiper(inst, def) {
  const R = repere(def), obj = inst.obj, Bi = osDe(obj);
  const invBind = {}; for (const k of ["chest", "head", "footl", "footr", "upperarml", "upperarmr", "hips"]) { R.B[k].updateMatrixWorld(true); invBind[k] = R.B[k].matrixWorld.clone().invert(); }
  const modele = new THREE.Matrix4().makeBasis(R.S, R.U, R.F).setPosition(0, R.sol, 0);
  // combinaison : chaque morceau de vêtement (et les mains, en gants) reçoit sa propre matière néoprène
  const habits = []; obj.traverse((o) => {
    if (!o.isMesh || o.userData.equip || Array.isArray(o.material)) return;
    const tete = /head/i.test(o.name), n = o.material.name;
    if (tete && !/hair/i.test(n)) return;
    const neo = patch(new THREE.MeshPhysicalMaterial({ color: o.material.color.clone(), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.5, sheenColor: new THREE.Color(0x2a3a44) }), { cle: "neoprene" });
    habits.push({ o, orig: o.material, neo, c0: o.material.color.clone(), cheveux: /hair/i.test(n), detail: /gold|grey/i.test(n) });
  });
  let niveauCourant = -1, groupes = [], bouche = null;
  const cache = {};
  const vider = () => { for (const g of groupes) g.parent && g.parent.remove(g); groupes = []; bouche = null; };
  const construire = (niv) => {
    vider(); niveauCourant = niv;
    if (cache[niv]) { groupes = cache[niv].groupes.slice(); bouche = cache[niv].bouche; for (const g of groupes) Bi[g.userData.os].add(g); return; }
    const { pieces } = construirePieces(def, niv);
    for (const [k, l] of Object.entries(pieces)) {
      if (!l.length || !Bi[k]) continue;
      const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(invBind[k]).multiply(modele); h.userData.equip = true; h.userData.os = k;
      for (const p of l) { p.userData.s0 = p.scale.clone(); h.add(p); p.traverse((o) => { o.userData.equip = true; if (o.name === "bouche") bouche = o; o.frustumCulled = false; }); }
      Bi[k].add(h); groupes.push(h);
    }
    cache[niv] = { groupes: groupes.slice(), bouche };
  };
  const suit = new THREE.Color();
  return {
    // k : 0 = en tenue de bord, 1 = tout l'équipement (révélé pièce par pièce)
    regler(niv, k) {
      if (k <= 0) { if (groupes.length) vider(); niveauCourant = -1; for (const h of habits) { h.o.material = h.orig; h.o.visible = true; } return; }
      if (niv !== niveauCourant) construire(niv);
      const N = NIV[niv], kc = doux(0, 0.3, k);
      for (const h of habits) {
        if (h.cheveux) h.o.visible = !(N.casque && k > 0.8);
        if (h.cheveux && !N.cagoule) { h.o.material = h.orig; continue; }
        h.o.material = h.neo; h.neo.color.copy(h.c0).lerp(suit.set(h.detail ? N.accent : N.suit), kc);
      }
      const seuils = { chest: [0.3, 0.55], hips: [0.3, 0.5], footl: [0.55, 0.72], footr: [0.6, 0.78], upperarml: [0.5, 0.7], upperarmr: [0.5, 0.7], head: [0.78, 0.98] };
      for (const g of groupes) { const k0 = seuils[g.userData.os] || [0, 0.01]; const s = doux(k0[0], k0[1], k); g.visible = s > 0.01; for (const p of g.children) p.scale.copy(p.userData.s0).multiplyScalar(0.6 + 0.4 * s); }
    },
    get bouche() { return bouche; },
    get niveau() { return niveauCourant; },
  };
}
// niveau de tenue selon l'inventaire
export const niveauTenue = (inv) => (inv.exo ? 3 : inv.scaphandre ? 2 : inv.combinaison ? 1 : 0);
