// =========================================================
// ABYSSES — rendu three.js : eau, lumière, relief texturé,
// océan, ciel, particules, faisceaux, post-traitement
// =========================================================
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const AB = window.AB;
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/* ---------------- Uniformes partagés ---------------- */
export const U = {
  uCam: { value: new THREE.Vector3() }, uTemps: { value: 0 },
  uSigma: { value: new THREE.Vector3(0.1, 0.03, 0.02) }, uInsH: { value: new THREE.Vector3() }, uInsB: { value: new THREE.Vector3() },
  uCielH: { value: new THREE.Vector3(0.07, 0.17, 0.46) }, uCielB: { value: new THREE.Vector3(1.05, 0.5, 0.24) },
  uSolDir: { value: new THREE.Vector3(0.2, 1, 0.1).normalize() }, uSolCol: { value: new THREE.Vector3(2.5, 2.4, 2.2) }, uSolColC: { value: new THREE.Vector3() },
  uAir: { value: 0 }, uCaus: { value: 1 }, uEveil: { value: 0 }, uUV: { value: 0 },
  uSources: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
  uSpP: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uSpD: { value: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 0, 0)] }, uSpC: { value: new THREE.Vector3() }, uSpCos: { value: 0.9 },
};

export const GLSL_BRUIT = `
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float bruitE(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f); return mix(mix(h12(i), h12(i+vec2(1,0)), u.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), u.x), u.y); }
float fbmE(vec2 p){ return bruitE(p)*.5 + bruitE(p*2.03)*.25 + bruitE(p*4.1)*.125; }
`;
const GLSL_EAU = `
uniform vec3 uCam; uniform float uTemps; uniform vec3 uSigma; uniform vec3 uInsH; uniform vec3 uInsB; uniform vec3 uCielH; uniform vec3 uCielB;
uniform vec3 uSolDir; uniform vec3 uSolCol; uniform vec3 uSolColC; uniform float uAir; uniform float uCaus;
varying vec3 vPosMonde;
${GLSL_BRUIT}
float caustique(vec2 uv, float t){
  vec2 p = mod(uv * 0.085 * 6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float inten = .005;
  for (int n = 0; n < 4; n++) { float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / max(length(vec2(p.x / (sin(i.x + tt) / inten + 1e-6), p.y / (cos(i.y + tt) / inten + 1e-6))), 1e-4); }
  c /= 4.0; c = 1.17 - pow(max(c, 0.), 1.4); return clamp(pow(abs(c), 8.0), 0., 3.);
}
vec3 diffusionEau(vec3 dir, float L){
  vec3 ins = mix(uInsB, uInsH, smoothstep(-0.7, 0.9, dir.y));
  return ins * clamp(exp(0.013 * dir.y * min(L, 220.) * 0.5), 0.15, 3.0);
}
vec3 milieuEau(vec3 col, vec3 p){
  vec3 d = p - uCam; float L = length(d); vec3 dir = d / max(L, 1e-4);
  if (uAir > 0.5) { float f = 1. - exp(-L * 0.00035); return mix(col, uCielB * 0.9, f); }
  vec3 T = exp(-uSigma * L);
  return col * T + diffusionEau(dir, L) * (1. - T);
}
`;
// animations de nage (sommets) — aux : position le long du corps, aPhase : par instance
export const ANIM = {
  aucune: "",
  poisson: `{ float w = aux * aux; float ph = aPhaseI + uTemps * uVit * 7. - aux * 3.2; transformed.z += sin(ph) * w * 0.22 * uAmp; }`,
  algue: `{ float w = pow(clamp(aux, 0., 1.), 1.4); vec3 ip = vec3(0.);
    #ifdef USE_INSTANCING
    ip = instanceMatrix[3].xyz;
    #endif
    transformed.x += sin(uTemps * .9 + aPhaseI + ip.z * .04 + aux * 1.7) * w * 0.12 * (1. + aux) * uAmp;
    transformed.z += cos(uTemps * .7 + aPhaseI * 1.3 + ip.x * .05 + aux * 1.3) * w * 0.10 * (1. + aux) * uAmp; }`,
  meduse: `{ if (aux < 1.5) { float pu = sin(uTemps * 2.2 * uVit + aPhaseI); transformed.xz *= 1. + 0.13 * pu * (1. - aux); transformed.y *= 1. - 0.08 * pu; }
    else { float k = aux - 2.; transformed.x += sin(uTemps * 1.6 + aPhaseI + k * 4.) * k * 0.3; transformed.z += cos(uTemps * 1.3 + aPhaseI + k * 3.) * k * 0.3; } }`,
  raie: `{ float az = abs(transformed.z); transformed.y += sin(uTemps * 1.6 * uVit + aPhaseI - az * 1.6) * pow(az, 1.3) * 0.26; }`,
  tortue: `{ transformed.y += sin(uTemps * 1.8 + aPhaseI) * aux * 0.35; transformed.x += cos(uTemps * 1.8 + aPhaseI) * aux * 0.15; }`,
  serpent: `{ transformed.z += sin(uTemps * 1.1 * uVit + aPhaseI - transformed.x * 0.09) * 2.2 * smoothstep(-0.2, 1., aux); transformed.y += cos(uTemps * 0.8 + aPhaseI - transformed.x * 0.07) * 0.9 * aux; }`,
  tentacules: `{ if (aux > 0.99) { float k = aux - 1.; transformed.y += sin(uTemps * 2. + aPhaseI + k * 5.) * k * 0.6; transformed.z += cos(uTemps * 1.7 + aPhaseI + k * 4.) * k * 0.6; } else { transformed.xz *= 1. + 0.06 * sin(uTemps * 2. + aPhaseI); } }`,
};
let cleN = 0;
// Ajoute l'eau (absorption, diffusion), les caustiques et une animation éventuelle à un matériau three.js
export function patch(mat, o = {}) {
  const anim = ANIM[o.anim || "aucune"] || "";
  const cle = "p" + (o.cle || o.anim || "base") + (o.extraF ? cleN++ : "");
  mat.userData.u = { uVit: { value: o.vit ?? 1 }, uAmp: { value: o.amp ?? 1 }, uEmisPlus: { value: o.emisPlus ?? 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, mat.userData.u, o.uniforms || {});
    let vs = sh.vertexShader, fs = sh.fragmentShader;
    vs = `varying vec3 vPosMonde; uniform float uTemps; uniform float uVit; uniform float uAmp;
      attribute float aux; ${o.instPhase ? "attribute float aPhase;" : ""}
      ${o.extraVD || ""}\n` + vs;
    vs = vs.replace("#include <begin_vertex>", `#include <begin_vertex>
      float aPhaseI = ${o.instPhase ? "aPhase" : "0."};
      ${anim}
      ${o.extraV || ""}`);
    vs = vs.replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 pm = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        pm = instanceMatrix * pm;
        #endif
        vPosMonde = (modelMatrix * pm).xyz; }`);
    fs = GLSL_EAU + `uniform float uEmisPlus;\n` + (o.extraFD || "") + fs;
    fs = fs.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { vec3 nW = inverseTransformDirection(normal, viewMatrix); float pr = max(0., -vPosMonde.y);
        float cs = uCaus * caustique(vPosMonde.xz + vPosMonde.y * .35, uTemps) * smoothstep(-.1, .7, nW.y) * exp(-pr * .02);
        reflectedLight.directDiffuse += diffuseColor.rgb * uSolColC * cs; }`);
    fs = fs.replace("#include <fog_fragment>", `gl_FragColor.rgb = milieuEau(gl_FragColor.rgb, vPosMonde);`);
    if (o.extraF) fs = o.extraF(fs);
    sh.vertexShader = vs; sh.fragmentShader = fs;
    if (o.apres) o.apres(sh);
  };
  mat.customProgramCacheKey = () => cle;
  return mat;
}
// garantit l'attribut "aux" sur une géométrie
export function avecAux(g, fn) {
  const n = g.attributes.position.count, a = new Float32Array(n);
  if (fn) { const p = g.attributes.position; for (let i = 0; i < n; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i), i); }
  g.setAttribute("aux", new THREE.BufferAttribute(a, 1));
  return g;
}

/* ---------------- Renderer & scène ---------------- */
export function creerRendu(canvas, qualite) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualite === "haute" ? 1.25 : qualite === "moyenne" ? 1 : 0.8));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = qualite !== "basse";
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.12, 1400);
  // lumières
  const hemi = new THREE.HemisphereLight(0x66ccdd, 0x112233, 0.6); scene.add(hemi);
  const soleil = new THREE.DirectionalLight(0xffffff, 2); soleil.castShadow = renderer.shadowMap.enabled;
  soleil.shadow.mapSize.set(qualite === "haute" ? 1536 : 1024, qualite === "haute" ? 1536 : 1024);
  Object.assign(soleil.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.04;
  scene.add(soleil, soleil.target);
  const spots = [0, 1].map((i) => { const s = new THREE.SpotLight(0xfff4dc, 0, 70, 0.48, 0.55, 1.15); s.castShadow = i === 0 && renderer.shadowMap.enabled; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0008; s.shadow.camera.near = 0.5; s.shadow.camera.far = 70; scene.add(s, s.target); return s; });
  const points = [0, 1, 2, 3].map(() => { const p = new THREE.PointLight(0xff8833, 0, 30, 1.6); scene.add(p); return p; });
  const halo = new THREE.PointLight(0x9fd8ff, 0, 14, 1.5); scene.add(halo);

  // post-traitement
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: qualite === "haute" ? 2 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // élimine les pixels invalides (NaN / infini) avant le bloom, sinon ils contaminent toute l'image
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (!(max(c.r, max(c.g, c.b)) < 6e4) || !(min(c.r, min(c.g, c.b)) > -1.)) c = vec4(0., 0., 0., 1.); gl_FragColor = vec4(min(c.rgb, vec3(400.)), 1.); }` }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.65, 0.82);
  composer.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVign: { value: 0.5 }, uSat: { value: 1.1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Vector3(1, 1, 1) }, uDegat: { value: 0 }, uGrain: { value: 0.03 }, uOndule: { value: 1 }, uNoir: { value: 0 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uCA: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uVign, uSat, uFlash, uDegat, uGrain, uOndule, uNoir, uCA; uniform vec3 uFlashCol, uLift, uGain; varying vec2 vUv;
      float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){
        vec2 uv = vUv + vec2(sin(vUv.y * 22. + uT * 1.3), cos(vUv.x * 18. + uT * 1.1)) * 0.0008 * uOndule;
        vec2 d = uv - .5; float r2 = dot(d, d); float ab = 0.004 * r2 * 4. * uCA;
        vec3 c = vec3(texture2D(tDiffuse, uv + d * ab).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d * ab).b);
        if (!(max(c.r, max(c.g, c.b)) < 6e4)) c = vec3(0.);
        c = c * uGain + uLift * 0.05;
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat);
        c *= 1. - uVign * smoothstep(.12, .8, r2 * 1.7);
        c = mix(c, vec3(1., .08, .06) * (0.3 + l), uDegat * smoothstep(.1, .6, r2 * 2.) * .7);
        c += (h(gl_FragCoord.xy + fract(uT) * 517.) - .5) * uGrain * (0.2 + l);
        c = mix(c, uFlashCol * 3., uFlash);
        c *= 1. - uNoir;
        gl_FragColor = vec4(max(c, 0.), 1.);
      }`,
  });
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  // lissage des contours (FXAA) quand l'anticrénelage matériel est coupé : une seule passe légère
  let fxaa = null;
  if (qualite === "moyenne") {
    fxaa = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1 / innerWidth, 1 / innerHeight) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; varying vec2 vUv;
        void main(){
          vec3 L = vec3(.299, .587, .114);
          vec3 cM = texture2D(tDiffuse, vUv).rgb;
          float nw = dot(texture2D(tDiffuse, vUv + vec2(-1., -1.) * uPx).rgb, L), ne = dot(texture2D(tDiffuse, vUv + vec2(1., -1.) * uPx).rgb, L);
          float sw = dot(texture2D(tDiffuse, vUv + vec2(-1., 1.) * uPx).rgb, L), se = dot(texture2D(tDiffuse, vUv + vec2(1., 1.) * uPx).rgb, L), m = dot(cM, L);
          float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se)));
          if (hi - lo < max(.04, hi * .12)) { gl_FragColor = vec4(cM, 1.); return; }
          vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
          float red = max((nw + ne + sw + se) * .03125, .0078125);
          dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8., 8.) * uPx;
          vec3 A = .5 * (texture2D(tDiffuse, vUv - dir * .1667).rgb + texture2D(tDiffuse, vUv + dir * .1667).rgb);
          vec3 B = A * .5 + .25 * (texture2D(tDiffuse, vUv - dir * .5).rgb + texture2D(tDiffuse, vUv + dir * .5).rgb);
          float lb = dot(B, L);
          gl_FragColor = vec4((lb < lo || lb > hi) ? A : B, 1.);
        }` });
    composer.addPass(fxaa);
  }

  const R = { renderer, scene, camera, hemi, soleil, spots, points, halo, composer, bloom, grade, qualite };
  R.redim = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); if (fxaa) { const pr = renderer.getPixelRatio(); fxaa.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); } };
  addEventListener("resize", R.redim);
  R.redim();
  return R;
}

/* ---------------- Ciel / fond d'eau ---------------- */
const GLSL_CIEL = `
vec3 cielAir(vec3 dir){
  float h = clamp(dir.y, 0., 1.);
  vec3 c = mix(uCielB, uCielH, pow(h, .42));
  c = mix(c, vec3(1.25, .78, .55), exp(-h * 18.) * .35);
  float s = max(dot(dir, uSolDir), 0.);
  c += uSolCol * (pow(s, 1400.) * 60. + pow(s, 40.) * .25 + pow(s, 6.) * .12);
  float nu = fbmE(dir.xz / max(h, .04) * .7 + uTemps * .005);
  c = mix(c, mix(vec3(1.1, .55, .35), vec3(.35, .3, .4), h * 2.), smoothstep(.55, .8, nu) * smoothstep(.0, .08, h) * .55);
  if (dir.y < 0.) c = uCielB * 0.5;
  return c;
}`;
export function creerFond(scene) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false, depthTest: false, side: THREE.BackSide,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: GLSL_EAU + GLSL_CIEL + `varying vec3 vDir;
      void main(){
        vec3 dir = normalize(vDir);
        if (uAir > 0.5) { gl_FragColor = vec4(cielAir(dir), 1.); return; }
        vec3 c = diffusionEau(dir, 1e4);
        float prof = max(0., -uCam.y);
        float cw = smoothstep(0.62, 0.70, dir.y);
        vec3 ciel = uSolCol * 0.9 * exp(-uSigma * prof * 1.1) * (0.6 + 0.4 * bruitE(dir.xz / max(dir.y, .1) * 3. + uTemps * .3));
        c = mix(c, c + ciel, cw);
        float s = max(dot(dir, uSolDir), 0.);
        c += uSolCol * exp(-uSigma * prof) * (pow(s, 60.) * 3. + pow(s, 6.) * 0.25);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const fond = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), m);
  fond.frustumCulled = false; fond.renderOrder = -1000;
  fond.onBeforeRender = (r, s, cam) => fond.position.copy(cam.position);
  scene.add(fond);
  return fond;
}
// carte d'environnement (reflets) générée à partir du ciel
export function environnement(renderer) {
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: GLSL_EAU + GLSL_CIEL + `varying vec3 vDir; void main(){ gl_FragColor = vec4(cielAir(normalize(vDir)) * .8, 1.); }` });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  const pm = new THREE.PMREMGenerator(renderer);
  const air = U.uAir.value; U.uAir.value = 1;
  const rt = pm.fromScene(sc, 0.02);
  U.uAir.value = air;
  return rt.texture;
}

/* ---------------- Océan ---------------- */
export function creerOcean(scene, extra = {}) {
  const n = 200;
  const g = new THREE.PlaneGeometry(1, 1, n, n); g.rotateX(-Math.PI / 2); g.translate(0.5, 0, 0.5);
  const ONDES = extra.GLSL_ONDES || "float remous(vec2 p, out vec2 g, out float e){ g = vec2(0.); e = 0.; return 0.; }";
  const mk = (loin) => {
    const m = new THREE.ShaderMaterial({
      uniforms: Object.assign({ uPas: { value: loin ? 70 : 2.6 }, uN: { value: n }, uLoin: { value: loin ? 1 : 0 } }, U, extra.uOndes ? { uOndes: extra.uOndes } : {}),
      side: THREE.DoubleSide,
      vertexShader: `uniform float uPas, uN, uLoin, uTemps; uniform vec3 uCam; varying vec3 vP; varying vec3 vN; varying float vCrete;
        ${ONDES}
        // vague de Gerstner : la crête s'aiguise, les points tournent sur eux-mêmes
        vec3 vague(vec2 p, vec2 d, float A, float L, float sp, float Q, inout vec3 n){ float k = 6.2831 / L, f = k * (dot(d, p) - sp * uTemps), c = cos(f), s = sin(f); n.xz -= d * k * A * c; n.y -= Q * k * A * s; return vec3(d.x * Q * A * c, A * s, d.y * Q * A * c); }
        void main(){
          vec2 o = floor(uCam.xz / uPas) * uPas - uN * .5 * uPas;
          vec2 xz = o + position.xz * uN * uPas; vec3 n = vec3(0, 1, 0), d = vec3(0);
          float dc = length(xz - uCam.xz);
          if (uLoin > .5) { vP = vec3(xz.x, -0.2 - 0.8 * step(dc, 250.), xz.y); vN = n; vCrete = 0.; }
          else { float amp = smoothstep(300., 110., dc);
            d += vague(xz, normalize(vec2(1,.3)), .55 * amp, 38., 4.5, .55, n); d += vague(xz, normalize(vec2(-.4,1)), .32 * amp, 21., 3.4, .6, n);
            d += vague(xz, normalize(vec2(.8,-.7)), .16 * amp, 9., 2.4, .7, n); d += vague(xz, normalize(vec2(.2,.9)), .07 * amp, 4.3, 1.7, .7, n);
            d += vague(xz, normalize(vec2(-.9,-.2)), .045 * amp, 2.6, 1.3, .6, n); d += vague(xz, normalize(vec2(.5,.5)), .03 * amp, 1.7, 1.1, .5, n);
            vec2 gR; float ec; d.y += remous(xz, gR, ec) * amp;
            vCrete = clamp(d.y * 1.1 + .25, 0., 1.);
            vP = vec3(xz.x, 0., xz.y) + d; vN = normalize(n); }
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
        }`,
      fragmentShader: GLSL_EAU + GLSL_CIEL + ONDES + `varying vec3 vP; varying vec3 vN; varying float vCrete; uniform float uLoin;
        void main(){
          float L = length(uCam - vP), proche = 1. - smoothstep(40., 160., L);
          vec2 gR = vec2(0.); float ec = 0.;
          if (uLoin < .5 && proche > 0.) remous(vP.xz, gR, ec);
          // petites rides : deux couches qui glissent en sens contraires
          vec2 r1 = vec2(bruitE(vP.xz * .9 + uTemps * .45), bruitE(vP.xz * .9 - uTemps * .38 + 5.)) - .5;
          vec2 r2 = vec2(bruitE(vP.xz * 2.7 - uTemps * .8 + 9.), bruitE(vP.xz * 2.7 + uTemps * .7 + 3.)) - .5;
          vec3 N = normalize(vN + vec3(r1.x * .22 + r2.x * .1 * proche + gR.x, 0., r1.y * .22 + r2.y * .1 * proche + gR.y));
          vec3 Vv = normalize(uCam - vP);
          if (uCam.y > vP.y) {
            float fr = 0.02 + 0.98 * pow(1. - max(dot(N, Vv), 0.), 5.);
            vec3 r = reflect(-Vv, N); r.y = abs(r.y);
            vec3 ciel = cielAir(r);
            vec3 fondEau = vec3(.004, .05, .075) * (0.7 + 0.6 * max(dot(N, uSolDir), 0.));
            // lumière qui traverse les crêtes (turquoise), surtout à contre-jour
            vec3 hs = normalize(vec3(-uSolDir.x, 0., -uSolDir.z));
            float cj = pow(max(dot(-Vv, -hs) * .5 + .5, 0.), 3.);
            vec3 sss = vec3(.01, .16, .15) * vCrete * vCrete * vCrete * (.25 + .8 * cj) * proche;
            // reflet du soleil : un éclat net et un halo
            float rs = max(dot(reflect(-Vv, N), uSolDir), 0.);
            vec3 eclat = uSolCol * (pow(rs, 900.) * 9. + pow(rs, 80.) * .25);
            // écume : crêtes, traînées et remous
            float tr = fbmE(vP.xz * .35 + vec2(uTemps * .05, 0.)) ;
            float ecume = smoothstep(.62, .95, vCrete + (tr - .5) * .5) * .55 + clamp(ec, 0., 1.) * (.6 + .4 * bruitE(vP.xz * 3. + uTemps));
            vec3 c = mix(fondEau + sss, ciel * .85, fr) + eclat + ecume * vec3(.85, .92, .95) * (.55 + .45 * max(uSolDir.y, 0.));
            c = mix(c, uCielB * .9, 1. - exp(-L * 0.00035));
            gl_FragColor = vec4(c, 1.);
          } else {
            float ct = max(dot(-N, Vv), 0.), tir = smoothstep(.62, .72, ct);
            vec3 c = mix(uInsB * 1.6, uSolCol * 0.9 * (0.7 + 0.5 * bruitE(vP.xz * .8 + uTemps)), tir) + ec * uSolCol * .25 * tir;
            vec3 T = exp(-uSigma * L); c = c * T + diffusionEau(normalize(vP - uCam), L) * (1. - T);
            gl_FragColor = vec4(c, 1.);
          }
        }`,
    });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = loin ? -10 : -5; return o;
  };
  const pres = mk(false), loin = mk(true);
  scene.add(loin, pres);
  return { pres, loin, set visible(v) { pres.visible = loin.visible = v; } };
}

/* ---------------- Relief texturé ---------------- */
async function tableauTextures(urls, srgb) {
  const T = 512, n = urls.length, data = new Uint8Array(T * T * 4 * n);
  const c = document.createElement("canvas"); c.width = c.height = T; const ctx = c.getContext("2d", { willReadFrequently: true });
  for (let i = 0; i < n; i++) {
    const img = new Image(); img.src = urls[i]; await img.decode();
    ctx.drawImage(img, 0, 0, T, T); data.set(ctx.getImageData(0, 0, T, T).data, i * T * T * 4);
  }
  const t = new THREE.DataArrayTexture(data, T, T, n);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}
export const COUCHES = ["coast_sand_01", "coral_gravel", "brown_mud_02", "rock_boulder_cracked", "dark_rock", "seaworn_sandstone_brick", "seaside_rock"];
export async function creerRelief(scene, base) {
  const G = AB.GRILLE;
  const tex = new THREE.DataTexture(AB.RELIEF, G.NX, G.NZ, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const [D, N, Rg] = await Promise.all([
    tableauTextures(COUCHES.map((k) => `${base}/${k}_d.jpg`), true),
    tableauTextures(COUCHES.map((k) => `${base}/${k}_n.jpg`), false),
    tableauTextures(COUCHES.map((k) => `${base}/${k}_r.jpg`), false),
  ]);
  const n = 230, pas = 2;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (n + 1) * 3), idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3; pos[k] = (i - n / 2) * pas; pos[k + 1] = 0; pos[k + 2] = (j - n / 2) * pas; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3)); geo.setIndex(idx);
  avecAux(geo);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const uR = { uH: { value: tex }, uMonde: { value: new THREE.Vector4(G.X0, G.Z0, G.PAS, G.NX) }, uTD: { value: D }, uTN: { value: N }, uTR: { value: Rg }, uEveil: U.uEveil, uUV: U.uUV, uSources: U.uSources };
  patch(mat, {
    cle: "relief", uniforms: uR,
    extraVD: `uniform highp sampler2D uH; uniform vec4 uMonde; varying float vMatT; varying float vAOT; varying vec3 vNorW;`,
    apres: (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", `
        vec2 xzM = (modelMatrix * vec4(position, 1.)).xz;
        ivec2 tsz = textureSize(uH, 0); vec2 gg = (xzM - uMonde.xy) / uMonde.z;
        ivec2 ij = clamp(ivec2(floor(gg + .5)), ivec2(0), tsz - 1);
        vec4 hT = texelFetch(uH, ij, 0);
        vec3 objectNormal = normalize(vec3(hT.y, 1., hT.z));
        vMatT = floor(hT.w); vAOT = fract(hT.w); vNorW = objectNormal;`)
        .replace("#include <begin_vertex>", `vec3 transformed = vec3(position.x, hT.x, position.z);`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `
        vec3 pw = vPosMonde; vec3 nw = normalize(vNorW);
        vec3 bw = pow(abs(nw), vec3(4.)); bw /= dot(bw, vec3(1.));
        float nA = fbmE(pw.xz * .045), nB = bruitE(pw.xz * .3);
        float pente = 1. - nw.y;
        float la = 0., lb = 1., tAB = 0.;
        if (vMatT < .5) { la = 0.; lb = 1.; tAB = smoothstep(.45, .7, nA); }
        else if (vMatT < 1.5) { la = 0.; lb = 2.; tAB = smoothstep(.35, .7, nA) * .8 + .1; }
        else if (vMatT < 2.5) { la = 2.; lb = 3.; tAB = smoothstep(.55, .85, nA); }
        else if (vMatT < 3.5) { la = 4.; lb = 2.; tAB = smoothstep(.6, .9, nA) * .5; }
        else { la = 5.; lb = 4.; tAB = smoothstep(.55, .85, nA) * .6; }
        float lr = vMatT < 1.5 ? 6. : 3.;
        float tR = smoothstep(.28, .55, pente + (nB - .5) * .15);
        float sc = .22; float sc2 = .055;
        #define TRI(S, L, SC) (texture(S, vec3(pw.zy * SC, L)) * bw.x + texture(S, vec3(pw.xz * SC, L)) * bw.y + texture(S, vec3(pw.xy * SC, L)) * bw.z)
        vec4 cA = mix(TRI(uTD, la, sc), TRI(uTD, la, sc2), .35), cB = mix(TRI(uTD, lb, sc), TRI(uTD, lb, sc2), .35), cR = TRI(uTD, lr, .12);
        vec4 alb = mix(mix(cA, cB, tAB), cR, tR);
        diffuseColor.rgb *= alb.rgb * mix(.5, 1.05, vAOT) * (0.9 + nB * .2);
        vTerA = la; vTerB = lb; vTerR = lr; vTAB = tAB; vTR = tR;`)
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor = roughness * mix(mix(TRI(uTR, vTerA, sc).g, TRI(uTR, vTerB, sc).g, vTAB), TRI(uTR, vTerR, .12).g, vTR);`)
        .replace("#include <normal_fragment_maps>", `{
          #define TRN(L, SC) triN(L, pw, nw, bw, SC)
          vec3 nn = normalize(mix(mix(TRN(vTerA, sc), TRN(vTerB, sc), vTAB), TRN(vTerR, .12), vTR));
          normal = normalize((viewMatrix * vec4(nn, 0.)).xyz); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          { vec2 q = pw.xz;
            if (vMatT > 2.5 && vMatT < 3.5) {
              float fis = smoothstep(.95, .995, 1. - abs(bruitE(q*.6) - .5)*2.) * smoothstep(.3,.7,fbmE(q*.15));
              float pres = 0.; for (int k = 0; k < 3; k++) { vec2 dd = q - uSources[k].xz; pres += exp(-dot(dd, dd) / 1400.); }
              totalEmissiveRadiance += vec3(1., .35, .08) * fis * 3.0 * min(1., pres) * (0.7 + 0.3 * sin(uTemps * 1.3 + q.x * .2));
            } else if (vMatT > 3.5) {
              vec2 cel = floor(q / 18.); vec2 r = fract(q / 18.) - .5; float hh = h12(cel);
              float arc = step(.5, fract(atan(r.y, r.x) / 6.2831 * 3. + hh)) * step(.72, hh);
              float rune = smoothstep(.025, .0, abs(length(r) - .3)) * arc;
              float pulse = 0.65 + 0.35 * sin(uTemps * .8 + hh * 20.);
              totalEmissiveRadiance += vec3(.2, 1., .95) * rune * 1.3 * pulse * (uEveil * 0.9 + uUV * 0.7);
            } }`);
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", `
        uniform highp sampler2DArray uTD; uniform highp sampler2DArray uTN; uniform highp sampler2DArray uTR;
        uniform float uEveil; uniform float uUV; uniform vec3 uSources[3];
        varying float vMatT; varying float vAOT; varying vec3 vNorW;
        float vTerA, vTerB, vTerR, vTAB, vTR;
        vec3 triN(float L, vec3 p, vec3 nw, vec3 bw, float sc){
          vec3 tx = texture(uTN, vec3(p.zy * sc, L)).xyz * 2. - 1.;
          vec3 ty = texture(uTN, vec3(p.xz * sc, L)).xyz * 2. - 1.;
          vec3 tz = texture(uTN, vec3(p.xy * sc, L)).xyz * 2. - 1.;
          tx = vec3(tx.xy + nw.zy, abs(tx.z) * nw.x); ty = vec3(ty.xy + nw.xz, abs(ty.z) * nw.y); tz = vec3(tz.xy + nw.xy, abs(tz.z) * nw.z);
          return normalize(tx.zyx * bw.x + ty.xzy * bw.y + tz.xyz * bw.z);
        }
        void main() {`);
      sh.vertexShader = sh.vertexShader.replace("void main() {", "void main() {");
    },
  });
  const sol = new THREE.Mesh(geo, mat);
  sol.frustumCulled = false; sol.receiveShadow = true;
  sol.onBeforeRender = (r, s, cam) => { sol.position.set(Math.floor(cam.position.x / pas) * pas, 0, Math.floor(cam.position.z / pas) * pas); sol.updateMatrixWorld(); };
  scene.add(sol);
  return sol;
}

/* ---------------- Particules & effets additifs ---------------- */
const GLSL_SPOTS = `uniform vec3 uSpP[2]; uniform vec3 uSpD[2]; uniform vec3 uSpC; uniform float uSpCos;
vec3 lumSpots(vec3 p){ vec3 L = vec3(0.); for (int i = 0; i < 2; i++) { vec3 l = p - uSpP[i]; float d = length(l); l /= max(d, 1e-3);
  float cc = smoothstep(uSpCos, mix(uSpCos, 1., .45), dot(l, uSpD[i])); L += uSpC * cc / (1. + 0.0045 * d * d) * exp(-uSigma * d * .75); } return L; }`;
export function creerNeige(scene, nb) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(nb * 4);
  for (let i = 0; i < nb; i++) a.set([Math.random(), Math.random(), Math.random(), 0.03 + Math.random() * 0.08], i * 4);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nb * 3), 3)); g.setAttribute("aS", new THREE.BufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uBoite: { value: 46 }, uPx: { value: 600 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aS; uniform vec3 uCam; uniform float uTemps, uBoite, uPx; varying vec3 vP; varying float vA;
      void main(){ vec3 der = vec3(sin(uTemps*.07 + aS.x*20.)*1.5, -uTemps * 0.18, cos(uTemps*.05 + aS.z*20.)*1.5);
        vec3 p = uCam + (fract(aS.xyz + (der - uCam) / uBoite) - .5) * uBoite; vP = p;
        vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position = c; float d = length(p - uCam);
        gl_PointSize = clamp(uPx * aS.w / max(c.w, .1), 1., 22.); vA = smoothstep(uBoite * .5, uBoite * .3, d) * smoothstep(0.3, 1.2, d); }`,
    fragmentShader: GLSL_EAU + GLSL_SPOTS + `varying vec3 vP; varying float vA;
      void main(){ vec2 c = gl_PointCoord - .5; float r = dot(c, c); if (r > .25) discard; float f = exp(-r * 14.);
        vec3 L = (uInsH + uInsB) * 1.6 + uSolCol * exp(-uSigma * max(0., -vP.y) * .5) * 0.12 + lumSpots(vP) * 2.4;
        if (uAir > .5) discard;
        vec3 cc = vec3(.85, .9, 1.) * L * f * vA * exp(-uSigma * length(uCam - vP));
        gl_FragColor = vec4(cc, 1.); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p;
}
export function creerSprites(scene, nb, textures) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(nb * 3), col = new Float32Array(nb * 4);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aC", new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  const sz = new Float32Array(nb); g.setAttribute("aT", new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uPx: { value: 600 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aC; attribute float aT; uniform float uPx; varying vec4 vC; varying vec3 vP;
      void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.); gl_Position = c; vP = position; vC = aC; gl_PointSize = clamp(uPx * aT / max(c.w, .1), 1., 160.); }`,
    fragmentShader: GLSL_EAU + `varying vec4 vC; varying vec3 vP;
      void main(){ vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5) discard; float a;
        if (vC.a < .5) a = smoothstep(.5, .38, r) * (.15 + smoothstep(.3, .46, r) * .9 + smoothstep(.2, .0, length(c - vec2(-.13, -.13))) * .9);
        else if (vC.a < 1.5) { float st = max(0., 1. - abs(c.x) * 12.) * max(0., 1. - abs(c.y) * 2.) + max(0., 1. - abs(c.y) * 12.) * max(0., 1. - abs(c.x) * 2.); a = exp(-r * r * 40.) + st * .8; }
        else a = exp(-r * r * 18.);
        vec3 col = vC.rgb * a;
        if (vC.a < .5) col *= (uInsH + uInsB) * 3. + uSolCol * exp(-uSigma * max(0., -vP.y) * .5) * .25 + vec3(.03);
        if (uAir < .5) col *= exp(-uSigma * length(uCam - vP) * .8);
        gl_FragColor = vec4(col, 1.); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 10; scene.add(p);
  p.userData = { pos, col, sz, n: 0, max: nb };
  return p;
}
export function cone() {
  const seg = 24, n = 14, ang = 0.44, g = new THREE.BufferGeometry(), P = [], N = [], A = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2, r = Math.tan(ang) * t + 0.02; P.push(t, Math.cos(a) * r, Math.sin(a) * r); const nn = new THREE.Vector3(-Math.tan(ang), Math.cos(a), Math.sin(a)).normalize(); N.push(nn.x, nn.y, nn.z); A.push(t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); I.push(a, b, a + seg, b, b + seg, a + seg); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aux", new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  return g;
}
export function materiauFaisceau() {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ uForce: { value: 0.05 }, uCoul: { value: new THREE.Vector3(1, 0.95, 0.85) } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aux; varying vec3 vP; varying vec3 vN; varying float vT; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vT = aux; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLSL_EAU + `uniform float uForce; uniform vec3 uCoul; varying vec3 vP; varying vec3 vN; varying float vT;
      void main(){ vec3 Vv = normalize(uCam - vP); float L = length(uCam - vP);
        float a = pow(abs(dot(normalize(vN), Vv)) + 1e-5, 1.7) * pow(clamp(1. - vT, 0., 1.) + 1e-5, 2.2) * smoothstep(0., .05, vT);
        float gr = 0.75 + 0.25 * bruitE(vP.xz * .5 + vP.y * .3 + uTemps * .2);
        gl_FragColor = vec4(uCoul * a * uForce * gr * exp(-uSigma * L * .7), 1.); }`,
  });
}
export function creerRayons(scene) {
  const nb = 49, g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  const a = new THREE.InstancedBufferAttribute(new Float32Array(nb * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aR", a); g.instanceCount = nb;
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uH: { value: 90 }, uForce: { value: 1 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aR; uniform vec3 uCam; uniform float uH; varying vec2 vQ; varying float vPh; varying vec3 vP;
      void main(){ vec3 base = vec3(aR.x, 0., aR.y); vec3 dir = normalize(vec3(.18, -1., .12)); vec3 cotes = normalize(cross(dir, uCam - base)) * aR.z;
        vec3 p = base + dir * position.y * uH + cotes * (position.x - .5); vP = p; vQ = position.xy; vPh = aR.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: GLSL_EAU + `uniform float uForce; varying vec2 vQ; varying float vPh; varying vec3 vP;
      void main(){ float bord = sin(vQ.x * 3.14159); bord *= bord; float n = bruitE(vec2(vQ.x * 3. + vPh * 10., uTemps * .25 + vPh)) * .7 + .3;
        float a = bord * n * smoothstep(0., .08, vQ.y) * (1. - vQ.y) * uForce * (.5 + .5 * sin(uTemps * .4 + vPh * 6.));
        vec3 c = uSolCol * exp(-uSigma * max(0., -vP.y) * .6) * a * .085 * exp(-uSigma * length(uCam - vP) * .5);
        gl_FragColor = vec4(c, 1.); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
  mesh.userData.maj = (cam) => { const cell = 22; let k = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const gx = Math.floor(cam.x / cell) + i, gz = Math.floor(cam.z / cell) + j, h = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1; a.setXYZW(k++, gx * cell + h * cell, gz * cell + ((h * 7.1) % 1) * cell, 3 + h * 7, h); } a.needsUpdate = true; };
  return mesh;
}
