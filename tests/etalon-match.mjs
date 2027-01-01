import {Automate,niveau} from '../src/ai/automate.js';import {Arbitre} from '../serveur/arbitre.js';
export function match(a,b,vu){let fin=null,ms=1000,refus=0,pts=[0,0],why={},r=0,n=0;const q=[];const J=[a,b].map((o,i)=>new Automate({hasard:Math.random,...(typeof o==='number'?{cote:o}:o.cote?o:{reglage:o}),envoie:m=>q.push([ms+40,i,m])}));
const arb=new Arbitre({premier:Math.random()<.5?0:1,plafond:15,maintenant:ms,emet:m=>{if(m.k==='fini')fin=m;if(m.k==='refus')refus++;if(m.k==="score"&&vu)vu(-1,m);if(m.k==='score'){why[m.pourquoi]=(why[m.pourquoi]||0)+1;r+=m.coups;n++}J.forEach(j=>j.recoit(m))}});J.forEach((j,i)=>j.recoit({k:'debut',place:i,premier:arb.s.premier,regles:arb.s.o}));
while(!fin&&ms<3e6){ms+=1000/60;for(let k=0;k<q.length;k++)if(q[k][0]<=ms){const[,i,m]=q.splice(k--,1)[0];if(m.k==='r')J[1-i].recoit(m);else{if(vu)vu(i,m);if(arb.recoit(i,m,ms))J[1-i].recoit(m)}}J.forEach(j=>j.tic(ms));arb.horloge(ms)}return{g:fin?fin.gagnant:-1,refus,ms,why,r:r/n,p:fin&&fin.passes[0]}}

