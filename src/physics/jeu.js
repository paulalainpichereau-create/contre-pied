import { clamp, lerp, hasard } from './outils.js';
import { TB, CAM, CFG, gearSum, ZONE, SERVICE, ARC } from './constants.js';
import { project } from './projection.js';
import { simulate, flight, solve, solveServe, firstZ } from './trajectoire.js';
import { mediane, reglage, atelier, normal, plat, typeDe, vise, COIN } from './geste.js';
import { OPPS, GOLD } from '../ai/adversaires.js';
import { TUTO, ATELIERS } from '../ai/entrainement.js';
import { CERVEAU } from '../ai/cerveau.js';
// ===== MOTEUR DE MATCH =====
// où la balle rencontre la raquette, en rayons de palette (1 = le bord). Un geste traverse la balle : on garde le point de passage le plus proche
export function impact(o, pose) { let x = o.dx || 0, y = -(o.dy || 0); const g = o.g; if (!pose && g.s > .1) { const k = (x * g.x + y * g.y) / (g.s * g.s); x -= k * g.x; y -= k * g.y; } return { x: x / CFG.rPal, y: y / CFG.rPal }; }
export class Game {
  constructor(o = {}) {
    this.fixe = o.rnd || null; this.semer(1); this.gear = gearSum(); this.srv = null; this.emit = o.emit || (() => { }); this.aspect = 2.16;
    this.r = { x: .5, y: 1.35, px: .5, py: 1.35, down: false }; this.tr = []; this.state = 'idle'; this.opp = { x: 0, z: -1.85 }; this.ball = { x: 0, y: -5, z: 0 }; this.now = 0; this.t = 0; this.cfg = OPPS[0];
  }
  semer(graine) { this.graine = graine >>> 0; this.rnd = this.fixe || hasard(this.graine); this.acc = 0; this.vit = 0; } // à appeler avant chaque match : même graine et mêmes gestes, même match
  g() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) / 1.5; }
  start(i, first, tier) {
    this.mode = 'match'; this.tier = tier | 0; const c0 = OPPS[i]; const k = Math.min(5, this.tier); const cb = this.tier ? { ...c0, ...GOLD[c0.id].set } : c0; this.cfg = this.tier ? { ...cb, gs: cb.gs + .01 + .02 * k + (cb.gsx || 0), read: Math.min(1, c0.read + .15 * k), speed: cb.speed + .06 * k, pow: Math.min(1, cb.pow + .05 * k), pun: cb.pun + .05 * k, tol: c0.tol - .02 * k, err: c0.err * .85 } : { ...c0 }; this.cfg.gs *= ARC; this.oi = i; this.score = [0, 0]; this.first = first ?? 0;
    this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.opp.x = 0; this.opp.z = this.cfg.bz; this.hist = []; this.lastSp = null; this.guess = null; this.nextPoint();
  }
  // l'écart entre le moment idéal et le moment où cette main frappe, pour ce type de balle
  retard(w) { const c = this.cal; if (!c) return 0; if (!w.ty) w.ty = typeDe(project(w.p.x, w.p.y, w.p.z, this.aspect).x, this.main); return ((w.high && c.sm ? c.sm.ms : c[w.ty] ? c[w.ty].ms : c.ms) || 0) / 1000; }
  startTuto(id = null) { this.mode = 'tuto'; this.atelier = id; const m = this.main === 'g' ? -1 : 1; this.cours = id ? ATELIERS[id].pas.map(s => ({ ...s, x: s.x.map(x => s.coup ? x * s.coup * m : x) })) : TUTO; this.essais = []; this.avant = id ? this.cal : null; this.cfg = { ...OPPS[0], id: 'robot', name: 'Le lance-balles', gs: .62 * ARC, tol: 1.1 }; this.try = 0; this.opp.x = 0; this.opp.z = -1.85; this.score = [0, 0]; this.step = 0; this.ok = 0; this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.cal = null; this.ratees = 0; this.mes = { n: [], f: [], c: [], d: [], a: [], tau: [] }; this.emit('tuto', { step: 0, ok: 0 }); this.nextPoint(); }
  server() { const n = this.score[0] + this.score[1], d = Math.min(...this.score) >= CFG.target - 1; return (this.first + (d ? n : n >> 1)) % 2; }
  nextPoint() { this.subis = 0;
    this.guess = null; this.blk = 0; this.dc = 0; this.rally = 0; this.path = null; this.plan = null; this.trail0 = 0; this.wait = null; this.pend = null; this.buf = null; { const q = this.mode === 'match' && this.hist ? this.predict() : null; this.oppGoal = { x: q && q.habit ? q.x * .35 * q.k * this.cfg.read : 0, z: this.cfg.bz }; }
    if (this.mode === 'tuto') { this.state = 'oppserve'; this.t = 0; this.tServe = 1.1; this.oppGoal = null; this.ball = this.handBall(); this.emit('toss', { t: this.tServe }); return; }
    const s = this.server(); this.emit('serve', { who: s });
    if (s === 0) { this.state = 'myserve'; this.t = 0; this.ball = { x: this.sx ?? .12, y: 1.02, z: 1.55 }; }
    else { this.state = 'oppserve'; this.t = 0; this.tServe = 1.35; this.ball = this.handBall(); this.emit('toss', { t: this.tServe }); }
  }
  handBall() { return this.mode === 'tuto' ? { x: 0, y: 1.05, z: -1.45 } : { x: this.opp.x + .1, y: 1.05, z: this.opp.z + .38 }; }
  // --- raquette : le doigt ---
  input(x, y, ms, down = true) { const r = this.r; if (down && !r.down) { this.tr.length = 0; r.x = r.px = x; r.y = r.py = y; } if (!down) { r.down = false; r.up = this.now; return; } r.down = true; r.x = x; r.y = y; this.tr.push([ms, x, y]); if (this.tr.length > 40) this.tr.shift(); }
  doux() { return .45 * clamp(this.cal && this.cal.d ? this.cal.d / 1.4 : 1, .5, 1); } // sous cette vitesse, la raquette est posée
  gesture(ms, win = 75) { // vitesse récente, largeurs/s, y vers le haut
    const a = this.tr; let l = a.length - 1; if (l < 1 || ms - a[l][0] > 70 + (this.fdt || 20) * 1.5) return { x: 0, y: 0, s: 0 };
    let i = l; while (i > 0 && a[l][0] - a[i - 1][0] <= win) i--; if (i === l) i = l - 1; const dt = Math.max(a[l][0] - a[i][0], 12) / 1000;
    const x = (a[l][1] - a[i][1]) / dt, y = -(a[l][2] - a[i][2]) / dt; return { x, y, s: Math.hypot(x, y) };
  }
  demiTour(p, ms) { // le doigt a couru vers la balle puis est reparti dans l'autre sens : c'est ce second geste qui vise
    const v = p.vers && p.vers.s > CFG.swipe ? p.vers : p.g, sx = Math.sign(v.x); if (!sx || Math.abs(v.x) < .3) return;
    const a = this.tr, l = a.length - 1; let i = l, top = l; while (i > 0 && ms - a[i - 1][0] < 330) { i--; if ((a[i][1] - a[top][1]) * sx > 0) top = i; }
    if ((a[top][1] - a[i][1]) * sx < .15 || (a[top][1] - a[l][1]) * sx < .015) return;
    const k = { x: -v.x * .8, y: v.y, s: Math.hypot(v.x * .8, v.y) }; if (v === p.vers) p.vers = k; else p.g = k;
  }
  // raquette posée, sans forcer : la balle repart toujours moins vite vers l'avant qu'elle n'est arrivée. T, d : durée et profondeur voulues
  amorti(b, tx, d, T, sp, clear, e, rate, prof = 0) {
    const a = this.path.at(Math.max(0, this.t - .012)), z = this.path.at(this.t), vin = Math.max(.3, (z.z - a.z) / .012 * (this.mode === 'duel' ? this.inK || 1 : 1)), lim = vin * .93; let v = null;
    for (let i = 0; i <= 16; i++) { const k = i / 16; v = solve(b, tx, -lerp(d, Math.min(d, clamp(.3 + prof, .18, .62)), k), lerp(T, Math.max(T, .95), k), sp, lerp(clear, Math.min(clear, .05), k)); if (-v.z <= vin * e || (i >= 9 && -v.z <= lim)) break; } // d'abord bien amortie ; sinon juste sous la vitesse d'arrivée
    this.mou = false; if (-v.z > lim) { this.mou = true; const q = lim / -v.z; v = { x: v.x * q, y: v.y, z: v.z * q }; } // balle presque morte : sans pousser, elle ne repasse pas
    if (rate) v.y *= .45; // trop de blocs de suite : elle finit dans le filet
    return v;
  }
  arret(p, ms) { // le doigt a glissé jusqu'à la balle et s'y est arrêté : la raquette est posée, ce n'est pas une frappe de côté. Une diagonale, elle, reste une frappe
    if (!p.g || !plat(p.g)) return; const a = this.tr, l = a.length - 1; if (l < 2) return; let i = l; while (i > 0 && ms - a[i][0] < 30) i--;
    const d = Math.max(.008, (a[l][0] - a[i][0]) / 1000), v = Math.abs(a[l][1] - a[i][1]) / d, au = (a[l][1] - p.bx) * Math.sign(p.g.x); if (v < .6 && au < .075) { p.cote = false; p.vers = null; p.pose = true; }
  }
  allure() { const r = this.rally; return 1 + Math.min(.16, r * .012) + (this.mode === 'match' ? clamp((r - 12) * .02, 0, .5) : 0); } // après 12 frappes, l'échange s'emballe
  held() { return this.r.down || this.now - (this.r.up || -1e9) < 130; } // un geste lâché compte encore un instant
  decale(t, o) { return o; }
  vue() { // position affichée : le reste de temps entre deux pas est rendu en suivant la trajectoire déjà calculée, sans toucher à la simulation
    const t = this.t + (this.acc || 0) * (this.vit || 0); if (!this.path || this.pend || (this.state !== 'rally' && this.state !== 'point')) return { t: this.t, b: this.ball };
    const r = this.state === 'rally', p = this.path.at(this.t), q = this.path.at(t); if (r) { this.decale(this.t, p); this.decale(t, q); } return { t, b: { x: this.ball.x + q.x - p.x, y: this.ball.y + q.y - p.y, z: this.ball.z + q.z - p.z } }; }
  avance(dt, ms) { // pas de temps fixe (120 Hz) : le jeu se comporte pareil sur un écran à 60, 90 ou 120 images par seconde
    const H = 1 / 120; this.acc = Math.min(.1, (this.acc || 0) + dt); const n = Math.floor(this.acc / H + 1e-6); if (!n) return; this.acc -= n * H; const r = this.r, x0 = r.px, y0 = r.py, x1 = r.x, y1 = r.y;
    for (let i = 0; i < n; i++) { r.px = lerp(x0, x1, i / n); r.py = lerp(y0, y1, i / n); r.x = lerp(x0, x1, (i + 1) / n); r.y = lerp(y0, y1, (i + 1) / n); this.update(H, ms - (n - 1 - i) * H * 1000); }
    r.x = x1; r.y = y1;
  }
  update(dt, ms) {
    this.fdt = Math.min(200, ms - this.now); this.now = ms; const r = this.r;
    if (this.state === 'idle' || this.state === 'over') { r.px = r.x; r.py = r.y; return; }
    if (this.pend) { // hitstop : on lit le geste
      const g = this.gesture(ms), p = this.pend; if (!p.serve && !p.cote && plat(g) && g.s > CFG.swipe * 1.4 && (r.x - p.bx) * Math.sign(g.x) > .10) { p.cote = true; p.g = g; this.loin = false; } if (p.cote && g.x * p.g.x < 0 && g.s > CFG.swipe * 1.4) p.g = g; if (g.s > CFG.swipe && p.g.s < CFG.swipe * .75 && !p.serve) p.tau = (p.tau0 ??= p.tau) + (ms - p.ms) / 1000 * this.cfg.gs + .03; if ((g.s > p.g.s && !(plat(g) && !plat(p.g))) || (g.y > CFG.swipe && p.g.y < 0) || (!p.serve && plat(p.g) && !plat(g) && (g.s > CFG.swipe * .75 || (g.s > .45 && g.y < -.75 * g.s)))) p.g = g;
      if (p.g.y < -CFG.bas * p.g.s && p.g.s > CFG.swipe * .75 && !p.serve) { const b = this.ball, f = 1 - Math.exp(-dt * 26); if (b.z > 1.5) b.z += (1.5 - b.z) * f; if (b.y < .90) b.y += (.90 - b.y) * f; }
      r.px = r.x; r.py = r.y; this.moveOpp(dt * .3);
      if (ms - p.ms >= (p.g.y < -CFG.bas * p.g.s && p.g.s > this.doux() * 1.6 && !p.serve ? 85 : CFG.hitstop)) { this.pend = null; if (p.serve) this.fireServe(p.g); else { this.demiTour(p, ms); this.arret(p, ms); this.firePlayer(p); } } return;
    }
    let sc = this.cfg.gs * this.allure(); sc *= this.rate(); this.vit = sc; const n = Math.max(1, Math.ceil(dt / .009));
    for (let i = 0; i < n; i++) {
      this.t += dt * sc / n; const k0 = i / n, k1 = (i + 1) / n;
      const ax = lerp(r.px, r.x, k0), ay = lerp(r.py, r.y, k0), bx = lerp(r.px, r.x, k1), by = lerp(r.py, r.y, k1);
      this.tick(dt * sc / n, ax, ay, bx, by, ms); if (this.pend || this.state === 'over') break;
    }
    r.px = r.x; r.py = r.y; this.moveOpp(dt * sc);
  }
  rate() { return 1; }
  segDist(ax, ay, bx, by, p) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, k = L ? clamp(((p.x - ax) * dx + (p.y - ay) * dy) / L, 0, 1) : 0; return Math.hypot(p.x - ax - dx * k, p.y - ay - dy * k); }
  wideK(x) { return clamp((Math.abs(x - .5) - .16) / .2, 0, 1); } // 0 au centre, 1 près des bords
  fromAbove(ms, y, win = 170, gap = .11) { const a = this.tr; let top = 9; for (let i = a.length - 1; i >= 0 && ms - a[i][0] < win; i--) top = Math.min(top, a[i][2]); return top < y - gap; }
  tick(dt, ax, ay, bx, by, ms) {
    if (this.state === 'myserve') {
      // la balle suit le doigt à gauche et à droite le long de la table ; un geste vif la sert de là où elle est
      const b = this.ball; b.y = 1.02 + Math.sin(this.t * 3) * .012; const p = project(b.x, b.y, b.z, this.aspect), g = this.gesture(ms), ou = x => clamp((x - .5) * 2 * CAM.K * p.d, -SERVICE, SERVICE);
      if (this.srv && g.y < -.2 * g.s) return; // élan vers le bas : on attend la vraie frappe
      if (this.held() && this.t > .25 && g.s > .8 && Math.abs(g.y) > .35 * g.s && Math.min(ay, by) < p.y + CFG.hitR && Math.max(ay, by) > p.y - CFG.hitR) { if (Math.abs(ou(bx) - b.x) > .3) b.x = ou(bx); this.sx = b.x; this.pend = { ms, g, serve: true }; this.emit('contact', { serve: true }); return; }
      if (this.held() && (g.s < .8 || Math.abs(g.y) <= .35 * g.s)) { b.x += (ou(bx) - b.x) * (1 - Math.exp(-dt * 16)); this.sx = b.x; } return;
    }
    if (this.state === 'oppserve') { if (this.t < this.tServe) { if (this.mode === 'tuto') { this.ball = this.handBall(); return; } const h = this.handBall(), k = clamp((this.t - this.tServe + .62) / .62, 0, 1); this.ball = { x: h.x - .22 * k, y: h.y + 4 * .42 * k * (1 - k), z: h.z + .1 * k }; } else this.oppServe(); return; }
    if (!this.path) return;
    this.path.at(this.t, this.ball); const pa = this.path;
    while (this.ei < pa.ev.length && pa.ev[this.ei].t <= this.t) this.emit('ev', { ...pa.ev[this.ei++], live: this.state === 'rally' });
    if (this.state === 'point') { if (this.t > this.tNext) this.afterPoint(); return; }
    if (this.fault && this.t >= this.fault.t) return this.endPoint(this.fault.mine || this.by === 0 ? 1 : 0, this.fault.why);
    if (this.by === 0) { const p = this.plan; if (p && this.t >= p.tc) { if (p.kind === 'hit') return this.fireOpp(p); if (this.t >= p.tEnd) return this.endPoint(0, p.kind === 'whiff' ? 'whiff' : 'winner'); } return; }
    // à moi de jouer
    const w = this.wait; if (!w) return; const tau = this.t - w.tc - this.retard(w) * this.cfg.gs, tol = this.cfg.tol;
    if (this.t < w.tb + .01) return; // pas de volée
    const p = project(this.ball.x, this.ball.y, this.ball.z, this.aspect); p.x = clamp(p.x, .05, .95); p.y = Math.min(p.y, this.aspect - .2); // sortie de l'écran, elle se joue au bord
    const pi = project(w.p.x, w.p.y, w.p.z, this.aspect);
    const d = this.segDist(ax, ay, bx, by, p), di = this.segDist(ax, ay, bx, by, pi), g = this.gesture(ms), near = tau > (g.s > CFG.swipe ? CFG.late : .05) ? d : Math.min(d, di), wide = this.wideK(p.x), R = CFG.hitR * Math.max(.88, tol) * (1 + CFG.bord * wide), T = CFG.touche * (1 + .2 * wide); // passé le bon moment, seule compte la balle là où elle est, plus là où elle est passée
    if (tau > CFG.passe) { this.ecart = Math.abs(p.x - this.r.x); this.wait = null; this.fault = { mine: true, t: Math.max(this.t, w.tEnd), why: this.r.down ? 'missed' : 'nofinger' }; return; } // la balle est passée derrière moi : même si elle recroise la raquette à l'écran, c'est manqué
    const P = CFG.pose; // raquette posée : elle touche si la balle est sur la raquette dessinée, pas à côté
    const through = g.s > .1 ? ((bx - p.x) * g.x - (by - p.y) * g.y) / g.s : 0;
    const cote0 = plat(g) && g.s > CFG.swipe * 1.4 && through > .07, cote = cote0 && tau >= 0; // geste à plat qui traverse la balle : une vraie frappe de côté (celui qui court s'arrête dessus)
    if (this.bc && (g.x * this.bc.g.x < 0 && g.s > .9 || ms - this.bc.vu > CFG.croise)) this.bc = null; // le doigt repart dans l'autre sens : c'était l'élan
    if (cote0 && !w.high && this.held() && near < R && tau < 0) { if (!this.bc || g.s > this.bc.g.s) this.bc = { ms, g }; this.bc.vu = ms; }
    if (this.bc && tau >= 0) return this.contact(tau, this.bc.g, p.x + (bx - p.x) * .4, p.y + (by - p.y) * .4, p, ms, true);
    if (w.high && !this.pend) { // balle haute : un geste parti un peu tôt attend que la balle monte, puis smashe
      if (this.held() && near < R * 1.15 && (g.y > .5 * g.s || cote0) && g.s > CFG.swipe && tau < 0 && this.ball.y < 1.1 && (!this.elan || g.s > this.elan.g.s)) this.elan = { ms, g };
      if (this.elan && (ms - this.elan.ms > 450 || (g.y < -.5 * g.s && g.s > 1.2) || (plat(this.elan.g) && g.x * this.elan.g.x < 0 && g.s > .9))) this.elan = null;
      if (this.elan) { if (this.ball.y >= 1.07 || tau >= 0) return this.contact(Math.max(-.04, Math.min(.04, tau)), this.elan.g, p.x + (bx - p.x) * .5, p.y + (by - p.y) * .5, p, ms, plat(this.elan.g)); return; }
    }
    const coupe = g.y < -CFG.bas * g.s && g.s > CFG.swipe * 1.6 && this.fromAbove(ms, p.y, 220, .03); // le doigt descend vite à travers la balle : il coupe, même parti tout près d'elle
    if (coupe && this.held() && near < R && through > .02 && d < CFG.portee) { if (tau >= -.11) return this.contact(tau - through / g.s * this.cfg.gs, g, bx, by, p, ms, false); this.hache = { ms, g, w }; }
    if (this.hache && (this.hache.w !== w || ms - this.hache.ms > 120 || g.y > .5)) this.hache = null;
    if (this.hache && tau >= -.11) { const o = this.hache; this.hache = null; return this.contact(-.11, o.g, bx, by, p, ms); } // coupée un peu trop tôt : elle part, mais haute
    if (this.held() && near < R && g.s > (tau < -.05 ? 1.7 : CFG.swipe) && through > .025 && d < CFG.portee && (!plat(g) || cote) && !(g.y < -CFG.bas * g.s && (tau < -.05 || !this.fromAbove(ms, p.y))) && !coupe) {
      if (tau < -.07 && d < R * .7 && g.y > 0 && !w.high) return this.contact(tau, g, bx, by, p, ms, cote); // prise tôt, juste après le rebond : la raquette est sur la balle, elle la joue
      if (tau >= -.07) return this.contact(tau - through / g.s * this.cfg.gs, g, bx, by, p, ms, cote); this.buf = { ms, g }; // trop tôt pour frapper : c'est peut-être l'élan
    }
    if (this.buf && (ms - this.buf.ms > 420 || (near < R * .5 && g.s < .6) || (g.y < -CFG.bas * g.s && g.s > .4))) this.buf = null; // le doigt s'est posé sur la balle : il bloque
    if (this.buf && tau >= .05) return this.contact(-.1, this.buf.g, bx, by, p, ms); // il n'a rien refait : frappe trop tôt
    if (this.held() && tau >= 0 && g.s > this.doux() && g.y < -.75 * g.s && d < Math.min(R * .8, T * 1.15) && this.fromAbove(ms, p.y, 300, .06)) return this.contact(tau, g, bx, by, p, ms); // descente douce : amortie
    if (this.held() && tau >= (g.s > .35 ? .07 : .045) && d < (tau < .12 ? Math.min(P, R * .5) : P)) return this.contact(tau, g, bx, by, p, ms);
    if (this.held() && tau > CFG.late && d < P) return this.contact(tau, g, bx, by, p, ms); // reprise loin derrière la table
    if (this.held() && tau < -.03 && !w.high && g.s < .25 && d < R * .45 && di > R * .8) return this.contact(tau, { x: 0, y: 0, s: 0 }, bx, by, p, ms); // raquette posée devant, dès le rebond
    const monte = g.s > CFG.swipe && !plat(g) && g.y > 0; // un vrai geste est en cours : on le laisse traverser la balle au lieu de le couper en bloc
    if (monte && tau >= .15 && this.held() && d < T) return this.contact(tau, g, bx, by, p, ms);
    if (this.held() && tau >= .06 && !monte && d < P && this.versBalle(ms, p)) { this.loin = true; this.contact(tau, { x: 0, y: 0, s: 0 }, bx, by, p, ms); this.pend.vers = g; return; } // tendu au maximum : la raquette touche quand même
    if ((this.fin === 'smash' && this.mode === 'match' && this.subis > 3 && tau > .06) || this.t > Math.max(w.tL, w.tc + CFG.late * Math.max(.92, tol)) || this.t > w.tMax) { this.ecart = Math.abs(p.x - this.r.x); this.wait = null; this.fault = { mine: true, t: Math.max(this.t, w.tEnd), why: this.r.down ? 'missed' : 'nofinger' }; }
  }
  versBalle(ms, p) { const a = this.tr, l = a.length - 1; let i = l; while (i > 0 && ms - a[i][0] < 220) i--; return l > 0 && Math.hypot(a[i][1] - p.x, a[i][2] - p.y) - Math.hypot(a[l][1] - p.x, a[l][2] - p.y) > .05; } // le doigt s'en rapproche vraiment
  contact(tau, g, rx, ry, p, ms, cote = false) { this.pend = { ms, g, tau, cote, bx: p.x, off: p.x - rx, w: this.wait, wide: this.wideK(p.x), dx: p.x - rx, dy: p.y - ry }; this.emit('contact', { x: this.ball.x, y: this.ball.y, z: this.ball.z }); }
  // l'adversaire apprend : joues-tu toujours au même endroit, ou toujours à l'opposé de lui ?
  launch(by, p, v, sp) {
    this.path = simulate(p, v, sp); this.t = 0; this.ei = 0; this.by = by; this.wait = null; this.plan = null; this.fault = null; this.buf = null; this.elan = null; this.bc = null; this.loin = false; this.spinIn = sp; this.state = 'rally';
    const d = by === 0 ? -1 : 1, serve = this.isServe, ev = this.path.ev.filter(e => e.type !== 'cord'); let i = 0;
    if (serve) { if (!(ev[0] && ev[0].type === 'table' && ev[0].side === -d)) { this.fault = { t: ev[0] ? ev[0].t : 1, why: 'serve' }; return null; } i = 1; }
    const e = ev[i], net = this.path.ev.some(x => x.type === 'net');
    if (!e || e.type !== 'table' || e.side !== d) { const at = net ? this.path.ev.find(x => x.type === 'net').t + .1 : e ? e.t : 1; this.fault = { t: at, why: net ? 'net' : e && e.type === 'table' ? 'short' : Math.abs(e ? e.x : 0) > TB.W && Math.abs(e.z) < TB.L + .1 ? 'wide' : 'long' }; return null; }
    const e2 = ev[i + 1], tEnd = e2 ? e2.t : 2.5; let tc = firstZ(this.path, by === 0 ? Math.max(1.62, -this.cfg.bz - .25) : CFG.zc, d, e.t);
    if (tc > tEnd - .1) { let y = -1; for (let t = e.t; t < tEnd; t += .02) { const q = this.path.at(t); if (q.y > y) { y = q.y; tc = t; } } tc = Math.min(tc + .06, tEnd - .06); }
    let tL = tc + .1; if (by === 1) for (let t = tc; t < tEnd - .02; t += .02) { const q = this.path.at(t); if (q.y < .34 || q.z > 2.9) break; tL = t; } // tant que la balle est en l'air, elle est jouable
    return { tb: e.t, tc, tEnd, tMax: tEnd - .02, tL, p: this.path.at(tc) };
  }
  // --- mes coups ---
  fireServe(g) {
    g = normal(g, this.cal);
    const s = clamp((g.s - .8) / 3.4, 0, 1), a = Math.atan2(g.x, Math.abs(g.y) + 1e-6), up = g.y > 0, R = this.srv || {}, e = up ? R.e || 'libre' : 'coupe', court = up ? !!R.court : true, fx = Math.max(.4, 1 + CFG.gearFx * this.gear.e); // effet et longueur choisis avant de servir ; le geste donne la direction et la force. Vers le bas : coupé court
    const sp = e === 'coupe' ? { t: -(.42 + .2 * s) * fx, s: 0 } : e === 'gauche' || e === 'droite' ? { t: .15, s: (e === 'gauche' ? -1 : 1) * (.95 + .2 * s) * fx } : e === 'lift' ? { t: (.55 + .35 * s) * fx, s: 0 } : { t: .15 + .5 * s, s: clamp(g.x / 7, -.35, .35) };
    sp.t = clamp(sp.t, -1.1, 1.3); sp.s = clamp(sp.s, -2, 2); // le premier rebond mange plus de la moitié de l'effet latéral
    this.isServe = true; const tx = clamp(this.ball.x * .8 + Math.sin(a) * 1.05 + this.g() * .04, -.6, .6), p = { ...this.ball }, v = solveServe(p, tx, court ? (sp.t < -.4 ? -.62 : -.5) : -1.05, (court ? lerp(3.3, 4.2, s) : lerp(4.0, 5.8, s)) + (sp.t < -.4 ? (court ? .5 : 1.5) * -sp.t : 0), sp);
    this.planOpp(this.launch(0, p, v, sp), .2 + s * (court ? .1 : .3), this.mode === 'duel' ? sp : { t: sp.t * .8, s: sp.s * .5 }, null); this.isServe = false; this.rally = 1; this.stats.hits++; this.emit('hit', { by: 0, p: s, sp, q: 'service', pos: p });
  }
  firePlayer(o) {
    const L = this.mode === 'tuto' && this.cours[this.step], brut = o.g, type = o.w ? typeDe(project(o.w.p.x, o.w.p.y, o.w.p.z, this.aspect).x, this.main) : 'cd', sens = L && L.cal && (L.key === 'chop' ? brut.y < -CFG.bas * brut.s : brut.y > 0) && brut.s > .3, g = sens ? { x: brut.x * L.vise / brut.s, y: brut.y * L.vise / brut.s, s: L.vise } : normal(brut, this.cal, type);
    const tau0 = o.tau, tau = tau0 < -.05 ? Math.max(-.1, -.05 + (tau0 + .05) * .3) : tau0, w = o.w, haute = !!(o.w && o.w.high), derriere = tau0 > CFG.late, inc = { t: Math.max(-1, this.spinIn.t), s: this.spinIn.s }, b = { ...this.ball }, A = Math.abs(tau), { v: gv, c: gc, e: ge, t: gt } = this.gear, qt = 1.05 * this.cfg.tol * (this.mode === 'duel' ? 1 + .3 * this.heat() : 1) * (1 + (gc > 0 ? .06 : .075) * gc), side = g.s > .1 ? Math.abs(o.dx * -g.y - o.dy * g.x) / g.s / (1 + .3 * (o.wide || 0)) : 0, edge = g.s >= CFG.swipe * .75 && side > .062 * qt, q = (plat(g) && !o.cote) || g.s < CFG.swipe * .75 ? (A < .11 ? 1 : 0) : A < .025 * qt && side < .042 * qt ? 2 : A < .062 * qt * (g.y < -CFG.bas * g.s ? 1.5 * (1 + .12 * gt) : 1) ? 1 : 0;
    const rush = (this.inP || 0) > .62; let soft = false, drop = false, popped = false, p, sp, tx, d, T, clear = .05, kind, aim = null, kill = false, soin = 0, sauve = false, prof = 0; const s = g.s, fx = Math.max(.3, 1 + CFG.gearFx * ge); // la raquette multiplie l'effet de tous les coups
    const loin = this.loin && !(s > CFG.swipe * 1.2 && g.y > 0 && !plat(g)); this.loin = false; // tendu au maximum, mais un vrai geste part quand même : c'est une frappe
    const course = (plat(g) && !o.cote) || !!o.pose;
    if (loin || course || (s < CFG.swipe * .75 && !(s > .45 && g.y < -.75 * s))) { kind = 'block'; p = .12; sp = { t: clamp(.15 + inc.t * -.15, -.2, .3), s: 0 }; tx = clamp(o.off * 2.4, -.35, .35) + this.g() * .12; d = .86; T = .44; clear = .04; prof = clamp(.6 * o.dy + .3 * ((this.inP || 0) - .5) + .3 * clamp((s - .6) / 3, 0, 1) - .15 * clamp(tau, -.2, .2) / .1, -.2, .3); d += .5 * prof; const vg = o.vers || (course && s > CFG.swipe * 1.4 ? g : null); if (vg && vg.s > CFG.swipe && Math.abs(vg.x) > .4 * vg.s) tx = vg.x / vg.s * .42 + this.g() * .06; if (loin) { soft = true; clear = .22; T = .56; } }
    else {
      p = clamp((s - CFG.swipe * .75) / 3.2, 0, 1); prof = clamp(CFG.fond[0] + CFG.fond[1] * (s - .6) / 3.1 - 1.1 * tau + .5 * o.dy + .2 * ((this.inP || 0) - .5) + .5 * (b.y - .95), CFG.fond[2], CFG.fond[3]); tx = vise(g, this.cal); aim = course ? null : tx; // un geste à plat court après la balle, il ne vise pas
     
      if (g.y < -CFG.bas * s) { // vers le bas : geste doux = amortie, geste appuyé = balle coupée longue
        kind = 'chop'; drop = s < CFG.dropS;
        if (drop) { // la qualité vient du toucher et de la balle reçue, jamais du hasard
          const late = clamp((A - .045) / (.085 * qt * (1 + .12 * gt)), 0, 1), fast = clamp(((this.inP || 0) - .4) / .5, 0, 1) * (q === 2 ? .6 : .9); /* plus la balle arrive vite, plus il est dur de la poser court */
          soin = clamp(1 - .75 * late * late - .4 * clamp(side / (.09 * qt), 0, 1) - fast + .06 * gt, 0, 1); popped = soin < .3;
          const k = clamp((s - CFG.swipe) / (CFG.dropS - CFG.swipe), 0, 1); clear = lerp(.19, .012, Math.sqrt(soin)); d = lerp(.70, .30, soin) + .16 * k; T = lerp(.56, .47, soin);
          sp = { t: -.78, s: clamp(g.x / s, -1, 1) * .15 }; p = popped ? .08 : .15;
        } else { const k = clamp((s - CFG.dropS) / 2.2, 0, 1); popped = q === 0 || ((this.inP || 0) > .62 && q < 2); sp = { t: -(CFG.coupe[0] + CFG.coupe[1] * k), s: clamp(g.x / s, -1, 1) * .22 }; T = .54 - .05 * k; d = lerp(.80, 1.08, k) + .6 * prof; clear = popped ? .16 : .04; p = popped ? .08 : .2 + .13 * k; } }
      else { kind = 'drive'; this.dc = 0; const up = clamp((g.y + .55 * Math.abs(g.x)) / s, 0, 1); // une frappe croisée est liftée elle aussi : elle garde sa vitesse au rebond
        sp = { t: CFG.lift[0] + up * (CFG.lift[1] + CFG.lift[2] * p), s: clamp(g.x / s, -1, 1) * (CFG.lat[0] + CFG.lat[1] * p) }; soft = (!q && !(haute && A < .11)) || (rush && q === 1 && A > .045); if (edge) { p *= .8; tx += (Math.sign(o.dx) || 1) * .07; } if (soft) { p *= .45; clear = .15; } if (rush) { const k = q === 2 ? .8 : .5; tx *= q === 2 ? .95 : .8; p = Math.min(p, k * .75); } T = lerp(CFG.vol[0], CFG.vol[1], p); d = 1 + (q === 2 ? Math.max(prof, -.38) : prof); }
    }
    if (this.fin && this.mode === 'match' && (q < 2 || this.finCause === 'contre') && kind !== 'chop' && !haute) { soft = true; clear = Math.max(clear, .2); p = Math.min(p, .2); T = Math.max(T, .52); tx *= .8; sauve = this.finCause || 'smash'; } // coup gagnant rattrapé : la balle revient, mais molle
    if (derriere) { soft = true; if (kind === 'chop') { drop = false; popped = true; } clear = Math.max(clear, .24); p = Math.min(p, .15); T = .66; d = .85 + clamp(prof + .1, -.18, .18); tx *= .7; sp = { t: .15, s: 0 }; sauve = this.finCause || 'smash'; } // reprise de loin : une chandelle, l'adversaire peut attaquer
    this.subis = sauve ? (this.subis || 0) + ((sauve === 'contre' && this.cfg.contre >= .9) || (sauve === 'attaque' && this.cfg.mont > 1) ? 2 : 1) : 0; // coups sauvés de suite : au quatrième, le smash est imparable
    const high = b.y >= (haute ? .98 : 1.07), smash = kind === 'drive' && high && !derriere && p > (haute ? .3 : .42);
    if (smash) { if (haute) { p = Math.max(p, .6); T = Math.min(T, lerp(CFG.vol[0], CFG.vol[1], p)); } T *= .66; sp.t = .5; }
    if (sauve && this.subis > 4 && this.rnd() < .25 * (this.subis - 4)) this.lache = true; // on ne défend pas indéfiniment
    const net = q === 2 && kind === 'drive' && !soft && p > .3; if (net) { T *= CFG.netT; p = Math.min(1, p + .1); } // une frappe parfaite prend l'adversaire de vitesse
    if (this.fin && this.mode === 'match' && q === 0 && this.rnd() < .5) kill = true; // sauvée de justesse : la balle revient haute
    let whyTip = null, rate = false; // le tir suit le geste : la même frappe donne la même balle. Une faute vient d'un geste précis, jamais d'un tirage : fort et hors du bon moment (longue), à plat et hors du bon moment sur une balle coupée (filet)
    const fort = clamp((s - CFG.swipe * .75) / 3.2, 0, 1); if (this.lache) { this.lache = false; if (kind === 'block') rate = true; else d += .6; whyTip = 'flood'; }
    {
      const ecart = clamp((Math.abs(tau0) - .06) / .08, 0, 1), wild = kind === 'drive' && !q && fort > .6 && !haute ? (fort - .6) * (.6 + 1.5 * ecart) + Math.max(0, -prof) : 0; d += wild; if (kind === 'drive' && !q && !course && !derriere) tx += Math.sign(tau) * (b.x < 0 ? -1 : 1) * CFG.derive * ecart * (.35 + .65 * fort); /* hors du bon moment, une frappe appuyée s'allonge un peu et file de côté : trop tôt elle croise, trop tard elle s'ouvre. La faute dépend du moment, pas du côté */ if (kind === 'drive') { T *= 1 - .042 * gv; if (!smash) sp.t = Math.min(1.8, sp.t * fx); sp.s = clamp(sp.s * (1 + (fx - 1) * .4), -1.5, 1.5); } else if (kind === 'chop') sp.t = Math.max(-1.4, sp.t * (drop ? 1 + .25 * (fx - 1) : fx)), sp.s *= fx; const st = this.cfg.strict * (1 - (gc > 0 ? .06 : .09) * gc + .04 * Math.max(0, gv)); tx += this.g() * (.012 + (2 - q) * .012) * st + tau * .35 * st + (kind === 'drive' || kind === 'block' ? inc.s * .03 * Math.max(0, ge) : 0); // un revêtement qui accroche prend aussi l'effet d'en face
      if (q) tx = clamp(tx, -COIN - .02, COIN + .02); // au bon moment, la balle reste dans la table
      const pmax = lerp(.46, 1.1, clamp((b.y - .86) / .30, 0, 1)) - Math.max(0, -inc.t - .3) * .2 + (q === 2 && this.mode === 'duel' && this.recuAm ? CFG.flick : 0), over = rush || (q === 2 && this.mode !== 'duel') ? 0 : Math.max(0, p - pmax);
      if (kind === 'drive' && !smash && p > pmax && !rush) { p = pmax; T = lerp(CFG.vol[0], CFG.vol[1], p); } if (kind === 'drive' && !derriere) T *= (b.z + d) / (b.z + 1); // la profondeur suit le geste : force, moment, hauteur de la balle, point de contact. Plus court ne veut pas dire plus lent d += (q ? 0 : Math.max(0, over - .1) * .5) + this.g() * .012 * st; if (over > .2) whyTip = 'overpower'; else if (wild) whyTip = 'force'; else if (!q) whyTip = tau < 0 ? 'early' : 'late';
      this.blk = sauve ? this.blk || 0 : kind === 'block' ? (this.blk || 0) + 1 : soft || (kind === 'drive' && p < .3) || popped ? (this.blk || 0) + .5 : 0; const lim = this.cfg.gs < .8 * ARC ? 6 : 2; if (this.blk >= lim && this.mode !== 'tuto') this.emit('passif', { bloc: kind === 'block' }); if (this.blk > lim && this.mode !== 'duel' && this.rnd() < (kind === 'block' ? .42 * (1 - .15 * gt) : .13) * (this.blk - lim)) { whyTip = kind === 'block' ? 'passive' : 'flood'; if (this.mode === 'match' && this.cfg.kill && this.rnd() < this.cfg.kill) kill = true; else if (kind === 'block') rate = true; else d += .55; } if (inc.t < -.3 && kind !== 'chop') { const lift = clamp(Math.max(0, g.y) / (inc.t < -.8 ? 3.4 : 2.5), 0, 1), def = Math.max(0, -inc.t * .8 * (1 + .25 * ge) - lift - (q ? .3 : .1)); if (def > .05) { whyTip = 'lift'; if (q) { clear = .02; T = Math.max(T, .5); } else clear = -.05 - def * .12; } else if (kind === 'drive') this.stats.lift++; }
    }
    if (this.faute) { rate = false; if (this.faute === 'net') clear = -.22; else d += .6; this.faute = null; } // un bot débordé de peu touche la balle, mais la met dehors
    if (kill) { d = .85; T = .66; clear = .34; tx *= .5; sp = { t: .1, s: 0 }; }
    let v = kind === 'block' ? this.amorti(b, clamp(tx, -.9, .9), d, T, sp, Math.max(clear, .02), Math.min(.92, CFG.rebond * (1 + .06 * gv - .04 * gt)), rate, prof) : solve(b, clamp(tx, -.9, .9), -d, T, sp, Math.max(clear, .02));
    if (clear < 0) { // la balle coupée retombe : trajectoire abaissée sous la bande
      const f = flight(b, v, sp), drop = (f.ny - (TB.H + TB.NET + clear)); v.y -= drop * Math.abs(v.z) / b.z; }
    if (rate && whyTip !== 'passive') whyTip = 'flood';
    if (kind === 'block' && this.mou && whyTip !== 'passive' && whyTip !== 'flood') whyTip = 'mou';
    this.tip = whyTip; this.rally++; this.stats.hits++; this.stats.rally = Math.max(this.stats.rally, this.rally); if (kind === 'chop' && !this.fault) this.stats.cut++; if (q === 2) this.stats.perfect++;
    this.last = { tx, drop, soft: kind === 'block' || (kind === 'chop' && popped) || (kind === 'drive' && p < .3 && clear > .1), kind, smash, high, q, net, aim, kill, soin, popped, sauve };
    this.planOpp(this.launch(0, b, v, sp), p + (smash ? .25 : 0) + (kind === 'drive' ? .05 * gv : 0), sp, inc);
    if (this.mode === 'tuto') this.tutoHit(kind, g, tx, brut, tau0, q, smash);
    this.emit('hit', { by: 0, geste: { brut, vu: g, inc, type, bh: b.y, tx, d, tip: whyTip, dx: o.dx, dy: o.dy }, imp: impact(o, kind === 'block'), p, sp, q, kind, smash, pos: b, tau, soft, edge, drop, popped, soin, loin, derriere, vite: (this.inP || 0) > .62 });
  }
  rates() { return (this.try || 0) - this.ok; }
  tutoHit(kind, g, tx, brut, tau, q, smash) {
    const s = this.cours[this.step]; if (!s) return; const M = this.mes; let trop = false, mou = false, z = null;
    let good = !this.fault && (s.key === 'mur' ? kind === 'block' : s.key === 'smash' ? smash : s.key === 'block' || (s.key === 'chop' || s.key === 'drop' ? kind === 'chop' : kind === 'drive' && (s.key !== 'side' || Math.abs(tx) > .25)));
    if (s.dir && tx * s.dir < .18) good = false; // le doigt descend en diagonale, du côté où la balle doit aller
    if (s.key === 'drop') { const e = this.path.ev.find(e => e.type === 'table'); z = e && e.side < 0 ? -e.z : null; trop = good && !(this.last.drop && z !== null && z <= ZONE); good = good && !trop; }
    if (s.cal === 'd' && good && M.c.length && brut.s > mediane(M.c) * Math.min(.95, .75 + .05 * this.rates())) { good = false; trop = true; }
    if (s.cal === 'f' && good && M.n.length && brut.s < mediane(M.n) * 1.25) { good = false; mou = true; } // « Fort ! » : nettement plus vite que ta frappe d'avant
    if (s.cal && (good || mou)) M[s.cal].push(s.cal === 'a' ? Math.atan2(Math.abs(brut.x), Math.abs(brut.y) + 1e-6) : brut.s); if (kind === 'drive' && !plat(brut) && Math.abs(tau) < .1) M.tau.push(tau); if (this.atelier) this.essais.push({ kind, drop: this.last.drop, smash, q, tau: tau / this.cfg.gs * 1000, ok: good, p: g.s });
    this.try = (this.try || 0) + 1; if (good) this.ok++; this.emit('tuto', { step: this.step, ok: this.ok, good, trop, mou, z });
    if (this.ok >= s.n || this.try >= Math.max(7, s.n + 4)) { if (this.ok < s.n) this.ratees = (this.ratees || 0) + 1; this.try = 0; this.step++; this.ok = 0; this.stepUp = true; const t = this.cours[this.step]; if (this.atelier) { if (!t) { this.cal = atelier(this.avant, this.atelier, M, this.cfg.gs); this.emit('regle', this.cal); } } else if (t && t.key === 'drop') { this.cal = reglage(M, this.cfg.gs); this.emit('regle', this.cal); } }
  }
  // --- l'adversaire : il décide dès ma frappe s'il peut y être ---
  endPoint(who, why) {
    this.state = 'point'; const L = this.last;
    if (this.mode === 'tuto') { this.tNext = this.t + .7; this.emit('point', { who, why, tuto: true, tip: this.tip }); return; }
    this.score[who]++; this.stats.points++; let label = why, tip = this.tip;
    if (who === 0) { if (why === 'winner' || why === 'whiff') { this.stats.win++; if (L && L.smash) this.stats.smash++; label = this.wrong ? 'wrong' : L && L.smash ? 'smash' : 'winner'; if (this.wrong && who === 0) this.stats.wrong++; } else label = 'oppfault'; }
    else { this.stats.faults[why] = (this.stats.faults[why] || 0) + 1; }
    this.tNext = this.t + 1.15; this.tip = null; this.emit('point', { who, why, label, tip, fin: who === 1 && (why === 'missed' || (tip === 'flood' && (this.finCause === 'contre' || this.finCause === 'attaque'))) ? (this.finCause === 'contre' || this.finCause === 'attaque' ? this.finCause : this.fin) : null, puis: this.fin === 'smash', side: this.finSide, alt: this.finAlt, rally: this.rally, score: [...this.score] });
  }
  afterPoint() {
    if (this.mode === 'tuto') { if (this.stepUp) { this.stepUp = false; if (this.step >= this.cours.length) { this.state = 'over'; this.emit('tutoend', { atelier: this.atelier, essais: this.essais, ratees: this.ratees }); return; } this.emit('tuto', { step: this.step, ok: 0 }); } this.last = null; this.nextPoint(); return; }
    const [a, b] = this.score; if ((Math.max(a, b) >= (this.cible || CFG.target) && Math.abs(a - b) >= 2) || (this.plafond && Math.max(a, b) >= this.plafond)) { this.state = 'over'; this.emit('end', { win: a > b, score: [a, b], stats: this.stats }); return; } this.nextPoint();
  }
  isMatchPoint() { const [a, b] = this.score || [0, 0], T = (this.cible || CFG.target) - 1; return a >= T && a > b ? 0 : b >= T && b > a ? 1 : -1; }
}
Object.assign(Game.prototype, CERVEAU);
