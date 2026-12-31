import { sv } from './sauvegarde.js';
import * as P from './public.js';
// ===== AUDIO : tout est synthétisé, aucun fichier. Les bruits du public sont fabriqués une fois au lancement (environ 2 Mo), puis rejoués =====
export let AC, master, crowdG, noiseB; let salleG, envoi, B = {};
export function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => { }); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = sv.snd ? .9 : 0; master.connect(AC.destination); salleG = AC.createGain(); { const c = AC.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .004; c.release.value = .2; salleG.connect(c).connect(master); } rev = AC.createConvolver(); revG = AC.createGain(); salleG.connect(rev); envoi = AC.createGain(); envoi.gain.value = .22; envoi.connect(rev); rev.connect(revG).connect(master); fondG = AC.createGain(); fondG.connect(salleG); publicSon();
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crowdG = AC.createGain(); crowdG.gain.value = .02; crowdG.connect(salleG); if (lieu) pose(); setTimeout(fabrique, 60);
  } catch (e) { AC = null; }
}
export const publicSon = () => { if (salleG) salleG.gain.value = sv.pub === false ? 0 : 1; };
// niveau moyen égal pour tous les bruits, pointes arrondies : les applaudissements ne sont plus écrasés par leurs propres claquements
const tampon = d => { let m = 0; for (const v of d) m += v * v; const k = .16 / (Math.sqrt(m / d.length) || 1), b = AC.createBuffer(1, d.length, P.TX), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = Math.tanh(d[i] * k); return b; };
const FILE = ['bravo', 'ensemble', 'sifflet', 'oh', 'souffle', 'acclame', 'rumeur']; let enCours = null;
function fabrique() { // quelques millisecondes à la fois : l'image ne saute pas
  if (!AC) return; if (!enCours) { const nom = FILE.shift(); if (!nom) return; if (B[nom]) return fabrique(); enCours = [nom, P[nom]()]; } const t = performance.now(); let r; do r = enCours[1].next(); while (!r.done && performance.now() - t < 4);
  if (r.done) { const nom = enCours[0]; enCours = null; B[nom] = tampon(r.value); if (nom === 'rumeur') boucle('rumeur', crowdG, 1); else if (lieu && nom === lieu[3]) ambiance(); } setTimeout(fabrique, 12); }
function boucle(nom, vers, vit) { return [-.6, .6].map((p, i) => { const n = AC.createBufferSource(); n.buffer = B[nom]; n.loop = true; n.playbackRate.value = vit * (1 + i * .03); n.connect(cote(p, vers)); n.start(0, i * B[nom].duration * .47); return n; }); } // deux lectures décalées, à gauche et à droite : la salle a une largeur
const cote = (p, vers) => { if (!AC.createStereoPanner) return vers; const n = AC.createStereoPanner(); n.pan.value = p; n.connect(vers); return n; };
// ----- acoustique du lieu : écho de la salle, et fond sonore dehors
let lieu = null, rev, revG, fondG, fondN = [], fondNom = '', echoCle = '';
export function acoustique(s) { lieu = s; if (AC) pose(); }
function pose() { const [d, c, g] = lieu, k = d + '/' + c; if (k !== echoCle) { echoCle = k; const [a, z] = P.echo(AC.sampleRate, d, c), b = AC.createBuffer(2, a.length, AC.sampleRate); b.getChannelData(0).set(a); b.getChannelData(1).set(z); rev.buffer = b; } revG.gain.value = g; const f = lieu[3] || ''; if (f !== fondNom) { for (const n of fondN) n.stop(); fondN = []; fondNom = f; if (f && !B[f]) { const v = !FILE.length && !enCours; FILE.unshift(f); if (v) fabrique(); } else ambiance(); } }
function ambiance() { const [, , , f, v] = lieu; if (!f || f !== fondNom || !B[f] || fondN.length) return; fondG.gain.value = v * .22; fondN = boucle(f, fondG, 1); }
function joue(nom, vol, at = 0, vit = 1, pan = 0) { if (!AC || !B[nom] || sv.pub === false) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = B[nom]; s.playbackRate.value = vit * (.96 + Math.random() * .08); g.gain.value = vol; s.connect(g).connect(cote(pan, salleG)); s.start(AC.currentTime + at); }
const large = (nom, vol, at = 0, vit = 1) => { joue(nom, vol * .72, at, vit * .97, -.65); joue(nom, vol * .72, at + .03, vit * 1.04, .65); };
function noise(freq, q, vol, dur, at = 0, type = 'bandpass') { if (!AC) return; const t = AC.currentTime + at, s = AC.createBufferSource(); s.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(master); g.connect(envoi); s.start(t, Math.random() * 1.5, dur + .02); }
export function tone(freq, vol, dur, at = 0, type = 'sine', to) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
export const SFX = {
  drop() { noise(1900, 1.6, .22, .05); tone(520, .16, .05, 0, 'triangle', 380); },
  hit(p, back) { noise(back ? 2600 : 1500 + p * 900, 1.2, .5 + p * .7, back ? .12 : .05); tone(back ? 700 : 880 + p * 260, .35 + p * .3, .06, 0, 'triangle', 420); if (p > .7) tone(150, .6, .14, 0, 'sine', 60); },
  table() { tone(1240, .3, .045, 0, 'triangle', 900); noise(3200, 2, .25, .03); }, floor() { tone(520, .12, .05, 0, 'triangle', 300); }, net() { noise(500, .8, .5, .16, 0, 'lowpass'); },
  // le public répond à ce qu'il voit : quelques applaudissements pour une faute, la salle entière pour un bel échange
  crowd(v) { large('bravo', Math.min(1, .16 + .6 * v), .1, v > 1 ? 1.06 : 1); if (v >= .6) large('acclame', Math.min(.85, .5 * v), .05); if (v > .95 && Math.random() < .7) joue('sifflet', .13, .35 + Math.random() * .5, 1, Math.random() < .5 ? -.7 : .7); if (v > 1.2) { large('bravo', .75, 1.5, 1.02); joue('acclame', .4, 1.1, .94, Math.random() - .5); } },
  ooh(v = 1) { large('oh', .5 * v); }, souffle(v = 1) { large('souffle', .34 * v); }, rythme(n = 6, pas = .42) { for (let i = 0; i < n; i++) large('ensemble', .42 + .06 * i, i * pas); }, // il frappe dans ses mains en cadence
  tonne() { for (let i = 0; i < 3; i++) { tone(74, .5, .2, i * .17, 'sine', 44); joue('ensemble', .22, i * .17, .5); } },
  armed() { [523, 659, 784].forEach((f, i) => tone(f, .14, .4, i * .07)); }, ok() { tone(784, .16, .2); tone(1047, .16, .3, .1); }, heart() { tone(62, .7, .16); tone(56, .5, .2, .22); }
};
export const VIBRE = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'; // Android oui ; Safari sur iPhone ne le permet pas aux sites
export const buzz = m => { try { sv.vib !== false && VIBRE && navigator.vibrate(m); } catch (e) { } };
export const poidsSon = () => Object.values(B).reduce((a, b) => a + (b.length || 0) * 4, 0) + (noiseB ? noiseB.length * 4 : 0);
