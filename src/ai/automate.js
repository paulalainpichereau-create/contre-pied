// ===== JOUEUR AUTOMATIQUE : une main de robot sur le même moteur que les joueurs. Il parle comme un téléphone : l'arbitre juge ses coups comme les autres =====
import { Duel } from '../net/duel.js';
import { project, unproject } from '../physics/projection.js';
import { clamp, lerp } from '../physics/outils.js';
// Styles de jeu : ang angle visé, bas part de coups vers le bas (fb leur force), bloc part de blocs, f/fh force en plus (balle normale / haute), cp part de contre-pieds
export const STYLES = {
  regulier: { mot: 'jeu régulier', ang: [.1, .3], bas: 0, fb: .08, bloc: .05, f: -.06, fh: -.15, cp: .5 },
  coupe: { mot: 'jeu coupé', ang: [.2, .5], bas: .34, fb: .8, bloc: .05, f: -.04, fh: -.05, cp: .2 },
  puissant: { mot: 'jeu puissant', ang: [.2, .45], bas: 0, fb: .08, bloc: 0, f: .12, fh: .05, cp: .12 },
  effets: { mot: 'jeu à effets', ang: [.42, .64], bas: .05, fb: .08, bloc: 0, f: 0, fh: -.05, cp: .22 },
  defense: { mot: 'jeu de défense', ang: [.2, .45], bas: .08, fb: .8, bloc: .3, f: -.04, fh: 0, cp: .2 },
  complet: { mot: 'jeu complet', ang: [.2, .52], bas: .1, fb: .08, bloc: .06, f: .02, fh: 0, cp: .2 } };
export function main(g, { prec, tim, f, fh, st }, H) { // vise la balle, se trompe un peu, joue dans son style. Rien n'est appris d'un match à l'autre
  let x = .5, y = 1.33, cur = null, ex, ey, et, cote, bas, bloc, force, t0, re, rate = 0; const n = () => (H() + H() + H() - 1.5) * 1.15;
  return (ms, dt) => { const va = (tx, ty, s) => { const d = Math.hypot(tx - x, ty - y), m = Math.min(d, s * dt); if (d > 1e-4) { x += (tx - x) / d * m; y += (ty - y) / d * m; } }, serv = g.state === 'myserve' && g.t > .3, w = g.wait && g.state === 'rally' && !g.pend ? g.wait : null, cle = serv ? 's' + g.pt + '-' + rate : w;
    if (!cle) va(.5, 1.33, 1.2); else { if (cur !== cle) { cur = cle; ex = n() * prec; ey = n() * prec; et = n() * tim; cote = (g.opp.x > 0 ? -1 : 1) * (H() < st.cp ? -1 : 1) * (st.ang[0] + H() * (st.ang[1] - st.ang[0])); const z = H(); bloc = !serv && !w.high && z < st.bloc; bas = !serv && !w.high && !bloc && z < st.bloc + st.bas; force = Math.max(.15, Math.min(1, bas ? st.fb : w && w.high ? fh + st.fh : f + st.f)); if (bas && st.fb < .15) force = st.fb; t0 = ms + 900 + H() * 500; re = ms + 290; }
      const p = serv ? g.ball : w.p, c = project(p.x, p.y, p.z, g.aspect), gs = g.cfg.gs * (1 + Math.min(.16, g.rally * .012)) * (g.inK || 1) * (1 + .3 * g.heat()), rem = serv ? (t0 - ms) / 1000 : ((w.tc - g.t) / gs * 1000 + et) / 1000, a = cote * 1.05, s = .9 + force * 3.4, L = .12, dx = Math.sin(a), dy = Math.cos(a) * (bas ? 1 : -1);
      if (serv || ms > re) { if (bloc) va(c.x + ex, c.y + ey, 2.5); else if (rem * s > L) va(c.x + ex - dx * L, c.y + ey - dy * L, 2.5); else { const q = -rem * s; x += (c.x + ex + dx * q - x) * .75; y += (c.y + ey + dy * q - y) * .75; } } if (serv && ms - t0 > 700) { rate++; cur = null; } }
    g.input(x, y, ms, true); }; }
export const main_k = (k, style) => { const s = STYLES[style] || STYLES.complet, c = 1 - .55 * k; return { prec: lerp(.17, .02, k), tim: lerp(150, 14, k), f: lerp(.24, .58, k), fh: lerp(.45, .85, k), st: { ...s, bas: s.bas * c, bloc: s.bloc * (1 - .3 * k), f: s.f * c, fh: s.fh * c, cp: lerp(s.cp, .4, .5 * k), ang: s.ang.map(a => a * (1 - .12 * k)) } }; }; // k : 0 débutant, 1 très fort. Les meilleurs prennent moins de risques inutiles
// force mesurée (cote) de chaque style pour k = 0,3 à 1, face à une main humaine moyenne qui vaut 1000. Voir tests/etalon.mjs
export const ETALON = { regulier: [-100, 420, 650, 1040, 1350, 1700, 1900, 2000], coupe: [-150, 285, 690, 900, 1085, 1310, 1520, 1600], puissant: [-130, 200, 610, 870, 1090, 1200, 1300, 1440], effets: [70, 300, 660, 880, 1090, 1290, 1370, 1420], defense: [20, 290, 570, 850, 1065, 1300, 1370, 1420], complet: [80, 330, 640, 920, 1115, 1310, 1380, 1440] };
export function niveau(cote, style = 'complet') { const T = ETALON[style] || ETALON.complet, n = T.length - 1; let k = 1; for (let i = 0; i < n; i++) if (cote <= T[i + 1]) { k = clamp(.3 + .1 * (i + (cote - T[i]) / (T[i + 1] - T[i])), 0, 1); break; } return main_k(k, style); }
export class Automate {
  constructor({ cote = 1000, style, envoie, regles = {}, hasard, reglage }) { this.envoie = envoie; this.o = reglage || niveau(cote, style); this.H = hasard; this.regles = regles; this.place = 1; this.ms = 0; this.rAt = 0; this.dans = []; this.g = null; this.fini = false; }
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
