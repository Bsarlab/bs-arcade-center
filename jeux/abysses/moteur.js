// =========================================================
// ABYSSES — moteur 3D fait main (WebGL2)
// Rendu HDR, lumière dans l'eau (absorption par couleur),
// faisceaux volumétriques, caustiques, bloom, étalonnage.
// =========================================================
"use strict";
window.AB = window.AB || {};
(function (AB) {

/* ---------------- Maths ---------------- */
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
};
const Q = {
  id: () => [0, 0, 0, 1],
  axe: (ax, an) => { const s = Math.sin(an / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(an / 2)]; },
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  // lacet (autour de Y), tangage (autour de Z local : nez en haut), roulis (autour de X local)
  euler: (lacet, tangage, roulis) => Q.mul(Q.mul(Q.axe([0, 1, 0], lacet), Q.axe([0, 0, 1], tangage)), Q.axe([1, 0, 0], roulis || 0)),
  rot: (q, v) => {
    const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
  },
  slerp: (a, b, t) => {
    let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], bb = b;
    if (c < 0) { c = -c; bb = [-b[0], -b[1], -b[2], -b[3]]; }
    if (c > 0.9995) { const r = [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]; const l = Math.hypot(...r); return r.map((x) => x / l); }
    const th = Math.acos(c), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
    return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
  },
};
const M4 = {
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  regard(e, c, u) {
    const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x), o = new Float32Array(16);
    o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[8] = x[2]; o[9] = y[2]; o[10] = z[2];
    o[12] = -V.dot(x, e); o[13] = -V.dot(y, e); o[14] = -V.dot(z, e); o[15] = 1; return o;
  },
  mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  inv(m) {
    const o = new Float32Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return o; d = 1 / d;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return o;
  },
  proj(m, p) { const x = p[0], y = p[1], z = p[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; },
};
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixv = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
AB.V = V; AB.Q = Q; AB.M4 = M4; AB.lisse = lisse; AB.mixv = mixv;

// hasard reproductible
AB.graine = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// bruit de valeur 2D (CPU)
const h2 = (x, y) => { let p3x = (x * 0.1031) % 1, p3y = (y * 0.1031) % 1, p3z = (x * 0.1031) % 1; if (p3x < 0) p3x += 1; if (p3y < 0) p3y += 1; if (p3z < 0) p3z += 1; const d = p3x * (p3y + 33.33) + p3y * (p3z + 33.33) + p3z * (p3x + 33.33); p3x += d; p3y += d; p3z += d; const r = ((p3x + p3y) * p3z) % 1; return r < 0 ? r + 1 : r; };
AB.bruit = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
AB.fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * AB.bruit(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };

/* ---------------- GLSL commun ---------------- */
const TETE = `#version 300 es
precision highp float; precision highp int;
`;
const COMMUN = `
uniform vec3 uCam; uniform float uTemps;
uniform vec3 uSolDir, uSolCol, uAmbH, uAmbB, uSigma, uInsH, uInsB;
uniform float uAir, uCaus, uExpoProf;
uniform vec3 uSpP[2]; uniform vec3 uSpD[2]; uniform vec3 uSpC; uniform float uSpCos, uSpOn;
uniform vec4 uPtP[8]; uniform vec3 uPtC[8]; uniform int uNbPt;
uniform vec4 uHalo; uniform vec3 uCielH, uCielB;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
  return mix(mix(h12(i), h12(i+vec2(1,0)), u.x), mix(h12(i+vec2(0,1)), h12(i+vec2(1,1)), u.x), u.y); }
float fbm3(vec2 p){ return bruit(p)*.5 + bruit(p*2.03)*.25 + bruit(p*4.1)*.125; }
float caustique(vec2 uv, float t){
  vec2 p = mod(uv * 0.085 * 6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float inten = .005;
  for (int n = 0; n < 4; n++) { float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return clamp(pow(abs(c), 8.0), 0., 3.);
}
vec3 diffusionEau(vec3 dir, float L){
  vec3 ins = mix(uInsB, uInsH, smoothstep(-0.7, 0.9, dir.y));
  return ins * clamp(exp(0.013 * dir.y * min(L, 220.) * 0.5), 0.15, 3.0);
}
vec3 milieu(vec3 col, vec3 p){
  vec3 d = p - uCam; float L = length(d); vec3 dir = d / max(L, 1e-4);
  if (uAir > 0.5) { float f = 1. - exp(-L * 0.00035); return mix(col, mix(uCielB, uCielH, clamp(dir.y*3.,0.,1.)), f); }
  vec3 T = exp(-uSigma * L);
  return col * T + diffusionEau(dir, L) * (1. - T);
}
vec3 eclairer(vec3 p, vec3 N, vec3 base, float emis, float brillance){
  vec3 Vv = normalize(uCam - p);
  float prof = max(0., -p.y);
  vec3 sol = uSolCol * exp(-uSigma * prof * 0.5);
  float nl = max(dot(N, uSolDir), 0.);
  float cs = 1. + uCaus * caustique(p.xz + p.y * 0.35, uTemps) * 1.7 * smoothstep(-0.1, 0.7, N.y) * exp(-prof*0.02);
  vec3 L = sol * nl * cs;
  float fa = clamp(exp(0.011 * (p.y - uCam.y)), 0.25, 2.5);
  L += mix(uAmbB, uAmbH, N.y * .5 + .5) * fa;
  vec3 spec = vec3(0);
  if (uSpOn > 0.) for (int i = 0; i < 2; i++) {
    vec3 l = p - uSpP[i]; float d = length(l); l /= max(d, 1e-3);
    float c = smoothstep(uSpCos, mix(uSpCos, 1., 0.45), dot(l, uSpD[i]));
    vec3 a = uSpC * uSpOn * c / (1. + 0.0045 * d * d) * exp(-uSigma * d * 0.75);
    L += a * max(dot(N, -l), 0.);
    spec += a * pow(max(dot(N, normalize(-l + Vv)), 0.), 48.) * brillance;
  }
  for (int i = 0; i < 8; i++) { if (i >= uNbPt) break;
    vec3 l = uPtP[i].xyz - p; float d = length(l); l /= max(d, 1e-3);
    float a = max(0., 1. - d / uPtP[i].w); a *= a;
    L += uPtC[i] * a * (max(dot(N, l), 0.) * .85 + .15);
    spec += uPtC[i] * a * pow(max(dot(N, normalize(l + Vv)), 0.), 32.) * brillance * .5;
  }
  { vec3 l = uHalo.xyz - p; float d = length(l); float a = uHalo.w / (1. + d*d*0.08); L += vec3(.55,.75,1.) * a * (max(dot(N, l/max(d,1e-3)), 0.)*.7+.3); }
  float rim = pow(1. - max(dot(N, Vv), 0.), 3.);
  vec3 c = base * L + spec + rim * (uAmbH + uAmbB) * 0.35 * base + base * emis;
  return c;
}
`;

/* ---------------- GL ---------------- */
AB.initGL = function (canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return null;
  AB.gl = gl;
  AB.flottant = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
  gl.getExtension("OES_texture_float_linear");
  return gl;
};

AB.programme = function (vs, fs, defs = "") {
  const gl = AB.gl;
  const cs = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(sh); console.error(log, s.split("\n").map((l, i) => i + 1 + ": " + l).join("\n")); throw new Error("shader: " + log); } return sh; };
  const p = gl.createProgram();
  gl.attachShader(p, cs(gl.VERTEX_SHADER, TETE + defs + vs));
  gl.attachShader(p, cs(gl.FRAGMENT_SHADER, TETE + defs + fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link: " + gl.getProgramInfoLog(p));
  const cache = {};
  const loc = (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n)));
  return {
    p, loc,
    use() { gl.useProgram(p); return this; },
    f(n, ...v) { const l = loc(n); if (l === null) return this; if (v.length === 1 && v[0].length) { const a = v[0]; if (a.length === 2) gl.uniform2fv(l, a); else if (a.length === 3) gl.uniform3fv(l, a); else if (a.length === 4) gl.uniform4fv(l, a); else if (a.length === 16) gl.uniformMatrix4fv(l, false, a); else gl.uniform3fv(l, a); } else if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, ...v); else if (v.length === 3) gl.uniform3f(l, ...v); else gl.uniform4f(l, ...v); return this; },
    i(n, v) { const l = loc(n); if (l !== null) gl.uniform1i(l, v); return this; },
    v3(n, arr) { const l = loc(n); if (l !== null) gl.uniform3fv(l, arr); return this; },
    v4(n, arr) { const l = loc(n); if (l !== null) gl.uniform4fv(l, arr); return this; },
  };
};

// ---------- Maillages : pos3 nor3 col4 (a = émissif) aux1 ----------
const STRIDE = 11;
AB.maillage = function (g) {
  const gl = AB.gl, nv = g.pos.length / 3, data = new Float32Array(nv * STRIDE);
  for (let i = 0; i < nv; i++) {
    const o = i * STRIDE;
    data[o] = g.pos[i * 3]; data[o + 1] = g.pos[i * 3 + 1]; data[o + 2] = g.pos[i * 3 + 2];
    data[o + 3] = g.nor[i * 3]; data[o + 4] = g.nor[i * 3 + 1]; data[o + 5] = g.nor[i * 3 + 2];
    data[o + 6] = g.col[i * 4]; data[o + 7] = g.col[i * 4 + 1]; data[o + 8] = g.col[i * 4 + 2]; data[o + 9] = g.col[i * 4 + 3];
    data[o + 10] = g.aux ? g.aux[i] : 0;
  }
  let mauvais = 0;
  for (let i = 0; i < nv; i++) { const o = i * STRIDE; let ok = true; for (let k = 0; k < 11; k++) if (!isFinite(data[o + k])) ok = false; const l = Math.hypot(data[o + 3], data[o + 4], data[o + 5]); if (!ok || l < 1e-6) { mauvais++; if (!isFinite(l) || l < 1e-6) { data[o + 3] = 0; data[o + 4] = 1; data[o + 5] = 0; } for (let k = 0; k < 3; k++) if (!isFinite(data[o + k])) data[o + k] = 0; for (let k = 6; k < 11; k++) if (!isFinite(data[o + k])) data[o + k] = k === 9 || k === 10 ? 0 : 0.4; } }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const F = 4;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * F, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, STRIDE * F, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, STRIDE * F, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, STRIDE * F, 40);
  const big = nv > 65535, ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.idx) : new Uint16Array(g.idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  // rayon englobant
  let r = 0; for (let i = 0; i < nv; i++) r = Math.max(r, Math.hypot(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]));
  return { vao, n: g.idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, rayon: r, mauvais };
};

// instances : posS(4) quat(4) teinte+phase(4)
AB.INST = 12;
AB.tamponInstances = function (n, dyn) { const gl = AB.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * AB.INST * 4, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return { b, n, data: new Float32Array(n * AB.INST) }; };
AB.envoyer = function (t, count) { const gl = AB.gl; gl.bindBuffer(gl.ARRAY_BUFFER, t.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, t.data, 0, (count ?? t.n) * AB.INST); };
AB.dessinerInst = function (m, t, debut, nb) {
  const gl = AB.gl; if (nb <= 0) return;
  gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, t.b);
  const s = AB.INST * 4, o = debut * s;
  for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, s, o + k * 16); gl.vertexAttribDivisor(4 + k, 1); }
  gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, nb);
  AB.stats.dessins++;
};
AB.dessiner = function (m, pos, quat, ech = 1, teinte = [1, 1, 1], phase = 0) {
  const gl = AB.gl;
  gl.bindVertexArray(m.vao);
  for (let k = 0; k < 3; k++) gl.disableVertexAttribArray(4 + k);
  gl.vertexAttrib4f(4, pos[0], pos[1], pos[2], ech);
  gl.vertexAttrib4f(5, quat[0], quat[1], quat[2], quat[3]);
  gl.vertexAttrib4f(6, teinte[0], teinte[1], teinte[2], phase);
  gl.drawElements(gl.TRIANGLES, m.n, m.type, 0);
  AB.stats.dessins++;
};
AB.stats = { dessins: 0 };

// ---------- Cibles de rendu ----------
AB.cible = function (w, h, hdr, profondeur) {
  const gl = AB.gl, fb = gl.createFramebuffer(), tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const f16 = hdr && AB.flottant;
  gl.texImage2D(gl.TEXTURE_2D, 0, f16 ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, f16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let rb = null;
  if (profondeur) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex, rb, w, h, liberer() { gl.deleteFramebuffer(fb); gl.deleteTexture(tex); if (rb) gl.deleteRenderbuffer(rb); } };
};

/* ---------------- Shaders ---------------- */
// Objets (instanciés ou non) avec animations de nage
const VS_OBJ = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in float aAux;
layout(location=4) in vec4 iPS; layout(location=5) in vec4 iQ; layout(location=6) in vec4 iT;
uniform mat4 uVP; uniform float uT; uniform int uAnim; uniform float uVit;
out vec3 vPos; out vec3 vNor; out vec4 vCol; out float vAux;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec3 p = aPos, n = aNor; float ph = iT.w, t = uT * uVit;
  if (uAnim == 1) { // poisson : corps le long de +X, aAux 0 tête -> 1 queue
    float w = aAux * aAux; float s = sin(t * 7. + ph - aAux * 3.2);
    p.z += s * w * 0.22; n.x -= cos(t*7.+ph-aAux*3.2) * w * 0.4 * sign(n.z);
  } else if (uAnim == 2) { // algues : aAux = hauteur 0..1
    float w = pow(clamp(aAux, 0., 1.), 1.4); vec3 wp = iPS.xyz;
    p.x += sin(t * .9 + ph + wp.z * .04 + aAux * 1.7) * w * 0.12 * (1. + aAux);
    p.z += cos(t * .7 + ph * 1.3 + wp.x * .05 + aAux * 1.3) * w * 0.10 * (1. + aAux);
  } else if (uAnim == 3) { // méduse : aAux 0..1 cloche, 2..3 tentacules
    if (aAux < 1.5) { float pu = sin(t * 2.2 + ph); p.xz *= 1. + 0.13 * pu * (1. - aAux); p.y *= 1. - 0.08 * pu; }
    else { float k = aAux - 2.; p.x += sin(t * 1.6 + ph + k * 4.) * k * 0.25; p.z += cos(t * 1.3 + ph + k * 3.) * k * 0.25; }
  } else if (uAnim == 4) { // raie : ailes le long de Z
    float az = abs(p.z); p.y += sin(t * 1.6 + ph - az * 1.6) * pow(az, 1.3) * 0.28;
  } else if (uAnim == 5) { // tortue / nageoires : aAux poids de nageoire
    p.y += sin(t * 1.8 + ph) * aAux * 0.35; p.x += cos(t * 1.8 + ph) * aAux * 0.15;
  } else if (uAnim == 6) { // serpent géant : le long de X
    p.z += sin(t * 1.1 + ph - p.x * 0.09) * 2.2 * smoothstep(-0.2, 1., aAux);
    p.y += cos(t * 0.8 + ph - p.x * 0.07) * 0.9 * aAux;
  } else if (uAnim == 7) { // calmar / pieuvre : tentacules aAux >= 1
    if (aAux > 0.99) { float k = aAux - 1.; p.y += sin(t * 2. + ph + k * 5.) * k * 0.6; p.z += cos(t * 1.7 + ph + k * 4.) * k * 0.6; }
    else { p.xz *= 1. + 0.06 * sin(t * 2. + ph); }
  }
  vec3 wp = qrot(iQ, p * iPS.w) + iPS.xyz;
  vPos = wp; vNor = qrot(iQ, n); vCol = vec4(aCol.rgb * iT.rgb, aCol.a); vAux = aAux;
  gl_Position = uVP * vec4(wp, 1.);
}`;
const FS_OBJ = COMMUN + `
in vec3 vPos; in vec3 vNor; in vec4 vCol; in float vAux;
uniform float uEmisMul, uBrill, uOpac; uniform vec3 uEmisCol;
out vec4 o;
void main(){
  float ln = length(vNor); vec3 N = ln > 1e-5 ? vNor / ln : vec3(0., 1., 0.); if (dot(N, uCam - vPos) < 0.) N = -N;
  float e = vCol.a * uEmisMul;
  vec3 base = vCol.rgb;
  // grain de surface discret
  base *= 0.92 + 0.08 * bruit(vPos.xz * 3. + vPos.y * 2.);
  vec3 c = eclairer(vPos, N, base, 0., uBrill);
  c += mix(base, uEmisCol, step(0.001, dot(uEmisCol, vec3(1)))) * e;
  o = vec4(milieu(c, vPos), uOpac);
}`;

// Relief : grille centrée sur la caméra, hauteurs lues dans une texture
const VS_SOL = `
layout(location=0) in vec2 aG;
uniform mat4 uVP; uniform vec2 uOrig; uniform float uPas; uniform highp sampler2D uH; uniform vec4 uMonde; // x0 z0 pas nx
out vec3 vPos; out vec3 vNor; out float vAO; out float vMat;
void main(){
  vec2 xz = uOrig + aG * uPas;
  ivec2 ts = textureSize(uH, 0);
  vec2 g = (xz - uMonde.xy) / uMonde.z;
  ivec2 ij = clamp(ivec2(floor(g + 0.5)), ivec2(0), ts - 1);
  vec4 h = texelFetch(uH, ij, 0);
  vPos = vec3(xz.x, h.x, xz.y);
  vNor = normalize(vec3(h.y, 1.0, h.z));
  vAO = fract(h.w); vMat = floor(h.w);
  gl_Position = uVP * vec4(vPos, 1.);
}`;
const FS_SOL = COMMUN + `
in vec3 vPos; in vec3 vNor; in float vAO; in float vMat;
uniform float uEveil, uUV; uniform vec3 uSources[3];
out vec4 o;
void main(){
  vec3 N = normalize(vNor);
  vec2 q = vPos.xz;
  float n1 = fbm3(q * 0.35), n2 = bruit(q * 2.3), n3 = bruit(q*9.);
  // détail : perturbation de la normale
  N = normalize(N + vec3(bruit(q*1.7)-.5, 0., bruit(q*1.7+9.)-.5) * 0.35 + vec3(n3-.5,0.,bruit(q*9.+3.)-.5)*0.12);
  float pente = 1. - N.y;
  vec3 sable = mix(vec3(.62,.55,.42), vec3(.74,.67,.53), n1) * (0.86 + 0.14 * n2);
  vec3 recif = mix(vec3(.62,.50,.44), vec3(.78,.62,.52), n1);
  vec3 roche = mix(vec3(.30,.28,.26), vec3(.44,.40,.36), n2) * (0.8 + 0.4*n1);
  vec3 vase  = mix(vec3(.30,.29,.27), vec3(.40,.38,.34), n1);
  vec3 basalte = mix(vec3(.06,.055,.06), vec3(.14,.12,.12), n2);
  vec3 dalle = mix(vec3(.30,.34,.36), vec3(.42,.46,.47), n1);
  vec3 base; float emis = 0.;
  float m = vMat;
  if (m < 0.5) base = mix(sable, recif, smoothstep(.45,.75,n1));
  else if (m < 1.5) base = mix(sable * .9, vase, .5);
  else if (m < 2.5) base = vase;
  else if (m < 3.5) { base = basalte;
    float fis = smoothstep(.95, .995, 1. - abs(bruit(q*.6) - .5)*2.) * smoothstep(.3,.7,fbm3(q*.15));
    float pres = 0.; for (int k = 0; k < 3; k++) { vec2 dd = q - uSources[k].xz; pres += exp(-dot(dd, dd) / 1400.); }
    emis = fis * 3.0 * min(1., pres) * (0.7 + 0.3 * sin(uTemps * 1.3 + q.x * .2)); }
  else { // dalles de la cité
    vec2 c = fract(q / 6.) - .5; float joint = smoothstep(.47, .49, max(abs(c.x), abs(c.y)));
    base = mix(dalle, dalle*.45, joint);
    vec2 cel = floor(q / 18.); vec2 r = fract(q / 18.) - .5;
    float ang = atan(r.y, r.x), hh = h12(cel);
    float arc = step(.5, fract(ang / 6.2831 * 3. + hh)) * step(.72, hh);
    float rune = smoothstep(.025, .0, abs(length(r) - .3)) * arc;
    float glyphe = step(.86, h12(floor(q / 1.5))) * step(.6, hh) * smoothstep(.35, .2, length(r));
    float pulse = 0.65 + 0.35 * sin(uTemps * .8 + hh * 20.);
    emis = (rune * 1.2 + glyphe * 0.5 + joint * 0.03) * pulse * (uEveil * 0.9 + uUV * 0.7);
  }
  base = mix(base, roche, smoothstep(0.35, 0.65, pente));
  base *= mix(0.55, 1.0, vAO);
  vec3 c = eclairer(vPos, N, base, 0., 0.08);
  vec3 ce = m > 3.5 ? vec3(.2, 1., .95) : vec3(1., .35, .08);
  c += ce * emis;
  o = vec4(milieu(c, vPos), 1.);
}`;

// Fond : l'eau à l'infini, fenêtre de Snell, ciel
const VS_ECRAN = `
const vec2 P[3] = vec2[3](vec2(-1,-1), vec2(3,-1), vec2(-1,3));
out vec2 vUV;
void main(){ vec2 p = P[gl_VertexID]; vUV = p * .5 + .5; gl_Position = vec4(p, 0.9999, 1.); }`;
const FS_FOND = COMMUN + `
in vec2 vUV; uniform mat4 uInvVP; out vec4 o;
void main(){
  vec4 w = uInvVP * vec4(vUV * 2. - 1., 1., 1.); vec3 dir = normalize(w.xyz / w.w - uCam);
  if (uAir > 0.5) {
    float h = clamp(dir.y, 0., 1.);
    vec3 c = mix(uCielB, uCielH, pow(h, .42));
    c = mix(c, vec3(1.25, .78, .55), exp(-h * 18.) * .35);
    float s = max(dot(dir, uSolDir), 0.);
    c += uSolCol * (pow(s, 1400.) * 60. + pow(s, 40.) * .25 + pow(s, 6.) * .12);
    float nu = fbm3(dir.xz / max(h, .04) * .7 + uTemps * .005);
    c = mix(c, mix(vec3(1.1, .55, .35), vec3(.35, .3, .4), h * 2.), smoothstep(.55, .8, nu) * smoothstep(.0, .08, h) * .55);
    if (dir.y < 0.) c = uCielB * 0.5;
    o = vec4(c, 1.); return;
  }
  vec3 c = diffusionEau(dir, 1e4);
  float prof = max(0., -uCam.y);
  // fenêtre de Snell : le ciel vu d'en dessous
  float cw = smoothstep(0.62, 0.70, dir.y);
  vec3 ciel = uSolCol * 0.9 * exp(-uSigma * prof * 1.1) * (0.6 + 0.4 * bruit(dir.xz / max(dir.y, .1) * 3. + uTemps * .3));
  c = mix(c, c + ciel, cw);
  float s = max(dot(dir, uSolDir), 0.);
  c += uSolCol * exp(-uSigma * prof) * (pow(s, 60.) * 3. + pow(s, 6.) * 0.25);
  o = vec4(c, 1.);
}`;

// Surface de l'océan (vue d'en haut et d'en bas)
const VS_MER = `
layout(location=0) in vec2 aG;
uniform mat4 uVP; uniform vec2 uOrig; uniform float uPas, uT, uLoin; uniform vec3 uCamM;
out vec3 vPos; out vec3 vNor;
vec3 vague(vec2 p, vec2 d, float A, float L, float sp, inout vec3 n){
  float k = 6.2831 / L, f = k * (dot(d, p) - sp * uT), q = 0.5;
  n.xz -= d * k * A * cos(f); return vec3(d.x * q * A * cos(f), A * sin(f), d.y * q * A * cos(f));
}
void main(){
  vec2 xz = uOrig + aG * uPas; vec3 n = vec3(0,1,0), o = vec3(0);
  float dc = length(xz - uCamM.xz);
  if (uLoin > 0.5) { vPos = vec3(xz.x, -0.15 - 0.8 * step(dc, 230.), xz.y); vNor = vec3(0, 1, 0); gl_Position = uVP * vec4(vPos, 1.); return; }
  o += vague(xz, normalize(vec2(1,.3)), .55, 38., 4.5, n);
  o += vague(xz, normalize(vec2(-.4,1)), .32, 21., 3.4, n);
  o += vague(xz, normalize(vec2(.8,-.7)), .16, 9., 2.4, n);
  o += vague(xz, normalize(vec2(.2,.9)), .07, 4.3, 1.7, n);
  vPos = vec3(xz.x, 0., xz.y) + o; vNor = normalize(n);
  gl_Position = uVP * vec4(vPos, 1.);
}`;
const FS_MER = COMMUN + `
in vec3 vPos; in vec3 vNor; out vec4 o;
void main(){
  vec3 N = normalize(vNor + vec3(bruit(vPos.xz*.7+uTemps*.4)-.5, 0., bruit(vPos.xz*.7-uTemps*.35+5.)-.5) * .25);
  vec3 Vv = normalize(uCam - vPos); float L = length(uCam - vPos);
  if (uCam.y > vPos.y) {
    float fr = 0.02 + 0.98 * pow(1. - max(dot(N, Vv), 0.), 5.);
    vec3 r = reflect(-Vv, N); r.y = abs(r.y);
    vec3 ciel = mix(uCielB, uCielH, pow(clamp(r.y,0.,1.), .5));
    float s = max(dot(r, uSolDir), 0.);
    vec3 spec = uSolCol * (pow(s, 900.) * 7. + pow(s, 70.) * .18);
    vec3 fondEau = vec3(.004, .05, .075) * (0.7 + 0.6 * max(dot(N, uSolDir), 0.));
    float ecume = smoothstep(.78, .98, bruit(vPos.xz * .5 + uTemps * .2) * (vPos.y + .5)) * .5;
    vec3 c = mix(fondEau, ciel * .8, fr) + spec + ecume * vec3(.8);
    c = mix(c, uCielB * 0.9, 1. - exp(-L * 0.00035));
    o = vec4(c, 1.);
  } else {
    // vue de dessous : réflexion totale au-delà de l'angle critique
    float ct = max(dot(-N, Vv), 0.);
    float tir = smoothstep(.62, .72, ct);
    vec3 transmis = uSolCol * 0.9 * (0.7 + 0.5 * bruit(vPos.xz * .8 + uTemps));
    vec3 reflechi = uInsB * 1.6;
    vec3 c = mix(reflechi, transmis, tir);
    o = vec4(milieu(c, vPos), 1.);
  }
}`;

// Faisceaux des projecteurs (volumétrique simulé)
const VS_FAIS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in float aAux;
layout(location=4) in vec4 iPS; layout(location=5) in vec4 iQ; layout(location=6) in vec4 iT;
uniform mat4 uVP; out vec3 vPos; out vec3 vNor; out float vT;
vec3 qrot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){ vec3 wp = qrot(iQ, aPos * iPS.w) + iPS.xyz; vPos = wp; vNor = qrot(iQ, aNor); vT = aAux; gl_Position = uVP * vec4(wp, 1.); }`;
const FS_FAIS = COMMUN + `
in vec3 vPos; in vec3 vNor; in float vT; uniform float uForce; uniform vec3 uCoul; out vec4 o;
void main(){
  vec3 Vv = normalize(uCam - vPos); float L = length(uCam - vPos);
  float a = pow(abs(dot(normalize(vNor), Vv)), 1.7) * pow(1. - vT, 2.2) * smoothstep(0., .05, vT);
  float grain = 0.8 + 0.2 * bruit(vPos.xz * .5 + vPos.y * .3 + uTemps * .2);
  vec3 c = uCoul * a * uForce * grain * exp(-uSigma * L * .7);
  o = vec4(c, 1.);
}`;

// Neige marine, bulles, étincelles (sprites)
const VS_NEIGE = `
layout(location=0) in vec4 aS; // graine xyz, taille
uniform mat4 uVP; uniform vec3 uCam; uniform float uT, uBoite, uPx;
out vec3 vPos; out float vA;
void main(){
  vec3 derive = vec3(sin(uT*.07 + aS.x*20.)*1.5, -uT * 0.18, cos(uT*.05 + aS.z*20.)*1.5);
  vec3 p = uCam + (fract(aS.xyz + (derive - uCam) / uBoite) - .5) * uBoite;
  vPos = p; vec4 c = uVP * vec4(p, 1.); gl_Position = c;
  float d = length(p - uCam);
  gl_PointSize = clamp(uPx * aS.w / max(c.w, .1), 1., 24.);
  vA = smoothstep(uBoite * .5, uBoite * .3, d) * smoothstep(0.3, 1.2, d);
}`;
const FS_NEIGE = COMMUN + `
in vec3 vPos; in float vA; out vec4 o;
void main(){
  vec2 c = gl_PointCoord - .5; float r = dot(c, c); if (r > .25) discard;
  float f = exp(-r * 14.);
  vec3 L = (uAmbH + uAmbB) * 0.9 + uSolCol * exp(-uSigma * max(0.,-vPos.y) * .5) * 0.15;
  if (uSpOn > 0.) for (int i = 0; i < 2; i++) { vec3 l = vPos - uSpP[i]; float d = length(l); l /= max(d,1e-3);
    float cc = smoothstep(uSpCos, mix(uSpCos, 1., .45), dot(l, uSpD[i])); L += uSpC * uSpOn * cc / (1. + 0.0045*d*d) * exp(-uSigma * d * .75) * 2.2; }
  for (int i = 0; i < 8; i++) { if (i >= uNbPt) break; float d = length(uPtP[i].xyz - vPos); float a = max(0., 1. - d / uPtP[i].w); L += uPtC[i] * a * a * 1.5; }
  vec3 cc = vec3(.85, .9, 1.) * L * f * vA;
  float Ld = length(uCam - vPos); cc *= exp(-uSigma * Ld);
  o = vec4(cc, 1.);
}`;
const VS_SPRITE = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; // xyz taille / rgb type
uniform mat4 uVP; uniform float uPx;
out vec4 vC; out vec3 vPos;
void main(){ vec4 c = uVP * vec4(aP.xyz, 1.); gl_Position = c; vPos = aP.xyz; vC = aC; gl_PointSize = clamp(uPx * aP.w / max(c.w, .1), 1., 128.); }`;
const FS_SPRITE = COMMUN + `
in vec4 vC; in vec3 vPos; out vec4 o;
void main(){
  vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5) discard;
  float a;
  if (vC.a < 0.5) a = smoothstep(.5, .38, r) * (0.18 + smoothstep(.3, .45, r) * .9 + smoothstep(.22,.0,length(c-vec2(-.13,-.13)))*.9); // bulle
  else if (vC.a < 1.5) { float st = max(0., 1. - abs(c.x) * 12.) * max(0., 1. - abs(c.y) * 2.) + max(0., 1. - abs(c.y) * 12.) * max(0., 1. - abs(c.x) * 2.); a = exp(-r * r * 40.) + st * .8; } // étincelle
  else a = exp(-r * r * 18.); // lueur
  vec3 col = vC.rgb * a;
  if (vC.a < 0.5) col *= (uAmbH + uAmbB + uSolCol * exp(-uSigma * max(0.,-vPos.y) * .5) * .2) * 2.5 + vec3(.02);
  col *= exp(-uSigma * length(uCam - vPos) * .8);
  o = vec4(col, 1.);
}`;

// Rayons de soleil (puits de lumière)
const VS_RAYON = `
layout(location=0) in vec4 aR; // x z largeur phase
uniform mat4 uVP; uniform vec3 uCam; uniform float uT, uH;
out float vU; out float vV; out float vPh; out vec3 vPos;
void main(){
  int k = gl_VertexID % 6; vec2 q = vec2[6](vec2(0,0), vec2(1,0), vec2(1,1), vec2(0,0), vec2(1,1), vec2(0,1))[k];
  vec3 base = vec3(aR.x, 0., aR.y);
  vec3 dir = normalize(vec3(.18, -1., .12));
  vec3 cotes = normalize(cross(dir, uCam - base)) * aR.z;
  vec3 p = base + dir * q.y * uH + cotes * (q.x - .5);
  vPos = p; vU = q.x; vV = q.y; vPh = aR.w;
  gl_Position = uVP * vec4(p, 1.);
}`;
const FS_RAYON = COMMUN + `
in float vU; in float vV; in float vPh; in vec3 vPos; uniform float uForce; out vec4 o;
void main(){
  float bord = sin(vU * 3.14159); bord *= bord;
  float n = bruit(vec2(vU * 3. + vPh * 10., uTemps * .25 + vPh)) * .7 + .3;
  float a = bord * n * smoothstep(0., .08, vV) * (1. - vV) * uForce * (0.5 + 0.5 * sin(uTemps * .4 + vPh * 6.));
  vec3 c = uSolCol * exp(-uSigma * max(0., -vPos.y) * .6) * a * .09;
  c *= exp(-uSigma * length(uCam - vPos) * .5);
  o = vec4(c, 1.);
}`;

// Post-traitement
const FS_SEUIL = `in vec2 vUV; uniform sampler2D uTex; uniform float uSeuil; out vec4 o;
void main(){ vec2 px = 1. / vec2(textureSize(uTex, 0));
  vec3 c = vec3(0);
  for (int i = 0; i < 4; i++) { vec3 t = texture(uTex, vUV + px * vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.)).rgb; float m = max(t.r, max(t.g, t.b)); if (!(m < 1e4) || !(min(t.r, min(t.g, t.b)) > -1.)) t = vec3(0); c += t * .25; }
  float b = max(c.r, max(c.g, c.b)); float k = max(b - uSeuil, 0.) / max(b, 1e-4); o = vec4(min(c * k, vec3(40.)), 1.); }`;
const FS_BAS = `in vec2 vUV; uniform sampler2D uTex; out vec4 o;
void main(){ vec2 px = 1. / vec2(textureSize(uTex, 0));
  o = vec4((texture(uTex, vUV).rgb * 4. + texture(uTex, vUV + px * vec2(-1,-1)).rgb + texture(uTex, vUV + px * vec2(1,-1)).rgb + texture(uTex, vUV + px * vec2(-1,1)).rgb + texture(uTex, vUV + px * vec2(1,1)).rgb) / 8., 1.); }`;
const FS_HAUT = `in vec2 vUV; uniform sampler2D uTex; out vec4 o;
void main(){ vec2 px = 1. / vec2(textureSize(uTex, 0)) * 1.5; vec3 c = vec3(0);
  c += texture(uTex, vUV + px * vec2(-1, 0)).rgb * 2.; c += texture(uTex, vUV + px * vec2(1, 0)).rgb * 2.; c += texture(uTex, vUV + px * vec2(0, -1)).rgb * 2.; c += texture(uTex, vUV + px * vec2(0, 1)).rgb * 2.;
  c += texture(uTex, vUV + px * vec2(-1,-1)).rgb; c += texture(uTex, vUV + px * vec2(1,-1)).rgb; c += texture(uTex, vUV + px * vec2(-1,1)).rgb; c += texture(uTex, vUV + px * vec2(1,1)).rgb;
  o = vec4(c / 12., 1.); }`;
const FS_FINAL = `in vec2 vUV; uniform sampler2D uTex, uBloom; uniform float uExpo, uBloomF, uT, uVign, uSat, uFlash, uDegat, uGrain, uOndule, uNoir;
uniform vec3 uLift, uGain; uniform vec3 uFlashCol; out vec4 o;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 uv = vUV;
  uv += vec2(sin(uv.y * 22. + uT * 1.3), cos(uv.x * 18. + uT * 1.1)) * 0.0009 * uOndule;
  vec2 d = uv - .5; float r2 = dot(d, d);
  float ab = 0.0025 * r2 * 4.;
  vec3 c = vec3(texture(uTex, uv + d * ab).r, texture(uTex, uv).g, texture(uTex, uv - d * ab).b);
  if (!(max(c.r, max(c.g, c.b)) < 1e4) || !(min(c.r, min(c.g, c.b)) > -1.)) c = vec3(0.02, 0.03, 0.04);
  vec3 bl = texture(uBloom, uv).rgb; if (!(max(bl.r, max(bl.g, bl.b)) < 1e4)) bl = vec3(0);
  c += bl * uBloomF;
  c *= uExpo;
  c = aces(c);
  c = pow(c, vec3(1. / 2.2));
  c = c * uGain + uLift * (1. - c);
  float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, uSat);
  c *= 1. - uVign * smoothstep(.15, .75, r2 * 1.6);
  c = mix(c, vec3(1., .1, .08) * (0.4 + l), uDegat * smoothstep(.1, .6, r2 * 2.) * .7);
  c += (h(gl_FragCoord.xy + fract(uT) * 517.) - .5) * uGrain;
  c = mix(c, uFlashCol, uFlash);
  c *= 1. - uNoir;
  o = vec4(c, 1.);
}`;

AB.creerShaders = function () {
  AB.sh = {
    obj: AB.programme(VS_OBJ, FS_OBJ),
    sol: AB.programme(VS_SOL, FS_SOL),
    fond: AB.programme(VS_ECRAN, FS_FOND),
    mer: AB.programme(VS_MER, FS_MER),
    fais: AB.programme(VS_FAIS, FS_FAIS),
    neige: AB.programme(VS_NEIGE, FS_NEIGE),
    sprite: AB.programme(VS_SPRITE, FS_SPRITE),
    rayon: AB.programme(VS_RAYON, FS_RAYON),
    seuil: AB.programme(VS_ECRAN, FS_SEUIL),
    bas: AB.programme(VS_ECRAN, FS_BAS),
    haut: AB.programme(VS_ECRAN, FS_HAUT),
    final: AB.programme(VS_ECRAN, FS_FINAL),
  };
};

// Envoie les uniformes d'éclairage communs à un programme
AB.envoyerEclairage = function (p, E) {
  p.f("uCam", E.cam).f("uTemps", E.temps).f("uSolDir", E.solDir).f("uSolCol", E.solCol).f("uAmbH", E.ambH).f("uAmbB", E.ambB)
    .f("uSigma", E.sigma).f("uInsH", E.insH).f("uInsB", E.insB).f("uAir", E.air).f("uCaus", E.caus)
    .f("uSpC", E.spC).f("uSpCos", E.spCos).f("uSpOn", E.spOn).f("uHalo", E.halo).f("uCielH", E.cielH).f("uCielB", E.cielB);
  const gl = AB.gl;
  gl.uniform3fv(p.loc("uSpP[0]"), E.spP); gl.uniform3fv(p.loc("uSpD[0]"), E.spD);
  gl.uniform4fv(p.loc("uPtP[0]"), E.ptP); gl.uniform3fv(p.loc("uPtC[0]"), E.ptC); p.i("uNbPt", E.nbPt);
};

// Grille plate (relief, mer)
AB.grille = function (n) {
  const gl = AB.gl, v = new Float32Array((n + 1) * (n + 1) * 2), idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { v[(j * (n + 1) + i) * 2] = i; v[(j * (n + 1) + i) * 2 + 1] = j; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, n: idx.length, cotes: n };
};

// Nuage de points (neige marine / rayons)
AB.points = function (data, comps) {
  const gl = AB.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  let off = 0; const stride = comps.reduce((a, b) => a + b, 0) * 4;
  comps.forEach((c, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, 0); off += c * 4; });
  gl.bindVertexArray(null);
  return { vao, vb, n: data.length / (stride / 4), stride };
};
AB.majPoints = function (pt, data, n) { const gl = AB.gl; gl.bindBuffer(gl.ARRAY_BUFFER, pt.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * pt.stride / 4); };

})(window.AB);
