// ===== PUBLIC : un seul objet, dessiné en une fois et animé par la carte graphique. Aucune image, quelques dizaines de Ko =====
import * as THREE from 'three';
import { S } from './scene.js';
import { hasard } from '../physics/outils.js';
const RANGS = 7, PAR = 19, N = RANGS * PAR, COTE = 19, NL = N + RANGS * COTE * 2, calme = matchMedia('(prefers-reduced-motion: reduce)');
function silhouette() { // buste, tête, cheveux, deux bras. part : 0 vêtement, 1 peau, 2 cheveux ; bras : -1 / 1 pour ce qui se lève
  const P = [], K = [], B = [], I = []; const forme = (pts, part, bras = 0) => { const o = P.length / 3; for (const [x, y] of pts) { P.push(x, y, part === 2 ? .012 : part === 1 ? .006 : bras ? .003 : 0); K.push(part); B.push(bras * (Math.abs(x) > .2 || y < .3 ? 1 : 0)); } for (let i = 1; i < pts.length - 1; i++) I.push(o, o + i, o + i + 1); };
  const rond = (cx, cy, rx, ry, a0, a1, n) => [...Array(n + 1)].map((_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), T = Math.PI;
  forme([[-.19, 0], [.19, 0], [.21, .34], [.13, .45], [-.13, .45], [-.21, .34]], 0); forme([[-.05, .42], [.05, .42], [.05, .5], [-.05, .5]], 1); forme(rond(0, .58, .095, .12, 0, T * 2, 9), 1); forme(rond(0, .61, .105, .11, 0, T, 6), 2);
  for (const s of [-1, 1]) { const q = [[s * .13, .42], [s * .2, .36], [s * .27, .08], [s * .2, .06]]; forme(s > 0 ? q.reverse() : q, 0, s); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('bras', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); return g; }
const U = { t: { value: 0 }, joie: { value: 0 }, sol: { value: 0 }, eclat: { value: .3 }, equipe: { value: new THREE.Color('#ffd23f') }, nuit: { value: new THREE.Color('#16181d') } };
const M = new THREE.ShaderMaterial({ uniforms: U, side: 2, vertexShader: `attribute float part,bras;attribute vec4 pos,habit;attribute vec2 vie;uniform float t,joie,sol,eclat;uniform vec3 equipe,nuit;varying vec3 c;
void main(){vec3 p=position;float a=smoothstep(vie.y*.75,vie.y*.75+.25,joie),w=t*(6.+vie.y*4.)+vie.x*6.28;
if(bras!=0.){float k=a*(.75+.25*sin(w));p.y=mix(p.y,.42+(.42-p.y)*1.05,k);p.x+=bras*a*.05*sin(w);}
p.y+=a*max(0.,sin(w))*.09;p.x+=sin(t*.6+vie.x*6.28)*.012+sol*.02*sin(t*3.+vie.x*6.28);p*=pos.w;
vec3 peau=mix(vec3(.62,.40,.28),vec3(.20,.11,.07),habit.w);c=part<.5?(fract(habit.w*7.)>.8?equipe*.5:habit.rgb):part<1.5?peau:vec3(.05,.035,.03);
c=mix(c*(.75+.25*position.y/.6),nuit,.18+.085*(-pos.z-6.))*eclat;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+pos.xyz,1.);}`,
  fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
export const foule = (() => { const g = silhouette(), h = hasard(77), A = new Float32Array(NL * 4), H = new Float32Array(NL * 4), V = new Float32Array(NL * 2), ordre = [...Array(N).keys()].sort(() => h() - .5), TEINTES = [[.10, .13, .20], [.20, .06, .05], [.07, .16, .15], [.22, .19, .14], [.13, .10, .17], [.06, .07, .09]];
  ordre.forEach((n, i) => { const r = n / PAR | 0, k = n % PAR, vide = 0; A.set([(k - (PAR - 1) / 2) * .5 + (r % 2) * .22 + (h() - .5) * .14, .72 + r * .42 + .015 - .05 * h(), -6 - r * .7 + .1, .94 + h() * .16 - vide], i * 4); const c = TEINTES[h() * TEINTES.length | 0]; H.set([...c, h()], i * 4); V.set([h(), h()], i * 2); });
  for (let i = N; i < NL; i++) { const n = i - N, r = n % RANGS, k = n / RANGS >> 1 | 0, sd = (n / RANGS | 0) % 2 ? 1 : -1, c = TEINTES[h() * TEINTES.length | 0]; A.set([sd * (4.98 + k * .5) + (r % 2) * .22 + (h() - .5) * .14, .72 + r * .42 + .015 - .05 * h(), -6 - r * .7 + .1, .94 + h() * .16], i * 4); H.set([...c, h()], i * 4); V.set([h(), h()], i * 2); } // places des côtés, montrées sur écran large
  g.setAttribute('pos', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('habit', new THREE.InstancedBufferAttribute(H, 4)); g.setAttribute('vie', new THREE.InstancedBufferAttribute(V, 2)); g.instanceCount = N; const m = new THREE.Mesh(g, M); m.frustumCulled = false; S.add(m); return m; })();
let but = 0, tient = 0, large = false; export const fouleLarge = v => { large = v; };
export function joie(v, s = 1.4) { but = Math.max(but, v); tient = Math.max(tient, s); } // le public se lève : 0 calme, 1 toute la salle debout
export function vitFoule(dt, tension, qual, eclat = .3) { U.eclat.value += (eclat - U.eclat.value) * Math.min(1, dt * 4); U.t.value = calme.matches ? 0 : (U.t.value + dt) % 1000; if (tient > 0 && (tient -= dt) <= 0) but = 0; U.joie.value += ((calme.matches ? 0 : but) - U.joie.value) * Math.min(1, dt * (but > U.joie.value ? 9 : 2.2)); U.sol.value += (tension - U.sol.value) * Math.min(1, dt * 2); foule.geometry.instanceCount = large ? (qual > 0 ? NL : N) : qual > 0 ? N : N * .6 | 0; }
export function couleurFoule(equipe, nuit) { U.equipe.value.set(equipe); U.nuit.value.set(nuit); }
