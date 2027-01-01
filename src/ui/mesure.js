// ===== MESURE : ce qu'on envoie pour savoir si le jeu plaît. Jamais qui, jamais de numéro : « quelqu'un arrivé tel jour est revenu le lendemain ». On peut la couper dans le profil =====
import { SERVEUR, DEMO, appelle } from '../net/tournoi-api.js';
import { DUREES } from '../../serveur/mesures.js';
import { sv, save } from './sauvegarde.js';
import { el, b, P, T3, cadre } from './tournoi.js';
import { E } from './etat.js';
import { show } from './menus.js';
const jour = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, ecart = (a, z) => Math.round((Date.parse(z) - Date.parse(a)) / 864e5);
const permis = () => !DEMO && sv.mes !== false && !(navigator.webdriver && !window.__mesure); let M = null, tard = 0, cache = 0, c0 = document.hidden ? performance.now() : 0, vif = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) c0 = performance.now(); else { if (c0) cache += performance.now() - c0; c0 = 0; ouvre(); } });
const pose = (j, k) => { (M.q ||= []).push([j, k]); if (M.q.length > 120) M.q.splice(0, M.q.length - 120); save(); clearTimeout(tard); tard = setTimeout(envoie, 1500); }, une = (k, j = M.d) => { if ((M.f ||= {})[k]) return false; M.f[k] = 1; pose(j, k); return true; };
async function envoie() { if (!permis() || vif || !M.q || !M.q.length) return; vif = true; const L = M.q.slice(0, 24); try { const r = await fetch(SERVEUR + '/mesure', { method: 'POST', keepalive: true, body: JSON.stringify({ s: M.s, L }) }); if (r.ok || r.status === 400) { M.q.splice(0, L.length); save(); } } catch (e) { } vif = false; if (M.q.length && M.q.length < 120 && !E.mesPanne) { E.mesPanne = true; setTimeout(() => { E.mesPanne = false; envoie(); }, 20000); } } // hors ligne : on garde, on réessaie
function ouvre() { // à chaque ouverture : nouveau venu, ou revenu n jours après sa première fois
  if (!permis()) return; if (!sv.me) { const ancien = !!(sv.tuto || sv.moi || (sv.log || []).length > 2), s = (new URLSearchParams(location.search).get('s') || '').toLowerCase(); sv.me = { d: jour(), s: ancien ? 'ancien' : /^[a-z0-9]{1,12}$/.test(s) ? s : 'direct' }; } M = sv.me; une('arr');
  const n = ecart(M.d, jour()); if (n >= 1 && n <= 30) { if (une('r' + n) && M.f.m0) pose(M.d, 'r' + n + (M.f.o0 ? 'o' : 'm')); if (n <= 7) une('sem'); } lien(); }
function lien() { const m = /^#t=([0-9a-f]{8})$/.exec(location.hash), d = /m=([a-z0-9]{6})\b/.exec(location.hash), c = m ? 't' + m[1] : d ? 'd' + d[1] : null; if (!c || (M.l || []).some(x => x[0] === c) || m && (sv.tr || []).some(x => x.code === m[1])) return; (M.l ||= []).unshift([c, 0]); M.l = M.l.slice(0, 20); pose(jour(), m ? 'lt' : 'ld'); } // son propre tournoi ne compte pas
const pas = (c, v, k) => { const x = M && (M.l || []).find(x => x[0] === c); if (!x || x[1] & v) return; x[1] |= v; pose(jour(), k); };
// ce que le reste du jeu signale
export function mesure(k, c) { if (!permis()) return; if (!M) ouvre(); if (!M) return;
  if (k === 'echange') { if (M.f.ech || M.s === 'ancien') return; const s = (performance.now() - cache) / 1000; une('ech'); pose(M.d, 'e' + (DUREES.find(x => s < x) || 'plus')); }
  else if (k === 'fin') { M.ro = 0; une('fin'); pose(jour(), 'md'); if (jour() === M.d) une('m0'); }
  else if (k === 'revue') { if (M.ro) return; M.ro = 1; pose(jour(), 'mo'); une('rvo'); if (jour() === M.d) une('o0'); }
  else if (k === 'inscrit') pas('t' + c, 1, 'li'); else if (k === 'tournoi') pas('t' + c, 2, 'lj'); else if (k === 'deux') pas('d' + c, 2, 'lp'); }
E.mesure = mesure; addEventListener('hashchange', () => { if (M) lien(); }); ouvre();
// ----- le tableau de bord, visible seulement par le responsable du jeu
let src = null, jours = 30; const PEU = 20, pct = x => x.p === null ? '–' : x.p + ' %', sous = (x, t) => `${x.n} sur ${x.sur} ${t}`;
const carte = (t, x, but, d) => el('div', { className: 'mes' + (x.sur < PEU ? ' peu' : '') }, el('p', {}, t), el('b', {}, pct(x)), el('small', {}, d), el('small', {}, x.sur < PEU ? 'Trop peu de joueurs pour conclure' : but));
export async function mesures() { show('tn'); cadre('Mesures', [P('Chargement…')]); const r = await appelle('/mesures', { id: sv.moi.id, cle: sv.moi.cle, src, jours }); if (E.scr !== 'tn') return; if (r.erreur) return cadre('Mesures', [P(r.erreur)]);
  const seg = (L, v, f) => el('div', { className: 'sg' }, L.map(([k, t]) => b('', t, () => { f(k); mesures(); }, { 'aria-pressed': String(k === v) }))), m = r.echange.mediane;
  cadre('Mesures', [seg([[7, '7 jours'], [30, '30 jours']], jours, k => { jours = k; }), r.sources.length > 1 && seg([[null, 'Tous'], ...r.sources.slice(0, 4).map(s => [s, s])], src, k => { src = k; }), el('p', { className: 'tnb' }, el('b', {}, String(r.nouveaux)), ' nouveaux appareils'),
    carte('Premier échange en moins de 30 s', r.echange, m ? m === 'plus' ? 'Un sur deux met plus de 120 s' : `Un sur deux y arrive en moins de ${m} s` : '', sous(r.echange, 'nouveaux')),
    carte('Lien reçu, partie jouée', r.lien, `Tournoi : ${r.tournoi.ouvert} ouverts, ${r.tournoi.inscrit} inscrits, ${r.tournoi.joue} joués`, sous(r.lien, 'liens ouverts')),
    carte('Revenus le lendemain', r.j1, '', sous(r.j1, 'nouveaux')), carte('Revenus le 7e jour', r.j7, `Au moins une fois dans la semaine : ${pct(r.semaine)}`, sous(r.j7, 'nouveaux')),
    carte('Joueurs qui ouvrent la revue', r.revue, `Après un match : ${pct(r.revueMatch)}`, sous(r.revue, 'joueurs ayant fini un match')),
    T3('La revue fait-elle revenir ?'), el('div', { className: ['mes', 'peu'].join(' ') }, el('p', {}, 'Revenus le lendemain'), el('small', {}, `Revue ouverte : ${pct(r.avecRevue)} (${r.avecRevue.n} sur ${r.avecRevue.sur})`), el('small', {}, `Revue pas ouverte : ${pct(r.sansRevue)} (${r.sansRevue.n} sur ${r.sansRevue.sur})`), el('small', {}, 'Un écart est un indice, pas une preuve.'))]); }
