// =========================================================
// ABYSSES — vie de l'eau : remous à la surface, gouttes et
// embruns, poissons qui sautent, nuages de sable soulevés.
// Tout tourne sur la carte graphique, avec des réserves fixes
// (aucune allocation pendant le jeu).
// =========================================================
import * as THREE from "three";
import { U, patch, avecAux } from "./rendu.js?v=10";

/* ---------------- remous (lus par le shader de l'océan) ---------------- */
export const NB_ONDES = 16;
export const uOndes = { value: Array.from({ length: NB_ONDES }, () => new THREE.Vector4(0, 0, -100, 0)) };
let iOnde = 0;
// x, z : centre ; force : 0.1 (bulle) … 3 (sous-marin qui plonge)
export function onde(x, z, force = 1) { uOndes.value[iOnde++ % NB_ONDES].set(x, z, U.uTemps.value, force); }

export const GLSL_ONDES = `
uniform vec4 uOndes[${NB_ONDES}];
// renvoie la hauteur, la pente (g) et l'écume des remous au point p
float remous(vec2 p, out vec2 g, out float ecume){
  float h = 0.; g = vec2(0.); ecume = 0.;
  for (int i = 0; i < ${NB_ONDES}; i++) {
    vec4 o = uOndes[i]; float age = uTemps - o.z;
    if (age < 0. || age > 7. || o.w <= 0.) continue;
    vec2 d = p - o.xy; float r = length(d) + 1e-3, front = age * (2.2 + o.w * .5);
    float q = (r - front) / (1.1 + age * .35), bande = exp(-q * q), att = exp(-age * .55) * o.w / (1. + r * .12);
    float ph = (r - front) * 3.2, w = bande * att;
    h += w * cos(ph) * .22; g += d / r * (-w * sin(ph) * .7);
    ecume += w * smoothstep(.3, 1., cos(ph)) * .55 + exp(-r * r * .35) * exp(-age * 1.1) * o.w * .5;
  }
  return h;
}`;

/* ---------------- gouttes, embruns (au-dessus de l'eau) et sable (au fond) ---------------- */
function systeme(scene, max, frag, opts = {}) {
  const g = new THREE.BufferGeometry();
  const a = { p0: new Float32Array(max * 3), v: new Float32Array(max * 3), t: new Float32Array(max * 4) }; // t : départ, durée, taille, type
  g.setAttribute("position", new THREE.BufferAttribute(a.p0, 3));
  g.setAttribute("aV", new THREE.BufferAttribute(a.v, 3));
  g.setAttribute("aT", new THREE.BufferAttribute(a.t, 4));
  for (let i = 0; i < max; i++) a.t[i * 4] = -100;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: opts.blending ?? THREE.NormalBlending,
    uniforms: { uTemps: U.uTemps, uCam: U.uCam, uPx: { value: 800 }, uG: { value: opts.g ?? 0 }, uInsB: U.uInsB, uSolCol: U.uSolCol, uAir: U.uAir },
    vertexShader: `uniform float uTemps, uPx, uG; attribute vec3 aV; attribute vec4 aT; varying float vK; varying float vType; varying float vD;
      void main(){
        float age = uTemps - aT.x; vType = aT.w;
        if (age < 0. || age > aT.y) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vK = age / aT.y;
        vec3 p = position + aV * age${opts.frein ? " * (1. - min(age, 2.) * .22)" : ""} + vec3(0., -.5 * uG * age * age, 0.);
        ${opts.sousSurface ? "if (p.y < -.05 && age > .05) { gl_Position = vec4(2.); gl_PointSize = 0.; return; }" : ""}
        vec4 mv = modelViewMatrix * vec4(p, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * aT.z * ${opts.grossit ? "(1. + vK * 2.2)" : "(1. - vK * .4)"} / max(.5, -mv.z);
      }`,
    fragmentShader: `uniform vec3 uInsB, uSolCol; uniform float uAir; varying float vK; varying float vType; varying float vD; ${frag}`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = opts.ordre ?? 6; scene.add(pts);
  let i0 = 0;
  return {
    pts,
    emettre(p, v, duree, taille, type = 0) {
      const i = i0++ % max;
      a.p0[i * 3] = p[0]; a.p0[i * 3 + 1] = p[1]; a.p0[i * 3 + 2] = p[2];
      a.v[i * 3] = v[0]; a.v[i * 3 + 1] = v[1]; a.v[i * 3 + 2] = v[2];
      a.t[i * 4] = U.uTemps.value; a.t[i * 4 + 1] = duree; a.t[i * 4 + 2] = taille; a.t[i * 4 + 3] = type;
      g.attributes.position.needsUpdate = g.attributes.aV.needsUpdate = g.attributes.aT.needsUpdate = true;
    },
    taillePx(px) { m.uniforms.uPx.value = px; },
  };
}

export function creerEau(scene) {
  // gouttes : petites perles brillantes, et embruns : voile blanc doux
  const gouttes = systeme(scene, 900, `void main(){ vec2 c = gl_PointCoord - .5; float d = length(c);
      if (vType < .5) { float a = smoothstep(.5, .3, d); float reflet = smoothstep(.22, .0, length(c - vec2(-.12, -.14)));
        vec3 col = mix(vec3(.35, .6, .72), vec3(1.), reflet) * (.6 + .4 * uSolCol.x / 2.5) * (.75 + .25 * smoothstep(.5, .25, d));
        gl_FragColor = vec4(col, a * (1. - vK * vK) * .95); }
      else { float a = smoothstep(.5, .0, d) * (1. - vK) * .42; gl_FragColor = vec4(vec3(.92, .97, 1.), a); } }`, { g: 13, sousSurface: true, ordre: 7 });
  // sable soulevé au fond : nuages qui gonflent et retombent doucement
  const sable = systeme(scene, 260, `void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * sin(min(vK * 3.1416 * 1.4, 3.1416)) * .38;
      vec3 c = mix(vec3(.42, .38, .3), uInsB * 1.4, clamp(vD / 22., 0., .85)); gl_FragColor = vec4(c, a * (1. - smoothstep(10., 26., vD))); }`, { g: -0.05, grossit: true, frein: true, ordre: 3 });

  const ALEA = () => Math.random() - 0.5;
  // éclaboussure : couronne de gouttes + voile d'embruns + remous
  function eclabousser(p, force = 1, dir = null) {
    const n = Math.round(10 + force * 26);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 1.4, up = (2.2 + Math.random() * 3.8) * Math.sqrt(force);
      const v = [Math.cos(a) * r * (0.8 + force * 0.5), up, Math.sin(a) * r * (0.8 + force * 0.5)];
      if (dir) { v[0] += dir[0] * 0.6; v[2] += dir[2] * 0.6; }
      gouttes.emettre([p[0] + ALEA() * 0.5 * force, 0.05, p[2] + ALEA() * 0.5 * force], v, 0.6 + Math.random() * 0.9, 0.16 + Math.random() * 0.16, 0);
    }
    for (let i = 0; i < 3 + force * 5; i++) gouttes.emettre([p[0] + ALEA() * force, 0.15, p[2] + ALEA() * force], [ALEA() * 1.4, 0.6 + Math.random() * 1.2 * force, ALEA() * 1.4], 0.9 + Math.random() * 0.8, 1.1 + force * 0.9, 1);
    onde(p[0], p[2], 0.6 + force * 0.9);
  }
  // embrun d'étrave : quelques gouttes projetées vers l'avant et les côtés
  function embrun(p, dir, vit) {
    for (let i = 0; i < 3; i++) { const s = Math.random() < 0.5 ? -1 : 1; gouttes.emettre([p[0], 0.08, p[2]], [dir[0] * vit * 0.4 - dir[2] * s * 1.6, 1.6 + Math.random() * 1.8, dir[2] * vit * 0.4 + dir[0] * s * 1.6], 0.5 + Math.random() * 0.4, 0.09 + Math.random() * 0.08, 0); }
    if (Math.random() < 0.4) gouttes.emettre([p[0], 0.1, p[2]], [ALEA(), 0.5, ALEA()], 0.9, 1.2, 1);
  }
  function soulever(p, force = 1) {
    for (let i = 0; i < 2 + force * 4; i++) sable.emettre([p[0] + ALEA() * force, p[1] + 0.1, p[2] + ALEA() * force], [ALEA() * 0.9 * force, 0.25 + Math.random() * 0.45 * force, ALEA() * 0.9 * force], 2.5 + Math.random() * 2.5, 0.5 + Math.random() * 0.6 * force, 0);
  }

  // ---------- poissons volants qui sautent hors de l'eau ----------
  const corps = new THREE.LatheGeometry([[0, -0.32], [0.035, -0.28], [0.065, -0.15], [0.07, 0.02], [0.055, 0.18], [0.025, 0.28], [0, 0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  corps.rotateZ(-Math.PI / 2); corps.scale(1, 1, 0.75);
  const queue = new THREE.Shape(); queue.moveTo(0, 0); queue.lineTo(-0.16, 0.12); queue.lineTo(-0.12, 0); queue.lineTo(-0.16, -0.12); queue.lineTo(0, 0);
  const gq = new THREE.ShapeGeometry(queue); gq.translate(-0.28, 0, 0);
  const aile = new THREE.Shape(); aile.moveTo(0, 0); aile.quadraticCurveTo(-0.08, 0.3, -0.22, 0.34); aile.quadraticCurveTo(-0.14, 0.12, -0.1, 0); aile.lineTo(0, 0);
  const ga = new THREE.ShapeGeometry(aile); ga.rotateX(-Math.PI / 2); ga.translate(0.08, 0.01, 0.03);
  const ga2 = ga.clone(); ga2.scale(1, 1, -1); ga2.translate(0, 0, 0);
  const matP = patch(new THREE.MeshPhysicalMaterial({ color: 0x8fb4c8, metalness: 0.55, roughness: 0.22, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.4 }), { cle: "sauteur" });
  const matA = patch(new THREE.MeshPhysicalMaterial({ color: 0x6fa0c8, roughness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), { cle: "sauteurAile" });
  const sauteurs = [];
  for (let i = 0; i < 6; i++) {
    const o = new THREE.Group();
    o.add(new THREE.Mesh(avecAux(corps), matP), new THREE.Mesh(avecAux(gq), matA), new THREE.Mesh(avecAux(ga), matA), new THREE.Mesh(avecAux(ga2), matA));
    o.visible = false; o.scale.setScalar(2.3); scene.add(o);
    sauteurs.push({ o, actif: false, t0: 0, p0: [0, 0, 0], v: [0, 0, 0], dur: 1, sorti: false });
  }
  let prochain = 2, enchaine = 0, dernier = null;
  function lancerSaut(cam) {
    const s = sauteurs.find((x) => !x.actif); if (!s) return;
    const f = [cam.cible[0] - cam.pos[0], cam.cible[2] - cam.pos[2]], fl = Math.hypot(...f) || 1, a0 = Math.atan2(f[1] / fl, f[0] / fl) + (Math.random() - 0.5) * 1.2;
    const d = enchaine && dernier ? 0 : 8 + Math.random() * 20;
    const base = enchaine && dernier ? [dernier[0] + (Math.random() - 0.5) * 2.5, 0, dernier[2] + (Math.random() - 0.5) * 2.5] : [cam.pos[0] + Math.cos(a0) * d, 0, cam.pos[2] + Math.sin(a0) * d];
    const cap = Math.random() * Math.PI * 2, vh = 5 + Math.random() * 4, vy = 5 + Math.random() * 3;
    Object.assign(s, { actif: true, t0: U.uTemps.value, p0: [base[0], -0.4, base[2]], v: [Math.cos(cap) * vh, vy, Math.sin(cap) * vh], dur: (2 * vy) / 9.8 + 0.08, sorti: false });
    dernier = base; s.o.visible = true;
  }
  function majSauteurs(cam, actif) {
    const t = U.uTemps.value;
    if (actif && t > prochain) { lancerSaut(cam); if (enchaine > 0) { enchaine--; prochain = t + 0.18 + Math.random() * 0.25; } else { enchaine = Math.random() < 0.35 ? 2 + Math.floor(Math.random() * 3) : 0; prochain = t + 2.5 + Math.random() * 5; } }
    for (const s of sauteurs) {
      if (!s.actif) continue;
      const k = t - s.t0, p = [s.p0[0] + s.v[0] * k, s.p0[1] + s.v[1] * k - 4.9 * k * k, s.p0[2] + s.v[2] * k], vy = s.v[1] - 9.8 * k;
      if (!s.sorti && p[1] > 0) { s.sorti = true; eclabousser(p, 0.35, [s.v[0] * 0.2, 0, s.v[2] * 0.2]); }
      if (s.sorti && p[1] < 0) { eclabousser(p, 0.45); s.actif = false; s.o.visible = false; continue; }
      if (k > s.dur + 0.5) { s.actif = false; s.o.visible = false; continue; }
      s.o.position.set(p[0], p[1], p[2]);
      s.o.rotation.set(0, -Math.atan2(s.v[2], s.v[0]), Math.atan2(vy, Math.hypot(s.v[0], s.v[2])));
      s.o.rotation.x = Math.sin(k * 30) * 0.15;
      if (s.sorti && Math.random() < 0.3) gouttes.emettre(p, [(Math.random() - 0.5) * 0.5, -0.5, (Math.random() - 0.5) * 0.5], 0.5, 0.07, 0);
    }
  }
  return { eclabousser, embrun, soulever, onde, majSauteurs, sauteurs, sauter: (cam) => lancerSaut(cam), taillePx(px) { gouttes.taillePx(px); sable.taillePx(px); }, gouttes, sable };
}
