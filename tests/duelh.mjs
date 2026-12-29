// échanges à deux avec deux mains réalistes (réaction 290 ms, moins précises)
import {duel} from './duelh_base.mjs';let r=0,p=0,t=0,w={};for(let i=0;i<14;i++){const H={prec:.07,tim:55,f:.55,fh:.8,chop:.12},d=duel(60,30,H,H);t+=d.ms;for(const [k,e] of d.ev[0])if(k==='point'){p++;r+=e.rally;w[e.why]=(w[e.why]||0)+1}}
console.log('mains réalistes : échange moyen',(r/p).toFixed(1),'durée',Math.round(t/14000)+'s',Object.entries(w).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v/p*100)+'%').join(', '));
