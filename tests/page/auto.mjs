import {open} from './shot.mjs';import fs from 'fs';
const bad=[];const ok=(n,c,x='')=>{console.log(c?'OK  ':'KO  ',n,x);if(!c)bad.push(n)};
const {b,p}=await open({touch:true});
ok('accueil',await p.isVisible('#go'));
// toucher réel : service au doigt via CDP
const cdp=await p.context().newCDPSession(p);const touch=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y}]});
await p.evaluate(()=>{__jeu.sv.tuto=true;__jeu.sv.nm='Paul';__jeu.sv.lg={cote:1000,joues:1,gagnes:1,derniers:[]}});await p.tap('#go');await p.waitForFunction(()=>__jeu.etat().ecran==='play',null,{timeout:9000});await p.evaluate(()=>{const G=__jeu.G;G.first=0;G.score=[0,0];G.nextPoint()});await p.waitForTimeout(500);
ok('je sers',await p.evaluate(()=>__jeu.G.state==='myserve'));
const served=await p.evaluate(async()=>{const J=__jeu,a=document.querySelector('#app'),q=J.etat().balle,o=performance.now;let ms=o.call(performance);performance.now=()=>ms;const ev=(t,x,y)=>{const e=new PointerEvent(t,{bubbles:true,pointerId:7,pointerType:'touch',clientX:x,clientY:y});Object.defineProperty(e,'timeStamp',{value:ms});a.dispatchEvent(e)};ev('pointerdown',q.x,q.y+156);for(let i=1;i<=8;i++){ms+=16;ev('pointermove',q.x+i,q.y+156-i*20);J.step(.016,ms)}ev('pointerup',q.x+8,q.y-4);for(let i=0;i<6;i++){ms+=16;J.step(.016,ms)}performance.now=o;return J.G.state!=='myserve'});console.log('dessins',await p.evaluate(()=>[__jeu.R.info.render.calls,__jeu.R.info.render.triangles]));
ok('service au doigt',served);
await p.tap('#pz');ok('pause',await p.isVisible('#p1'));await p.tap('#p2');await p.waitForTimeout(500);ok('quitter ramène à la ligue',await p.isVisible('#tn'));await p.evaluate(()=>document.querySelector('#t0').click());await p.waitForTimeout(300);ok('retour accueil',await p.isVisible('#go'));
// pilote interne : joue les parcours en accéléré
const PIL=()=>{window.pilote=(max,good)=>{const J=__jeu,G=J.G,W=document.querySelector('#app').clientWidth;let ms=performance.now(),o=performance.now;performance.now=()=>ms;let n=0;for(;n<max;n++){ms+=16;const e=J.etat();if(e.ecran!=='play'||G.state==='over')break;if(G.wait){const w=G.wait,k=e.cible.dansMs/1000,x=e.cible.x/W,y=e.cible.y/W;if(!good)G.input(.02,1.9,ms);else{const f=-k*2.1,s=G.opp.x>0?-1:1;const a=k<.11?f:-.23;G.input(x+a*.5*s,y-a,ms)}}else if(G.state==='myserve'){const z=(n%34)/34-.5;G.input(e.balle.x/W,e.balle.y/W-z,ms)}else G.input(.5,1.4,ms);J.step(.016,ms)}performance.now=o;return{n,etat:J.etat()}}};await p.addInitScript(PIL);await p.evaluate(PIL);
await p.tap('#tu');await p.waitForTimeout(300);let r=await p.evaluate(()=>pilote(20000,true));const d0=Date.now();await p.waitForFunction(()=>__jeu.etat().ecran==='home',null,{timeout:12000}).catch(()=>{});console.log('enchaînement ms',Date.now()-d0);ok('entraînement terminé',await p.evaluate(()=>__jeu.sv.tuto&&__jeu.etat().ecran==='home'),'images '+r.n);
await p.reload();await p.waitForTimeout(1200);ok('sauvegarde',await p.evaluate(()=>__jeu.sv.tuto&&__jeu.sv.lg.joues>=1));
await p.evaluate(()=>{for(let i=0;i<5;i++)document.querySelector('#logo').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});ok('suivi de test',await p.isVisible('#log'),(await p.textContent('#log pre')).slice(0,60));
await p.tap('#l2');
for(const [w,h] of [[360,640],[430,932],[820,1180]]){await p.setViewportSize({width:w,height:h});await p.reload();await p.waitForTimeout(900);await p.screenshot({path:`/tmp/v${w}.png`});ok('taille '+w,await p.evaluate(()=>{const g=document.querySelector('#tu').getBoundingClientRect();return g.bottom<=innerHeight&&document.querySelector('#nm').getBoundingClientRect().top>0}))}
ok('aucune erreur JS',!p.errs.length,p.errs.join('|'));console.log(bad.length?'ECHECS '+bad:'TOUT VERT');await b.close();
