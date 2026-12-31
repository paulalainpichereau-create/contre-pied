import { ATELIERS } from '../ai/entrainement.js';
import { finAtelier } from './profil.js';
import { TB } from '../physics/constants.js';
import { OPPS } from '../ai/adversaires.js';
import { atterrit } from './revue.js';
import { $, sv, save, track } from './sauvegarde.js';
import { E } from './etat.js';
import { SFX, buzz } from './audio.js';
import { joie } from '../render/foule.js';
import { net } from '../render/scene.js';
import { Player } from '../render/raquettes.js';
import { burst } from '../render/effets.js';
import { G, foeName } from './partie.js';
import { txt, msg, hint, quick, WHY, TIP, pick, causeKill, CONSEIL, scoreUI } from './messages.js';
import { note, ratee } from './frappes.js';
import { duelEnd } from '../net/liaison.js';
import { home, endScreen } from './menus.js';
// ===== JEU : liaison moteur, rendu, interface =====
let flash = 0, pausedAt = 0, lastFace = { x: 0, y: 0 }, coach = {};
export function setFoe(i) { if (E.foe) E.foe.dispose(); E.foe = new Player(OPPS[i]); }
export let lastTau = 0; let dit = '', nd = 0; const neuf = t => { if (t !== dit) { dit = t; nd = 0; } return ++nd > 2 ? '' : t; }; // un même conseil, deux fois de suite au plus
export function onEv(k, d) {
  if (k === 'attend') { quick(foeName() + (d.alt ? ' prend ton rythme' : ' se décale'), '#ff8f42', { x: G.opp.x, y: 1.45, z: G.opp.z }); return; }
  if (k === 'serve') { $('#v0').classList.toggle('on', d.who === 0); $('#v1').classList.toggle('on', d.who === 1); if (d.who === 0 && ((sv.co = sv.co || {}).place | 0) < 4) { sv.co.place = (sv.co.place | 0) + 1; hint('Glisse à gauche ou à droite pour placer la balle', 'Puis balaye vers le haut pour servir'); } else if (d.who === 1 && G.mode === 'match' && ((sv.co = sv.co || {}).rec | 0) < 3) { sv.co.rec = (sv.co.rec | 0) + 1; hint('Balaye vers le haut quand le cercle se ferme', 'Vers la gauche ou la droite pour viser'); E.hintT = 3.4; } else hint(''); E.foe.mood = 0; const m = G.isMatchPoint(); if (G.mode === 'match') { const t = G.ton() > 0; if (t && !E.ton) { if ((sv.co = sv.co || {}, sv.co.ton | 0) >= 3 || d.who !== 1) quick(foeName() + ' hausse le ton', '#ff8f42', { x: G.opp.x, y: 1.5, z: G.opp.z }); SFX.tonne(); buzz([12, 70, 12, 70, 12]); sv.co = sv.co || {}; if ((sv.co.ton | 0) < 3 && d.who === 1) { sv.co.ton = (sv.co.ton | 0) + 1; hint(foeName() + ' hausse le ton', 'Contre-pied et frappes parfaites'); E.hintT = 2.4; } } E.ton = t; } if (m >= 0) { $('#ral').textContent = m ? 'Balle de match pour ' + foeName() : 'Balle de match pour toi'; $('#ral').classList.add('on'); SFX.heart(); SFX.rythme(m ? 4 : 7); joie(.35, 2); buzz([25, 110, 25]); } }
  else if (k === 'toss') { E.foe.mood = 0; E.foe.swing(d.t, { x: G.opp.x - .12, y: 1.05, z: G.opp.z + .48 }, 'top'); }
  else if (k === 'contact') { if (d.x !== undefined) buzz(8); }
  else if (k === 'plan') { if (d.kind !== 'none') E.foe.swing(d.tc, d.kind === 'whiff' ? { x: d.p.x + (d.p.x < G.opp.x ? .2 : -.2), y: d.p.y, z: d.p.z } : d.p, 'top'); }
  else if (k === 'hit') { if (d.by === 0) lastTau = d.tau || 0;
    if (d.by === 0 && G.mode !== 'tuto') { const p = atterrit(G.path, G.fault), sv = d.q === 'service'; if (!sv) note(d, p); E.J.coups.push({ service: sv, kind: d.kind, drop: !!d.drop, q: d.q, tau: d.tau || 0, aim: sv || !G.last || G.last.aim == null ? null : G.last.aim, x: p && p.x, z: p && p.z, out: !!G.fault, ix: d.imp && d.imp.x, iy: d.imp && d.imp.y }); }
    if (d.by === 0) { d.drop ? SFX.drop() : SFX.hit(d.p, d.sp.t < -.3); E.shake = Math.max(E.shake, d.smash ? .05 : d.p * .018); if (d.q !== 'service') { const dr = d.kind !== 'block'; if (d.loin || d.derriere) quick(d.derriere ? 'Repêchée' : 'De justesse', '#e3e5ea', d.pos); else if (d.drop) { const ok = !d.popped; quick(!ok ? 'Trop haute' : d.soin > .8 ? 'Amortie parfaite' : 'Amortie', !ok ? '#e3e5ea' : d.soin > .8 ? '#ffd23f' : '#6fb6e8', d.pos); if (ok && d.soin > .8) burst(d.pos, 8, .9); sv.co = sv.co || {}; if (!ok && G.mode !== 'tuto' && (sv.co.am | 0) < 4) { sv.co.am = (sv.co.am | 0) + 1; hint(d.vite ? 'Sur une balle rapide, l’amortie remonte' : 'Amortie prise trop tard : elle remonte'); E.hintT = 1.8; } } else if (dr && d.q === 2) { quick(d.smash && G.mode !== 'tuto' ? 'Smash !' : 'Parfait', '#ffd23f', d.pos); burst(d.pos, d.smash ? 26 : 10, 1.6); } else if (d.smash && G.mode !== 'tuto') { quick('Smash !', '#ffd23f', d.pos); burst(d.pos, 20, 1.6); } else if (dr && d.q === 0) quick(d.tau < 0 ? 'Trop tôt' : 'Trop tard', '#e3e5ea', d.pos); else if (d.popped) quick('Trop haute', '#e3e5ea', d.pos); else if (dr && d.edge) quick('Décentré', '#e3e5ea', d.pos); else if (dr && d.soft) quick('Débordé', '#e3e5ea', d.pos); buzz(d.smash ? 45 : d.drop ? 6 : d.kind === 'block' ? 9 : d.q === 2 ? 26 : 14); } else { sv.nServe = (sv.nServe | 0) + 1; hint(''); buzz(12); } }
    else { if (d.duel) { E.foe.swing(0, d.pos, 'top'); E.foe.sw.rel = 1; } SFX.hit(d.p * .7, d.sp.t < -.3); if (d.smash) E.shake = .03; if (G.mode !== 'tuto' && !d.serve) coachHit(d); }
    if (G.rally >= 4 && G.mode !== 'tuto') { if (G.mode === 'match' && G.rally >= 13 && G.rally < 15) { quick('Ça s’emballe !', '#ff8f42', { x: 0, y: 1.5, z: -.2 }); SFX.ooh(.6); joie(.3, 2); } const r = $('#ral'); r.innerHTML = '<b>' + G.rally + '</b> frappes'; r.classList.add('on'); } scoreUI();
  }
  else if (k === 'ev') { if (d.type === 'table') { SFX.table(); if (G.by === 0 && d.side < 0) burst({ x: d.x, y: TB.H + .02, z: d.z }, 3, .5); } else if (d.type === 'floor') SFX.floor(); else { SFX.net(); net.userData.k = 1; net.userData.x = d.x; } }
  else if (k === 'passif') { d.bloc ? hint('Réattaque !', 'Trop de blocs de suite') : hint('Reprends la main !', 'Vise le bon moment, pas la force'); E.hintT = 1.6; }
  else if (k === 'gene') { quick('Gêné par l’effet', '#a6e36b', { x: G.opp.x, y: 1.55, z: G.opp.z }); }
  else if (k === 'read') { quick('Lu !', '#ff8f78', { x: G.opp.x, y: 1.55, z: G.opp.z }); sv.co = sv.co || {}; if ((sv.co.read | 0) < 4) { sv.co.read = (sv.co.read | 0) + 1; hint(foeName() + ' a lu ton coup : change de côté'); E.hintT = 2; } }
  else if (k === 'point') {
    if (!d.tuto) { $('#ral').classList.remove('on'); hint(''); } if (d.tuto) { if (d.who === 1) msg(WHY[d.why] || '', TIP[d.tip] || TIP[d.why] || '', 1.0); return; }
    if (d.who === 1 && (d.why === 'missed' || d.why === 'nofinger')) ratee(d.why);
    E.J.points.push({ who: d.who, why: d.why, label: d.label, fin: d.fin || null, r: d.rally }); scoreUI(); const e = $('#s' + d.who); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
    if (d.who === 0) { const L = { winner: pick(['Hors de portée', 'Imparable']), wrong: 'Contre-pied !', smash: 'Smash gagnant !', oppfault: 'Point !' }; msg(L[d.label], d.label === 'oppfault' ? `${foeName()} : ${(WHY[d.why] || '').toLowerCase()}` : d.rally > 9 ? `Échange de ${d.rally} frappes` : '', 1.2, d.label === 'oppfault' ? '' : '#ffd23f'); { const v = d.label === 'oppfault' ? .35 + Math.min(.4, d.rally * .025) : .8 + Math.min(.6, d.rally * .03); SFX.crowd(v); joie(Math.min(1, v), 1 + v * .6); } E.foe.mood = -1; if (d.label !== 'oppfault') buzz([20, 40, 30]); }
    else { const kill = d.why === 'missed' && G.inP > .6; if (d.fin === 'attaque') { msg('Attaque !', { centre: `${foeName()} cogne les balles au centre`, vrille: `${foeName()} attaque les réponses molles à ses effets`, patience: `${foeName()} choisit son moment : conclus plus tôt`, exigence: `${foeName()} attaque les frappes imparfaites` }[G.cfg.arme] || '', 1.6, '#ff8f78'); E.tally.flood = (E.tally.flood || 0) + 1; } else if (d.fin === 'contre') { msg('Contré !', d.side === 2 ? `${foeName()} attendait ta balle au centre` : !d.side ? `${foeName()} attendait ton amortie` : d.alt ? `Gauche, droite… ${foeName()} a compris ton rythme` : `${foeName()} attendait ta balle à ${d.side < 0 ? 'gauche' : 'droite'}${d.puis ? ', puis a smashé' : ''}`, 1.6, '#ff8f78'); E.tally.lu = (E.tally.lu || 0) + 1; E.luK = d.alt ? 'alt' : d.side === 2 ? 'centre' : d.side ? 'coin' : '';  } else if (d.fin === 'smash') { msg('Smash adverse', 'Tu étais débordé, ta balle est montée', 1.6, '#ff8f78'); E.tally.flood = (E.tally.flood || 0) + 1; } else msg(kill ? 'Trop rapide !' : d.tip === 'flood' ? 'Débordé' : WHY[d.why] || 'Point adverse', neuf(kill ? causeKill() : TIP[d.tip] || TIP[d.why] || ''), 1.4, '#ff8f78'); { const beau = d.fin || kill; SFX.ooh(beau ? 1 : .7); SFX.crowd(beau ? .4 : .12); if (beau) joie(.3, 1); buzz(beau ? 70 : 30); } E.foe.mood = 1; }
    if (d.who === 1) { const c = d.tip === 'passive' ? 'passif' : d.tip === 'flood' ? 'flood' : d.tip === 'force' ? 'force' : d.tip === 'early' ? 'tot' : d.tip === 'late' ? 'tard' : d.why; if (CONSEIL[c]) E.tally[c] = (E.tally[c] || 0) + 1; } track('point', { o: G.cfg.id, who: d.who, why: d.why, tip: d.tip, r: d.rally });
  }
  else if (k === 'tuto') { const s = G.cours[d.step]; if (s) { txt($('#ral'), G.atelier ? ATELIERS[G.atelier].nom : `Geste ${d.step + 1} sur ${G.cours.length}`); $('#ral').classList.add('on'); hint(s.text, `${Math.min(d.ok, s.n)} / ${s.n}`); if (d.good) SFX.ok(); else if (d.good === false && !d.trop) hint(s.text, 'Pas encore : refais le geste'); if (d.trop) { hint('Encore plus doucement', 'Comme si tu retenais la balle'); } if (d.z) setTimeout(() => quick(Math.round(d.z * 100) + ' cm du filet', d.good ? '#ffd23f' : '#e3e5ea', { x: -.3, y: 1.1, z: -.3 }), 420); } }
  else if (k === 'regle') { E.calAv = sv.cal ? { ...sv.cal } : {}; sv.cal = d; save(); track('regle', d || {}); }
  else if (k === 'tutoend' && d && d.atelier) { hint(''); $('#ral').classList.remove('on'); msg('Terminé', ATELIERS[d.atelier].nom, 1.4, '#ffd23f'); SFX.ok(); finAtelier(d.atelier, d.essais, E.calAv); }
  else if (k === 'tutoend') { sv.tuto = true; track('tuto', { s: Math.round((performance.now() - E.t0) / 1000) }); hint(''); $('#ral').classList.remove('on'); { const m = sv.cal ? sv.cal.ms : 0; msg('Réglé à ta main', Math.abs(m) >= 12 ? `Tu frappais un peu ${m > 0 ? 'tard' : 'tôt'} : c’est corrigé` : 'Force, amortie et timing suivent tes gestes', 2.1, '#ffd23f'); } SFX.crowd(.8); setTimeout(() => { if (E.scr === 'play' && G.mode === 'tuto') home(); }, 2300); }
  else if (k === 'end') setTimeout(() => { if (E.scr === 'play') G.mode === 'duel' ? duelEnd(d) : endScreen(d); }, 500);
}
function coachHit(d) { // une aide courte, les 3 premières fois seulement
  const c = d.sp.t < -.3 ? 'lift' : Math.abs(d.sp.s) > .3 ? 'side' : G.wait && G.wait.high ? 'high' : ''; const T = { lift: 'Cercle bleu, balle coupée : remonte ton geste', side: 'Cercle vert : elle va dévier au rebond', high: 'Cercle doré, balle haute : balaye fort !' }; sv.co = sv.co || {}; if (c && (sv.co[c] | 0) < 3) { sv.co[c] = (sv.co[c] | 0) + 1; hint(T[c]); E.hintT = 1.5; }
}
