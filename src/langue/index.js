// ===== LANGUE : le jeu est écrit en français ; ailleurs, il s'affiche en anglais. L'appareil décide, le joueur peut changer dans son profil =====
import { EN } from './en.js';
let choix = null; try { choix = JSON.parse(localStorage.getItem('contrepied1') || '{}').lang; } catch (e) { }
// dans l'application Claude, la page reçoit la langue de l'application et non celle du téléphone : l'heure de Paris fait pencher vers le français
const paris = import.meta.env && import.meta.env.MODE === 'claude' && (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Paris'; } catch (e) { return false; } })();
export const LANG = choix === 'fr' || choix === 'en' ? choix : paris ? 'fr' : typeof navigator !== 'undefined' && !/^fr\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'fr') ? 'en' : 'fr';
const pose = (s, a) => a ? s.replace(/\{(\d)\}/g, (_, i) => a[i]) : s;
export function __t(k, a) { if (LANG === 'fr') return pose(k.slice(k.indexOf('|') + 1), a); const v = EN[k] ?? EN[k.replace(/\u00a0/g, ' ')]; return v === undefined ? pose(k, a) : typeof v === 'function' ? v(...(a || [])) : pose(v, a); }
export const T = s => LANG === 'fr' || typeof s !== 'string' ? s : typeof EN[s] === 'string' ? EN[s] : s; // un texte reçu du serveur, ou écrit dans la page
export const vueT = r => { if (LANG === 'fr' || !r || typeof r !== 'object') return r; if (r.erreur) r.erreur = T(r.erreur); if (Array.isArray(r.tours)) for (const t of r.tours) t.nom = T(t.nom); if (r.match) r.match.tour = T(r.match.tour); return r; };
if (LANG === 'fr' && typeof document !== 'undefined') document.documentElement.lang = 'fr';
if (LANG !== 'fr' && typeof document !== 'undefined') { // les textes fixes de la page
  document.documentElement.lang = 'en'; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode);
  for (const n of L) { const s = n.data.trim().replace(/\u00a0/g, ' '), v = s && T(s); if (v && v !== s) n.data = n.data.replace(n.data.trim(), v); }
  for (const e of document.querySelectorAll('[placeholder],[aria-label],[alt]')) for (const a of ['placeholder', 'aria-label', 'alt']) if (e.hasAttribute(a)) e.setAttribute(a, T(e.getAttribute(a)));
}
