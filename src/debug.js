// ?debug=determinism : rejoue un échange avec la même graine et les mêmes gestes, puis affiche l'écart le plus grand (doit être 0)
import { verifie } from './rejeu.js';
export function affiche() {
  const r = verifie(), d = document.createElement('pre'), ok = r.ecart === 0 && r.temoin > 0; d.id = 'debug'; d.style.cssText = 'position:fixed;left:8px;right:8px;top:70px;z-index:99;margin:0;padding:12px;border-radius:8px;background:#000c;color:' + (ok ? '#8fd070' : '#ff8f78') + ';font:14px/1.45 monospace;white-space:pre-wrap;pointer-events:none';
  d.textContent = `Déterminisme : ${ok ? 'OK' : 'ÉCHEC'}\nGraine ${r.graine}, ${r.frappes} frappes, ${r.points} positions\nÉcart maximal entre deux exécutions : ${r.ecart} m\nTémoin, graine différente : ${r.temoin === Infinity ? 'échange de longueur différente' : r.temoin.toFixed(3) + ' m'}`; document.body.append(d); window.__determinisme = r;
}
