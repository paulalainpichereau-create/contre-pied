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
const DOIGTB = [[1.5, 1.4], [2.9, 2.7], [6, 3.7]]; // vers le bas, main inconnue
const DOIGT = [[2.5, 2], [4.5, 2.4], [8, 3.6]]; // main inconnue : un doigt va vite sur un téléphone sans que l'on veuille frapper fort
export const typeDe = (x, main) => (x >= .5) === (main !== 'g') ? 'cd' : 'rv'; // x à l'écran : à droite d'un droitier, c'est son coup droit
export function normal(g, r0, type) { // vitesse mesurée -> vitesse type du moteur, le sens du geste ne change pas
  if (!g.s || (r0 && r0.brut)) return g; const r = r0 && r0[type] && r0[type].n ? { ...r0, ...r0[type] } : r0; // coup droit et revers ont chacun leur réglage
  const bas = g.y < -CFG.bas * g.s, su = r && (bas ? r.d : r.n);
  const seuil = bas && su ? Math.min(Math.sqrt(r.d * r.c), r.n ? r.n * .6 : 9) : 0; // entre amortie et coupe : se juge sur la vitesse de ta frappe normale. Un geste vers le bas franchement plus lent qu'elle pose la balle, sinon il coupe
  const s = parPaliers(g.s, !su ? bas ? DOIGTB : DOIGT : bas ? [[seuil * .52, 1.4], [seuil, CFG.dropS], [Math.max(r.c, seuil * 1.6), 3.7]] : [[r.n * .5, 1.35], [r.n, 2.2], [r.f, 3.6]]), k = s / g.s; return { x: g.x * k, y: g.y * k, s };
}
// ===== RÉGLAGE CONTINU : les dernières frappes jouées disent ce que « normal » et « fort » veulent dire pour cette main =====
const rang = (a, q) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
export function ajuste(cal, F, gs) { // F : frappes { k: 'drive' ou 'chop', s: vitesse mesurée, tau } ; rend le nouveau réglage, ou l'ancien s'il manque des mesures
  const r = { ...(cal || {}) }, D = F.filter(f => f.k === 'drive').slice(-60), C = F.filter(f => f.k === 'chop').slice(-30), vers = (a, b) => a ? a + (b - a) * .5 : b;
  if (D.length >= 15) { r.n = clamp(vers(r.n, rang(D.map(f => f.s), .45)), .9, 7); r.f = Math.max(r.n * 1.6, clamp(vers(r.f, rang(D.map(f => f.s), .92)), 0, 14)); const T = D.map(f => f.tau).filter(t => Math.abs(t) < .18); if (T.length >= 12) r.ms = Math.round(clamp((r.ms || 0) + mediane(T) / gs * 1000 * .35, -90, 90)); }
  if (C.length >= 10) { r.d = clamp(vers(r.d, rang(C.map(f => f.s), .25)), .35, 6); r.c = Math.max(r.d * 1.7, clamp(vers(r.c, rang(C.map(f => f.s), .8)), 0, 13)); }
  for (const m of ['cd', 'rv']) { const S = D.filter(f => f.m === m), o = r[m] || { n: cal && cal.n, f: cal && cal.f, ms: cal && cal.ms }; if (S.length < 10) continue; const n = clamp(vers(o.n, rang(S.map(f => f.s), .45)), .9, 7), f = Math.max(n * 1.6, clamp(vers(o.f, rang(S.map(f => f.s), .92)), 0, 14)), T = S.map(f => f.tau).filter(t => Math.abs(t) < .18); r[m] = { n, f, ms: T.length >= 8 ? Math.round(clamp((o.ms || 0) + mediane(T) / gs * 1000 * .35, -90, 90)) : o.ms || 0 }; }
  return r.n || r.d ? { ms: 0, ...r } : null; }
export function atelier(cal, id, M, gs) { // ce qu'un atelier vient de mesurer ne règle que son type de frappe ; trop peu de mesures : rien ne change
  const r = { ...(cal || {}) }, ms = M.tau.length >= 4 ? Math.round(clamp(mediane(M.tau) / gs * 850, -70, 70)) : null;
  if (id === 'cd' || id === 'rv') { if (M.n.length < 3) return cal; const n = clamp(mediane(M.n), .9, 7), f = clamp(M.f.length >= 2 ? mediane(M.f) : n * 1.7, n * 1.6, 14); r[id] = { n, f, ms: ms ?? (r[id] || r).ms ?? 0 }; if (!r.n) Object.assign(r, r[id]); }
  else if (id === 'cp') { if (M.c.length < 3) return cal; r.c = clamp(mediane(M.c), 1.2, 13); r.d = Math.min(r.d || r.c / 2.4, r.c / 1.7); }
  else if (id === 'am') { if (M.d.length < 3) return cal; r.d = clamp(mediane(M.d), .35, 6); r.c = Math.max(r.c || r.d * 2.4, r.d * 1.7); }
  else if (id === 'sm') { if (ms === null) return cal; r.sm = { ms }; }
  else if (id === 'ef') { if (M.a.length < 3) return cal; r.va = clamp(.8 / mediane(M.a), .6, 1.3); } // ta diagonale naturelle vise le coin, ni dehors ni au milieu
  else return cal; return { ms: 0, ...r }; }
export const plat = g => Math.abs(g.y) < .5 * Math.abs(g.x); // le doigt court sur le côté : il rejoint la balle, il ne frappe pas
// ===== VISÉE : chaque degré compte, du geste tout droit (au milieu) au geste presque à plat (dans le coin). Rend où la balle doit tomber, en mètres depuis le milieu de la table =====
export const COIN = .67; // la table s'arrête à .76
const PLEIN = 1.48; // 85° : au-delà, c'est le coin
export function vise(g, cal) { const a = Math.atan2(g.x, Math.abs(g.y) + 1e-6); if (cal && cal.brut) return clamp(Math.sin(a) * .92, -.62, .62); // les bots visent avec leur propre règle
  const bas = g.y < -CFG.bas * g.s, coin = bas ? .8 : cal && cal.va ? clamp(.8 / cal.va, .7, PLEIN) : PLEIN; // un geste qui coupe ne peut pas être à plat : son éventail est plus étroit ; et ta diagonale d'entraînement, si tu l'as réglée, vise le coin
  return clamp(a / coin, -1, 1) * COIN; }
