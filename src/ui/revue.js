import { TB } from '../physics/constants.js';
// ===== REVUE DE MATCH : ce que tes frappes racontent (calcul pur, sans affichage) =====
const pct = v => Math.round(v * 100), part = (a, n) => n ? a / n : 0, fois = n => n + (n > 1 ? ' points' : ' point');
export function atterrit(path, fault) { // où ma balle touche la table, ou l'endroit où elle la dépasse
  if (!path || (fault && fault.why === 'net')) return null; const e = path.ev.find(e => e.type === 'table' && e.side < 0); if (e) return { x: e.x, z: e.z };
  let q = null; for (let t = .05; t < 1.8; t += .02) { const p = path.at(t); if (p.z < 0) { q = p; if (p.y <= TB.H + TB.R) break; } } return q && { x: q.x, z: q.z };
}
function mesures(J) { // tout ce qu'un objectif peut viser
  const f = J.coups.filter(c => !c.service), geste = f.filter(c => c.kind !== 'block'), a = geste.filter(c => c.aim !== null).map(c => c.aim), s = a.map(v => Math.abs(v) > .18 ? Math.sign(v) : 0), n = s.length;
  let alt = 0; for (let i = 1; i < n; i++) if (s[i] && s[i] === -s[i - 1]) alt++;
  const G = part(s.filter(v => v < 0).length, n), D = part(s.filter(v => v > 0).length, n), perdu = w => J.points.filter(p => p.who === 1 && !p.fin && p.why === w).length;
  const T = f.filter(c => c.x !== null && c.x !== undefined), tg = part(T.filter(c => c.x < -.2).length, T.length), td = part(T.filter(c => c.x > .2).length, T.length);
  return { tombe: [tg, T.length ? 1 - tg - td : 0, td], n, gestes: geste.length, gauche: G, centre: n ? 1 - G - D : 0, droite: D, cote: Math.max(G, D), alt: part(alt, n - 1), tot: part(geste.filter(c => c.q === 0 && c.tau < 0).length, geste.length), tard: part(geste.filter(c => c.q === 0 && c.tau >= 0).length, geste.length), bon: part(geste.filter(c => c.q === 1).length, geste.length), parf: part(geste.filter(c => c.q === 2).length, geste.length), bloc: part(f.length - geste.length, f.length), long: perdu('long'), net: perdu('net'), contre: J.points.filter(p => p.who === 1 && p.fin === 'contre').length, amortie: part(f.filter(c => c.drop).length, f.length) };
}
const BUT = { // sens : -1 = au plus, 1 = au moins
  cote: [-1, v => `Pas plus de ${pct(v)} % de frappes vers le même côté`], alt: [-1, () => 'Joue parfois deux fois de suite du même côté'], centre: [-1, v => `Moins de ${pct(v)} % de frappes au centre`],
  tot: [-1, v => `Moins de ${pct(v)} % de frappes trop tôt`], amortie: [-1, v => `Moins de ${pct(v)} % d’amorties`], tard: [-1, v => `Moins de ${pct(v)} % de frappes trop tard`], parf: [1, v => `Au moins ${pct(v)} % de frappes parfaites`], bloc: [-1, v => `Moins de ${pct(v)} % de blocs`],
  long: [-1, v => v ? `Au plus ${v} ${v > 1 ? 'balles longues' : 'balle longue'}` : 'Aucune balle longue'], net: [-1, v => v ? `Au plus ${v} ${v > 1 ? 'filets' : 'filet'}` : 'Aucun filet'] };
export const butTxt = b => BUT[b.k][1](b.v);
export function butTenu(b, M) { if (!b || !BUT[b.k] || M.gestes < 8) return null; const v = M[b.k], ok = BUT[b.k][0] < 0 ? v <= b.v + 1e-6 : v >= b.v - .005; return { ok, vu: b.k === 'long' || b.k === 'net' ? String(v) : b.k === 'alt' ? '' : pct(v) + '\u00a0%' }; }
const cran = v => Math.round(v * 20) / 20; // objectifs ronds : 5 % en 5 %
// le conseil : ce qui a coûté des points, plus ce que toutes les frappes montrent. À égalité ou presque, on ne répète pas celui du match d'avant
function choisit(tally, n, M, avant) { if (!n) return null; const S = Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, v / n])), plus = (k, v) => { if (v > 0) S[k] = (S[k] || 0) + v; }; if (M.gestes > 7) { plus('tard', (M.tard - .2) * 2); plus('tot', (M.tot - .2) * 2); plus('lu', (M.cote - .65) * 2); plus('centre', (M.centre - .5) * 1.5); plus('passif', (M.bloc - .4) * 1.5); }
  if (avant === 'passif') delete S.defense; if (avant === 'defense') delete S.passif; // deux matchs de suite ne se contredisent pas
  const L = Object.entries(S).sort((a, b) => b[1] - a[1]); if (!L[0] || L[0][1] < .12) return null; return L[0][0] === avant && L[1] && L[1][1] > L[0][1] * .6 ? L[1][0] : L[0][0]; }
export function revue(J, tally, nom, avant = null) {
  const M = mesures(J), pts = J.points, G = {}, P = {}, plus = (o, k) => o[k] = (o[k] || 0) + 1;
  for (const p of pts) if (p.who === 0) plus(G, p.label === 'wrong' ? 'Contre-pied' : p.label === 'smash' ? 'Smash' : p.label === 'winner' ? 'Hors de portée' : 'Faute adverse'); else plus(P, p.fin === 'contre' ? 'Contré' : p.fin === 'attaque' ? 'Attaqué' : p.fin === 'smash' ? 'Smash adverse' : { long: 'Trop longue', wide: 'À côté', net: 'Filet', short: 'Trop courte', missed: p.ec > .16 ? 'Raquette trop loin' : 'Frappe trop tardive', nofinger: 'Doigt levé', serve: 'Service raté' }[p.why] || 'Autre');
  const tri = o => Object.entries(o).sort((a, b) => b[1] - a[1]), gagnes = tri(G), perdus = tri(P), cause = choisit(tally, perdus.reduce((t, p) => t + p[1], 0), M, avant), cote = M.gauche > M.droite ? 'Vise plus souvent à droite.' : 'Vise plus souvent à gauche.';
  // ce qui coûte des points : le fait, puis un objectif encore à atteindre
  const mou = M.amortie >= .4, axe = !mou && Math.max(M.centre, M.tombe[1]) > .5 && M.cote <= .6, rythme = M.alt >= .7 && M.alt > M.cote, L = { lu: mou ? 'Garde l’amortie pour surprendre.' : axe ? 'Vise les coins.' : rythme ? 'Gauche, droite… casse ton rythme.' : M.cote <= .6 ? `Regarde où ${nom} se place.` : cote,
    centre: 'Vise les coins.', tot: 'Frappe un peu plus tard.', tard: 'Frappe un peu plus tôt.', flood: 'Le bon moment d’abord, la force ensuite.', defense: 'Balle rapide : frappe en douceur.', loin: 'Reviens au centre après ta frappe.', large: 'Vise un peu moins sur le côté.', force: 'Garde la force pour les balles faciles.', passif: 'Frappe en douceur au lieu de poser.', smash: 'Smashe du côté ouvert.', long: 'Trop long : frappe moins fort.', net: 'Balle coupée : remonte ton geste.' };
  const V = { lu: mou ? ['amortie', .2] : axe ? ['centre', .3] : rythme ? ['alt', .6] : ['cote', .6], smash: ['cote', .6], centre: ['centre', .3], tot: ['tot', Math.max(.05, cran(M.tot * .6))], tard: ['tard', Math.max(.05, cran(M.tard * .6))], passif: ['bloc', Math.max(.05, cran(M.bloc * .6))], long: ['long', M.long >> 1], net: ['net', M.net >> 1] };
  let but = V[cause] && { k: V[cause][0], v: V[cause][1] }; const r = but && butTenu(but, M); if (!but || !r || r.ok) but = { k: 'parf', v: Math.min(.8, cran(M.parf + .1)) };
  let d = 0; const fil = [0, ...pts.map(p => d += p.who ? -1 : 1)];
  return { M, gagnes, perdus, cause, faible: cause && perdus.length ? L[cause] || null : null, but, fil };
}
