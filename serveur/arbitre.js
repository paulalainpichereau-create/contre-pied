// ===== ARBITRE : rejoue chaque frappe avec le même moteur que le jeu et tient le score. Aucune dépendance à Cloudflare =====
import { simulate, TB, SERVICE } from '../src/moteur.js';
const nb = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, tri = a => Array.isArray(a) && a.length === 3;
export const BORNES = { vitesse: 32, fond: 4.4, haut: 9, effetT: 2, effetS: 2, contact: .5, rythme: 2.4, attente: 7000, service: 25000 };
export class Score { // sets : nombre de sets à gagner ; cible 11, deux points d'écart, plafond (0 = aucun)
  constructor({ sets = 1, cible = 11, plafond = 0, premier = 0 } = {}) { this.o = { sets, cible, plafond }; this.premier = premier; this.pts = [0, 0]; this.sets = [0, 0]; this.passes = []; this.fini = null; }
  serveur() { const n = this.pts[0] + this.pts[1], d = Math.min(...this.pts) >= this.o.cible - 1, p = (this.premier + this.passes.length) % 2; return (p + (d ? n : n >> 1)) % 2; }
  point(j) {
    if (this.fini !== null) return null; const p = this.pts; p[j]++; const a = p[j], b = p[1 - j], { cible, plafond, sets } = this.o; if (!((a >= cible && a - b >= 2) || (plafond && a >= plafond))) return 'point';
    this.passes.push([...p]); this.sets[j]++; this.pts = [0, 0]; if (this.sets[j] >= sets) { this.fini = j; return 'match'; } return 'set';
  }
}
export class Arbitre {
  constructor(o = {}) { this.s = new Score(o); this.emet = o.emet || (() => { }); this.suspect = [0, 0]; this.vus = [0, 0]; this.nouveau(o.maintenant || 0); }
  nouveau(ms) { this.phase = 'service'; this.par = this.s.serveur(); this.t0 = ms; this.vol = null; this.coups = 0; }
  get pt() { return this.s.pts[0] + this.s.pts[1]; }
  fin(j, pourquoi, ms) { const g = this.s.point(j); if (!g) return; this.emet({ k: 'score', gagnant: j, pourquoi, coups: this.coups, points: [...this.s.pts], sets: [...this.s.sets], passes: this.s.passes, etape: g, serveur: g === 'match' ? null : this.s.serveur() }); if (g === 'match') { this.phase = 'fini'; this.emet({ k: 'fini', gagnant: j, sets: [...this.s.sets], passes: this.s.passes, suspect: [...this.suspect] }); } else this.nouveau(ms); }
  refuse(j, quoi, ms) { this.suspect[j]++; this.emet({ k: 'refus', joueur: j, quoi }); this.fin(1 - j, 'refus', ms); return false; }
  recoit(j, m, ms) { // renvoie true si le message doit être relayé à l'autre joueur
    if (this.phase === 'fini' || !m || typeof m !== 'object' || !nb(m.n, 1, 1e6) || m.n <= this.vus[j]) return false; this.vus[j] = m.n; if (m.pt !== this.pt) return m.pt < this.pt ? false : true;
    if (m.k === 'm' || m.k === 'o') { // « manquée », ou « dehors » alors que l'arbitre l'a vue bonne : le point va au frappeur
       if (this.phase === 'vol' && this.par !== j) { this.fin(this.par, 'manquée', ms); return true; } return false; }
    if (m.k !== 's') return false;
    const sv = !!m.sv; if (sv ? this.phase !== 'service' || this.par !== j : this.phase !== 'vol' || this.par === j) return false; // pas son tour : ignoré
    if (!tri(m.p) || !tri(m.v) || !Array.isArray(m.sp) || m.sp.length !== 2) return this.refuse(j, 'format', ms);
    const [px, py, pz] = m.p, [vx, vy, vz] = m.v, [st, ss] = m.sp; if (!nb(px, -2.2, 2.2) || !nb(py, .02, 2.6) || !nb(pz, .05, BORNES.fond) || !nb(vx, -BORNES.vitesse, BORNES.vitesse) || !nb(vy, -BORNES.haut, BORNES.haut) || !nb(vz, -BORNES.vitesse, .5) || !nb(st, -BORNES.effetT, BORNES.effetT) || !nb(ss, -BORNES.effetS, BORNES.effetS)) return this.refuse(j, 'hors bornes', ms);
    if (sv) { if (Math.abs(px) > SERVICE + .1 || Math.hypot(py - 1.02, pz - 1.55) > .2) return this.refuse(j, 'service déplacé', ms); }
    else { // la balle doit être là où elle passe vraiment, et y être arrivée depuis assez longtemps
      const P = this.vol.path; let best = 9, bt = 0; for (let t = this.vol.tb; t < 2.6; t += .01) { const q = P.at(t), d = Math.hypot(-q.x - px, q.y - py, -q.z - pz); if (d < best) { best = d; bt = t; } }
      if (best > BORNES.contact) return this.refuse(j, 'balle ailleurs', ms); if ((ms - this.t0) / 1000 < bt / BORNES.rythme - .12) return this.refuse(j, 'trop tôt', ms); }
    this.coups++; const path = simulate({ x: px, y: py, z: pz }, { x: vx, y: vy, z: vz }, { t: st, s: ss }), ev = path.ev.filter(e => e.type !== 'cord'); let i = 0, faute = null;
    if (sv) { if (!(ev[0] && ev[0].type === 'table' && ev[0].side === 1)) faute = 'service'; i = 1; }
    const e = ev[i]; if (!faute && !(e && e.type === 'table' && e.side === -1)) faute = path.ev.some(x => x.type === 'net') ? 'filet' : e && e.type === 'table' ? 'courte' : e && Math.abs(e.x) > TB.W && Math.abs(e.z) < TB.L + .1 ? 'à côté' : 'longue';
    if (!faute && Array.isArray(m.f)) faute = { net: 'filet', wide: 'à côté', short: 'courte', serve: 'service' }[m.f[1]] || 'longue'; // au dixième de millimètre près, le téléphone l'a vue dehors : on croit celui qui avoue sa faute
    if (faute) { this.fin(1 - j, faute, ms); return true; }
    this.phase = 'vol'; this.par = j; this.t0 = ms; this.vol = { path, tb: e.t }; return true;
  }
  horloge(ms) { if (this.phase === 'vol' && ms - this.t0 > BORNES.attente) this.fin(this.par, 'sans réponse', ms); else if (this.phase === 'service' && ms - this.t0 > BORNES.service) this.fin(1 - this.par, 'service trop long', ms); }
  forfait(j) { if (this.phase === 'fini') return; this.phase = 'fini'; this.s.fini = 1 - j; this.emet({ k: 'fini', gagnant: 1 - j, forfait: true, sets: [...this.s.sets], passes: this.s.passes, suspect: [...this.suspect] }); }
}
