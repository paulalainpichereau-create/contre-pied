// coups partis à l'opposé du geste voulu, au milieu et près des bords
const V=process.argv[2]||'';const {Game}=await import(`../src/moteur.js`);const {match}=await import(`./outil.mjs`);
import {TAC} from './outil.mjs';let want=0;const mal=TAC.malin;TAC.bord=(g,m)=>want=mal(g,m);
const R={};let cur='';const f=Game.prototype.firePlayer;Game.prototype.firePlayer=function(p){const w=want,x=p.bx;f.call(this,p);const L=this.last;if(!L)return;const z=Math.abs(x-.5)>.3?'bord':'milieu',k=cur+' '+z,o=R[k]=R[k]||{n:0,inv:0,b:{}};o.n++;if(L.tx*w<0&&Math.abs(L.tx)>.12){o.inv++;const c=L.kind+(p.cote?'/cote':'')+(p.vers?'/vers':'')+(x-.5)*w<0?L.kind+(p.cote?'/cote':'')+(p.vers?'/vers':'')+' (vise l autre côté)':L.kind;o.b[c]=(o.b[c]||0)+1}};
for(const [n,h] of [['main outil',{prec:.07,tim:55}],['main réaliste',{prec:.07,tim:55,rea:290,vit:1.6}]]){cur=n;for(let j=0;j<10;j++)for(const i of [3,4,5])match(i,{tac:'bord',f:.55,...h})}
for(const k in R)console.log(k.padEnd(22),R[k].inv+'/'+R[k].n,(R[k].inv/R[k].n*100).toFixed(1)+'%',JSON.stringify(R[k].b));
