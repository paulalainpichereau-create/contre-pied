import * as THREE from 'three';
import { TB } from '../physics/constants.js';
import { $ } from '../ui/sauvegarde.js';
// ===== RENDU : scène =====
export const app = $('#app'), V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
export const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); app.prepend(R.domElement);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
export const S = new THREE.Scene(); S.background = new THREE.Color('#16181d'); S.fog = new THREE.Fog('#16181d', 10, 24);
export const cam = new THREE.PerspectiveCamera(60, .5, .05, 40);
export const mat = (c, r = .75, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, p = S, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; p.add(o); return o; };
export function tex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
S.add(new THREE.HemisphereLight('#ffe9cf', '#a8705a', .75));
export const spot = new THREE.SpotLight('#fff0d8', 78, 16, .62, .55, 1.7); spot.position.set(.6, 6.2, .8); spot.target.position.set(0, .4, -.7); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 2; spot.shadow.camera.far = 9; spot.shadow.bias = -.0012; spot.shadow.radius = 4; S.add(spot, spot.target);
const rimA = new THREE.DirectionalLight('#8fc3e6', 2.2); rimA.position.set(-4, 1.3, -6); S.add(rimA);
export const rimB = new THREE.DirectionalLight('#ffb27a', 1.7); rimB.position.set(4.5, 1.1, -5); S.add(rimB);
export const key = new THREE.DirectionalLight('#ffe7cc', .55); key.position.set(-1.5, 3, 5); S.add(key);
{ const e = new THREE.Scene(), P = new THREE.PMREMGenerator(R), box = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); }; e.background = new THREE.Color('#0b0807'); box('#fff0d8', 9, 0, 5, 0, 3, .1, 1.2); box('#ffd9a8', 6, 0, 3.4, 5, 4, .7, .1); box('#8fc3e6', 5, -5, 2, -2, .1, 2, 3); box('#ffb27a', 5, 5, 2, -2, .1, 2, 3); box('#5a1d12', 1, 0, -2, 0, 12, .1, 12); S.environment = P.fromScene(e, .03).texture; S.environmentIntensity = .45; P.dispose(); }
// sol rouge éclairé au centre
export const floor = mesh(new THREE.PlaneGeometry(26, 26), mat('#8a2413', .85, { map: tex(512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h * .46, 20, w / 2, h * .46, 190); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#dcd6d4'); g.addColorStop(1, '#8a8280'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .07})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }) }), 0, 0, 0, S, false); floor.material.envMapIntensity = .12; floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
for (const [w, h, x, z] of [[7.4, .05, 0, -4.4], [7.4, .05, 0, 4.6], [.05, 9, -3.7, .1], [.05, 9, 3.7, .1]]) { const l = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .7 }), x, .004, z, S, false); l.rotation.x = -Math.PI / 2; }
// lignes des autres terrains du gymnase
for (const [w, h, x, z, a, c] of [[.045, 16, -1.9, -1, -.32, '#ffd23f'], [.045, 16, 2.6, -1, .2, '#1f6f86']]) { const l = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), x, .003, z, S, false); l.rotation.set(-Math.PI / 2, 0, a); }
{ const l = mesh(new THREE.RingGeometry(2.3, 2.345, 72), new THREE.MeshStandardMaterial({ color: '#1f6f86', roughness: .8 }), 2.2, .0035, -2.6, S, false); l.rotation.x = -Math.PI / 2; }
// table
const table = new THREE.Group(); S.add(table);
const plateau = coul => tex(512, 920, (c, w, h) => { c.fillStyle = coul; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.lineWidth = 2.5; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); });
const topTex = plateau('#12495c');
const tt = mesh(new THREE.BoxGeometry(TB.W * 2, .03, TB.L * 2), [mat('#0b2c3b'), mat('#0b2c3b'), mat('#fff', .27, { map: topTex }), mat('#0b2c3b'), mat('#e9dcc3'), mat('#e9dcc3')], 0, TB.H - .015, 0, table); tt.receiveShadow = true;
for (const z of [-.95, .95]) { for (const x of [-.55, .55]) mesh(new THREE.CylinderGeometry(.028, .028, .74, 10), mat('#1a1614', .4, { metalness: .6 }), x, .37, z, table); mesh(new THREE.BoxGeometry(1.2, .05, .05), mat('#1a1614', .4, { metalness: .6 }), 0, .2, z, table); }
const netT = tex(256, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(12,14,16,.95)'; c.lineWidth = 1.4; for (let x = 0; x <= w; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }, [2, 1]);
export const net = mesh(new THREE.PlaneGeometry(1.83, TB.NET, 24, 4), new THREE.MeshStandardMaterial({ map: netT, transparent: true, side: 2, color: '#9aa' }), 0, TB.H + TB.NET / 2, 0, table, false), band = mesh(new THREE.BoxGeometry(1.83, .016, .008), mat('#f7f0e0', .6, { emissive: '#554f45' }), 0, TB.H + TB.NET - .008, 0, table);
for (const x of [-.92, .92]) mesh(new THREE.CylinderGeometry(.012, .012, .2, 8), mat('#1a1614', .4), x, TB.H + .07, 0, table);
// séparations autour de l'aire de jeu
let mur = '#1f6f86', imgP = null;
const adT = t => tex(1024, 128, (c, w, h) => { c.fillStyle = mur; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '900 92px BS,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((s, i) => { const x = w * (i + .5) / t.length; if (s === LOGO && imgP) { const k = Math.min(92 / imgP.height, 172 / imgP.width), a = imgP.width * k, b = imgP.height * k; c.drawImage(imgP, w / 2 + (x < w / 2 ? -178 : 178) - a / 2, (h - b) / 2, a, b); } else if (s && s !== LOGO) c.fillText(s, x, h / 2 + 4, w / t.length - 24); }); });
const bMat = [], LOGO = '\u0001', PANN = [[''], ['Sidespin', 'Hall 7'], ['Hall 7', 'Sidespin']];
function boards(tx, x, z, ry, w) { const m = mat('#fff', .8, { map: adT(tx) }); bMat.push([m, tx]); const b = mesh(new THREE.BoxGeometry(w, .72, .05), [mat('#16181d'), mat('#16181d'), mat('#ffd23f'), mat('#16181d'), m, m], x, .36, z, S, false); b.rotation.y = ry; }
boards(PANN[0], 0, -5.1, 0, 8.6); boards(PANN[1], -4.1, -.6, Math.PI / 2, 9); boards(PANN[2], 4.1, -.6, -Math.PI / 2, 9);
if (document.fonts) document.fonts.load('900 40px BS').then(panneaux).catch(() => { });
function panneaux() { bMat.forEach(([m, t]) => { m.map.dispose(); m.map = adT(t); }); }
// habillage d'un tournoi : table, panneaux et logo au fond, de part et d'autre de l'axe où passe la balle
let tenue = '';
const tamise = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(10,12,16,.5)'; x.fillRect(0, 0, c.width, c.height); return c; }; // la balle blanche passe devant : le logo du fond reste plus sombre qu'elle
export function habilleSalle(h) { const cle = h ? [h.nom, h.table, h.img ? h.logo.length + h.logo.slice(-24) : ''].join('|') : ''; if (cle === tenue) return; tenue = cle; mur = h ? h.table : '#1f6f86'; imgP = h && h.img ? tamise(h.img) : null; const top = tt.material[2]; top.map.dispose(); top.map = plateau(h ? h.table3d : '#12495c');
  const T = h ? [['', imgP ? LOGO : '', '', imgP ? LOGO : '', ''], [h.nom, 'Sidespin'], ['Sidespin', h.nom]] : PANN; bMat.forEach((b, i) => { b[1] = T[i]; }); panneaux(); }
// gradins vides dans l'ombre
for (let r = 0; r < 7; r++) { const y = .72 + r * .42, z = -6 - r * .7; mesh(new THREE.BoxGeometry(16, .42, .7), mat(r % 2 ? '#1b1e24' : '#22262d', 1), 0, y - .2, z, S, false); mesh(new THREE.BoxGeometry(16, .018, .02), mat('#4a505b', .6), 0, y + .015, z + .35, S, false); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(.09, .03, .3), new THREE.MeshBasicMaterial({ color: '#6b4a2a' }), sd * 2.3, y + .03, z + .1, S, false); }
// faisceaux
const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { a: { value: .2 } }, vertexShader: 'varying float h;varying vec3 n;varying vec3 e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float a;varying float h;varying vec3 n;varying vec3 e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.);gl_FragColor=vec4(1.,.88,.7,1.)*a*f*h*h;}' });
{ const tm = mat('#2a2522', .6, { metalness: .5 }), lm = new THREE.MeshBasicMaterial({ color: '#fff3dc', fog: false, toneMapped: false }); for (const y of [4.02, 4.3]) mesh(new THREE.CylinderGeometry(.03, .03, 9, 8), tm, 0, y, -6.2, S, false).rotation.z = Math.PI / 2; for (let i = 0; i < 22; i++) { const m = mesh(new THREE.CylinderGeometry(.014, .014, .36, 6), tm, -4.4 + i * .42, 4.16, -6.2, S, false); m.rotation.z = i % 2 ? .75 : -.75; }
  [[-1.95, .28], [-1.12, .16], [1.12, -.16], [1.95, -.28]].forEach(([x, rz]) => { const g = new THREE.Group(); g.position.set(x, 3.86, -6.1); g.rotation.set(.16, 0, -rz); S.add(g); mesh(new THREE.CylinderGeometry(.1, .15, .26, 16), tm, 0, .06, 0, g, false); mesh(new THREE.SphereGeometry(.12, 16, 10), lm, 0, -.05, .02, g, false); const c = mesh(new THREE.ConeGeometry(1.0, 4.6, 28, 1, true), beamM, 0, -2.35, 0, g, false); c.renderOrder = 2; }); }
