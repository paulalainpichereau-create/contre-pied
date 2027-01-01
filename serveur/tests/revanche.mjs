// après une défaite contre un bot, on peut redemander le même, une seule fois gagnante ; après une victoire, non. Il faut le serveur local
import {Automate} from '../../src/ai/automate.js';
const B='http://127.0.0.1:8787',Or=process.env.ORIGINE||'http://127.0.0.1:4173',post=async(c,o)=>(await fetch(B+c,{method:'POST',headers:{Origin:Or},body:JSON.stringify(o)})).json();let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,x)};
const q=await post('/joueur',{nom:'Revanche'}),id={id:q.id,cle:q.cle};
const joue=(salle,reglage)=>new Promise(fin=>{const ws=new WebSocket(B.replace('http','ws')+'/salle/'+salle,{headers:{Origin:Or}}),a=new Automate({hasard:Math.random,...reglage,envoie:m=>ws.readyState===1&&ws.send(JSON.stringify(m))});ws.onopen=()=>ws.send(JSON.stringify({k:'moi',...id}));const h=setInterval(()=>a.tic(performance.now()),8);let f=null;ws.onmessage=e=>{const m=JSON.parse(e.data);a.recoit(m);if(m.k==='fini'){f=m;setTimeout(()=>{clearInterval(h);ws.close();fin(f)},1500)}}});
ok('sans match joué, la revanche donne un adversaire normal',!!(await post('/ligue/chercher',{...id,revanche:true})).salle);
const r1=await post('/ligue/chercher',id),f1=await joue(r1.salle,{cote:1,reglage:undefined,style:'complet'});const L=await post('/ligue',id);
ok('défaite enregistrée',L.derniers[0]&&!L.derniers[0].gagne,JSON.stringify(f1&&f1.passes));
const r2=await post('/ligue/chercher',{...id,revanche:true});ok('revanche : le même adversaire',r2.contre&&r2.contre.nom===r1.contre.nom,r1.contre.nom+' / '+(r2.contre||{}).nom);
const r3=await post('/ligue/chercher',id);ok('sans la demander : un autre',r3.contre&&r3.contre.nom!==r1.contre.nom,(r3.contre||{}).nom);
const r4=await post('/ligue/chercher',{...id,revanche:true}),f4=await joue(r4.salle,{cote:1400,style:'puissant'}),L2=await post('/ligue',id);ok('revanche gagnée',L2.derniers[0].gagne,JSON.stringify(f4&&f4.passes));
const r5=await post('/ligue/chercher',{...id,revanche:true});ok('après une victoire, plus de revanche',r5.contre&&r5.contre.nom!==r1.contre.nom,(r5.contre||{}).nom);
console.log(ko?ko+' KO':'TOUT VERT');process.exit(ko?1:0);
