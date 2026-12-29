// ===== COULEURS D'UN HABILLAGE : calcul pur. L'organisateur choisit, le jeu garantit que la balle et les textes restent lisibles =====
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
export const lum = h => { const [r, g, b] = rgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const NUIT = '#16181d';
export const eteint = (h, k) => hex(rgb(h).map(v => srgb(lin(v) * k)));
export function fonce(h, max = .15) { const l = lum(h); return l <= max ? h : eteint(h, max / l); } // fonds : texte blanc et balle claire dessus
export function clair(h, min = .26) { const l = lum(h); if (l >= min) return h; const k = (min - l) / (1 - l); return hex(rgb(h).map(v => srgb(lin(v) + (1 - lin(v)) * k))); } // boutons : texte nuit dessus
export const encre = h => contraste(h, '#ffffff') > contraste(h, NUIT) ? '#ffffff' : NUIT; // texte posé sur un bouton de cette couleur
export function lisible(h) { return { ...h, sol: fonce(h.sol), table: fonce(h.table), bouton: h.accent, texte: encre(h.accent), accent: clair(h.accent) }; } // le bouton garde la couleur exacte ; seuls les textes de cette couleur sont éclaircis
export const ecartTeinte = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
// couleurs principales d'une image (pixels RGBA) : les plus présentes parmi les teintes franches, assez différentes entre elles
export function dominantes(px, n = 3) { const B = new Map(); for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const r = px[i], g = px[i + 1], b = px[i + 2], s = Math.max(r, g, b) - Math.min(r, g, b); if (s < 40) continue; const k = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5, c = B.get(k) || [0, 0, 0, 0]; c[0] += r; c[1] += g; c[2] += b; c[3]++; B.set(k, c); }
  const L = [...B.values()].sort((a, b) => b[3] - a[3]).map(c => hex(c.slice(0, 3).map(v => Math.round(v / c[3])))), R = []; for (const c of L) { if (R.every(d => ecartTeinte(c, d) > 90)) R.push(c); if (R.length === n) break; } return R; }
