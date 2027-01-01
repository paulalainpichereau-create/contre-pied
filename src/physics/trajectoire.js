import { clamp, lerp } from './outils.js';
import { TB, CAM, CFG, ARC } from './constants.js';
const KMde = t => t < 0 ? CFG.KM * CFG.plane : CFG.KM; // l'effet lifté plonge, l'effet coupé porte : même force, sens contraire
// ===== CAMERA : projection commune au jeu et au rendu =====
export const _p = Math.atan2(CAM.y - CAM.ty, CAM.z - CAM.tz), _c = Math.cos(_p), _s = Math.sin(_p);
// ===== PHYSIQUE =====
function deriv(b) {
  const v = Math.hypot(b.vx, b.vy, b.vz), h = Math.hypot(b.vx, b.vz) || 1e-6, D = CFG.DT;
  const ax = -CFG.KD * v * b.vx + KMde(b.st) * b.st * b.vy * b.vx / h + CFG.KS * b.ss * h;
  const az = -CFG.KD * v * b.vz + KMde(b.st) * b.st * b.vy * b.vz / h;
  const ay = -CFG.G - CFG.KD * v * b.vy - KMde(b.st) * b.st * h;
  b.vx += ax * D; b.vy += ay * D; b.vz += az * D; b.x += b.vx * D; b.y += b.vy * D; b.z += b.vz * D;
}
function bounce(b) {
  // lois mesurées en caméra rapide : le point de contact glisse ou roule selon la vitesse ET l'effet. Lifté : la balle accélère ; coupé : elle freine et garde son effet
  const n = -b.vy, e = clamp(CFG.reb[0] - CFG.reb[1] * n, .8, .92), h = Math.hypot(b.vx, b.vz) || 1e-6, w = CFG.tour * b.st, g = h - w, a = Math.min(.4, CFG.mu * (1 + e) * n / (Math.abs(g) || 1e-6)), f = Math.max(.12, (h - a * g) / h);
  b.vy = n * e; b.vx = b.vx * f + b.ss * .3; b.vz *= f; b.st = (w + 1.5 * a * g) / CFG.tour; b.ss *= .55;
}
export function simulate(p, v, sp, maxT = 3.2) {
  const b = { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, st: sp.t, ss: sp.s };
  const n = Math.ceil(maxT / CFG.DT), P = new Float32Array((n + 1) * 3), ev = []; let floor = 0, netted = false;
  P[0] = b.x; P[1] = b.y; P[2] = b.z;
  const top = TB.H + TB.R;
  for (let i = 1; i <= n; i++) {
    const py = b.y, pz = b.z; deriv(b); const t = i * CFG.DT;
    if (!netted && pz * b.z <= 0 && pz !== b.z && b.y > TB.H - .05 && Math.abs(b.x) < TB.W + .15) {
      const over = b.y - (TB.H + TB.NET);
      if (over < TB.R * .5) {
        netted = true;
        if (over > -.018) { b.vz *= .45; b.vx *= .6; b.vy = Math.abs(b.vy) * .3 + .7; ev.push({ type: 'cord', t, x: b.x, y: b.y, z: 0 }); }
        else { b.z = Math.sign(pz) * .025; b.vz *= -.1; b.vx *= .3; b.vy *= .4; b.st = b.ss = 0; ev.push({ type: 'net', t, x: b.x, y: b.y, z: 0 }); }
      }
    }
    if (b.vy < 0 && b.y <= top && py > TB.H - .03 && Math.abs(b.x) <= TB.W + .012 && Math.abs(b.z) <= TB.L + .012) {
      b.y = top; bounce(b); ev.push({ type: 'table', t, x: b.x, y: TB.H, z: b.z, side: Math.sign(b.z) || 1 });
    } else if (b.y <= TB.R && b.vy < 0) {
      b.y = TB.R; b.vy *= -.6; b.vx *= .75; b.vz *= .75; b.st = b.ss = 0; floor++; ev.push({ type: 'floor', t, x: b.x, y: 0, z: b.z });
    }
    P[i * 3] = b.x; P[i * 3 + 1] = b.y; P[i * 3 + 2] = b.z;
  }
  return { P, n, ev, spin: sp, at(t, o = {}) { const f = clamp(t / CFG.DT, 0, n - 1e-3), i = f | 0, k = f - i, j = i * 3; o.x = lerp(P[j], P[j + 3], k); o.y = lerp(P[j + 1], P[j + 4], k); o.z = lerp(P[j + 2], P[j + 5], k); return o; } };
}
// vol simple jusqu'au plan de la table ; renvoie l'atterrissage et la hauteur au filet
export function flight(p, v, sp) {
  const b = { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, st: sp.t, ss: sp.s }; let ny = null;
  for (let i = 1; i < 700; i++) { const pz = b.z; deriv(b); if (pz * b.z <= 0 && ny === null) ny = b.y; if (b.y <= TB.H + TB.R && b.vy < 0) return { x: b.x, z: b.z, t: i * CFG.DT, ny, b }; }
  return { x: b.x, z: b.z, t: 3, ny, b };
}
// trouve la vitesse initiale qui fait tomber la balle sur (tx,tz)
export function solve(p, tx, tz, T, sp, clear = .03) {
  T *= ARC;
  let vy = (TB.H + TB.R - p.y + .5 * (CFG.G + KMde(sp.t) * sp.t * 5) * T * T) / T, v;
  for (let k = 0; k < 50; k++) {
    v = { x: (tx - p.x) / T, y: vy, z: (tz - p.z) / T }; let f;
    for (let i = 0; i < 9; i++) { f = flight(p, v, sp); v.x += (tx - f.x) / f.t * .9; v.z += (tz - f.z) / f.t * .9; }
    if (f.ny !== null && f.ny >= TB.H + TB.NET + TB.R + clear) return v;
    vy += .07;
  }
  return v;
}
export function solveServe(p, tx, tz, speed, sp) {
  let best = null, bc = 1e9; const d = Math.sign(tz);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 22; j++) {
    const v = { x: (tx - p.x) / .75, y: -2.6 + j * .16, z: d * speed * (.8 + i * .06) }, f = flight(p, v, sp);
    if (f.z * d > -.12 || f.z * d < -TB.L + .05) continue;
    const b = f.b; b.y = TB.H + TB.R; bounce(b);
    const g = flight({ x: b.x, y: b.y, z: b.z }, { x: b.vx, y: b.vy, z: b.vz }, { t: b.st, s: b.ss });
    if (g.ny === null) continue;
    const c = Math.abs(g.z - tz) + Math.max(0, TB.H + TB.NET + .05 - g.ny) * 40 + Math.max(0, g.ny - TB.H - .3) * 4 + Math.abs(i - 3) * .02;
    if (c < bc) { bc = c; best = v; }
  }
  best = best || { x: 0, y: -1, z: d * 4 };
  for (let k = 0; k < 8; k++) { // l'effet latéral dévie le service deux fois : on corrige la visée même quand il sortirait de la table
    const f = flight(p, best, sp), b = f.b; b.y = TB.H + TB.R; bounce(b); const g = flight({ x: b.x, y: b.y, z: b.z }, { x: b.vx, y: b.vy, z: b.vz }, { t: b.st, s: b.ss }); best.x += (tx - g.x) / (f.t + g.t) * .9; }
  for (let k = 0; k < 5; k++) { const e = simulate(p, best, sp, 1.6).ev.filter(e => e.type === 'table'); if (e[1]) best.x += (tx - e[1].x) / e[1].t; }
  return best;
}
export function firstZ(path, z, dir, t0) { for (let i = Math.ceil(t0 / CFG.DT); i < path.n; i++) if (path.P[i * 3 + 2] * dir >= z) return i * CFG.DT; return 9; }
