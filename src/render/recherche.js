// ===== RECHERCHE D'ADVERSAIRE : la salle est noire, ma raquette éclairée, celle d'en face n'est qu'une ombre. Quand quelqu'un arrive, elle s'allume et les deux claquent sur la balle ; puis la caméra recule jusqu'à ma place et le match commence =====
import * as THREE from 'three';
import { S, cam, spot, key, v3, mesh, mat } from './scene.js';
import { racketMesh, couleurDe } from './raquettes.js';
import { me, myR, ball, blob, trail, ringA, ringB } from './effets.js';
import { joie } from './foule.js';
import { E } from '../ui/etat.js';
import { SFX, buzz } from '../ui/audio.js';
const borne = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a))), L = (a, b, k) => a + (b - a) * k, sort = k => 1 - (1 - k) ** 4, doux = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const calme = matchMedia('(prefers-reduced-motion: reduce)'), C = v3(0, 1.62, .3), CHOC = .52, VOL = 1.15; // secondes : de l'arrivée au choc, puis le retour à ma place
let g = null, a, b, bal, eclat, poudre, grains, lum, t = 0, tA = -1, tJ = -1, choc = false;
// une lumière de la salle baisse pendant la recherche ; si la salle change entre-temps (autre arène), c'est la nouvelle valeur qui compte
const suivis = []; const suis = (o, c) => suivis.push({ o, c, base: o[c], mis: o[c] });
const regle = f => suivis.forEach((s, i) => { if (s.o[s.c] !== s.mis) s.base = s.o[s.c]; s.mis = s.o[s.c] = s.base * f(i); });
const hemi = S.children.find(o => o.isHemisphereLight), rims = S.children.filter(o => o.isDirectionalLight && o !== key);
const peint = (r, k) => r.traverse(m => { if (m.material) { const c = m.userData.c0 || (m.userData.c0 = m.material.color.clone()); m.material.color.copy(c).multiplyScalar(k); } });
function construit() {
  g = new THREE.Group(); a = myR.clone(); a.visible = true; g.add(a); b = racketMesh('#8f97a3', '#8f97a3', '#1f3f50'); g.add(b); peint(b, .03); bal = mesh(new THREE.SphereGeometry(.0265, 28, 20), mat('#fff6e2', .45, { emissive: '#ffe9c2', emissiveIntensity: .7 }), 0, 0, 0, g);
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), d = x.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, 'rgba(255,240,215,1)'); d.addColorStop(1, 'rgba(255,240,215,0)'); x.fillStyle = d; x.fillRect(0, 0, 32, 32); const rond = new THREE.CanvasTexture(c);
  eclat = new THREE.Sprite(new THREE.SpriteMaterial({ map: rond, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); eclat.position.copy(C); g.add(eclat);
  grains = [...Array(120)].map(() => [Math.random() * 3 - 1.5, Math.random() * 2.4, Math.random() * 4 - 2, Math.random()]); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(360), 3)); poudre = new THREE.Points(q, new THREE.PointsMaterial({ map: rond, size: .018, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); poudre.frustumCulled = false; g.add(poudre);
  const P = (col, x, y, z) => { const l = new THREE.PointLight(col, 0, 4, 1.6); l.position.set(x, y, z); g.add(l); return l; }, F = (x, y, z, u, v, o) => { const l = new THREE.SpotLight('#fff0dc', 0, 6, o, .7, 1.2); l.position.set(x, y, z); l.target.position.set(u, v, .3); g.add(l, l.target); return l; };
  lum = { a: P('#ff5a3c', -1, 1.25, .75), b: P('#8fb4d8', .95, 2.15, -.55), fa: F(-.5, 2.6, 2.2, -.32, 1.22, .24), fb: F(.9, 2.3, 2.3, .3, 1.95, .5) }; S.add(g); { const c = myR.userData.f.material.color, v = c.r * .3 + c.g * .59 + c.b * .11; lum.k = L(40, 11, borne(.01, .1, v)); } // une raquette noire demande plus de lumière
  suivis.length = 0; suis(hemi, 'intensity'); suis(spot, 'intensity'); suis(S, 'environmentIntensity'); rims.forEach(r => suis(r, 'intensity')); }
export const active = () => !!g;
export const noir = () => g ? tJ < 0 ? tA < 0 ? 0 : .15 : .3 * borne(0, VOL, t - tJ) : null; // éclairage du public
export function cherche() { if (g) return; construit(); t = 0; tA = tJ = -1; choc = false; }
export function arrive(nom) { if (!g || tA >= 0) return; tA = t; const c = couleurDe(nom); b.traverse(m => { if (m === b.userData.f || m === b.userData.b) m.userData.c0 = new THREE.Color(c); }); lum.b.color.set(c); }
export function range() { if (!g) return; S.remove(g); const miens = new Set(); myR.traverse(m => { miens.add(m.geometry); miens.add(m.material); }); g.traverse(m => { if (m.geometry && !miens.has(m.geometry)) m.geometry.dispose(); const x = m.material; if (x && !miens.has(x)) { if (x.map) x.map.dispose(); x.dispose(); } if (m.isLight) m.dispose(); }); g = null; t = 0; tA = tJ = -1;
  suivis.forEach(s => { if (s.o[s.c] === s.mis) s.o[s.c] = s.base; }); suivis.length = 0; cam.up.set(0, 1, 0); if (E.foe) E.foe.root.visible = true; }
const p0 = v3(), p1 = v3(), T0 = v3(), T1 = v3(), q1 = new THREE.Quaternion(), s1 = v3();
const rejoint = (o, r, k) => { r.updateWorldMatrix(true, false); r.matrixWorld.decompose(p1, q1, s1); o.position.lerp(p1, k); o.quaternion.slerp(q1, k); o.scale.lerp(s1, k); };
// appelé à la fin de chaque image : la caméra du jeu est déjà posée, on part d'ici et on la rejoint. fovJeu : son ouverture normale
export function anime(dt, fovJeu) {
  if (!g) return; const ecran = E.scr; if (ecran !== 'tn' && ecran !== 'play' || ecran === 'tn' && !document.querySelector('#tc .ren')) return range();
  t += dt; if (ecran === 'play' && tJ < 0) { if (tA < 0) return range(); tJ = Math.max(t, tA + CHOC + .2); } const j = tJ < 0 ? 0 : borne(0, VOL, t - tJ); if (j >= 1) return range();
  const s = doux(j), u = tA < 0 ? -1 : t - tA, la = tA < 0 ? 0 : borne(0, .12, u), av = tA < 0 ? 0 : calme.matches ? 1 : borne(0, CHOC, u) ** 3, f = tA < 0 ? 0 : sort(borne(0, .25, u)), v = u - CHOC, ch = v > 0 && !calme.matches ? Math.exp(-v * 8) : 0, rec = v > 0 ? .16 * (1 - Math.exp(-v * 7)) : 0;
  if (v > 0 && !choc) { choc = true; SFX.hit(.9); SFX.tonne(); SFX.crowd(.7); buzz([35, 40, 20]); joie(1, 2); }
  regle(i => L([.07, 0, .22][i] ?? .16, 1, s)); key.intensity = L(.09, key.intensity, s);
  a.position.set(L(-.27, -.1, av) - rec * .55, C.y + L(-.33, -.125, av) - rec * .7, C.z); a.rotation.set(-.1, L(.75 + Math.sin(t * .9) * .35, 1.05, f), L(-.5, -.72, av)); a.scale.setScalar(2.2);
  b.position.set(L(.27, .1, av) + rec * .55, C.y + L(.36, .135, av) + rec * .7, C.z - .02); b.rotation.set(.1, L(-.55 + Math.sin(t * .55) * .4, Math.PI - 1.05, f), L(2.5, 2.42, av)); b.scale.setScalar(2.2); if (la > 0) peint(b, L(.03, 1, la));
  bal.position.set(C.x, C.y + .012 + Math.sin(t * 2) * .02 * (1 - f), C.z);
  if (tJ >= 0) { me.updateMatrixWorld(true); rejoint(a, myR, s); if (E.foe) rejoint(b, E.foe.rk || E.foe.root, s); bal.position.lerp(ball.position, s); } me.visible = ball.visible = blob.visible = trail.visible = ringA.visible = ringB.visible = false; if (E.foe) E.foe.root.visible = false;
  lum.a.intensity = 2.2 * (1 - s); lum.b.intensity = L(1.1, 3, la) * (1 - s); lum.fa.intensity = lum.k * (1 - s); lum.fb.intensity = 13 * la * (1 - s);
  { const w = borne(0, .5, v); eclat.scale.setScalar(.2 + 1.1 * sort(w)); eclat.material.opacity = v > 0 && w < 1 ? (1 - w) ** 2 : 0; }
  { const p = poudre.geometry.attributes.position; grains.forEach((d, i) => p.setXYZ(i, d[0] + Math.sin(t * .25 + d[3] * 9) * .15, .5 + ((d[1] - t * .045 * (.4 + d[3])) % 2.4 + 2.4) % 2.4, d[2])); p.needsUpdate = true; poudre.material.opacity = .5 * (1 - s); }
  cam.getWorldDirection(T0); T1.copy(cam.position).addScaledVector(T0, 5.9); p0.set(Math.sin(t * .4) * .1 * (calme.matches ? 0 : 1), 1.6, L(2.3, 2.12, sort(borne(0, 4, t))) + .12 * ch); p0.lerp(cam.position, s); T0.set(0, 1.6, .3).lerp(T1, s); p0.x += Math.sin(t * 95) * .02 * ch; p0.y += Math.cos(t * 83) * .02 * ch;
  const r = L(-.1, 0, s); cam.position.copy(p0); cam.up.set(Math.sin(r), Math.cos(r), 0); cam.fov = L(46, fovJeu, s); cam.updateProjectionMatrix(); cam.lookAt(T0); }
