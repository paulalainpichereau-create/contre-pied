// comment un adversaire lit, se place et frappe
import { clamp, lerp } from '../physics/outils.js';
import { TB, CFG } from '../physics/constants.js';
import { project } from '../physics/projection.js';
import { simulate, flight, solve, solveServe, firstZ } from '../physics/trajectoire.js';
const FIN = .50; // un coup gagnant adverse laisse deux fois moins de temps
// ===== CERVEAU : comment un adversaire lit, se place et frappe. Ces méthodes s'ajoutent à Game =====
export const CERVEAU = {
  moveOpp(dt) { const o = this.opp, g = this.oppGoal; if (!g) return; const dx = g.x - o.x, dz = g.z - o.z, d = Math.hypot(dx, dz), s = Math.min(d, (g.s || this.cfg.speed * .75) * dt); if (d > 1e-4) { o.x += dx / d * s; o.z += dz / d * s; } },
  ton() { const [a, b] = this.score; return this.mode === 'match' ? Math.max(clamp((a - b - 1) / 3, 0, 1) * (this.cfg.mont || 0), a >= 8 && a >= b ? this.cfg.nerf || 0 : 0) : 0; }, // mené de plus d'un point, il hausse son niveau, et ça se voit : il court plus vite et rate moins. Le contre-pied reste la réponse
  dropRate() { const h = this.hist.slice(-5); if (h.length < 3) return 0; return clamp((h.filter(e => e.d).length / h.length - .35) * 1.4, 0, .75) * Math.max(.45, this.cfg.read); },
  predict() { // ce que tu vises (pas où la balle tombe), sur tes six derniers coups, d'un point à l'autre
    const h = this.hist.filter(e => e.a !== null).slice(-6), n = h.length, o = this.opp; if (n < 3) return null;
    const L = h.filter(e => e.a < -.18).length, R = h.filter(e => e.a > .18).length, same = Math.max(L, R) / n, wide = h.filter(e => Math.abs(e.ox) > .1), away = wide.length > 2 ? wide.filter(e => e.a * e.ox < 0).length / wide.length : 0;
    const arr = d => { const v = h.filter(e => e.a * d > .18); return v.length ? clamp(v.reduce((t, e) => t + e.x, 0) / v.length, -1.25, 1.25) : d * .48; }; // là où tes balles arrivent, effet compris
    if (same >= .7) return { x: arr(L > R ? -1 : 1), k: clamp((same - .4) * 2.2, 0, 1), habit: true };
    { const s = h.map(e => Math.abs(e.a) > .18 ? Math.sign(e.a) : 0); let f = 0; for (let i = 1; i < n; i++) if (s[i] && s[i] === -s[i - 1]) f++; if (n > 4 && f >= 4 && f / (n - 1) >= .75 && s[n - 1]) return { x: arr(-s[n - 1]), k: clamp((f / (n - 1) - .4) * 2.2, 0, 1), habit: true, alt: true }; } // gauche, droite, gauche…
    if (1 - (L + R) / n >= .66) return { x: 0, k: .85, habit: true, centre: true };
    if (away >= .8 && Math.abs(o.x) > .1) return { x: arr(-Math.sign(o.x)), k: away * .8 }; return null;
  },
  planOpp(w, pw, sp, inc) {
    const c = this.cfg, o = this.opp; if (!w) { this.oppGoal = { x: o.x, z: c.bz }; return; }
    if (this.mode === 'tuto') { this.plan = { kind: 'none', tc: w.tc, tEnd: w.tc + .3, p: w.p }; return; }
    const gu = this.guess, A = this.last && this.last.aim, ok = gu && (gu.x ? gu.x * (gu.habit && A ? A : w.p.x) > 0 : Math.abs(w.p.x) < .3), read = Math.max(ok ? gu.k * c.read : 0, this.last && this.last.drop && sp.t < -.3 && this.dropRate() > .5 ? .9 : 0); 
    const sm = this.last && this.last.smash, hand = .37 * (sm ? 1 - .25 * (1 - c.sr) : 1) + read * .22 + (this.last && this.last.drop ? this.dropRate() * .5 : 0), tz = Math.min(-1.05, w.p.z - .3), need = Math.max(0, Math.abs(w.p.x - o.x) - hand) + Math.max(0, Math.abs(tz - o.z) - .35) * (c.bz < -2.2 && tz > o.z ? .75 : .6);
    const dropped = !!(this.last && this.last.drop && sp.t < -.3); this.hist.push({ x: w.p.x, ox: o.x, d: dropped, a: this.isServe || !this.last || this.last.aim == null ? null : this.last.aim }); if (this.hist.length > 10) this.hist.shift();
    const guet = dropped ? this.dropRate() : 0; // il attend l'amortie si tu en abuses
    const gv = this.oppGoal ? this.oppGoal.x - o.x : 0; this.wrong = need > 0 && ((Math.abs(gv) > .08 && Math.sign(gv) !== Math.sign(w.p.x - o.x)) || (!!gu && !ok && gu.k * c.read > .3 && gu.x * w.p.x < 0)); if (guet > .4) this.wrong = false; // monté au filet, il ne se fait plus prendre par la même amortie
    const ton = this.ton(), aise = this.wrong ? (c.appui || .4) * ton : ton, need1 = Math.max(0, need - .17 * aise); const avail = Math.max(.05, .035 * aise + w.tc - c.react - (!dropped && pw > .3 && o.z > -1.5 ? .09 : 0) - (this.wrong ? (c.eq ?? .10) + .06 * c.read : 0) - (sm ? .10 * (1 - c.sr) - .068 * Math.max(0, c.sr - .5) * 2 : 0) + read * .16 - (this.last && this.last.net ? CFG.netLag : 0) - (dropped && !this.last.popped ? CFG.dropLag * this.last.soin * (1 - Math.max(read, guet)) * clamp((-1.4 - o.z) / .45, 0, 1) : 0)), can = c.speed * (1 + .22 * aise) * avail, strain = need1 / can;
    const gx = w.p.x + (w.p.x < o.x ? .33 : -.33), plan = { tc: w.tc, tEnd: w.tEnd, p: w.p, strain, pw, blk: sm && c.sr > .8, read: read > .5 || (dropped && o.z > -1.5), easy: need1 < .12 && pw < .75 && sp.t > -.3 };
    this.oppGoal = { x: gx, z: tz, s: clamp(Math.hypot(gx - o.x, tz - o.z) / Math.max(.08, w.tc - .07), .4, strain > 1 ? c.speed * 1.05 : c.speed * 1.9) };
    this.oppRead = plan.read; if (plan.read) this.emit('read'); const smart = this.lastOppIn == null ? 0 : Math.abs(sp.t - this.lastOppIn); this.lastOppIn = sp.t;
    const PW = sm => Math.max(0, pw - (sm ? .35 * c.sr : 0) - .35), diff = PW(sm) * .55 + Math.max(0, smart - .45) * .24 * c.vs + Math.abs(sp.s) * .12, late = Math.max(0, strain - .5) * .75;
    const calm = (1 - .5 * ton) * (1 - Math.max(this.last && this.last.kind === 'block' ? .8 : 0, read * .85, sm ? c.sr * .7 : 0)); const pe = calm * (c.err * (this.rally < 3 ? .5 : 1) + (diff + late) * (.06 + c.err * 5) + (this.last && this.last.soft ? 0 : Math.max(0, this.rally - 12) * .007));
    if (strain > 1) plan.kind = strain < 1.45 ? 'whiff' : 'none';
    else { plan.kind = 'hit'; const u = this.rnd(); plan.bad = u < pe; plan.weak = !plan.bad && !(this.last && this.last.soft) && (strain > .6 + read * .3 || (read < .5 && this.rnd() < calm * (diff * 1.1 + .03 + Math.min(.3, Math.max(0, this.rally - 8) * .02)))); if (!plan.bad && this.last && this.last.kind === 'block' && this.last.q && this.blk === 1 && (this.inP || 0) > .6 && this.rnd() < .35) plan.weak = true; if (!plan.bad && dropped && !this.last.popped && this.rnd() < .5 * this.last.soin * (1 - Math.max(read, guet))) plan.weak = true; if (plan.bad && pw > .85 && this.rnd() < .5) plan.kind = 'whiff'; }
    { // un gros effet gêne l'adversaire, surtout s'il change d'un coup à l'autre ; toujours le même, il s'y fait
      const gros = clamp(Math.max(0, Math.abs(sp.t) - .85) * .6 + Math.max(0, Math.abs(sp.s) - .5) * .7, 0, .8), v = this.lastSp, neuf = !v || Math.abs(v.t - sp.t) + Math.abs(v.s - sp.s) > .8 ? 1 : .15; this.lastSp = { t: sp.t, s: sp.s };
      if (plan.kind === 'hit' && !plan.bad && !plan.weak && !dropped && gros > 0 && this.rnd() < gros * neuf * CFG.gene * (1 - .35 * c.sr) * (1 - .5 * ton)) { plan.gene = true; if (this.rnd() < .25) plan.bad = true; else plan.weak = true; } }
    const soft = this.last && this.last.soft; if (plan.kind === 'hit' && !plan.weak && (plan.read || plan.blk || c.pow >= .5 || (plan.easy && c.pun > .8) || (soft && c.pun > .8))) plan.side = this.rnd() < .65 ? -Math.sign(this.r.x - .5 || 1) : Math.sign(this.r.x - .5 || 1); plan.u = this.rnd();
    if (plan.kind === 'hit' && this.last && (this.last.kill || (this.last.sauve && c.kill && this.rnd() < c.kill + .15 * (this.subis - 1)))) { plan.bad = plan.weak = false; if (this.last.sauve && this.rnd() < .12 * (this.subis - 3)) plan.bad = true; else { plan.fin = 'smash'; plan.cause = this.last.sauve || 'smash'; } }
    else if (plan.kind === 'hit' && !plan.bad && c.contre && !dropped && ok && gu.habit && !gu.sursis && strain < .8 && this.rnd() < c.contre * gu.k * (gu.alt ? c.alt ?? 1 : .6)) { plan.weak = false; plan.fin = 'contre'; this.finSide = gu.centre ? 2 : Math.sign(gu.x); this.finAlt = !!gu.alt; }
    else if (plan.kind === 'hit' && c.contre && dropped && guet > .3 && strain < .9 && this.rnd() < Math.min(.85, .9 * c.contre * guet)) { plan.bad = plan.weak = false; plan.fin = 'contre'; plan.guet = true; this.finSide = 0; this.finAlt = false; }
    if (!plan.fin && plan.kind === 'hit' && !plan.bad && !plan.gene && !dropped && c.att && this.mode === 'match' && this.last && this.last.q < 2 && strain < .8 && !this.wrong && this.rally >= 3) { // son arme : il attaque la balle qu'il attendait. Une frappe parfaite l'en empêche toujours
      const vise = { centre: Math.abs(w.p.x) < .34, vrille: Math.abs((inc && inc.s) || 0) > .3, patience: this.rally >= 7, exigence: true }[c.arme]; if (vise && this.rnd() < c.att * Math.min(1, ton)) { plan.weak = false; plan.fin = 'attaque'; } }
    if (plan.fin) { plan.side = -Math.sign(this.r.x - .5 || 1); plan.u = 1; } this.plan = plan; this.emit('plan', plan);
  },
  fireOpp(pl) {
    const c = this.cfg, b = { ...this.ball }, r = this.rnd; let tx, d = lerp(.85, 1.05, r()), T, sp, clear = .05, smash = false;
    const side = pl.side ? pl.side : r() < .62 ? -Math.sign(this.r.x - .5 || 1) : (r() < .5 ? -1 : 1); const soft = this.last && this.last.soft, att = pl.weak ? 0 : clamp(Math.max(pl.read ? .6 : pl.blk ? .4 : 0, pl.easy ? .5 * c.pun : 0, soft ? .6 * c.pun : 0, this.last && this.last.q < 2 && this.last.kind === 'drive' ? (c.press || 0) * (.5 + .5 * this.ton()) : 0), 0, .7); tx = side * Math.max(pl.u ?? r(), Math.min(1, att * 1.7)) * c.place * .62;
    const u = r(); if (u < c.back * (pl.read ? .4 : 1)) sp = { t: -(.4 + r() * .25), s: 0 }; else sp = { t: c.top * (.6 + r() * .5), s: 0 }; if (r() < c.side) sp.s = (c.vrille ? (this.vr = -(this.vr || 1)) : r() < .5 ? -1 : 1) * (.34 + r() * .28 + (c.vrille || 0) * (.6 + .4 * this.ton()));
    const pw = clamp(c.pow * (.6 + r() * .7) + (this.last && this.last.kind === 'block' ? .12 : 0) + att, 0, 1); if (att > .3) { sp = { t: .85, s: sp.s * (c.vrille ? .85 : .5) }; d = lerp(1.0, 1.18, r()); } T = sp.t < -.3 ? .50 : lerp(.60, .32, pw) - att * .18;
    if (pl.weak) { sp = { t: .05, s: 0 }; T = .80; d = .92; tx *= .6; clear = .3; }
    else if (b.y > 1.08 && r() < c.smash) { smash = true; T = .27; sp = { t: .3, s: 0 }; }
    if (pl.fin) { smash = pl.fin === 'smash'; tx = pl.side * (pl.guet ? .66 : .6); T = pl.guet ? .27 : .30; d = 1.12; sp = { t: smash ? .3 : .7, s: 0 }; clear = .04; }
    if (pl.gene && !pl.fin) this.emit('gene', { side: Math.sign(this.spinIn.s) });
    let v;
    if (pl.bad) { const k = r(); if (k < .45) { v = solve(b, tx, d, T, sp, .02); const f = flight(b, v, sp); v.y -= (f.ny - (TB.H + TB.NET - .06)) * Math.abs(v.z) / Math.abs(b.z); } else if (k < .85) v = solve(b, tx, 1.37 + .12 + r() * .35, T, sp, .05); else v = solve(b, (tx > 0 ? 1 : -1) * (.86 + r() * .15), .9, T, sp, .05); }
    else { v = solve(b, tx, d, T, sp, clear); for (let i = 0; i < 8; i++) { const pa = simulate(b, v, sp, 1.6), q = pa.at(firstZ(pa, CFG.zc, 1, .1)); if (Math.abs(q.x) <= .6) break; tx -= Math.sign(q.x) * (Math.abs(q.x) - .56) * .8; v = solve(b, tx, d, T, sp, clear); } }
    if (!pl.bad) for (let i = 0; i < 9; i++) { // équité : une balle loin sur le côté laisse le temps d'y aller
      const pa = simulate(b, v, sp, 1.8), t = firstZ(pa, CFG.zc, 1, .1), off = Math.abs(project(pa.at(t).x, 1, CFG.zc, this.aspect).x - .5), real = t / (c.gs * (1 + Math.min(.16, this.rally * .012)));
      if (real >= Math.max((CFG.tMin + CFG.tSide * off) * (pl.fin ? FIN : c.fair || 1), (pl.fin === 'smash' ? (this.subis > 3 ? .10 : CFG.tSmash) : pl.fin ? CFG.tVif : CFG.tHumain) + CFG.tCourse * Math.max(off, Math.abs(off * Math.sign(tx || 1) + .5 - this.r.x)))) break; T *= 1.1; v = solve(b, tx, d, T, sp, clear); }
    this.fin = pl.fin || null; this.finCause = pl.fin === 'contre' || pl.fin === 'attaque' ? pl.fin : pl.cause || null; this.inP = smash || pl.fin ? 1 : pl.weak ? 0 : pw; this.rally++; this.stats.rally = Math.max(this.stats.rally, this.rally); this.wait = this.launch(1, b, v, sp); if (this.wait) { this.wait.high = this.wait.p.y >= 1.07; }
    { const q = this.guess = this.predict(), cle = q && q.habit ? (q.alt ? 'alt' : q.centre ? 'centre' : q.x < 0 ? 'g' : 'd') : null; if (q && cle && cle !== this.averti && c.contre) { q.sursis = true; this.emit('attend', { x: q.x, alt: !!q.alt, centre: !!q.centre }); } this.averti = cle; const h = q ? q.k * c.read : 0; this.oppGoal = { x: lerp(this.opp.x * .25 + tx * .15, q ? q.x + (q.x < 0 ? .3 : q.x > 0 ? -.3 : 0) : 0, h * .85 * (q && !q.habit ? 1 - Math.max(c.ancre || 0, .55 * this.ton()) : 1)), z: lerp(c.bz, -1.12, this.dropRate()), s: c.speed * (.8 + h * .35) }; } this.emit('hit', { by: 1, p: pw, sp, smash, weak: pl.weak, pos: b });
  },
  oppServe() {
    const c = this.cfg, r = this.rnd, b = { ...this.ball };
    if (this.mode === 'tuto') { const s = this.cours[Math.min(this.step, this.cours.length - 1)], k = this.try || 0, sp = { t: s.spin, s: s.cote ? s.cote[k % 2] : 0 }; this.isServe = false; const v = solve(b, this.atelier ? s.x[k % s.x.length] : s.x[this.ok % 2], .92, s.T || .66, sp, s.haut || .1); this.rally = 0; this.wait = this.launch(1, b, v, sp); if (this.wait) this.wait.high = s.key === 'smash'; this.emit('hit', { by: 1, p: .1, sp, pos: b }); return; }
    const sp = { t: r() < c.back ? -.6 : c.top * .6, s: r() < c.side ? (r() < .5 ? -.45 : .45) : 0 }, tx = (r() * 2 - 1) * c.place * .5;
    this.guess = this.predict(); this.isServe = true; let sv = solveServe(b, tx, .95, lerp(3.7, 4.7, c.pow), sp), stx = tx; for (let i = 0; i < 4; i++) { const pa = simulate(b, sv, sp, 1.8), q = pa.at(firstZ(pa, CFG.zc, 1, .1)); if (Math.abs(q.x) <= .6) break; stx -= Math.sign(q.x) * (Math.abs(q.x) - .56); sv = solveServe(b, stx, .95, lerp(3.7, 4.7, c.pow), sp); } this.wait = this.launch(1, b, sv, sp); this.isServe = false; if (this.wait) this.wait.high = false; this.rally = 1; this.inP = .2; this.fin = null; this.last = null; this.lastOppIn = null; this.emit('hit', { by: 1, p: .2, sp, serve: true, pos: b });
  },
};
