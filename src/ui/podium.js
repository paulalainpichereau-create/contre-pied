// ===== CÉRÉMONIE : troisièmes, deuxième, vainqueur, puis une image à garder ou à envoyer =====
import { monte, anime, range, saute, temps, image, T } from '../render/podium.js';
import { STYLE } from '../render/raquettes.js';
import { joie } from '../render/foule.js';
import { $, COLORS, eq } from './sauvegarde.js';
import { E } from './etat.js';
import { audio, SFX, buzz, tone } from './audio.js';
import { txt } from './messages.js';
import { show } from './menus.js';
import { pourPodium } from './habillage.js';
let P = null, suite = null, h = null, fichier = null;
const TEINTES = Object.keys(STYLE).filter(k => k !== 'duo').map(k => STYLE[k].c), prises = new Set(), teinte = s => { let i = [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TEINTES.length; while (prises.has(i) && prises.size < TEINTES.length) i = (i + 1) % TEINTES.length; prises.add(i); return TEINTES[i]; };
export function classement(v) { const n = v.tours.length, F = v.tours[n - 1].matchs[0], perd = m => m.gagne ? m[m.gagne === 'a' ? 'b' : 'a'] : null, D = n > 1 ? v.tours[n - 2].matchs.map(perd).filter(Boolean) : []; return { premier: v.gagnant, deuxieme: perd(F), troisiemes: D }; } // pas de petite finale : deux troisièmes, comme en tennis de table
export function podium(v, apres) { audio(); suite = apres; h = pourPodium(); prises.clear(); const c = classement(v), j = nom => ({ nom, c: h.raquette || (nom === v.moi ? (COLORS[eq().col] || COLORS[0])[0] : teinte(nom)) }); P = { v, c, dit: 0 }; fichier = null; show('pod'); monte({ premier: j(c.premier), deuxieme: c.deuxieme && j(c.deuxieme), troisiemes: c.troisiemes.map(j), h }); if (E.foe) E.foe.root.visible = false; $('#pod').classList.remove('la'); txt($('#pok'), v.habillage ? v.habillage.nom : 'Tournoi'); txt($('#pod h2'), ''); txt($('#pon'), ''); for (const b of ['#po1', '#po2']) $(b).hidden = true; if (!c.troisiemes.length) P.dit = c.deuxieme ? 1 : 2; SFX.rythme(8, .42); }
export function ticPodium(dt, now) { if (E.scr !== 'pod' || !P) return; const r = anime(dt, now); if (!r) return; const { c, v } = P, passe = a => r[1] >= a, fanfare = L => L.forEach(([f, a, d]) => tone(f, .16, d, a, 'triangle'));
  if (P.dit === 0 && passe(T.trois)) { P.dit = 1; txt($('#pok'), c.troisiemes.length > 1 ? 'Troisièmes' : 'Troisième'); txt($('#pod h2'), c.troisiemes.join(' et ')); SFX.crowd(.5); joie(.35, 1.4); fanfare([[392, 0, .4]]); }
  if (P.dit === 1 && passe(T.deux)) { P.dit = 2; txt($('#pok'), 'Deuxième'); txt($('#pod h2'), c.deuxieme); SFX.crowd(.7); joie(.55, 1.5); fanfare([[494, 0, .4]]); }
  if (P.dit === 2 && passe(T.un)) { P.dit = 3; $('#pod').classList.add('la'); txt($('#pok'), v.sacre ? 'Champion, c’est toi' : 'Vainqueur'); txt($('#pod h2'), c.premier); txt($('#pon'), (v.habillage ? v.habillage.nom : 'Tournoi') + ', sur Sidespin'); fanfare([[523, 0, .18], [523, .16, .18], [523, .32, .18], [784, .48, .9], [659, .48, .9], [1047, .5, 1.1]]); SFX.crowd(1.4); joie(1, 9); buzz([40, 60, 40, 60, 160]); }
  if (P.dit === 3 && passe(T.fin)) { P.dit = 4; $('#po1').hidden = $('#po2').hidden = false; } }
const finir = () => { range(); P = null; const f = suite; suite = null; f && f(); };
$('#po2').onclick = finir; $('#pod').onclick = e => { if (P && P.dit < 3 && e.target.tagName !== 'BUTTON') saute(); };
// ----- l'image : la scène, le nom du vainqueur, le tournoi. Tout est fabriqué dans l'appareil, rien n'est envoyé
export function affiche() { const w = 1080, H = 1350, c = image(w, H), x = c.getContext('2d'), fam = h.fam + ',BS,sans-serif', g = x.createLinearGradient(0, H * .62, 0, H); g.addColorStop(0, 'rgba(16,18,23,0)'); g.addColorStop(.32, 'rgba(16,18,23,.94)'); g.addColorStop(1, '#101217'); x.fillStyle = g; x.fillRect(0, H * .62, w, H * .38); const ligne = (s, y, n, col, f = 'BC,sans-serif', gras = 600) => { do x.font = `${gras} ${n}px ${f}`; while (x.measureText(s).width > w - 120 && (n -= 3) > 20); x.fillStyle = col; x.fillText(s, w / 2, y); }; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const { c: k, v } = P; ligne('Vainqueur', 1012, 44, '#cdd1d8'); ligne(k.premier, 1172, 170, h.accent, fam, 900); ligne([k.deuxieme && `2e ${k.deuxieme}`, k.troisiemes.length && `3e ${k.troisiemes.join(' et ')}`].filter(Boolean).join('     '), 1246, 40, '#ffffff'); ligne((v.habillage ? v.habillage.nom : 'Tournoi') + ', sur Sidespin', 1306, 34, '#cdd1d8'); return c; }
$('#po1').onclick = () => { const c = affiche(); $('#poi img').src = c.toDataURL('image/jpeg', .9); txt($('#poi p'), 'Appuie longuement sur l’image pour l’enregistrer.'); c.toBlob(b => { fichier = b && new File([b], 'podium-sidespin.jpg', { type: 'image/jpeg' }); const peut = fichier && navigator.canShare && navigator.canShare({ files: [fichier] }); txt($('#pi1'), peut ? 'Partager' : 'Télécharger'); if (!peut && !matchMedia('(pointer:coarse)').matches) txt($('#poi p'), 'Clic droit sur l’image, ou le bouton ci-dessous.'); }, 'image/jpeg', .9); $('#poi').hidden = false; };
$('#pi2').onclick = () => { $('#poi').hidden = true; };
$('#pi1').onclick = async () => { if (!fichier) return; if (navigator.canShare && navigator.canShare({ files: [fichier] })) { try { await navigator.share({ files: [fichier], title: 'Podium ' + (P.v.habillage ? P.v.habillage.nom : '') }); } catch (e) { } return; } const a = document.createElement('a'); a.href = URL.createObjectURL(fichier); a.download = fichier.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
export const auPodium = () => E.scr === 'pod' && !!P;
