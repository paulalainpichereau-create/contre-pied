import { clamp } from './outils.js';
import { CFG } from './constants.js';
// ===== RÉGLAGE : la main du joueur, mesurée pendant l'entraînement =====
export const mediane = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : 0; };
export function reglage(m, gs) { // m : vitesses relevées (largeurs/s) et décalages (s de jeu) ; rien d'inventé : une mesure absente laisse le réglage d'origine
  const r = {}; if (m.n.length && m.f.length) { r.n = clamp(mediane(m.n), .9, 6); r.f = clamp(mediane(m.f), r.n * 1.6, 14); }
  if (m.d.length && m.c.length) { r.d = clamp(mediane(m.d), .35, 6); r.c = clamp(mediane(m.c), r.d * 1.7, 13); }
  r.ms = m.tau.length >= 4 ? Math.round(clamp(mediane(m.tau) / gs * 850, -60, 60)) : 0; return r;
}
const parPaliers = (s, P) => { let a = [0, 0]; for (const p of P) { if (s <= p[0]) return a[1] + (s - a[0]) * (p[1] - a[1]) / (p[0] - a[0]); a = p; } return Math.min(4.1, a[1] + (s - a[0]) * .06); }; // au-delà de ta frappe forte, la force plafonne
const DOIGT = [[2.2, 2.2], [3.4, 2.7], [6.5, 3.8]]; // main inconnue : un doigt va vite sur un téléphone sans que l'on veuille frapper fort
export function normal(g, r) { // vitesse mesurée -> vitesse type du moteur, le sens du geste ne change pas
  if (!g.s || (r && r.brut)) return g; const bas = g.y < -.35 * g.s, su = r && (bas ? r.d : r.n);
  const s = parPaliers(g.s, !su ? DOIGT : bas ? [[r.d, 1.4], [Math.sqrt(r.d * r.c), CFG.dropS], [r.c, 3.7]] : [[r.n * .5, 1.35], [r.n, 2.2], [r.f, 3.6]]), k = s / g.s; return { x: g.x * k, y: g.y * k, s };
}
// ===== RÉGLAGE CONTINU : les dernières frappes jouées disent ce que « normal » et « fort » veulent dire pour cette main =====
const rang = (a, q) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
export function ajuste(cal, F, gs) { // F : frappes { k: 'drive' ou 'chop', s: vitesse mesurée, tau } ; rend le nouveau réglage, ou l'ancien s'il manque des mesures
  const r = { ...(cal || {}) }, D = F.filter(f => f.k === 'drive').slice(-60), C = F.filter(f => f.k === 'chop').slice(-30), vers = (a, b) => a ? a + (b - a) * .5 : b;
  if (D.length >= 15) { r.n = clamp(vers(r.n, rang(D.map(f => f.s), .45)), .9, 7); r.f = Math.max(r.n * 1.6, clamp(vers(r.f, rang(D.map(f => f.s), .92)), 0, 14)); const T = D.map(f => f.tau).filter(t => Math.abs(t) < .13); if (T.length >= 12) r.ms = Math.round(clamp((r.ms || 0) + mediane(T) / gs * 1000 * .35, -60, 60)); }
  if (C.length >= 10) { r.d = clamp(vers(r.d, rang(C.map(f => f.s), .25)), .35, 6); r.c = Math.max(r.d * 1.7, clamp(vers(r.c, rang(C.map(f => f.s), .8)), 0, 13)); }
  return r.n || r.d ? { ms: 0, ...r } : null; }
export const plat = g => Math.abs(g.y) < .5 * Math.abs(g.x); // le doigt court sur le côté : il rejoint la balle, il ne frappe pas
