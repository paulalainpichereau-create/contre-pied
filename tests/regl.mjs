// essais de réglage : node regl.mjs N '{"viktor":{...}}' tactiques
import {match} from './outil.mjs';import {OPPS,CFG} from '../src/moteur.js';
const N=+process.argv[2],O=JSON.parse(process.argv[3]);for(const o of OPPS)Object.assign(o,O[o.id]||{});Object.assign(CFG,O.cfg||{});
const M={prec:.07,tim:55,rea:290,vit:1.6},T={humain:{tac:'humain',f:.55,chop:.1,fc:.12,...M},coinH:{tac:'coin',f:.6,...M},altH:{tac:'alterne',f:.55,...M}};
const out=[];for(const id in O){if(id==='cfg')continue;const i=OPPS.findIndex(o=>o.id===id);for(const t of process.argv[4].split(',')){let w=0,a=0,b=0,h=0;for(let j=0;j<N;j++){const m=match(i,{...T[t],gear:O.cfg&&O.cfg.gear||null});w+=m.end?m.end.win:0;a+=m.g.score[0];b+=m.g.score[1];h+=m.g.stats.hits}out.push(`${id} ${t} ${Math.round(w/N*100)}% ${(a/N).toFixed(1)}-${(b/N).toFixed(1)} ${(h/(a+b)).toFixed(1)}/pt`)}}console.log(out.join(' | '));
