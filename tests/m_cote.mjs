// l'adversaire perd-il plus d'un côté ? même joueur, mêmes coups, visées tirées au hasard à gauche et à droite
const D=process.argv[2]||'src';process.argv[2]='';const {Game,OPPS}=await import('../src/moteur.js');const {match}=await import('./outil.mjs');
const N=+process.argv[3]||14;for(let i=0;i<6;i++){const c={g:[0,0],d:[0,0]};let der=null;const l=Game.prototype.launch,e=Game.prototype.endPoint;
Game.prototype.launch=function(by,p,v,sp){const w=l.apply(this,arguments);if(by===0){der=w&&!this.isServe&&this.last&&this.last.kind==='drive'&&Math.abs(w.p.x)>.15?(w.p.x<0?'g':'d'):null;if(der)c[der][0]++}return w};
Game.prototype.endPoint=function(who,why){if(who===0&&der)c[der][1]++;der=null;return e.apply(this,arguments)};
for(let j=0;j<N;j++)match(i,{tac:'hasard',f:.55,prec:.07,tim:55,rea:290,vit:1.6});Game.prototype.launch=l;Game.prototype.endPoint=e;
const p=k=>Math.round(c[k][1]/c[k][0]*100);console.log(OPPS[i].id.padEnd(7),`balles à gauche : ${p('g')}% gagnantes (${c.g[0]}) | à droite : ${p('d')}% (${c.d[0]})`)}
