import { clamp } from './outils.js';
import { CFG } from './constants.js';
// ===== RÉGLAGE : la main du joueur, mesurée pendant l'entraînement =====
export const mediane = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : 0; };
export function reglage(m, gs) { // m : vitesses relevées (largeurs/s) et décalages (s de jeu) ; rien d'inventé : une mesure absente laisse le réglage d'origine
  const r = {}; if (m.n.length && m.f.length) { r.n = clamp(mediane(m.n), .9, 6); r.f = clamp(mediane(m.f), r.n * 1.35, 13); }
  if (m.d.length && m.c.length) { r.d = clamp(mediane(m.d), .35, 6); r.c = clamp(mediane(m.c), r.d * 1.7, 13); }
  r.ms = m.tau.length >= 4 ? Math.round(clamp(mediane(m.tau) / gs * 850, -60, 60)) : 0; return r;
}
const parPaliers = (s, P) => { let a = [0, 0]; for (const p of P) { if (s <= p[0]) return a[1] + (s - a[0]) * (p[1] - a[1]) / (p[0] - a[0]); a = p; } return a[1] * s / a[0]; };
export function normal(g, r) { // vitesse mesurée -> vitesse type du moteur, le sens du geste ne change pas
  if (!r || !g.s) return g; const bas = g.y < -.35 * g.s; if (bas ? !r.d : !r.n) return g;
  const s = parPaliers(g.s, bas ? [[r.d, 1.4], [Math.sqrt(r.d * r.c), CFG.dropS], [r.c, 3.7]] : [[r.n, 2.2], [r.f, 3.9]]), k = s / g.s; return { x: g.x * k, y: g.y * k, s };
}
export const plat = g => Math.abs(g.y) < .36 * Math.abs(g.x); // le doigt court sur le côté : il rejoint la balle, il ne frappe pas
