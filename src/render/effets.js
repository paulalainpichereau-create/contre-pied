import * as THREE from 'three';
import { TB, GEAR, ZONE } from '../physics/constants.js';
import { COLORS, eq } from '../ui/sauvegarde.js';
import { S, mat, mesh, tex } from './scene.js';
import { racketMesh } from './raquettes.js';
// ===== RENDU : balle, traînée, raquette du joueur, repère =====
export const ball = mesh(new THREE.SphereGeometry(.0245, 20, 14), mat('#fff6e2', .5, { emissive: '#ffe9c2', emissiveIntensity: .55 }));
const blobT = tex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
export const blob = mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 0, 0, 0, S, false); blob.rotation.x = -Math.PI / 2;
export const TN = 26, tG = new THREE.BufferGeometry(), tP = new Float32Array(TN * 6), tC = new Float32Array(TN * 6); tG.setAttribute('position', new THREE.BufferAttribute(tP, 3)); tG.setAttribute('color', new THREE.BufferAttribute(tC, 3)); { const ix = []; for (let i = 0; i < TN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tG.setIndex(ix); }
export const trail = new THREE.Mesh(tG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false, toneMapped: false })); trail.frustumCulled = false; S.add(trail);
export const spinCol = s => s.t < -.3 ? [.2, .62, 1] : Math.abs(s.s) > .3 ? [.45, .95, .25] : s.t > .4 ? [1, .42, .12] : [.85, .78, .62];
export const me = new THREE.Group(); S.add(me); export let myR, hero;
let imposee = null; export function raquetteTournoi(c) { if (c === imposee) return; imposee = c; const v = hero.visible; buildMine(); hero.visible = v; } // la couleur du tournoi remplace celle du joueur, jamais ses réglages
export function buildMine() { const e = eq(), c = imposee || (COLORS[e.col] || COLORS[0])[0], b = GEAR.bois.find(o => o.id === e.bois) || GEAR.bois[0], sp = { fine: .4, moyenne: 1, epaisse: 2.2 }[e.mousse] || 1, mk = () => { const r = racketMesh(c, c, '#1f3f50', 1, 1, b.col, sp); for (const k of ['f', 'b']) { const m = r.userData[k].material; m.emissive.set(c).multiplyScalar(.16); if (e.rev === 'picots') { m.roughness = .95; m.clearcoat = 0; } if (e.rev === 'adherent') { m.roughness = .3; m.clearcoat = .8; } if (e.rev === 'tendu') { m.roughness = .2; m.clearcoat = 1; } } return r; };
  for (const o of [myR, hero]) if (o) { o.parent.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); } myR = mk(); myR.scale.setScalar(1.62); me.add(myR); hero = mk(); hero.scale.setScalar(2.7); hero.position.set(0, 1.56, -1.7); hero.visible = false; S.add(hero); }
buildMine();
const ringG = new THREE.RingGeometry(.088, .102, 48), rM = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, side: 2, fog: false, toneMapped: false });
export const ringA = mesh(ringG, rM('#ffffff'), 0, 0, 0, S, false), ringB = mesh(new THREE.RingGeometry(.094, .102, 48), rM('#ffffff'), 0, 0, 0, S, false); ringA.renderOrder = ringB.renderOrder = 5; ringA.visible = ringB.visible = false;
export const zone = new THREE.Mesh(new THREE.PlaneGeometry(TB.W * 2, ZONE - .02), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .34, depthWrite: false, toneMapped: false })); zone.rotation.x = -Math.PI / 2; zone.position.set(0, TB.H + .004, -(ZONE + .02) / 2); zone.visible = false; S.add(zone);
export const PN = 70, pG = new THREE.BufferGeometry(), pP = new Float32Array(PN * 3).fill(-9), pV = [...Array(PN)].map(() => ({ x: 0, y: 0, z: 0, l: 0 })); pG.setAttribute('position', new THREE.BufferAttribute(pP, 3)); const parts = new THREE.Points(pG, new THREE.PointsMaterial({ color: '#ffd89a', size: .022, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); parts.frustumCulled = false; S.add(parts); let pi = 0;
export function burst(p, n, sp) { for (let i = 0; i < n; i++) { const k = pi++ % PN, v = pV[k], a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = sp * (.4 + Math.random()), c = Math.sqrt(1 - u * u); pP[k * 3] = p.x; pP[k * 3 + 1] = p.y; pP[k * 3 + 2] = p.z; v.x = Math.cos(a) * c * s; v.y = u * s + .5; v.z = Math.sin(a) * c * s; v.l = .35 + Math.random() * .25; } }
