// ===== JOUEUR AUTOMATIQUE : une main de robot sur le même moteur que les joueurs. Il parle comme un téléphone : l'arbitre juge ses coups comme les autres =====
import { Duel } from '../net/duel.js';
import { project, unproject } from '../physics/projection.js';
import { clamp, lerp } from '../physics/outils.js';
export function main(g, { prec, tim, f, fh, chop }, H) { // vise la balle, se trompe un peu, choisit un côté
  let x = .5, y = 1.33, cur = null, ex, ey, et, cote, bas, force, t0, re, rate = 0; const n = () => (H() + H() + H() - 1.5) * 1.15;
  return (ms, dt) => { const va = (tx, ty, s) => { const d = Math.hypot(tx - x, ty - y), m = Math.min(d, s * dt); if (d > 1e-4) { x += (tx - x) / d * m; y += (ty - y) / d * m; } }, serv = g.state === 'myserve' && g.t > .3, w = g.wait && g.state === 'rally' && !g.pend ? g.wait : null, cle = serv ? 's' + g.pt + '-' + rate : w;
    if (!cle) va(.5, 1.33, 1.2); else { if (cur !== cle) { cur = cle; ex = n() * prec; ey = n() * prec; et = n() * tim; cote = (g.opp.x > 0 ? -1 : 1) * (.3 + H() * .3); bas = !serv && !w.high && H() < chop; force = bas ? .08 : w && w.high ? fh : f; t0 = ms + 900 + H() * 500; re = ms + 290; }
      const p = serv ? g.ball : w.p, c = project(p.x, p.y, p.z, g.aspect), gs = g.cfg.gs * (1 + Math.min(.16, g.rally * .012)) * (g.inK || 1) * (1 + .3 * g.heat()), rem = serv ? (t0 - ms) / 1000 : ((w.tc - g.t) / gs * 1000 + et) / 1000, a = cote * 1.05, s = .9 + force * 3.4, L = .12, dx = Math.sin(a), dy = Math.cos(a) * (bas ? 1 : -1);
      if (serv || ms > re) { if (rem * s > L) va(c.x + ex - dx * L, c.y + ey - dy * L, 2.5); else { const q = -rem * s; x += (c.x + ex + dx * q - x) * .75; y += (c.y + ey + dy * q - y) * .75; } } if (serv && ms - t0 > 700) { rate++; cur = null; } }
    g.input(x, y, ms, true); }; }
export const COTES = [700, 1500];
export function niveau(cote) { const k = clamp((cote - COTES[0]) / (COTES[1] - COTES[0]), 0, 1); return { prec: lerp(.108, .038, k), tim: lerp(90, 34, k), f: lerp(.32, .6, k), fh: lerp(.6, .95, k), chop: lerp(.05, .14, k) }; }
export class Automate {
  constructor({ cote = 1000, envoie, regles = {}, hasard, reglage }) { this.envoie = envoie; this.o = reglage || niveau(cote); this.H = hasard; this.regles = regles; this.place = 1; this.ms = 0; this.rAt = 0; this.dans = []; this.g = null; this.fini = false; }
  set(premier) { const o = this.g ? this.g.out : 0, v = this.g ? this.g.seen : 0; this.g = new Duel({ emit() { }, send: m => this.envoie(JSON.parse(JSON.stringify(m))) }); this.g.semer(this.H() * 4294967296); this.g.plafond = this.regles.plafond || 0; this.g.cible = this.regles.cible || 0; this.g.startDuel(premier === this.place ? 0 : 1); this.g.out = o; this.g.seen = v; this.main = main(this.g, this.o, this.H); }
  apres(d, f) { this.dans.push([this.ms + d, f]); }
  recoit(m) { const g = this.g;
    if (m.k === 'debut') { this.place = m.place; this.regles = m.regles || this.regles; this.set(m.premier); } else if (m.k === 'fini') this.fini = true; if (!g || this.fini) return;
    if (m.k === 's' || m.k === 'm' || m.k === 'o') g.hear(m); else if (m.k === 'r') g.remote = { x: clamp(+m.x || 0, -1.2, 1.2), y: clamp(+m.y || 1, .5, 1.8) };
    else if (m.k === 'score') { this.der = m; if (m.etape === 'set') this.apres(3600, () => this.set(m.serveur)); else this.apres(2600, () => { if (this.der !== m) return; const p = this.place, a = m.points[p], b = m.points[1 - p]; if (g.score[0] !== a || g.score[1] !== b) { g.score = [a, b]; g.rx = null; g.nextPoint(); } }); } }
  tic(ms) { // à appeler régulièrement avec une horloge en millisecondes ; rattrape au plus 100 ms
    let d = Math.min(100, ms - (this.ms || ms - 16)); while (d > 0 && !this.fini) { const p = Math.min(1000 / 60, d); d -= p; this.ms = ms - d; for (let i = this.dans.length - 1; i >= 0; i--) if (this.dans[i][0] <= this.ms) this.dans.splice(i, 1)[0][1](); if (!this.g) continue; this.main(this.ms, p / 1000); this.g.avance(p / 1000, this.ms); } this.ms = ms;
    if (this.g && !this.fini && ms - this.rAt > 85) { this.rAt = ms; const u = unproject(this.g.r.x, this.g.r.y, 1.55, this.g.aspect); this.envoie({ k: 'r', x: Math.round(u.x * 100) / 100, y: Math.round(u.y * 100) / 100 }); } }
}
