import { E } from '../ui/etat.js';
import { audio } from '../ui/audio.js';
import { app } from '../render/scene.js';
import { G } from '../ui/partie.js';
// --- le doigt : la raquette flotte au-dessus pour rester visible ---
let pid = null; export const OFF = .17; export const GAIN = 1.28; // le doigt n'a jamais besoin d'aller jusqu'au bord
function pt(e) { const b = app.getBoundingClientRect(), w = b.width; const fx = (e.clientX - b.left) / w; return [e.pointerType === 'mouse' ? fx : Math.max(.01, Math.min(.99, .5 + (fx - .5) * GAIN)), (e.clientY - b.top) / w - (e.pointerType === 'mouse' ? 0 : OFF)]; }
function feed(e, down) { const L = e.getCoalescedEvents && e.type === 'pointermove' ? e.getCoalescedEvents() : null; for (const c of L && L.length ? L : [e]) { const [x, y] = pt(c); G.input(x, y, c.timeStamp || performance.now(), down); } }
addEventListener('pointerdown', e => { if (E.scr !== 'play' || G.mode === 'voir' || e.target.closest('button')) return; audio(); pid = e.pointerId; feed(e, true); });
addEventListener('pointermove', e => { if (E.scr === 'play' && G.mode !== 'voir' && (e.pointerId === pid || (e.pointerType === 'mouse' && pid === null))) feed(e, true); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === pid) { if (e.pointerType !== 'mouse') G.input(0, 0, 0, false); pid = null; } });
addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('#log,#parts,#rev .rb,#tc,#of,.tto,#pod,#duo input'))) e.preventDefault(); }, { passive: false });
