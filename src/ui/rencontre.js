// ===== RENCONTRE : par-dessus la scène 3D de la recherche (render/recherche.js), seulement les noms, les cotes et ce qui se joue =====
import { $, COLORS, eq } from './sauvegarde.js';
import { el, b, cadre } from './tournoi.js';
import { bot } from './icones.js';
import { drapeau } from './pays.js';
import { couleurDe } from '../render/raquettes.js';
import { cherche, arrive } from '../render/recherche.js';
const cote = (nom, c, plus) => [el('i'), el('b', { className: nom && nom.length > 8 ? 'lg' : '' }, nom || ' '), el('span', {}, plus, c ? String(c) : ' ')];
const clair = h => { const [r, v, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .3 + v * .59 + b * .11 < 60 ? '#ffffff' : h; }; // une raquette noire a un trait blanc
const carte = () => $('#tc .ren');
// moi { nom, cote }, contre null tant qu'on cherche, la : l'autre est arrivé, bas : ce qui se joue, part() : renoncer
export function rencontre(titre, { moi, contre = null, la = !!contre, bas = null, dit, part }) {
  let c = carte(); if (!c) { c = el('div', { className: 'ren', role: 'status' }, el('div', { className: 'ad' }), el('div', { className: 'soi' }), el('div', { className: 'pt' }, el('i'), el('i'), el('i')), el('div', { className: 'rb' })); cadre(titre, [c, b('sec tard', 'Annuler', () => c.renonce())]); c.style.setProperty('--moi', clair((COLORS[eq().col] || COLORS[0])[0])); }
  c.renonce = part; c.setAttribute('aria-label', dit); if (contre) c.style.setProperty('--lui', couleurDe(contre.nom)); cherche(); if (la && contre) arrive(contre.nom);
  const cle = JSON.stringify([moi, contre, la]); if (c.cle !== cle) { c.cle = cle; c.querySelector('.soi').replaceChildren(...cote(moi.nom, moi.cote)); c.querySelector('.ad').replaceChildren(...(contre ? cote(contre.nom, contre.cote, contre.robot ? [drapeau(contre.nom, 32), bot()] : null) : [])); c.querySelector('.rb').replaceChildren(...[bas].filter(Boolean)); }
  c.classList.toggle('co', !!contre); c.classList.toggle('la', la); return c; }
