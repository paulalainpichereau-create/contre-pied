// trajectoires et matchs de référence : même graine, mêmes gestes => mêmes résultats, au bit près
import fs from 'fs';import {createHash} from 'crypto';
const D=process.argv[2]||'src',ecrire=process.argv[3]==='ecrire';process.argv[2]='';
const C=await import('../src/moteur.js');const graine=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
Math.random=graine(12345);const {match}=await import('./outil.mjs');
const h=createHash('sha256'),O=[];for(const s of [0,.5,-.8,1.2])for(const l of [-1,0,.7]){const p={x:.1,y:1,z:1.5},sp={t:s,s:l},v=C.solve(p,.3,-.9,.42,sp,.04),pa=C.simulate(p,v,sp,1.8);h.update(Buffer.from(pa.P.buffer));for(const e of pa.ev)h.update(JSON.stringify(e))}
O.push('trajectoires '+h.digest('hex').slice(0,16));
for(let i=0;i<6;i++){Math.random=graine(1000+i);const k=createHash('sha256'),l=C.Game.prototype.launch;C.Game.prototype.launch=function(by,p,v,sp){k.update(JSON.stringify([by,p,v,sp]));return l.apply(this,arguments)};const m=match(i,{tac:'humain',f:.55,prec:.07,tim:55,rea:290,vit:1.6});C.Game.prototype.launch=l;O.push(`${C.OPPS[i].id} ${m.g.score.join('-')} ${k.digest('hex').slice(0,16)}`)}
const f=new URL('./reference.txt',import.meta.url);if(ecrire){fs.writeFileSync(f,O.join('\n'));console.log(O.join('\n'))}else{const a=fs.readFileSync(f,'utf8').split('\n');let ko=0;O.forEach((x,i)=>{if(x!==a[i]){ko++;console.log('DIFFÉRENT',a[i],'->',x)}});console.log(ko?`${ko} écarts`:'identique à la référence, au bit près');process.exitCode=ko?1:0}
