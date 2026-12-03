// =========================================================
// ABYSSES — sons synthétisés (aucun fichier audio)
// Ambiance des profondeurs, moteur, sonar, scan, coque qui grince,
// nappes musicales qui changent avec les zones.
// =========================================================
"use strict";
(function (AB) {
const S = { ctx: null, actif: false, vol: 0.8 };
AB.son = S;
let maitre, ambiance, filtreAmb, moteurOsc, moteurGain, moteurFiltre, musique, musGain, bulleBruit;
S.demarrer = function () {
  if (S.ctx) { if (S.ctx.state === "suspended") S.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = (S.ctx = new AC());
  maitre = c.createGain(); maitre.gain.value = S.vol; maitre.connect(c.destination);
  const comp = c.createDynamicsCompressor(); comp.connect(maitre);
  S.sortie = comp;
  // réverbération (impulsion générée)
  const conv = c.createConvolver(), lg = c.sampleRate * 3.2, ir = c.createBuffer(2, lg, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < lg; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lg, 2.6); }
  conv.buffer = ir; const rev = c.createGain(); rev.gain.value = 0.55; conv.connect(rev); rev.connect(comp); S.rev = conv;
  // bruit brun pour l'ambiance
  const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = nb.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  S.bruitBuf = nb;
  ambiance = c.createBufferSource(); ambiance.buffer = nb; ambiance.loop = true;
  filtreAmb = c.createBiquadFilter(); filtreAmb.type = "lowpass"; filtreAmb.frequency.value = 500;
  S.gAmb = c.createGain(); S.gAmb.gain.value = 0.35;
  ambiance.connect(filtreAmb); filtreAmb.connect(S.gAmb); S.gAmb.connect(comp); S.gAmb.connect(conv); ambiance.start();
  // moteur
  moteurOsc = c.createOscillator(); moteurOsc.type = "sawtooth"; moteurOsc.frequency.value = 42;
  const o2 = c.createOscillator(); o2.type = "triangle"; o2.frequency.value = 84;
  moteurFiltre = c.createBiquadFilter(); moteurFiltre.type = "lowpass"; moteurFiltre.frequency.value = 180; moteurFiltre.Q.value = 3;
  moteurGain = c.createGain(); moteurGain.gain.value = 0;
  moteurOsc.connect(moteurFiltre); o2.connect(moteurFiltre); moteurFiltre.connect(moteurGain); moteurGain.connect(comp);
  moteurOsc.start(); o2.start(); S.o2 = o2;
  // musique : nappe d'accords
  musGain = c.createGain(); musGain.gain.value = 0.0; musGain.connect(comp); musGain.connect(conv);
  S.voix = [];
  for (let i = 0; i < 4; i++) {
    const o = c.createOscillator(), o3 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = "sawtooth"; o3.type = "sine"; o3.detune.value = 7; f.type = "lowpass"; f.frequency.value = 600; f.Q.value = 0.5; g.gain.value = 0.05;
    o.connect(f); o3.connect(f); f.connect(g); g.connect(musGain); o.start(); o3.start();
    S.voix.push({ o, o3, f, g });
  }
  S.actif = true;
  S.accord(0);
};
const ACCORDS = [
  [[57, 64, 69, 76], [53, 60, 65, 72], [55, 62, 67, 74], [52, 59, 64, 71]], // récif : lumineux
  [[50, 57, 62, 69], [46, 53, 58, 65], [48, 55, 60, 67], [45, 52, 57, 64]], // kelp
  [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 55]], // crépuscule
  [[38, 45, 50, 53], [34, 41, 46, 49], [36, 43, 48, 51], [33, 40, 45, 48]], // abysses
  [[40, 47, 52, 59], [43, 50, 55, 62], [38, 45, 50, 57], [45, 52, 57, 64]], // cité
];
const mf = (n) => 440 * Math.pow(2, (n - 69) / 12);
let zoneMus = 0, idxAcc = 0, prochain = 0;
S.accord = function (z) { zoneMus = z; };
S.maj = function (dt, etat) {
  if (!S.actif) return;
  const c = S.ctx, t = c.currentTime;
  maitre.gain.setTargetAtTime(etat.muet ? 0 : S.vol, t, 0.2);
  filtreAmb.frequency.setTargetAtTime(etat.surface ? 900 : 220 + Math.max(0, 500 - etat.prof * 0.15), t, 0.5);
  S.gAmb.gain.setTargetAtTime(etat.surface ? 0.25 : 0.38, t, 0.5);
  const v = etat.vitesse || 0;
  moteurGain.gain.setTargetAtTime(etat.moteur ? 0.035 + v * 0.012 : 0, t, 0.15);
  moteurOsc.frequency.setTargetAtTime(38 + v * 6, t, 0.2); S.o2.frequency.setTargetAtTime(76 + v * 12, t, 0.2);
  moteurFiltre.frequency.setTargetAtTime(140 + v * 50, t, 0.2);
  musGain.gain.setTargetAtTime(etat.musique ? 0.16 : 0, t, 1.5);
  if (t > prochain) {
    prochain = t + 9;
    const acc = ACCORDS[zoneMus][idxAcc++ % 4];
    S.voix.forEach((vx, i) => { const f = mf(acc[i] - 12); vx.o.frequency.setTargetAtTime(f, t, 2.2); vx.o3.frequency.setTargetAtTime(f * 2, t, 2.2); vx.f.frequency.setTargetAtTime(zoneMus < 2 ? 900 : zoneMus === 4 ? 700 : 420, t, 3); });
    if (zoneMus >= 3 && Math.random() < 0.5) S.chant();
  }
};
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
S.ping = function () { if (!S.actif) return; const c = S.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(1150, t + 1.2); env(g, t, 0.005, 1.6, 0.25); o.connect(g); g.connect(S.sortie); g.connect(S.rev); o.start(t); o.stop(t + 2); };
S.bip = function (f = 880, d = 0.08, v = 0.08) { if (!S.actif) return; const c = S.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = "square"; o.frequency.value = f; env(g, t, 0.004, d, v); const fl = c.createBiquadFilter(); fl.frequency.value = 2500; o.connect(fl); fl.connect(g); g.connect(S.sortie); o.start(t); o.stop(t + d + 0.05); };
S.decouverte = function () { if (!S.actif) return; [0, 4, 7, 12, 16].forEach((n, i) => setTimeout(() => S.bip(mf(72 + n), 0.5, 0.05), i * 90)); };
S.tresor = function () { if (!S.actif) return; [0, 7, 12, 19].forEach((n, i) => setTimeout(() => { const c = S.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.value = mf(76 + n); env(g, t, 0.003, 0.9, 0.09); o.connect(g); g.connect(S.sortie); g.connect(S.rev); o.start(t); o.stop(t + 1); }, i * 70)); };
S.grince = function (force = 1) { if (!S.actif) return; const c = S.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = S.bruitBuf; const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 18; f.frequency.setValueAtTime(90 + Math.random() * 60, t); f.frequency.linearRampToValueAtTime(160 + Math.random() * 120, t + 1.2); const g = c.createGain(); env(g, t, 0.2, 1.3, 0.6 * force); s.connect(f); f.connect(g); g.connect(S.sortie); g.connect(S.rev); s.start(t, Math.random() * 2); s.stop(t + 1.8); };
S.bulles = function (n = 6) { if (!S.actif) return; const c = S.ctx; for (let i = 0; i < n; i++) { const t = c.currentTime + Math.random() * 0.6, o = c.createOscillator(), g = c.createGain(); o.type = "sine"; const f0 = 300 + Math.random() * 700; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.2, t + 0.08); env(g, t, 0.003, 0.08, 0.05); o.connect(g); g.connect(S.sortie); o.start(t); o.stop(t + 0.12); } };
S.plouf = function () { if (!S.actif) return; const c = S.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = S.bruitBuf; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(200, t + 1.5); const g = c.createGain(); env(g, t, 0.01, 1.6, 1.2); s.connect(f); f.connect(g); g.connect(S.sortie); g.connect(S.rev); s.start(t); s.stop(t + 2); S.bulles(16); };
S.chant = function () { if (!S.actif) return; const c = S.ctx, t = c.currentTime + 0.5, o = c.createOscillator(), g = c.createGain(), f0 = 90 + Math.random() * 120; o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1.5 + Math.random()), t + 1.8); o.frequency.linearRampToValueAtTime(f0 * 0.8, t + 3.6); env(g, t, 1.2, 2.8, 0.06); o.connect(g); g.connect(S.rev); o.start(t); o.stop(t + 4.5); };
S.gardienne = function () { if (!S.actif) return; for (let k = 0; k < 3; k++) { const c = S.ctx, t = c.currentTime + k * 0.25, o = c.createOscillator(), g = c.createGain(), f0 = 55 * (k + 1); o.type = k ? "sine" : "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 2.5); o.frequency.linearRampToValueAtTime(f0, t + 5); const fl = c.createBiquadFilter(); fl.frequency.value = 500; env(g, t, 1.5, 4, 0.18); o.connect(fl); fl.connect(g); g.connect(S.sortie); g.connect(S.rev); o.start(t); o.stop(t + 6); } };
S.alarme = function () { if (!S.actif) return; S.bip(520, 0.18, 0.06); setTimeout(() => S.bip(390, 0.18, 0.06), 220); };
})(window.AB);
