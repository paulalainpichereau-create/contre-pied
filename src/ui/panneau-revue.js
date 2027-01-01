import { TB } from '../physics/constants.js';
import { butTxt, butTenu, revue } from './revue.js';
import { $, sv, save, track } from './sauvegarde.js';
import { E } from './etat.js';
import { G } from './partie.js';
import { txt } from './messages.js';
import { mesure } from './mesure.js';
import { recale, section } from './frappes.js';
// --- revue de match : panneau posé sur l'écran de fin (l'écran reste « end », la revanche à deux continue de vivre dessous)
let rev = null, revT = 0;
export function revPrete(nom, compet) { mesure('fin'); // en ligue et en tournoi, pas d'objectif jugé
  // au coup de sifflet : bilan de l'objectif précédent, puis le suivant
  recale(); rev = revue(E.J, E.tally, nom, sv.der); sv.der = rev.faible && rev.cause; const b = compet ? null : sv.but, t = b && butTenu(b, rev.M); rev.avant = t && { ...t, txt: butTxt(b) }; const o = $('#obj'); o.hidden = !t; if (t) { txt(o, (t.ok ? '✓ ' : '✗ ') + rev.avant.txt); o.classList.toggle('ok', t.ok); track('objectif', { but: b.k, ok: t.ok }); } sv.but = rev.but; save(); E.synchro && E.synchro();
}
export function revFerme(rejoue) { if ($('#rev').hidden) return; $('#rev').hidden = true; track('revue', { s: Math.round((performance.now() - revT) / 1000), rejoue: !!rejoue }); }
export function revOuvre() {
  if (!rev) return; mesure('revue'); revT = performance.now(); const M = rev.M, P = v => Math.round(v * 100) + ' %', X = x => (150 + x * 150).toFixed(1), Y = z => (134 + z * 76).toFixed(1), set = (s, h) => { $('#rev ' + s).innerHTML = h; };
  $('#rev .rs').replaceChildren(...[...$('#end .sc').childNodes].map(n => n.cloneNode(true))); const bloc = (s, v) => { $('#rev ' + s).hidden = !v; if (v) txt($('#rev ' + s + ' p'), v); }; bloc('.rf', rev.faible);
  const pts = E.J.coups.filter(c => !c.service && c.x !== null && c.x !== undefined && Math.abs(c.x) < .98 && c.z > -1.7);
  set('.rt', `<svg viewBox="0 0 300 138" role="img" aria-label="${`Où tes balles sont tombées : ${P(M.tombe[0])} à gauche, ${P(M.tombe[1])} au centre, ${P(M.tombe[2])} à droite`}"><rect x="${X(-TB.W)}" y="${Y(-TB.L)}" width="${TB.W * 300}" height="${TB.L * 76}" fill="#1f6f86" stroke="#ffffff" stroke-width="2"/><path d="M150 ${Y(-TB.L)}V134" stroke="#ffffff" stroke-opacity=".35"/><path d="M22 134H278" stroke="#ffffff" stroke-width="4"/>` + pts.map(c => c.out ? `<path d="M${X(c.x)} ${Y(c.z)}m-4 -4l8 8m0 -8l-8 8" stroke="#ff8f78" stroke-width="2.4" stroke-linecap="round"/>` : `<circle cx="${X(c.x)}" cy="${Y(c.z)}" r="${c.q === 2 ? 5 : 3.6}" fill="${c.q === 2 ? '#ffd23f' : '#ffffff'}" fill-opacity="${c.q === 2 ? 1 : .7}"/>`).join('') + '</svg>');
  set('.rz', [M.tombe[0], M.tombe[1], M.tombe[2]].map(v => ['', v]).map(a => `<span${a[1] === Math.max(...M.tombe) && a[1] > .6 ? ' class="hot"' : ''}><b>${P(a[1])}</b>${a[0]}</span>`).join(''));
  const T = [['Tôt', M.tot, 'a'], ['Bien', M.bon, 'b'], ['Parfait', M.parf, 'c'], ['Tard', M.tard, 'd']]; set('.rm', '<i>' + T.map(t => t[1] > 0 ? `<u class="${t[2]}" style="flex-grow:${t[1]}"></u>` : '').join('') + '</i>' + T.map(t => `<span><b class="${t[2]}">${P(t[1])}</b>${t[0]}</span>`).join(''));
  const col = (h, a) => `<div><h3>${h}</h3>${a.length ? a.slice(0, 4).map(x => `<p><b>${x[1]}</b>${x[0]}</p>`).join('') : `<p>${'Aucun'}</p>`}</div>`; set('.rp', col('Gagnés', rev.gagnes) + col('Perdus', rev.perdus));
  { const f = rev.fil, m = Math.max(3, ...f.map(Math.abs)), px = i => (4 + i / Math.max(1, f.length - 1) * 292).toFixed(1), py = v => (36 - v / m * 30).toFixed(1), z = f[f.length - 1]; set('.rl', `<svg viewBox="0 0 300 72" role="img" aria-label="${'Écart au score, point après point'}"><path d="M4 36H296" stroke="#8b919c" stroke-dasharray="3 4"/><path d="M${f.map((v, i) => px(i) + ' ' + py(v)).join('L')}" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/><circle cx="${px(f.length - 1)}" cy="${py(z)}" r="5" fill="${z > 0 ? '#8fd070' : '#ff8f78'}"/></svg>`); }
  txt($('#rev .ro b'), butTxt(rev.but)); txt($('#r1'), G.mode === 'duel' || E.tm ? $('#e1').textContent : 'Rejouer'); $('#r1').disabled = $('#e1').disabled; section(); $('#rev').hidden = false; $('#rev .rb').scrollTop = 0;
}
