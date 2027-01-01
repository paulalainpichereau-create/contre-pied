// ===== PASTILLE DU TOURNOI : à l'accueil, le logo du tournoi en cours et le prochain match ; on la touche pour y aller =====
import { api, DEMO } from '../net/tournoi-api.js';
import { $, sv } from './sauvegarde.js';
import { E } from './etat.js';
import { audio, buzz } from './audio.js';
import { dessin } from './icones.js';
import { el, ouvreDepuisAccueil, jourDe, heure, quand, reste, vuPodium1 } from './tournoi.js';
// un logo clair se lit sur du sombre, un logo sombre sur du blanc ; un logo large a droit à une pastille plus large
function regarde(i) { const w = i.naturalWidth || 1, h = i.naturalHeight || 1, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 48; c.height = 48; let n = 0, clair = 0; try { x.drawImage(i, 0, 0, 48, 48); const D = x.getImageData(0, 0, 48, 48).data; for (let k = 0; k < D.length; k += 4) if (D[k + 3] > 128) { const l = (D[k] * .299 + D[k + 1] * .587 + D[k + 2] * .114) / 255; n++; if (l > .8) clair++; } } catch (e) { } const p = i.parentNode; p.classList.toggle('nuit', n > 0 && n < 2200 && clair / n > .25); p.classList.toggle('large', w / h > 1.5); }
const vues = new Map(), logos = new Map(); let vise = null, avant = '', tour = 0, enCours = false, dernier = 0;
// ce qu'elle dit : [urgence, ligne du haut, ligne du bas, appel]. null : rien à montrer
function dit(v, code) {
  const nom = logos.get(code)?.nom || 'Tournoi', moi = v.joueurs.find(j => j.moi), t = api.maintenant(), joue = v.inscrit && moi && !moi.retire; if (!joue && !v.chef) return null;
  if (v.etape === 'inscriptions') return [2, nom, `${v.joueurs.filter(j => j.la).length} en ligne`];
  if (v.etape === 'fini') return vuPodium1(v, code, nom) ? null : [1, nom, 'Voir le podium'];
  const m = joue && v.match; if (m) { if (m.la || (m.accord && m.accord - t < 9e5)) return [5, m.contre, 'À toi de jouer', true]; if (m.accord) return [4, m.contre, jourDe(m.accord) === jourDe(t) ? heure(m.accord) : quand(m.accord)]; return m.siens.length ? [4, m.contre, 'Choisis une heure', true] : [3, m.contre, `Encore ${reste(m.limite)}`]; }
  const F = v.tours[v.tours.length - 1]; if (F.matchs[0].direct) return [3, nom, 'Finale en direct', true];
  const perdu = v.tours.some(r => r.matchs.some(x => x.moi && x.etat === 'fini' && x.gagne !== x.moi)); return [1, nom, perdu ? 'Éliminé' : joue ? 'Qualifié' : (v.tours.find(r => r.matchs.some(x => x.etat !== 'fini')) || F).nom]; }
function peint() {
  const L = [...vues].map(([c, v]) => [c, dit(v, c)]).filter(x => x[1]).sort((a, b) => b[1][0] - a[1][0]), z = $('#ftn'); z.hidden = !L.length; if (!L.length) { vise = null; avant = ''; return; }
  const [c, d] = L[0], g = logos.get(c) || {}, cle = c + d.slice(1, 3).join(); vise = c; if (cle === avant) return; const neuf = avant && avant.startsWith(c); avant = cle; z.classList.toggle('vif', !!d[3]);
  z.replaceChildren(el('i', { style: g.accent ? `border-color:${g.accent}` : '' }, g.logo ? el('img', { onload: e => regarde(e.currentTarget), src: g.logo, alt: '' }) : dessin('tableau', 30)), el('span', {}, el('b', {}, d[1]), el('small', {}, d[2]))); z.setAttribute('aria-label', [g.nom, d[1], d[2]].filter((x, i, A) => x && A.indexOf(x) === i).join(', '));
  if (neuf && E.scr === 'home') { z.classList.remove('neuf'); void z.offsetWidth; z.classList.add('neuf'); buzz(20); } }
async function demande(codes) { if (enCours || !codes.length) return; enCours = true; dernier = Date.now();
  await Promise.all(codes.map(async c => { const r = await api.voir(c, logos.has(c)); if (r.erreur) { if (/inconnu|unknown/i.test(r.erreur)) vues.delete(c); return; } if (r.habillage) logos.set(c, { nom: r.habillage.nom, logo: r.habillage.logo, accent: r.habillage.accent }); vues.set(c, r); })); enCours = false; if (E.scr === 'home') peint(); }
const codes = () => (sv.tr || []).slice(0, 5).map(x => x.code).filter(c => DEMO ? c === 'demo' : c !== 'demo');
// tant qu'un tournoi attend son départ, le jeu ouvert suffit pour être compté parmi les présents, quel que soit l'écran
if (!DEMO) setInterval(() => { if (document.hidden) return; tour++; const L = codes().filter(c => !vues.has(c) || vues.get(c).etape === 'inscriptions' && vues.get(c).inscrit || E.scr === 'home' && tour % 3 === 0); demande(L); }, 9000);
addEventListener('visibilitychange', () => { if (!document.hidden && !DEMO) demande(codes()); });
E.accueil = () => { const C = codes(); for (const c of vues.keys()) if (!C.includes(c)) vues.delete(c); peint(); if (DEMO || Date.now() - dernier > 2000) demande(C); };
$('#ftn').onclick = () => { if (!vise) return; audio(); ouvreDepuisAccueil(vise); };
if (E.scr === 'home') E.accueil();
