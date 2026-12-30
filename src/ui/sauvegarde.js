// ===== SAUVEGARDE ET SUIVI DE TEST =====
export const $ = s => document.querySelector(s), KEY = 'contrepied1';
export let sv = { med: {}, tuto: false, snd: true, log: [], sel: 0 };
try { sv = { ...sv, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
if (!sv.gym) { sv.gym = 1; if (sv.eq && !sv.eq.col) sv.eq.col = 1; } // sol rouge : la raquette rouge d'origine passe au noir, une seule fois
export const COLORS = [['#d23a22', 'Rouge'], ['#24242a', 'Noir'], ['#2767b8', 'Bleu', 60], ['#2f8f57', 'Vert', 60], ['#d8559a', 'Rose', 60], ['#7a52b8', 'Violet', 60]];
export const eq = () => (sv.eq = sv.eq || { bois: 'club', rev: 'lisse', mousse: 'moyenne', col: 1 }), beat = id => !!(sv.med[id] || [])[0];
export const PALIER = { milo: 1, ada: 3, teo: 5, suri: 8, viktor: 12, iris: 16 }; // victoires classées à atteindre pour chaque pièce ; ce qui était déjà gagné le reste
export const has = p => (!p.from && !p.price) || (p.from && (beat(p.from) || (sv.vic | 0) >= PALIER[p.from])) || (sv.own || []).includes(p.id);
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { } };
export const track = (k, d = {}) => { sv.log.push({ k, at: Date.now(), ...d }); if (sv.log.length > 400) sv.log.shift(); save(); };
addEventListener('error', e => track('erreur', { m: String(e.message).slice(0, 120) }));
