// ===== PROFIL ET ENTRAÎNEMENT : caractéristiques de jeu par type de frappe, réglage de la main, sauvegarde sur le serveur =====
import { appelle, identite, DEMO } from '../net/tournoi-api.js';
import { TYPES, ajoute, note, style, lisible } from '../../serveur/profil.js';
import { nomPropre, DEPART } from '../../serveur/classement.js';
import { ATELIERS } from '../ai/entrainement.js';
import { STYLES } from '../ai/automate.js';
import { DUEL } from '../net/duel.js';
import { $, sv, save, track } from './sauvegarde.js';
import { E } from './etat.js';
import { audio, SFX } from './audio.js';
import { home, show, startTuto, rondUI } from './menus.js';
import { el, b, P, T3, cadre } from './tournoi.js';
import { dessin, bot } from './icones.js';
import { drapeau, pays } from './pays.js';
import { mesures } from './mesure.js';
const car = () => sv.car = sv.car || {}, moi = () => ({ id: sv.moi.id, cle: sv.moi.cle }), phrase = s => s[0].toUpperCase() + s.slice(1);
let F = null, mot = '', arme = '', vu = 0;
// ----- mesure : chaque frappe jouée nourrit une ou deux caractéristiques
export function compte(d, bonne) { const inc = d.geste.inc || { t: 0, s: 0 }, x = { ok: bonne, q: d.q, tau: (d.tau || 0) / DUEL.gs * 1000, p: d.geste.vu.s }, T = d.kind === 'block' ? ['bl'] : d.kind === 'chop' ? [d.drop ? 'am' : 'cp'] : d.smash ? ['sm'] : [d.geste.type, inc.t < -.3 && 'li', Math.abs(inc.s) > .3 && 'ef']; for (const t of T) if (t) ajoute(car(), t, x); }
// ----- le serveur garde une copie : on la retrouve sur un autre appareil
export async function synchro() { if (DEMO || !sv.moi) { save(); return null; } const r = await appelle('/profil', { ...moi(), donnees: { main: sv.main || 'd', cal: sv.cal || null, car: car() } }); if (!r.erreur) { sv.pq = r.quand; save(); } return r; }
async function lit() { if (DEMO || !sv.moi) return null; const r = await appelle('/profil', moi()); if (!r.erreur && r.donnees && r.quand > (sv.pq || 0)) { sv.car = r.donnees.car; sv.cal = r.donnees.cal; sv.main = r.donnees.main; sv.pq = r.quand; save(); } return r; } // la copie la plus récente l'emporte
// ----- morceaux d'écran
const jauge = v => el('i', { className: 'jau' }, el('u', { style: `width:${v ?? 0}%` }));
const rangee = (C, t, on) => { const v = note(C[t], t), I = [dessin(t, 26), el('span', { className: 'cnm' }, ATELIERS[t].nom), jauge(v), el('b', {}, v === null ? '' : String(v))]; return on ? el('button', { className: 'car', on }, I) : el('div', { className: 'car' }, I); };
function courbe(L) { if (!L || L.length < 3) return null; const a = Math.min(...L), z = Math.max(...L, a + 20), x = i => (6 + i / (L.length - 1) * 288).toFixed(1), y = v => (62 - (v - a) / (z - a) * 52).toFixed(1), n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'), c = document.createElementNS(n, 'circle'); s.setAttribute('viewBox', '0 0 300 72'); s.setAttribute('class', 'cou2'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Ta cote sur les ${L.length - 1} derniers matchs, de ${L[0]} à ${L[L.length - 1]}`); p.setAttribute('d', 'M' + L.map((v, i) => x(i) + ' ' + y(v)).join('L')); c.setAttribute('cx', x(L.length - 1)); c.setAttribute('cy', y(L[L.length - 1])); c.setAttribute('r', 5); s.append(p, c); return el('div', { className: 'cob' }, s, el('p', {}, el('span', {}, String(L[0])), el('span', {}, `${L.length - 1} derniers matchs`), el('b', {}, String(L[L.length - 1])))); }
const choix = (L, v, f) => el('div', { className: 'sg' }, L.map(([k, t]) => b('', t, () => f(k), { 'aria-pressed': String(k === v) })));
const carte = f => el('div', { className: 'lco' }, el('b', {}, String(f.cote)), el('div', {}, f.joues ? [f.rang && P(`${f.rang}${f.rang > 1 ? 'e' : 'er'} sur ${f.total}`), el('p', { className: 'ser' }, el('b', {}, String(f.gagnes)), ' – ', String(f.joues - f.gagnes))] : P('Pas encore classé')));
const jeu = C => { const s = style(C); return s ? P(phrase(STYLES[s].mot) + '.', 'sty') : null; };
// ----- mon profil
function local() { const l = sv.lg || {}, f = sv.fi || {}; return { nom: sv.nm || 'Joueur', cote: DEMO ? l.cote || DEPART : f.cote || DEPART, joues: DEMO ? l.joues | 0 : f.cote ? 1 : 0, gagnes: DEMO ? l.gagnes | 0 : sv.vic | 0, rang: f.rang, total: f.total }; }
export async function profil() { audio(); mot = arme = ''; F = local(); show('tn'); E.retour = home; dessine(); const n = ++vu, r = await lit(); if (n !== vu || E.scr !== 'tn') return; if (r) { if (r.erreur) mot = r.erreur; else { F = r; if (r.responsable && sv.mes === undefined) { sv.mes = false; delete sv.me; } sv.nm = r.nom; if (sv.moi) sv.moi.nom = r.nom; save(); } dessine(); } }
const agit = async (chemin, o) => { const r = await appelle('/profil/' + chemin, { ...moi(), ...o }); mot = r.erreur ? phrase(r.erreur) + '.' : ''; return r; };
function dessine() { const f = F, C = car(), nom = el('input', { id: 'pnm', maxLength: 14, autocomplete: 'off', value: f.nom === 'Joueur' ? '' : f.nom, placeholder: 'Ton pseudo' }), cod = el('input', { id: 'pcd', maxLength: 16, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'J’ai déjà un code', 'aria-label': 'J’ai déjà un code' }), aide = sv.rond !== false;
  cadre('Mon profil', [mot && P(mot, 'tno'), el('h3', { className: 'pno' }, f.nom), carte(f), courbe(f.courbe),
    jeu(C), TYPES.map(t => rangee(C, t)), T3('Réglages'),
    choix([['g', 'Gaucher'], ['d', 'Droitier']], sv.main === 'g' ? 'g' : 'd', k => { if (k === (sv.main || 'd')) return; sv.main = k; const c = sv.cal; if (c && (c.cd || c.rv)) { const x = c.cd; if (c.rv) c.cd = c.rv; else delete c.cd; if (x) c.rv = x; else delete c.rv; } const x = C.cd; if (C.rv) C.cd = C.rv; else delete C.cd; if (x) C.rv = x; else delete C.rv; synchro(); dessine(); }),
    choix([[true, 'Cercle d’aide'], [false, 'Sans cercle']], aide, k => { sv.rond = k; save(); rondUI(); dessine(); }), choix([['fr', 'Français'], ['en', 'English']], document.documentElement.lang === 'en' ? 'en' : 'fr', k => { if (k === document.documentElement.lang) return; sv.lang = k; save(); location.reload(); }),
    !DEMO && [choix([[true, 'Statistiques anonymes'], [false, 'Aucune']], sv.mes !== false, k => { sv.mes = k; if (!k) delete sv.me; save(); dessine(); }), P('Des totaux par jour, pour améliorer le jeu. Rien ne permet de te reconnaître.', 'tpe')],
    f.responsable && b('sec', 'Voir les mesures du jeu', () => { E.retour = profil; mesures(); }),
    el('label', { htmlFor: 'pnm' }, 'Pseudo'), el('div', { className: 'tdu' }, nom, b('sec', 'Changer', async () => { const n = nomPropre(nom.value); if (!n) { mot = 'Choisis un pseudo.'; return dessine(); } if (!DEMO && sv.moi) { const r = await agit('nom', { nom: n }); if (r.erreur) return dessine(); sv.moi.nom = n; } sv.nm = n; F.nom = n; save(); mot = 'Pseudo changé.'; dessine(); })),
    !DEMO && [T3('Garder mon profil'), sv.moi ? [P(sv.sec ? 'Note ce code et garde-le pour toi.' : 'Un code pour retrouver ton profil ailleurs.', 'tpe'), sv.sec && el('p', { className: 'sec12' }, sv.sec.replace(/(.{4})(?=.)/g, '$1 ')), b('sec', sv.sec ? 'Changer de code' : f.secours ? 'Créer un nouveau code' : 'Créer mon code', async () => { const r = await agit('secours'); if (!r.erreur) { sv.sec = r.code; save(); } dessine(); })] : null,
      cod, b('sec', arme === 'retrouve' ? 'Confirmer : remplacer le profil de cet appareil' : 'Retrouver mon profil', async () => { const c = lisible(cod.value) || arme2; if (c.length !== 12) { mot = 'Le code a douze signes.'; return dessine(); } if (sv.moi && f.joues && arme !== 'retrouve') { arme = 'retrouve'; arme2 = c; return dessine(); } arme = ''; const r = await appelle('/retrouve', { code: c }); if (r.erreur) { mot = phrase(r.erreur) + '.'; return dessine(); } sv.moi = { id: r.id, cle: r.cle, nom: r.nom }; sv.nm = r.nom; sv.sec = c; sv.pq = 0; sv.fi = null; sv.vic = 0; save(); track('retrouve'); await profil(); mot = 'Profil retrouvé.'; dessine(); }),
      sv.moi && b('trx', arme === 'efface' ? 'Confirmer : tout effacer, sans retour possible' : 'Effacer mon profil', async () => { if (arme !== 'efface') { arme = 'efface'; return dessine(); } arme = ''; const r = await agit('efface'); if (r.erreur) return dessine(); for (const k of ['moi', 'sec', 'fi', 'car', 'cal', 'pq', 'vic', 'nm']) delete sv[k]; save(); F = local(); mot = 'Profil effacé du serveur et de cet appareil.'; dessine(); })]],
    [b('cta', 'M’entraîner', entrainement)]); }
let arme2 = '';
// ----- entraînement : la découverte, puis un atelier par type de frappe
export function entrainement() { audio(); show('tn'); E.tm = null; E.retour = home; const C = car(); cadre('Entraînement', [TYPES.map(t => rangee(C, t, () => lance(t))), b('sec', 'Les bases', () => startTuto())]); $('#tc').scrollTop = 0; }
function lance(t) { startTuto(t); }
export function finAtelier(t, S) { // bilan
  const bon = S.filter(e => e.ok).length, avant = note(car()[t], t); for (const e of S) ajoute(car(), t, { ok: e.ok, q: e.q, tau: (e.tau || 0) - (sv.cal && (sv.cal[t] || sv.cal).ms || 0), p: e.p }); save(); track('atelier', { t, bon, sur: S.length }); synchro(); const ap = note(car()[t], t), i = TYPES.indexOf(t), suite = TYPES[(i + 1) % TYPES.length];
  setTimeout(() => { if (E.scr !== 'play') return; SFX.crowd(.5); show('tn'); E.retour = entrainement; cadre(ATELIERS[t].nom, [el('div', { className: 'tga' }, el('b', {}, `${bon}/${S.length}`)), rangee(car(), t), avant !== null && ap !== null && ap !== avant ? P(`${ap > avant ? '+' : '−'}${Math.abs(ap - avant)}`, 'tce ' + (ap > avant ? 'pl' : 'mo')) : null], [b('cta', `Suivant : ${ATELIERS[suite].nom.toLowerCase()}`, () => lance(suite)), b('sec', 'Refaire', () => lance(t))]); }, 1500); }
// ----- la fiche d'un autre joueur, depuis le classement
export async function voirFiche(x, retour) { E.retour = retour; const n = ++vu; if (x.robot) return cadre(x.nom, [carte1(x), el('p', { className: 'sty' }, drapeau(x.nom, 36), ' ', pays(x.nom), bot())]);
  cadre(x.nom, [P('Chargement…')]); const r = await appelle('/fiche/' + x.pub); if (n !== vu || E.scr !== 'tn') return; if (r.erreur) return cadre(x.nom, [P(phrase(r.erreur) + '.')]); cadre(r.nom, [carte(r), courbe(r.courbe), jeu(r.car), P(r.main === 'g' ? 'Gaucher' : 'Droitier'), TYPES.map(t => rangee(r.car, t))]); }
const carte1 = x => el('div', { className: 'lco' }, el('b', {}, String(x.cote)), el('div', {}, P(`${x.rang}${x.rang > 1 ? 'e' : 'er'} du classement`)));
$('#pf').onclick = profil; $('#tu').onclick = () => sv.tuto ? entrainement() : startTuto();
if (!DEMO && sv.moi) setTimeout(() => lit(), 1500);
E.synchro = synchro;
