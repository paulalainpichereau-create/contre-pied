import { lerp } from './physics/outils.js';
import { TB, CAM, CFG } from './physics/constants.js';
import { project, unproject } from './physics/projection.js';
import { TUTO } from './ai/entrainement.js';
import { $, sv } from './ui/sauvegarde.js';
import { E } from './ui/etat.js';
import { crowdG } from './ui/audio.js';
import { app, v3, R, S, cam, spot, key, net, salleLarge, placeLogos } from './render/scene.js';
import { ball, blob, TN, tG, tP, tC, trail, spinCol, me, myR, hero, ringA, ringB, zone, PN, pG, pP, pV } from './render/effets.js';
import { foule, vitFoule, fouleLarge } from './render/foule.js';
import { G } from './ui/partie.js';
import { impact } from './physics/jeu.js';
import { txt, hint } from './ui/messages.js';
import { OFF, GAIN } from './input/doigt.js';
import { duo, P2P, codeOf, duoOpen, netTick } from './net/liaison.js';
import { home, rondUI, sndUI } from './ui/menus.js';
import { ouvreHabillage } from './ui/habillage.js';
import { ouvreTournoi } from './ui/tournoi.js';
import { ticPodium, auPodium } from './ui/podium.js';
import { camera as camPodium } from './render/podium.js';
import './ui/ligue.js';
import './ui/revue.js';
import './render/raquettes.js';
import './ui/panneau-revue.js';
import './ui/evenements.js';
// ===== BOUCLE DE RENDU =====
let W = 0, Hh = 0, qual = 2, slowN = 0, fpsA = 16;
function applyQ() { R.setPixelRatio(Math.min(devicePixelRatio || 1, qual === 2 ? 2 : qual === 1 ? 1.4 : 1)); R.shadowMap.enabled = spot.castShadow = qual > 0; S.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); W = 0; }
let Lg = 0;
// la colonne de jeu (w) garde partout les mêmes proportions : sur un écran large, on ne fait qu'ouvrir la vue sur les côtés de la salle
function resize() { const w = app.clientWidth, h = app.clientHeight, l = Math.max(w, innerWidth); if (w === W && h === Hh && l === Lg || !w) return; W = w; Hh = h; Lg = l; R.setSize(l, h, false); const large = l > w * 1.05; document.body.classList.toggle('large', large); salleLarge(large); fouleLarge(large); placeLogos(h / w, large); cam.aspect = l / h; cam.fov = 2 * Math.atan(CAM.K * h / w) * 180 / Math.PI; cam.updateProjectionMatrix(); G.aspect = h / w; }
const hold = (sx, sy, z, ym) => { const u = unproject(sx, sy, z, G.aspect); let t = 1; if (u.y < ym || u.y > CAM.y + 3) { const rz = unproject(sx, sy, CAM.z - 1, G.aspect), dy = CAM.y - rz.y; t = dy > 0 ? (CAM.y - ym) / dy : 1; u.x = CAM.x + (rz.x - CAM.x) * t; u.y = ym; u.z = CAM.z - t; t = t / (CAM.z - z); } u.k = t; return u; }; // jamais sous le sol
const MANCHE = .37; // du centre de la palette au bout du manche, en mètres
let couche = 0; const A = v3(), B = v3(), rz = { z: 1.6 }, tmp = {}, ptv = v3(), prise = { x: 0, y: 0, k: 0 }, wsm = { x: 0, y: 1, z: 1.7, vx: 0, vy: 0 };
function frame(now) {
  requestAnimationFrame(frame); const raw = now - (frame.l || now); frame.l = now; const dt = Math.min(.05, raw / 1000); resize();
  if (raw < 200) { fpsA += (raw - fpsA) * .05; if (fpsA > 25 && qual > 0 && now > 2500) { if (++slowN > 40) { qual--; slowN = 0; fpsA = 16; applyQ(); } } else slowN = 0; }
  step(dt, now); R.render(S, cam);
}
function step(dt, now) {
  netTick(now);
  if (G.mode === 'duel' && !$('#rev').hidden) { txt($('#r1'), $('#e1').textContent); $('#r1').disabled = $('#e1').disabled; }
  const play = E.scr === 'play'; if (play) G.avance(dt, performance.now()); const live = E.scr === 'pause' ? 0 : dt, sdt = live * (G.pend ? .15 : G.slow || 1);
  if (E.hintT > 0 && (E.hintT -= dt) <= 0 && G.state !== 'myserve') hint('');
  // caméra
  if (E.scr === 'gear' || E.scr === 'duo') { const c = G.aspect < 1.9; hero.scale.setScalar(c ? 2.05 : 2.7); hero.position.y = c ? 1.47 : 1.56; } if (E.scr === 'gear' || E.scr === 'duo') hero.rotation.set(-.06, Math.sin(now / 1000 * .8) * .8, -.32, 'YXZ');
  E.camK += ((E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo' ? 0 : E.scr === 'end' ? .35 : 1) - E.camK) * Math.min(1, dt * 4); const k = E.camK * E.camK * (3 - 2 * E.camK), th = now / 1000;
  { // l'amortie se regarde d'en haut : la caméra monte le temps que la balle meure, puis redescend avant que je rejoue
    const am = play && G.by === 0 && G.last && G.last.drop && !G.last.popped && (G.state === 'rally' || G.state === 'point') && !G.pend, zn = play && G.mode === 'tuto' && G.state === 'oppserve' && TUTO[G.step] && TUTO[G.step].key === 'drop' && G.t < G.tServe - .3;
    E.vueK += ((am || zn ? 1 : 0) - E.vueK) * Math.min(1, dt * (am ? 6.5 : zn ? 5 : 10)); if (E.vueK < .002) E.vueK = 0; }
  E.shake *= Math.exp(-dt * 11); const sx = (Math.random() - .5) * E.shake, sy = (Math.random() - .5) * E.shake;
  cam.position.set(lerp(.32 + Math.sin(th * .25) * .12, CAM.x, k) + sx, lerp(1.42, CAM.y, k) + sy, lerp(.95, CAM.z, k)); A.set(lerp(0, 0, k) + sx, lerp(E.scr === 'home' ? .76 + Math.max(0, Math.min(.16, (2.16 - G.aspect) * .27)) : .88, CAM.ty, k), lerp(-1.85, CAM.tz, k)); if (E.vueK) { cam.position.y += 1.75 * E.vueK; cam.position.z -= 1.3 * E.vueK; A.y -= .15 * E.vueK; A.z -= .35 * E.vueK; } cam.lookAt(A);
  ticPodium(dt, now); if (auPodium()) { cam.userData.haut = G.aspect; camPodium(); }
  // adversaire
  const inPath = G.path && G.by === 0, vu = G.vue(), b = vu.b, on = E.scr === 'play' || E.scr === 'pause', rt = G.state === 'oppserve' ? G.t : inPath ? G.t : 99;
  { const v = E.scr === 'org' ? 1 : E.scr === 'home' && $('#home').classList.contains('hab') ? 2 : 0; if (v !== E.vo) { E.vo = v; E.voH = 0; } if (v && E.voH !== Hh + Lg / 1e4) { E.voH = Hh + Lg / 1e4; v === 1 ? cam.setViewOffset(Lg, Hh, 0, Hh * .3, Lg, Hh) : cam.setViewOffset(Lg, Hh, -W * .23, -Hh * .015, Lg, Hh); } /* toujours la largeur de l'image, sinon la vue s'étire sur écran large */ else if (!v && cam.view && cam.view.enabled) cam.clearViewOffset(); }
  if (E.foe) { if (E.foe.sw && G.by === 1 && G.state === 'rally' && !E.foe.sw.rel) { E.foe.sw.rel = 1; E.foe.sw.tc = 0; } E.foe.update(sdt, G.opp.x, G.opp.z, { at: (G.mode === 'duel' || G.mode === 'voir') && on ? { x: G.opp.x, y: G.opp.y || 1 } : null, menu: !on && (E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo'), rt: E.foe.sw && E.foe.sw.rel ? G.t : rt, ended: G.state === 'point', look: on ? b : cam.position, toss: G.state === 'oppserve' && G.tServe - G.t > .45 ? b : null }); }
  // balle, ombre, traînée
  zone.visible = E.scr === 'play' && G.mode === 'tuto' && !!TUTO[G.step] && TUTO[G.step].key === 'drop'; if (zone.visible) zone.material.opacity = .56 + .12 * Math.sin(now / 260);
  ball.visible = blob.visible = on && b.y > -1; ball.position.set(b.x, b.y, b.z); const onT = Math.abs(b.x) < TB.W && Math.abs(b.z) < TB.L && b.y > TB.H - .02, gy = onT ? TB.H : 0, hgt = Math.max(0, b.y - gy); blob.position.set(b.x, gy + .006, b.z); blob.scale.setScalar(.7 + hgt * 1.1); blob.material.opacity = Math.max(.12, .95 - hgt * .8);
  trail.visible = on && !!G.path && G.t > .01 && G.state !== 'myserve' && G.state !== 'oppserve'; if (trail.visible) { const c = spinCol(G.spinIn), fz = Math.min(1, Math.max(0, Math.max(Math.abs(G.spinIn.t) - .7, Math.abs(G.spinIn.s) * 1.2 - .4)) / .9), len = .10 + .09 * fz + (G.by === 0 && G.last && G.last.smash ? .07 : 0); // plus l'effet est gros, plus la traînée est longue et large
    for (let i = 0; i < TN; i++) { const t = Math.max(0, vu.t - i / TN * len * 1.5); G.path.at(t, tmp); ptv.set(tmp.x, tmp.y, tmp.z); G.path.at(Math.max(0, t - .01), tmp); A.set(ptv.x - tmp.x, ptv.y - tmp.y, ptv.z - tmp.z); B.subVectors(cam.position, ptv).cross(A).normalize(); if (!isFinite(B.x)) B.set(1, 0, 0); const f = 1 - i / TN, w = (.021 + .013 * fz) * f; tP.set([ptv.x + B.x * w, ptv.y + B.y * w, ptv.z + B.z * w, ptv.x - B.x * w, ptv.y - B.y * w, ptv.z - B.z * w], i * 6); const q = f * f * .85; tC.set([c[0] * q, c[1] * q, c[2] * q, c[0] * q, c[1] * q, c[2] * q], i * 6); } tG.attributes.position.needsUpdate = tG.attributes.color.needsUpdate = true; }
  // ma raquette : sous le doigt, à la profondeur de la balle
  const w = G.wait, r = G.r, tz = w && G.t > w.tb - .05 ? Math.max(.95, Math.min(2.7, b.z)) : 1.6; rz.z += (tz - rz.z) * Math.min(1, dt * 18);
  { // au contact, la raquette va jusqu'à la balle : ce que l'on voit est toujours une vraie touche
    const o = G.pend; if (o && on) { const i = o.serve ? { x: 0, y: 0 } : impact(o, o.g.s < CFG.swipe * .75), n = Math.hypot(i.x, i.y), k = n > .8 ? .8 / n : 1, q = project(b.x, b.y, b.z, G.aspect); prise.x = q.x - i.x * k * CFG.rPal; prise.y = q.y + i.y * k * CFG.rPal; prise.k += (1 - prise.k) * (1 - Math.exp(-dt * 140)); } else { // juste avant le contact, elle s'aligne déjà sur la balle ; après, elle l'accompagne un instant
      const c = on && G.state === 'rally' && w && G.held() && G.t > w.tc - .2 && G.t > w.tb ? project(b.x, b.y, b.z, G.aspect) : null, dx = c ? r.x - c.x : 9, dy = c ? r.y - c.y : 9, D = Math.hypot(dx, dy);
      if (c && D < CFG.hitR * 1.15) { const f = D > .7 * CFG.rPal ? .7 * CFG.rPal / D : 1; prise.x = c.x + dx * f; prise.y = c.y + dy * f; prise.k += (1 - prise.k) * (1 - Math.exp(-dt * 30)); } else prise.k *= Math.exp(-dt * 11); } if (prise.k < .01) prise.k = 0; }
  const u = hold(lerp(r.x, prise.x, prise.k), lerp(r.y, prise.y, prise.k), rz.z, b.z > 1.9 ? .3 : rz.z < TB.L && Math.abs(b.x) < TB.W + .2 ? TB.H + .1 : .6), g = G.gesture(performance.now());
  { // la raquette reste droite ; elle ne se couche, manche vers le joueur, que de l'angle nécessaire pour que ni le manche ni la palette ne touchent la table
    const h = Math.max(.01, u.y - TB.H - .035), d = TB.L - u.z, k = on && d > -.03 && Math.abs(u.x) < TB.W + .12 ? Math.max(0, Math.min(1.42, Math.acos(Math.min(1, h / MANCHE)), Math.atan2(Math.max(0, d + .03), h))) / 1.42 : 0; couche += (k - couche) * (1 - Math.exp(-dt * (k > couche ? 45 : 14))); }
  const mont = E.scr === 'org' && $('#oraq [data-v=tournoi]').getAttribute('aria-pressed') === 'true'; me.visible = on || mont; me.position.set(u.x, u.y, u.z); wsm.vx += (Math.max(-3, Math.min(3, g.x)) - wsm.vx) * Math.min(1, dt * 16); wsm.vy += (Math.max(-3, Math.min(3, g.y)) - wsm.vy) * Math.min(1, dt * 16);
  me.rotation.set(-Math.max(.12, 1.42 * couche) - wsm.vy * .13 * (1 - couche), wsm.vx * -.12 * (1 - couche), (.28 - wsm.vx * .16) * (1 - .7 * couche) + u.x * -.25 * (1 - couche)); { const c = w && G.state === 'rally' && !G.pend && G.t < w.tc - .06 ? project(b.x, b.y, b.z, G.aspect) : null, o = (c && Math.hypot(c.x - r.x, c.y - r.y) < .11) || (G.state === 'rally' && G.by === 0 && G.t < .25) || (G.state === 'myserve' && u.y > .8) ? .42 : 1; myR.traverse(m => { if (m.material) { const q = m.material; if (q.roughness !== undefined) { const v = q.userData; if (v.r === undefined) { v.r = q.roughness; v.c = q.clearcoat; } const mat = Math.min(1, couche * 1.6); q.roughness = v.r + (1 - v.r) * mat; if (v.c) q.clearcoat = Math.max(.01, v.c * (1 - mat)); if (q.specularIntensity !== undefined) q.specularIntensity = 1 - .85 * mat; } // couchée sous les projecteurs, elle ne doit pas blanchir
    m.material.transparent = true; m.material.opacity += (o - m.material.opacity) * Math.min(1, dt * 20); } }); }
  if (G.pend) me.scale.setScalar(1.08); else me.scale.setScalar(u.k); 
  if (mont) { me.position.set(.5, .98, 1.55); me.rotation.set(-.1, .25, -.3); me.scale.setScalar(.75); }
  // repère de frappe
  let rp = null, kf = 0, col = '#ffffff'; const pl = G.plan; if (on && G.by === 0 && G.state === 'rally' && pl && pl.side && G.t > pl.tc - (pl.fin ? .36 : .26)) { rp = { x: pl.side * Math.max(.12, Math.max(pl.u, pl.read || pl.blk || pl.easy ? .85 : 0) * G.cfg.place * .68), y: .98, z: 1.55 }; kf = 0; col = '#ff6f52'; } if (on && G.state === 'rally' && w) { const real = (w.tc - G.t); rp = w.p; kf = Math.max(0, real / .75); if (w.high) col = '#ffd23f'; else if (G.spinIn.t < -.3) col = '#6fb6e8'; else if (Math.abs(G.spinIn.s) > .3) col = '#8fd070'; } else if (on && G.state === 'myserve') { rp = b; kf = 0; }
  { const rd = sv.rond !== false || G.mode === 'tuto'; if (G.mode === 'voir') rp = null; ringA.visible = !!rp && rd; ringB.visible = !!rp && rd && kf > .02; } if (rp) { for (const o of [ringA, ringB]) { o.position.set(rp.x, rp.y, rp.z); o.quaternion.copy(cam.quaternion); o.material.color.set(col); } ringA.material.opacity = kf < 1 ? .95 : .55; ringB.scale.setScalar(1 + Math.min(1.6, kf) * 1.7); ringB.material.opacity = Math.max(0, .9 - kf * .45); }
  ghost(now, rp, kf);
  // particules, filet, public, ambiance
  for (let i = 0; i < PN; i++) { const p = pV[i]; if (p.l > 0) { p.l -= live; p.y -= 3 * live; pP[i * 3] += p.x * live; pP[i * 3 + 1] += p.y * live; pP[i * 3 + 2] += p.z * live; if (p.l <= 0) pP[i * 3 + 1] = -9; } } pG.attributes.position.needsUpdate = true;
  if (net.userData.k > .02) { net.userData.k *= Math.exp(-dt * 6); const p = net.geometry.attributes.position, q = net.userData.k * Math.cos(now * .03) * .06; for (let i = 0; i < p.count; i++) p.setZ(i, q * Math.exp(-((p.getX(i) - net.userData.x) ** 2) * 18)); p.needsUpdate = true; }
  const exc = G.state === 'point' && G.mode === 'match' ? 1 : Math.min(1, (G.rally || 0) / 14); { const pub = !(on && G.mode === 'tuto'); foule.visible = pub; if (pub) vitFoule(dt, on ? Math.min(1, (G.rally || 0) / 12) : 0, qual, on ? .3 + .1 * Math.min(1, Math.max(0, G.state === 'point' ? 1 : 0)) : E.scr === 'home' && !$('#home').classList.contains('hab') ? .3 : auPodium() ? .42 : .2); } if (crowdG) crowdG.gain.value += ((G.mode === 'tuto' && on ? 0 : on ? .05 + exc * .16 : .03) - crowdG.gain.value) * .05;
  key.intensity = lerp(1.25, .55, k);
}
function ghost(now, rp, kf) { // main fantôme : montre le geste attendu
  const g = $('#ghost'), s = G.mode === 'tuto' && G.state === 'rally' && G.wait ? TUTO[G.step] : null, serv = G.state === 'myserve' && (sv.nServe | 0) < 3; if (E.scr !== 'play' || !rp || !(s || serv)) { g.style.opacity = 0; return; }
  const p = project(rp.x, rp.y, rp.z, G.aspect), w = app.clientWidth; let q = serv ? (now / 1300) % 1 : Math.max(0, Math.min(1, 1 - kf)), dx = 0, dy = OFF + .05; const e = serv ? Math.max(0, (q - .3) / .5) : Math.max(0, (q - .82) / .18), m = Math.min(1, e); if (!s || s.key !== 'block') { dy += (.13 - m * .42) * (s && (s.key === 'chop' || s.key === 'drop') ? -1 : 1); if (s && s.key === 'side') dx = (m - .3) * .26 * (G.ok % 2 ? -1 : 1); } g.style.left = (.5 + (p.x + dx - .5) / GAIN) * w + 'px'; g.style.top = (p.y + dy) * w + 'px'; g.style.opacity = serv ? (q > .85 ? 0 : .9) : .85;
}
// crochets de test
window.__jeu = { G, sv, etat() { const w = G.wait, a = app.getBoundingClientRect(), P = p => { const q = project(p.x, p.y, p.z, G.aspect); return { x: Math.round(a.left + q.x * a.width), y: Math.round(a.top + q.y * a.width) }; }; return { ecran: E.scr, phase: G.state, mode: G.mode, adversaire: G.cfg.name, score: G.score, echange: G.rally, balle: P(G.ball), cible: w ? { ...P(w.p), dansMs: Math.round((w.tc - G.t) / (G.cfg.gs * G.allure() * (G.slow || 1) * G.rate()) * 1000), haute: !!w.high, coupee: G.spinIn.t < -.3 } : null, adversaireX: +G.opp.x.toFixed(2), qualite: qual, imageMs: Math.round(fpsA) }; }, step, R, S, cam };
sndUI(); rondUI(); home(); if (P2P && codeOf()) duoOpen(); addEventListener('hashchange', () => { if (P2P && codeOf() && !duo.playing) duoOpen(); }); requestAnimationFrame(frame); window.__pret && window.__pret(); ouvreHabillage().then(ouvreTournoi);
if (new URLSearchParams(location.search).get('debug') === 'determinism') import('./debug.js').then(d => d.affiche());
