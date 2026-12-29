import { lerp } from './physics/outils.js';
import { TB, CAM, GEAR, gearSum } from './physics/constants.js';
import { project, unproject } from './physics/projection.js';
import { OPPS } from './ai/adversaires.js';
import { TUTO } from './ai/entrainement.js';
import { $, sv, info, COLORS, eq, has, nameOf, save, track, mk, maxT, circ, open } from './ui/sauvegarde.js';
import { E } from './ui/etat.js';
import { AC, master, crowdG, audio, tone, SFX } from './ui/audio.js';
import { app, v3, R, S, cam, spot, rimB, key, floor, net } from './render/scene.js';
import { Robot } from './render/raquettes.js';
import { ball, blob, TN, tG, tP, tC, trail, spinCol, me, myR, hero, buildMine, ringA, ringB, zone, PN, pG, pP, pV } from './render/effets.js';
import { G, foeName } from './ui/partie.js';
import { txt, hint, raz, CONSEIL, scoreUI } from './ui/messages.js';
import { revPrete, revFerme, revOuvre } from './ui/panneau-revue.js';
import { servUI } from './ui/service.js';
import { setFoe } from './ui/evenements.js';
import { OFF, GAIN } from './input/doigt.js';
import { duo, P2P, codeOf, netPut, duoLeave, duoOpen, netTick } from './net/liaison.js';
import './ui/revue.js';
export function show(s) { E.scr = s; $('#home').hidden = s !== 'home'; $('#end').hidden = s !== 'end'; $('#pause').hidden = s !== 'pause'; $('#gear').hidden = s !== 'gear'; $('#duo').hidden = s !== 'duo'; revFerme(); if (s === 'home') $('#e1').disabled = false; hero.visible = s === 'gear' || s === 'duo'; if (E.foe) E.foe.root.visible = s !== 'gear' && s !== 'duo'; $('#hud').hidden = !(s === 'play' || s === 'pause'); $('#pz').hidden = s !== 'play'; }
function medals(ul, i, fresh = []) { const o = info(i), m = sv.med[mk(i)] || []; ul.textContent = ''; ['Gagner le match', '7 points encaissés au plus', o.medal[2]].forEach((t, j) => { const l = document.createElement('li'); l.textContent = t; if (m[j]) l.className = 'ok' + (fresh.includes(j) ? ' new' : ''); ul.append(l); }); }
let tab = 'bois';
const STAT = [['v', 'Vitesse'], ['c', 'Contrôle'], ['e', 'Effet'], ['t', 'Toucher']];
function gear() { show('gear'); const e = eq(), sum = gearSum(e); txt($('#pcs'), sv.pcs | 0);
  $('#stats').innerHTML = STAT.map(([k, n]) => { const v = Math.max(0, Math.min(10, 5 + sum[k])); return `<div><span>${n}</span><i>${[...Array(10)].map((_, i) => `<b class="${i < v ? (i >= 5 ? 'up' : 'on') : i < 5 ? 'dn' : ''}"></b>`).join('')}</i></div>`; }).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
  const L = $('#parts'); L.textContent = ''; L.className = tab === 'col' ? 'cols' : '';
  (tab === 'col' ? COLORS.map((c, i) => ({ id: i, name: c[1], price: c[2], col: c[0], key: 'c' + i })) : GEAR[tab]).forEach(p => {
    const ok = tab === 'col' ? !p.price || (sv.own || []).includes(p.key) : has(p), on = e[tab] === p.id, b = document.createElement('button'), can = p.price && (sv.pcs | 0) >= p.price;
    b.className = (on ? 'on ' : '') + (ok ? '' : 'lk'); const t = document.createElement('strong'); t.textContent = p.name; const d = document.createElement('span'); d.textContent = ok || !p.from ? p.txt || '' : `Bats ${nameOf(p.from)} pour l’obtenir`; const r = document.createElement('em'); r.textContent = on ? 'Montée' : ok ? 'Monter' : p.price ? p.price + ' jetons' : 'À gagner'; if (tab === 'col') { const c = document.createElement('u'); c.style.background = p.col; b.append(c); }
    b.append(t, d, r); if (p.m) { const m = document.createElement('small'); m.textContent = STAT.filter(([k]) => p.m[k]).map(([k, n]) => `${n} ${p.m[k] > 0 ? '+' : '−'}${Math.abs(p.m[k])}`).join(', ') || 'Neutre'; d.after(m); }
    b.onclick = () => { if (!ok) { if (!can) { r.textContent = p.price ? `Il manque ${p.price - (sv.pcs | 0)}` : 'À gagner'; return; } sv.pcs -= p.price; (sv.own = sv.own || []).push(p.key || p.id); SFX.ok(); } audio(); e[tab] = p.id; save(); buildMine(); track('raquette', { ...e }); tone(620, .12, .08, 0, 'triangle'); gear(); }; L.append(b); }); }
export function home() { G.state = 'idle'; if (duo.on) duoLeave(); G.mode = 'match'; show('home'); const o = OPPS[E.sel]; if (!E.foe || E.foe.o !== o) setFoe(E.sel); E.foe.mood = 0; E.foe.sw = null; G.opp.x = 0; G.opp.z = -1.85; G.cfg = OPPS[E.sel]; decor(); txt($('#nm'), o.name); txt($('#nk'), sv.tier ? info(E.sel).nick + ', ' + circ(sv.tier).toLowerCase() : o.nick); { const M = maxT(); $('#ti').hidden = !M; txt($('#ti'), circ((sv.tier | 0) >= M ? 0 : (sv.tier | 0) + 1)); } { const neuf = !sv.tuto && !Object.keys(sv.med).length; txt($('#tip'), neuf ? 'Première fois ? L’entraînement montre les gestes et se règle à ta main.' : !sv.cal ? 'Nouveau : l’entraînement règle le jeu à ta main.' : info(E.sel).tip); $('#tu').classList.toggle('cue', neuf || !sv.cal); } medals($('#md'), E.sel); $('#pv').disabled = E.sel === 0; $('#nx').disabled = E.sel === OPPS.length - 1; const g = $('#go'); g.disabled = !open(E.sel); txt(g, open(E.sel) ? 'Jouer' : `Bats d’abord ${OPPS[E.sel - 1].name}`); sv.sel = E.sel; save(); }
export function decor() { const g = (sv.tier | 0) > 0; floor.material.color.set(g ? '#142a42' : '#5e1a11'); rimB.color.set(g ? '#ffcf6b' : '#ffb27a'); }
function prep(i) { audio(); decor(); $('#q').classList.remove('in'); for (const e of ['#s0', '#s1']) $(e).classList.remove('pop'); E.sel = i; if (!E.foe || E.foe.o !== OPPS[i]) setFoe(i); show('play'); E.t0 = performance.now(); hint(''); $('#msg').classList.remove('in'); $('#ral').classList.remove('on'); txt($('#on'), OPPS[i].name); $('#hud').classList.remove('tu'); }
function startMatch(i) { raz(); G.cal = sv.cal || null; G.gear = gearSum(eq()); prep(i); sv.first = 1 - (sv.first | 0); G.start(i, sv.first ? 1 : 0, sv.tier | 0); scoreUI(); track('debut', { o: OPPS[i].id }); }
function startTuto() { prep(E.sel); if (E.foe) E.foe.dispose(); E.foe = new Robot(); $('#hud').classList.add('tu'); G.gear = gearSum(eq()); G.startTuto(); }
export function endScreen(d) {
  const o = info(G.oi), was = maxT(), m = (sv.med[mk(G.oi)] = sv.med[mk(G.oi)] || [0, 0, 0]), fresh = [], st = d.stats, sp = st[o.medal[0]] >= o.medal[1]; [d.win, d.win && d.score[1] <= 7, sp].forEach((v, j) => { if (v && !m[j]) { m[j] = 1; fresh.push(j); } });
  const fetish = !sv.tier && d.win && fresh.includes(0) ? Object.values(GEAR).flat().find(p => p.from === o.id) : null;
  const gain = [['Match joué', 10], [`${d.score[0]} points marqués`, d.score[0] * 2], d.win && ['Victoire', 20 + 5 * G.oi], st.wrong && [`Contre-pieds × ${st.wrong}`, st.wrong * 3], st.rally >= 20 && ['Échange de 20 frappes', 5], fresh.length && [fresh.length > 1 ? 'Nouvelles médailles' : 'Nouvelle médaille', fresh.length * 15]].filter(Boolean), tot = gain.reduce((a, g) => a + g[1], 0); sv.pcs = (sv.pcs | 0) + tot;
  $('#gain').innerHTML = `<b>+${tot} jetons</b><span>${gain.slice(1).map(g => g[0]).join(', ')}</span>` + (fetish ? `<strong>Pour ta raquette : ${fetish.full || fetish.name.toLowerCase()}</strong>` : '');
  track('fin', { o: o.id, win: d.win, sc: d.score.join('-'), s: Math.round((performance.now() - E.t0) / 1000), st }); show('end'); const e = $('#end'), last = G.oi === OPPS.length - 1; txt(e.querySelector('h2'), d.win ? (last ? sv.tier ? 'Légende !' : 'Champion !' : 'Victoire') : 'Défaite'); { const c = Object.entries(E.tally).sort((a, b) => b[1] - a[1])[0]; $('#adv').hidden = d.win || !c; if (c) txt($('#adv'), CONSEIL[c[0]].replace('Il lisait', o.name + ' lisait')); } txt(e.querySelector('.sc'), `Toi ${d.score[0]} – ${d.score[1]} ${o.name}`);
  e.querySelector('.st').innerHTML = [[st.rally, 'plus long échange'], [st.win, 'coups gagnants'], [st.perfect, 'frappes parfaites']].map(a => `<span><b>${a[0]}</b>${a[1]}</span>`).join(''); medals(e.querySelector('.med'), G.oi, fresh); revPrete(o.name);
  const nx = d.win && !last, gold = d.win && last; if (nx) sv.sel = G.oi + 1; txt($('#e1'), gold ? (maxT() > was ? 'Ouvrir le ' : 'Passer au ') + circ((sv.tier | 0) + 1).toLowerCase() : nx ? `Affronter ${OPPS[G.oi + 1].name}` : 'Revanche'); $('#e1').onclick = () => gold ? (sv.tier = (sv.tier | 0) + 1, E.sel = 0, home()) : startMatch(nx ? G.oi + 1 : G.oi); txt($('#e2'), nx ? 'Rejouer ce match' : 'Accueil'); $('#e2').onclick = () => nx ? startMatch(G.oi) : home(); E.foe.mood = d.win ? -1 : 1; SFX.crowd(d.win ? 1.3 : .4); E.revJoue = () => startMatch(G.oi);
}
$('#e3').onclick = revOuvre; $('#r0').onclick = () => revFerme(); $('#r1').onclick = () => { revFerme(true); E.revJoue(); }; $('#go').onclick = () => startMatch(E.sel); $('#tu').onclick = startTuto; $('#ge').onclick = () => { audio(); gear(); }; $('#g0').onclick = home; document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; gear(); }); $('#ti').onclick = () => { sv.tier = (sv.tier | 0) >= maxT() ? 0 : (sv.tier | 0) + 1; E.sel = 0; home(); }; $('#pv').onclick = () => { E.sel--; home(); }; $('#nx').onclick = () => { E.sel++; home(); };
const rondUI = () => { const t = 'Cercle d’aide : ' + (sv.rond === false ? 'masqué' : 'affiché'); $('#p3').textContent = $('#ro').textContent = t; }; $('#p3').onclick = $('#ro').onclick = () => { sv.rond = sv.rond === false; save(); rondUI(); track('rond', { on: sv.rond }); if (E.scr === 'home') home(); };
const sndUI = () => { $('#snd').innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f3ead8" stroke-width="2.4" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#f3ead8"/>${sv.snd ? '<path d="M16.5 8.5a5 5 0 010 7"/>' : '<path d="M16 9l5 6m0-6l-5 6"/>'}</svg>`; }; $('#snd').onclick = () => { sv.snd = !sv.snd; audio(); if (master) master.gain.value = sv.snd ? .9 : 0; sndUI(); save(); };
const pause = () => { if (E.scr === 'play') { if (G.mode === 'duel') { duo.pz = true; netPut(); } show('pause'); $('#hint').classList.remove('on'); txt($('#pause .sc'), G.mode !== 'tuto' ? `Toi ${G.score[0]} – ${G.score[1]} ${foeName()}` : 'Entraînement'); txt($('#p2'), G.mode === 'tuto' ? 'Quitter l’entraînement' : 'Quitter le match'); } };
$('#pz').onclick = pause; $('#p1').onclick = () => { audio(); show('play'); if (duo.pz) { duo.pz = false; netPut(); } }; $('#p2').onclick = () => { track('abandon', { m: G.mode, sc: G.score.join('-') }); home(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AC && AC.suspend(); } else AC && AC.resume().catch(() => { }); });
const revLog = () => { const n = k => sv.log.filter(l => l.k === k), r = n('revue'), b = n('objectif'); return `\n\nRevue ouverte ${r.length} fois pour ${n('fin').length + n('finduel').length} matchs, ${r.filter(l => l.rejoue).length} fois suivie d’un nouveau match\nObjectifs tenus : ${b.filter(l => l.ok).length} sur ${b.length}`; };
let taps = []; $('#logo').addEventListener('pointerdown', () => { const n = Date.now(); taps = taps.filter(t => n - t < 4000); taps.push(n); if (taps.length >= 5) { taps = []; const f = sv.log.filter(l => l.k === 'fin'); $('#log pre').textContent = OPPS.map(o => { const a = f.filter(l => l.o === o.id); return a.length ? `${o.name} : ${a.length} matchs, ${a.filter(l => l.win).length} gagnés, ${Math.round(a.reduce((s, l) => s + l.s, 0) / a.length)} s en moyenne` : ''; }).filter(Boolean).join('\n') + revLog() + '\n\n' + JSON.stringify(sv.log); $('#log').hidden = false; } });
$('#l1').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('#log pre').textContent).then(() => txt($('#l1'), 'Copié')).catch(() => { }); }; $('#l2').onclick = () => { $('#log').hidden = true; txt($('#l1'), 'Copier'); };
// ===== BOUCLE DE RENDU =====
let W = 0, Hh = 0, qual = 2, slowN = 0, fpsA = 16;
function applyQ() { R.setPixelRatio(Math.min(devicePixelRatio || 1, qual === 2 ? 2 : qual === 1 ? 1.4 : 1)); R.shadowMap.enabled = spot.castShadow = qual > 0; S.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); W = 0; }
function resize() { const w = app.clientWidth, h = app.clientHeight; if (w === W && h === Hh || !w) return; W = w; Hh = h; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = 2 * Math.atan(CAM.K * h / w) * 180 / Math.PI; cam.updateProjectionMatrix(); G.aspect = h / w; }
const hold = (sx, sy, z, ym) => { const u = unproject(sx, sy, z, G.aspect); let t = 1; if (u.y < ym || u.y > CAM.y + 3) { const rz = unproject(sx, sy, CAM.z - 1, G.aspect), dy = CAM.y - rz.y; t = dy > 0 ? (CAM.y - ym) / dy : 1; u.x = CAM.x + (rz.x - CAM.x) * t; u.y = ym; u.z = CAM.z - t; t = t / (CAM.z - z); } u.k = t; return u; }; // jamais sous le sol
const A = v3(), B = v3(), rz = { z: 1.6 }, tmp = {}, ptv = v3(), wsm = { x: 0, y: 1, z: 1.7, vx: 0, vy: 0 };
function frame(now) {
  requestAnimationFrame(frame); const raw = now - (frame.l || now); frame.l = now; const dt = Math.min(.05, raw / 1000); resize();
  if (raw < 200) { fpsA += (raw - fpsA) * .05; if (fpsA > 25 && qual > 0 && now > 2500) { if (++slowN > 40) { qual--; slowN = 0; fpsA = 16; applyQ(); } } else slowN = 0; }
  step(dt, now); R.render(S, cam);
}
function step(dt, now) {
  netTick(now);
  if (G.mode === 'duel' && !$('#rev').hidden) { txt($('#r1'), $('#e1').textContent); $('#r1').disabled = $('#e1').disabled; }
  const play = E.scr === 'play'; if (play) G.avance(dt, performance.now()); const live = E.scr === 'pause' ? 0 : dt, sdt = live * (G.pend ? .15 : G.slow || 1);
  { const k = E.scr + G.state + G.mode; if (k !== E.svK) { E.svK = k; servUI(); } }
  if (E.hintT > 0 && (E.hintT -= dt) <= 0 && G.state !== 'myserve') hint('');
  // caméra
  if (E.scr === 'gear' || E.scr === 'duo') hero.rotation.set(-.06, Math.sin(now / 1000 * .8) * .8, -.32, 'YXZ');
  E.camK += ((E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo' ? 0 : E.scr === 'end' ? .35 : 1) - E.camK) * Math.min(1, dt * 4); const k = E.camK * E.camK * (3 - 2 * E.camK), th = now / 1000;
  { // l'amortie se regarde d'en haut : la caméra monte le temps que la balle meure, puis redescend avant que je rejoue
    const am = play && G.by === 0 && G.last && G.last.drop && !G.last.popped && (G.state === 'rally' || G.state === 'point') && !G.pend, zn = play && G.mode === 'tuto' && G.state === 'oppserve' && TUTO[G.step] && TUTO[G.step].key === 'drop' && G.t < G.tServe - .3;
    E.vueK += ((am || zn ? 1 : 0) - E.vueK) * Math.min(1, dt * (am ? 6.5 : zn ? 5 : 10)); if (E.vueK < .002) E.vueK = 0; }
  E.shake *= Math.exp(-dt * 11); const sx = (Math.random() - .5) * E.shake, sy = (Math.random() - .5) * E.shake;
  cam.position.set(lerp(.32 + Math.sin(th * .25) * .12, CAM.x, k) + sx, lerp(1.42, CAM.y, k) + sy, lerp(.95, CAM.z, k)); A.set(lerp(0, 0, k) + sx, lerp(.98, CAM.ty, k), lerp(-1.85, CAM.tz, k)); if (E.vueK) { cam.position.y += 1.75 * E.vueK; cam.position.z -= 1.3 * E.vueK; A.y -= .15 * E.vueK; A.z -= .35 * E.vueK; } cam.lookAt(A);
  // adversaire
  const inPath = G.path && G.by === 0, b = G.ball, on = E.scr === 'play' || E.scr === 'pause', rt = G.state === 'oppserve' ? G.t : inPath ? G.t : 99;
  if (E.foe) { if (E.foe.sw && G.by === 1 && G.state === 'rally' && !E.foe.sw.rel) { E.foe.sw.rel = 1; E.foe.sw.tc = 0; } E.foe.update(sdt, G.opp.x, G.opp.z, { at: G.mode === 'duel' && on ? { x: G.opp.x, y: G.opp.y || 1 } : null, menu: !on && (E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo'), rt: E.foe.sw && E.foe.sw.rel ? G.t : rt, ended: G.state === 'point', look: on ? b : cam.position, toss: G.state === 'oppserve' && G.tServe - G.t > .45 ? b : null }); }
  // balle, ombre, traînée
  zone.visible = E.scr === 'play' && G.mode === 'tuto' && !!TUTO[G.step] && TUTO[G.step].key === 'drop'; if (zone.visible) zone.material.opacity = .56 + .12 * Math.sin(now / 260);
  ball.visible = blob.visible = on && b.y > -1; ball.position.set(b.x, b.y, b.z); const onT = Math.abs(b.x) < TB.W && Math.abs(b.z) < TB.L && b.y > TB.H - .02, gy = onT ? TB.H : 0, hgt = Math.max(0, b.y - gy); blob.position.set(b.x, gy + .006, b.z); blob.scale.setScalar(.7 + hgt * 1.1); blob.material.opacity = Math.max(.12, .95 - hgt * .8);
  trail.visible = on && !!G.path && G.t > .01 && G.state !== 'myserve' && G.state !== 'oppserve'; if (trail.visible) { const c = spinCol(G.spinIn), fz = Math.min(1, Math.max(0, Math.max(Math.abs(G.spinIn.t) - .7, Math.abs(G.spinIn.s) * 1.2 - .4)) / .9), len = .10 + .09 * fz + (G.by === 0 && G.last && G.last.smash ? .07 : 0); // plus l'effet est gros, plus la traînée est longue et large
    for (let i = 0; i < TN; i++) { const t = Math.max(0, G.t - i / TN * len * 1.5); G.path.at(t, tmp); ptv.set(tmp.x, tmp.y, tmp.z); G.path.at(Math.max(0, t - .01), tmp); A.set(ptv.x - tmp.x, ptv.y - tmp.y, ptv.z - tmp.z); B.subVectors(cam.position, ptv).cross(A).normalize(); if (!isFinite(B.x)) B.set(1, 0, 0); const f = 1 - i / TN, w = (.021 + .013 * fz) * f; tP.set([ptv.x + B.x * w, ptv.y + B.y * w, ptv.z + B.z * w, ptv.x - B.x * w, ptv.y - B.y * w, ptv.z - B.z * w], i * 6); const q = f * f * .85; tC.set([c[0] * q, c[1] * q, c[2] * q, c[0] * q, c[1] * q, c[2] * q], i * 6); } tG.attributes.position.needsUpdate = tG.attributes.color.needsUpdate = true; }
  // ma raquette : sous le doigt, à la profondeur de la balle
  const w = G.wait, r = G.r, tz = w && G.t > w.tb - .05 ? Math.max(.95, Math.min(2.7, b.z)) : 1.6; rz.z += (tz - rz.z) * Math.min(1, dt * 18); const u = hold(r.x, r.y, rz.z, b.z > 1.9 ? .3 : .6), g = G.gesture(performance.now());
  me.visible = on; me.position.set(u.x, u.y, u.z); wsm.vx += (Math.max(-3, Math.min(3, g.x)) - wsm.vx) * Math.min(1, dt * 16); wsm.vy += (Math.max(-3, Math.min(3, g.y)) - wsm.vy) * Math.min(1, dt * 16);
  me.rotation.set(-.12 - wsm.vy * .13, wsm.vx * -.12, .28 - wsm.vx * .16 + u.x * -.25); { const c = w && G.state === 'rally' && !G.pend && G.t < w.tc - .06 ? project(b.x, b.y, b.z, G.aspect) : null, o = c && Math.hypot(c.x - r.x, c.y - r.y) < .11 ? .42 : 1; myR.traverse(m => { if (m.material) { m.material.transparent = true; m.material.opacity += (o - m.material.opacity) * Math.min(1, dt * 20); } }); }
  if (G.pend) me.scale.setScalar(1.08); else me.scale.setScalar(u.k); 
  // repère de frappe
  let rp = null, kf = 0, col = '#f3ead8'; const pl = G.plan; if (on && G.by === 0 && G.state === 'rally' && pl && pl.side && G.t > pl.tc - (pl.fin ? .36 : .26)) { rp = { x: pl.side * Math.max(.12, Math.max(pl.u, pl.read || pl.blk || pl.easy ? .85 : 0) * G.cfg.place * .68), y: .98, z: 1.55 }; kf = 0; col = '#ff6f52'; } if (on && G.state === 'rally' && w) { const real = (w.tc - G.t); rp = w.p; kf = Math.max(0, real / .75); if (w.high) col = '#e9b64c'; else if (G.spinIn.t < -.3) col = '#6fb6e8'; else if (Math.abs(G.spinIn.s) > .3) col = '#8fd070'; } else if (on && G.state === 'myserve') { rp = b; kf = 0; }
  { const rd = sv.rond !== false || G.mode === 'tuto'; ringA.visible = !!rp && rd; ringB.visible = !!rp && rd && kf > .02; } if (rp) { for (const o of [ringA, ringB]) { o.position.set(rp.x, rp.y, rp.z); o.quaternion.copy(cam.quaternion); o.material.color.set(col); } ringA.material.opacity = kf < 1 ? .95 : .55; ringB.scale.setScalar(1 + Math.min(1.6, kf) * 1.7); ringB.material.opacity = Math.max(0, .9 - kf * .45); }
  ghost(now, rp, kf);
  // particules, filet, public, ambiance
  for (let i = 0; i < PN; i++) { const p = pV[i]; if (p.l > 0) { p.l -= live; p.y -= 3 * live; pP[i * 3] += p.x * live; pP[i * 3 + 1] += p.y * live; pP[i * 3 + 2] += p.z * live; if (p.l <= 0) pP[i * 3 + 1] = -9; } } pG.attributes.position.needsUpdate = true;
  if (net.userData.k > .02) { net.userData.k *= Math.exp(-dt * 6); const p = net.geometry.attributes.position, q = net.userData.k * Math.cos(now * .03) * .06; for (let i = 0; i < p.count; i++) p.setZ(i, q * Math.exp(-((p.getX(i) - net.userData.x) ** 2) * 18)); p.needsUpdate = true; }
  const exc = G.state === 'point' && G.mode === 'match' ? 1 : Math.min(1, (G.rally || 0) / 14); if (crowdG) crowdG.gain.value += ((on ? .02 + exc * .07 : .012) - crowdG.gain.value) * .05;
  key.intensity = lerp(1.25, .55, k);
}
function ghost(now, rp, kf) { // main fantôme : montre le geste attendu
  const g = $('#ghost'), s = G.mode === 'tuto' && G.state === 'rally' && G.wait ? TUTO[G.step] : null, serv = G.state === 'myserve' && (sv.nServe | 0) < 3; if (E.scr !== 'play' || !rp || !(s || serv)) { g.style.opacity = 0; return; }
  const p = project(rp.x, rp.y, rp.z, G.aspect), w = app.clientWidth; let q = serv ? (now / 1300) % 1 : Math.max(0, Math.min(1, 1 - kf)), dx = 0, dy = OFF + .05; const e = serv ? Math.max(0, (q - .3) / .5) : Math.max(0, (q - .82) / .18), m = Math.min(1, e); if (!s || s.key !== 'block') { dy += (.13 - m * .42) * (s && (s.key === 'chop' || s.key === 'drop') ? -1 : 1); if (s && s.key === 'side') dx = (m - .3) * .26 * (G.ok % 2 ? -1 : 1); } g.style.left = (.5 + (p.x + dx - .5) / GAIN) * w + 'px'; g.style.top = (p.y + dy) * w + 'px'; g.style.opacity = serv ? (q > .85 ? 0 : .9) : .85;
}
// crochets de test
window.__jeu = { G, sv, etat() { const w = G.wait, a = app.getBoundingClientRect(), P = p => { const q = project(p.x, p.y, p.z, G.aspect); return { x: Math.round(a.left + q.x * a.width), y: Math.round(a.top + q.y * a.width) }; }; return { ecran: E.scr, phase: G.state, mode: G.mode, adversaire: G.cfg.name, score: G.score, echange: G.rally, balle: P(G.ball), cible: w ? { ...P(w.p), dansMs: Math.round((w.tc - G.t) / (G.cfg.gs * G.allure() * (G.slow || 1)) * 1000), haute: !!w.high, coupee: G.spinIn.t < -.3 } : null, adversaireX: +G.opp.x.toFixed(2), qualite: qual, imageMs: Math.round(fpsA) }; }, step, R, S, cam };
sndUI(); rondUI(); home(); if (P2P && codeOf()) duoOpen(); addEventListener('hashchange', () => { if (P2P && codeOf() && !duo.playing) duoOpen(); }); requestAnimationFrame(frame);
