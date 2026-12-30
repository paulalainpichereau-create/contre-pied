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
export function revue(J, tally, nom) {
  const M = mesures(J), pts = J.points, G = {}, P = {}, plus = (o, k) => o[k] = (o[k] || 0) + 1;
  for (const p of pts) if (p.who === 0) plus(G, p.label === 'wrong' ? 'Contre-pied' : p.label === 'smash' ? 'Smash' : p.label === 'winner' ? 'Hors de portée' : 'Faute adverse'); else plus(P, p.fin === 'contre' ? 'Contré' : p.fin === 'attaque' ? 'Attaqué' : p.fin === 'smash' ? 'Smash adverse' : { long: 'Trop longue', wide: 'À côté', net: 'Filet', short: 'Trop courte', missed: 'Balle manquée', nofinger: 'Balle manquée', serve: 'Service raté' }[p.why] || 'Autre');
  const tri = o => Object.entries(o).sort((a, b) => b[1] - a[1]), gagnes = tri(G), perdus = tri(P), cause = (tri(tally)[0] || [])[0] || null, cote = M.gauche > M.droite ? 'la gauche' : 'la droite';
  const tete = gagnes.find(g => g[0] !== 'Faute adverse'), tienne = tete && tete[1] >= 2 && tete[1] >= (G['Faute adverse'] || 0) * .4 ? tete : null;
  const force = tienne ? { 'Contre-pied': `Le contre-pied : ${fois(tienne[1])}, ${nom} partait du mauvais côté.`, Smash: `Le smash : ${fois(tienne[1])} sur balle haute.`, 'Hors de portée': `Tes coups gagnants : ${fois(tienne[1])} hors de portée.` }[tienne[0]] : G['Faute adverse'] >= 2 ? `La régularité : ${nom} a craqué sur ${fois(G['Faute adverse'])}.` : M.parf >= .35 ? `Ton timing : ${pct(M.parf)} % de frappes parfaites.` : null;
  // ce qui coûte des points : le fait, puis un objectif encore à atteindre
  const mou = M.amortie >= .4, axe = !mou && Math.max(M.centre, M.tombe[1]) > .5 && M.cote <= .6, rythme = M.alt >= .7 && M.alt > M.cote, L = { lu: mou ? `${pct(M.amortie)} % d’amorties : ${nom} s’y attendait. Garde-les pour surprendre.` : axe ? `${pct(Math.max(M.centre, M.tombe[1]))} % de tes balles au centre, là où ${nom} t’attend : balaye en diagonale.` : rythme ? `${nom} a compris ton rythme : tu changes de côté ${pct(M.alt)} % du temps.` : M.cote <= .6 ? `${nom} t’a contré${M.contre > 1 ? ` ${M.contre} fois` : ''}. Tu varies déjà bien : regarde où ${nom} se place avant de frapper.` : M.contre ? `${nom} t’a contré ${M.contre} fois : ${pct(M.cote)} % de tes frappes visaient ${cote}.` : `${nom} lisait tes coups : ${pct(M.cote)} % visaient ${cote}.`,
    centre: `${pct(M.centre)} % de tes frappes visaient le centre, là où ${nom} t’attend.`, tot: `${pct(M.tot)} % de tes frappes sont parties trop tôt : laisse le cercle se fermer.`, tard: `${pct(M.tard)} % de tes frappes sont parties trop tard : lance le geste avant la fermeture du cercle.`,
    flood: `Tu as souvent joué débordé. Une frappe parfaite te rend la main, tu en as réussi ${pct(M.parf)} %.`, defense: `Les balles rapides t’ont coûté cher : pose la raquette, puis réattaque.`, force: 'Tu frappais trop fort hors du bon moment : garde la force pour les balles bien prises.', passif: `${pct(M.bloc)} % de blocs : après deux de suite, réattaque.`, smash: `${nom} a bloqué tes smashs : place-les du côté ouvert.`,
    long: `${M.long} ${M.long > 1 ? 'balles trop longues' : 'balle trop longue'} : garde la force pour le cercle doré.`, net: `${M.net} ${M.net > 1 ? 'filets' : 'filet'} : sur cercle bleu, remonte franchement le geste.` };
  const V = { lu: mou ? ['amortie', .2] : axe ? ['centre', .3] : rythme ? ['alt', .6] : ['cote', .6], smash: ['cote', .6], centre: ['centre', .3], tot: ['tot', Math.max(.05, cran(M.tot * .6))], tard: ['tard', Math.max(.05, cran(M.tard * .6))], passif: ['bloc', Math.max(.05, cran(M.bloc * .6))], long: ['long', M.long >> 1], net: ['net', M.net >> 1] };
  let but = V[cause] && { k: V[cause][0], v: V[cause][1] }; const r = but && butTenu(but, M); if (!but || !r || r.ok) but = { k: 'parf', v: Math.min(.8, cran(M.parf + .1)) };
  let d = 0; const fil = [0, ...pts.map(p => d += p.who ? -1 : 1)];
  return { M, gagnes, perdus, cause, force, faible: cause && perdus.length ? L[cause] || null : null, but, fil };
}
