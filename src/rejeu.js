// Rejeu d'un échange : même graine, mêmes gestes => mêmes trajectoires. Calcul pur, utilisable dans la page (?debug=determinism) et sous Node.
import { Game } from './physics/jeu.js';
import { project } from './physics/projection.js';
import { hasard } from './physics/outils.js';
export function joue(graine, { adversaire = 4, cadence = 60, coups = 40, gestes = null } = {}) { // une main automatique, elle aussi à graine ; `gestes` rejoue des gestes enregistrés
  const h = hasard(graine ^ 0x5bd1e995), n = () => (h() + h() + h() - 1.5) * 1.15, P = [], J = gestes || [], frappes = []; const g = new Game({ emit: (k, d) => { if (k === 'hit') frappes.push(d.by); } }); g.semer(graine); g.start(adversaire, 0, 0);
  let ms = 1000, x = .5, y = 1.35, cur = null, ex, ey, et, co, t0 = 0, re = 0; const dt = 1 / cadence;
  for (let i = 0; i < cadence * 240 && frappes.length < coups && g.state !== 'over' && (!gestes || i < gestes.length); i++) {
    ms = 1000 + (i + 1) * 1000 / cadence; if (gestes) [x, y] = gestes[i]; else {
      const sv = g.state === 'myserve' && g.t > .3, w = g.wait && g.state === 'rally' && !g.pend ? g.wait : null, cle = sv ? 's' : w, va = (tx, ty, s) => { const d = Math.hypot(tx - x, ty - y), m = Math.min(d, s * dt); if (d > 1e-4) { x += (tx - x) / d * m; y += (ty - y) / d * m; } };
      if (!cle) { cur = null; va(.5, 1.35, 1.2); } else { if (cur !== cle) { cur = cle; ex = n() * .05; ey = n() * .05; et = n() * 40; co = (g.opp.x > 0 ? -1 : 1) * (.25 + h() * .35); t0 = ms + 400; re = ms + 240; }
        const p = sv ? g.ball : w.p, c = project(p.x, p.y, p.z, g.aspect), rem = sv ? (t0 - ms) / 1000 : ((w.tc - g.t) / (g.cfg.gs * g.allure()) * 1000 + et) / 1000, a = co * 1.05, s = 2.8, dx = Math.sin(a), dy = -Math.cos(a);
        if (sv || ms > re) { if (rem * s > .12) va(c.x + ex - dx * .12, c.y + ey - dy * .12, 2.2); else { const q = Math.min(.3, -rem * s); x += (c.x + ex + dx * q - x) * .75; y += (c.y + ey + dy * q - y) * .75; } if (sv && ms - t0 > 700) cur = null; } }
      J.push([x, y]); }
    g.input(x, y, ms, true); g.avance(dt, ms); P.push(g.ball.x, g.ball.y, g.ball.z);
  }
  return { positions: Float64Array.from(P), gestes: J, frappes: frappes.length, score: [...g.score], graine };
}
export function ecart(a, b) { let m = a.length === b.length ? 0 : Infinity; for (let i = 0; i < Math.min(a.length, b.length); i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; }
export function verifie(graine = 20261229, o) { const a = joue(graine, o), b = joue(graine, { ...o, gestes: a.gestes, coups: Infinity }), c = joue(graine + 1, o); return { graine, frappes: a.frappes, score: a.score, points: a.positions.length / 3, ecart: ecart(a.positions, b.positions), temoin: ecart(a.positions, c.positions) }; } // témoin : une autre graine doit donner un autre échange
