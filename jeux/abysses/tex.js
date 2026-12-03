// =========================================================
// ABYSSES — textures générées (peaux, écailles, nageoires,
// coque du sous-marin, coraux…) : couleur + relief (normal map)
// =========================================================
import * as THREE from "three";

const AB = window.AB;
export const toile = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mel = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// remplit pixel par pixel (u, v dans 0..1) -> [r,g,b,(a)] 0..255, et hauteur 0..1 optionnelle
export function peindre(w, h, fn) {
  const c = toile(w, h), ctx = c.getContext("2d"), img = ctx.createImageData(w, h), hauteur = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = fn(x / w, y / h, x, y), k = (y * w + x) * 4;
    img.data[k] = r[0]; img.data[k + 1] = r[1]; img.data[k + 2] = r[2]; img.data[k + 3] = r[3] ?? 255;
    hauteur[y * w + x] = r[4] ?? 0.5;
  }
  ctx.putImageData(img, 0, 0);
  return { c, hauteur, w, h };
}
// normal map à partir d'une carte de hauteur
export function normale(hauteur, w, h, force = 2, boucle = true) {
  const c = toile(w, h), ctx = c.getContext("2d"), img = ctx.createImageData(w, h);
  const H = (x, y) => { if (boucle) { x = (x + w) % w; y = (y + h) % h; } else { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); } return hauteur[y * w + x]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * force, dy = (H(x, y + 1) - H(x, y - 1)) * force;
    const l = Math.hypot(dx, dy, 1), k = (y * w + x) * 4;
    img.data[k] = (-dx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
export function texture(c, srgb = true, rep = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.needsUpdate = true;
  return t;
}

/* ---------- Écailles ---------- */
// motif d'écailles en quinconce : hauteur et liseré
function ecailles(u, v, nu, nv) {
  const x = u * nu, y = v * nv, ly = Math.floor(y), dx = (ly % 2) * 0.5, fx = (x + dx) % 1, fy = y % 1;
  const d = Math.hypot((fx - 0.5) * 1.1, (fy - 0.15) * 0.9);
  const hh = clamp01(1 - d * 1.6);
  const bord = d > 0.42 && d < 0.55 ? 1 : 0;
  return [hh, bord];
}

/* ---------- Peaux de poissons ----------
   u : 0 = museau -> 1 = queue ; v : tour du corps (0.25 = dos, 0.75 = ventre) */
const MOTIFS = {
  clown: (u, v) => { const b = (u > 0.18 && u < 0.27) || (u > 0.47 && u < 0.57) || (u > 0.82 && u < 0.87); const e = !b && ((u > 0.16 && u < 0.29) || (u > 0.45 && u < 0.59) || (u > 0.8 && u < 0.89)); return b ? hex("#fbfbf6") : e ? hex("#17110c") : mel(hex("#ff7a12"), hex("#ff5a08"), Math.abs(Math.sin(v * 6.28))); },
  chirurgien: (u, v) => { const dos = Math.sin(v * 6.283); if (u > 0.86) return hex("#ffd21a"); const tache = u > 0.25 && u < 0.82 && dos > 0.05 && dos < 0.75 + Math.sin(u * 9) * 0.15; const oeilBande = u > 0.32 && u < 0.62 && Math.abs(dos - 0.15) < 0.1; return tache && !oeilBande ? hex("#0b1230") : mel(hex("#1a4dff"), hex("#3f7dff"), clamp01(-dos)); },
  sardine: (u, v) => { const dos = Math.sin(v * 6.283); const t = clamp01(0.5 - dos * 0.9); const pts = dos > 0.1 && dos < 0.45 && Math.sin(u * 60) > 0.92 && u < 0.6 ? 0.6 : 0; return mel(mel(hex("#1d4f7a"), hex("#e8f1f6"), t), hex("#102030"), pts); },
  perroquet: (u, v) => { const dos = Math.sin(v * 6.283); const zig = Math.sin(u * 40 + dos * 4) > 0.6; return zig ? hex("#ff8fc0") : mel(hex("#19c2a0"), hex("#3fe0c0"), clamp01(dos * 0.5 + 0.5)); },
  merou: (u, v) => { const n = AB.fbm(u * 14, v * 10, 4); const t = n > 0.55 ? 0.8 : 0.2; return mel(hex("#4a2e1e"), hex("#b48a5e"), t + Math.sin(v * 6.283) * -0.1); },
  hache: (u, v) => { const dos = Math.sin(v * 6.283); return mel(hex("#d9e3ea"), hex("#5d6e7c"), clamp01(dos)); },
  lanterne: (u, v) => mel(hex("#151a26"), hex("#2a3446"), clamp01(-Math.sin(v * 6.283) * 0.5 + 0.3)),
  chimere: (u, v) => { const dos = Math.sin(v * 6.283); return mel(mel(hex("#9b93a6"), hex("#e2dbe6"), clamp01(-dos)), hex("#6d6478"), AB.bruit(u * 30, v * 20) > 0.75 ? 0.4 : 0); },
  requin: (u, v) => { const dos = Math.sin(v * 6.283); if (dos < -0.1) return hex("#e9eef0"); const grille = Math.abs(Math.sin(u * 46)) < 0.12 || Math.abs(Math.sin(v * 70)) < 0.08; const point = AB.bruit(u * 70, v * 50) > 0.72; return point ? hex("#eef4f6") : grille && u > 0.15 ? hex("#9fb2bc") : mel(hex("#2f4656"), hex("#47616f"), AB.bruit(u * 6, v * 4)); },
  baudroie: (u, v) => mel(hex("#120d10"), hex("#2f2428"), AB.fbm(u * 20, v * 12, 3)),
  lumivore: (u, v) => (Math.abs(Math.sin(u * 22 + v * 3)) > 0.85 ? hex("#58f6ff") : hex("#140f2c")),
  crevette: (u, v) => mel(hex("#ffe1d6"), hex("#ff7b62"), clamp01(u * 0.8 + Math.abs(Math.sin(u * 30)) * 0.2)),
};
const BRILLANT = { sardine: 1, hache: 1, chirurgien: 0.3 };
const EMISSIF = {
  hache: (u, v) => (Math.sin(v * 6.283) < -0.55 && Math.sin(u * 44) > 0.55 ? 1 : 0),
  lanterne: (u, v) => (Math.sin(v * 6.283) < -0.2 && Math.sin(u * 34 + v * 3) > 0.8 ? 1 : 0),
  lumivore: (u, v) => (Math.abs(Math.sin(u * 22 + v * 3)) > 0.85 ? 1 : 0),
};
const cache = {};
export function peau(esp) {
  if (cache["p" + esp]) return cache["p" + esp];
  const w = 512, h = 256, motif = MOTIFS[esp] || MOTIFS.sardine, em = EMISSIF[esp];
  const nu = esp === "requin" ? 120 : esp === "baudroie" ? 50 : 70, nv = esp === "requin" ? 60 : 36;
  const p = peindre(w, h, (u, v) => {
    const c = motif(u, v), [hh, bord] = ecailles(u, v, nu, nv);
    const k = 0.86 + hh * 0.16 - bord * 0.12, ligne = Math.abs(Math.sin(v * 6.283) - 0.15) < 0.01 && u > 0.2 && u < 0.9 ? 0.8 : 1;
    const ouie = Math.abs(u - 0.24 - Math.cos(v * 6.283) * 0.01) < 0.006 ? 0.65 : 1;
    return [c[0] * k * ligne * ouie, c[1] * k * ligne * ouie, c[2] * k * ligne * ouie, 255, esp === "baudroie" ? AB.fbm(u * 40, v * 30, 3) : hh * 0.6 + (ouie < 1 ? -0.4 : 0)];
  });
  let emis = null;
  if (em) emis = texture(peindre(256, 128, (u, v) => { const e = em(u, v); return [e * 255, e * 255, e * 255]; }).c);
  const r = { map: texture(p.c), normalMap: texture(normale(p.hauteur, w, h, esp === "requin" ? 4 : 2.2), false), emissiveMap: emis, brillant: BRILLANT[esp] || 0 };
  return (cache["p" + esp] = r);
}
// nageoire translucide avec rayons
export function nageoire(couleur, bord) {
  const k = "n" + couleur + (bord || "");
  if (cache[k]) return cache[k];
  const c1 = hex(couleur), c2 = hex(bord || couleur);
  const p = peindre(256, 256, (u, v) => {
    const ray = Math.abs(Math.sin(u * 80)) ** 6, t = v;
    const c = mel(c1, c2, t);
    const a = 150 + ray * 90 - t * 40;
    return [c[0] * (0.85 + ray * 0.3), c[1] * (0.85 + ray * 0.3), c[2] * (0.85 + ray * 0.3), a, ray];
  });
  return (cache[k] = { map: texture(p.c), normalMap: texture(normale(p.hauteur, 256, 256, 1.5), false) });
}
export function oeil(iris = "#c9a227") {
  const k = "o" + iris;
  if (cache[k]) return cache[k];
  const ci = hex(iris);
  const p = peindre(128, 128, (u, v) => {
    // projection sphérique : u = longitude, v = latitude ; la pupille regarde vers +X (u ~ 0)
    const lon = (u < 0.5 ? u : u - 1) * 6.283, lat = (v - 0.5) * 3.1416;
    const d = Math.hypot(lon, lat);
    if (d < 0.55) return [6, 6, 8];
    if (d < 1.0) { const s = 0.7 + 0.3 * Math.sin(Math.atan2(lat, lon) * 24); return [ci[0] * s, ci[1] * s, ci[2] * s]; }
    if (d < 1.08) return [20, 18, 14];
    return [210, 205, 190];
  });
  return (cache[k] = texture(p.c));
}

/* ---------- Tortue, raie, méduse, calmar ---------- */
export function carapace() {
  if (cache.carapace) return cache.carapace;
  const pts = []; const r = AB.graine(5); for (let i = 0; i < 26; i++) pts.push([r(), r()]);
  const p = peindre(512, 512, (u, v) => {
    let d1 = 9, d2 = 9;
    for (const [x, y] of pts) for (const ox of [-1, 0, 1]) { const d = Math.hypot(u - x - ox, (v - y) * 1.0); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const bord = d2 - d1, sillon = clamp01(bord * 18);
    const rayons = Math.sin(Math.atan2(v - 0.5, u - 0.5) * 30 + d1 * 40) * 0.5 + 0.5;
    const base = mel(hex("#3d4a22"), hex("#8a6a32"), clamp01(rayons * 0.6 + AB.fbm(u * 8, v * 8, 3) * 0.5));
    const k = 0.45 + sillon * 0.55;
    return [base[0] * k, base[1] * k, base[2] * k, 255, sillon * 0.8 + AB.bruit(u * 60, v * 60) * 0.1];
  });
  return (cache.carapace = { map: texture(p.c), normalMap: texture(normale(p.hauteur, 512, 512, 6), false) });
}
export function peauTachee(c1, c2, freq = 20, seuil = 0.6) {
  const k = "t" + c1 + c2 + freq;
  if (cache[k]) return cache[k];
  const a = hex(c1), b = hex(c2);
  const p = peindre(256, 256, (u, v) => { const n = AB.fbm(u * freq, v * freq, 4); const t = n > seuil ? 1 : 0; const c = mel(a, b, t * 0.8 + AB.bruit(u * 90, v * 90) * 0.2); return [...c, 255, n]; });
  return (cache[k] = { map: texture(p.c, true, true), normalMap: texture(normale(p.hauteur, 256, 256, 3), false, true) });
}
export function dosManta(spectre) {
  const k = "manta" + (spectre ? 1 : 0);
  if (cache[k]) return cache[k];
  const p = peindre(512, 512, (u, v) => {
    // u : avant -> arrière, v : aile gauche -> aile droite
    const ep = Math.abs(v - 0.5) * 2;
    if (spectre) { const bord = ep > 0.85 ? 1 : 0; const veine = Math.abs(Math.sin(ep * 30 + u * 6)) > 0.95 ? 0.6 : 0; return [10 + veine * 60, 40 + veine * 180 + bord * 160, 70 + veine * 200 + bord * 180, 255]; }
    const epaule = Math.hypot((u - 0.35) * 2, (ep - 0.45) * 1.5) < 0.25 && ep > 0.2 ? 1 : 0;
    const n = AB.fbm(u * 12, v * 12, 3);
    const c = epaule ? mel(hex("#d9dcdf"), hex("#1a1d22"), clamp01((ep - 0.2) * 3)) : mel(hex("#14171c"), hex("#2b3038"), n);
    return [...c, 255, n * 0.4];
  });
  return (cache[k] = { map: texture(p.c), normalMap: texture(normale(p.hauteur, 512, 512, 1.5), false) });
}
export function cloche(c1, c2) {
  const k = "cl" + c1 + c2;
  if (cache[k]) return cache[k];
  const a = hex(c1), b = hex(c2);
  const p = peindre(256, 256, (u, v) => { const canal = Math.abs(Math.sin(u * 6.283 * 8)) ** 8; const rim = v > 0.86 ? 1 : 0; const c = mel(a, b, clamp01(canal * 0.6 + rim)); return [...c, 170 + canal * 60 + rim * 25, canal]; });
  return (cache[k] = { map: texture(p.c), normalMap: texture(normale(p.hauteur, 256, 256, 2), false) });
}

/* ---------- Coraux & flore ---------- */
export function polypes(c1, c2) {
  const k = "pol" + c1 + c2;
  if (cache[k]) return cache[k];
  const a = hex(c1), b = hex(c2);
  const p = peindre(256, 256, (u, v) => { const x = u * 24, y = v * 24, fx = (x + (Math.floor(y) % 2) * 0.5) % 1 - 0.5, fy = y % 1 - 0.5; const d = Math.hypot(fx, fy); const trou = d < 0.22 ? 1 : 0, bord = d < 0.36 ? 1 - d / 0.36 : 0; const c = mel(a, b, trou * 0.7 + AB.bruit(u * 20, v * 20) * 0.3); return [...c, 255, bord * 0.8 - trou * 0.6]; });
  return (cache[k] = { map: texture(p.c, true, true), normalMap: texture(normale(p.hauteur, 256, 256, 4), false, true) });
}
export function cerveau() {
  if (cache.cerveau) return cache.cerveau;
  const p = peindre(512, 512, (u, v) => { const g = Math.sin(u * 70 + Math.sin(v * 30) * 3 + AB.fbm(u * 6, v * 6, 2) * 8) ; const s = Math.abs(g); const c = mel(hex("#6d7a34"), hex("#e2cf86"), clamp01(s)); return [...c, 255, s]; });
  return (cache.cerveau = { map: texture(p.c, true, true), normalMap: texture(normale(p.hauteur, 512, 512, 5), false, true) });
}
export function lameKelp() {
  if (cache.kelp) return cache.kelp;
  const p = peindre(128, 512, (u, v) => {
    const forme = Math.sin(v * 3.1416) ** 0.6 * 0.5 * (0.85 + 0.15 * Math.sin(v * 40));
    const dans = Math.abs(u - 0.5) < forme;
    const nerv = Math.abs(Math.sin((u - 0.5) * 30 + v * 20)) > 0.9 ? 0.7 : 1;
    const c = mel(hex("#6b4f12"), hex("#c79a2c"), clamp01(v * 0.6 + AB.bruit(u * 8, v * 30) * 0.4));
    return [c[0] * nerv, c[1] * nerv, c[2] * nerv, dans ? 235 : 0, nerv < 1 ? 0.3 : 0.6];
  });
  return (cache.kelp = { map: texture(p.c), normalMap: texture(normale(p.hauteur, 128, 512, 1.5, false), false) });
}
export function treillis() {
  if (cache.treillis) return cache.treillis;
  const p = peindre(256, 256, (u, v) => { const a = Math.abs(Math.sin((u + v) * 3.1416 * 8)), b = Math.abs(Math.sin((u - v) * 3.1416 * 8)), c2 = Math.abs(Math.sin(v * 3.1416 * 16)); const m = Math.max(a > 0.93 ? 1 : 0, b > 0.93 ? 1 : 0, c2 > 0.95 ? 1 : 0); return [230, 240, 245, m ? 240 : 30, m]; });
  return (cache.treillis = { map: texture(p.c, true, true), normalMap: texture(normale(p.hauteur, 256, 256, 2), false, true) });
}

/* ---------- Sous-marin ---------- */
export function coqueNautile() {
  if (cache.coque) return cache.coque;
  const w = 1024, h = 512;
  const c = toile(w, h), ctx = c.getContext("2d");
  // peinture jaune patinée
  const p = peindre(w, h, (u, v) => {
    const n = AB.fbm(u * 30, v * 15, 4), raye = AB.bruit(u * 400, v * 4) > 0.86 ? 0.94 : 1;
    const panneau = (Math.abs((u * 12) % 1 - 0.5) > 0.493 || Math.abs((v * 6) % 1 - 0.5) > 0.49) ? 1 : 0;
    const rivet = (() => { const ru = (u * 12) % 1, rv = (v * 48) % 1; return (ru < 0.02 || ru > 0.98) && Math.hypot(0, rv - 0.5) < 0.2 ? 1 : 0; })();
    const base = mel(hex("#f2a91a"), hex("#ffc23a"), n);
    const sale = clamp01((AB.fbm(u * 8, v * 8, 3) - 0.6) * 3) * 0.25;
    const k = (1 - panneau * 0.35) * raye * (1 - sale);
    return [base[0] * k, base[1] * k, base[2] * k, 255, 0.5 - panneau * 0.4 + rivet * 0.5];
  });
  ctx.drawImage(p.c, 0, 0);
  // inscription
  ctx.save(); ctx.font = "700 46px Arial, sans-serif"; ctx.fillStyle = "rgba(20,25,30,.85)"; ctx.textBaseline = "middle";
  for (const [x, y, s] of [[0.42, 0.62, 1], [0.42, 0.12, -1]]) { ctx.save(); ctx.translate(x * w, y * h); ctx.scale(s, 1); ctx.fillText("NAUTILE", 0, 0); ctx.restore(); }
  ctx.font = "700 26px Arial"; ctx.fillStyle = "rgba(200,30,25,.9)"; ctx.fillText("BS-01", 0.6 * w, 0.62 * h + 34);
  ctx.restore();
  const rough = peindre(256, 128, (u, v) => { const n = AB.fbm(u * 20, v * 10, 3); const r = 90 + n * 90; return [r, r, r]; });
  return (cache.coque = { map: texture(c), normalMap: texture(normale(p.hauteur, w, h, 3), false), roughnessMap: texture(rough.c, false) });
}
export function metalBrosse() {
  if (cache.metal) return cache.metal;
  const p = peindre(256, 256, (u, v) => { const s = 150 + AB.bruit(u * 2, v * 200) * 60; return [s, s, s, 255, AB.bruit(u * 4, v * 300)]; });
  return (cache.metal = { roughnessMap: texture(p.c, false, true), normalMap: texture(normale(p.hauteur, 256, 256, 0.6), false, true) });
}
export function ecran() {
  if (cache.ecran) return cache.ecran;
  const c = toile(256, 128), ctx = c.getContext("2d");
  ctx.fillStyle = "#031018"; ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#3ff7ff"; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 0; x < 120; x++) ctx.lineTo(8 + x, 64 + Math.sin(x * 0.2) * 20 * Math.sin(x * 0.03)); ctx.stroke();
  ctx.fillStyle = "#ffcf4a"; ctx.font = "bold 20px monospace"; ctx.fillText("PROF 0412", 136, 40); ctx.fillStyle = "#7dffb0"; ctx.fillText("O2  98%", 136, 70); ctx.fillText("BAT 87%", 136, 100);
  return (cache.ecran = texture(c));
}
export function lueur(c1 = "#ffffff") {
  const k = "lu" + c1; if (cache[k]) return cache[k];
  const a = hex(c1);
  const p = peindre(128, 128, (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; const f = Math.max(0, 1 - d) ** 2.2; return [a[0], a[1], a[2], f * 255]; });
  return (cache[k] = texture(p.c));
}
export function pierreGravee() {
  if (cache.pierre) return cache.pierre;
  const p = peindre(512, 512, (u, v) => {
    const n = AB.fbm(u * 10, v * 10, 5);
    const glyphe = (() => { const gx = Math.floor(u * 8), gy = Math.floor(v * 8), fx = (u * 8) % 1, fy = (v * 8) % 1, hh = Math.abs(Math.sin(gx * 12.9 + gy * 78.2) * 43758.5) % 1; if (hh < 0.4) return 0; const cercle = Math.abs(Math.hypot(fx - 0.5, fy - 0.5) - 0.28) < 0.04; const barre = hh > 0.7 ? Math.abs(fx - 0.5) < 0.04 && fy > 0.2 && fy < 0.8 : Math.abs(fy - 0.5) < 0.04 && fx > 0.25 && fx < 0.75; return cercle || barre ? 1 : 0; })();
    const c = mel(hex("#4c575b"), hex("#8b9a9c"), n);
    const k = 1 - glyphe * 0.5;
    return [c[0] * k, c[1] * k, c[2] * k, 255, n * 0.6 - glyphe * 0.5];
  });
  const em = peindre(512, 512, (u, v) => { const gx = Math.floor(u * 8), gy = Math.floor(v * 8), fx = (u * 8) % 1, fy = (v * 8) % 1, hh = Math.abs(Math.sin(gx * 12.9 + gy * 78.2) * 43758.5) % 1; if (hh < 0.4) return [0, 0, 0]; const cercle = Math.abs(Math.hypot(fx - 0.5, fy - 0.5) - 0.28) < 0.04; const barre = hh > 0.7 ? Math.abs(fx - 0.5) < 0.04 && fy > 0.2 && fy < 0.8 : Math.abs(fy - 0.5) < 0.04 && fx > 0.25 && fx < 0.75; return cercle || barre ? [60, 240, 255] : [0, 0, 0]; });
  return (cache.pierre = { map: texture(p.c, true, true), normalMap: texture(normale(p.hauteur, 512, 512, 3), false, true), emissiveMap: texture(em.c, true, true) });
}
