// ce que l'effet change à la balle, par raquette (vrai moteur, même coup)
import {simulate,solve,CFG,Game} from '../src/moteur.js';
const b={x:0,y:1.0,z:1.55},go=(sp,T,tz)=>{const pa=simulate(b,solve(b,.3,tz,T,sp,.05),sp,1.8),e=pa.ev.find(e=>e.type==='table');let c=0;for(let t=0;t<e.t;t+=.01)c=Math.max(c,Math.abs(pa.at(t).x-e.x*t/e.t));const q=pa.at(e.t+.25);return{c:c*100,x:q.x*100,a:(e.z-q.z)*100,h:(q.y-.76)*100}};
for(const [n,ge] of [['Cyprès/Picots',-2],['base',0],['Adhérent',2]]){const fx=1+CFG.gearFx*ge;let r;const L=(up,p)=>Math.min(1.8,(CFG.lift[0]+up*(CFG.lift[1]+CFG.lift[2]*p))*fx);
 r=go({t:L(.35,.8),s:.94*(CFG.lat[0]+CFG.lat[1]*.8)*fx},.35,-1);const z=go({t:L(.35,.8),s:0},.35,-1);const l=go({t:L(1,.6),s:0},.4,-1),k=go({t:-Math.min(1.4,(CFG.coupe[0]+CFG.coupe[1]*.5)*fx),s:0},.445,-.94);
 console.log(n.padEnd(14),`latéral : courbe ${r.c.toFixed(0)} cm, écart après rebond ${(r.x-z.x).toFixed(0)} cm | lift : avance ${l.a.toFixed(0)} cm en 0,25 s | coupé : avance ${k.a.toFixed(0)} cm, hauteur ${k.h.toFixed(0)} cm`)}
