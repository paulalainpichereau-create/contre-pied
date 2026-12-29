import {Duel,Game,project} from '../src/moteur.js';
const n=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.15;
function main_(g,{prec=.05,tim=42,f=.45,fh=.8,chop=.12}={}){let x=.5,y=1.33,cur=null,c0,t0,re,ex,ey,et,cote,bas,force,dead=0; // une main autonome
 return ms=>{const v=(tx,ty,s)=>{const d=Math.hypot(tx-x,ty-y),m=Math.min(d,s/60);if(d>1e-4){x+=(tx-x)/d*m;y+=(ty-y)/d*m}};const serv=g.state==='myserve'&&g.t>.3,w=g.wait&&g.state==='rally'&&!g.pend?g.wait:null,key=serv?'s'+g.pt+'-'+dead:w;
  if(!key){v(.5,1.33,1.2)}else{if(cur!==key){cur=key;ex=n()*prec;ey=n()*prec;et=n()*tim;cote=(g.opp.x>0?-1:1)*(.3+Math.random()*.3);bas=!serv&&!w.high&&Math.random()<chop;force=bas?.08:w&&w.high?fh:f;t0=ms+500;re=ms+290}
   const c=serv?project(g.ball.x,g.ball.y,g.ball.z,g.aspect):project(w.p.x,w.p.y,w.p.z,g.aspect),gs=g.cfg.gs*(1+Math.min(.16,g.rally*.012))*(g.inK||1)*(1+.3*g.heat()),rem=serv?(t0-ms)/1000:((w.tc-g.t)/gs*1000+et)/1000,a=cote*1.05,s=.9+force*3.4,L=.12,dx=Math.sin(a),dy=Math.cos(a)*(bas?1:-1);
   if(serv||ms>re){if(rem*s>L)v(c.x+ex-dx*L,c.y+ey-dy*L,2.5);else{const q=-rem*s;x+=(c.x+ex+dx*q-x)*.75;y+=(c.y+ey+dy*q-y)*.75}}if(serv&&ms-t0>700){dead++;cur=null}}
  g.input(x,y,ms,true)}}
export function duel(lat,jit,A={},B={},drop=0){const q=[];const ev=[[],[]],end=[null,null];let ms=1000,hold=0,maxHold=0;const G=[0,1].map(i=>new Duel({emit:(k,d)=>{ev[i].push([k,d]);if(k==='end')end[i]=d},send:m=>{if(Math.random()>=drop)q.push([ms+lat+Math.random()*jit,1-i,JSON.parse(JSON.stringify(m))]);}}));
 G[0].startDuel(0);G[1].startDuel(1);const H=[main_(G[0],A),main_(G[1],B)];let bad=0,frames=0;
 while((!end[0]||!end[1])&&ms<18e5){ms+=16.67;frames++;for(let i=q.length-1;i>=0;i--)if(q[i][0]<=ms){const [,to,m]=q.splice(i,1)[0];G[to].hear(m)}
  for(const i of [0,1]){H[i](ms);G[i].update(.01667,ms);const w=G[i];if(w.r)G[1-i].remote={x:(w.r.x-.5)*1.7,y:1}}
  if(G[0].state==='rally'&&G[0].by===0&&G[0].goal&&G[0].t>G[0].goal.tc*.97)hold++;}
 return{end,ms,ev,rtt:G.map(g=>Math.round(g.rtt)),hold:hold/frames,sc:G.map(g=>g.score.join('-')),bloque:!end[0]||!end[1],etat:G.map(g=>g.state+' '+g.by)}}
if(process.argv[1].endsWith('duel.mjs'))for(const [lat,jit,drop] of [[0,0,0],[80,40,0]]){let ko=0,des=0,t=0,r=0,h=0,pts=0,w={},ral=0,rt=0;const N=12;for(let i=0;i<N;i++){const d=duel(lat,jit);if(d.bloque){ko++;console.log('BLOQUE',d.sc,d.etat);continue}const [a,b]=d.end;if(a.score.join()!==[...b.score].reverse().join())des++,console.log('désaccord',d.sc);t+=d.ms;h+=d.hold;rt+=d.rtt[0];for(const [k,e] of d.ev[0])if(k==='point'){pts++;ral+=e.rally;w[e.why]=(w[e.why]||0)+1}}
 console.log(`délai ${lat}+${jit}ms : bloqués ${ko}/${N}, scores différents ${des}, durée ${Math.round(t/N/1000)}s, échange moyen ${(ral/pts).toFixed(1)}, aller-retour estimé ${Math.round(rt/N)}ms, balle suspendue ${(h/N*100).toFixed(1)}% du temps |`,Object.entries(w).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v/pts*100)+'%').join(', '))}
if(process.argv[1].endsWith('duel.mjs')){let v=0,sc=0;for(let i=0;i<12;i++){const d=duel(40,20,{},{prec:.08,tim:75});v+=d.end[0]?.win?1:0;sc+=d.end[1]?.score[0]||0}console.log('précis contre brouillon :',v+'/12, points du brouillon',(sc/12).toFixed(1));let w=0;for(let i=0;i<12;i++){const d=duel(40,20,{chop:.15,f:.45},{f:1,fh:1,chop:0});w+=d.end[0]?.win?1:0}console.log('dosé contre tout à fond :',w+'/12')}
