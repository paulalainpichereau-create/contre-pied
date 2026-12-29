import { sv } from './sauvegarde.js';
// ===== AUDIO : tout est synthétisé, aucun fichier. Les bruits du public sont fabriqués une fois au lancement (moins de 1 Mo), puis rejoués =====
export let AC, master, crowdG, noiseB; let salleG, B = {};
export function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => { }); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = sv.snd ? .9 : 0; master.connect(AC.destination); salleG = AC.createGain(); salleG.connect(master); publicSon();
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crowdG = AC.createGain(); crowdG.gain.value = .02; crowdG.connect(salleG); setTimeout(fabrique, 60);
  } catch (e) { AC = null; }
}
export const publicSon = () => { if (salleG) salleG.gain.value = sv.pub === false ? 0 : 1; };
const TX = 22050, bruit = n => { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = Math.random() * 2 - 1; return b; };
const tampon = d => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = AC.createBuffer(1, d.length, TX), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = d[i] / (m || 1); return b; };
function claques(s, n, serre) { const L = new Float32Array(s * TX | 0); for (let k = 0; k < n; k++) { const t0 = (serre ? Math.abs(Math.random() + Math.random() - 1) * .05 : Math.random() ** 1.25 * (s - .06)) * TX | 0, f = .25 + Math.random() * .4, v = .4 + Math.random() * .6, D = 140 + Math.random() * 160; let y = 0, z = 0; for (let i = 0; i < 900 && t0 + i < L.length; i++) { const x = Math.random() * 2 - 1; y += f * (x - y); z += .12 * (y - z); L[t0 + i] += (y - z) * v * Math.exp(-i / D); } } if (!serre) for (let i = 0; i < L.length; i++) { const u = i / L.length; L[i] *= Math.min(1, u * 14) * (1 - u) ** .8; } return L; }
function voix(s, n, F, glisse) { const L = new Float32Array(s * TX | 0), v = [...Array(n)].map(() => ({ f: (Math.random() < .5 ? 115 : 205) * (.85 + Math.random() * .35), p: Math.random(), d: Math.random() * .12, a: .5 + Math.random() * .5 })), r = F.map(() => [0, 0]); // voix graves et aiguës, puis deux résonances qui font la voyelle
  for (let i = 0; i < L.length; i++) { const t = i / TX; let x = (Math.random() - .5) * .5; for (const q of v) { q.p += q.f * (1 + glisse * t) / TX; if (q.p > 1) q.p -= 1; if (t > q.d) x += (q.p * 2 - 1) * q.a * Math.min(1, (t - q.d) * 12); } let y = 0; F.forEach(([f, bw, g], k) => { const R = Math.exp(-Math.PI * bw / TX), z = x * (1 - R) + 2 * R * Math.cos(6.2832 * f / TX) * r[k][0] - R * R * r[k][1]; r[k][1] = r[k][0]; r[k][0] = z; y += z * g; }); const u = t / s; L[i] = y * Math.min(1, u * 9) * (1 - u) ** 1.3; } return L; }
function murmure(s) { const n = s * TX | 0, L = new Float32Array(n), F = [[420, 160, 1], [760, 240, .6], [1500, 500, .18]], r = F.map(() => [0, 0]), x = bruit(n), e = [...Array(5)].map(() => [1 + Math.floor(Math.random() * 9), Math.random() * 6.28]); for (let i = 0; i < n; i++) { let y = 0; F.forEach(([f, bw, g], k) => { const R = Math.exp(-Math.PI * bw / TX), z = x[i] * (1 - R) + 2 * R * Math.cos(6.2832 * f / TX) * r[k][0] - R * R * r[k][1]; r[k][1] = r[k][0]; r[k][0] = z; y += z * g; }); let m = 1; for (const [c, p] of e) m += .16 * Math.sin(6.2832 * c * i / n + p); L[i] = y * m; }
  const c = TX * .25 | 0, O = L.slice(0, n - c); for (let i = 0; i < c; i++) O[i] = O[i] * (i / c) + L[n - c + i] * (1 - i / c); return O; } // la fin se fond dans le début : boucle sans couture
const ETAPES = [() => { B.rumeur = tampon(murmure(3.2)); const n = AC.createBufferSource(); n.buffer = B.rumeur; n.loop = true; n.connect(crowdG); n.start(); }, () => B.bravo = tampon(claques(2.2, 420)), () => B.clap = tampon(claques(.16, 26, true)), () => B.oh = tampon(voix(.95, 11, [[430, 90, 1], [820, 120, .5]], -.12)), () => B.ah = tampon(voix(1.3, 13, [[720, 110, 1], [1180, 140, .6]], .05))];
function fabrique(i = 0) { if (!AC || i >= ETAPES.length) return; try { ETAPES[i](); } catch (e) { } setTimeout(() => fabrique(i + 1), 40); } // une étape à la fois : l'image ne saute pas
function joue(nom, vol, at = 0, vit = 1) { if (!AC || !B[nom] || sv.pub === false) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = B[nom]; s.playbackRate.value = vit * (.96 + Math.random() * .08); g.gain.value = vol; s.connect(g).connect(salleG); s.start(AC.currentTime + at); }
function noise(freq, q, vol, dur, at = 0, type = 'bandpass') { if (!AC) return; const t = AC.currentTime + at, s = AC.createBufferSource(); s.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5, dur + .02); }
export function tone(freq, vol, dur, at = 0, type = 'sine', to) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
export const SFX = {
  drop() { noise(1900, 1.6, .22, .05); tone(520, .16, .05, 0, 'triangle', 380); },
  hit(p, back) { noise(back ? 2600 : 1500 + p * 900, 1.2, .5 + p * .7, back ? .12 : .05); tone(back ? 700 : 880 + p * 260, .35 + p * .3, .06, 0, 'triangle', 420); if (p > .7) tone(150, .6, .14, 0, 'sine', 60); },
  table() { tone(1240, .3, .045, 0, 'triangle', 900); noise(3200, 2, .25, .03); }, floor() { tone(520, .12, .05, 0, 'triangle', 300); }, net() { noise(500, .8, .5, .16, 0, 'lowpass'); },
  crowd(v) { joue('bravo', Math.min(.75, .1 + .42 * v)); if (v >= .7) joue('ah', Math.min(.5, .32 * v), .02); if (v > 1.2) joue('bravo', .5, .9, .92); },
  ooh(v = 1) { joue('oh', .34 * v); }, rythme(n = 6, pas = .42) { for (let i = 0; i < n; i++) joue('clap', .3 + .04 * i, i * pas); }, // le public frappe dans ses mains en cadence
  tonne() { for (let i = 0; i < 3; i++) { tone(74, .5, .2, i * .17, 'sine', 44); joue('clap', .16, i * .17, .5); } },
  armed() { [523, 659, 784].forEach((f, i) => tone(f, .14, .4, i * .07)); }, ok() { tone(784, .16, .2); tone(1047, .16, .3, .1); }, heart() { tone(62, .7, .16); tone(56, .5, .2, .22); }
};
export const VIBRE = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'; // Android oui ; Safari sur iPhone ne le permet pas aux sites
export const buzz = m => { try { sv.vib !== false && VIBRE && navigator.vibrate(m); } catch (e) { } };
export const poidsSon = () => Object.values(B).reduce((a, b) => a + (b.length || 0) * 4, 0) + (noiseB ? noiseB.length * 4 : 0);
