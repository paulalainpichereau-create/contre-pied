// ===== LIGUE PUBLIQUE : un seul classement, une cote Elo, un adversaire de ton niveau =====
import { appelle, identite, DEMO } from '../net/tournoi-api.js';
import { salle, versSalle } from '../net/salle.js';
import { table } from '../net/table.js';
import { STYLES } from '../ai/automate.js';
import { nouvelleCote, tableau, adversaire, nomPropre, robots, DEPART, ATTENTE, REGLES } from '../../serveur/classement.js';
import { $, sv, save } from './sauvegarde.js';
import { E } from './etat.js';
import { audio, SFX, buzz } from './audio.js';
import { G } from './partie.js';
import { txt, scoreFin } from './messages.js';
import { home, show } from './menus.js';
import { motFin } from './habillage.js';
import { revPrete } from './panneau-revue.js';
import { joie } from '../render/foule.js';
import { el, b, P, T3, cadre } from './tournoi.js';
let F = null, tic = 0, essai = 0, note = '';
const moi = () => ({ id: sv.moi.id, cle: sv.moi.cle }), signe = d => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d);
// ----- démonstration : ta cote reste sur cet appareil, tous les adversaires sont des bots
const lg = () => sv.lg = sv.lg || { cote: DEPART, joues: 0, gagnes: 0, derniers: [] };
function ficheDemo() { const j = { id: 'moi', nom: sv.nm || 'Joueur', ...lg() }, T = tableau(j.joues ? [j] : []), i = T.findIndex(x => x.id === 'moi'), net = x => ({ rang: x.rang, nom: x.nom, cote: x.cote, robot: x.robot, moi: x.id === 'moi' }); return { nom: j.nom, cote: j.cote, joues: j.joues, gagnes: j.gagnes, rang: i < 0 ? null : i + 1, total: T.length, tete: T.slice(0, 5).map(net), autour: i < 0 ? [] : T.slice(Math.max(5, i - 3), i + 4).map(net), derniers: j.derniers }; }
async function fiche() { if (DEMO) return ficheDemo(); return sv.moi ? appelle('/ligue', moi()) : null; }
function quitte() { clearInterval(tic); essai++; if (!DEMO && sv.moi && F && F.cherche) appelle('/ligue/annuler', moi()); E.retour = null; F = null; home(); }
async function ouvre(garde) { E.tm = null; if (!garde) note = ''; show('tn'); E.retour = quitte; clearInterval(tic); if (!F) cadre('Ligue', [P('Chargement…')]); const n = ++essai, r = await fiche(); if (n !== essai || E.scr !== 'tn') return; if (r && r.erreur) return cadre('Ligue', [P(r.erreur)], [b('cta', 'Réessayer', () => ouvre())]); F = r || { cote: DEPART, joues: 0, neuf: true, tete: [], autour: [], derniers: [] }; dessine(); }
const ligne = x => el('li', { className: x.moi ? 'moi' : '' }, el('i', {}, String(x.rang)), el('span', {}, x.nom, x.robot && el('small', {}, ' bot'), x.moi && el('small', {}, ' toi')), el('b', {}, String(x.cote)));
function dessine() { const f = F, c = el('input', { id: 'lnom', maxLength: 14, autocomplete: 'off', placeholder: 'Ton pseudo', value: sv.nm || '' }), neuf = f.neuf || (DEMO && !f.joues);
  cadre('Ligue', [note && P(note, 'tno'), el('div', { className: 'lco' }, el('b', {}, String(f.cote)), el('div', {}, P(f.joues ? `${f.rang}e sur ${f.total}` : 'Ta cote de départ'), P(f.joues ? `${f.gagnes} gagné${f.gagnes > 1 ? 's' : ''} sur ${f.joues}` : 'Classé dès ton premier match'))),
    neuf && [el('label', { htmlFor: 'lnom' }, 'Ton pseudo, visible par tous'), c], P('Deux sets gagnants de 11 points, contre un joueur de ton niveau. Compte environ cinq minutes. Gagner contre plus fort rapporte plus, perdre contre plus faible coûte plus.', 'tpe'), DEMO && P('Démonstration : tes adversaires sont des bots et ta cote reste sur cet appareil.', 'tdm'),
    f.derniers.length ? [T3('Derniers matchs'), el('ul', { className: 'lig' }, f.derniers.slice(0, 5).map(m => el('li', {}, el('span', {}, `${m.gagne ? 'Gagné' : 'Perdu'} contre ${m.contre}`, m.robot && el('small', {}, ' bot'), el('small', {}, '  ' + (m.forfait ? 'forfait' : m.score.map(s => s.join('-')).join(', ')))), el('b', { className: m.delta < 0 ? 'mo' : '' }, signe(m.delta)))))] : null,
    f.tete.length ? [T3('Classement'), el('ul', { className: 'lig' }, f.tete.map(ligne), f.autour.length && f.autour[0].rang > 6 ? el('li', { className: 'sep' }, '…') : null, f.autour.map(ligne)), P('Les bots tiennent les places libres. Chacun garde toujours le même niveau et le même style, et ils s’effacent quand des joueurs arrivent.', 'tpe')] : null],
    [b('cta', 'Trouver un match', async () => { audio(); if (neuf) { const n = nomPropre(c.value); if (!n) { note = 'Choisis un pseudo.'; return dessine(); } sv.nm = n; save(); if (!DEMO) { const r = await identite(n); if (r.erreur) { note = r.erreur; return dessine(); } } } note = ''; cherche(); })]); }
function attente(s, e) { cadre('Ligue', [el('div', { className: 'tga' }, P('Recherche'), el('b', {}, String(F.cote))), P(`Joueurs entre ${F.cote - e} et ${F.cote + e}, depuis ${s} s`, 'tce'), P(`Personne après ${ATTENTE} secondes ? Tu joues contre un bot de ton niveau, annoncé comme tel.${F.joues >= 10 ? ' Il compte moitié moins.' : ''}`, 'tpe')], [b('cta blanc', 'Annuler', () => { clearInterval(tic); essai++; F.cherche = false; if (!DEMO) appelle('/ligue/annuler', moi()); ouvre(); })]); }
function cherche() { show('tn'); E.retour = quitte; clearInterval(tic); F.cherche = true; const n = ++essai; attente(0, 75); let occupe = false;
  const un = async () => { if (occupe || E.scr !== 'tn' || n !== essai || document.hidden) return; occupe = true; const r = await appelle('/ligue/chercher', moi()); occupe = false; if (n !== essai) return; if (r.erreur) { clearInterval(tic); F.cherche = false; note = r.erreur; return dessine(); } if (r.salle) { clearInterval(tic); return trouve(r); } attente(r.attente, r.ecart); };
  if (DEMO) { const l = lg(), der = l.derniers[0], L = robots(0).filter(x => !der || x.nom !== der.contre).sort((a, b) => Math.abs(a.cote - l.cote) - Math.abs(b.cote - l.cote)); setTimeout(() => n === essai && trouve({ contre: L[Math.random() * 4 | 0] }), 900); return; }
  un(); tic = setInterval(un, 2000); }
function trouve(r) { F.cherche = false; const n = ++essai, c = r.contre; SFX.armed(); buzz([20, 50, 20]); cadre('Ligue', [el('div', { className: 'tga' }, P(c.robot ? 'Bot' : 'Adversaire'), el('b', {}, c.nom), P(`Cote ${c.cote}${c.style && STYLES[c.style] ? ', ' + STYLES[c.style].mot : ''}`)), P(gain(c), 'tce')]); setTimeout(() => n === essai && E.scr === 'tn' && joue(r), 1700); }
function gain(c) { const j = { cote: F.cote, joues: F.joues }; return `Victoire ${signe(nouvelleCote(j, c, 1) - F.cote)}, défaite ${signe(nouvelleCote(j, c, 0) - F.cote)}`; }
function joue(r) { const c = r.contre, retour = () => { F = null; ouvre(true); }; note = ''; E.retour = null; E.tm = { sortie: retour }; let delta = null;
  const bilan = () => { $('#gain').replaceChildren(); if (delta) $('#gain').append(el('b', {}, `${delta.apres}`), el('strong', {}, `${signe(delta.apres - delta.avant)} au classement`)); else txt($('#gain'), 'Calcul de ta cote…'); };
  const relie = DEMO ? () => table({ bots: [null, c], noms: ['', c.nom], regles: { ...REGLES }, fin(m, dit) { const l = lg(), g = m.gagnant === 0 ? 1 : 0, avant = l.cote; l.cote = nouvelleCote(l, c, g); l.joues++; l.gagnes += g; l.derniers = [{ contre: c.nom, robot: true, gagne: !!g, delta: l.cote - avant, score: m.passes, forfait: !!m.forfait }, ...l.derniers].slice(0, 8); save(); dit({ k: 'cote', avant, apres: l.cote }); } }) : versSalle(r.salle);
  const etat = t => { if (t === 'attente') return cadre('Ligue', [el('div', { className: 'tga' }, P('Tu es à la table'), P(`En attente de ${c.nom}…`))], [b('cta blanc', 'Quitter', () => { if (E.quitte) { E.quitte(); E.quitte = null; } E.tm = null; retour(); })]); note = /personne n’est venu/i.test(t) ? `${c.nom} n’est pas venu. Aucun point perdu.` : t; E.tm = null; retour(); }; etat('attente');
  salle(relie, { nom: c.nom, etat, cote(m) { delta = m; if (E.scr === 'end') bilan(); }, fini(f) { E.tm = { sortie: retour, nom: c.nom }; G.state = 'over'; show('end'); const e = $('#end'), g = f.gagne; txt(e.querySelector('h2'), g ? 'Victoire' : 'Défaite'); scoreFin(e.querySelector('.sc'), { ...f, b: c.nom }); motFin(g); $('#adv').hidden = $('#obj').hidden = true; e.querySelector('.med').textContent = ''; const st = G.stats || {}; e.querySelector('.st').replaceChildren(...[[st.rally, 'plus long échange'], [st.win, 'coups gagnants'], [st.perfect, 'frappes parfaites']].map(a => el('span', {}, el('b', {}, String(a[0] | 0)), a[1]))); bilan(); revPrete(c.nom, true);
    joie(g ? 1 : .3, g ? 4 : 1.5); SFX.crowd(g ? 1.4 : .4); if (g) buzz([40, 60, 40, 60, 90]); if (E.foe) E.foe.mood = g ? -1 : 1; const encore = async () => { E.tm = null; $('#rev').hidden = true; show('tn'); cadre('Ligue', [P('Chargement…')]); const n = ++essai, r = await fiche(); if (n !== essai) return; if (!r || r.erreur) return ouvre(); F = r; cherche(); }; txt($('#e1'), 'Nouveau match'); $('#e1').disabled = false; $('#e1').onclick = E.revJoue = encore; txt($('#e2'), 'Classement'); $('#e2').onclick = home; } }); }
$('#cl').onclick = () => { audio(); F = null; ouvre(); };
