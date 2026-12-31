import { project } from '../physics/projection.js';
import { ajuste } from '../physics/geste.js';
import { DUEL } from '../net/duel.js';
import { appelle, identite, DEMO } from '../net/tournoi-api.js';
import { $, sv, save, track } from './sauvegarde.js';
import { G } from './partie.js';
import { txt } from './messages.js';
import { compte } from './profil.js';
// ===== FRAPPES : chaque frappe est gardée dans ce téléphone, avec le mouvement du doigt et la balle obtenue. Elles règlent le jeu à la main du joueur =====
const CLE = 'sidespin-frappes', MAX = 240; let L = []; try { L = JSON.parse(localStorage.getItem(CLE) || '[]'); } catch (e) { }
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(L)); } catch (e) { } }, r = (v, n = 2) => Number.isFinite(v) ? +v.toFixed(n) : 0;
let neuves = []; // celles du match en cours
function trace(p) { const a = G.tr, f = a.length ? a[a.length - 1][0] : 0, T = []; for (const [ms, x, y] of a) if (f - ms < 300 && (!T.length || ms - T[T.length - 1][3] > 11 || ms === f)) T.push([Math.round(ms - f), Math.round((x - p.x) * 1000), Math.round((y - p.y) * 1000), ms]); return T.slice(-22).map(t => t.slice(0, 3).join(',')).join(' '); } // temps, puis position du doigt par rapport à la balle, en millièmes de largeur
const ecran = b => project(b.x, b.y, b.z, G.aspect);
export function note(d, ou) { // ou : où la balle est tombée
  const g = d.geste; if (!g || G.mode === 'tuto') return; const c = { k: d.kind, s: r(g.brut.s), tau: r(d.tau, 3), m: g.type }; compte(d, !G.fault); if (d.kind !== 'block') neuves.push(c);
  L.push([d.kind === 'chop' && d.drop ? 'amortie' : d.kind, 'q' + d.q, r(d.tau, 3), r(g.brut.s), r(g.vu.s), r(g.brut.x), r(g.brut.y), r(g.dx, 3), r(g.dy, 3), r(d.p), r(g.tx), r(g.bh), r(g.inc.t), r(g.inc.s), r(G.inP), G.fault ? G.fault.why : 'bonne', ou ? r(ou.x) : '', ou ? r(ou.z) : '', g.tip || '', G.rally, [d.loin && 'loin', d.derriere && 'tard', d.smash && 'smash', d.soft && 'molle'].filter(Boolean).join('+')].join(';') + '|' + trace(ecran(d.pos))); if (L.length > MAX) L.shift(); garde(); }
export function ratee(why) { L.push(['ratée', why, r(G.t, 2), r(G.ball.x), r(G.ball.y), r(G.ball.z), r(G.inP), G.rally].join(';') + '|' + trace(ecran(G.wait ? G.wait.p : G.ball))); if (L.length > MAX) L.shift(); garde(); }
export function recale() { const n = neuves.length, av = JSON.stringify(sv.cal || null); if (n >= 15) { const c = ajuste(sv.cal, neuves, DUEL.gs); if (c) { sv.cal = c; track('regle', { ...c, n }); } save(); } neuves = []; return av !== JSON.stringify(sv.cal || null) ? n : 0; }
export function section(n) { // dans la revue
  const e = $('#rev .fr'); e.hidden = !L.length; txt(e.querySelector('p'), (n ? `Le jeu a observé tes ${n} frappes de ce match et ajusté la force et le moment de frappe à ta main. ` : 'Le jeu observe tes frappes pour ajuster la force et le moment de frappe à ta main. ') + 'Tu n’as rien à faire.' + (DEMO ? '' : ' Si une frappe te paraît mal réglée, tu peux nous envoyer tes dernières frappes.')); const b = e.querySelector('button'); b.hidden = DEMO; b.disabled = false; txt(b, 'Envoyer mes frappes');
  b.onclick = async () => { b.disabled = true; txt(b, 'Envoi…'); const m = await identite(sv.nm); const x = m.erreur ? m : await appelle('/frappes', { id: m.id, cle: m.cle, cal: sv.cal || null, L }); if (x.erreur) { b.disabled = false; txt(b, 'Réessayer'); txt(e.querySelector('p'), x.erreur); return; } txt(b, 'Envoyées'); txt(e.querySelector('p'), `Code à donner : ${x.code}`); }; }
if (sv.calv !== 2) { sv.calv = 2; sv.cal = null; save(); } // l'ancien réglage venait de quelques gestes d'entraînement : on repart des vraies frappes
