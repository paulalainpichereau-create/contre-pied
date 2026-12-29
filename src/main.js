import './net/peerjs.js';
import * as THREE from 'three';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
// ===== CONFIG =====
const TB = { L: 1.37, W: 0.7625, H: 0.76, NET: 0.1525, R: 0.02 };
const CAM = { x: 0, y: 2.2, z: 5.6, ty: 0.98, tz: -0.3, K: 0.215 };
const CFG = {
  G: 9.81, KD: 0.10, KM: 0.8, KS: 1.3, DT: 1 / 240,
  target: 11,             // points pour gagner
  swipe: 1.0,             // vitesse mini (largeurs d'écran/s) d'un vrai coup
  hitR: 0.118,            // rayon de contact (largeur d'écran)
  early: 0.15, late: 0.17,// fenêtre de frappe autour de l'instant idéal (s de jeu)
  netLag: .13, netT: .85, // une frappe parfaite prend de vitesse
  dropLag: .22,           // surprise de l'adversaire sur une amortie réussie (s)
  lift: [.3, .3, .8], lat: [.3, .85], coupe: [.75, .35], gearFx: .28, rebond: .75, rPal: .072, gene: .9, // effets du joueur : lift, latéral, coupé ; part de la raquette par point d'effet
  dropS: 2.7,             // vers le bas, sous cette vitesse : amortie
  buffer: 130,            // geste mémorisé (ms)
  tMin: .36, tSide: .55,  // temps minimal laissé au joueur (s) : au centre, puis en plus vers les bords
  tHumain: .32, tVif: .24, tSmash: .20, tCourse: .62, // temps réel garanti : réagir, puis courir (s, s par largeur d'écran)
  allonge: 1.25,          // portée d'une balle prise à bout de bras (x rayon de contact)
  hitstop: 65,            // arrêt à l'impact, pendant lequel le geste est lu (ms)
  zc: 1.55                // profondeur idéale de contact
};
// ===== NIVEAUX : les adversaires =====
const OPPS = [
  { id: 'milo', name: 'Milo', nick: 'Le régulier', tip: 'Il renvoie tout au centre. Fais-le courir.', sr: 0, bz: -1.85, read: 0, gs: .78, tol: 1, strict: 1.05, speed: 1.8, pun: 0.6, vs: 1, react: 0.3, err: .035, pow: .35, top: .25, back: 0, side: 0, place: .4, smash: .1, skin: '#c98d6a', hair: 'short', hairC: '#2b1a12', shirt: '#d9d4c7', trim: '#c4432b', h: 1.0, medal: ['smash', 2, '2 smashs gagnants'] },
  { id: 'ada', kill: 0.5, contre: 0.3, f: 1, name: 'Ada', nick: 'La coupeuse', tip: 'Elle défend de loin. Coupe court : balaye vers le bas.', sr: 0.9, bz: -2.4, read: 0.5, gs: 0.96, fair: 1, tol: .96, strict: 1, speed: 2.65, pun: 1.3, vs: 0.6, react: 0.21, err: .02, pow: 0.6, top: .1, back: .6, side: 0, place: .6, smash: .3, skin: '#e3b393', hair: 'bun', hairC: '#7a2f1b', shirt: '#2f7f79', trim: '#e9e3d3', h: .96, medal: ['cut', 5, '5 balles coupées par toi'] },
  { id: 'teo', eq: 0.06, kill: 0.7, contre: 0.6, name: 'Téo', nick: 'Le cogneur', tip: 'Il punit les balles au centre, mais il court mal.', sr: 0, bz: -1.8, read: 0.6, gs: 1.05, fair: 0.82, tol: .92, strict: 1.1, speed: 3.0, pun: 2.0, vs: 1, react: 0.19, err: .035, pow: 1.0, top: .7, back: 0, side: 0, place: .75, smash: .8, skin: '#6b442e', hair: 'flat', hairC: '#15100d', shirt: '#c4432b', trim: '#1b1b1d', h: 1.06, medal: ['smash', 3, '3 smashs gagnants'] },
  { id: 'suri', alt: 0.6, eq: 0.02, kill: 0.6, contre: 0.8, f: 1, name: 'Suri', nick: 'La magicienne', tip: 'Traînée verte : la balle dévie. Attaque dès qu’elle est haute.', sr: .75, bz: -1.85, read: 1, gs: 1.0, fair: 0.75, tol: .88, strict: 1.1, speed: 2.95, pun: 1.3, vs: 1, react: 0.18, err: .02, pow: 0.7, top: .3, back: .3, side: .85, place: .85, smash: .5, skin: '#a86f4c', hair: 'long', hairC: '#1a1412', shirt: '#dca43a', trim: '#3a2147', h: .95, medal: ['perfect', 12, '12 frappes parfaites'] },
  { id: 'viktor', alt: 0.25, eq: 0, kill: 0.75, contre: 1.4, name: 'Viktor', nick: 'Le mur', tip: 'Il campe dans ton coin préféré. Promène-le de gauche à droite.', sr: 1, bz: -1.95, read: 1, gs: 1.0, fair: 0.68, tol: .8, strict: 1.08, speed: 3.15, pun: .85, vs: 2.2, react: 0.18, err: 0.004, pow: 0.7, top: .45, back: .4, side: .15, place: .75, smash: .55, skin: '#e8c3a6', hair: 'bald', hairC: '#c9a66b', shirt: '#394a5e', trim: '#d9d4c7', h: 1.08, medal: ['wrong', 2, '2 points à contre-pied'] },
  { id: 'iris', alt: 1.3, eq: 0, kill: 0.75, contre: 1.0, f: 1, name: 'Iris', nick: 'La championne', tip: 'Elle lit le gauche-droite. Double un côté pour casser le rythme.', sr: 0.95, bz: -1.85, read: 1, gs: 1.08, fair: 0.66, tol: .8, strict: .95, speed: 3.65, pun: .85, vs: 1.2, react: 0.165, err: 0.006, pow: 0.9, top: .6, back: .35, side: .4, place: .95, smash: .6, skin: '#8a5a3d', hair: 'band', hairC: '#efe9da', shirt: '#17181b', trim: '#e2b04a', h: 1.0, medal: ['win', 5, '5 coups gagnants'] }
];
const TUTO = [ // cal : ce que la leçon mesure ; vise : la vitesse « type » que le jeu lui prête, pour que le coup réussisse quelle que soit la main
  { key: 'block', n: 2, text: 'Place la raquette sur le cercle', spin: 0, x: [-.3, .35] },
  { key: 'drive', n: 3, text: 'Balaye vers le haut quand le cercle se ferme', spin: 0, x: [.2, -.2], cal: 'n', vise: 2.2 },
  { key: 'drive', n: 2, text: 'Maintenant, frappe fort !', spin: 0, x: [-.15, .2], cal: 'f', vise: 2.9 },
  { key: 'side', n: 2, text: 'Balaye en diagonale pour viser un coin', spin: 0, x: [0, .1] },
  { key: 'lift', n: 2, text: 'Traînée bleue : balle coupée. Balaye franchement vers le haut', spin: -.8, x: [.1, -.25] },
  { key: 'chop', n: 2, text: 'Tranche franchement vers le bas', spin: 0, x: [.15, -.1], cal: 'c', vise: 3.7 },
  { key: 'chop', n: 3, text: 'Encore vers le bas, mais tout doucement', spin: 0, x: [-.1, .2], cal: 'd', vise: 1.4 },
  { key: 'drop', n: 2, text: 'À toi : fais mourir la balle dans la zone dorée', spin: 0, x: [.1, -.15] }
];
// ===== RÉGLAGE : la main du joueur, mesurée pendant l'entraînement =====
const mediane = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : 0; };
function reglage(m, gs) { // m : vitesses relevées (largeurs/s) et décalages (s de jeu) ; rien d'inventé : une mesure absente laisse le réglage d'origine
  const r = {}; if (m.n.length && m.f.length) { r.n = clamp(mediane(m.n), .9, 6); r.f = clamp(mediane(m.f), r.n * 1.35, 13); }
  if (m.d.length && m.c.length) { r.d = clamp(mediane(m.d), .35, 6); r.c = clamp(mediane(m.c), r.d * 1.7, 13); }
  r.ms = m.tau.length >= 4 ? Math.round(clamp(mediane(m.tau) / gs * 850, -60, 60)) : 0; return r;
}
const parPaliers = (s, P) => { let a = [0, 0]; for (const p of P) { if (s <= p[0]) return a[1] + (s - a[0]) * (p[1] - a[1]) / (p[0] - a[0]); a = p; } return a[1] * s / a[0]; };
function normal(g, r) { // vitesse mesurée -> vitesse type du moteur, le sens du geste ne change pas
  if (!r || !g.s) return g; const bas = g.y < -.35 * g.s; if (bas ? !r.d : !r.n) return g;
  const s = parPaliers(g.s, bas ? [[r.d, 1.4], [Math.sqrt(r.d * r.c), CFG.dropS], [r.c, 3.7]] : [[r.n, 2.2], [r.f, 3.9]]), k = s / g.s; return { x: g.x * k, y: g.y * k, s };
}
// ===== RAQUETTE : des compromis, chaque pièce donne et reprend =====  v vitesse, c contrôle, e effet, t toucher
const GEAR = {
  bois: [
    { id: 'club', name: 'Cinq plis', txt: 'Équilibré, sans surprise', m: {}, col: '#d3a566' },
    { id: 'tendre', name: 'Bois tendre', txt: 'Pardonne le mauvais timing', m: { v: -2, c: 2 }, col: '#ead2a0', from: 'viktor' },
    { id: 'carbone', name: 'Carbone', full: 'bois carbone', txt: 'Très rapide, exige d’être précis', m: { v: 2, c: -2 }, col: '#3a3a3e', from: 'teo' },
    { id: 'cypres', name: 'Cyprès', full: 'bois de cyprès', txt: 'Vif et doux, peu d’effet', m: { v: 1, t: 1, e: -2 }, col: '#c98a5c', from: 'iris' }],
  rev: [
    { id: 'lisse', name: 'Lisse', txt: 'Le revêtement de club', m: {} },
    { id: 'picots', name: 'Picots', full: 'revêtement à picots', txt: 'Ignore les coupes adverses', m: { e: -2, c: 1, t: 1 }, from: 'ada' },
    { id: 'adherent', name: 'Adhérent', full: 'revêtement adhérent', txt: 'Gros effets, mais sensible à ceux d’en face', m: { e: 2, v: -1, c: -1 }, from: 'suri' },
    { id: 'tendu', name: 'Tendu', txt: 'Catapulte la balle, difficile à doser', m: { v: 1, e: 1, t: -1, c: -1 }, price: 220 }],
  mousse: [
    { id: 'moyenne', name: 'Moyenne', txt: 'Entre puissance et toucher', m: {} },
    { id: 'fine', name: 'Fine', full: 'mousse fine', txt: 'Amorties et blocs précis', m: { t: 2, v: -2 }, from: 'milo' },
    { id: 'epaisse', name: 'Épaisse', txt: 'Puissance, au détriment du toucher', m: { v: 2, t: -2 }, price: 120 }]
};
function gearSum(eq) { const r = { v: 0, c: 0, e: 0, t: 0 }; for (const k in GEAR) { const o = GEAR[k].find(o => o.id === (eq || {})[k]) || GEAR[k][0]; for (const a in o.m) r[a] += o.m[a]; } return r; }
const GOLD = {
  milo: { nick: 'Le revanchard', tip: 'Il a progressé : il attaque tes balles molles.', set: { pow: .8, pun: 1.5, gs: .98, speed: 2.75, place: .7, contre: .5, kill: .4, smash: .6, react: .23 }, medal: ['smash', 3, '3 smashs gagnants'] },
  ada: { nick: 'La tisseuse', tip: 'Elle coupe et dévie : regarde la couleur du cercle.', set: { side: .55, contre: .8, speed: 2.95, err: .008, kill: .65 }, medal: ['cut', 8, '8 balles coupées par toi'] },
  teo: { nick: 'Le canon', tip: 'Il vise les coins. Pose la raquette pour bloquer.', set: { place: 1, smash: 1, contre: .9, speed: 3.15, err: .012 }, medal: ['win', 5, '5 coups gagnants'] },
  suri: { nick: 'L’illusionniste', tip: 'Un effet différent à chaque balle.', set: { back: .45, side: 1 }, medal: ['perfect', 18, '18 frappes parfaites'] },
  viktor: { nick: 'La forteresse', tip: 'Il contre-attaque. Prends-le à contre-pied.', set: { top: .75, place: .85 }, medal: ['wrong', 3, '3 points à contre-pied'] },
  iris: { nick: 'La légende', tip: 'Plus vite, plus loin, plus juste.', set: { gsx: .01 }, medal: ['rally', 20, '20 frappes dans un échange'] }
};
// ===== CAMERA : projection commune au jeu et au rendu =====
const _p = Math.atan2(CAM.y - CAM.ty, CAM.z - CAM.tz), _c = Math.cos(_p), _s = Math.sin(_p);
function project(x, y, z, aspect) {
  const dy = y - CAM.y, dz = CAM.z - z, d = dz * _c - dy * _s, u = dy * _c + dz * _s;
  return { x: .5 + .5 * (x - CAM.x) / d / CAM.K, y: aspect / 2 - .5 * u / d / CAM.K, d };
}
function unproject(sx, sy, z, aspect) {
  const a = (sx - .5) * 2 * CAM.K, b = (aspect / 2 - sy) * 2 * CAM.K; // direction caméra (a, b, 1)
  const ry = b * _c - _s, rz = b * _s + _c, k = (CAM.z - z) / rz;
  return { x: CAM.x + a * k, y: CAM.y + ry * k, z };
}
// ===== PHYSIQUE =====
function deriv(b) {
  const v = Math.hypot(b.vx, b.vy, b.vz), h = Math.hypot(b.vx, b.vz) || 1e-6, D = CFG.DT;
  const ax = -CFG.KD * v * b.vx + CFG.KM * b.st * b.vy * b.vx / h + CFG.KS * b.ss * h;
  const az = -CFG.KD * v * b.vz + CFG.KM * b.st * b.vy * b.vz / h;
  const ay = -CFG.G - CFG.KD * v * b.vy - CFG.KM * b.st * h;
  b.vx += ax * D; b.vy += ay * D; b.vz += az * D; b.x += b.vx * D; b.y += b.vy * D; b.z += b.vz * D;
}
function bounce(b) {
  b.vy = -b.vy * .87; const h = Math.hypot(b.vx, b.vz) || 1e-6, f = b.st >= 0 ? Math.min(1.3, .82 + .2 * b.st + .32 * Math.max(0, b.st - .75)) : Math.max(.12, .84 + b.st * 1.5 / h); // l'effet coupé freine la balle au rebond, surtout si elle est lente
  b.vx = b.vx * f + b.ss * .75; b.vz *= f; b.st *= .6; b.ss *= .4;
}
function simulate(p, v, sp, maxT = 3.2) {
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
function flight(p, v, sp) {
  const b = { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, st: sp.t, ss: sp.s }; let ny = null;
  for (let i = 1; i < 700; i++) { const pz = b.z; deriv(b); if (pz * b.z <= 0 && ny === null) ny = b.y; if (b.y <= TB.H + TB.R && b.vy < 0) return { x: b.x, z: b.z, t: i * CFG.DT, ny, b }; }
  return { x: b.x, z: b.z, t: 3, ny, b };
}
// trouve la vitesse initiale qui fait tomber la balle sur (tx,tz)
function solve(p, tx, tz, T, sp, clear = .03) {
  let vy = (TB.H + TB.R - p.y + .5 * (CFG.G + CFG.KM * sp.t * 5) * T * T) / T, v;
  for (let k = 0; k < 26; k++) {
    v = { x: (tx - p.x) / T, y: vy, z: (tz - p.z) / T }; let f;
    for (let i = 0; i < 9; i++) { f = flight(p, v, sp); v.x += (tx - f.x) / f.t * .9; v.z += (tz - f.z) / f.t * .9; }
    if (f.ny !== null && f.ny >= TB.H + TB.NET + TB.R + clear) return v;
    vy += .14;
  }
  return v;
}
function solveServe(p, tx, tz, speed, sp) {
  let best = null, bc = 1e9; const d = Math.sign(tz);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 22; j++) {
    const v = { x: (tx - p.x) / .75, y: -2.6 + j * .16, z: d * speed * (.8 + i * .06) }, f = flight(p, v, sp);
    if (f.z * d > -.12 || f.z * d < -TB.L + .05) continue;
    const b = f.b; b.y = TB.H + TB.R; bounce(b);
    const g = flight({ x: b.x, y: b.y, z: b.z }, { x: b.vx, y: b.vy, z: b.vz }, { t: b.st, s: b.ss });
    if (g.ny === null) continue;
    const c = Math.abs(g.z - tz) + Math.max(0, TB.H + TB.NET + .05 - g.ny) * 40 + Math.max(0, g.ny - TB.H - .4) * 2 + Math.abs(i - 3) * .02;
    if (c < bc) { bc = c; best = v; }
  }
  best = best || { x: 0, y: -1, z: d * 4 };
  for (let k = 0; k < 8; k++) { // l'effet latéral dévie le service deux fois : on corrige la visée même quand il sortirait de la table
    const f = flight(p, best, sp), b = f.b; b.y = TB.H + TB.R; bounce(b); const g = flight({ x: b.x, y: b.y, z: b.z }, { x: b.vx, y: b.vy, z: b.vz }, { t: b.st, s: b.ss }); best.x += (tx - g.x) / (f.t + g.t) * .9; }
  for (let k = 0; k < 5; k++) { const e = simulate(p, best, sp, 1.6).ev.filter(e => e.type === 'table'); if (e[1]) best.x += (tx - e[1].x) / e[1].t; }
  return best;
}
function firstZ(path, z, dir, t0) { for (let i = Math.ceil(t0 / CFG.DT); i < path.n; i++) if (path.P[i * 3 + 2] * dir >= z) return i * CFG.DT; return 9; }
const ZONE = .62; // amortie réussie : premier rebond à moins de 62 cm du filet
const FIN = .50; // un coup gagnant adverse laisse deux fois moins de temps
const plat = g => Math.abs(g.y) < .5 * Math.abs(g.x); // le doigt court sur le côté : il rejoint la balle, il ne frappe pas
// ===== MOTEUR DE MATCH =====
class Game {
  constructor(o = {}) {
    this.rnd = o.rnd || Math.random; this.gear = gearSum(); this.srv = null; this.emit = o.emit || (() => { }); this.aspect = 2.16;
    this.r = { x: .5, y: 1.35, px: .5, py: 1.35, down: false }; this.tr = []; this.state = 'idle'; this.opp = { x: 0, z: -1.85 }; this.ball = { x: 0, y: -5, z: 0 }; this.now = 0; this.t = 0; this.cfg = OPPS[0];
  }
  g() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) / 1.5; }
  start(i, first, tier) {
    this.mode = 'match'; this.tier = tier | 0; const c0 = OPPS[i]; const k = Math.min(5, this.tier); const cb = this.tier ? { ...c0, ...GOLD[c0.id].set } : c0; this.cfg = this.tier ? { ...cb, gs: cb.gs + .01 + .02 * k + (cb.gsx || 0), read: Math.min(1, c0.read + .15 * k), speed: cb.speed + .06 * k, pow: Math.min(1, cb.pow + .05 * k), pun: cb.pun + .05 * k, tol: c0.tol - .02 * k, err: c0.err * .85 } : c0; this.oi = i; this.score = [0, 0]; this.first = first ?? 0;
    this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.opp.x = 0; this.opp.z = this.cfg.bz; this.hist = []; this.lastSp = null; this.guess = null; this.nextPoint();
  }
  startTuto() { this.mode = 'tuto'; this.cfg = { ...OPPS[0], id: 'robot', name: 'Le lance-balles', gs: .62, tol: 1.1 }; this.try = 0; this.opp.x = 0; this.opp.z = -1.85; this.score = [0, 0]; this.step = 0; this.ok = 0; this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.cal = null; this.mes = { n: [], f: [], c: [], d: [], tau: [] }; this.emit('tuto', { step: 0, ok: 0 }); this.nextPoint(); }
  server() { const n = this.score[0] + this.score[1], d = Math.min(...this.score) >= CFG.target - 1; return (this.first + (d ? n : n >> 1)) % 2; }
  nextPoint() { this.subis = 0;
    this.guess = null; this.blk = 0; this.dc = 0; this.rally = 0; this.path = null; this.plan = null; this.trail0 = 0; this.wait = null; this.pend = null; this.buf = null; this.slow = 1; { const q = this.mode === 'match' && this.hist ? this.predict() : null; this.oppGoal = { x: q && q.habit ? q.x * .35 * q.k * this.cfg.read : 0, z: this.cfg.bz }; }
    if (this.mode === 'tuto') { this.state = 'oppserve'; this.t = 0; this.tServe = 1.1; this.oppGoal = null; this.ball = this.handBall(); this.emit('toss', { t: this.tServe }); return; }
    const s = this.server(); this.emit('serve', { who: s });
    if (s === 0) { this.state = 'myserve'; this.t = 0; this.ball = { x: .12, y: 1.02, z: 1.55 }; }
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
  amorti(b, tx, d, T, sp, clear, e, rate) {
    const a = this.path.at(Math.max(0, this.t - .012)), z = this.path.at(this.t), vin = Math.max(.3, (z.z - a.z) / .012 * (this.mode === 'duel' ? this.inK || 1 : 1)), lim = vin * .93; let v = null;
    for (let i = 0; i <= 16; i++) { const k = i / 16; v = solve(b, tx, -lerp(d, Math.min(d, .3), k), lerp(T, Math.max(T, .95), k), sp, lerp(clear, Math.min(clear, .05), k)); if (-v.z <= vin * e || (i >= 9 && -v.z <= lim)) break; } // d'abord bien amortie ; sinon juste sous la vitesse d'arrivée
    this.mou = false; if (-v.z > lim) { this.mou = true; const q = lim / -v.z; v = { x: v.x * q, y: v.y, z: v.z * q }; } // balle presque morte : sans pousser, elle ne repasse pas
    if (rate) v.y *= .45; // trop de blocs de suite : elle finit dans le filet
    return v;
  }
  arret(p, ms) { // le doigt a glissé jusqu'à la balle et s'y est arrêté : la raquette est posée, ce n'est pas une frappe de côté
    if (!p.g || Math.abs(p.g.y) > Math.abs(p.g.x)) return; const a = this.tr, l = a.length - 1; if (l < 2) return; let i = l; while (i > 0 && ms - a[i][0] < 30) i--;
    const d = Math.max(.008, (a[l][0] - a[i][0]) / 1000), v = Math.abs(a[l][1] - a[i][1]) / d, au = (a[l][1] - p.bx) * Math.sign(p.g.x); if (v < .6 && au < .075) { p.cote = false; p.vers = null; p.pose = true; }
  }
  allure() { const r = this.rally; return 1 + Math.min(.16, r * .012) + (this.mode === 'match' ? clamp((r - 12) * .02, 0, .5) : 0); } // après 12 frappes, l'échange s'emballe
  held() { return this.r.down || this.now - (this.r.up || -1e9) < 130; } // un geste lâché compte encore un instant
  avance(dt, ms) { // pas de temps fixe (120 Hz) : le jeu se comporte pareil sur un écran à 60, 90 ou 120 images par seconde
    const H = 1 / 120; this.acc = Math.min(.1, (this.acc || 0) + dt); const n = Math.floor(this.acc / H + 1e-6); if (!n) return; this.acc -= n * H; const r = this.r, x0 = r.px, y0 = r.py, x1 = r.x, y1 = r.y;
    for (let i = 0; i < n; i++) { r.px = lerp(x0, x1, i / n); r.py = lerp(y0, y1, i / n); r.x = lerp(x0, x1, (i + 1) / n); r.y = lerp(y0, y1, (i + 1) / n); this.update(H, ms - (n - 1 - i) * H * 1000); }
    r.x = x1; r.y = y1;
  }
  update(dt, ms) {
    this.fdt = Math.min(200, ms - this.now); this.now = ms; const r = this.r;
    if (this.state === 'idle' || this.state === 'over') { r.px = r.x; r.py = r.y; return; }
    if (this.pend) { // hitstop : on lit le geste
      const g = this.gesture(ms), p = this.pend; if (!p.serve && !p.cote && plat(g) && g.s > CFG.swipe * 1.4 && (r.x - p.bx) * Math.sign(g.x) > .10) { p.cote = true; p.g = g; this.loin = false; } if (p.cote && g.x * p.g.x < 0 && g.s > CFG.swipe * 1.4) p.g = g; if (g.s > CFG.swipe && p.g.s < CFG.swipe * .75 && !p.serve) p.tau += (ms - p.ms) / 1000 * this.cfg.gs + .03; if ((g.s > p.g.s && !(plat(g) && !plat(p.g))) || (g.y > CFG.swipe && p.g.y < 0) || (!p.serve && plat(p.g) && !plat(g) && (g.s > CFG.swipe * .75 || (g.s > .45 && g.y < -.75 * g.s)))) p.g = g;
      if (p.g.y < -.35 * p.g.s && p.g.s > CFG.swipe * .75 && !p.serve) { const b = this.ball, f = 1 - Math.exp(-dt * 26); if (b.z > 1.5) b.z += (1.5 - b.z) * f; if (b.y < .90) b.y += (.90 - b.y) * f; }
      r.px = r.x; r.py = r.y; this.moveOpp(dt * .3);
      if (ms - p.ms >= (p.g.y < -.35 * p.g.s && p.g.s > this.doux() * 1.6 && !p.serve ? 115 : CFG.hitstop)) { this.pend = null; if (p.serve) this.fireServe(p.g); else { this.demiTour(p, ms); this.arret(p, ms); this.firePlayer(p); } } return;
    }
    let sc = this.cfg.gs * this.allure(); this.slow = 1;
    if (this.state === 'point') this.slow = this.ptSlow || 1;
    sc *= this.slow * this.rate(); const n = Math.max(1, Math.ceil(dt / .009));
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
      const b = this.ball; b.y = 1.02 + Math.sin(this.t * 3) * .012; const p = project(b.x, b.y, b.z, this.aspect), g = this.gesture(ms);
      if (this.srv && g.y < -.2 * g.s) return; // élan vers le bas : on attend la vraie frappe
      if (this.held() && this.t > .25 && g.s > .8 && this.segDist(ax, ay, bx, by, p) < CFG.hitR * 1.15) { this.pend = { ms, g, serve: true }; this.emit('contact', { serve: true }); } return;
    }
    if (this.state === 'oppserve') { if (this.t < this.tServe) { if (this.mode === 'tuto') { this.ball = this.handBall(); return; } const h = this.handBall(), k = clamp((this.t - this.tServe + .62) / .62, 0, 1); this.ball = { x: h.x - .22 * k, y: h.y + 4 * .42 * k * (1 - k), z: h.z + .1 * k }; } else this.oppServe(); return; }
    if (!this.path) return;
    this.path.at(this.t, this.ball); const pa = this.path;
    while (this.ei < pa.ev.length && pa.ev[this.ei].t <= this.t) this.emit('ev', { ...pa.ev[this.ei++], live: this.state === 'rally' });
    if (this.state === 'point') { if (this.t > this.tNext) this.afterPoint(); return; }
    if (this.fault && this.t >= this.fault.t) return this.endPoint(this.fault.mine || this.by === 0 ? 1 : 0, this.fault.why);
    if (this.by === 0) { const p = this.plan; if (p && this.t >= p.tc) { if (p.kind === 'hit') return this.fireOpp(p); if (this.t >= p.tEnd) return this.endPoint(0, p.kind === 'whiff' ? 'whiff' : 'winner'); } return; }
    // à moi de jouer
    const w = this.wait; if (!w) return; const tau = this.t - w.tc - (this.cal ? this.cal.ms / 1000 * this.cfg.gs : 0), tol = this.cfg.tol;
    if (this.t < w.tb + .01) return; // pas de volée
    const p = project(this.ball.x, this.ball.y, this.ball.z, this.aspect); p.x = clamp(p.x, .05, .95); p.y = Math.min(p.y, this.aspect - .2); // sortie de l'écran, elle se joue au bord
    const pi = project(w.p.x, w.p.y, w.p.z, this.aspect);
    const d = this.segDist(ax, ay, bx, by, p), di = this.segDist(ax, ay, bx, by, pi), near = Math.min(d, di), g = this.gesture(ms), wide = this.wideK(p.x), R = CFG.hitR * Math.max(.88, tol) * (1 + .75 * wide);
    const through = g.s > .1 ? ((bx - p.x) * g.x - (by - p.y) * g.y) / g.s : 0;
    const cote0 = plat(g) && g.s > CFG.swipe * 1.4 && through > .07, cote = cote0 && tau >= 0; // geste à plat qui traverse la balle : une vraie frappe de côté (celui qui court s'arrête dessus)
    if (this.bc && (g.x * this.bc.g.x < 0 && g.s > .9 || ms - this.bc.ms > 300)) this.bc = null; // le doigt repart dans l'autre sens : c'était l'élan
    if (cote0 && !w.high && this.held() && near < R && tau < 0) { if (!this.bc || g.s > this.bc.g.s) this.bc = { ms, g }; }
    if (this.bc && tau >= 0) return this.contact(tau, this.bc.g, p.x + (bx - p.x) * .4, p.y + (by - p.y) * .4, p, ms, true);
    if (w.high && !this.pend) { // balle haute : un geste parti un peu tôt attend que la balle monte, puis smashe
      if (this.held() && near < R * 1.15 && (g.y > .5 * g.s || cote0) && g.s > CFG.swipe && tau < 0 && this.ball.y < 1.1 && (!this.elan || g.s > this.elan.g.s)) this.elan = { ms, g };
      if (this.elan && (ms - this.elan.ms > 450 || (g.y < -.5 * g.s && g.s > 1.2) || (plat(this.elan.g) && g.x * this.elan.g.x < 0 && g.s > .9))) this.elan = null;
      if (this.elan) { if (this.ball.y >= 1.07 || tau >= 0) return this.contact(Math.max(-.04, Math.min(.04, tau)), this.elan.g, p.x + (bx - p.x) * .5, p.y + (by - p.y) * .5, p, ms, plat(this.elan.g)); return; }
    }
    if (this.held() && near < R && g.s > (tau < -.05 ? 1.7 : CFG.swipe) && through > .025 && (!plat(g) || cote) && !(g.y < -.35 * g.s && (tau < -.05 || !this.fromAbove(ms, p.y)))) {
      if (tau < -.07 && d < R * .7 && g.y > 0 && !w.high) return this.contact(tau, g, bx, by, p, ms, cote); // prise tôt, juste après le rebond : la raquette est sur la balle, elle la joue
      if (tau >= -.07) return this.contact(tau - through / g.s * this.cfg.gs, g, bx, by, p, ms, cote); this.buf = { ms, g }; // trop tôt pour frapper : c'est peut-être l'élan
    }
    if (this.buf && (ms - this.buf.ms > 420 || (near < R * .5 && g.s < .6) || (g.y < -.35 * g.s && g.s > .4))) this.buf = null; // le doigt s'est posé sur la balle : il bloque
    if (this.buf && tau >= .05) return this.contact(-.1, this.buf.g, bx, by, p, ms); // il n'a rien refait : frappe trop tôt
    if (this.held() && tau >= 0 && g.s > this.doux() && g.y < -.75 * g.s && near < R * .8 && this.fromAbove(ms, p.y, 300, .06)) return this.contact(tau, g, bx, by, p, ms); // descente douce : amortie
    if (this.held() && tau >= (g.s > .35 ? .07 : .045) && near < R * (tau < .12 ? .5 : 1)) return this.contact(tau, g, bx, by, p, ms);
    if (this.held() && tau > CFG.late && d < R * 1.1) return this.contact(tau, g, bx, by, p, ms); // reprise loin derrière la table
    if (this.held() && tau < -.03 && !w.high && g.s < .25 && d < R * .45 && di > R * .8) return this.contact(tau, { x: 0, y: 0, s: 0 }, bx, by, p, ms); // raquette posée devant, dès le rebond
    if (this.held() && tau >= .06 && near < R * CFG.allonge && this.versBalle(ms, p)) { this.loin = true; this.contact(tau, { x: 0, y: 0, s: 0 }, bx, by, p, ms); this.pend.vers = g; return; } // tendu au maximum : la raquette touche quand même
    if ((this.fin === 'smash' && this.mode === 'match' && this.subis > 3 && tau > .06) || this.t > Math.max(w.tL, w.tc + CFG.late * Math.max(.92, tol)) || this.t > w.tMax) { this.wait = null; this.fault = { mine: true, t: Math.max(this.t, w.tEnd), why: this.r.down ? 'missed' : 'nofinger' }; }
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
    const sp = e === 'coupe' ? { t: -(.6 + .3 * s) * fx, s: 0 } : e === 'gauche' || e === 'droite' ? { t: .15, s: (e === 'gauche' ? -1 : 1) * (1.5 + .3 * s) * fx } : e === 'lift' ? { t: (.55 + .35 * s) * fx, s: 0 } : { t: .15 + .5 * s, s: clamp(g.x / 4, -.6, .6) };
    sp.t = clamp(sp.t, -1.1, 1.3); sp.s = clamp(sp.s, -2, 2); // le premier rebond mange plus de la moitié de l'effet latéral
    this.isServe = true; const tx = clamp(Math.sin(a) * .8 + this.g() * .04, -.6, .6), p = { ...this.ball }, v = solveServe(p, tx, court ? (sp.t < -.4 ? -.62 : -.5) : -1.05, (court ? lerp(3.0, 3.8, s) : lerp(3.6, 5.2, s)) + (sp.t < -.4 ? (court ? .5 : 1.5) * -sp.t : 0), sp);
    this.planOpp(this.launch(0, p, v, sp), .2 + s * (court ? .1 : .3), this.mode === 'duel' ? sp : { t: sp.t * .8, s: sp.s * .5 }, null); this.isServe = false; this.rally = 1; this.stats.hits++; this.emit('hit', { by: 0, p: s, sp, q: 'service', pos: p });
  }
  firePlayer(o) {
    const L = this.mode === 'tuto' && TUTO[this.step], brut = o.g, sens = L && L.cal && (L.key === 'chop' ? brut.y < -.35 * brut.s : brut.y > 0) && brut.s > .3, g = sens ? { x: brut.x * L.vise / brut.s, y: brut.y * L.vise / brut.s, s: L.vise } : normal(brut, this.cal);
    const tau0 = o.tau, tau = tau0 < -.05 ? Math.max(-.1, -.05 + (tau0 + .05) * .3) : tau0, w = o.w, haute = !!(o.w && o.w.high), derriere = tau0 > CFG.late, inc = { t: Math.max(-1, this.spinIn.t), s: this.spinIn.s }, b = { ...this.ball }, A = Math.abs(tau), { v: gv, c: gc, e: ge, t: gt } = this.gear, qt = 1.05 * this.cfg.tol * (1 + (gc > 0 ? .06 : .075) * gc), side = g.s > .1 ? Math.abs(o.dx * -g.y - o.dy * g.x) / g.s / (1 + .3 * (o.wide || 0)) : 0, edge = g.s >= CFG.swipe * .75 && side > .062 * qt, q = (plat(g) && !o.cote) || g.s < CFG.swipe * .75 ? (A < .11 ? 1 : 0) : A < .025 * qt && side < .042 * qt ? 2 : A < .062 * qt * (g.y < -.35 * g.s ? 1.5 * (1 + .12 * gt) : 1) ? 1 : 0;
    const rush = (this.inP || 0) > .62; let panic = 0, soft = false, drop = false, popped = false, p, sp, tx, d, T, clear = .05, kind, aim = null, kill = false, soin = 0, sauve = false; const s = g.s, fx = Math.max(.3, 1 + CFG.gearFx * ge); // la raquette multiplie l'effet de tous les coups
    const loin = this.loin; this.loin = false; const course = (plat(g) && !o.cote) || !!o.pose;
    if (loin || course || (s < CFG.swipe * .75 && !(s > .45 && g.y < -.75 * s))) { kind = 'block'; p = .12; sp = { t: clamp(.15 + inc.t * -.15, -.2, .3), s: 0 }; tx = clamp(o.off * 2.4, -.35, .35) + this.g() * .12; d = .86; T = .44; clear = .04; const vg = o.vers || (course && s > CFG.swipe * 1.4 ? g : null); if (vg && vg.s > CFG.swipe && Math.abs(vg.x) > .4 * vg.s) tx = vg.x / vg.s * .42 + this.g() * .06; if (loin) { soft = true; clear = .22; T = .56; } }
    else {
      p = clamp((s - CFG.swipe * .75) / 3.2, 0, 1); const a = Math.atan2(g.x, Math.abs(g.y) + 1e-6); tx = clamp(Math.sin(a) * .92, -.62, .62); aim = course ? null : tx; // un geste à plat court après la balle, il ne vise pas
     
      if (g.y < -.35 * s) { // vers le bas : geste doux = amortie, geste appuyé = balle coupée longue
        kind = 'chop'; drop = s < CFG.dropS;
        if (drop) { // la qualité vient du toucher et de la balle reçue, jamais du hasard
          const late = clamp((A - .045) / (.085 * qt * (1 + .12 * gt)), 0, 1), fast = clamp(((this.inP || 0) - .55) / .45, 0, 1) * (q === 2 ? .35 : .6);
          soin = clamp(1 - .75 * late * late - .4 * clamp(side / (.09 * qt), 0, 1) - fast + .06 * gt, 0, 1); popped = soin < .3;
          const k = clamp((s - CFG.swipe) / (CFG.dropS - CFG.swipe), 0, 1); clear = lerp(.19, .012, Math.sqrt(soin)); d = lerp(.70, .30, soin) + .16 * k; T = lerp(.56, .47, soin);
          sp = { t: -.9, s: clamp(g.x / s, -1, 1) * .15 }; p = popped ? .08 : .15;
        } else { const k = clamp((s - CFG.dropS) / 2.2, 0, 1); popped = q === 0 || ((this.inP || 0) > .62 && q < 2); sp = { t: -(CFG.coupe[0] + CFG.coupe[1] * k), s: clamp(g.x / s, -1, 1) * .45 }; T = .47 - .05 * k; d = lerp(.80, 1.08, k); clear = popped ? .16 : .04; p = popped ? .08 : .2 + .13 * k; } }
      else { kind = 'drive'; const p0 = p; this.dc = 0; const up = clamp(g.y / s, 0, 1); sp = { t: CFG.lift[0] + up * (CFG.lift[1] + CFG.lift[2] * p), s: clamp(g.x / s, -1, 1) * (CFG.lat[0] + CFG.lat[1] * p) }; soft = ((!q && !(haute && A < .11)) || ((this.inP || 0) > .62 && this.rnd() < (q === 2 ? .10 : .55))); if (edge) { p *= .72; tx += (Math.sign(o.dx) || 1) * .16; } if (soft) { p *= .45; clear = this.mode === 'duel' ? .36 : .2; } if (rush) { if (this.mode === 'duel' && p0 > .6 && q < 2) panic = (p0 - .6) * 1.5; const k = q === 2 ? .8 : .5; tx *= q === 2 ? .95 : .8; p = Math.min(p, k * .75); } T = lerp(.56, .30, p); d = 1.0 + panic; }
    }
    if (this.fin && this.mode === 'match' && (q < 2 || this.finCause === 'contre') && kind !== 'chop' && !haute) { soft = true; clear = Math.max(clear, .2); p = Math.min(p, .2); T = Math.max(T, .52); tx *= .8; sauve = this.finCause || 'smash'; } // coup gagnant rattrapé : la balle revient, mais molle
    if (derriere) { soft = true; if (kind === 'chop') { drop = false; popped = true; } clear = Math.max(clear, .30); p = Math.min(p, .15); T = .66; d = .85; tx *= .7; sp = { t: .15, s: 0 }; sauve = this.finCause || 'smash'; } // reprise de loin : une chandelle, l'adversaire peut attaquer
    this.subis = sauve ? (this.subis || 0) + (sauve === 'contre' && this.cfg.contre >= .9 ? 2 : 1) : 0; // coups sauvés de suite : au quatrième, le smash est imparable
    const high = b.y >= (haute ? .98 : 1.07), smash = kind === 'drive' && high && !derriere && p > (haute ? .3 : .42);
    if (smash) { if (haute) { p = Math.max(p, .6); T = Math.min(T, lerp(.56, .30, p)); } T *= .80; sp.t = .35; }
    if (sauve && this.subis > 4 && this.rnd() < .25 * (this.subis - 4)) this.lache = true; // on ne défend pas indéfiniment
    const net = q === 2 && kind === 'drive' && !soft && p > .3; if (net) { T *= CFG.netT; p = Math.min(1, p + .1); } // une frappe parfaite prend l'adversaire de vitesse
    if (this.fin && this.mode === 'match' && q === 0 && this.rnd() < .5) kill = true; // sauvée de justesse : la balle revient haute
    let whyTip = null, rate = false; if (this.lache) { this.lache = false; if (kind === 'block') rate = true; else d += .6; whyTip = 'flood'; }
    {
      const wild = kind === 'drive' && p > .64 && q < 2 && !rush ? (p - .64) * (q ? high && this.mode !== 'duel' ? 1 : 1.9 : 2.6) : 0; d += wild; if (p > .72 && !rush && (q < 2 || this.mode === 'duel')) d += Math.abs(this.g()) * (p - .72) * 1.9; if (kind === 'drive') { T *= 1 - .042 * gv; if (!smash) sp.t = Math.min(1.8, sp.t * fx); sp.s = clamp(sp.s * fx, -1.5, 1.5); } else if (kind === 'chop') sp.t = Math.max(-1.4, sp.t * (drop ? 1 + .25 * (fx - 1) : fx)), sp.s *= fx; const st = this.cfg.strict * (1 - (gc > 0 ? .06 : .09) * gc + .04 * Math.max(0, gv)); tx += this.g() * (.05 + (2 - q) * .06) * st + tau * .6 * st + (kind === 'drive' || kind === 'block' ? inc.s * .16 * Math.max(0, ge) : 0); // un revêtement qui accroche prend aussi l'effet d'en face
      const pmax = lerp(.46, 1.1, clamp((b.y - .86) / .30, 0, 1)) - Math.max(0, -inc.t - .3) * .2, over = rush || (q === 2 && this.mode !== 'duel') ? 0 : Math.max(0, p - pmax);
      if (kind === 'drive' && !smash && p > pmax && !rush) { p = pmax; T = lerp(.56, .30, p); } d += Math.max(0, over - .1) * 2.0 + this.g() * (drop ? .02 : q === 2 ? .03 : .05 + (q ? 0 : .02)) * st; if (over > .2) whyTip = 'overpower'; else if (wild > .12 || panic > .1) whyTip = 'force'; else if (!q) whyTip = tau < 0 ? 'early' : 'late';
      this.blk = sauve ? this.blk || 0 : kind === 'block' ? (this.blk || 0) + 1 : soft || (kind === 'drive' && p < .3) || popped ? (this.blk || 0) + .5 : 0; const lim = this.cfg.gs < .8 ? 6 : 2; if (this.blk >= lim && this.mode !== 'tuto') this.emit('passif', { bloc: kind === 'block' }); if (this.blk > lim && this.rnd() < (kind === 'block' ? .42 * (1 - .15 * gt) : .13) * (this.blk - lim)) { whyTip = kind === 'block' ? 'passive' : 'flood'; if (this.mode === 'match' && this.cfg.kill && this.rnd() < this.cfg.kill) kill = true; else if (kind === 'block') rate = true; else d += .55; } if (inc.t < -.3 && kind !== 'chop') { const lift = clamp(Math.max(0, g.y) / 2.5, 0, 1), def = Math.max(0, -inc.t * .8 * (1 + .25 * ge) - lift - (q === 2 ? .4 : .14)); if (def > .05) { clear = -.09 - def * .12; whyTip = 'lift'; } else if (kind === 'drive') this.stats.lift++; }
    }
    if (kill) { d = .85; T = .66; clear = .34; tx *= .5; sp = { t: .1, s: 0 }; }
    let v = kind === 'block' ? this.amorti(b, clamp(tx, -.9, .9), d, T, sp, Math.max(clear, .02), Math.min(.92, CFG.rebond * (1 + .06 * gv - .04 * gt)), rate) : solve(b, clamp(tx, -.9, .9), -d, T, sp, Math.max(clear, .02));
    if (clear < 0) { // la balle coupée retombe : trajectoire abaissée sous la bande
      const f = flight(b, v, sp), drop = (f.ny - (TB.H + TB.NET + clear)); v.y -= drop * Math.abs(v.z) / b.z; }
    if (rate && whyTip !== 'passive') whyTip = 'flood';
    if (kind === 'block' && this.mou && whyTip !== 'passive' && whyTip !== 'flood') whyTip = 'mou';
    this.tip = whyTip; this.rally++; this.stats.hits++; this.stats.rally = Math.max(this.stats.rally, this.rally); if (kind === 'chop' && !this.fault) this.stats.cut++; if (q === 2) this.stats.perfect++;
    this.last = { tx, drop, soft: kind === 'block' || (kind === 'chop' && popped) || (kind === 'drive' && p < .3 && clear > .1), kind, smash, high, q, net, aim, kill, soin, popped, sauve };
    this.planOpp(this.launch(0, b, v, sp), p + (smash ? .25 : 0) + (kind === 'drive' ? .05 * gv : 0), sp, inc);
    if (this.mode === 'tuto') this.tutoHit(kind, g, tx, brut, tau, q);
    let ix = o.dx, iy = -o.dy; if (kind !== 'block' && g.s > .1) { const k = (ix * g.x + iy * g.y) / (g.s * g.s); ix -= k * g.x; iy -= k * g.y; } // la raquette traverse la balle : on garde le point de passage le plus proche
    this.emit('hit', { by: 0, imp: { x: ix / CFG.rPal, y: iy / CFG.rPal }, p, sp, q, kind, smash, pos: b, tau, soft, edge, drop, popped, soin, loin, derriere, vite: (this.inP || 0) > .62 });
  }
  tutoHit(kind, g, tx, brut, tau, q) {
    const s = TUTO[this.step]; if (!s) return; const M = this.mes; let trop = false, z = null;
    let good = !this.fault && (s.key === 'block' || (s.key === 'chop' || s.key === 'drop' ? kind === 'chop' : kind === 'drive' && (s.key !== 'side' || Math.abs(tx) > .3)));
    if (s.key === 'drop') { const e = this.path.ev.find(e => e.type === 'table'); z = e && e.side < 0 ? -e.z : null; good = good && this.last.drop && z !== null && z <= ZONE; }
    if (s.cal === 'd' && good && M.c.length && brut.s > mediane(M.c) * .7) { good = false; trop = true; }
    if (s.cal && good) M[s.cal].push(brut.s); if (kind === 'drive' && !plat(brut) && Math.abs(tau) < .1) M.tau.push(tau);
    this.try = (this.try || 0) + 1; if (good) this.ok++; this.emit('tuto', { step: this.step, ok: this.ok, good, trop, z });
    if (this.ok >= s.n || this.try >= 7) { this.try = 0; this.step++; this.ok = 0; this.stepUp = true; const t = TUTO[this.step]; if (t && t.key === 'drop') { this.cal = reglage(M, this.cfg.gs); this.emit('regle', this.cal); } }
  }
  // --- l'adversaire : il décide dès ma frappe s'il peut y être ---
  endPoint(who, why) {
    this.state = 'point'; this.ptSlow = 1; const L = this.last;
    if (this.mode === 'tuto') { this.tNext = this.t + .7; this.emit('point', { who, why, tuto: true, tip: this.tip }); return; }
    this.score[who]++; this.stats.points++; let label = why, tip = this.tip;
    if (who === 0) { if (why === 'winner' || why === 'whiff') { this.stats.win++; if (L && L.smash) this.stats.smash++; label = this.wrong ? 'wrong' : L && L.smash ? 'smash' : 'winner'; if (this.wrong && who === 0) this.stats.wrong++; this.ptSlow = .55; } else label = 'oppfault'; }
    else { this.stats.faults[why] = (this.stats.faults[why] || 0) + 1; }
    this.tNext = this.t + (this.ptSlow < 1 ? .85 : 1.15); this.tip = null; this.emit('point', { who, why, label, tip, fin: who === 1 && (why === 'missed' || (tip === 'flood' && this.finCause === 'contre')) ? (this.finCause === 'contre' ? 'contre' : this.fin) : null, puis: this.fin === 'smash', side: this.finSide, alt: this.finAlt, rally: this.rally, score: [...this.score] });
  }
  afterPoint() {
    if (this.mode === 'tuto') { if (this.stepUp) { this.stepUp = false; if (this.step >= TUTO.length) { this.state = 'over'; this.emit('tutoend'); return; } this.emit('tuto', { step: this.step, ok: 0 }); } this.last = null; this.nextPoint(); return; }
    const [a, b] = this.score; if (Math.max(a, b) >= CFG.target && Math.abs(a - b) >= 2) { this.state = 'over'; this.emit('end', { win: a > b, score: [a, b], stats: this.stats }); return; } this.nextPoint();
  }
  isMatchPoint() { const [a, b] = this.score || [0, 0], T = CFG.target - 1; return a >= T && a > b ? 0 : b >= T && b > a ? 1 : -1; }
}
// ===== CERVEAU : comment un adversaire lit, se place et frappe. Ces méthodes s'ajoutent à Game =====
const CERVEAU = {
  moveOpp(dt) { const o = this.opp, g = this.oppGoal; if (!g) return; const dx = g.x - o.x, dz = g.z - o.z, d = Math.hypot(dx, dz), s = Math.min(d, (g.s || this.cfg.speed * .75) * dt); if (d > 1e-4) { o.x += dx / d * s; o.z += dz / d * s; } },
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
    const avail = Math.max(.05, w.tc - c.react - (!dropped && pw > .3 && o.z > -1.5 ? .09 : 0) - (this.wrong ? (c.eq ?? .10) + .06 * c.read : 0) - (sm ? .10 * (1 - c.sr) - .068 * Math.max(0, c.sr - .5) * 2 : 0) + read * .16 - (this.last && this.last.net ? CFG.netLag : 0) - (dropped && !this.last.popped ? CFG.dropLag * this.last.soin * (1 - Math.max(read, guet)) * clamp((-1.4 - o.z) / .45, 0, 1) : 0)), can = c.speed * avail, strain = need / can;
    const gx = w.p.x + (w.p.x < o.x ? .33 : -.33), plan = { tc: w.tc, tEnd: w.tEnd, p: w.p, strain, pw, blk: sm && c.sr > .8, read: read > .5 || (dropped && o.z > -1.5), easy: need < .12 && pw < .75 && sp.t > -.3 };
    this.oppGoal = { x: gx, z: tz, s: clamp(Math.hypot(gx - o.x, tz - o.z) / Math.max(.08, w.tc - .07), .4, strain > 1 ? c.speed * 1.05 : c.speed * 1.9) };
    this.oppRead = plan.read; if (plan.read) this.emit('read'); const smart = this.lastOppIn == null ? 0 : Math.abs(sp.t - this.lastOppIn); this.lastOppIn = sp.t;
    const PW = sm => Math.max(0, pw - (sm ? .35 * c.sr : 0) - .35), diff = PW(sm) * .55 + Math.max(0, smart - .45) * .24 * c.vs + Math.abs(sp.s) * .12, late = Math.max(0, strain - .5) * .75;
    const calm = 1 - Math.max(this.last && this.last.kind === 'block' ? .8 : 0, read * .85, sm ? c.sr * .7 : 0); const pe = calm * (c.err * (this.rally < 3 ? .5 : 1) + (diff + late) * (.06 + c.err * 5) + (this.last && this.last.soft ? 0 : Math.max(0, this.rally - 12) * .007));
    if (strain > 1) plan.kind = strain < 1.45 ? 'whiff' : 'none';
    else { plan.kind = 'hit'; const u = this.rnd(); plan.bad = u < pe; plan.weak = !plan.bad && !(this.last && this.last.soft) && (strain > .6 + read * .3 || (read < .5 && this.rnd() < calm * (diff * 1.1 + .03 + Math.min(.3, Math.max(0, this.rally - 8) * .02)))); if (!plan.bad && this.last && this.last.kind === 'block' && this.last.q && this.blk === 1 && (this.inP || 0) > .6 && this.rnd() < .35) plan.weak = true; if (!plan.bad && dropped && !this.last.popped && this.rnd() < .5 * this.last.soin * (1 - Math.max(read, guet))) plan.weak = true; if (plan.bad && pw > .85 && this.rnd() < .5) plan.kind = 'whiff'; }
    { // un gros effet gêne l'adversaire, surtout s'il change d'un coup à l'autre ; toujours le même, il s'y fait
      const gros = clamp(Math.max(0, Math.abs(sp.t) - .85) * .6 + Math.max(0, Math.abs(sp.s) - .5) * .7, 0, .8), v = this.lastSp, neuf = !v || Math.abs(v.t - sp.t) + Math.abs(v.s - sp.s) > .8 ? 1 : .15; this.lastSp = { t: sp.t, s: sp.s };
      if (plan.kind === 'hit' && !plan.bad && !plan.weak && !dropped && gros > 0 && this.rnd() < gros * neuf * CFG.gene * (1 - .35 * c.sr)) { plan.gene = true; if (this.rnd() < .25) plan.bad = true; else plan.weak = true; } }
    const soft = this.last && this.last.soft; if (plan.kind === 'hit' && !plan.weak && (plan.read || plan.blk || c.pow >= .5 || (plan.easy && c.pun > .8) || (soft && c.pun > .8))) plan.side = this.rnd() < .65 ? -Math.sign(this.r.x - .5 || 1) : Math.sign(this.r.x - .5 || 1); plan.u = this.rnd();
    if (plan.kind === 'hit' && this.last && (this.last.kill || (this.last.sauve && c.kill && this.rnd() < c.kill + .15 * (this.subis - 1)))) { plan.bad = plan.weak = false; if (this.last.sauve && this.rnd() < .12 * (this.subis - 3)) plan.bad = true; else { plan.fin = 'smash'; plan.cause = this.last.sauve || 'smash'; } }
    else if (plan.kind === 'hit' && !plan.bad && c.contre && !dropped && ok && gu.habit && !gu.sursis && strain < .8 && this.rnd() < c.contre * gu.k * (gu.alt ? c.alt ?? 1 : .6)) { plan.weak = false; plan.fin = 'contre'; this.finSide = gu.centre ? 2 : Math.sign(gu.x); this.finAlt = !!gu.alt; }
    else if (plan.kind === 'hit' && c.contre && dropped && guet > .3 && strain < .9 && this.rnd() < Math.min(.85, .9 * c.contre * guet)) { plan.bad = plan.weak = false; plan.fin = 'contre'; plan.guet = true; this.finSide = 0; this.finAlt = false; }
    if (plan.fin) { plan.side = -Math.sign(this.r.x - .5 || 1); plan.u = 1; } this.plan = plan; this.emit('plan', plan);
  },
  fireOpp(pl) {
    const c = this.cfg, b = { ...this.ball }, r = this.rnd; let tx, d = lerp(.85, 1.05, r()), T, sp, clear = .05, smash = false;
    const side = pl.side ? pl.side : r() < .62 ? -Math.sign(this.r.x - .5 || 1) : (r() < .5 ? -1 : 1); const soft = this.last && this.last.soft, att = pl.weak ? 0 : clamp(Math.max(pl.read ? .6 : pl.blk ? .4 : 0, pl.easy ? .5 * c.pun : 0, soft ? .6 * c.pun : 0), 0, .7); tx = side * Math.max(pl.u ?? r(), Math.min(1, att * 1.7)) * c.place * .62;
    const u = r(); if (u < c.back * (pl.read ? .4 : 1)) sp = { t: -(.5 + r() * .4), s: 0 }; else sp = { t: c.top * (.6 + r() * .5), s: 0 }; if (r() < c.side) sp.s = (r() < .5 ? -1 : 1) * (.34 + r() * .28);
    const pw = clamp(c.pow * (.6 + r() * .7) + (this.last && this.last.kind === 'block' ? .12 : 0) + att, 0, 1); if (att > .3) { sp = { t: .85, s: sp.s * .5 }; d = lerp(1.0, 1.18, r()); } T = sp.t < -.3 ? .50 : lerp(.60, .32, pw) - att * .18;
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
    this.fin = pl.fin || null; this.finCause = pl.fin === 'contre' ? 'contre' : pl.cause || null; this.inP = smash || pl.fin ? 1 : pl.weak ? 0 : pw; this.rally++; this.stats.rally = Math.max(this.stats.rally, this.rally); this.wait = this.launch(1, b, v, sp); if (this.wait) { this.wait.high = this.wait.p.y >= 1.07; }
    { const q = this.guess = this.predict(), cle = q && q.habit ? (q.alt ? 'alt' : q.centre ? 'centre' : q.x < 0 ? 'g' : 'd') : null; if (q && cle && cle !== this.averti && c.contre) { q.sursis = true; this.emit('attend', { x: q.x, alt: !!q.alt, centre: !!q.centre }); } this.averti = cle; const h = q ? q.k * c.read : 0; this.oppGoal = { x: lerp(this.opp.x * .25 + tx * .15, q ? q.x + (q.x < 0 ? .3 : q.x > 0 ? -.3 : 0) : 0, h * .85), z: lerp(c.bz, -1.12, this.dropRate()), s: c.speed * (.8 + h * .35) }; } this.emit('hit', { by: 1, p: pw, sp, smash, weak: pl.weak, pos: b });
  },
  oppServe() {
    const c = this.cfg, r = this.rnd, b = { ...this.ball };
    if (this.mode === 'tuto') { const s = TUTO[Math.min(this.step, TUTO.length - 1)], sp = { t: s.spin, s: 0 }; this.isServe = false; const v = solve(b, s.x[this.ok % 2], .92, .66, sp, .1); this.rally = 0; this.wait = this.launch(1, b, v, sp); this.emit('hit', { by: 1, p: .1, sp, pos: b }); return; }
    const sp = { t: r() < c.back ? -.6 : c.top * .6, s: r() < c.side ? (r() < .5 ? -.45 : .45) : 0 }, tx = (r() * 2 - 1) * c.place * .5;
    this.guess = this.predict(); this.isServe = true; let sv = solveServe(b, tx, .95, lerp(3.7, 4.7, c.pow), sp), stx = tx; for (let i = 0; i < 4; i++) { const pa = simulate(b, sv, sp, 1.8), q = pa.at(firstZ(pa, CFG.zc, 1, .1)); if (Math.abs(q.x) <= .6) break; stx -= Math.sign(q.x) * (Math.abs(q.x) - .56); sv = solveServe(b, stx, .95, lerp(3.7, 4.7, c.pow), sp); } this.wait = this.launch(1, b, sv, sp); this.isServe = false; if (this.wait) this.wait.high = false; this.rally = 1; this.inP = .2; this.fin = null; this.last = null; this.lastOppIn = null; this.emit('hit', { by: 1, p: .2, sp, serve: true, pos: b });
  },
};
Object.assign(Game.prototype, CERVEAU);
// ===== DUEL EN LIGNE : chaque téléphone est « moi » en bas, la balle de l'autre arrive en miroir =====
// Celui qui frappe envoie sa trajectoire ; celui qui reçoit dit s'il l'a ratée. Le délai du réseau est caché dans le vol de la balle.
const DUEL = { id: 'duo', name: '', gs: .92, tol: .86, strict: 1.25, speed: 2, react: .2, bz: -1.85, read: 0, sr: 0, pun: 0, vs: 1, err: 0, place: .8, pow: .3 };
const num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b), r4 = v => Math.round(v * 1e4) / 1e4;
class Duel extends Game {
  constructor(o) { super(o); this.send = o.send || (() => { }); this.rtt = 120; }
  startDuel(first) { this.mode = 'duel'; this.cfg = DUEL; this.oi = -1; this.tier = 0; this.first = first; this.score = [0, 0]; this.seen = 0; this.out = 0; this.rx = null; this.remote = { x: 0, y: 1 };
    this.stats = { rally: 0, perfect: 0, smash: 0, cut: 0, wrong: 0, win: 0, lift: 0, hits: 0, faults: {}, points: 0 }; this.opp.x = 0; this.opp.z = -1.85; this.hist = []; this.guess = null; this.nextPoint(); }
  get pt() { return this.score[0] + this.score[1]; }
  nextPoint() { super.nextPoint(); if (this.mode === 'duel') { this.oppGoal = null; this.tail = null; if (this.state === 'oppserve') this.tServe = Infinity; } }
  msg(o) { this.send({ n: ++this.out, pt: this.pt, sc: [...this.score], ...o }); }
  // temps réel (ms) entre la frappe et l'instant idéal de l'autre, identique sur les deux téléphones
  heat() { return clamp((this.rally - 2) / 8, 0, 1.7); } // l'échange s'emballe : balles plus rapides, moins de temps
  pace(path, w, hard) { const gs = this.cfg.gs * (1 + Math.min(.16, this.rally * .012)) * (1 + .3 * this.heat()), q = path.at(w.tc), off = Math.abs(project(q.x, 1, CFG.zc, 2.16).x - .5), real = w.tc / gs, need = Math.max((CFG.tMin + CFG.tSide * off) * (hard ? .58 - .08 * this.heat() : .84 - .26 * this.heat()), ((hard ? CFG.tVif : CFG.tHumain) + CFG.tCourse * off) * (1 - .22 * this.heat())); return { real, k: Math.min(1, real / need) }; }
  planOpp(w, pw, sp) { if (this.mode !== 'duel') return super.planOpp(w, pw, sp, null);
    const P = this.path.P, D = CFG.DT, b = this.launched, sm = !this.isServe && this.last && this.last.smash; this.plan = null; this.oppGoal = null; this.wrong = !!w && Math.abs(w.p.x + this.remote.x * 1) > .75;
    this.msg({ k: 's', p: [b.p.x, b.p.y, b.p.z].map(r4), v: [b.v.x, b.v.y, b.v.z].map(r4), sp: [r4(sp.t), r4(sp.s)], sv: this.isServe ? 1 : 0, f: this.fault ? [r4(this.fault.t), this.fault.why] : 0, pw: r4(Math.min(1, pw)), sm: sm ? 1 : 0, dt: Math.round(this.now - (this.tRecv || this.now)), r: this.rally });
    this.tSent = this.now; this.goal = w ? { tc: w.tc, ...this.pace(this.path, w, sm) } : null; }
  launch(by, p, v, sp) {
    if (by === 0 && this.mode === 'duel') for (let i = 0; i < 4; i++) { // jamais au ras de l'écran de l'autre
      const pa = simulate(p, v, sp, 1.9), e = pa.ev.filter(e => e.type === 'table' && e.side < 0)[0]; if (!e || Math.abs(e.x) > TB.W) break; const t = firstZ(pa, CFG.zc, -1, e.t); if (t > 1.9) break; const x = pa.at(t).x; if (Math.abs(x) <= .62) break; v = { ...v, x: v.x - Math.sign(x) * (Math.abs(x) - .58) / t }; }
    this.launched = { p, v }; return super.launch(by, p, v, sp); }
  rate() { if (this.mode !== 'duel' || this.state !== 'rally' || !this.path) return 1; const heat = 1 + .3 * this.heat(); if (this.by === 1) return (this.inK || 1) * heat;
    const g = this.goal; if (!g || this.fault) return 1; const k = heat * g.real / (g.real / g.k + this.rtt / 1000), left = (g.tc - this.t) / (g.tc * .12); return k * clamp(left, 0, 1); }
  update(dt, ms) { this.now = ms; if (this.mode === 'duel') this.pump(ms); super.update(dt, ms); }
  hear(m) { if (m && typeof m === 'object' && m.n > this.seen && (!this.rx || m.n > this.rx.n)) this.rx = m; }
  pump(ms) {
    const m = this.rx; if (!m || this.pend || this.state === 'over') return; this.rx = null; this.seen = m.n;
    const pt = num(m.pt, 0, 200) | 0; if (pt < this.pt) return;
    if (pt > this.pt) { const sc = Array.isArray(m.sc) ? m.sc : [0, 0]; this.score = [num(sc[1], 0, 99) | 0, num(sc[0], 0, 99) | 0]; this.nextPoint(); } else if (this.state === 'point') this.nextPoint();
    if (m.k === 'm') { if (this.state === 'rally' && this.by === 0) { this.t = Math.max(this.t, this.goal ? this.goal.tc : 0); super.endPoint(0, 'winner'); } return; }
    if (m.k === 'o') { if (this.state === 'rally') super.endPoint(1, 'long'); return; }
    if (m.k !== 's') return;
    if (this.tSent && !m.sv) { const x = ms - this.tSent - num(m.dt, 0, 9000); if (x > 0 && x < 3000) this.rtt = clamp(this.rtt * .7 + x * .3, 20, 900); }
    const a = m.p || [], v = m.v || [], q = m.sp || [], p = { x: -num(a[0], -2, 2), y: num(a[1], .3, 2.5), z: -num(a[2], -.2, 2.6) }, prev = { ...this.ball };
    this.rally = num(m.r, 1, 999) | 0; this.isServe = !!m.sv; const sp = { t: num(q[0], -2, 2), s: -num(q[1], -2, 2) };
    const w = this.launch(1, p, { x: -num(v[0], -20, 20), y: num(v[1], -12, 12), z: -num(v[2], -25, 5) }, sp); this.isServe = false; this.tRecv = ms; this.inP = m.sm ? 1 : Math.min(1, num(m.pw, 0, 1) + .5 * this.heat()); this.inK = 1; this.stats.rally = Math.max(this.stats.rally, this.rally);
    if (m.f) { this.fault = { t: num(m.f[0], .05, 3), why: String(m.f[1]).slice(0, 8) }; this.wait = null; } else if (w) { this.fault = null; this.wait = w; w.high = w.p.y >= 1.07 && !m.sv; this.inK = this.pace(this.path, w, !!m.sm).k; } else { this.msg({ k: 'o' }); }
    this.tail = prev.y > 0 && Math.hypot(prev.x - p.x, prev.z - p.z) < 1.6 ? { x: prev.x - p.x, y: prev.y - p.y, z: prev.z - p.z } : null;
    this.emit('hit', { by: 1, p: num(m.pw, 0, 1), sp, smash: !!m.sm, serve: !!m.sv, pos: p, duel: true });
  }
  endPoint(who, why) { if (this.mode === 'duel' && who === 1 && this.by === 1 && this.fault && this.fault.mine) this.msg({ k: 'm' }); super.endPoint(who, why); }
  tick(dt, ...a) { super.tick(dt, ...a); if (this.mode === 'duel' && this.by === 1 && this.tail && this.state === 'rally' && this.t < .16) { const k = (1 - this.t / .16) ** 2; this.ball.x += this.tail.x * k; this.ball.y += this.tail.y * k; this.ball.z += this.tail.z * k; } }
  moveOpp(dt) { if (this.mode !== 'duel') return super.moveOpp(dt); const o = this.opp, k = 1 - Math.exp(-dt * 14); o.x += (-this.remote.x - o.x) * k; o.y = (o.y || 1) + (this.remote.y - (o.y || 1)) * k; o.z += (-1.85 - o.z) * k; }
  waiting(ms) { return this.mode === 'duel' && ((this.state === 'rally' && this.by === 0 && !this.fault && ms - this.tSent > 2600) || (this.state === 'oppserve' && this.t > 9)); }
}
// ===== REVUE DE MATCH : ce que tes frappes racontent (calcul pur, sans affichage) =====
const pct = v => Math.round(v * 100), part = (a, n) => n ? a / n : 0, fois = n => n + (n > 1 ? ' points' : ' point');
function atterrit(path, fault) { // où ma balle touche la table, ou l'endroit où elle la dépasse
  if (!path || (fault && fault.why === 'net')) return null; const e = path.ev.find(e => e.type === 'table' && e.side < 0); if (e) return { x: e.x, z: e.z };
  let q = null; for (let t = .05; t < 1.8; t += .02) { const p = path.at(t); if (p.z < 0) { q = p; if (p.y <= TB.H + TB.R) break; } } return q && { x: q.x, z: q.z };
}
function mesures(J) { // tout ce qu'un objectif peut viser
  const f = J.coups.filter(c => !c.service), geste = f.filter(c => c.kind !== 'block'), a = geste.filter(c => c.aim !== null).map(c => c.aim), s = a.map(v => Math.abs(v) > .18 ? Math.sign(v) : 0), n = s.length;
  let alt = 0; for (let i = 1; i < n; i++) if (s[i] && s[i] === -s[i - 1]) alt++;
  const G = part(s.filter(v => v < 0).length, n), D = part(s.filter(v => v > 0).length, n), perdu = w => J.points.filter(p => p.who === 1 && !p.fin && p.why === w).length;
  const T = f.filter(c => c.x !== null && c.x !== undefined), tg = part(T.filter(c => c.x < -.2).length, T.length), td = part(T.filter(c => c.x > .2).length, T.length);
  return { tombe: [tg, T.length ? 1 - tg - td : 0, td], n, gestes: geste.length, gauche: G, centre: n ? 1 - G - D : 0, droite: D, cote: Math.max(G, D), alt: part(alt, n - 1), tot: part(geste.filter(c => c.q === 0 && c.tau < 0).length, geste.length), tard: part(geste.filter(c => c.q === 0 && c.tau >= 0).length, geste.length), bon: part(geste.filter(c => c.q === 1).length, geste.length), parf: part(geste.filter(c => c.q === 2).length, geste.length), bloc: part(f.length - geste.length, f.length), long: perdu('long'), net: perdu('net'), contre: J.points.filter(p => p.who === 1 && p.fin === 'contre').length };
}
const BUT = { // sens : -1 = au plus, 1 = au moins
  cote: [-1, v => `Pas plus de ${pct(v)} % de frappes vers le même côté`], alt: [-1, () => 'Joue parfois deux fois de suite du même côté'], centre: [-1, v => `Moins de ${pct(v)} % de frappes au centre`],
  tot: [-1, v => `Moins de ${pct(v)} % de frappes trop tôt`], tard: [-1, v => `Moins de ${pct(v)} % de frappes trop tard`], parf: [1, v => `Au moins ${pct(v)} % de frappes parfaites`], bloc: [-1, v => `Moins de ${pct(v)} % de blocs`],
  long: [-1, v => v ? `Au plus ${v} ${v > 1 ? 'balles longues' : 'balle longue'}` : 'Aucune balle longue'], net: [-1, v => v ? `Au plus ${v} ${v > 1 ? 'filets' : 'filet'}` : 'Aucun filet'] };
const butTxt = b => BUT[b.k][1](b.v);
function butTenu(b, M) { if (!b || !BUT[b.k] || M.gestes < 8) return null; const v = M[b.k], ok = BUT[b.k][0] < 0 ? v <= b.v + 1e-6 : v >= b.v - .005; return { ok, vu: b.k === 'long' || b.k === 'net' ? String(v) : b.k === 'alt' ? '' : pct(v) + ' %' }; }
const cran = v => Math.round(v * 20) / 20; // objectifs ronds : 5 % en 5 %
function revue(J, tally, nom) {
  const M = mesures(J), pts = J.points, G = {}, P = {}, plus = (o, k) => o[k] = (o[k] || 0) + 1;
  for (const p of pts) if (p.who === 0) plus(G, p.label === 'wrong' ? 'Contre-pied' : p.label === 'smash' ? 'Smash' : p.label === 'winner' ? 'Hors de portée' : 'Faute adverse'); else plus(P, p.fin === 'contre' ? 'Contré' : p.fin === 'smash' ? 'Smash adverse' : { long: 'Trop longue', wide: 'À côté', net: 'Filet', short: 'Trop courte', missed: 'Balle manquée', nofinger: 'Balle manquée', serve: 'Service raté' }[p.why] || 'Autre');
  const tri = o => Object.entries(o).sort((a, b) => b[1] - a[1]), gagnes = tri(G), perdus = tri(P), cause = (tri(tally)[0] || [])[0] || null, cote = M.gauche > M.droite ? 'la gauche' : 'la droite';
  const tete = gagnes.find(g => g[0] !== 'Faute adverse'), tienne = tete && tete[1] >= 2 && tete[1] >= (G['Faute adverse'] || 0) * .4 ? tete : null;
  const force = tienne ? { 'Contre-pied': `Le contre-pied : ${fois(tienne[1])}, ${nom} partait du mauvais côté.`, Smash: `Le smash : ${fois(tienne[1])} sur balle haute.`, 'Hors de portée': `Tes coups gagnants : ${fois(tienne[1])} hors de portée.` }[tienne[0]] : G['Faute adverse'] >= 2 ? `La régularité : ${nom} a craqué sur ${fois(G['Faute adverse'])}.` : M.parf >= .35 ? `Ton timing : ${pct(M.parf)} % de frappes parfaites.` : null;
  // ce qui coûte des points : le fait, puis un objectif encore à atteindre
  const rythme = M.alt >= .7 && M.alt > M.cote, L = { lu: rythme ? `${nom} a compris ton rythme : tu changes de côté ${pct(M.alt)} % du temps.` : M.cote <= .6 ? `${nom} t’a contré${M.contre > 1 ? ` ${M.contre} fois` : ''}. Tu varies déjà bien : regarde où il se place avant de frapper.` : M.contre ? `${nom} t’a contré ${M.contre} fois : ${pct(M.cote)} % de tes frappes visaient ${cote}.` : `${nom} lisait tes coups : ${pct(M.cote)} % visaient ${cote}.`,
    centre: `${pct(M.centre)} % de tes frappes visaient le centre, là où ${nom} t’attend.`, tot: `${pct(M.tot)} % de tes frappes sont parties trop tôt : laisse le cercle se fermer.`, tard: `${pct(M.tard)} % de tes frappes sont parties trop tard : lance le geste avant la fermeture du cercle.`,
    flood: `Tu as souvent joué débordé. Une frappe parfaite te rend la main, tu en as réussi ${pct(M.parf)} %.`, defense: `Les balles rapides t’ont coûté cher : pose la raquette, puis réattaque.`, force: 'Tu frappais trop fort hors du bon moment : garde la force pour les balles bien prises.', passif: `${pct(M.bloc)} % de blocs : après deux de suite, réattaque.`, smash: `${nom} a bloqué tes smashs : place-les loin de lui.`,
    long: `${M.long} ${M.long > 1 ? 'balles trop longues' : 'balle trop longue'} : garde la force pour le cercle doré.`, net: `${M.net} ${M.net > 1 ? 'filets' : 'filet'} : sur cercle bleu, remonte franchement le geste.` };
  const V = { lu: rythme ? ['alt', .6] : ['cote', .6], smash: ['cote', .6], centre: ['centre', .3], tot: ['tot', Math.max(.05, cran(M.tot * .6))], tard: ['tard', Math.max(.05, cran(M.tard * .6))], passif: ['bloc', Math.max(.05, cran(M.bloc * .6))], long: ['long', M.long >> 1], net: ['net', M.net >> 1] };
  let but = V[cause] && { k: V[cause][0], v: V[cause][1] }; const r = but && butTenu(but, M); if (!but || !r || r.ok) but = { k: 'parf', v: Math.min(.8, cran(M.parf + .1)) };
  let d = 0; const fil = [0, ...pts.map(p => d += p.who ? -1 : 1)];
  return { M, gagnes, perdus, cause, force, faible: cause && perdus.length ? L[cause] || null : null, but, fil };
}
// ===== SAUVEGARDE ET SUIVI DE TEST =====
const $ = s => document.querySelector(s), KEY = 'contrepied1';
let sv = { med: {}, tuto: false, snd: true, log: [], sel: 0 };
try { sv = { ...sv, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
const info = i => sv.tier ? { ...OPPS[i], ...GOLD[OPPS[i].id] } : OPPS[i];
const COLORS = [['#d23a22', 'Rouge'], ['#24242a', 'Noir', 40], ['#2767b8', 'Bleu', 60], ['#2f8f57', 'Vert', 60], ['#d8559a', 'Rose', 60], ['#7a52b8', 'Violet', 60]];
const eq = () => (sv.eq = sv.eq || { bois: 'club', rev: 'lisse', mousse: 'moyenne', col: 0 }), beat = id => !!(sv.med[id] || [])[0];
const has = p => (!p.from && !p.price) || (p.from && beat(p.from)) || (sv.own || []).includes(p.id), nameOf = id => OPPS.find(o => o.id === id).name;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { } };
const track = (k, d = {}) => { sv.log.push({ k, at: Date.now(), ...d }); if (sv.log.length > 400) sv.log.shift(); save(); };
const mk = i => OPPS[i].id + '+'.repeat(sv.tier | 0), won = i => !!(sv.med[mk(i)] || [])[0], maxT = () => { let n = 0; while ((sv.med['iris' + '+'.repeat(n)] || [])[0]) n++; return n; }, circ = n => n < 1 ? 'Premier circuit' : n < 2 ? 'Circuit d’or' : 'Circuit d’or ' + n, open = i => i === 0 || won(i - 1);
addEventListener('error', e => track('erreur', { m: String(e.message).slice(0, 120) }));
// ===== AUDIO : tout est synthétisé =====
let AC, master, crowdG, noiseB;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => { }); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = sv.snd ? .9 : 0; master.connect(AC.destination);
    noiseB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = AC.createBufferSource(); n.buffer = noiseB; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .5; crowdG = AC.createGain(); crowdG.gain.value = .02; n.connect(f).connect(crowdG).connect(master); n.start();
  } catch (e) { AC = null; }
}
function noise(freq, q, vol, dur, at = 0, type = 'bandpass') { if (!AC) return; const t = AC.currentTime + at, s = AC.createBufferSource(); s.buffer = noiseB; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5, dur + .02); }
function tone(freq, vol, dur, at = 0, type = 'sine', to) { if (!AC) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02); }
const SFX = {
  drop() { noise(1900, 1.6, .22, .05); tone(520, .16, .05, 0, 'triangle', 380); },
  hit(p, back) { noise(back ? 2600 : 1500 + p * 900, 1.2, .5 + p * .7, back ? .12 : .05); tone(back ? 700 : 880 + p * 260, .35 + p * .3, .06, 0, 'triangle', 420); if (p > .7) tone(150, .6, .14, 0, 'sine', 60); },
  table() { tone(1240, .3, .045, 0, 'triangle', 900); noise(3200, 2, .25, .03); }, floor() { tone(520, .12, .05, 0, 'triangle', 300); }, net() { noise(500, .8, .5, .16, 0, 'lowpass'); },
  crowd(v) { for (let i = 0; i < 34 * v; i++) noise(1100 + Math.random() * 1700, 1.5, .10 * v + Math.random() * .06, .045, Math.random() * 1.5); noise(700, .6, .35 * v, 1.4); },
  ooh() { noise(380, 2.5, .4, .7); }, armed() { [523, 659, 784].forEach((f, i) => tone(f, .14, .4, i * .07)); }, ok() { tone(784, .16, .2); tone(1047, .16, .3, .1); }, heart() { tone(62, .7, .16); tone(56, .5, .2, .22); }
};
const buzz = m => { try { sv.snd && navigator.vibrate && navigator.vibrate(m); } catch (e) { } };
// état partagé entre les écrans
export const E = {
  scr: 'home',
  sel: Math.min(sv.sel | 0, OPPS.length - 1),
  foe: null,
  shake: 0,
  camK: 0,
  vueK: 0,
  t0: 0,
  hintT: 0,
  tally: {},
  J: { coups: [], points: [] },
  revJoue: () => { },
  svK: ''
};
// ===== RENDU : scène =====
const app = $('#app'), V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); app.prepend(R.domElement);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const S = new THREE.Scene(); S.background = new THREE.Color('#0d0a09'); S.fog = new THREE.Fog('#0d0a09', 9, 20);
const cam = new THREE.PerspectiveCamera(60, .5, .05, 40);
const mat = (c, r = .75, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, p = S, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; p.add(o); return o; };
function tex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
S.add(new THREE.HemisphereLight('#ffe9cf', '#a8705a', .75));
const spot = new THREE.SpotLight('#fff0d8', 78, 16, .62, .55, 1.7); spot.position.set(.6, 6.2, .8); spot.target.position.set(0, .4, -.7); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 2; spot.shadow.camera.far = 9; spot.shadow.bias = -.0012; spot.shadow.radius = 4; S.add(spot, spot.target);
const rimA = new THREE.DirectionalLight('#8fc3e6', 2.2); rimA.position.set(-4, 1.3, -6); S.add(rimA);
const rimB = new THREE.DirectionalLight('#ffb27a', 1.7); rimB.position.set(4.5, 1.1, -5); S.add(rimB);
const key = new THREE.DirectionalLight('#ffe7cc', .55); key.position.set(-1.5, 3, 5); S.add(key);
{ const e = new THREE.Scene(), P = new THREE.PMREMGenerator(R), box = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); }; e.background = new THREE.Color('#0b0807'); box('#fff0d8', 9, 0, 5, 0, 3, .1, 1.2); box('#ffd9a8', 6, 0, 3.4, 5, 4, .7, .1); box('#8fc3e6', 5, -5, 2, -2, .1, 2, 3); box('#ffb27a', 5, 5, 2, -2, .1, 2, 3); box('#5a1d12', 1, 0, -2, 0, 12, .1, 12); S.environment = P.fromScene(e, .03).texture; S.environmentIntensity = .45; P.dispose(); }
// sol rouge éclairé au centre
const floor = mesh(new THREE.PlaneGeometry(26, 26), mat('#5e1a11', .7, { map: tex(512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h * .46, 20, w / 2, h * .46, 190); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#a99'); g.addColorStop(1, '#322'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .07})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }) }), 0, 0, 0, S, false); floor.material.envMapIntensity = .12; floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
for (const [w, h, x, z] of [[7.4, .05, 0, -4.4], [7.4, .05, 0, 4.6], [.05, 9, -3.7, .1], [.05, 9, 3.7, .1]]) { const l = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#e9dcc3', roughness: .7 }), x, .004, z, S, false); l.rotation.x = -Math.PI / 2; }
// table
const table = new THREE.Group(); S.add(table);
const topTex = tex(512, 920, (c, w, h) => { c.fillStyle = '#0f4258'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#f5eddb'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.lineWidth = 2.5; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); });
const tt = mesh(new THREE.BoxGeometry(TB.W * 2, .03, TB.L * 2), [mat('#0b2c3b'), mat('#0b2c3b'), mat('#fff', .27, { map: topTex }), mat('#0b2c3b'), mat('#e9dcc3'), mat('#e9dcc3')], 0, TB.H - .015, 0, table); tt.receiveShadow = true;
for (const z of [-.95, .95]) { for (const x of [-.55, .55]) mesh(new THREE.CylinderGeometry(.028, .028, .74, 10), mat('#1a1614', .4, { metalness: .6 }), x, .37, z, table); mesh(new THREE.BoxGeometry(1.2, .05, .05), mat('#1a1614', .4, { metalness: .6 }), 0, .2, z, table); }
const netT = tex(256, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(12,14,16,.95)'; c.lineWidth = 1.4; for (let x = 0; x <= w; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }, [2, 1]);
const net = mesh(new THREE.PlaneGeometry(1.83, TB.NET, 24, 4), new THREE.MeshStandardMaterial({ map: netT, transparent: true, side: 2, color: '#9aa' }), 0, TB.H + TB.NET / 2, 0, table, false), band = mesh(new THREE.BoxGeometry(1.83, .016, .008), mat('#f7f0e0', .6, { emissive: '#554f45' }), 0, TB.H + TB.NET - .008, 0, table);
for (const x of [-.92, .92]) mesh(new THREE.CylinderGeometry(.012, .012, .2, 8), mat('#1a1614', .4), x, TB.H + .07, 0, table);
// séparations autour de l'aire de jeu
const adT = t => tex(1024, 128, (c, w, h) => { c.fillStyle = '#1c2a33'; c.fillRect(0, 0, w, h); c.fillStyle = '#4b5a61'; c.font = '700 74px BC,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((s, i) => c.fillText(s, w * (i + .5) / t.length, h / 2 + 4)); });
const bMat = [];
function boards(tx, x, z, ry, w) { const m = mat('#fff', .8, { map: adT(tx) }); bMat.push([m, tx]); const b = mesh(new THREE.BoxGeometry(w, .72, .05), [mat('#141b20'), mat('#141b20'), mat('#e0492f'), mat('#141b20'), m, m], x, .36, z, S, false); b.rotation.y = ry; }
boards([''], 0, -5.1, 0, 8.6); boards(['Balle neuve', 'Halle 7'], -4.1, -.6, Math.PI / 2, 9); boards(['Halle 7', 'Balle neuve'], 4.1, -.6, -Math.PI / 2, 9);
if (document.fonts) document.fonts.load('700 40px BC').then(() => bMat.forEach(([m, t]) => { m.map.dispose(); m.map = adT(t); })).catch(() => { });
// gradins vides dans l'ombre
for (let r = 0; r < 7; r++) { const y = .72 + r * .42, z = -6 - r * .7; mesh(new THREE.BoxGeometry(16, .42, .7), mat(r % 2 ? '#1d1614' : '#241b18', 1), 0, y - .2, z, S, false); mesh(new THREE.BoxGeometry(16, .018, .02), mat('#5c4438', .6), 0, y + .015, z + .35, S, false); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(.09, .03, .3), new THREE.MeshBasicMaterial({ color: '#6b4a2a' }), sd * 2.3, y + .03, z + .1, S, false); }
// faisceaux
const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { a: { value: .34 } }, vertexShader: 'varying float h;varying vec3 n;varying vec3 e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float a;varying float h;varying vec3 n;varying vec3 e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.);gl_FragColor=vec4(1.,.88,.7,1.)*a*f*h*h;}' });
{ const tm = mat('#2a2522', .6, { metalness: .5 }), lm = new THREE.MeshBasicMaterial({ color: '#fff3dc', fog: false, toneMapped: false }); for (const y of [4.02, 4.3]) mesh(new THREE.CylinderGeometry(.03, .03, 9, 8), tm, 0, y, -6.2, S, false).rotation.z = Math.PI / 2; for (let i = 0; i < 22; i++) { const m = mesh(new THREE.CylinderGeometry(.014, .014, .36, 6), tm, -4.4 + i * .42, 4.16, -6.2, S, false); m.rotation.z = i % 2 ? .75 : -.75; }
  [[-1.95, .28], [-1.12, .16], [1.12, -.16], [1.95, -.28]].forEach(([x, rz]) => { const g = new THREE.Group(); g.position.set(x, 3.86, -6.1); g.rotation.set(.16, 0, -rz); S.add(g); mesh(new THREE.CylinderGeometry(.1, .15, .26, 16), tm, 0, .06, 0, g, false); mesh(new THREE.SphereGeometry(.12, 16, 10), lm, 0, -.05, .02, g, false); const c = mesh(new THREE.ConeGeometry(1.0, 4.6, 28, 1, true), beamM, 0, -2.35, 0, g, false); c.renderOrder = 2; }); }
// ===== RENDU : les raquettes =====
const UP = v3(0, 1, 0), _d = v3(), _q = new THREE.Quaternion();
function racketMesh(front = '#c9341f', back = '#1a1614', grip = '#2b4a5c', w = 1, h = 1, wood_ = '#d3a566', sponge = 1) { // lame vers +y, manche vers -y, face avant vers +z
  const g = new THREE.Group(), rx = .079 * w, ry = .083 * h, head = (k, cutY) => { const p = [], a0 = Math.asin(Math.max(-1, cutY / (ry * k))); for (let i = 0; i <= 56; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 56; p.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k)); } return p; };
  const ex = (pts, d, bev) => { const G = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 1 }); G.translate(0, 0, -d / 2); return G; };
  const wood = head(1, -ry * .80), nk = [new THREE.Vector2(-.0165, -ry - .012), new THREE.Vector2(.0165, -ry - .012)]; mesh(ex([...wood, ...nk], .0042, .0008), mat(wood_, .55), 0, 0, 0, g); for (const z of [-1, 1]) mesh(ex(head(.98, -ry * .72), .0016 * sponge, .0003), mat('#f0c987', .9), 0, 0, z * (.0034 + .0008 * sponge), g);
  const f = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: front, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, .0046 + .0016 * sponge, g), b = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: back, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, -.0046 - .0016 * sponge, g);
  const hp = [[-.0135, .0], [-.0128, -.045], [-.0165, -.098], [.0165, -.098], [.0128, -.045], [.0135, 0]].map(q => new THREE.Vector2(...q)); mesh(ex(hp, .017, .0028), mat(grip, .5), 0, -ry + .004, 0, g); for (const z of [-.0117, .0117]) mesh(new THREE.BoxGeometry(.007, .088, .0012), mat('#efe2c6', .5), 0, -ry - .045, z, g); mesh(new THREE.CylinderGeometry(.0062, .0062, .0014, 20), mat('#e2b04a', .25, { metalness: .8 }), 0, -ry - .012, .0124, g).rotation.x = Math.PI / 2;
  g.userData = { f, b }; return g; }
// couleur, proportions et façon de bouger de chacun
const STYLE = { milo: { c: '#8c4f7c', g: '#3a2b3d', w: 1, h: 1, f: 2.1, a: .022, r: .10 }, ada: { c: '#2f9f96', g: '#efe6d2', w: 1.1, h: 1.08, f: 1.5, a: .03, r: .22 }, teo: { c: '#e2702a', g: '#1b1b1d', w: .98, h: .95, f: 6.5, a: .016, r: .06 }, suri: { c: '#7fae3c', g: '#3a2147', w: .95, h: 1.05, f: 2.6, a: .03, r: .55 }, viktor: { c: '#5f7f9f', g: '#1b1b1d', w: 1.12, h: 1.12, f: .9, a: .008, r: .02 }, duo: { c: '#2767b8', g: '#1f3f50', w: 1, h: 1, f: 2, a: .008, r: .08 }, iris: { c: '#e0a62e', g: '#17181b', w: 1, h: 1.03, f: 3.2, a: .02, r: .14 } };
class Player {
  constructor(o) { this.o = o; const s = this.s = STYLE[o.id]; this.root = new THREE.Group(); S.add(this.root); this.rk = racketMesh(s.c, '#1a1614', s.g, s.w, s.h, s.wd); this.root.add(this.rk); this.p = v3(0, 1, -1.6); this.q = new THREE.Euler(); this.sw = null; this.mood = 0; this.t = Math.random() * 9; this.vx = 0; this.px = 0; this.k = 1.9; this.spin = 0; }
  swing(tc, p, kind) { this.sw = { tc, p: v3(p.x, p.y, p.z), kind }; }
  update(dt, x, z, o) {
    this.t += dt; const s = this.s, t = this.t; this.vx += ((x - this.px) / Math.max(dt, .001) - this.vx) * Math.min(1, dt * 9); this.px = x;
    let ht = v3(x, 1.0 + Math.sin(t * s.f) * s.a * 1.4, z + .3), rx = -.08, ry = Math.sin(t * s.f * .5) * s.r, rz = -this.vx * .22, fast = 11, size = 2.15;
    if (o.at) { ht.set(o.at.x, o.at.y, z + .3); fast = 26; }
    if (o.menu) { ht.set(0, 1.36 + Math.sin(t * 1.4) * .02, -1.7); rx = -.06; ry = Math.sin(t * .8) * .75; rz = -.32; size = 3.3; }
    if (this.sw) { const w = this.sw, k = o.rt - w.tc, P = w.p, d = P.x < x ? -1 : 1, e = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q); if ((o.ended && k < -.05) || k > .42) this.sw = null; else {
      const wind = v3(P.x + d * .10, P.y - .20, P.z - .32), fol = v3(P.x - d * .16, P.y + .24, P.z + .20); fast = 42;
      if (k < -.12) { const q = e((k + .5) / .38); ht.lerp(wind, q); rx = -.08 + .55 * q; ry = d * .5 * q; rz = -d * .75 * q; } else if (k < 0) { const q = e((k + .12) / .12); ht.copy(wind).lerp(P, q); rx = .47 - .6 * q; ry = d * .5 * (1 - q); rz = -d * .75; } else if (k < .13) { const q = 1 - (1 - k / .13) ** 2; ht.copy(P).lerp(fol, q); rx = -.13 - .75 * q; rz = -d * (.75 - 1.1 * q); } else { const q = e((k - .13) / .29); ht.lerpVectors(fol, ht, q); rx = -.88 * (1 - q); rz = d * .35 * (1 - q); } } }
    if (this.mood > 0) { ht.y = 1.18 + Math.abs(Math.sin(t * 7)) * .16; this.spin += dt * 11; ry = this.spin; } else if (this.mood < 0) { ht.y = .92; rx = .5; rz = .9; } else this.spin = 0;
    this.p.lerp(ht, 1 - Math.exp(-dt * fast)); const m = 1 - Math.exp(-dt * (this.sw ? 38 : 12)); this.q.x += (rx - this.q.x) * m; this.q.z += (rz - this.q.z) * m; if (o.menu || this.mood > 0) this.q.y = ry; else { this.q.y = Math.atan2(Math.sin(this.q.y), Math.cos(this.q.y)); this.q.y += (ry - this.q.y) * m; } this.k += (size - this.k) * Math.min(1, dt * 7);
    this.rk.position.copy(this.p); this.rk.rotation.set(this.q.x, this.q.y, this.q.z, 'YXZ'); this.rk.scale.setScalar(this.k);
  }
  dispose() { S.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
// Entraînement : un lance-balles, sans visage ni caractère. Même interface que Player.
class Robot {
  constructor() { this.o = null; this.sw = null; this.mood = 0; this.t = 0; this.kick = 0; const g = this.root = new THREE.Group(); S.add(g); const cy = (a, b, h, m, x, y, z, p = g) => mesh(new THREE.CylinderGeometry(a, b, h, 28), m, x, y, z, p);
    const body = mat('#d9d0bf', .55), dark = mat('#2a2523', .6), red = mat('#c4432b', .5); cy(.035, .045, .80, dark, 0, .42, 0); cy(.26, .30, .05, dark, 0, .03, 0);
    this.head = new THREE.Group(); this.head.position.set(0, 1.05, 0); g.add(this.head); const h = this.head; const b = cy(.17, .17, .30, body, 0, 0, 0, h); b.rotation.z = Math.PI / 2; for (const x of [-.155, .155]) { const r = cy(.176, .176, .03, red, x, 0, 0, h); r.rotation.z = Math.PI / 2; }
    this.tube = cy(.052, .06, .24, dark, 0, 0, .22, h); this.tube.rotation.x = Math.PI / 2; const lip = cy(.062, .062, .03, red, 0, 0, .33, h); lip.rotation.x = Math.PI / 2; this.lip = lip;
    cy(.19, .07, .17, mat('#8f8678', .7, { transparent: true, opacity: .55, side: 2 }), 0, .25, 0, h); const bm = mat('#fff6e2', .5); [[0, 0], [.085, .02], [-.08, .03], [.03, .09], [-.04, -.08], [.06, -.07]].forEach(([x, z], i) => mesh(new THREE.SphereGeometry(.036, 14, 10), bm, x, .32 + (i % 2) * .02, z, h));
    this.led = mesh(new THREE.SphereGeometry(.022, 14, 10), new THREE.MeshBasicMaterial({ color: '#5b2a20', toneMapped: false }), 0, .12, .135, h, false); g.position.set(0, 0, -1.80); }
  swing() { }
  update(dt) { this.t += dt; const pre = G.state === 'oppserve' ? Math.max(0, 1 - (G.tServe - G.t) / .6) : 0; if (G.by === 1 && G.state === 'rally' && G.t < .05) this.kick = 1; this.kick *= Math.exp(-dt * 9); this.head.position.z = -.05 * this.kick + .012 * pre; this.head.rotation.x = -.10 * this.kick; this.led.material.color.set(pre > 0 ? '#ffcf6b' : '#5b2a20'); this.led.scale.setScalar(1 + pre * .5); }
  dispose() { S.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
// ===== RENDU : balle, traînée, raquette du joueur, repère =====
const ball = mesh(new THREE.SphereGeometry(.0245, 20, 14), mat('#fff6e2', .5, { emissive: '#ffe9c2', emissiveIntensity: .55 }));
const blobT = tex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const blob = mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 0, 0, 0, S, false); blob.rotation.x = -Math.PI / 2;
const TN = 26, tG = new THREE.BufferGeometry(), tP = new Float32Array(TN * 6), tC = new Float32Array(TN * 6); tG.setAttribute('position', new THREE.BufferAttribute(tP, 3)); tG.setAttribute('color', new THREE.BufferAttribute(tC, 3)); { const ix = []; for (let i = 0; i < TN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tG.setIndex(ix); }
const trail = new THREE.Mesh(tG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false, toneMapped: false })); trail.frustumCulled = false; S.add(trail);
const spinCol = s => s.t < -.3 ? [.2, .62, 1] : Math.abs(s.s) > .3 ? [.45, .95, .25] : s.t > .4 ? [1, .42, .12] : [.85, .78, .62];
const me = new THREE.Group(); S.add(me); let myR, hero;
function buildMine() { const e = eq(), c = (COLORS[e.col] || COLORS[0])[0], b = GEAR.bois.find(o => o.id === e.bois) || GEAR.bois[0], sp = { fine: .4, moyenne: 1, epaisse: 2.2 }[e.mousse] || 1, mk = () => { const r = racketMesh(c, c, '#1f3f50', 1, 1, b.col, sp); for (const k of ['f', 'b']) { const m = r.userData[k].material; m.emissive.set(c).multiplyScalar(.16); if (e.rev === 'picots') { m.roughness = .95; m.clearcoat = 0; } if (e.rev === 'adherent') { m.roughness = .3; m.clearcoat = .8; } if (e.rev === 'tendu') { m.roughness = .2; m.clearcoat = 1; } } return r; };
  for (const o of [myR, hero]) if (o) { o.parent.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } myR = mk(); myR.scale.setScalar(1.62); me.add(myR); hero = mk(); hero.scale.setScalar(2.7); hero.position.set(0, 1.56, -1.7); hero.visible = false; S.add(hero); }
buildMine();
const ringG = new THREE.RingGeometry(.088, .102, 48), rM = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, side: 2, fog: false, toneMapped: false });
const ringA = mesh(ringG, rM('#f3ead8'), 0, 0, 0, S, false), ringB = mesh(new THREE.RingGeometry(.094, .102, 48), rM('#f3ead8'), 0, 0, 0, S, false); ringA.renderOrder = ringB.renderOrder = 5; ringA.visible = ringB.visible = false;
const zone = new THREE.Mesh(new THREE.PlaneGeometry(TB.W * 2, ZONE - .02), new THREE.MeshBasicMaterial({ color: '#e9b64c', transparent: true, opacity: .34, depthWrite: false, toneMapped: false })); zone.rotation.x = -Math.PI / 2; zone.position.set(0, TB.H + .004, -(ZONE + .02) / 2); zone.visible = false; S.add(zone);
const PN = 70, pG = new THREE.BufferGeometry(), pP = new Float32Array(PN * 3).fill(-9), pV = [...Array(PN)].map(() => ({ x: 0, y: 0, z: 0, l: 0 })); pG.setAttribute('position', new THREE.BufferAttribute(pP, 3)); const parts = new THREE.Points(pG, new THREE.PointsMaterial({ color: '#ffd89a', size: .022, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); parts.frustumCulled = false; S.add(parts); let pi = 0;
function burst(p, n, sp) { for (let i = 0; i < n; i++) { const k = pi++ % PN, v = pV[k], a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = sp * (.4 + Math.random()), c = Math.sqrt(1 - u * u); pP[k * 3] = p.x; pP[k * 3 + 1] = p.y; pP[k * 3 + 2] = p.z; v.x = Math.cos(a) * c * s; v.y = u * s + .5; v.z = Math.sin(a) * c * s; v.l = .35 + Math.random() * .25; } }
// ===== JEU : liaison moteur, rendu, interface =====
let flash = 0, pausedAt = 0, lastFace = { x: 0, y: 0 }, coach = {};
const G = new Duel({ emit: onEv, send: m => netSend(m) });
const foeName = () => G.mode === 'duel' ? duo.name : G.mode === 'tuto' ? 'Le lance-balles' : OPPS[G.oi].name;
const SANS = [['Cercle bleu, balle', 'Traînée bleue, balle'], ['Cercle vert', 'Traînée verte'], ['Cercle doré, balle', 'Balle'], ['sur cercle bleu', 'sur balle coupée'], ['la couleur du cercle', 'la couleur de la traînée'], ['attends que le cercle se ferme', 'attends que la balle arrive'], ['laisse le cercle se fermer', 'laisse venir la balle'], ['avant la fermeture du cercle', 'un peu avant l’arrivée de la balle'], ['pour le cercle doré', 'pour les balles hautes'], ['Vise le cercle avec', 'Va chercher la balle avec'], ['sur le cercle', 'sur la balle']];
const mot = s => sv.rond === false && G.mode !== 'tuto' && typeof s === 'string' && /ercle/.test(s) ? SANS.reduce((t, [a, b]) => t.replace(a, b), s) : s; // cercle masqué : les conseils parlent de la balle
const txt = (e, s) => { e.textContent = mot(s); };
function setFoe(i) { if (E.foe) E.foe.dispose(); E.foe = new Player(OPPS[i]); }
function msg(h, p = '', d = 1.3, c = '') { const m = $('#msg'); m.classList.remove('in'); void m.offsetWidth; m.style.setProperty('--d', d + 's'); txt(m.children[0], h); txt(m.children[1], p); m.children[0].style.color = c; m.classList.add('in'); }
function hint(s, sub = '') { const h = $('#hint'); h.textContent = mot(s); if (sub) { const e = document.createElement('small'); e.textContent = sub; h.append(e); } h.classList.toggle('on', !!s); }
function quick(s, c, p) { const q = $('#q'), a = project(p.x, p.y, p.z, G.aspect), w = app.clientWidth; const lu = s === 'Lu !', sd = a.x > .5 ? -1 : 1; q.style.left = Math.max(50, Math.min(w - 50, (a.x + (lu ? .16 : .24) * sd) * w)) + 'px'; q.style.top = (a.y * w + (lu ? -10 : 26)) + 'px'; q.style.color = c; txt(q, s); q.classList.remove('in'); void q.offsetWidth; q.classList.add('in'); }
const WHY = { net: 'Filet', long: 'Trop longue', wide: 'À côté', short: 'Trop courte', missed: 'Manquée', nofinger: 'Manquée', serve: 'Service raté' };
const TIP = { flood: 'Plusieurs coups subis : une frappe parfaite te relance', force: 'Frapper fort demande un timing parfait', passive: 'Trop passif : bloque, puis réattaque', mou: 'Balle trop lente : pousse-la vers l’avant', overpower: 'Balle basse : frappe moins fort', lift: 'Balle coupée : remonte ton geste', early: 'Frappe un peu plus tard', late: 'Frappe un peu plus tôt', missed: 'Vise le cercle avec la raquette', nofinger: 'Garde le doigt sur l’écran' };
const pick = a => a[Math.random() * a.length | 0];
function causeKill() { const t = causeTxt(), k = /lu ton/.test(t) ? 'lu' : /trop tôt/.test(t) ? 'tot' : /trop tard/.test(t) ? 'tard' : /centrée/.test(t) ? 'centre' : /smash/.test(t) ? 'smash' : 'defense'; E.tally[k] = (E.tally[k] || 0) + 1; return t; }
 const raz = () => { E.tally = {}; E.J = { coups: [], points: [] }; };
const CONSEIL = { flood: 'Sous pression, cherche le bon moment avant la force : une frappe parfaite relance l’échange.', force: 'Tu frappes trop fort sans être dans le bon temps : garde la force pour les balles bien prises.', passif: 'Tu bloques trop longtemps : après deux blocs, réattaque.', lu: 'Il lisait tes habitudes : ni toujours le même coin, ni un coup sur deux.', tot: 'Tu frappes souvent trop tôt : attends que le cercle se ferme.', tard: 'Tu frappes souvent trop tard : lance le geste avant la fermeture du cercle.', centre: 'Trop de balles au centre : balaye en diagonale.', smash: 'Tes smashs sont bloqués : place-les loin de lui.', defense: 'Sur les balles rapides, pose la raquette, puis réattaque.', long: 'Trop de balles longues : garde la force pour le cercle doré.', net: 'Trop de filets : sur cercle bleu, remonte franchement le geste.' };
function causeTxt() { const L = G.last || {}, n = foeName(); if (G.rally < 3) return 'Pose la raquette sur le cercle pour bloquer'; if (G.oppRead) return n + ' avait lu ton coup : varie'; if (L.kind === 'block') return 'Bloc trop mou : réattaque dès la balle suivante'; if (L.soft && !L.q) return (lastTau < 0 ? 'Ta frappe était trop tôt' : 'Ta frappe était trop tard') + ', donc molle'; if (L.soft) return 'Débordé : pose la raquette pour bloquer'; if (L.smash) return n + ' a bloqué ton smash : place-le ailleurs'; if (Math.abs(L.tx) < .25) return 'Balle trop centrée : vise un coin'; return 'Balle rapide : pose la raquette pour bloquer'; }
let lastTau = 0;
function scoreUI() { txt($('#s0'), G.score[0]); txt($('#s1'), G.score[1]); }
function onEv(k, d) {
  if (k === 'attend') { quick(foeName() + (d.alt ? ' prend ton rythme' : ' se décale'), '#ff8f42', { x: G.opp.x, y: 1.45, z: G.opp.z }); return; }
  if (k === 'serve') { $('#v0').classList.toggle('on', d.who === 0); $('#v1').classList.toggle('on', d.who === 1); if (d.who === 0 && (sv.nServe | 0) < 4) hint('Balaye la balle vers le haut pour servir', 'L’angle du geste donne la direction'); else hint(''); E.foe.mood = 0; const m = G.isMatchPoint(); if (m >= 0) { $('#ral').textContent = m ? 'Balle de match pour ' + foeName() : 'Balle de match pour toi'; $('#ral').classList.add('on'); SFX.heart(); } }
  else if (k === 'toss') { E.foe.mood = 0; E.foe.swing(d.t, { x: G.opp.x - .12, y: 1.05, z: G.opp.z + .48 }, 'top'); }
  else if (k === 'contact') { if (d.x !== undefined) buzz(8); }
  else if (k === 'plan') { if (d.kind !== 'none') E.foe.swing(d.tc, d.kind === 'whiff' ? { x: d.p.x + (d.p.x < G.opp.x ? .2 : -.2), y: d.p.y, z: d.p.z } : d.p, 'top'); }
  else if (k === 'hit') { if (d.by === 0) lastTau = d.tau || 0;
    if (d.by === 0 && G.mode !== 'tuto') { const p = atterrit(G.path, G.fault), sv = d.q === 'service'; E.J.coups.push({ service: sv, kind: d.kind, q: d.q, tau: d.tau || 0, aim: sv || !G.last || G.last.aim == null ? null : G.last.aim, x: p && p.x, z: p && p.z, out: !!G.fault, ix: d.imp && d.imp.x, iy: d.imp && d.imp.y }); }
    if (d.by === 0) { d.drop ? SFX.drop() : SFX.hit(d.p, d.sp.t < -.3); E.shake = Math.max(E.shake, d.smash ? .05 : d.p * .018); if (d.q !== 'service') { const dr = d.kind !== 'block'; if (d.loin || d.derriere) quick(d.derriere ? 'Repêchée' : 'De justesse', '#d8c7ad', d.pos); else if (d.drop) { const ok = !d.popped; quick(!ok ? 'Trop haute' : d.soin > .8 ? 'Amortie parfaite' : 'Amortie', !ok ? '#d8c7ad' : d.soin > .8 ? '#e9b64c' : '#6fb6e8', d.pos); if (ok && d.soin > .8) burst(d.pos, 8, .9); sv.co = sv.co || {}; if (!ok && G.mode !== 'tuto' && (sv.co.am | 0) < 4) { sv.co.am = (sv.co.am | 0) + 1; hint(d.vite ? 'Sur une balle rapide, l’amortie remonte' : 'Amortie prise trop tard : elle remonte'); E.hintT = 1.8; } } else if (dr && d.q === 2) { quick(d.smash && G.mode !== 'tuto' ? 'Smash !' : 'Parfait', '#e9b64c', d.pos); burst(d.pos, d.smash ? 26 : 10, 1.6); } else if (d.smash && G.mode !== 'tuto') { quick('Smash !', '#e9b64c', d.pos); burst(d.pos, 20, 1.6); } else if (dr && d.q === 0) quick(d.tau < 0 ? 'Trop tôt' : 'Trop tard', '#d8c7ad', d.pos); else if (d.popped) quick('Trop haute', '#d8c7ad', d.pos); else if (dr && d.edge) quick('Décentré', '#d8c7ad', d.pos); else if (dr && d.soft) quick('Débordé', '#d8c7ad', d.pos); buzz(d.smash ? 35 : 15); } else { sv.nServe = (sv.nServe | 0) + 1; hint(''); buzz(12); } }
    else { if (d.duel) { E.foe.swing(0, d.pos, 'top'); E.foe.sw.rel = 1; } SFX.hit(d.p * .7, d.sp.t < -.3); if (d.smash) E.shake = .03; if (G.mode !== 'tuto' && !d.serve) coachHit(d); }
    if (G.rally >= 4 && G.mode !== 'tuto') { if (G.mode === 'match' && G.rally >= 13 && G.rally < 15) quick('Ça s’emballe !', '#ff8f42', { x: 0, y: 1.5, z: -.2 }); const r = $('#ral'); r.innerHTML = '<b>' + G.rally + '</b> frappes'; r.classList.add('on'); } scoreUI();
  }
  else if (k === 'ev') { if (d.type === 'table') { SFX.table(); if (G.by === 0 && d.side < 0) burst({ x: d.x, y: TB.H + .02, z: d.z }, 3, .5); } else if (d.type === 'floor') SFX.floor(); else { SFX.net(); net.userData.k = 1; net.userData.x = d.x; } }
  else if (k === 'passif') { d.bloc ? hint('Réattaque !', 'Trop de blocs de suite') : hint('Reprends la main !', 'Vise le bon moment, pas la force'); E.hintT = 1.6; }
  else if (k === 'gene') { quick('Gêné par l’effet', '#a6e36b', { x: G.opp.x, y: 1.55, z: G.opp.z }); }
  else if (k === 'read') { quick('Lu !', '#ff8f78', { x: G.opp.x, y: 1.55, z: G.opp.z }); sv.co = sv.co || {}; if ((sv.co.read | 0) < 4) { sv.co.read = (sv.co.read | 0) + 1; hint(foeName() + ' a lu ton coup : change de côté'); E.hintT = 2; } }
  else if (k === 'point') {
    if (!d.tuto) { $('#ral').classList.remove('on'); hint(''); } if (d.tuto) { if (d.who === 1) msg(WHY[d.why] || '', TIP[d.tip] || TIP[d.why] || '', 1.0); return; }
    E.J.points.push({ who: d.who, why: d.why, label: d.label, fin: d.fin || null, r: d.rally }); scoreUI(); const e = $('#s' + d.who); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
    if (d.who === 0) { const L = { winner: pick(['Hors de portée', 'Imparable']), wrong: 'Contre-pied !', smash: 'Smash gagnant !', oppfault: 'Point !' }; msg(L[d.label], d.label === 'oppfault' ? `${foeName()} : ${(WHY[d.why] || '').toLowerCase()}` : d.rally > 9 ? `Échange de ${d.rally} frappes` : '', 1.2, d.label === 'oppfault' ? '' : '#e9b64c'); SFX.crowd(d.label === 'oppfault' ? .45 : .8 + Math.min(.4, d.rally * .03)); E.foe.mood = -1; if (d.label !== 'oppfault') buzz([20, 40, 30]); }
    else { const kill = d.why === 'missed' && G.inP > .6; if (d.fin === 'contre') { msg('Contré !', d.side === 2 ? `${foeName()} attendait ta balle au centre` : !d.side ? `${foeName()} attendait ton amortie` : d.alt ? `Gauche, droite… ${foeName()} a compris ton rythme` : `${foeName()} attendait ta balle à ${d.side < 0 ? 'gauche' : 'droite'}${d.puis ? ', puis a smashé' : ''}`, 1.6, '#ff8f78'); E.tally.lu = (E.tally.lu || 0) + 1; } else if (d.fin === 'smash') { msg('Smash adverse', 'Tu étais débordé, ta balle est montée', 1.6, '#ff8f78'); E.tally.flood = (E.tally.flood || 0) + 1; } else msg(kill ? 'Trop rapide !' : d.tip === 'flood' ? 'Débordé' : WHY[d.why] || 'Point adverse', kill ? (causeKill()) : TIP[d.tip] || TIP[d.why] || '', 1.4, '#ff8f78'); SFX.ooh(); SFX.crowd(.25); E.foe.mood = 1; }
    if (d.who === 1) { const c = d.tip === 'passive' ? 'passif' : d.tip === 'flood' ? 'flood' : d.tip === 'force' ? 'force' : d.tip === 'early' ? 'tot' : d.tip === 'late' ? 'tard' : d.why; if (CONSEIL[c]) E.tally[c] = (E.tally[c] || 0) + 1; } track('point', { o: G.cfg.id, who: d.who, why: d.why, tip: d.tip, r: d.rally });
  }
  else if (k === 'tuto') { const s = TUTO[d.step]; if (s) { txt($('#ral'), `Geste ${d.step + 1} sur ${TUTO.length}`); $('#ral').classList.add('on'); hint(s.text, `${Math.min(d.ok, s.n)} / ${s.n}`); if (d.good) SFX.ok(); else if (d.good === false && !d.trop) hint(s.text, 'Pas encore : refais le geste'); if (d.trop) { hint('Plus doucement', 'Comme si tu retenais la balle'); } if (d.z) setTimeout(() => quick(Math.round(d.z * 100) + ' cm du filet', d.good ? '#e9b64c' : '#d8c7ad', { x: -.3, y: 1.1, z: -.3 }), 420); } }
  else if (k === 'regle') { sv.cal = d; save(); track('regle', d); }
  else if (k === 'tutoend') { sv.tuto = true; track('tuto', { s: Math.round((performance.now() - E.t0) / 1000) }); hint(''); $('#ral').classList.remove('on'); { const m = sv.cal ? sv.cal.ms : 0; msg('Réglé à ta main', Math.abs(m) >= 12 ? `Tu frappais un peu ${m > 0 ? 'tard' : 'tôt'} : c’est corrigé` : 'Force, amortie et timing suivent tes gestes', 2.1, '#e9b64c'); } SFX.crowd(.8); setTimeout(() => { if (E.scr === 'play' && G.mode === 'tuto') home(); }, 2300); }
  else if (k === 'end') setTimeout(() => { if (E.scr === 'play') G.mode === 'duel' ? duelEnd(d) : endScreen(d); }, 500);
}
function coachHit(d) { // une aide courte, les 3 premières fois seulement
  const c = d.sp.t < -.3 ? 'lift' : Math.abs(d.sp.s) > .3 ? 'side' : G.wait && G.wait.high ? 'high' : ''; const T = { lift: 'Cercle bleu, balle coupée : remonte ton geste', side: 'Cercle vert : elle va dévier au rebond', high: 'Cercle doré, balle haute : balaye fort !' }; sv.co = sv.co || {}; if (c && (sv.co[c] | 0) < 3) { sv.co[c] = (sv.co[c] | 0) + 1; hint(T[c]); E.hintT = 1.5; }
}
function show(s) { E.scr = s; $('#home').hidden = s !== 'home'; $('#end').hidden = s !== 'end'; $('#pause').hidden = s !== 'pause'; $('#gear').hidden = s !== 'gear'; $('#duo').hidden = s !== 'duo'; revFerme(); if (s === 'home') $('#e1').disabled = false; hero.visible = s === 'gear' || s === 'duo'; if (E.foe) E.foe.root.visible = s !== 'gear' && s !== 'duo'; $('#hud').hidden = !(s === 'play' || s === 'pause'); $('#pz').hidden = s !== 'play'; }
function medals(ul, i, fresh = []) { const o = info(i), m = sv.med[mk(i)] || []; ul.textContent = ''; ['Gagner le match', '7 points encaissés au plus', o.medal[2]].forEach((t, j) => { const l = document.createElement('li'); l.textContent = t; if (m[j]) l.className = 'ok' + (fresh.includes(j) ? ' new' : ''); ul.append(l); }); }
let tab = 'bois';
const STAT = [['v', 'Vitesse'], ['c', 'Contrôle'], ['e', 'Effet'], ['t', 'Toucher']];
function gear() { show('gear'); const e = eq(), sum = gearSum(e); txt($('#pcs'), sv.pcs | 0);
  $('#stats').innerHTML = STAT.map(([k, n]) => { const v = Math.max(0, Math.min(10, 5 + sum[k])); return `<div><span>${n}</span><i>${[...Array(10)].map((_, i) => `<b class="${i < v ? (i >= 5 ? 'up' : 'on') : i < 5 ? 'dn' : ''}"></b>`).join('')}</i></div>`; }).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
  const L = $('#parts'); L.textContent = ''; L.className = tab === 'col' ? 'cols' : '';
  (tab === 'col' ? COLORS.map((c, i) => ({ id: i, name: c[1], price: c[2], col: c[0], key: 'c' + i })) : GEAR[tab]).forEach(p => {
    const ok = tab === 'col' ? !p.price || (sv.own || []).includes(p.key) : has(p), on = e[tab] === p.id, b = document.createElement('button'), can = p.price && (sv.pcs | 0) >= p.price;
    b.className = (on ? 'on ' : '') + (ok ? '' : 'lk'); const t = document.createElement('strong'); t.textContent = p.name; const d = document.createElement('span'); d.textContent = ok || !p.from ? p.txt || '' : `Bats ${nameOf(p.from)} pour l’obtenir`; const r = document.createElement('em'); r.textContent = on ? 'Montée' : ok ? 'Monter' : p.price ? p.price + ' jetons' : 'À gagner'; if (tab === 'col') { const c = document.createElement('u'); c.style.background = p.col; b.append(c); }
    b.append(t, d, r); if (p.m) { const m = document.createElement('small'); m.textContent = STAT.filter(([k]) => p.m[k]).map(([k, n]) => `${n} ${p.m[k] > 0 ? '+' : '−'}${Math.abs(p.m[k])}`).join(', ') || 'Neutre'; d.after(m); }
    b.onclick = () => { if (!ok) { if (!can) { r.textContent = p.price ? `Il manque ${p.price - (sv.pcs | 0)}` : 'À gagner'; return; } sv.pcs -= p.price; (sv.own = sv.own || []).push(p.key || p.id); SFX.ok(); } audio(); e[tab] = p.id; save(); buildMine(); track('raquette', { ...e }); tone(620, .12, .08, 0, 'triangle'); gear(); }; L.append(b); }); }
function home() { G.state = 'idle'; if (duo.on) duoLeave(); G.mode = 'match'; show('home'); const o = OPPS[E.sel]; if (!E.foe || E.foe.o !== o) setFoe(E.sel); E.foe.mood = 0; E.foe.sw = null; G.opp.x = 0; G.opp.z = -1.85; G.cfg = OPPS[E.sel]; decor(); txt($('#nm'), o.name); txt($('#nk'), sv.tier ? info(E.sel).nick + ', ' + circ(sv.tier).toLowerCase() : o.nick); { const M = maxT(); $('#ti').hidden = !M; txt($('#ti'), circ((sv.tier | 0) >= M ? 0 : (sv.tier | 0) + 1)); } { const neuf = !sv.tuto && !Object.keys(sv.med).length; txt($('#tip'), neuf ? 'Première fois ? L’entraînement montre les gestes et se règle à ta main.' : !sv.cal ? 'Nouveau : l’entraînement règle le jeu à ta main.' : info(E.sel).tip); $('#tu').classList.toggle('cue', neuf || !sv.cal); } medals($('#md'), E.sel); $('#pv').disabled = E.sel === 0; $('#nx').disabled = E.sel === OPPS.length - 1; const g = $('#go'); g.disabled = !open(E.sel); txt(g, open(E.sel) ? 'Jouer' : `Bats d’abord ${OPPS[E.sel - 1].name}`); sv.sel = E.sel; save(); }
function decor() { const g = (sv.tier | 0) > 0; floor.material.color.set(g ? '#142a42' : '#5e1a11'); rimB.color.set(g ? '#ffcf6b' : '#ffb27a'); }
function prep(i) { audio(); decor(); $('#q').classList.remove('in'); for (const e of ['#s0', '#s1']) $(e).classList.remove('pop'); E.sel = i; if (!E.foe || E.foe.o !== OPPS[i]) setFoe(i); show('play'); E.t0 = performance.now(); hint(''); $('#msg').classList.remove('in'); $('#ral').classList.remove('on'); txt($('#on'), OPPS[i].name); $('#hud').classList.remove('tu'); }
function startMatch(i) { raz(); G.cal = sv.cal || null; G.gear = gearSum(eq()); prep(i); sv.first = 1 - (sv.first | 0); G.start(i, sv.first ? 1 : 0, sv.tier | 0); scoreUI(); track('debut', { o: OPPS[i].id }); }
// --- revue de match : panneau posé sur l'écran de fin (l'écran reste « end », la revanche à deux continue de vivre dessous)
let rev = null, revT = 0;
function revPrete(nom) { // au coup de sifflet : bilan de l'objectif précédent, puis le suivant
  rev = revue(E.J, E.tally, nom); const b = sv.but, t = b && butTenu(b, rev.M); rev.avant = t && { ...t, txt: butTxt(b) }; const o = $('#obj'); o.hidden = !t; if (t) { txt(o, (t.ok ? 'Objectif tenu : ' : 'Objectif manqué : ') + rev.avant.txt.toLowerCase() + (t.vu ? ` (${t.vu})` : '')); o.classList.toggle('ok', t.ok); track('objectif', { but: b.k, ok: t.ok }); } sv.but = rev.but; save();
}
function revFerme(rejoue) { if ($('#rev').hidden) return; $('#rev').hidden = true; track('revue', { s: Math.round((performance.now() - revT) / 1000), rejoue: !!rejoue }); }
function revOuvre() {
  if (!rev) return; revT = performance.now(); const M = rev.M, P = v => Math.round(v * 100) + ' %', X = x => (150 + x * 150).toFixed(1), Y = z => (134 + z * 76).toFixed(1), set = (s, h) => { $('#rev ' + s).innerHTML = h; };
  txt($('#rev .rs'), $('#end .sc').textContent); const bloc = (s, v) => { $('#rev ' + s).hidden = !v; if (v) txt($('#rev ' + s + ' p'), v); }; bloc('.rf', rev.faible); bloc('.rg', rev.force);
  const pts = E.J.coups.filter(c => !c.service && c.x !== null && c.x !== undefined && Math.abs(c.x) < .98 && c.z > -1.7);
  set('.rt', `<svg viewBox="0 0 300 138" role="img" aria-label="Où tes balles sont tombées : ${P(M.tombe[0])} à gauche, ${P(M.tombe[1])} au centre, ${P(M.tombe[2])} à droite"><rect x="${X(-TB.W)}" y="${Y(-TB.L)}" width="${TB.W * 300}" height="${TB.L * 76}" fill="#17455a" stroke="#f3ead8" stroke-width="2"/><path d="M150 ${Y(-TB.L)}V134" stroke="#f3ead8" stroke-opacity=".35"/><path d="M22 134H278" stroke="#f3ead8" stroke-width="4"/>` + pts.map(c => c.out ? `<path d="M${X(c.x)} ${Y(c.z)}m-4 -4l8 8m0 -8l-8 8" stroke="#ff8f78" stroke-width="2.4" stroke-linecap="round"/>` : `<circle cx="${X(c.x)}" cy="${Y(c.z)}" r="${c.q === 2 ? 5 : 3.6}" fill="${c.q === 2 ? '#e9b64c' : '#f3ead8'}" fill-opacity="${c.q === 2 ? 1 : .7}"/>`).join('') + '</svg>');
  set('.rz', [['Gauche', M.tombe[0]], ['Centre', M.tombe[1]], ['Droite', M.tombe[2]]].map(a => `<span${a[1] === Math.max(...M.tombe) && a[1] > .6 ? ' class="hot"' : ''}><b>${P(a[1])}</b>${a[0]}</span>`).join(''));
  { const I = E.J.coups.filter(c => !c.service && c.kind !== 'block' && c.ix !== undefined), pl = I.map(c => { const r = Math.hypot(c.ix, c.iy), k = r > .97 ? .97 / r : 1; return { ...c, r, X: (150 + c.ix * k * 78).toFixed(1), Y: (92 - c.iy * k * 82).toFixed(1) }; }), n = pl.length, ce = n ? pl.filter(c => c.r <= .58).length / n : 0, bo = n ? pl.filter(c => c.r > .86).length / n : 0, mx = n ? pl.reduce((t, c) => t + Math.max(-1, Math.min(1, c.ix)), 0) / n : 0, my = n ? pl.reduce((t, c) => t + Math.max(-1, Math.min(1, c.iy)), 0) / n : 0, col = (COLORS[eq().col] || COLORS[0])[0], h = Math.abs(mx) >= Math.abs(my), ou = Math.max(Math.abs(mx), Math.abs(my)) < .12 ? '' : h ? (mx > 0 ? 'à droite' : 'à gauche') : my > 0 ? 'en haut' : 'en bas';
    set('.ri', !n ? '' : `<svg viewBox="0 0 300 232" role="img" aria-label="Points d’impact sur la raquette : ${P(ce)} au centre, ${P(bo)} au bord"><rect x="138" y="166" width="24" height="62" rx="7" fill="#c98f52"/><path d="M118 160Q138 172 138 186H162Q162 172 182 160Z" fill="#d3a566"/><ellipse cx="150" cy="92" rx="82" ry="86" fill="#d3a566"/><path d="M78 124A78 82 0 1 1 222 124Q206 158 184 164H116Q94 158 78 124Z" fill="${col}" fill-opacity=".62"/><ellipse cx="150" cy="92" rx="45" ry="48" fill="none" stroke="#f3ead8" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="4 5"/>` + pl.map(c => `<circle cx="${c.X}" cy="${c.Y}" r="${c.q === 2 ? 5 : 4}" fill="${c.q === 2 ? '#ffd25e' : '#f3ead8'}" stroke="#120f0e" stroke-width="1" fill-opacity=".9"/>`).join('') + `</svg><p class="rk"><i class="c"></i>parfaite<i></i>autre frappe</p><p class="rc"><b>${P(ce)}</b> au centre, <b>${P(bo)}</b> au bord${ou ? `. Tu touches surtout ${ou} de la raquette.` : '.'}</p>`); $('#rev .rih').hidden = !n; }
  const T = [['Trop tôt', M.tot, 'a'], ['Bonnes', M.bon, 'b'], ['Parfaites', M.parf, 'c'], ['Trop tard', M.tard, 'd']]; set('.rm', '<i>' + T.map(t => t[1] > 0 ? `<u class="${t[2]}" style="flex-grow:${t[1]}"></u>` : '').join('') + '</i>' + T.map(t => `<span><b class="${t[2]}">${P(t[1])}</b>${t[0]}</span>`).join(''));
  const col = (h, a) => `<div><h3>${h}</h3>${a.length ? a.slice(0, 4).map(x => `<p><b>${x[1]}</b>${x[0]}</p>`).join('') : '<p>Aucun</p>'}</div>`; set('.rp', col('Points gagnés', rev.gagnes) + col('Points perdus', rev.perdus));
  { const f = rev.fil, m = Math.max(3, ...f.map(Math.abs)), px = i => (4 + i / Math.max(1, f.length - 1) * 292).toFixed(1), py = v => (36 - v / m * 30).toFixed(1), z = f[f.length - 1]; set('.rl', `<svg viewBox="0 0 300 72" role="img" aria-label="Écart au score, point après point"><path d="M4 36H296" stroke="#5d5046" stroke-dasharray="3 4"/><path d="M${f.map((v, i) => px(i) + ' ' + py(v)).join('L')}" fill="none" stroke="#f3ead8" stroke-width="2.6" stroke-linejoin="round"/><circle cx="${px(f.length - 1)}" cy="${py(z)}" r="5" fill="${z > 0 ? '#8fd070' : '#ff8f78'}"/></svg>`); }
  txt($('#rev .ro b'), butTxt(rev.but)); txt($('#r1'), G.mode === 'duel' ? $('#e1').textContent : 'Rejouer ce match'); $('#r1').disabled = $('#e1').disabled; $('#rev').hidden = false; $('#rev .rb').scrollTop = 0;
}
function startTuto() { prep(E.sel); if (E.foe) E.foe.dispose(); E.foe = new Robot(); $('#hud').classList.add('tu'); G.gear = gearSum(eq()); G.startTuto(); }
function endScreen(d) {
  const o = info(G.oi), was = maxT(), m = (sv.med[mk(G.oi)] = sv.med[mk(G.oi)] || [0, 0, 0]), fresh = [], st = d.stats, sp = st[o.medal[0]] >= o.medal[1]; [d.win, d.win && d.score[1] <= 7, sp].forEach((v, j) => { if (v && !m[j]) { m[j] = 1; fresh.push(j); } });
  const fetish = !sv.tier && d.win && fresh.includes(0) ? Object.values(GEAR).flat().find(p => p.from === o.id) : null;
  const gain = [['Match joué', 10], [`${d.score[0]} points marqués`, d.score[0] * 2], d.win && ['Victoire', 20 + 5 * G.oi], st.wrong && [`Contre-pieds × ${st.wrong}`, st.wrong * 3], st.rally >= 20 && ['Échange de 20 frappes', 5], fresh.length && [fresh.length > 1 ? 'Nouvelles médailles' : 'Nouvelle médaille', fresh.length * 15]].filter(Boolean), tot = gain.reduce((a, g) => a + g[1], 0); sv.pcs = (sv.pcs | 0) + tot;
  $('#gain').innerHTML = `<b>+${tot} jetons</b><span>${gain.slice(1).map(g => g[0]).join(', ')}</span>` + (fetish ? `<strong>Pour ta raquette : ${fetish.full || fetish.name.toLowerCase()}</strong>` : '');
  track('fin', { o: o.id, win: d.win, sc: d.score.join('-'), s: Math.round((performance.now() - E.t0) / 1000), st }); show('end'); const e = $('#end'), last = G.oi === OPPS.length - 1; txt(e.querySelector('h2'), d.win ? (last ? sv.tier ? 'Légende !' : 'Champion !' : 'Victoire') : 'Défaite'); { const c = Object.entries(E.tally).sort((a, b) => b[1] - a[1])[0]; $('#adv').hidden = d.win || !c; if (c) txt($('#adv'), CONSEIL[c[0]].replace('Il lisait', o.name + ' lisait')); } txt(e.querySelector('.sc'), `Toi ${d.score[0]} – ${d.score[1]} ${o.name}`);
  e.querySelector('.st').innerHTML = [[st.rally, 'plus long échange'], [st.win, 'coups gagnants'], [st.perfect, 'frappes parfaites']].map(a => `<span><b>${a[0]}</b>${a[1]}</span>`).join(''); medals(e.querySelector('.med'), G.oi, fresh); revPrete(o.name);
  const nx = d.win && !last, gold = d.win && last; if (nx) sv.sel = G.oi + 1; txt($('#e1'), gold ? (maxT() > was ? 'Ouvrir le ' : 'Passer au ') + circ((sv.tier | 0) + 1).toLowerCase() : nx ? `Affronter ${OPPS[G.oi + 1].name}` : 'Revanche'); $('#e1').onclick = () => gold ? (sv.tier = (sv.tier | 0) + 1, E.sel = 0, home()) : startMatch(nx ? G.oi + 1 : G.oi); txt($('#e2'), nx ? 'Rejouer ce match' : 'Accueil'); $('#e2').onclick = () => nx ? startMatch(G.oi) : home(); E.foe.mood = d.win ? -1 : 1; SFX.crowd(d.win ? 1.3 : .4); E.revJoue = () => startMatch(G.oi);
}
$('#e3').onclick = revOuvre; $('#r0').onclick = () => revFerme(); $('#r1').onclick = () => { revFerme(true); E.revJoue(); }; $('#go').onclick = () => startMatch(E.sel); $('#tu').onclick = startTuto; $('#ge').onclick = () => { audio(); gear(); }; $('#g0').onclick = home; document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; gear(); }); $('#ti').onclick = () => { sv.tier = (sv.tier | 0) >= maxT() ? 0 : (sv.tier | 0) + 1; E.sel = 0; home(); }; $('#pv').onclick = () => { E.sel--; home(); }; $('#nx').onclick = () => { E.sel++; home(); };
// --- service : effet et longueur, choisis pendant qu'on tient la balle ---
const EFF = [['lift', 'Lift'], ['coupe', 'Coupé'], ['gauche', 'Gauche'], ['droite', 'Droite']];
function servUI() { sv.srv = sv.srv || { e: 'lift', court: false }; const pret = (sv.nServe | 0) >= 4; G.srv = pret ? sv.srv : null; const on = pret && E.scr === 'play' && G.state === 'myserve' && G.mode !== 'tuto', b = $('#sv'); b.classList.toggle('on', on); b.inert = !on; b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.e ? x.dataset.e === sv.srv.e : (x.dataset.l === 'court') === !!sv.srv.court))); }
$('#sv').innerHTML = '<div role="group" aria-label="Effet du service">' + EFF.map(e => `<button data-e="${e[0]}">${e[1]}</button>`).join('') + '</div><div role="group" aria-label="Longueur du service"><button data-l="court">Court</button><button data-l="long">Long</button></div>';
$('#sv').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.e) sv.srv.e = b.dataset.e; else sv.srv.court = b.dataset.l === 'court'; save(); servUI(); });
const rondUI = () => { const t = 'Cercle d’aide : ' + (sv.rond === false ? 'masqué' : 'affiché'); $('#p3').textContent = $('#ro').textContent = t; }; $('#p3').onclick = $('#ro').onclick = () => { sv.rond = sv.rond === false; save(); rondUI(); track('rond', { on: sv.rond }); if (E.scr === 'home') home(); };
const sndUI = () => { $('#snd').innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f3ead8" stroke-width="2.4" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#f3ead8"/>${sv.snd ? '<path d="M16.5 8.5a5 5 0 010 7"/>' : '<path d="M16 9l5 6m0-6l-5 6"/>'}</svg>`; }; $('#snd').onclick = () => { sv.snd = !sv.snd; audio(); if (master) master.gain.value = sv.snd ? .9 : 0; sndUI(); save(); };
const pause = () => { if (E.scr === 'play') { if (G.mode === 'duel') { duo.pz = true; netPut(); } show('pause'); $('#hint').classList.remove('on'); txt($('#pause .sc'), G.mode !== 'tuto' ? `Toi ${G.score[0]} – ${G.score[1]} ${foeName()}` : 'Entraînement'); txt($('#p2'), G.mode === 'tuto' ? 'Quitter l’entraînement' : 'Quitter le match'); } };
$('#pz').onclick = pause; $('#p1').onclick = () => { audio(); show('play'); if (duo.pz) { duo.pz = false; netPut(); } }; $('#p2').onclick = () => { track('abandon', { m: G.mode, sc: G.score.join('-') }); home(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AC && AC.suspend(); } else AC && AC.resume().catch(() => { }); });
const revLog = () => { const n = k => sv.log.filter(l => l.k === k), r = n('revue'), b = n('objectif'); return `\n\nRevue ouverte ${r.length} fois pour ${n('fin').length + n('finduel').length} matchs, ${r.filter(l => l.rejoue).length} fois suivie d’un nouveau match\nObjectifs tenus : ${b.filter(l => l.ok).length} sur ${b.length}`; };
let taps = []; $('#logo').addEventListener('pointerdown', () => { const n = Date.now(); taps = taps.filter(t => n - t < 4000); taps.push(n); if (taps.length >= 5) { taps = []; const f = sv.log.filter(l => l.k === 'fin'); $('#log pre').textContent = OPPS.map(o => { const a = f.filter(l => l.o === o.id); return a.length ? `${o.name} : ${a.length} matchs, ${a.filter(l => l.win).length} gagnés, ${Math.round(a.reduce((s, l) => s + l.s, 0) / a.length)} s en moyenne` : ''; }).filter(Boolean).join('\n') + revLog() + '\n\n' + JSON.stringify(sv.log); $('#log').hidden = false; } });
$('#l1').onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('#log pre').textContent).then(() => txt($('#l1'), 'Copié')).catch(() => { }); }; $('#l2').onclick = () => { $('#log').hidden = true; txt($('#l1'), 'Copier'); };
// ===== À DEUX : tout passe par l'état de présence de chacun (dernier état = vérité, rien à rejouer) =====
const duo = { on: false, room: null, tried: false, peer: null, name: 'Adversaire', inv: null, gm: 0, rv: 0, k: Math.floor(Math.random() * 1e9), msg: null, lost: 0, playing: false, pz: false };
const clean = (v, d) => (typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14) : '') || d;
const okCol = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '#2767b8';
// Hors de Claude : liaison directe entre les deux téléphones (PeerJS), ouverte par un lien. Même interface que la salle de Claude.
const P2P = !(window.claude && window.claude.use) && !!window.Peer, codeOf = () => { const m = /m=([a-z0-9]{6})\b/.exec(location.hash); return m ? m[1] : null; };
function lineRoom(code, host) {
  const my = code + (host ? 'a' : 'b'), its = code + (host ? 'b' : 'a'), cbs = [], ccb = []; let me = {}, it = null, conn = null, dirty = false, heard = 0, closed = false, peer = null, up = false; const base = 'contre-pied-' + code;
  const mk = (id, pr) => ({ peer: id, sameTab: id === my, isMe: id === my, kind: 'viewer', by: null, guest: false, presence: pr }), list = () => [mk(my, me), ...(it ? [mk(its, it)] : [])], fire = () => cbs.forEach(f => f({ peers: list() })), state = v => { up = v; ccb.forEach(f => f(v)); };
  const bind = c => { if (conn && conn !== c) { try { conn.close(); } catch (e) { } } conn = c; const ok = () => { heard = performance.now(); state(true); dirty = true; }; c.on('open', ok); if (c.open) ok(); c.on('data', d => { if (c !== conn || !d || typeof d !== 'object' || JSON.stringify(d).length > 4096) return; heard = performance.now(); it = d; fire(); }); c.on('close', () => { if (c === conn) { conn = null; state(false); } }); c.on('error', () => { }); };
  const call = () => { if (closed || host || !peer || peer.destroyed || peer.disconnected || (conn && conn.open)) return; bind(peer.connect(base, { reliable: true, serialization: 'json' })); };
  const open = () => { if (closed) return; peer = host ? new window.Peer(base, window.__peerOpt || {}) : new window.Peer(window.__peerOpt || {}); peer.on('open', () => { duo.net = 'ok'; duoUI(); call(); }); peer.on('connection', c => { if (!host || (conn && conn.open && it && performance.now() - heard < 4000)) { c.close(); return; } bind(c); }); peer.on('disconnected', () => { if (!closed) setTimeout(() => { if (!closed && peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { } }, 1200); });
    peer.on('error', e => { const t = e && e.type; duo.net = t === 'peer-unavailable' ? 'absent' : t === 'browser-incompatible' ? 'non' : 'panne'; track('reseau', { t }); duoUI(); if (!closed && (t === 'unavailable-id' || t === 'network' || t === 'server-error' || t === 'socket-error')) { try { peer.destroy(); } catch (x) { } setTimeout(open, 2500); } }); };
  open(); const t1 = setInterval(() => { if (dirty && conn && conn.open) { dirty = false; try { conn.send(me); } catch (e) { } } }, 33), t2 = setInterval(() => { dirty = true; const quiet = performance.now() - heard; if (it && quiet > (it.duel && it.duel.pz ? 90000 : 6000)) { it = null; fire(); } if (!host && (!conn || !conn.open)) call(); }, 2500);
  const wake = () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { } }; document.addEventListener('visibilitychange', wake);
  return { presence: async p => { me = { ...me }; for (const k in p) if (p[k] === null) delete me[k]; else me[k] = JSON.parse(JSON.stringify(p[k])); dirty = true; fire(); }, peers: list, onPeers: f => { cbs.push(f); queueMicrotask(fire); }, onConnection: f => { ccb.push(f); }, connected: () => up, code, host, close() { closed = true; clearInterval(t1); clearInterval(t2); document.removeEventListener('visibilitychange', wake); try { conn && conn.open && conn.send({}); } catch (e) { } setTimeout(() => { try { peer && peer.destroy(); } catch (e) { } }, 300); } };
}
function lineOpen(code, host) { if (duo.room) duo.room.close(); duo.list = []; duo.net = ''; duo.sig = ''; duo.room = lineRoom(code, host); duo.room.onPeers(({ peers }) => { if (duo.on && E.scr === 'duo' && host && !duo.inv) { const o = others(peers)[0]; if (o) { duo.inv = o.peer; netPut(); } } netPeers(peers); }); duo.room.onConnection(() => duoUI()); if (duo.on) netPut(); duoUI(); }
const newCode = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return [...a].map(v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join(''); }, lien = () => location.origin + location.pathname + '#m=' + duo.room.code;
async function envoyer() { audio(); duo.note = ''; const b = $('#mk'); if (!duo.room) { lineOpen(newCode(), true); return; } const u = lien(); try { if (navigator.share) { await navigator.share({ title: 'Contre-pied', text: 'Un match de tennis de table ?', url: u }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); txt(b, 'Lien copié'); setTimeout(() => { duo.sig = ''; duoUI(); }, 1600); } catch (e) { $('#lk').select(); } }
async function duoRoom() { if (P2P) { const c = codeOf(); if (c && !duo.room) lineOpen(c, false); return; } if (duo.tried) return; duo.tried = true; duoUI(); try { duo.room = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch (e) { duo.room = null; } if (duo.room) { duo.room.onPeers(({ peers }) => netPeers(peers), () => { duo.room = null; duoUI(); }); duo.room.onConnection(() => duoUI(), () => { }); if (duo.on) netPut(); } duoUI(); }
function netPut() { if (!duo.room) return; const e = eq(), me = duo.on ? { nm: clean(sv.nm, 'Joueur'), c: (COLORS[e.col] || COLORS[0])[0], wd: (GEAR.bois.find(o => o.id === e.bois) || GEAR.bois[0]).col, k: duo.k, inv: duo.inv, gm: duo.gm, rv: duo.rv, pz: duo.pz ? 1 : 0, at: duo.at || null, m: duo.msg, pl: duo.playing ? 1 : 0 } : null; Promise.resolve(duo.room.presence({ duel: me })).catch(() => { }); }
function netSend(m) { duo.msg = { ...m, gm: duo.gm }; netPut(); }
const others = ps => ps.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.duel && typeof p.presence.duel === 'object');
function netPeers(ps) {
  const L = others(ps), mine = ps.find(p => p.sameTab); duo.list = L; duo.me = mine ? mine.peer : duo.me; if (!duo.on) return;
  if (duo.playing || E.scr === 'end') { const p = L.find(p => p.peer === duo.peer); if (!p) { duo.lost = duo.lost || performance.now(); if (E.scr === 'end') { txt($('#e1'), duo.name + ' est parti'); $('#e1').disabled = true; } return; } duo.lost = 0; const d = p.presence.duel; duo.away = !!d.pz; if (d.at && Array.isArray(d.at)) G.remote = { x: Math.max(-1.2, Math.min(1.2, +d.at[0] || 0)), y: Math.max(.5, Math.min(1.8, +d.at[1] || 1)) };
    if (duo.rv > duo.gm && (+d.gm || 0) === duo.rv) return duoStart(duo.rv); // l'autre a déjà lancé la revanche
    if ((+d.rv || 0) > duo.gm) { duo.want = true; if (duo.rv > duo.gm) return duoStart(duo.gm + 1); if (E.scr === 'end') txt($('#e1'), `Accepter la revanche`); }
    if (d.m && d.m.gm === duo.gm && duo.playing) G.hear(d.m); return; }
  const back = L.find(p => p.peer === duo.inv && p.presence.duel.inv === duo.me); if (back && (+back.presence.duel.gm || 0) <= 1) { duo.peer = back.peer; duo.name = clean(back.presence.duel.nm, 'Adversaire'); duo.k2 = +back.presence.duel.k || 0; duo.fc = okCol(back.presence.duel.c); duo.wd = okCol(back.presence.duel.wd); return duoStart(1); }
  if (duo.inv && !L.some(p => p.peer === duo.inv)) { duo.inv = null; netPut(); } duoUI();
}
function duoStart(gm) { // le plus petit identifiant sert en premier, puis on alterne à chaque revanche
  duo.gm = gm; duo.rv = 0; duo.want = false; duo.msg = null; duo.playing = true; duo.lost = 0; duo.pz = false; audio(); SFX.armed(); STYLE.duo.c = duo.fc; STYLE.duo.wd = duo.wd; if (E.foe) E.foe.dispose(); E.foe = new Player(DUEL); decor(); $('#e1').disabled = false; $('#q').classList.remove('in'); $('#msg').classList.remove('in'); $('#ral').classList.remove('on'); for (const e of ['#s0', '#s1']) $(e).classList.remove('pop'); raz(); G.cal = sv.cal || null; E.t0 = performance.now(); hint(''); $('#hud').classList.remove('tu'); txt($('#on'), duo.name); G.gear = gearSum(eq()); show('play');
  const low = String(duo.me) < String(duo.peer); G.startDuel((low ? 0 : 1) ^ ((gm - 1) % 2)); scoreUI(); netPut(); msg(duo.name, G.server() === 0 ? 'Tu sers en premier' : 'Son service', 1.6); track('duel', { gm }); }
function duelEnd(d) { duo.playing = false; show('end'); const e = $('#end'), st = d.stats; txt(e.querySelector('h2'), d.win ? 'Victoire' : 'Défaite'); txt(e.querySelector('.sc'), `Toi ${d.score[0]} – ${d.score[1]} ${duo.name}`); $('#adv').hidden = true; $('#gain').textContent = ''; e.querySelector('.st').innerHTML = [[st.rally, 'plus long échange'], [st.win, 'coups gagnants'], [st.perfect, 'frappes parfaites']].map(a => `<span><b>${a[0]}</b>${a[1]}</span>`).join(''); e.querySelector('.med').textContent = ''; revPrete(duo.name); E.revJoue = () => $('#e1').click(); txt($('#e1'), duo.want ? 'Accepter la revanche' : 'Revanche'); $('#e1').disabled = false; $('#e1').onclick = () => { duo.rv = duo.gm + 1; netPut(); if (duo.want) duoStart(duo.gm + 1); else { txt($('#e1'), `En attente de ${duo.name}`); $('#e1').disabled = true; } }; txt($('#e2'), 'Quitter'); $('#e2').onclick = home; E.foe.mood = d.win ? -1 : 1; SFX.crowd(d.win ? 1.3 : .4); track('finduel', { win: d.win, sc: d.score.join('-'), rtt: Math.round(G.rtt) }); }
function duoLeave() { duo.on = duo.playing = false; duo.inv = duo.peer = duo.msg = null; duo.gm = duo.rv = 0; duo.pz = false; duo.away = false; netPut(); if (P2P && duo.room) { duo.room.close(); duo.room = null; duo.list = []; if (location.hash) history.replaceState(null, '', location.pathname); } }
function duoOpen() { audio(); duo.sig = ''; G.state = 'idle'; duo.on = true; duo.inv = null; show('duo'); $('#nm2').value = sv.nm || ''; duoRoom(); netPut(); if (duo.room) netPeers(duo.room.peers()); duoUI(); }
function lineUI() { // écran « À deux » en version lien
  const s = $('#stt'), b = $('#mk'), k = $('#lk'), r = duo.room, L = r ? duo.list || [] : [], host = r && r.host, bad = duo.net === 'panne' ? ' La mise en relation ne répond pas, nouvel essai…' : duo.net === 'non' ? ' Ce navigateur ne permet pas la liaison directe.' : '';
  b.hidden = !!L.length || (r && !host); k.hidden = !host || !!L.length; if (host) k.value = lien(); if (!b.hidden) txt(b, host ? 'Envoyer le lien' : 'Créer un match');
  txt(s, L.length ? host ? 'Ton adversaire est là. Il n’a plus qu’à accepter.' : 'Ton adversaire t’attend.' : !r ? (duo.note || '') + 'Crée un match, puis envoie le lien à ton adversaire.' : host ? 'En attente de ton adversaire. Garde cette page ouverte.' + bad : duo.net === 'absent' ? 'L’autre joueur n’est pas sur la page. Demande-lui de la rouvrir, je réessaie…' : 'Connexion à ton adversaire…' + bad); return L; }
function duoUI() { if (E.scr !== 'duo') { duo.sig = ''; return; } if (P2P) { const L = lineUI(); if (!L.length) { $('#who2').textContent = ''; duo.sig = ''; return; } } const L = $('#who2'), s = $('#stt'), ls = duo.room ? duo.list || [] : [], sig = JSON.stringify([!!duo.room, !!duo.done, duo.inv, duo.me, ls.map(p => { const d = p.presence.duel; return [p.peer, d.nm, d.c, d.inv, d.pl]; })]); if (sig === duo.sig) return; duo.sig = sig; L.textContent = '';
  if (!duo.room) { txt(s, duo.tried === true && duo.room === null && duo.done ? 'Connexion impossible ici. Ouvre le jeu depuis sa page Claude, en étant connecté.' : 'Connexion…'); return; }
  if (!P2P) txt(s, ls.length ? 'Qui veux-tu défier ?' : 'Personne d’autre pour l’instant. Dès qu’un joueur ouvre « À deux » sur son téléphone, il apparaît ici.');
  ls.slice(0, 5).forEach(p => { const d = p.presence.duel, b = document.createElement('button'), c = document.createElement('u'), n = document.createElement('strong'), r = document.createElement('em'), calls = d.inv === duo.me, mine = duo.inv === p.peer; c.style.background = okCol(d.c); n.textContent = clean(d.nm, 'Joueur'); r.textContent = d.pl ? 'En match' : calls ? 'Te défie : accepter' : mine ? 'Défi envoyé…' : 'Défier'; b.className = calls ? 'on' : ''; b.disabled = !!d.pl; b.append(c, n, r); b.onclick = () => { audio(); saveName(); duo.inv = mine ? null : p.peer; netPut(); netPeers(duo.room.peers()); duoUI(); }; L.append(b); }); }
const saveName = () => { sv.nm = clean($('#nm2').value, ''); save(); netPut(); };
$('#nm2').addEventListener('input', () => { sv.nm = clean($('#nm2').value, ''); save(); netPut(); }); $('#d2').onclick = duoOpen; $('#mk').onclick = envoyer; $('#mk').hidden = $('#lk').hidden = true; if (P2P) $('.inv').hidden = true; $('#g2').onclick = home;
let netAt = 0;
function netTick(now) { // ma raquette, douze fois par seconde
  if (!duo.on) return; if (!duo.done && duo.tried && now - (duo.t1 = duo.t1 || now) > 9000) { duo.done = true; duoUI(); }
  if (!duo.playing) return; const w = performance.now(); if (now - netAt > 85) { netAt = now; const u = unproject(G.r.x, G.r.y, 1.55, G.aspect), a = [Math.round(u.x * 100) / 100, Math.round(u.y * 100) / 100]; if (!duo.at || a[0] !== duo.at[0] || a[1] !== duo.at[1]) { duo.at = a; netPut(); } }
  if (duo.lost && w - duo.lost > 7000) { // parti pour de bon
    const n = duo.name; home(); duoOpen(); duo.note = n + ' a quitté le match. '; txt($('#stt'), duo.note); return; }
  if (E.scr === 'play' && (duo.lost || duo.away || G.waiting(w))) { hint(duo.lost ? 'Connexion perdue…' : duo.away ? duo.name + ' est en pause' : 'En attente de ' + duo.name + '…'); E.hintT = .4; } }
// --- le doigt : la raquette flotte au-dessus pour rester visible ---
let pid = null; const OFF = .17; const GAIN = 1.28; // le doigt n'a jamais besoin d'aller jusqu'au bord
function pt(e) { const b = app.getBoundingClientRect(), w = b.width; const fx = (e.clientX - b.left) / w; return [e.pointerType === 'mouse' ? fx : Math.max(.01, Math.min(.99, .5 + (fx - .5) * GAIN)), (e.clientY - b.top) / w - (e.pointerType === 'mouse' ? 0 : OFF)]; }
function feed(e, down) { const L = e.getCoalescedEvents && e.type === 'pointermove' ? e.getCoalescedEvents() : null; for (const c of L && L.length ? L : [e]) { const [x, y] = pt(c); G.input(x, y, c.timeStamp || performance.now(), down); } }
app.addEventListener('pointerdown', e => { if (E.scr !== 'play' || e.target.closest('button')) return; audio(); pid = e.pointerId; feed(e, true); });
addEventListener('pointermove', e => { if (E.scr === 'play' && (e.pointerId === pid || (e.pointerType === 'mouse' && pid === null))) feed(e, true); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === pid) { if (e.pointerType !== 'mouse') G.input(0, 0, 0, false); pid = null; } });
app.addEventListener('contextmenu', e => e.preventDefault()); app.addEventListener('touchmove', e => { if (!e.target.closest('#log,#parts')) e.preventDefault(); }, { passive: false });
// ===== BOUCLE DE RENDU =====
let W = 0, Hh = 0, qual = 2, slowN = 0, fpsA = 16;
function applyQ() { R.setPixelRatio(Math.min(devicePixelRatio || 1, qual === 2 ? 2 : qual === 1 ? 1.4 : 1)); R.shadowMap.enabled = spot.castShadow = qual > 0; S.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); W = 0; }
function resize() { const w = app.clientWidth, h = app.clientHeight; if (w === W && h === Hh || !w) return; W = w; Hh = h; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = 2 * Math.atan(CAM.K * h / w) * 180 / Math.PI; cam.updateProjectionMatrix(); G.aspect = h / w; }
const hold = (sx, sy, z, ym) => { const u = unproject(sx, sy, z, G.aspect); let t = 1; if (u.y < ym || u.y > CAM.y + 3) { const rz = unproject(sx, sy, CAM.z - 1, G.aspect), dy = CAM.y - rz.y; t = dy > 0 ? (CAM.y - ym) / dy : 1; u.x = CAM.x + (rz.x - CAM.x) * t; u.y = ym; u.z = CAM.z - t; t = t / (CAM.z - z); } u.k = t; return u; }; // jamais sous le sol
const A = v3(), B = v3(), rz = { z: 1.6 }, tmp = {}, ptv = v3(), wsm = { x: 0, y: 1, z: 1.7, vx: 0, vy: 0 };
function frame(now) {
  requestAnimationFrame(frame); const raw = now - (frame.l || now); frame.l = now; const dt = Math.min(.05, raw / 1000); resize();
  if (raw < 200) { fpsA += (raw - fpsA) * .05; if (fpsA > 25 && qual > 0 && now > 2500) { if (++slowN > 40) { qual--; slowN = 0; fpsA = 16; applyQ(); } } else slowN = 0; }
  step(dt, now); R.render(S, cam);
}
function step(dt, now) {
  netTick(now);
  if (G.mode === 'duel' && !$('#rev').hidden) { txt($('#r1'), $('#e1').textContent); $('#r1').disabled = $('#e1').disabled; }
  const play = E.scr === 'play'; if (play) G.avance(dt, performance.now()); const live = E.scr === 'pause' ? 0 : dt, sdt = live * (G.pend ? .15 : G.slow || 1);
  { const k = E.scr + G.state + G.mode; if (k !== E.svK) { E.svK = k; servUI(); } }
  if (E.hintT > 0 && (E.hintT -= dt) <= 0 && G.state !== 'myserve') hint('');
  // caméra
  if (E.scr === 'gear' || E.scr === 'duo') hero.rotation.set(-.06, Math.sin(now / 1000 * .8) * .8, -.32, 'YXZ');
  E.camK += ((E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo' ? 0 : E.scr === 'end' ? .35 : 1) - E.camK) * Math.min(1, dt * 4); const k = E.camK * E.camK * (3 - 2 * E.camK), th = now / 1000;
  { // l'amortie se regarde d'en haut : la caméra monte le temps que la balle meure, puis redescend avant que je rejoue
    const am = play && G.by === 0 && G.last && G.last.drop && !G.last.popped && (G.state === 'rally' || G.state === 'point') && !G.pend, zn = play && G.mode === 'tuto' && G.state === 'oppserve' && TUTO[G.step] && TUTO[G.step].key === 'drop' && G.t < G.tServe - .3;
    E.vueK += ((am || zn ? 1 : 0) - E.vueK) * Math.min(1, dt * (am ? 6.5 : zn ? 5 : 10)); if (E.vueK < .002) E.vueK = 0; }
  E.shake *= Math.exp(-dt * 11); const sx = (Math.random() - .5) * E.shake, sy = (Math.random() - .5) * E.shake;
  cam.position.set(lerp(.32 + Math.sin(th * .25) * .12, CAM.x, k) + sx, lerp(1.42, CAM.y, k) + sy, lerp(.95, CAM.z, k)); A.set(lerp(0, 0, k) + sx, lerp(.98, CAM.ty, k), lerp(-1.85, CAM.tz, k)); if (E.vueK) { cam.position.y += 1.75 * E.vueK; cam.position.z -= 1.3 * E.vueK; A.y -= .15 * E.vueK; A.z -= .35 * E.vueK; } cam.lookAt(A);
  // adversaire
  const inPath = G.path && G.by === 0, b = G.ball, on = E.scr === 'play' || E.scr === 'pause', rt = G.state === 'oppserve' ? G.t : inPath ? G.t : 99;
  if (E.foe) { if (E.foe.sw && G.by === 1 && G.state === 'rally' && !E.foe.sw.rel) { E.foe.sw.rel = 1; E.foe.sw.tc = 0; } E.foe.update(sdt, G.opp.x, G.opp.z, { at: G.mode === 'duel' && on ? { x: G.opp.x, y: G.opp.y || 1 } : null, menu: !on && (E.scr === 'home' || E.scr === 'gear' || E.scr === 'duo'), rt: E.foe.sw && E.foe.sw.rel ? G.t : rt, ended: G.state === 'point', look: on ? b : cam.position, toss: G.state === 'oppserve' && G.tServe - G.t > .45 ? b : null }); }
  // balle, ombre, traînée
  zone.visible = E.scr === 'play' && G.mode === 'tuto' && !!TUTO[G.step] && TUTO[G.step].key === 'drop'; if (zone.visible) zone.material.opacity = .56 + .12 * Math.sin(now / 260);
  ball.visible = blob.visible = on && b.y > -1; ball.position.set(b.x, b.y, b.z); const onT = Math.abs(b.x) < TB.W && Math.abs(b.z) < TB.L && b.y > TB.H - .02, gy = onT ? TB.H : 0, hgt = Math.max(0, b.y - gy); blob.position.set(b.x, gy + .006, b.z); blob.scale.setScalar(.7 + hgt * 1.1); blob.material.opacity = Math.max(.12, .95 - hgt * .8);
  trail.visible = on && !!G.path && G.t > .01 && G.state !== 'myserve' && G.state !== 'oppserve'; if (trail.visible) { const c = spinCol(G.spinIn), fz = Math.min(1, Math.max(0, Math.max(Math.abs(G.spinIn.t) - .7, Math.abs(G.spinIn.s) * 1.2 - .4)) / .9), len = .10 + .09 * fz + (G.by === 0 && G.last && G.last.smash ? .07 : 0); // plus l'effet est gros, plus la traînée est longue et large
    for (let i = 0; i < TN; i++) { const t = Math.max(0, G.t - i / TN * len * 1.5); G.path.at(t, tmp); ptv.set(tmp.x, tmp.y, tmp.z); G.path.at(Math.max(0, t - .01), tmp); A.set(ptv.x - tmp.x, ptv.y - tmp.y, ptv.z - tmp.z); B.subVectors(cam.position, ptv).cross(A).normalize(); if (!isFinite(B.x)) B.set(1, 0, 0); const f = 1 - i / TN, w = (.021 + .013 * fz) * f; tP.set([ptv.x + B.x * w, ptv.y + B.y * w, ptv.z + B.z * w, ptv.x - B.x * w, ptv.y - B.y * w, ptv.z - B.z * w], i * 6); const q = f * f * .85; tC.set([c[0] * q, c[1] * q, c[2] * q, c[0] * q, c[1] * q, c[2] * q], i * 6); } tG.attributes.position.needsUpdate = tG.attributes.color.needsUpdate = true; }
  // ma raquette : sous le doigt, à la profondeur de la balle
  const w = G.wait, r = G.r, tz = w && G.t > w.tb - .05 ? Math.max(.95, Math.min(2.7, b.z)) : 1.6; rz.z += (tz - rz.z) * Math.min(1, dt * 18); const u = hold(r.x, r.y, rz.z, b.z > 1.9 ? .3 : .6), g = G.gesture(performance.now());
  me.visible = on; me.position.set(u.x, u.y, u.z); wsm.vx += (Math.max(-3, Math.min(3, g.x)) - wsm.vx) * Math.min(1, dt * 16); wsm.vy += (Math.max(-3, Math.min(3, g.y)) - wsm.vy) * Math.min(1, dt * 16);
  me.rotation.set(-.12 - wsm.vy * .13, wsm.vx * -.12, .28 - wsm.vx * .16 + u.x * -.25); { const c = w && G.state === 'rally' && !G.pend && G.t < w.tc - .06 ? project(b.x, b.y, b.z, G.aspect) : null, o = c && Math.hypot(c.x - r.x, c.y - r.y) < .11 ? .42 : 1; myR.traverse(m => { if (m.material) { m.material.transparent = true; m.material.opacity += (o - m.material.opacity) * Math.min(1, dt * 20); } }); }
  if (G.pend) me.scale.setScalar(1.08); else me.scale.setScalar(u.k); 
  // repère de frappe
  let rp = null, kf = 0, col = '#f3ead8'; const pl = G.plan; if (on && G.by === 0 && G.state === 'rally' && pl && pl.side && G.t > pl.tc - (pl.fin ? .36 : .26)) { rp = { x: pl.side * Math.max(.12, Math.max(pl.u, pl.read || pl.blk || pl.easy ? .85 : 0) * G.cfg.place * .68), y: .98, z: 1.55 }; kf = 0; col = '#ff6f52'; } if (on && G.state === 'rally' && w) { const real = (w.tc - G.t); rp = w.p; kf = Math.max(0, real / .75); if (w.high) col = '#e9b64c'; else if (G.spinIn.t < -.3) col = '#6fb6e8'; else if (Math.abs(G.spinIn.s) > .3) col = '#8fd070'; } else if (on && G.state === 'myserve') { rp = b; kf = 0; }
  { const rd = sv.rond !== false || G.mode === 'tuto'; ringA.visible = !!rp && rd; ringB.visible = !!rp && rd && kf > .02; } if (rp) { for (const o of [ringA, ringB]) { o.position.set(rp.x, rp.y, rp.z); o.quaternion.copy(cam.quaternion); o.material.color.set(col); } ringA.material.opacity = kf < 1 ? .95 : .55; ringB.scale.setScalar(1 + Math.min(1.6, kf) * 1.7); ringB.material.opacity = Math.max(0, .9 - kf * .45); }
  ghost(now, rp, kf);
  // particules, filet, public, ambiance
  for (let i = 0; i < PN; i++) { const p = pV[i]; if (p.l > 0) { p.l -= live; p.y -= 3 * live; pP[i * 3] += p.x * live; pP[i * 3 + 1] += p.y * live; pP[i * 3 + 2] += p.z * live; if (p.l <= 0) pP[i * 3 + 1] = -9; } } pG.attributes.position.needsUpdate = true;
  if (net.userData.k > .02) { net.userData.k *= Math.exp(-dt * 6); const p = net.geometry.attributes.position, q = net.userData.k * Math.cos(now * .03) * .06; for (let i = 0; i < p.count; i++) p.setZ(i, q * Math.exp(-((p.getX(i) - net.userData.x) ** 2) * 18)); p.needsUpdate = true; }
  const exc = G.state === 'point' && G.mode === 'match' ? 1 : Math.min(1, (G.rally || 0) / 14); if (crowdG) crowdG.gain.value += ((on ? .02 + exc * .07 : .012) - crowdG.gain.value) * .05;
  key.intensity = lerp(1.25, .55, k);
}
function ghost(now, rp, kf) { // main fantôme : montre le geste attendu
  const g = $('#ghost'), s = G.mode === 'tuto' && G.state === 'rally' && G.wait ? TUTO[G.step] : null, serv = G.state === 'myserve' && (sv.nServe | 0) < 3; if (E.scr !== 'play' || !rp || !(s || serv)) { g.style.opacity = 0; return; }
  const p = project(rp.x, rp.y, rp.z, G.aspect), w = app.clientWidth; let q = serv ? (now / 1300) % 1 : Math.max(0, Math.min(1, 1 - kf)), dx = 0, dy = OFF + .05; const e = serv ? Math.max(0, (q - .3) / .5) : Math.max(0, (q - .82) / .18), m = Math.min(1, e); if (!s || s.key !== 'block') { dy += (.13 - m * .42) * (s && (s.key === 'chop' || s.key === 'drop') ? -1 : 1); if (s && s.key === 'side') dx = (m - .3) * .26 * (G.ok % 2 ? -1 : 1); } g.style.left = (.5 + (p.x + dx - .5) / GAIN) * w + 'px'; g.style.top = (p.y + dy) * w + 'px'; g.style.opacity = serv ? (q > .85 ? 0 : .9) : .85;
}
// crochets de test
window.__jeu = { G, sv, etat() { const w = G.wait, a = app.getBoundingClientRect(), P = p => { const q = project(p.x, p.y, p.z, G.aspect); return { x: Math.round(a.left + q.x * a.width), y: Math.round(a.top + q.y * a.width) }; }; return { ecran: E.scr, phase: G.state, mode: G.mode, adversaire: G.cfg.name, score: G.score, echange: G.rally, balle: P(G.ball), cible: w ? { ...P(w.p), dansMs: Math.round((w.tc - G.t) / (G.cfg.gs * G.allure() * (G.slow || 1)) * 1000), haute: !!w.high, coupee: G.spinIn.t < -.3 } : null, adversaireX: +G.opp.x.toFixed(2), qualite: qual, imageMs: Math.round(fpsA) }; }, step, R, S, cam };
sndUI(); rondUI(); home(); if (P2P && codeOf()) duoOpen(); addEventListener('hashchange', () => { if (P2P && codeOf() && !duo.playing) duoOpen(); }); requestAnimationFrame(frame);
