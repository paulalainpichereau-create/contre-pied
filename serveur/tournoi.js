// ===== TOURNOI PRIVÉ : tableau à élimination directe, créneaux, règle des 48 h. Calcul pur : le serveur et la démonstration du jeu s'en servent tous les deux =====
export const H = 3600000, DELAI = 48 * H, RALLONGE = 24 * H, TAILLES = [4, 8, 16, 32, 64], ESSAI = 4, GARDE = 30 * 24 * H;
const non = erreur => ({ erreur }), taille = n => { let t = 2; while (t < n) t *= 2; return t; };
export const cree = ({ max = 8 } = {}, chef, t) => ({ v: 1, etape: 'inscriptions', max: TAILLES.includes(max) ? max : 8, paye: false, chef, cree: t, joueurs: [], tours: [], gagnant: null, fini: null });
export const nomTour = (T, i) => { const r = T.tours.length - i; return r === 1 ? 'Finale' : r === 2 ? 'Demi-finales' : r === 3 ? 'Quarts' : r === 4 ? 'Huitièmes' : r === 5 ? 'Seizièmes' : 'Trente-deuxièmes'; };
export const reglesDe = (T, m) => ({ sets: T.tours.length - m.tour <= 2 && T.tours.length > 1 ? 2 : 1, plafond: 15 }); // un set, puis deux sets gagnants à partir des demi-finales
const joueur = (T, id) => T.joueurs.find(j => j.id === id), trouve = (T, n) => T.tours.flat().find(m => m.n === n), autre = (m, id) => m.a === id ? m.b : m.a;
export const matchDe = (T, id) => T.tours.flat().find(m => m.etat === 'ouvert' && (m.a === id || m.b === id)) || null;
export function inscrit(T, id, nom, robot) {
  if (T.etape !== 'inscriptions') return non('les inscriptions sont closes'); if (joueur(T, id)) return { ok: true }; if (T.joueurs.length >= T.max) return non('le tournoi est complet');
  let n = nom, k = 2; while (T.joueurs.some(j => j.nom.toLowerCase() === n.toLowerCase())) n = `${nom} ${k++}`; T.joueurs.push({ id, nom: n, ...(robot ? { robot: true } : {}) }); return { ok: true }; }
export function retire(T, id, t) { // avant le départ : il quitte la liste ; pendant : son match en cours est perdu
  if (T.etape === 'inscriptions') { const i = T.joueurs.findIndex(j => j.id === id); if (i < 0) return non('joueur inconnu'); T.joueurs.splice(i, 1); return { ok: true }; }
  if (T.etape !== 'cours' || !joueur(T, id)) return non('joueur inconnu'); joueur(T, id).retire = true; const m = matchDe(T, id); if (m) termine(T, m, autre(m, id), null, 'abandon', t); return { ok: true }; }
function ouvre(T, m, t) { if (m.etat !== 'attente' || !m.a || !m.b) return; m.etat = 'ouvert'; m.ouvert = t; m.limite = t + DELAI; const r = [m.a, m.b].filter(id => joueur(T, id).retire); if (r.length) termine(T, m, r.length === 2 ? m.a : autre(m, r[0]), null, 'abandon', t); }
export function lance(T, t, hasard = Math.random) {
  if (T.etape !== 'inscriptions') return non('le tournoi est déjà lancé'); if (T.joueurs.length < 2) return non('il faut au moins deux joueurs'); if (T.joueurs.length > ESSAI && !T.paye) return non(`l’essai s’arrête à ${ESSAI} joueurs`);
  const L = T.joueurs.map(j => j.id); for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(hasard() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } // tirage au sort
  const N = taille(L.length); let ordre = [0, 1]; while (ordre.length < N) { const s = ordre.length * 2; ordre = ordre.flatMap(x => [x, s - 1 - x]); } const place = ordre.map(i => L[i] || null); let n = 1; // les exemptés sont répartis, jamais deux exemptés l'un contre l'autre
  T.tours = []; for (let c = N / 2, k = 0; c >= 1; c /= 2, k++) T.tours.push([...Array(c)].map(() => ({ n: n++, tour: k, a: null, b: null, etat: 'attente', creneaux: {}, venu: {} }))); T.etape = 'cours'; T.lance = t;
  T.tours[0].forEach((m, i) => { m.a = place[2 * i]; m.b = place[2 * i + 1]; }); for (const m of T.tours[0]) if (m.a && m.b) ouvre(T, m, t); else termine(T, m, m.a || m.b, null, 'exempt', t); return { ok: true }; }
function termine(T, m, gagnant, score, raison, t) {
  if (m.etat === 'fini') return; m.etat = 'fini'; m.gagnant = gagnant; m.score = score; m.raison = raison; m.quand = t; const i = T.tours[m.tour].indexOf(m), s = T.tours[m.tour + 1] && T.tours[m.tour + 1][i >> 1];
  if (!s) { T.etape = 'fini'; T.gagnant = gagnant; T.fini = t; return; } s[i & 1 ? 'b' : 'a'] = gagnant; ouvre(T, s, t); }
export function resultat(T, n, gagnant, score, t, raison = 'joué') { const m = trouve(T, n); if (!m || m.etat !== 'ouvert' || (m.a !== gagnant && m.b !== gagnant)) return non('match déjà terminé'); termine(T, m, gagnant, score, raison, t); return { ok: true }; }
const QUART = H / 4;
export function propose(T, id, liste, t) { // cinq créneaux au plus, au quart d'heure, avant la limite
  const m = matchDe(T, id); if (!m) return non('aucun match à organiser'); if (!Array.isArray(liste)) return non('créneaux absents'); const L = [...new Set(liste.map(v => Math.round(+v / QUART) * QUART))].filter(v => v > t && v <= m.limite).sort((a, b) => a - b).slice(0, 5);
  if (liste.length && !L.length) return non('choisis une heure avant la fin du délai'); m.creneaux[id] = L; if (L.length) (m.actif ||= {})[id] ||= t; const c = (m.creneaux[autre(m, id)] || []).find(v => L.includes(v)); if (m.accord && !L.includes(m.accord)) m.accord = null; if (c && !m.accord) m.accord = c; return { ok: true }; }
export function accepte(T, id, v, t) { const m = matchDe(T, id); if (!m) return non('aucun match à organiser'); if (!(m.creneaux[autre(m, id)] || []).includes(v) || v <= t) return non('ce créneau n’est plus proposé'); m.accord = v; (m.actif ||= {})[id] ||= t; const L = m.creneaux[id] || []; if (!L.includes(v)) m.creneaux[id] = [...L, v].slice(-5); return { ok: true }; }
export function entre(T, id, n, t) { const m = trouve(T, n); if (!m || m.etat !== 'ouvert' || (m.a !== id && m.b !== id)) return null; m.venu[id] = t; (m.actif ||= {})[id] ||= t; return reglesDe(T, m); } // il s'est présenté à la table
export function echeances(T, t, hasard = Math.random) { // 48 h pour jouer : celui qui n'a rien fait perd
  let bouge = false; if (T.etape !== 'cours') return false; for (const m of T.tours.flat()) { if (m.etat !== 'ouvert' || m.limite > t) continue; bouge = true; const { a, b } = m, seul = f => !!f(a) !== !!f(b) ? (f(a) ? a : b) : null, apres = id => m.accord && m.venu[id] >= m.accord - H / 4;
    const g = (m.accord && seul(apres)) || seul(id => m.actif && m.actif[id]); if (g) { termine(T, m, g, null, m.accord && seul(apres) ? 'absence' : 'délai', t); continue; }
    if (m.actif && !m.rallonge) { m.rallonge = true; m.limite = t + RALLONGE; continue; } // les deux ont essayé : 24 h de plus, une seule fois
    termine(T, m, m.actif ? (m.actif[a] <= m.actif[b] ? a : b) : hasard() < .5 ? a : b, null, m.actif ? 'premier à proposer' : 'tirage au sort', t); } return bouge; }
export const prochaine = T => T.etape === 'cours' ? Math.min(...T.tours.flat().filter(m => m.etat === 'ouvert').map(m => m.limite)) : T.etape === 'fini' ? T.fini + GARDE : T.cree + 3 * GARDE; // ensuite, tout est effacé
export function vue(T, id) { // ce que voit un participant : des noms, jamais les identifiants des autres
  const nom = i => { const j = i && joueur(T, i); return j ? j.nom : null; }, m0 = id && matchDe(T, id), lui = m0 && autre(m0, id), chef = !!id && T.chef === id;
  return { etape: T.etape, max: T.max, paye: T.paye, essai: ESSAI, chef, inscrit: !!joueur(T, id), moi: nom(id), gagnant: nom(T.gagnant), sacre: !!id && T.gagnant === id, joueurs: T.joueurs.map((j, i) => ({ nom: j.nom, ...(j.robot ? { robot: true } : {}), ...(j.retire ? { retire: true } : {}), ...(chef ? { place: i } : {}), ...(j.id === id ? { moi: true } : {}) })),
    tours: T.tours.map((L, i) => ({ nom: nomTour(T, i), sets: L[0] ? reglesDe(T, L[0]).sets : 1, matchs: L.map(m => ({ n: m.n, a: nom(m.a), b: nom(m.b), etat: m.etat, limite: m.limite || null, accord: m.accord || null, gagne: m.gagnant ? (m.gagnant === m.a ? 'a' : 'b') : null, score: m.score || null, raison: m.raison || null, ...(m.direct && m.etat === 'ouvert' ? { direct: true } : {}), ...(id && (m.a === id || m.b === id) ? { moi: m.a === id ? 'a' : 'b' } : {}) })) })),
    match: m0 ? { n: m0.n, tour: nomTour(T, m0.tour), contre: nom(lui), robot: !!joueur(T, lui).robot, limite: m0.limite, rallonge: !!m0.rallonge, accord: m0.accord || null, miens: m0.creneaux[id] || [], siens: m0.creneaux[lui] || [], la: !!m0.venu[lui], ...reglesDe(T, m0) } : null }; }
