import { clamp, lerp } from '../physics/outils.js';
import { TB, CFG, ARC } from '../physics/constants.js';
import { project } from '../physics/projection.js';
import { simulate, firstZ } from '../physics/trajectoire.js';
import { Game } from '../physics/jeu.js';
// ===== DUEL EN LIGNE : chaque téléphone est « moi » en bas, la balle de l'autre arrive en miroir =====
// Celui qui frappe envoie sa trajectoire ; celui qui reçoit dit s'il l'a ratée. Le délai du réseau est caché dans le vol de la balle.
export const DUEL = { id: 'duo', name: '', gs: .92 * ARC, tol: 1.05, strict: 1, speed: 2, react: .2, bz: -1.85, read: 0, sr: 0, pun: 0, vs: 1, err: 0, place: .8, pow: .3 };
const num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b), r4 = v => Math.round(v * 1e4) / 1e4;
export class Duel extends Game {
  constructor(o) { super(o); this.send = o.send || (() => { }); this.rtt = 120; }
  startDuel(first) { this.mode = 'duel'; this.cfg = DUEL; this.oi = -1; this.tier = 0; this.first = first; this.score = [0, 0]; this.seen = 0; this.out = 0; this.rx = null; this.remote = { x: 0, y: 1 };
    this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.opp.x = 0; this.opp.z = -1.85; this.hist = []; this.guess = null; this.nextPoint(); }
  get pt() { return this.score[0] + this.score[1]; }
  nextPoint() { super.nextPoint(); if (this.mode === 'duel') { this.oppGoal = null; this.tail = null; if (this.state === 'oppserve') this.tServe = Infinity; } }
  msg(o) { this.send({ n: ++this.out, pt: this.pt, sc: [...this.score], ...o }); }
  // temps réel (ms) entre la frappe et l'instant idéal de l'autre, identique sur les deux téléphones
  heat() { return clamp((this.rally - 4) / 5, 0, 1.7); } // l'échange s'emballe : balles plus rapides, moins de temps
  pace(path, w, hard, pw = .4, ou = .5) { // ou : où se trouve la raquette qui reçoit ; plus la balle arrive loin d'elle, plus il reste de temps pour y aller. ou = null : un bot reçoit, la balle n'est jamais ralentie pour lui
    // pw : force de la frappe reçue ; une balle molle laisse le temps, une balle forte presse
    const gs = this.cfg.gs * (1 + Math.min(.16, this.rally * .012)) * (1 + .3 * this.heat()), q = path.at(w.tc), ex = project(q.x, 1, CFG.zc, 2.16).x, off = Math.abs(ex - .5), trajet = CFG.tTrajet * Math.max(0, Math.abs(ex - clamp(ou, 0, 1)) - .25), real = w.tc / gs; if (ou === null) return { real, k: 1 }; const need = lerp(1.12, .68, clamp(pw, 0, 1)) * Math.max((CFG.tMin + CFG.tSide * off) * (hard ? .58 - .08 * this.heat() : .84 - .26 * this.heat()), ((hard ? CFG.tVif : CFG.tHumain) + CFG.tCourse * off) * (1 - .22 * this.heat())) + trajet; return { real, k: Math.min(1, real / need) }; }
  planOpp(w, pw, sp) { if (this.mode !== 'duel') return super.planOpp(w, pw, sp, null);
    const P = this.path.P, D = CFG.DT, b = this.launched, sm = !this.isServe && this.last && this.last.smash; this.plan = null; this.oppGoal = null; this.wrong = !!w && Math.abs(w.p.x + this.remote.x * 1) > .75;
    this.msg({ k: 's', p: [b.p.x, b.p.y, b.p.z].map(r4), v: [b.v.x, b.v.y, b.v.z].map(r4), sp: [r4(sp.t), r4(sp.s)], sv: this.isServe ? 1 : 0, f: this.fault ? [r4(this.fault.t), this.fault.why] : 0, pw: r4(Math.min(1, pw)), sm: sm ? 1 : 0, ...(this.contre && !this.isServe ? { c: this.contre } : {}), dt: Math.round(this.now - (this.tRecv || this.now)), r: this.rally });
    this.tSent = this.now; this.goal = w ? { tc: w.tc, p: w.p, ...this.pace(this.path, w, sm, pw, this.robot ? null : project(-this.remote.x, 1, CFG.zc, 2.16).x) } : null; }
  launch(by, p, v, sp) {
    const large = this.cal && this.cal.brut ? .7 : this.robot ? 1 : .78; if (by === 0 && this.mode === 'duel') for (let i = 0; i < 4; i++) { // jamais au ras de l'écran de l'autre
      const pa = simulate(p, v, sp, 1.9), e = pa.ev.filter(e => e.type === 'table' && e.side < 0)[0]; if (!e || Math.abs(e.x) > TB.W) break; const t = firstZ(pa, CFG.zc, -1, e.t); if (t > 1.9) break; const x = pa.at(t).x; if (Math.abs(x) <= large) break; v = { ...v, x: v.x - Math.sign(x) * (Math.abs(x) - large + .04) / t }; }
    this.launched = { p, v }; return super.launch(by, p, v, sp); }
  rate() { if (this.mode === 'duel' && this.state === 'point' && this.by === 0) return this.kVol || 1; // le point est fini, la balle continue du même pas
    if (this.mode !== 'duel' || this.state !== 'rally' || !this.path) return 1; const heat = 1 + .3 * this.heat(); if (this.by === 1) return (this.inK || 1) * heat;
    const g = this.goal; if (!g || this.fault) return 1; // la balle garde sa vitesse et file derrière l'adversaire : un coup gagnant ne ralentit pas. Elle ne s'arrête que si la réponse tarde vraiment (réseau)
    return (this.kVol = heat * g.real / (g.real / g.k + this.rtt / 1000 + CFG.tReponse)) * (g.vite ? 1.7 : 1) * clamp(1 - (this.t - g.tc - .5) / .3, 0, 1); }
  avance(dt, ms) { if (this.mode !== 'voir') return super.avance(dt, ms); if (this.joueur) this.joueur(dt, ms); } // spectateur : le match est déjà joué, on l'affiche
  update(dt, ms) { this.now = ms; if (this.mode === 'duel') this.pump(ms); super.update(dt, ms); }
  decalage(d) { for (const k of ['tSent', 'tRecv']) if (this[k]) this[k] += d; if (this.rx && this.rx.q) this.rx.q += d; } // après une pause : sa durée n'est pas du retard de réseau
  hear(m) { if (m && typeof m === 'object' && m.n > this.seen && (!this.rx || m.n > this.rx.n)) this.rx = m; }
  // sa réponse arrive souvent un instant avant que la balle affichée n'atteigne sa raquette : on laisse la balle finir sa course, un peu plus vite, et le contact se fait au bon endroit. Au plus 150 ms
  approche(m, ms) {
    if (m.k !== 's' || m.sv || this.by !== 0 || this.state !== 'rally' || this.fault || !this.goal || (this.cal && this.cal.brut) || !Array.isArray(m.p) || num(m.pt, 0, 200) !== this.pt) return false;
    if (m.q === undefined) { m.q = ms; const p = { x: -num(m.p[0], -2, 2), y: num(m.p[1], .02, 2.6), z: -num(m.p[2], -.2, 4.4) }, tc = firstZ(this.path, -p.z, -1, this.t); m.tc = p.z < this.ball.z - .04 && tc < this.goal.tc + .15 ? tc : 0; if (m.tc) this.goal = { ...this.goal, tc, p, vite: true, sp: { t: num((m.sp || [])[0], -2, 2), s: -num((m.sp || [])[1], -2, 2) } }; }
    return this.t < m.tc - .004 && ms - m.q < 150; }
  pump(ms) {
    const m = this.rx; if (!m || this.pend || this.state === 'over' || this.approche(m, ms)) return; this.rx = null; this.seen = m.n;
    const pt = num(m.pt, 0, 200) | 0; if (pt < this.pt) return;
    if (pt > this.pt) { const sc = Array.isArray(m.sc) ? m.sc : [0, 0]; this.score = [num(sc[1], 0, 99) | 0, num(sc[0], 0, 99) | 0]; this.nextPoint(); } else if (this.state === 'point') this.nextPoint();
    if (m.k === 'm') { if (this.state === 'rally' && this.by === 0) { this.t = Math.max(this.t, this.goal ? this.goal.tc : 0); super.endPoint(0, 'winner'); } return; }
    if (m.k === 'o') { if (this.state === 'rally') super.endPoint(1, 'long'); return; }
    if (m.k !== 's') return;
    if (this.tSent && !m.sv) { const x = (m.q || ms) - this.tSent - num(m.dt, 0, 9000); if (x > 0 && x < 3000) this.rtt = clamp(this.rtt * .7 + x * .3, 20, 900); }
    const a = m.p || [], v = m.v || [], q = m.sp || [], p = { x: -num(a[0], -2, 2), y: num(a[1], .02, 2.6), z: -num(a[2], -.2, 4.4) }, prev = { ...this.ball };
    this.rally = num(m.r, 1, 999) | 0; this.isServe = !!m.sv; const sp = { t: num(q[0], -2, 2), s: -num(q[1], -2, 2) };
    const w = this.launch(1, p, { x: -num(v[0], -20, 20), y: num(v[1], -12, 12), z: -num(v[2], -32, 5) }, sp); this.isServe = false; this.tRecv = m.q || ms; this.recuSm = !!m.sm; this.recuAm = !m.sv && !m.sm && sp.t < -.6 && num(m.pw, 0, 1) < .16; this.inP = m.sm ? 1 : Math.min(1, num(m.pw, 0, 1) + .25 * this.heat()); this.inK = 1; this.stats.rally = Math.max(this.stats.rally, this.rally);
    if (m.f) { this.fault = { t: num(m.f[0], .05, 3), why: String(m.f[1]).slice(0, 8) }; this.wait = null; } else if (w) { this.fault = null; this.wait = w; w.high = w.p.y >= 1.07 && !m.sv; this.inK = this.pace(this.path, w, !!m.sm || m.c > 1, num(m.pw, 0, 1), this.cal && this.cal.brut ? null : this.r.x).k; if (m.c > 2) this.inK = lerp(this.inK, 1, clamp((m.c - 2) / 5, 0, 1)); /* le même coin encore et encore : sa contre-attaque laisse de moins en moins de temps */ } else { this.msg({ k: 'o' }); }
    this.tail = prev.y > 0 && Math.hypot(prev.x - p.x, prev.z - p.z) < 1.6 ? { x: prev.x - p.x, y: prev.y - p.y, z: prev.z - p.z } : null;
    this.emit('hit', { by: 1, p: num(m.pw, 0, 1), sp, smash: !!m.sm, serve: !!m.sv, pos: p, duel: true });
  }
  endPoint(who, why) { if (this.mode === 'duel' && who === 1 && this.by === 1 && this.fault && this.fault.mine) this.msg({ k: 'm' }); super.endPoint(who, why); }
  decale(t, o) { if (this.mode === 'duel' && this.by === 1 && this.tail && t < .16) { const k = (1 - Math.max(0, t) / .16) ** 2; o.x += this.tail.x * k; o.y += this.tail.y * k; o.z += this.tail.z * k; } else if (this.mode === 'voir' && this.raccord) { const q = clamp(t / this.raccord.tf, 0, 1) ** 3, e = this.raccord.e; o.x += e.x * q; o.y += e.y * q; o.z += e.z * q; } return o; } // la balle passe sans saut de l'ancienne trajectoire à la nouvelle ; la traînée suit le même raccord
  tick(dt, ...a) { super.tick(dt, ...a); if (this.state === 'rally') this.decale(this.t, this.ball); }
  moveOpp(dt) { if (this.mode !== 'duel') return super.moveOpp(dt); const o = this.opp, k = 1 - Math.exp(-dt * 14); o.x += (-this.remote.x - o.x) * k; o.y = (o.y || 1) + (this.remote.y - (o.y || 1)) * k; o.z += (-1.85 - o.z) * k; }
  waiting(ms) { return this.mode === 'duel' && ((this.state === 'rally' && this.by === 0 && !this.fault && ms - this.tSent > 2600) || (this.state === 'oppserve' && this.t > 9)); }
}
