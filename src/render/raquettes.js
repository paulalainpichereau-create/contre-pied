import * as THREE from 'three';
import { v3, S, mat, mesh } from './scene.js';
import { TB } from '../physics/constants.js';
import { G } from '../ui/partie.js';
// ===== RENDU : les raquettes =====
export function racketMesh(front = '#c9341f', back = '#1a1614', grip = '#2b4a5c', w = 1, h = 1, wood_ = '#d3a566', sponge = 1) { // lame vers +y, manche vers -y, face avant vers +z
  const g = new THREE.Group(), rx = .079 * w, ry = .083 * h, head = (k, cutY) => { const p = [], a0 = Math.asin(Math.max(-1, cutY / (ry * k))); for (let i = 0; i <= 56; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 56; p.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k)); } return p; };
  const ex = (pts, d, bev) => { const G = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 1 }); G.translate(0, 0, -d / 2); return G; };
  const wood = head(1, -ry * .80), nk = [new THREE.Vector2(-.0165, -ry - .012), new THREE.Vector2(.0165, -ry - .012)]; mesh(ex([...wood, ...nk], .0042, .0008), mat(wood_, .55), 0, 0, 0, g); for (const z of [-1, 1]) mesh(ex(head(.98, -ry * .72), .0016 * sponge, .0003), mat('#f0c987', .9), 0, 0, z * (.0034 + .0008 * sponge), g);
  const f = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: front, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, .0046 + .0016 * sponge, g), b = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: back, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, -.0046 - .0016 * sponge, g);
  const hp = [[-.0135, .0], [-.0128, -.045], [-.0165, -.098], [.0165, -.098], [.0128, -.045], [.0135, 0]].map(q => new THREE.Vector2(...q)); mesh(ex(hp, .017, .0028), mat(grip, .5), 0, -ry + .004, 0, g); for (const z of [-.0117, .0117]) mesh(new THREE.BoxGeometry(.007, .088, .0012), mat('#efe2c6', .5), 0, -ry - .045, z, g); mesh(new THREE.CylinderGeometry(.0062, .0062, .0014, 20), mat('#e2b04a', .25, { metalness: .8 }), 0, -ry - .012, .0124, g).rotation.x = Math.PI / 2;
  g.userData = { f, b }; return g; }
// couleur et proportions de chacun
export const STYLE = { milo: { c: '#8c4f7c', g: '#3a2b3d', w: 1, h: 1 }, ada: { c: '#2f9f96', g: '#efe6d2', w: 1.1, h: 1.08 }, teo: { c: '#e2702a', g: '#1b1b1d', w: .98, h: .95 }, suri: { c: '#7fae3c', g: '#3a2147', w: .95, h: 1.05 }, viktor: { c: '#5f7f9f', g: '#1b1b1d', w: 1.12, h: 1.12 }, duo: { c: '#2767b8', g: '#1f3f50', w: 1, h: 1 }, iris: { c: '#e0a62e', g: '#17181b', w: 1, h: 1.03 } };
const PAL = Object.keys(STYLE).filter(k => k !== 'duo'), PRENOMS = { milo: 'milo', ada: 'ada', téo: 'teo', suri: 'suri', viktor: 'viktor', iris: 'iris' };
export function couleurDe(nom, prises = []) { const s = String(nom || ''), k = PRENOMS[s.toLowerCase().replace(/ \d+$/, '')]; let i = k ? PAL.indexOf(k) : [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PAL.length; for (let n = 0; n < PAL.length && prises.includes(STYLE[PAL[i]].c); n++) i = (i + 1) % PAL.length; return STYLE[PAL[i]].c; } // la même couleur pour un même nom, partout
// La raquette d'en face se déplace comme un bras : elle part dès que la balle est jouée, accélère, ralentit, et arrive au point de rencontre juste avant la balle. Aucun geste de frappe
const AVANCE = .09, REPLI = .55; // elle est en place un peu avant la balle ; puis elle revient en une demi-seconde
// Comment la raquette aborde la balle : [bascule avant, bascule de côté, décalage en hauteur, décalage en profondeur]
const PRISES = {
  lift: [.2, -.24, -.02, -.035],    // effet lifté : presque droite, un peu fermée, derrière la balle
  coupe: [-.95, -.75, -.06, -.04],   // effet coupé : ouverte, face vers le haut, sous la balle
  cote: [-.15, -1.2, -.02, -.035],   // effet latéral : manche sur le côté
  dessous: [1.5, 0, -.055, -.01] };  // balle basse au-dessus de la table : à plat, dessous, le manche vers lui
export function prise(p, sp) { return p.z > -1.36 && p.y < 1.06 ? 'dessous' : sp && sp.t < -.25 ? 'coupe' : sp && Math.abs(sp.s) > .42 ? 'cote' : 'lift'; }
export class Player {
  constructor(o) { this.o = o; const s = this.s = STYLE[o.id]; this.root = new THREE.Group(); S.add(this.root); this.rk = racketMesh(s.c, '#1a1614', s.g, s.w, s.h, s.wd); this.root.add(this.rk); this.p = v3(0, 1, -1.55); this.v = v3(); this.t = Math.random() * 9; this.k = 1.9; this.touche = 0; this.tenue = 0; this.pr = 'lift'; this.i = [.1, -.24]; this.but = v3(); this.menu = false; }
  vers(but, T, dt) { for (let r = Math.min(dt, .1); r > 0; r -= .008) { const h = Math.min(.008, r), q = Math.max(.045, T); for (const a of 'xyz') { this.v[a] += (6 * (but[a] - this.p[a]) / q / q - 4 * this.v[a] / q) * h; this.p[a] += this.v[a] * h; } T -= h; } } // le mouvement le plus doux qui arrive à l'heure et s'arrête
  // o.base : où il se tient ; o.balle : où elle est, à l'écran ; o.vise : { p, reste, manque } quand elle vient vers lui ; o.frappe : il vient de la jouer ; o.sert : il a la balle en main
  update(dt, o) {
    this.t += dt; const t = this.t, b = this.but; let T = REPLI, size = 2.15; if (o.menu !== this.menu) { this.menu = o.menu; if (!o.menu) { this.p.set(o.base.x, 1, -1.55); this.v.set(0, 0, 0); } }
    if (o.menu) { this.p.set(0, 1.36 + Math.sin(t * 1.4) * .02, -1.7); this.rk.rotation.set(-.06, Math.sin(t * .8) * .75, -.32, 'YXZ'); size = 3.3; this.k += (size - this.k) * Math.min(1, dt * 7); this.rk.position.copy(this.p); this.rk.scale.setScalar(this.k); return; }
    if (o.frappe) this.touche = .07; else this.touche -= dt; if (o.prise) { this.pr = o.prise; this.tenue = .22; } else this.tenue -= dt;
    b.set(o.base.x, 1 + Math.sin(t * 1.7) * .008, -1.55);
    if (o.vise) { const w = o.vise; if (w.reste > .02 || w.manque) { b.set(w.p.x + w.manque, w.manque ? Math.max(w.p.y, TB.H + .2) : w.p.y, w.p.z); T = w.reste - AVANCE; if (w.manque) T = Math.max(.1, T); } else { w.tard ? b.copy(this.p) : b.set(o.balle.x, o.balle.y, Math.max(-2.2, o.balle.z)); T = .07; } }
    else if (this.touche > 0) { b.set(o.balle0.x, o.balle0.y, o.balle0.z); T = .05; } // au contact : la raquette est là d'où part la balle
    else if (o.sert) { b.set(o.balle.x - .1, o.balle.y - .06, -1.55); T = .22; }
    const A = PRISES[this.pr], sens = o.sens || 1; if (o.vise && !o.vise.manque || this.touche > 0) { b.y = Math.max(b.y + A[2], this.pr === 'dessous' ? TB.H + .035 : 0); b.z += A[3]; } // au contact, elle est derrière ou dessous, jamais au-dessus
    this.vers(b, T, dt); if (this.touche > 0 || o.vise && !o.vise.manque && !o.vise.tard) { const q = this.touche > 0 ? o.balle0 : o.balle, z = Math.min(q.z, o.balle.z) - .035; if (q.z > -3.2 && this.p.z > z && Math.hypot(this.p.x - q.x, this.p.y - q.y) < .4) { this.p.z = z; this.v.z = Math.min(0, this.v.z); this.p.x += (q.x - this.p.x) * .5; } if (o.frappe) { const d = Math.hypot(this.p.x - q.x, this.p.y - q.y), k = d > .1 ? 1 - .1 / d : 0; this.p.x += (q.x - this.p.x) * k; this.p.y += (q.y - this.p.y) * k; this.p.z = Math.max(this.p.z, Math.min(q.z, this.bz ?? q.z) - .12); } } if (o.balle) this.bz = o.balle.z; /* la raquette recule avec la balle : elle reste toujours derrière elle, la balle ne s'y enfonce jamais */ const p = this.p, haut = Math.max(.01, p.y - TB.H - .035), d = TB.L + p.z, k = d > -.03 && Math.abs(p.x) < TB.W + .12 ? Math.max(0, Math.min(1.42, Math.acos(Math.min(1, haut / .37)), Math.atan2(Math.max(0, d + .03), haut))) : 0; // au-dessus de la table, elle se couche juste assez, comme la mienne
    this.couche = (this.couche || 0) + (k - (this.couche || 0)) * (1 - Math.exp(-dt * 14)); { const q = this.tenue > 0, m = 1 - Math.exp(-dt * (q ? 20 : 9)); this.i[0] += ((q ? A[0] : .1) - this.i[0]) * m; this.i[1] += ((q ? A[1] * (Math.abs(A[1]) > .3 ? sens : 1) : -.24) - this.i[1]) * m; } const plat = this.couche / 1.42; this.rk.rotation.set(this.i[0] > 0 || plat > .02 ? Math.max(this.i[0] * (1 - plat), this.couche, this.i[0]) : this.i[0], 0, this.i[1] * (1 - plat) - Math.max(-.16, Math.min(.16, this.v.x * .05)), 'YXZ'); this.k += (size - this.k) * Math.min(1, dt * 7); this.rk.position.copy(p); this.rk.scale.setScalar(this.k);
  }
  dispose() { S.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
// Entraînement : un lance-balles, sans visage ni caractère. Même interface que Player.
export class Robot {
  constructor() { this.o = null; this.t = 0; this.kick = 0; const g = this.root = new THREE.Group(); S.add(g); const cy = (a, b, h, m, x, y, z, p = g) => mesh(new THREE.CylinderGeometry(a, b, h, 28), m, x, y, z, p);
    const body = mat('#d9d0bf', .55), dark = mat('#2a2523', .6), red = mat('#c4432b', .5); cy(.035, .045, .80, dark, 0, .42, 0); cy(.26, .30, .05, dark, 0, .03, 0);
    this.head = new THREE.Group(); this.head.position.set(0, 1.05, 0); g.add(this.head); const h = this.head; const b = cy(.17, .17, .30, body, 0, 0, 0, h); b.rotation.z = Math.PI / 2; for (const x of [-.155, .155]) { const r = cy(.176, .176, .03, red, x, 0, 0, h); r.rotation.z = Math.PI / 2; }
    this.tube = cy(.052, .06, .24, dark, 0, 0, .22, h); this.tube.rotation.x = Math.PI / 2; const lip = cy(.062, .062, .03, red, 0, 0, .33, h); lip.rotation.x = Math.PI / 2; this.lip = lip;
    cy(.19, .07, .17, mat('#8f8678', .7, { transparent: true, opacity: .55, side: 2 }), 0, .25, 0, h); const bm = mat('#fff6e2', .5); [[0, 0], [.085, .02], [-.08, .03], [.03, .09], [-.04, -.08], [.06, -.07]].forEach(([x, z], i) => mesh(new THREE.SphereGeometry(.036, 14, 10), bm, x, .32 + (i % 2) * .02, z, h));
    this.led = mesh(new THREE.SphereGeometry(.022, 14, 10), new THREE.MeshBasicMaterial({ color: '#5b2a20', toneMapped: false }), 0, .12, .135, h, false); g.position.set(0, 0, -1.80); }
  update(dt) { this.t += dt; const pre = G.state === 'oppserve' ? Math.max(0, 1 - (G.tServe - G.t) / .6) : 0; if (G.by === 1 && G.state === 'rally' && G.t < .05) this.kick = 1; this.kick *= Math.exp(-dt * 9); this.head.position.z = -.05 * this.kick + .012 * pre; this.head.rotation.x = -.10 * this.kick; this.led.material.color.set(pre > 0 ? '#ffcf6b' : '#5b2a20'); this.led.scale.setScalar(1 + pre * .5); }
  dispose() { S.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}
