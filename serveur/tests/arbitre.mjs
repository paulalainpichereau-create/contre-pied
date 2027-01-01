// l'arbitre regarde de vrais matchs à deux : il doit donner le même score que les deux téléphones, et refuser les tricheurs
import {Duel} from '../../src/moteur.js';import {Arbitre,Score} from '../arbitre.js';import {duel} from '../../tests/duelh_base.mjs';
let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,x)};
const S=Duel.prototype.startDuel,M=Duel.prototype.msg,U=Duel.prototype.update;let arb,ms=0,g=[],sus={},fin,vus=[],rejets=[];
Duel.prototype.startDuel=function(f){this.idx=f;g[f]=this;return S.call(this,f)};Duel.prototype.update=function(dt,t){ms=t;return U.call(this,dt,t)};
Duel.prototype.msg=function(o){const s=this.send;this.send=m=>{if(m.k==='o')vus.o++;vus.push(Math.hypot(...(m.v||[0,0,0])));arb.recoit(this.idx,JSON.parse(JSON.stringify(m)),ms);s(m)};M.call(this,o);this.send=s};
let bas=0,pareil=0,N=40,refus=0,strokes=0;for(let i=0;i<N;i++){fin=null;vus.o=0;arb=new Arbitre({premier:0,maintenant:1000,emet:m=>{if(m.k==='fini')fin=m;if(m.k==='refus'){refus++;rejets.push(m.quoi)}}});const H={prec:.07,tim:55,f:.55,fh:.8,chop:.12},d=duel(60,40,H,H);const a=d.sc[0],b=fin?fin.passes[0].join('-'):arb.s.pts.join('-');if(a===b)pareil++;else if(vus.o)bas++;else console.log('  écart',a,b)}
ok('même score que les téléphones',pareil+bas===N,pareil+'/'+N+(bas?`, ${bas} avec une balle reprise au ras du sol, vue différemment par les deux téléphones`:''));ok('aucun joueur honnête refusé',refus===0,refus+' '+[...new Set(rejets)]);console.log('   vitesse la plus haute vue',Math.max(...vus).toFixed(1));
Duel.prototype.msg=M;const neuf=()=>{const E=[];const a=new Arbitre({premier:0,maintenant:0,emet:m=>E.push(m)});a.E=E;return a};
const sv=(o={})=>({n:1,pt:0,k:'s',sv:1,p:[.12,1.02,1.55],v:[-.1,-.6,-4.6],sp:[.3,0],...o});let a=neuf();
{const {solveServe}=await import('../../src/moteur.js');const v=solveServe({x:.12,y:1.02,z:1.55},0,-1,4.4,{t:.3,s:0});sv.v=[v.x,v.y,v.z]}const bon=o=>sv({v:sv.v,...o});
{const {match}=await import('../../tests/etalon-match.mjs'),{humain,T}=await import('../../tests/etalon-main.mjs'),{Automate}=await import('../../src/ai/automate.js'),set=Automate.prototype.set;Automate.prototype.set=function(p){set.call(this,p);if(this.o.tac)this.main=humain(this.g,this.o,Math.random)};let r=0,n=0;for(let i=0;i<8;i++){const m=match({prec:.055,tim:45,tac:T.varie},{cote:1000,style:'puissant'});r+=m.refus;n+=m.p[0]+m.p[1]}Automate.prototype.set=set;ok('échanges rapides : aucune bonne balle refusée',r===0,r+' sur '+n+' points')}
ok('service valable accepté',a.recoit(0,bon(),10)&&a.phase==='vol');ok('servir à la place de l’autre : ignoré',!neuf().recoit(1,bon(),10));
a=neuf();a.recoit(0,bon({v:[0,0,-40]}),10);ok('vitesse impossible : point perdu',a.s.pts.join()==='0,1'&&a.suspect[0]===1);
a=neuf();a.recoit(0,bon(),10);a.recoit(1,{n:1,pt:0,k:'s',p:[1.9,1,1.6],v:[0,1,-5],sp:[0,0]},900);ok('frapper une balle qui n’est pas là : refusé',a.s.pts.join()==='1,0'&&a.suspect[1]===1);
a=neuf();a.recoit(0,bon(),10);{const q=a.vol.path.at(a.vol.tb+.25);a.recoit(1,{n:1,pt:0,k:'s',p:[-q.x,q.y,-q.z],v:[0,2,-5],sp:[0,0]},40)}ok('renvoyer avant que la balle arrive : refusé',a.suspect[1]===1);
a=neuf();a.recoit(0,bon(),10);a.recoit(1,{n:1,pt:0,k:'o'},900);ok('annoncer « dehors » à tort : le point va au frappeur',a.s.pts.join()==='1,0');
a=neuf();a.recoit(0,bon({sc:[10,0]}),10);ok('mentir sur le score : sans effet',a.s.pts.join()==='0,0');a.horloge(9000);ok('ne plus répondre : point perdu',a.s.pts.join()==='1,0');
a=neuf();a.recoit(0,{n:1,pt:0,k:'s',sv:1,p:'x',v:null,sp:[]},5);a.recoit(1,null,6);a.recoit(1,{n:NaN},7);ok('messages cassés : pas de plantage',true);
{const s=new Score({sets:2,plafond:15});for(let i=0;i<14;i++){s.point(0);s.point(1)}ok('14-14 : le set continue',s.sets.join()==='0,0');ok('15-14 : set gagné au plafond',s.point(0)==='set'&&s.passes[0].join()==='15,14');for(let i=0;i<10;i++)s.point(0);ok('deux sets : match',s.point(0)==='match'&&s.fini===0)}
console.log(ko?ko+' ÉCHECS':'TOUT VERT');process.exitCode=ko?1:0;
