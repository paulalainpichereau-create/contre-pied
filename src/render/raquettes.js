import * as THREE from 'three';
import { v3, S, mat, mesh } from './scene.js';
import { G } from '../ui/partie.js';
// ===== RENDU : les raquettes =====
const UP = v3(0, 1, 0), _d = v3(), _q = new THREE.Quaternion();
export function racketMesh(front = '#c9341f', back = '#1a1614', grip = '#2b4a5c', w = 1, h = 1, wood_ = '#d3a566', sponge = 1) { // lame vers +y, manche vers -y, face avant vers +z
  const g = new THREE.Group(), rx = .079 * w, ry = .083 * h, head = (k, cutY) => { const p = [], a0 = Math.asin(Math.max(-1, cutY / (ry * k))); for (let i = 0; i <= 56; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 56; p.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k)); } return p; };
  const ex = (pts, d, bev) => { const G = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 1 }); G.translate(0, 0, -d / 2); return G; };
  const wood = head(1, -ry * .80), nk = [new THREE.Vector2(-.0165, -ry - .012), new THREE.Vector2(.0165, -ry - .012)]; mesh(ex([...wood, ...nk], .0042, .0008), mat(wood_, .55), 0, 0, 0, g); for (const z of [-1, 1]) mesh(ex(head(.98, -ry * .72), .0016 * sponge, .0003), mat('#f0c987', .9), 0, 0, z * (.0034 + .0008 * sponge), g);
  const f = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: front, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, .0046 + .0016 * sponge, g), b = mesh(ex(head(.985, -ry * .72), .0014, .0006), new THREE.MeshPhysicalMaterial({ color: back, roughness: .42, clearcoat: .35, clearcoatRoughness: .45 }), 0, 0, -.0046 - .0016 * sponge, g);
  const hp = [[-.0135, .0], [-.0128, -.045], [-.0165, -.098], [.0165, -.098], [.0128, -.045], [.0135, 0]].map(q => new THREE.Vector2(...q)); mesh(ex(hp, .017, .0028), mat(grip, .5), 0, -ry + .004, 0, g); for (const z of [-.0117, .0117]) mesh(new THREE.BoxGeometry(.007, .088, .0012), mat('#efe2c6', .5), 0, -ry - .045, z, g); mesh(new THREE.CylinderGeometry(.0062, .0062, .0014, 20), mat('#e2b04a', .25, { metalness: .8 }), 0, -ry - .012, .0124, g).rotation.x = Math.PI / 2;
  g.userData = { f, b }; return g; }
// couleur, proportions et façon de bouger de chacun
export const STYLE = { milo: { c: '#8c4f7c', g: '#3a2b3d', w: 1, h: 1, f: 2.1, a: .022, r: .10 }, ada: { c: '#2f9f96', g: '#efe6d2', w: 1.1, h: 1.08, f: 1.5, a: .03, r: .22 }, teo: { c: '#e2702a', g: '#1b1b1d', w: .98, h: .95, f: 6.5, a: .016, r: .06 }, suri: { c: '#7fae3c', g: '#3a2147', w: .95, h: 1.05, f: 2.6, a: .03, r: .55 }, viktor: { c: '#5f7f9f', g: '#1b1b1d', w: 1.12, h: 1.12, f: .9, a: .008, r: .02 }, duo: { c: '#2767b8', g: '#1f3f50', w: 1, h: 1, f: 2, a: .008, r: .08 }, iris: { c: '#e0a62e', g: '#17181b', w: 1, h: 1.03, f: 3.2, a: .02, r: .14 } };
const PAL = Object.keys(STYLE).filter(k => k !== 'duo'), PRENOMS = { milo: 'milo', ada: 'ada', téo: 'teo', suri: 'suri', viktor: 'viktor', iris: 'iris' };
export function couleurDe(nom, prises = []) { const s = String(nom || ''), k = PRENOMS[s.toLowerCase().replace(/ \d+$/, '')]; let i = k ? PAL.indexOf(k) : [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PAL.length; for (let n = 0; n < PAL.length && prises.includes(STYLE[PAL[i]].c); n++) i = (i + 1) % PAL.length; return STYLE[PAL[i]].c; } // la même couleur pour un même nom, partout
export class Player {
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
export class Robot {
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
