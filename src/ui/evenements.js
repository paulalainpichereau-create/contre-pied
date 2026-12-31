import { finAtelier } from './profil.js';
import { TB } from '../physics/constants.js';
import { OPPS } from '../ai/adversaires.js';
import { atterrit } from './revue.js';
import { $, sv, save, track } from './sauvegarde.js';
import { E } from './etat.js';
import { SFX, buzz } from './audio.js';
import { joie, cadence } from '../render/foule.js';
import { net } from '../render/scene.js';
import { Player } from '../render/raquettes.js';
import { burst } from '../render/effets.js';
import { G, foeName } from './partie.js';
import { txt, msg, hint, quick, WHY, causeKill, CONSEIL, scoreUI } from './messages.js';
import { note, ratee } from './frappes.js';
import { duelEnd } from '../net/liaison.js';
import { home, endScreen } from './menus.js';
// ===== JEU : liaison moteur, rendu, interface =====
export function setFoe(i) { if (E.foe) E.foe.dispose(); E.foe = new Player(OPPS[i]); }
export let lastTau = 0;
export function onEv(k, d) {
  // en match, le jeu ne commente pas : seulement le score, les sets et la balle de match. Les explications sont dans la revue
  if (k === 'serve') { $('#v0').classList.toggle('on', d.who === 0); $('#v1').classList.toggle('on', d.who === 1); hint(''); if (d.who === 1 && G.mode !== 'tuto' && ((sv.co = sv.co || {}).rec | 0) < 4) sv.co.rec = (sv.co.rec | 0) + 1; /* les trois premières fois, la main fantôme montre le geste */ const m = G.isMatchPoint(); if (G.mode === 'match') { const t = G.ton() > 0; if (t && !E.ton) { SFX.tonne(); buzz([12, 70, 12, 70, 12]); } E.ton = t; } if (m >= 0) { $('#ral').textContent = 'Balle de match'; $('#ral').classList.add('on'); SFX.heart(); SFX.rythme(m ? 4 : 7); cadence(m ? 4 : 7); joie(.35, 2); buzz([25, 110, 25]); } }
  else if (k === 'contact') { if (d.x !== undefined) buzz(8); }
  else if (k === 'hit') { if (d.by === 0) lastTau = d.tau || 0;
    if (d.by === 0 && G.mode !== 'tuto') { const p = atterrit(G.path, G.fault), sv = d.q === 'service'; if (!sv) note(d, p); E.J.coups.push({ service: sv, kind: d.kind, drop: !!d.drop, q: d.q, tau: d.tau || 0, aim: sv || !G.last || G.last.aim == null ? null : G.last.aim, x: p && p.x, z: p && p.z, out: !!G.fault, ix: d.imp && d.imp.x, iy: d.imp && d.imp.y }); }
    if (d.by === 0) { d.drop ? SFX.drop() : SFX.hit(d.p, d.sp.t < -.3); E.shake = Math.max(E.shake, d.smash ? .05 : d.p * .018); if (d.q !== 'service') { const dr = d.kind !== 'block', dire = G.mode === 'tuto' ? quick : () => { }; if ((d.loin || d.derriere) && G.mode === 'match') SFX.souffle(.7); if (d.drop) { const ok = !d.popped; dire(!ok ? 'Trop haute' : d.soin > .8 ? 'Parfait' : '', !ok ? '#e3e5ea' : '#ffd23f', d.pos); if (ok && d.soin > .8) burst(d.pos, 8, .9); } else if (dr && d.q === 2) { dire('Parfait', '#ffd23f', d.pos); burst(d.pos, d.smash ? 26 : 10, 1.6); } else if (d.smash && G.mode !== 'tuto') burst(d.pos, 20, 1.6); else if (dr && d.q === 0) dire(d.tau < 0 ? 'Trop tôt' : 'Trop tard', '#e3e5ea', d.pos); buzz(d.smash ? 45 : d.drop ? 6 : d.kind === 'block' ? 9 : d.q === 2 ? 26 : 14); } else { sv.nServe = (sv.nServe | 0) + 1; hint(''); buzz(12); } }
    else { SFX.hit(d.p * .7, d.sp.t < -.3); if (d.smash) { E.shake = .03; SFX.souffle(.8); } }
    if (G.mode === 'match' && G.rally >= 13 && G.rally < 15) { SFX.souffle(1.3); joie(.3, 2); } scoreUI();
  }
  else if (k === 'ev') { if (d.type === 'table') { SFX.table(); if (G.by === 0 && d.side < 0) burst({ x: d.x, y: TB.H + .02, z: d.z }, 3, .5); } else if (d.type === 'floor') SFX.floor(); else { SFX.net(); net.userData.k = 1; net.userData.x = d.x; } }
  else if (k === 'point') {
    if (!d.tuto) { $('#ral').classList.remove('on'); hint(''); } if (d.tuto) { if (d.who === 1) msg(WHY[d.why] || '', '', .8); return; }
    if (d.who === 1 && (d.why === 'missed' || d.why === 'nofinger')) ratee(d.why);
    E.J.points.push({ who: d.who, why: d.why, label: d.label, fin: d.fin || null, r: d.rally }); scoreUI(); const e = $('#s' + d.who); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
    if (d.who === 0) { const v = d.label === 'oppfault' ? .35 + Math.min(.4, d.rally * .025) : .8 + Math.min(.6, d.rally * .03); SFX.crowd(v); joie(Math.min(1, v), 1 + v * .6); if (d.label !== 'oppfault') buzz([20, 40, 30]); }
    else { const kill = d.why === 'missed' && G.inP > .6; if (d.fin === 'contre') { E.tally.lu = (E.tally.lu || 0) + 1; E.luK = d.alt ? 'alt' : d.side === 2 ? 'centre' : d.side ? 'coin' : ''; } else if (d.fin === 'attaque' || d.fin === 'smash') E.tally.flood = (E.tally.flood || 0) + 1; else if (kill) causeKill(); /* compté pour le conseil d'après-match */ { const beau = d.fin || kill; SFX.ooh(beau ? 1 : .7); SFX.crowd(beau ? .4 : .12); if (beau) joie(.3, 1); buzz(beau ? 70 : 30); } }
    if (d.who === 1) { const c = d.tip === 'passive' ? 'passif' : d.tip === 'flood' ? 'flood' : d.tip === 'force' ? 'force' : d.tip === 'early' ? 'tot' : d.tip === 'late' ? 'tard' : d.why; if (CONSEIL[c]) E.tally[c] = (E.tally[c] || 0) + 1; } track('point', { o: G.cfg.id, who: d.who, why: d.why, tip: d.tip, r: d.rally });
  }
  else if (k === 'tuto') { const s = G.cours[d.step]; if (s) { txt($('#ral'), `${d.step + 1}/${G.cours.length}`); $('#ral').classList.toggle('on', !G.atelier); hint(d.trop ? 'Plus doux' : s.text, '●'.repeat(Math.min(d.ok, s.n)) + '○'.repeat(Math.max(0, s.n - d.ok))); if (d.good) SFX.ok(); if (d.z) setTimeout(() => quick(Math.round(d.z * 100) + ' cm du filet', d.good ? '#ffd23f' : '#e3e5ea', { x: -.3, y: 1.1, z: -.3 }), 420); } }
  else if (k === 'regle') { E.calAv = sv.cal ? { ...sv.cal } : {}; sv.cal = d; save(); track('regle', d || {}); }
  else if (k === 'tutoend' && d && d.atelier) { hint(''); $('#ral').classList.remove('on'); msg('Terminé', '', 1.2, '#ffd23f'); SFX.ok(); finAtelier(d.atelier, d.essais); }
  else if (k === 'tutoend') { sv.tuto = true; track('tuto', { s: Math.round((performance.now() - E.t0) / 1000) }); hint(''); $('#ral').classList.remove('on'); msg('C’est réglé', '', 1.8, '#ffd23f'); SFX.crowd(.8); setTimeout(() => { if (E.scr === 'play' && G.mode === 'tuto') home(); }, 2300); }
  else if (k === 'end') setTimeout(() => { if (E.scr === 'play') G.mode === 'duel' ? duelEnd(d) : endScreen(d); }, 500);
}
