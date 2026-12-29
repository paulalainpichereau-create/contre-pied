// ===== HABILLAGE D'UN TOURNOI : nom, logo, mot d'accueil et couleurs choisis par l'organisateur =====
// Les réglages passent par la même fonction de contrôle que le serveur. Rien ici ne touche au jeu : ni la balle, ni les effets, ni les repères de frappe.
import { habillage as controle } from '../../serveur/classement.js';
import { floor, habilleSalle } from '../render/scene.js';
import { $ } from './sauvegarde.js';
import { E } from './etat.js';
import { txt } from './messages.js';
import { home, show, decor } from './menus.js';
import { lisible, eteint, dominantes, lum, ecartTeinte } from './couleurs.js';
const CLE = 'sidespin-habillage', BASE = { sol: '#b23a22', table: '#1f6f86', accent: '#ffd23f' }, SERVEUR = import.meta.env.VITE_SERVEUR || '';
const PALETTES = [['Gymnase', BASE], ['Nuit bleue', { sol: '#1d3f8a', table: '#0f7a78', accent: '#ffb02e' }], ['Forêt', { sol: '#1f5a3a', table: '#1d4a8c', accent: '#ffe066' }], ['Prune', { sol: '#5b2a6e', table: '#1b5e73', accent: '#ff9f7a' }], ['Ardoise', { sol: '#3a4250', table: '#8c2f2a', accent: '#8fd8ff' }], ['Encre', { sol: '#23262e', table: '#1c57a6', accent: '#c6f04d' }]];
let H = null, img = null, plaque = false;
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } }, garder = () => { try { H ? localStorage.setItem(CLE, JSON.stringify(H)) : localStorage.removeItem(CLE); return true; } catch (e) { return false; } };
const charge = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d', { willReadFrequently: true })]; };
export function peins(or) { // appelé par decor() à chaque changement d'écran
  const s = document.documentElement.style, h = H && lisible(H); s.setProperty('--red', h ? h.sol : or ? '#1d4f86' : '#b23a22'); s.setProperty('--mur', h ? h.table : '#1f6f86'); s.setProperty('--gold', h ? h.accent : '#ffd23f');
  floor.material.color.set(h ? eteint(h.sol, .57) : or ? '#163c6b' : '#8a2413'); habilleSalle(h && { ...h, table3d: eteint(h.table, .43), img });
  const t = $('#logo'); $('#home').classList.toggle('hab', !!h); t.textContent = h ? h.nom : 'Sidespin'; if (h) { const p = document.createElement('small'); p.textContent = 'sur Sidespin'; t.append(p); t.style.setProperty('--ht', h.nom.length > 26 ? '30px' : h.nom.length > 14 ? '38px' : '50px'); }
  for (const i of [$('#lg'), $('#fm img')]) { i.hidden = !(h && img); if (h && img) { i.src = h.logo; i.classList.toggle('pl', plaque); } } $('#mot').hidden = !(h && h.message); txt($('#mot'), h ? h.message : ''); $('#fm').hidden = !h; txt($('#fm p'), h ? h.nom : '');
}
async function pose(h) { // valide, prépare le logo, applique
  const r = h && controle(h); if (!r || r.erreur) { H = null; img = null; decor(); return r || {}; } let i = null; plaque = false;
  if (r.logo) try { i = await charge(r.logo); const [c, x] = toile(48, Math.round(48 * i.height / i.width) || 1); x.drawImage(i, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { s += lum('#' + [d[k], d[k + 1], d[k + 2]].map(v => v.toString(16).padStart(2, '0')).join('')); n++; } plaque = n > 0 && s / n < .22;
    if (plaque) { const m = Math.round(i.height * .14), [b, y] = toile(i.width + 2 * m, i.height + 2 * m); y.fillStyle = '#fff'; y.fillRect(0, 0, b.width, b.height); y.drawImage(i, m, m); i = b; } } catch (e) { r.logo = null; i = null; } // logo sombre : posé sur une plaque blanche
  H = r; img = i; decor(); return r;
}
// ----- écran de l'organisateur
function formulaire() { const h = H || BASE, L = lisible(h); $('#osol').value = L.sol; $('#otab').value = L.table; $('#oacc').value = L.accent; $('#osans').hidden = !(H && H.logo); txt($('#ologo'), H && H.logo ? 'Changer l’image' : 'Choisir une image'); }
async function change(d, mot = '') { const v = { ...BASE, ...H, ...d }, s = $('#onom').value.trim(); if (!('nom' in d)) v.nom = s; if (!v.nom) v.nom = 'Mon tournoi'; const L = lisible(v), aj = [['sol', 'Le sol'], ['table', 'La table'], ['accent', 'Les boutons']].filter(([k]) => k in d && L[k] !== v[k].toLowerCase()); await pose(v); formulaire();
  if (aj.length) mot = aj.some(a => a[0] === 'accent') && aj.length === 1 ? 'Couleur éclaircie : le texte des boutons doit rester lisible.' : aj.length === 1 ? 'Couleur assombrie : la balle et les textes doivent rester visibles.' : 'Couleurs ajustées : la balle et les textes doivent rester visibles.'; else if (ecartTeinte(L.sol, L.table) < 45) mot = 'Le sol et la table se ressemblent : la table se verra moins bien.';
  if (!garder()) mot = 'Enregistrement impossible sur ce téléphone.'; txt($('#oinfo'), mot); }
async function logo(f) { if (!f) return; try { if (f.size > 8e6) throw 0; const u = URL.createObjectURL(f), i = await charge(u), W = i.naturalWidth || 512, Hh = i.naturalHeight || 512, k0 = Math.min(1, 512 / Math.max(W, Hh)); let [c, x] = toile(Math.round(W * k0), Math.round(Hh * k0)); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    const px = x.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = -1, g = -1; for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (px[(yy * c.width + xx) * 4 + 3] > 12) { a = Math.min(a, xx); e = Math.max(e, xx); b = Math.min(b, yy); g = Math.max(g, yy); } if (e < 0) throw 0;
    const src = c, w = e - a + 1, h = g - b + 1; let data = ''; for (const k of [1, .7, .5, .35]) { const [o, y] = toile(Math.round(w * k), Math.round(h * k)); y.drawImage(src, a, b, w, h, 0, 0, o.width, o.height); data = o.toDataURL('image/png'); if (data.length < 270000) break; data = o.toDataURL('image/webp', .85); if (data.length < 270000) break; }
    const D = dominantes(px), d = { logo: data }; if (D[0]) { d.sol = D[0]; if (D[1]) d.accent = D[1]; const L = lisible({ ...BASE, ...H, ...d }); if (ecartTeinte(L.sol, L.table) < 60) d.table = ecartTeinte(L.sol, '#1f6f86') > 60 ? '#1f6f86' : '#8c2f2a'; }
    await change({ ...d }, D[0] ? 'Couleurs prises dans ton logo. Tu peux les changer.' : ''); if (D[0]) txt($('#oinfo'), 'Couleurs prises dans ton logo, ajustées pour que tout reste lisible.');
  } catch (e) { txt($('#oinfo'), 'Image illisible. Essaie un fichier PNG, JPEG ou WebP de moins de 8 Mo.'); } $('#ofic').value = ''; }
export function organise() { $('#onom').value = H ? H.nom : ''; $('#omot').value = H ? H.message : ''; formulaire(); txt($('#oinfo'), ''); show('org'); $('#of').scrollTop = 0; }
let att = 0; const bientot = d => { clearTimeout(att); att = setTimeout(() => change(d()), 180); };
$('#onom').oninput = () => bientot(() => ({})); $('#omot').oninput = () => bientot(() => ({ message: $('#omot').value }));
for (const [s, k] of [['#osol', 'sol'], ['#otab', 'table'], ['#oacc', 'accent']]) $(s).oninput = () => bientot(() => ({ [k]: $(s).value }));
$('#ologo').onclick = () => $('#ofic').click(); $('#ofic').onchange = e => logo(e.target.files[0]); $('#osans').onclick = () => change({ logo: null });
$('#ovoir').onclick = $('#o0').onclick = () => { clearTimeout(att); (H || $('#onom').value.trim() || $('#omot').value.trim() ? change({ message: $('#omot').value }) : Promise.resolve()).then(home); }; $('#orgb').onclick = organise;
$('#oraz').onclick = async () => { clearTimeout(att); await pose(null); garder(); organise(); txt($('#oinfo'), 'Style Sidespin remis.'); };
PALETTES.forEach(([n, c]) => { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); for (const k of ['sol', 'table', 'accent']) { const u = document.createElement('u'); u.style.background = c[k]; i.append(u); } s.textContent = n; b.append(i, s); b.onclick = () => change({ ...c }); $('#opal').append(b); });
// Organisateur : page ouverte avec ?organisateur. Participant : lien #t=code, habillage lu sur le serveur.
export async function ouvreHabillage() { const code = (location.hash.match(/^#t=([a-z0-9]{4,32})$/) || [])[1];
  if (code && SERVEUR) { try { const r = await fetch(`${SERVEUR}/privee/${code}`); if (r.ok) await pose((await r.json()).habillage); } catch (e) { } return; }
  if (new URLSearchParams(location.search).has('organisateur')) { $('#orgb').hidden = false; await pose(lire()); organise(); } }
