// le même joueur sur des écrans à 60, 90, 120 et 144 Hz : les résultats doivent se ressembler
import {Game,CFG,project} from '../src/moteur.js';
const n=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.15;
for(const [nom,U] of [['pas variable (avant)','update'],['pas fixe (maintenant)','avance']])for(const hz of [60,90,120,144]){let W=0,P=0,H=0,pf=0,N=14;for(let k=0;k<N;k++){let end=null;const g=new Game({rnd:()=>Math.random(),emit:(e,d)=>{if(e==='end')end=d;if(e==='hit'&&d.by===0&&d.q!=='service'){H++;if(d.q===2)pf++}}});g.start(4,k%2,0);let ms=1000,x=.5,y=1.35,cur=null,ex,ey,et,co,t0=0,re=0;const dt=1/hz;
 while(!end&&ms<9e5){ms+=dt*1000;const sv=g.state==='myserve'&&g.t>.3,w=g.wait&&g.state==='rally'&&!g.pend?g.wait:null,key=sv?'s':w,v=(tx,ty,s)=>{const d=Math.hypot(tx-x,ty-y),m=Math.min(d,s*dt);if(d>1e-4){x+=(tx-x)/d*m;y+=(ty-y)/d*m}};
  if(!key){cur=null;v(.5,1.35,1.2)}else{if(cur!==key){cur=key;ex=n()*.055;ey=n()*.055;et=n()*45;co=(g.opp.x>0?-1:1)*(.25+Math.random()*.35);t0=ms+400;re=ms+260}const p=sv?g.ball:w.p,c=project(p.x,p.y,p.z,g.aspect),gs=g.cfg.gs*g.allure(),rem=sv?(t0-ms)/1000:((w.tc-g.t)/gs*1000+et)/1000,a=co*1.05,s=.9+.55*3.4,dx=Math.sin(a),dy=-Math.cos(a);if(sv||ms>re){if(rem*s>.12)v(c.x+ex-dx*.12,c.y+ey-dy*.12,2);else{const q=Math.min(.3,-rem*s),tx=c.x+ex+dx*q,ty=c.y+ey+dy*q,kk=1-Math.pow(.25,dt*60);x+=(tx-x)*kk;y+=(ty-y)*kk}if(sv&&ms-t0>700)cur=null}}
  g.input(x,y,ms,true);g[U](dt,ms)}W+=end?.win?1:0;P+=g.score[0]-g.score[1]}
 console.log(nom,hz+' Hz : victoires',W+'/'+N,'écart moyen',(P/N).toFixed(1),'parfaites',Math.round(pf/H*100)+'%')}
