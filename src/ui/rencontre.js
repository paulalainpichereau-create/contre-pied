// ===== RENCONTRE : une petite carte posée sur la salle. Une balle passe d'une raquette à l'autre ; celle d'en face est en pointillé tant que personne ne la tient =====
import { $, COLORS, eq } from './sauvegarde.js';
import { el, b, cadre } from './tournoi.js';
import { bot } from './icones.js';
import { drapeau } from './pays.js';
import { couleurDe } from '../render/raquettes.js';
const raq = (x, c, sens) => `<g class="rq ${c}"><g transform="translate(${x} 58) rotate(${12 * sens})"><path class="man" d="M-4 20h8v23a4 4 0 0 1-8 0z"/><ellipse rx="19" ry="22"/></g></g>`;
const DESSIN = `<svg viewBox="0 0 300 126" aria-hidden="true"><path class="tb" d="M50 102h200v6H50zM76 108h6v16h-6zM218 108h6v16h-6z"/><path class="fi" d="M148.5 84h3v18h-3z"/>${raq(28, 'g', -1)}${raq(272, 'd', 1)}<g class="bx"><circle class="by" cx="50" cy="56" r="6.5"/></g></svg>`;
const cote = (nom, c, plus) => [el('b', {}, nom || ' '), el('span', {}, plus, c ? String(c) : ' ')];
const carte = () => $('#tc .ren');
// moi { nom, cote }, contre null tant qu'on cherche, la : l'autre est arrivé, bas : ce qui se joue, part() : renoncer
export function rencontre(titre, { moi, contre = null, la = !!contre, bas = null, dit, part }) {
  let c = carte(); if (!c) { c = el('div', { className: 'ren', role: 'status' }); c.innerHTML = DESSIN; c.append(el('div', { className: 'vs' }, el('div'), el('div')), el('div', { className: 'rb' })); cadre(titre, [c, b('sec tard', 'Annuler', () => c.renonce())]); c.style.setProperty('--moi', (COLORS[eq().col] || COLORS[0])[0]); }
  c.renonce = part; if (contre) c.style.setProperty('--lui', couleurDe(contre.nom)); c.setAttribute('aria-label', dit); c.classList.toggle('la', la); const [g, d] = c.querySelectorAll('.vs>div');
  g.replaceChildren(...cote(moi.nom, moi.cote)); d.replaceChildren(...(contre ? cote(contre.nom, contre.cote, contre.robot ? [drapeau(contre.nom, 27), bot()] : null) : [])); c.querySelector('.rb').replaceChildren(...[bas].filter(Boolean)); return c; }
