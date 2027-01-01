// ===== MESURES : des compteurs par jour, sans pseudo, sans numéro d'appareil, sans adresse. Le téléphone sait seul depuis quand il joue ; le serveur ne fait qu'additionner =====
// arr première ouverture · ech premier échange (et sa durée : e10 = moins de 10 s…) · fin premier match terminé · rvo revue ouverte pour la première fois
// m0 a fini un match le premier jour · o0 a ouvert la revue le premier jour · r1…r30 revenu n jours après (suffixe m : m0 sans revue, o : o0) · sem revenu au moins une fois entre J1 et J7
// lt / li / lj lien de tournoi ouvert / inscription / match joué · ld / lp lien « à deux » ouvert / partie jouée · md match terminé · mo revue ouverte après ce match
export const DUREES = [10, 20, 30, 60, 120], CLE = /^(arr|ech|e10|e20|e30|e60|e120|eplus|fin|rvo|m0|o0|sem|lt|li|lj|ld|lp|md|mo|r([1-9]|[12]\d|30)[mo]?)$/;
const JOUR = 864e5, jour = t => new Date(t).toISOString().slice(0, 10);
export function recu(o, t) { // vérifie un envoi : au plus 24 évènements, des jours plausibles, des noms connus
  if (!o || !Array.isArray(o.L) || !o.L.length || o.L.length > 24) return null; const s = /^[a-z0-9]{1,12}$/.test(o.s || '') ? o.s : 'direct', L = [];
  for (const x of o.L) { if (!Array.isArray(x)) return null; const [j, k] = x; if (typeof j !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(j) || typeof k !== 'string' || !CLE.test(k)) return null; const q = Date.parse(j); if (!(q <= t + JOUR && q >= t - 45 * JOUR)) return null; L.push([j, s, k]); } return L; }
export function lecture(R, t, src = null, jours = 30) { // R : [{ jour, src, cle, n }]
  const de = jour(t - jours * JOUR), V = R.filter(r => r.jour >= de && (!src || r.src === src)), som = (k, avant) => V.reduce((a, r) => a + (r.cle === k && (r.src !== 'ancien' || src || !/^(arr|ech|e\d|eplus|r\d|sem|m0|o0)/.test(k)) && (!avant || r.jour <= avant) ? r.n : 0), 0), part = (a, b) => ({ n: a, sur: b, p: b ? Math.round(a / b * 100) : null });
  const J = n => jour(t - (n + 2) * JOUR), ret = n => part(som('r' + n, J(n)), som('arr', J(n))); // une cohorte ne compte qu'une fois son jour entièrement passé partout dans le monde
  const o = J(1), ec = som('ech'); let c = 0, med = null; for (const d of DUREES) { c += som('e' + d); if (med === null && ec && c * 2 >= ec) med = d; }
  return { jours, src, sources: [...new Set(R.map(r => r.src))].sort(), nouveaux: src === 'ancien' ? 0 : som('arr'), echange: { ...part(som('e10') + som('e20') + som('e30'), som('arr')), joue: part(ec, som('arr')), mediane: ec ? med || 'plus' : null }, match: part(som('fin'), som('arr')),
    lien: part(som('lj') + som('lp'), som('lt') + som('ld')), tournoi: { ouvert: som('lt'), inscrit: som('li'), joue: som('lj') }, deux: { ouvert: som('ld'), joue: som('lp') },
    j1: ret(1), j7: ret(7), semaine: part(som('sem', J(7)), som('arr', J(7))), revue: part(som('rvo'), som('fin')), revueMatch: part(som('mo'), som('md')), avecRevue: part(som('r1o', o), som('o0', o)), sansRevue: part(som('r1m', o), Math.max(0, som('m0', o) - som('o0', o))) }; }
