import { $, sv, COLORS, eq } from './sauvegarde.js';
import { txt } from './messages.js';
// ===== POINT D'IMPACT : où la balle a touché la raquette, juste après chaque frappe et dans la revue =====
export const CENTRE = .58, BORD = 1.16; // en rayons de palette ; au-delà du bord (rayon de la balle compris), la raquette a dû aller chercher la balle
export const zone = i => { const r = Math.hypot(i.x, i.y); return r <= CENTRE ? 0 : r <= BORD ? 1 : 2; }, MOTS = ['Au centre', 'Au bord', 'Rattrapée'], TEINTES = ['#ffd23f', '#ffffff', '#ff8f78'];
const couleur = () => (COLORS[eq().col] || COLORS[0])[0];
export const palette = () => `<rect x="138" y="166" width="24" height="62" rx="7" fill="#c98f52"/><path d="M118 160Q138 172 138 186H162Q162 172 182 160Z" fill="#d3a566"/><ellipse cx="150" cy="92" rx="82" ry="86" fill="#d3a566"/><path d="M78 124A78 82 0 1 1 222 124Q206 158 184 164H116Q94 158 78 124Z" fill="${couleur()}" fill-opacity=".8"/><ellipse cx="150" cy="92" rx="45" ry="48" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="4 5"/>`;
export function point(i, t = 1) { // dessiné à sa vraie place ; très loin, il s'arrête au bord du dessin
  const r = Math.hypot(i.x, i.y), z = zone(i), k = r > 1.62 ? 1.62 / r : 1, X = (150 + i.x * k * 78).toFixed(1), Y = Math.max(-34, Math.min(222, 92 - i.y * k * 82)).toFixed(1), c = TEINTES[z];
  return z === 2 ? `<path d="M${X} ${Y}m${-5 * t} ${-5 * t}l${10 * t} ${10 * t}m0 ${-10 * t}l${-10 * t} ${10 * t}" stroke="${c}" stroke-width="${3 * t}" stroke-linecap="round" fill="none"/>` : `<circle cx="${X}" cy="${Y}" r="${4.4 * t}" fill="${c}" stroke="#16181d" stroke-width="1"/>`; }
let att = 0;
export function touche(i) { if (sv.imp === false) return; const e = $('#imp'); e.innerHTML = `<svg viewBox="10 -44 280 280" aria-hidden="true">${palette()}${point(i, 4)}</svg><b></b>`; txt(e.querySelector('b'), MOTS[zone(i)]); e.classList.add('on'); clearTimeout(att); att = setTimeout(() => e.classList.remove('on'), 1500); }
