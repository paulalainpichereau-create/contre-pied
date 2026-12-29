import { sv } from './sauvegarde.js';
// ===== AUDIO : tout est synthétisé =====
export let AC, master, crowdG, noiseB;
export function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => { }); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = sv.snd ? .9 : 0; master.connect(AC.destination);
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = AC.createBufferSource(); n.buffer = noiseB; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .5; crowdG = AC.createGain(); crowdG.gain.value = .02; n.connect(f).connect(crowdG).connect(master); n.start();
  } catch (e) { AC = null; }
}
function noise(freq, q, vol, dur, at = 0, type = 'bandpass') { if (!AC) return; const t = AC.currentTime + at, s = AC.createBufferSource(); s.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5, dur + .02); }
export function tone(freq, vol, dur, at = 0, type = 'sine', to) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
export const SFX = {
  drop() { noise(1900, 1.6, .22, .05); tone(520, .16, .05, 0, 'triangle', 380); },
  hit(p, back) { noise(back ? 2600 : 1500 + p * 900, 1.2, .5 + p * .7, back ? .12 : .05); tone(back ? 700 : 880 + p * 260, .35 + p * .3, .06, 0, 'triangle', 420); if (p > .7) tone(150, .6, .14, 0, 'sine', 60); },
  table() { tone(1240, .3, .045, 0, 'triangle', 900); noise(3200, 2, .25, .03); }, floor() { tone(520, .12, .05, 0, 'triangle', 300); }, net() { noise(500, .8, .5, .16, 0, 'lowpass'); },
  crowd(v) { for (let i = 0; i < 34 * v; i++) noise(1100 + Math.random() * 1700, 1.5, .10 * v + Math.random() * .06, .045, Math.random() * 1.5); noise(700, .6, .35 * v, 1.4); },
  ooh() { noise(380, 2.5, .4, .7); }, armed() { [523, 659, 784].forEach((f, i) => tone(f, .14, .4, i * .07)); }, ok() { tone(784, .16, .2); tone(1047, .16, .3, .1); }, heart() { tone(62, .7, .16); tone(56, .5, .2, .22); }
};
export const buzz = m => { try { sv.snd && navigator.vibrate && navigator.vibrate(m); } catch (e) { } };
