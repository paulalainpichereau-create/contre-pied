// même main que l'outil des testeurs, sans rendu
import {Game,OPPS,project} from '../src/moteur.js';
const n=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.15;
export const TAC={humain:(g,m)=>{const r=Math.random();m.h=r<.35&&m.h?m.h:r<.75?(g.opp.x>0?-1:1):(Math.random()<.5?-1:1);return m.h*(.25+Math.random()*.35)},hasard:()=>(Math.random()<.5?-1:1)*(.3+Math.random()*.35),contre:g=>g.opp.x>0?-.55:.55,coin:()=>-.6,centre:()=>0,bloc:()=>0,alterne:(g,m)=>(m.k=-(m.k||1))*.6,
 malin:g=>g.guess?(g.guess.x>g.opp.x?-1:1)*(.35+Math.random()*.25):(g.opp.x>0?-1:1)*(.3+Math.random()*.3)};
export function match(i,{tac='contre',f=.45,fh=.8,prec=.05,tim=42,chop=0,fc=.08,tier=0,dec=0,gear=null,rea=220,vit=2.5}={}){
 let end=null;const st={why:{},read:0};const g=new Game({rnd:()=>Math.random(),emit:(k,d)=>{if(k==='end')end=d;if(k==='read')st.read++;if(k==='point'&&d.tip)st.why['~'+d.tip]=(st.why['~'+d.tip]||0)+1;if(k==='point'){const q=(d.who?'-':'+')+(d.label==='wrong'?'CONTREPIED':d.fin||d.why);st.why[q]=(st.why[q]||0)+1}}});if(gear)g.gear=gear;g.start(i,Math.random()<.5?0:1,tier);
 let ms=1000,x=.5,y=1.33;const mem={};const vers=(tx,ty,v)=>{const d=Math.hypot(tx-x,ty-y),m=Math.min(d,v/60);if(d>1e-4){x+=(tx-x)/d*m;y+=(ty-y)/d*m}};
 const pas=()=>{ms+=16.67;g.input(x,y,ms,true);g.update(.01667,ms)};let guard=0;
 while(!end&&guard++<30000){
  let w=g.wait,serv=g.state==='myserve'&&g.t>.3;if(!(serv||(w&&g.state==='rally'&&!g.pend))){vers(.5,1.33,1.2);pas();continue}
  const cote=TAC[tac](g,mem),bloc=tac==='bloc'&&!serv,bas=!serv&&w&&!w.high&&Math.random()<chop,force=bas?fc:w&&w.high?fh:f;
  g.intent=bloc?"bloc":bas?"amortie":"haut";const ex=n()*prec,ey=n()*prec,et=n()*tim+dec,ang=cote*1.05,s=.9+force*3.4,sy=bas?1:-1;let t0=ms+(serv?350:0),re=ms+rea+(rea>250?Math.abs(n())*70:0);
  for(let k=0;k<400&&!end;k++){if(serv?g.state!=='myserve':g.wait!==w)break;const c=serv?project(g.ball.x,g.ball.y,g.ball.z,g.aspect):project(w.p.x,w.p.y,w.p.z,g.aspect);const gs=g.cfg.gs*g.allure()*(g.slow||1),rem=serv?(t0-ms)/1000:((w.tc-g.t)/gs*1000+et)/1000;
   if(ms<re&&!serv){pas();continue}const L=.12,dx=Math.sin(ang),dy=Math.cos(ang)*sy;if(bloc)vers(c.x+ex,c.y+ey,vit);else if(rem*s>L)vers(c.x+ex-dx*L,c.y+ey-dy*L,vit);else{const q=-rem*s;x+=(c.x+ex+dx*q-x)*.75;y+=(c.y+ey+dy*q-y)*.75}pas();if(serv&&k>90){t0=ms+350;k=0}}
  for(let j=0;j<8&&!end;j++)pas()}
 return{end,ms,st,g}}
export function table(o,N=30){return OPPS.map((c,i)=>{let w=0,a=0,b=0,t=0,why={},r=0,ra=0;for(let j=0;j<N;j++){const m=match(i,o);if(!m.end)continue;w+=m.end.win;a+=m.end.score[0];b+=m.end.score[1];t+=m.ms;r+=m.st.read;ra+=m.end.stats.rally;for(const k in m.st.why)why[k]=(why[k]||0)+m.st.why[k]}return{id:c.id,v:Math.round(w/N*100),s:(a/N).toFixed(1)+'-'+(b/N).toFixed(1),t:Math.round(t/N/1000),ra:Math.round(ra/N),r:(r/N).toFixed(1),why:Object.entries(why).sort((p,q)=>q[1]-p[1]).slice(0,5).map(([k,v])=>k+Math.round(v/N*10)/10).join(' ')}})}
if(process.argv[1].endsWith('outil.mjs')){const N=+process.argv[2]||20,runs=JSON.parse(process.argv[3]);for(const o of runs){console.log(JSON.stringify(o));console.log('  '+table(o,N).map(r=>`${r.id} ${r.v}% ${r.s}`).join(' | '));if(o.d)for(const r of table(o,N))console.log('   ',r.id,r.t+'s','max',r.ra,'lu',r.r,r.why)}}
