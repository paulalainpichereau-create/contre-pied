import { $, sv, save } from './sauvegarde.js';
import { E } from './etat.js';
import { G } from './partie.js';
// --- service : effet et longueur, choisis pendant qu'on tient la balle ---
const EFF = [['lift', 'Lift'], ['coupe', 'Coupé'], ['gauche', 'Gauche'], ['droite', 'Droite']];
export function servUI() { sv.srv = sv.srv || { e: 'lift', court: false }; const pret = (sv.nServe | 0) >= 4; G.srv = pret ? sv.srv : null; const on = pret && E.scr === 'play' && G.state === 'myserve' && G.mode !== 'tuto', b = $('#sv'); b.classList.toggle('on', on); b.inert = !on; b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.e ? x.dataset.e === sv.srv.e : (x.dataset.l === 'court') === !!sv.srv.court))); }
$('#sv').innerHTML = '<div role="group" aria-label="Effet du service">' + EFF.map(e => `<button data-e="${e[0]}">${e[1]}</button>`).join('') + '</div><div role="group" aria-label="Longueur du service"><button data-l="court">Court</button><button data-l="long">Long</button></div>';
$('#sv').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) sv.srv.e = b.dataset.e; else sv.srv.court = b.dataset.l === 'court'; save(); servUI(); });
