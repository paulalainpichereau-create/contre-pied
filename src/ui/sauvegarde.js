import { OPPS, GOLD } from '../ai/adversaires.js';
// ===== SAUVEGARDE ET SUIVI DE TEST =====
export const $ = s => document.querySelector(s), KEY = 'contrepied1';
export let sv = { med: {}, tuto: false, snd: true, log: [], sel: 0 };
try { sv = { ...sv, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
if (!sv.gym) { sv.gym = 1; if (sv.eq && !sv.eq.col) sv.eq.col = 1; } // sol rouge : la raquette rouge d'origine passe au noir, une seule fois
export const info = i => sv.tier ? { ...OPPS[i], ...GOLD[OPPS[i].id] } : OPPS[i];
export const COLORS = [['#d23a22', 'Rouge'], ['#24242a', 'Noir'], ['#2767b8', 'Bleu', 60], ['#2f8f57', 'Vert', 60], ['#d8559a', 'Rose', 60], ['#7a52b8', 'Violet', 60]];
export const eq = () => (sv.eq = sv.eq || { bois: 'club', rev: 'lisse', mousse: 'moyenne', col: 1 }), beat = id => !!(sv.med[id] || [])[0];
export const has = p => (!p.from && !p.price) || (p.from && beat(p.from)) || (sv.own || []).includes(p.id), nameOf = id => OPPS.find(o => o.id === id).name;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { } };
export const track = (k, d = {}) => { sv.log.push({ k, at: Date.now(), ...d }); if (sv.log.length > 400) sv.log.shift(); save(); };
export const mk = i => OPPS[i].id + '+'.repeat(sv.tier | 0), won = i => !!(sv.med[mk(i)] || [])[0], maxT = () => { let n = 0; while ((sv.med['iris' + '+'.repeat(n)] || [])[0]) n++; return n; }, circ = n => n < 1 ? 'Premier circuit' : n < 2 ? 'Circuit d’or' : 'Circuit d’or ' + n, open = i => i === 0 || won(i - 1);
addEventListener('error', e => track('erreur', { m: String(e.message).slice(0, 120) }));
