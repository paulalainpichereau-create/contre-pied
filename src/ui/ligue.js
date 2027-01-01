// ===== LIGUE PUBLIQUE : un seul classement, une cote Elo, un adversaire de ton niveau =====
import { appelle, identite, DEMO } from '../net/tournoi-api.js';
import { salle, versSalle } from '../net/salle.js';
import { table } from '../net/table.js';
import { vise, nouvelleCote, tableau, nomPropre, presents, DEPART, REGLES } from '../../serveur/classement.js';
import { $, sv, save, has, track } from './sauvegarde.js';
import { GEAR } from '../physics/constants.js';
import { E } from './etat.js';
import { audio, SFX, buzz } from './audio.js';
import { G } from './partie.js';
import { txt, scoreFin, parfait } from './messages.js';
import { home, show } from './menus.js';
import { motFin } from './habillage.js';
import { revPrete } from './panneau-revue.js';
import { joie } from '../render/foule.js';
import { profil, voirFiche } from './profil.js';
import { el, b, P, T3, cadre } from './tournoi.js';
import { dessin, bot } from './icones.js';
import { drapeau } from './pays.js';
import { rencontre } from './rencontre.js';
let revanche = false, F = null, tic = 0, t0 = 0, essai = 0, note = '';
const moi = () => ({ id: sv.moi.id, cle: sv.moi.cle }), signe = d => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d);
// ----- démonstration : ta cote reste sur cet appareil, tous les adversaires sont des bots
const lg = () => sv.lg = sv.lg || { cote: DEPART, joues: 0, gagnes: 0, derniers: [] };
function ficheDemo() { const EL = presents(1), la = new Set(EL.map(x => x.id)), j = { id: 'moi', nom: sv.nm || 'Joueur', ...lg() }, T = tableau(j.joues ? [j] : []), i = T.findIndex(x => x.id === 'moi'), net = x => ({ rang: x.rang, nom: x.nom, cote: x.cote, robot: x.robot, style: x.style, la: x.id === 'moi' || la.has(x.id), moi: x.id === 'moi' }); return { nom: j.nom, cote: j.cote, joues: j.joues, gagnes: j.gagnes, rang: i < 0 ? null : i + 1, total: T.length, tete: T.slice(0, 5).map(net), autour: i < 0 ? [] : T.slice(Math.max(5, i - 3), i + 4).map(net), derniers: j.derniers, ligne: { joueurs: 1, bots: EL.length } }; }
async function fiche() { const r = DEMO ? ficheDemo() : sv.moi ? await appelle('/ligue', moi()) : null; if (r && !r.erreur && r.joues) { sv.fi = { cote: r.cote, rang: r.rang, total: r.total }; sv.vic = Math.max(sv.vic | 0, r.gagnes | 0); save(); } return r; }
function quitte() { clearInterval(tic); essai++; if (!DEMO && sv.moi && F && F.cherche) appelle('/ligue/annuler', moi()); E.retour = null; F = null; home(); }
async function ouvre(garde) { E.tm = null; if (!garde) note = ''; show('tn'); E.retour = quitte; clearInterval(tic); if (!F) cadre('Ligue', [P('Chargement…')]); const n = ++essai, r = await fiche(); if (n !== essai || E.scr !== 'tn') return; if (r && r.erreur) return panne(r.erreur, ouvre); F = r || { cote: DEPART, joues: 0, neuf: true, tete: [], autour: [], derniers: [] }; dessine(); }
const panne = (mot, encore) => cadre('Ligue', [P(mot), ], [b('cta', 'Réessayer', () => encore()), b('sec', 'Match amical', amical)]);
function amical() { F = { cote: (sv.fi || {}).cote || DEPART, joues: 9 }; trouve({ contre: proche(F), amical: true }); }
const proche = (j, sauf) => presents(1).filter(x => x.nom !== sauf).sort((a, b) => Math.abs(a.cote - vise(j)) - Math.abs(b.cote - vise(j)))[Math.random() * 3 | 0];
// le bouton Jouer de l'accueil : droit au match, sauf s'il manque un pseudo
async function jouer(r0) { revanche = r0 === true; audio(); E.tm = null; note = ''; F = null; show('tn'); E.retour = quitte; clearInterval(tic); t0 = 0; cherchant(); const n = ++essai, r = await fiche(); if (n !== essai || E.scr !== 'tn') return; if (r && r.erreur) return panne(r.erreur, jouer); F = r || { cote: DEPART, joues: 0, neuf: true, tete: [], autour: [], derniers: [] }; F.neuf || (DEMO && !F.joues) ? dessine() : cherche(); }
const ligne = x => el('li', { className: (x.moi ? 'moi' : '') + (x.la ? ' la' : ''), tabIndex: 0, role: 'button', on: () => x.moi ? profil() : (x.robot || x.pub) && voirFiche(x, () => ouvre()) }, el('i', {}, String(x.rang)), x.robot && drapeau(x.nom), el('span', {}, x.nom, x.robot && bot()), el('b', {}, String(x.cote)));
function dessine() { const f = F, c = el('input', { id: 'lnom', maxLength: 14, autocomplete: 'off', placeholder: 'Ton pseudo', 'aria-label': 'Ton pseudo, visible par tous', value: sv.nm || '' }), neuf = f.neuf || (DEMO && !f.joues);
  cadre('Ligue', [note && P(note, 'tno'), el('div', { className: 'lco' }, el('b', {}, String(f.cote)), el('div', {}, f.joues ? [P(`${f.rang}${f.rang > 1 ? 'e' : 'er'} sur ${f.total}`), serie(f)] : P('Ta cote'))),
    neuf && c,
    f.derniers.length ? [el('ul', { className: 'lig der' }, f.derniers.slice(0, 5).map(m => el('li', {}, m.robot && drapeau(m.contre), el('span', {}, m.contre, m.robot && bot(), el('small', {}, '  ' + (m.forfait ? 'forfait' : m.score.map(s => s.join('-')).join(', ')))), el('b', { className: m.delta < 0 ? 'mo' : '' }, signe(m.delta)))))] : null,
    f.tete.length ? [el('ul', { className: 'lig' }, f.tete.map(ligne), f.autour.length && f.autour[0].rang > 6 ? el('li', { className: 'sep' }, '…') : null, f.autour.map(ligne))] : null],
    [b('cta', 'Jouer', async () => { revanche = false; audio(); if (neuf) { const n = nomPropre(c.value); if (!n) { note = 'Choisis un pseudo.'; return dessine(); } sv.nm = n; save(); if (!DEMO) { const r = await identite(n); if (r.erreur) { note = r.erreur; return dessine(); } } } note = ''; cherche(); })]); }
const soi = () => ({ nom: sv.nm, cote: F && F.cote || (sv.fi || {}).cote || (DEMO ? lg().cote : 0) });
function cherchant() { if (!t0) t0 = performance.now(); rencontre('Ligue', { moi: soi(), dit: 'Recherche d’un adversaire', part() { clearInterval(tic); essai++; if (F) F.cherche = false; if (!DEMO && sv.moi) appelle('/ligue/annuler', moi()); ouvre(); } }); }
const serie = f => el('p', { className: 'ser' }, el('b', {}, String(f.gagnes)), ' – ', String(f.joues - f.gagnes));
function cherche() { if (!$('#tc .ren')) t0 = 0; show('tn'); E.retour = quitte; clearInterval(tic); F.cherche = true; const n = ++essai; cherchant(); let occupe = false;
  const un = async () => { if (occupe || E.scr !== 'tn' || n !== essai || document.hidden) return; occupe = true; const r = await appelle('/ligue/chercher', { ...moi(), revanche }); occupe = false; if (n !== essai) return; if (r.erreur) { clearInterval(tic); F.cherche = false; note = r.erreur; return dessine(); } if (r.salle) { clearInterval(tic); return trouve(r); } };
  if (DEMO) { const l = lg(), der = l.derniers[0]; trouve({ contre: (revanche && der && !der.gagne && tableau([]).find(x => x.nom === der.contre)) || proche(l, der && der.contre) }); return; }
  un(); tic = setInterval(un, 2000); }
function trouve(r) { F.cherche = false; const n = ++essai, c = r.contre; if (!t0) cherchant(); // on voit au moins un aller de balle avant l'arrivée de l'adversaire
  setTimeout(() => { if (n !== essai || E.scr !== 'tn') return; t0 = 0; SFX.armed(); buzz([20, 50, 20]); face(r); setTimeout(() => n === essai && E.scr === 'tn' && joue(r), 1700); }, Math.max(0, 750 - (performance.now() - t0))); }
const face = (r, part = () => { essai++; ouvre(); }) => rencontre('Ligue', { moi: soi(), contre: r.contre, dit: `${r.contre.nom}, ${r.contre.cote}`, bas: r.amical ? P('Match amical') : gain(r.contre), part });
function gain(c) { const j = { cote: F.cote, joues: F.joues }; return el('p', { className: 'enj' }, el('span', { 'aria-label': 'Victoire' }, signe(nouvelleCote(j, c, 1) - F.cote)), el('span', { 'aria-label': 'Défaite' }, signe(nouvelleCote(j, c, 0) - F.cote))); }
function joue(r) { const c = r.contre, retour = () => { F = null; ouvre(true); }; note = ''; E.retour = null; E.tm = { sortie: retour }; E.forf = r.amical ? '' : signe(nouvelleCote({ cote: soi().cote || DEPART, joues: F ? F.joues : 9 }, c, 0) - (soi().cote || DEPART)); let delta = null, prix = '', piece = '';
  const bilan = () => { $('#gain').replaceChildren(); if (r.amical) $('#gain').append(el('b', {}, 'Match amical')); else if (delta) $('#gain').append(el('b', {}, `${delta.apres}`), el('strong', { className: delta.apres < delta.avant ? 'mo' : 'pl' }, signe(delta.apres - delta.avant))); else txt($('#gain'), '…'); if (prix) $('#gain').append(el('span', {}, dessin('jeton', 18), ' ', prix, ' jetons')); if (piece) $('#gain').append(el('span', {}, dessin('raquette', 18), ' ', 'Nouveau : ', piece)); };
  const relie = DEMO || r.amical ? () => table({ bots: [null, c], noms: ['', c.nom], regles: { ...REGLES }, fin(m, dit) { if (r.amical) return; const l = lg(), g = m.gagnant === 0 ? 1 : 0, avant = l.cote; l.cote = nouvelleCote(l, c, g); l.joues++; l.gagnes += g; l.derniers = [{ contre: c.nom, robot: true, gagne: !!g, delta: l.cote - avant, score: m.passes, forfait: !!m.forfait }, ...l.derniers].slice(0, 8); save(); dit({ k: 'cote', avant, apres: l.cote }); } }) : versSalle(r.salle);
  const etat = t => { if (t === 'attente') return face(r, E.retour = () => { if (E.quitte) { E.quitte(); E.quitte = null; } E.tm = null; retour(); }); note = /personne n’est venu|nobody came/i.test(t) ? `${c.nom} n’est pas venu. Aucun point perdu.` : t; E.tm = null; retour(); }; etat('attente');
  salle(relie, { nom: c.nom, etat, cote(m) { delta = m; sv.fi = { ...(sv.fi || {}), cote: m.apres }; save(); if (E.scr === 'end') bilan(); }, fini(f) { E.tm = { sortie: retour, nom: c.nom }; G.state = 'over'; show('end'); const e = $('#end'), g = f.gagne; txt(e.querySelector('h2'), g ? 'Victoire' : 'Défaite'); { const av = Object.values(GEAR).flat().filter(has), pt = f.passes.reduce((t, p) => t + (p[0] | 0), 0), tot = f.forfait ? 0 : 10 + pt + (g ? 30 : 0); sv.pcs = (sv.pcs | 0) + tot; if (g && !f.forfait && !r.amical) sv.vic = (sv.vic | 0) + 1; const nv = Object.values(GEAR).flat().find(p => has(p) && !av.includes(p)); prix = tot ? `+${tot}` : ''; piece = nv ? nv.full || nv.name.toLowerCase() : ''; save(); track('finligue', { win: g, contre: c.nom, sc: f.passes.map(p => p.join('-')).join(' ') }); } scoreFin(e.querySelector('.sc'), { ...f, b: c.nom }); motFin(g); $('#adv').hidden = true; const st = G.stats || {}; e.querySelector('.st').replaceChildren(...[[st.rally, 'échange max'], [st.win, 'gagnants'], [parfait(), 'parfaites']].map(a => el('span', {}, el('b', {}, String(a[0] ?? 0)), a[1]))); bilan(); revPrete(c.nom);
    joie(g ? 1 : .3, g ? 4 : 1.5); SFX.crowd(g ? 1.4 : .4); if (g) buzz([40, 60, 40, 60, 90]); const encore = () => { E.tm = null; $('#rev').hidden = true; show('tn'); r.amical ? amical() : jouer(rv); }, rv = !g && !!c.robot && !r.amical && !f.forfait; txt($('#e1'), rv ? 'Revanche' : 'Rejouer'); $('#e1').disabled = false; $('#e1').onclick = E.revJoue = encore; txt($('#e2'), 'Ligue'); $('#e2').onclick = home; } }); }
$('#go').onclick = () => jouer(); $('#cl').onclick = () => { audio(); F = null; ouvre(); };
if (!DEMO && sv.moi) setTimeout(() => fiche().then(() => { if (E.scr === 'home') home(); }), 600); // à l'ouverture : je suis compté parmi les joueurs en ligne, et ma cote est à jour
