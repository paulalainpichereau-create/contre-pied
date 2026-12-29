// main qui veut seulement poser la raquette : TOUT ce qui repart, quel que soit le coup reconnu
import {Game,OPPS} from '../src/moteur.js';import {match} from './outil.mjs';
const f=Game.prototype.firePlayer,l=Game.prototype.launch;let on=0,o=null;const c={};
Game.prototype.firePlayer=function(p){const a=this.path.at(Math.max(0,this.t-.012)),b=this.path.at(this.t);on=Math.abs(b.z-a.z)/.012;o=p;f.call(this,p);on=0};
Game.prototype.launch=function(by,p,v,sp){if(on&&by===0&&this.intent==='bloc'){const k=this.last.kind;c[k]=c[k]||{n:0,plus:0,g:[]};c[k].n++;if(Math.abs(v.z)>on){c[k].plus++;if(k!=='block')c[k].g.push([o.g.x.toFixed(1),o.g.y.toFixed(1),(o.dx||0).toFixed(2),on.toFixed(1),Math.abs(v.z).toFixed(1)].join('/'))}}return l.apply(this,arguments)};
for(const h of [{prec:.05,tim:40},{prec:.07,tim:55,rea:290,vit:1.6}])for(let j=0;j<8;j++)for(const i of [0,2,3,5])match(i,{tac:'bloc',f:.3,...h});
for(const k in c)console.log(k,c[k].n,'dont plus vite',c[k].plus,c[k].g.slice(0,14).join('  '));
