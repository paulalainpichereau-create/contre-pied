import './langue/index.js';
import { lerp } from './physics/outils.js';
import { TB, CAM, CFG } from './physics/constants.js';
import { project, unproject } from './physics/projection.js';
import { $, sv } from './ui/sauvegarde.js';
import { E } from './ui/etat.js';
import { crowdG, SFX } from './ui/audio.js';
import { app, v3, R, S, cam, spot, key, net, salleLarge, placeLogos } from './render/scene.js';
import { ball, blob, TN, tG, tP, tC, trail, spinCol, me, myR, hero, ringA, ringB, zone, PN, pG, pP, pV } from './render/effets.js';
import { foule, vitFoule, fouleLarge } from './render/foule.js';
import { G } from './ui/partie.js';
import { msg, txt, hint } from './ui/messages.js';
import { OFF, GAIN } from './input/doigt.js';
import { duo, P2P, codeOf, duoOpen, netTick } from './net/liaison.js';
import { home, rondUI, sndUI } from './ui/menus.js';
import { ouvreHabillage } from './ui/habillage.js';
import { ouvreTournoi } from './ui/tournoi.js';
import { ticPodium, auPodium } from './ui/podium.js';
import { camera as camPodium } from './render/podium.js';
import { anime as animeRecherche, noir } from './render/recherche.js';
import './ui/ligue.js';
import './ui/profil.js';
import './ui/pastille.js';
import './ui/revue.js';
import { prise } from './render/raquettes.js';
import './ui/panneau-revue.js';
import './ui/evenements.js';
// ===== BOUCLE DE RENDU =====
let W = 0, Hh = 0, qual = 2, slowN = 0, fpsA = 16, essaiQ = null, bride = false;
function applyQ() { R.setPixelRatio(Math.min(devicePixelRatio || 1, qual === 2 ? 2 : qual === 1 ? 1.4 : 1)); R.shadowMap.enabled = spot.castShadow = qual > 0; S.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); W = 0; }
let Lg = 0;
// la colonne de jeu (w) garde partout les mêmes proportions : sur un écran large, on ne fait qu'ouvrir la vue sur les côtés de la salle
function resize() { const w = app.clientWidth, h = app.clientHeight, l = Math.max(w, innerWidth); if (w === W && h === Hh && l === Lg || !w) return; W = w; Hh = h; Lg = l; R.setSize(l, h, false); const large = l > w * 1.05; document.body.classList.toggle('large', large); salleLarge(large); fouleLarge(large); placeLogos(h / w, large); cam.aspect = l / h; cam.fov = 2 * Math.atan(CAM.K * h / w) * 180 / Math.PI; cam.updateProjectionMatrix(); G.aspect = h / w; }
const hold = (sx, sy, z, ym) => { const u = unproject(sx, sy, z, G.aspect); let t = 1; if (u.y < ym || u.y > CAM.y + 3) { const rz = unproject(sx, sy, CAM.z - 1, G.aspect), dy = CAM.y - rz.y; t = dy > 0 ? (CAM.y - ym) / dy : 1; u.x = CAM.x + (rz.x - CAM.x) * t; u.y = ym; u.z = CAM.z - t; t = t / (CAM.z - z); } u.k = t; return u; }; // jamais sous le sol
const MANCHE = .37; // du centre de la palette au bout du manche, en mètres
let couche = 0; const A = v3(), B = v3(), rz = { z: 1.6 }, tmp = {}, ptv = v3();
function frame(now) {
  requestAnimationFrame(frame); const raw = now - (frame.l || now); frame.l = now; const dt = Math.min(.05, raw / 1000); resize();
  if (raw < 200) { fpsA += (raw - fpsA) * .05; if (essaiQ && now > essaiQ.t) { if (fpsA > essaiQ.f * .85) { qual = essaiQ.q; bride = true; applyQ(); } essaiQ = null; } // baisser la qualité n'a rien changé : c'est le navigateur qui limite les images, on rend la netteté
    if (fpsA > 25 && qual > 0 && now > 2500 && !bride && !essaiQ) { if (++slowN > 40) { essaiQ = { q: qual, f: fpsA, t: now + 1600 }; qual--; slowN = 0; applyQ(); } } else slowN = 0; }
  step(dt, now); R.render(S, cam);
}
function step(dt, now) {
  netTick(now);
  if (G.mode === 'duel' && !$('#rev').hidden) { txt($('#r1'), $('#e1').textContent); $('#r1').disabled = $('#e1').disabled; }
  const gel = E.scr === 'play' && E.gel > 0; if (gel) { const n = Math.ceil(E.gel / .6 - 1e-6); E.gel -= dt; if (n !== E.gn) { E.gn = n; msg(String(n), '', .6); SFX.table(); } if (E.gel <= 0) { E.gel = E.gn = 0; if (E.pzA && G.decalage) G.decalage(performance.now() - E.pzA); E.pzA = 0; if (duo.salle) duo.salle.envoie({ k: 'pause', v: 0 }); } }
  const play = E.scr === 'play' && !gel; if (play) G.avance(dt, performance.now()); const live = E.scr === 'pause' || gel ? 0 : dt, sdt = live * (G.pend ? .15 : 1);
  if (E.hintT > 0 && (E.hintT -= dt) <= 0 && G.state !== 'myserve') hint('');
  // caméra
  if (E.scr === 'gear' || E.scr === 'duo') { const c = G.aspect < 1.9; hero.scale.setScalar(c ? 2.05 : 2.7); hero.position.y = c ? 1.47 : 1.56; } if (E.scr === 'gear' || E.scr === 'duo') hero.rotation.set(-.06, Math.sin(now / 1000 * .8) * .8, -.32, 'YXZ');
  E.camK += ((E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo' ? 0 : E.scr === 'end' ? .35 : 1) - E.camK) * Math.min(1, dt * 4); const k = E.camK * E.camK * (3 - 2 * E.camK), th = now / 1000;
  E.shake *= Math.exp(-dt * 11); const sx = (Math.random() - .5) * E.shake, sy = (Math.random() - .5) * E.shake;
  cam.position.set(lerp(.32 + Math.sin(th * .25) * .12, CAM.x, k) + sx, lerp(1.42, CAM.y, k) + sy, lerp(.95, CAM.z, k)); A.set(lerp(0, 0, k) + sx, lerp(E.scr === 'home' ? .76 + Math.max(0, Math.min(.16, (2.16 - G.aspect) * .27)) : .88, CAM.ty, k), lerp(-1.85, CAM.tz, k)); cam.lookAt(A);
  ticPodium(dt, now); if (auPodium()) { cam.userData.haut = G.aspect; camPodium(); }
  // adversaire
  const vu = G.vue(), b = vu.b, on = E.scr === 'play' || E.scr === 'pause';
  { const v = E.scr === 'org' ? 1 : E.scr === 'home' && $('#home').classList.contains('hab') ? 2 : 0; if (v !== E.vo) { E.vo = v; E.voH = 0; } if (v && E.voH !== Hh + Lg / 1e4) { E.voH = Hh + Lg / 1e4; v === 1 ? cam.setViewOffset(Lg, Hh, 0, Hh * .3, Lg, Hh) : cam.setViewOffset(Lg, Hh, -W * .23, -Hh * .015, Lg, Hh); } /* toujours la largeur de l'image, sinon la vue s'étire sur écran large */ else if (!v && cam.view && cam.view.enabled) cam.clearViewOffset(); }
  if (E.foe) { let vise = null; const base = G.mode === 'duel' ? { x: Math.max(-.5, Math.min(.5, -G.remote.x)) } : { x: G.opp.x };
    if (on && G.by === 0 && G.state === 'rally' && !G.fault) { const c = G.mode === 'voir' ? G.arrive : G.mode === 'duel' ? G.goal : G.plan; if (c && c.p) { const reste = Math.max(0, (c.tc - G.t) / Math.max(.2, G.vit || 1)); let manque = 0; if (G.mode === 'match' && c.kind !== 'hit') manque = c.p.x < G.opp.x ? .42 : -.42; else if (G.robot) manque = .34 * (G.remote.l || 0); else if (G.mode === 'duel') { const e = -G.remote.x - c.p.x; if (E.foeLoin !== G.path && Math.abs(e) > .45 && reste < .04) E.foeLoin = G.path; if (E.foeLoin === G.path) manque = Math.sign(e) * .42; } vise = { p: c.p, reste, manque, tard: G.t - c.tc > .16, sp: c.sp }; } } // main trop loin quand la balle arrive : on voit qu'elle est restée à côté
    const joue = G.by === 1 && G.state === 'rally', frappe = joue && E.foePath !== G.path; if (frappe) E.foeP = { ...b }; E.foePath = G.path;
    E.foe.update(sdt, { base, prise: frappe ? prise(E.foeP, G.spinIn) : vise && vise.reste < .3 ? prise(vise.p, vise.sp) : null, sens: (vise ? vise.p.x : b.x) < (E.foe.p ? E.foe.p.x : 0) ? -1 : 1, balle: b, balle0: E.foeP || b, vise, frappe, sert: on && G.state === 'oppserve', menu: !on && (E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo') }); }
  // balle, ombre, traînée
  zone.visible = E.scr === 'play' && G.mode === 'tuto' && !!G.cours[G.step] && G.cours[G.step].key === 'drop'; if (zone.visible) zone.material.opacity = .56 + .12 * Math.sin(now / 260);
  ball.visible = blob.visible = on && b.y > -1; ball.position.set(b.x, b.y, b.z); const onT = Math.abs(b.x) < TB.W && Math.abs(b.z) < TB.L && b.y > TB.H - .02, gy = onT ? TB.H : 0, hgt = Math.max(0, b.y - gy); blob.position.set(b.x, gy + .006, b.z); blob.scale.setScalar(.7 + hgt * 1.1); blob.material.opacity = Math.max(.12, .95 - hgt * .8);
  trail.visible = on && !!G.path && G.t > .01 && G.state !== 'myserve' && G.state !== 'oppserve'; if (trail.visible) { const c = spinCol(G.spinIn), fz = Math.min(1, Math.max(0, Math.max(Math.abs(G.spinIn.t) - .7, Math.abs(G.spinIn.s) * 1.2 - .4)) / .9), len = .10 + .09 * fz + (G.by === 0 && G.last && G.last.smash ? .07 : 0); // plus l'effet est gros, plus la traînée est longue et large
    for (let i = 0; i < TN; i++) { const t = Math.max(0, vu.t - i / TN * len * 1.5); G.decale(t, G.path.at(t, tmp)); ptv.set(tmp.x, tmp.y, tmp.z); G.decale(Math.max(0, t - .01), G.path.at(Math.max(0, t - .01), tmp)); A.set(ptv.x - tmp.x, ptv.y - tmp.y, ptv.z - tmp.z); B.subVectors(cam.position, ptv).cross(A).normalize(); if (!isFinite(B.x)) B.set(1, 0, 0); const f = 1 - i / TN, w = (.021 + .013 * fz) * f; tP.set([ptv.x + B.x * w, ptv.y + B.y * w, ptv.z + B.z * w, ptv.x - B.x * w, ptv.y - B.y * w, ptv.z - B.z * w], i * 6); const q = f * f * .85; tC.set([c[0] * q, c[1] * q, c[2] * q, c[0] * q, c[1] * q, c[2] * q], i * 6); } tG.attributes.position.needsUpdate = tG.attributes.color.needsUpdate = true; }
  // ma raquette : sous le doigt, à la profondeur de la balle
  const w = G.wait, r = G.r, tz = w && G.t > w.tb - .05 ? Math.max(.95, Math.min(2.7, b.z)) : 1.6; rz.z += (tz - rz.z) * Math.min(1, dt * 18);
  const u = hold(r.x, r.y, rz.z, b.z > 1.9 ? .3 : rz.z < TB.L && Math.abs(b.x) < TB.W + .2 ? TB.H + .1 : .6);
  { // la raquette reste droite ; elle ne se couche, manche vers le joueur, que de l'angle nécessaire pour que ni le manche ni la palette ne touchent la table
    const h = Math.max(.01, u.y - TB.H - .035), d = TB.L - u.z, k = on && d > -.03 && Math.abs(u.x) < TB.W + .12 ? Math.max(0, Math.min(1.42, Math.acos(Math.min(1, h / MANCHE)), Math.atan2(Math.max(0, d + .03), h))) / 1.42 : 0; couche += (k - couche) * (1 - Math.exp(-dt * (k > couche ? 45 : 14))); }
  const mont = E.scr === 'org' && $('#oraq [data-v=tournoi]').getAttribute('aria-pressed') === 'true'; me.visible = on || mont; me.position.set(u.x, u.y, u.z); // la raquette suit le doigt, sans geste ajouté à la frappe
  me.rotation.set(-Math.max(.12, 1.42 * couche), 0, .28 * (1 - .7 * couche) + u.x * -.25 * (1 - couche)); { const c = w && G.state === 'rally' && !G.pend && G.t < w.tc - .06 ? project(b.x, b.y, b.z, G.aspect) : null, o = (c && Math.hypot(c.x - r.x, c.y - r.y) < .11) || (G.state === 'rally' && G.by === 0 && G.t < .25) || (G.state === 'myserve' && u.y > .8) ? .42 : 1; myR.traverse(m => { if (m.material) { const q = m.material; if (q.roughness !== undefined) { const v = q.userData; if (v.r === undefined) { v.r = q.roughness; v.c = q.clearcoat; } const mat = Math.min(1, couche * 1.6); q.roughness = v.r + (1 - v.r) * mat; if (v.c) q.clearcoat = Math.max(.01, v.c * (1 - mat)); if (q.specularIntensity !== undefined) q.specularIntensity = 1 - .85 * mat; } // couchée sous les projecteurs, elle ne doit pas blanchir
    m.material.transparent = true; m.material.opacity += (o - m.material.opacity) * Math.min(1, dt * 20); } }); }
  me.scale.setScalar(u.k);
  if (mont) { me.position.set(.5, .98, 1.55); me.rotation.set(-.1, .25, -.3); me.scale.setScalar(.75); }
  // repère de frappe
  let rp = null, kf = 0, col = '#ffffff'; const pl = G.plan; if (on && G.by === 0 && G.state === 'rally' && pl && pl.side && G.t > pl.tc - (pl.fin ? .36 : .26)) { rp = { x: pl.side * Math.max(.12, Math.max(pl.u, pl.read || pl.blk || pl.easy ? .85 : 0) * G.cfg.place * .68), y: .98, z: 1.55 }; kf = 0; col = '#ff6f52'; } if (on && G.state === 'rally' && w) { const real = (w.tc - G.t); rp = w.p; kf = Math.max(0, real / .75); if (w.high) col = '#ffd23f'; else if (G.spinIn.t < -.3) col = '#6fb6e8'; else if (Math.abs(G.spinIn.s) > .3) col = '#8fd070'; } else if (on && G.state === 'myserve') { rp = b; kf = 0; }
  { const rd = sv.rond !== false || G.mode === 'tuto'; if (G.mode === 'voir') rp = null; ringA.visible = !!rp && rd; ringB.visible = !!rp && rd && kf > .02; } if (rp) { for (const o of [ringA, ringB]) { o.position.set(rp.x, rp.y, rp.z); o.quaternion.copy(cam.quaternion); o.material.color.set(col); } ringA.material.opacity = kf < 1 ? .95 : .55; ringB.scale.setScalar(1 + Math.min(1.6, kf) * 1.7); ringB.material.opacity = Math.max(0, .9 - kf * .45); }
  ghost(now, rp, kf);
  // particules, filet, public, ambiance
  for (let i = 0; i < PN; i++) { const p = pV[i]; if (p.l > 0) { p.l -= live; p.y -= 3 * live; pP[i * 3] += p.x * live; pP[i * 3 + 1] += p.y * live; pP[i * 3 + 2] += p.z * live; if (p.l <= 0) pP[i * 3 + 1] = -9; } } pG.attributes.position.needsUpdate = true;
  if (net.userData.k > .02) { net.userData.k *= Math.exp(-dt * 6); const p = net.geometry.attributes.position, q = net.userData.k * Math.cos(now * .03) * .06; for (let i = 0; i < p.count; i++) p.setZ(i, q * Math.exp(-((p.getX(i) - net.userData.x) ** 2) * 18)); p.needsUpdate = true; }
  const exc = G.state === 'point' && G.mode === 'match' ? 1 : Math.min(1, (G.rally || 0) / 14); { const pub = !(on && G.mode === 'tuto'); foule.visible = pub; if (pub) vitFoule(dt, on ? Math.min(1, (G.rally || 0) / 12) : 0, qual, noir() ?? (on ? .3 + .1 * Math.min(1, Math.max(0, G.state === 'point' ? 1 : 0)) : E.scr === 'home' && !$('#home').classList.contains('hab') ? .3 : auPodium() ? .42 : .2), on ? G.ball.x / .8 : 0); } if (crowdG) crowdG.gain.value += ((G.mode === 'tuto' && on ? 0 : !on ? .1 : G.state === 'point' ? .24 : (G.rally || 0) > 0 ? .05 + .22 * Math.max(0, exc - .4) : .11) - crowdG.gain.value) * .04; // il se tait pendant l'échange, puis gronde quand l'échange dure
  key.intensity = lerp(1.25, .55, k); animeRecherche(dt, 2 * Math.atan(CAM.K * G.aspect) * 180 / Math.PI);
}
function ghost(now, rp, kf) { // main fantôme : montre le geste attendu
  const g = $('#ghost'), s = G.mode === 'tuto' && G.state === 'rally' && G.wait ? G.cours[G.step] : null, serv = G.state === 'myserve' && (sv.nServe | 0) < 3, rec = !s && G.mode === 'duel' && G.state === 'rally' && G.wait && sv.co && sv.co.rec > 0 && sv.co.rec < 4; if (E.scr !== 'play' || !rp || !(s || serv || rec)) { if (!g.hidden) g.hidden = true; return; } g.hidden = false; // caché pour de bon, et déplacé sur son propre calque : sinon Safari laisse des morceaux de cercle derrière lui
  const p = project(rp.x, rp.y, rp.z, G.aspect), w = app.clientWidth; let q = serv ? (now / 1300) % 1 : Math.max(0, Math.min(1, 1 - kf)), dx = 0, dy = OFF + .05; const e = serv ? Math.max(0, (q - .3) / .5) : Math.max(0, (q - .82) / .18), m = Math.min(1, e); if (!s || (s.key !== 'block' && s.key !== 'mur')) { const L = s && s.cal === 'f' ? 1.5 : s && (s.cal === 'd' || s.key === 'drop') ? .5 : 1; dy += (.13 - m * .42) * L * (s && (s.key === 'chop' || s.key === 'drop') ? -1 : 1); if (serv && q < .3) dx = .13 * Math.sin(q / .3 * Math.PI * 2); if (s && s.key === 'side') dx = (m - .3) * .26 * (G.ok % 2 ? -1 : 1); if (s && s.dir) dx = (m - .3) * .34 * s.dir; } g.style.transform = `translate3d(${((.5 + (p.x + dx - .5) / GAIN) * w).toFixed(1)}px,${((p.y + dy) * w).toFixed(1)}px,0)`; g.style.opacity = serv ? (q > .85 ? 0 : .9) : .85;
}
// crochets de test
window.__jeu = { G, sv, cam, trail, tP, E: () => E, etat() { const w = G.wait, a = app.getBoundingClientRect(), P = p => { const q = project(p.x, p.y, p.z, G.aspect); return { x: Math.round(a.left + q.x * a.width), y: Math.round(a.top + q.y * a.width) }; }; return { ecran: E.scr, phase: G.state, mode: G.mode, adversaire: G.cfg.name, score: G.score, echange: G.rally, balle: P(G.ball), cible: w ? { ...P(w.p), dansMs: Math.round((w.tc - G.t) / (G.cfg.gs * G.allure() * G.rate()) * 1000), haute: !!w.high, coupee: G.spinIn.t < -.3 } : null, adversaireX: +G.opp.x.toFixed(2), qualite: qual, imageMs: Math.round(fpsA) }; }, step, R, S, cam };
sndUI(); rondUI(); home(); if (P2P && codeOf()) duoOpen(); addEventListener('hashchange', () => { if (P2P && codeOf() && !duo.playing) duoOpen(); }); requestAnimationFrame(frame); window.__pret && window.__pret(); ouvreHabillage().then(ouvreTournoi);
if (new URLSearchParams(location.search).get('debug') === 'determinism') import('./debug.js').then(d => d.affiche());
