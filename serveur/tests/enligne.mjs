// vrai serveur local : deux joueurs inscrits, un match arbitré par WebSocket, puis classement et ligue privée
import {Duel} from '../../src/moteur.js';import fs from 'fs';
const B=process.env.SERVEUR||'http://127.0.0.1:8787';let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,x)};
const post=async(p,o)=>{const r=await fetch(B+p,{method:'POST',body:JSON.stringify(o)});return{st:r.status,...await r.json()}},get=async p=>(await fetch(B+p)).json();
const a=await post('/joueur',{nom:'Léa <b>'}),b=await post('/joueur',{nom:'Tom'});ok('inscription',a.id&&a.nom==='Léa b'&&a.cote===1000);
let c=await get('/classement');ok('classement rempli par des bots, annoncés comme tels',c.length===60&&c.every(j=>j.robot));
ok('mauvaise clé refusée',(await post('/privee',{id:a.id,cle:'x',habillage:{nom:'Z'}})).st===401);
const px='data:image/png;base64,iVBORw0KGgo=';const l=await post('/privee',{id:a.id,cle:a.cle,habillage:{nom:'Coupe ACME',logo:px,sol:'#224466',table:'#003366',accent:'#ff9900',message:'Bonne chance !',sets:2,plafond:15}});ok('ligue privée à la marque',l.code&&l.sol==='#224466'&&l.table==='#003366'&&l.logo===px);
ok('logo SVG ou script refusé',(await post('/privee',{id:a.id,cle:a.cle,habillage:{nom:'X',logo:'data:image/svg+xml;base64,AAAA'}})).st===400);
ok('un invité ne peut pas changer l’habillage',(await post(`/privee/${l.code}/habillage`,{id:b.id,cle:b.cle,habillage:{nom:'Pirate'}})).st===400);
const r=await post(`/privee/${l.code}/habillage`,{id:a.id,cle:a.cle,habillage:{accent:'#00ff00'}});ok('l’organisateur modifie sans perdre le logo',r.accent==='#00ff00'&&r.logo===px);
await post(`/privee/${l.code}/rejoindre`,{id:b.id,cle:b.cle});ok('rejoindre par code',(await get('/privee/'+l.code)).tableau.length===2);
// match
const {default:src}=await import('fs').then(()=>({default:fs.readFileSync(new URL('../../tests/duelh_base.mjs',import.meta.url),'utf8')}));fs.writeFileSync(new URL('../../tests/.main.mjs',import.meta.url),src.replace('function main_','export function main_'));const {main_}=await import('../../tests/.main.mjs');
const code='match'+Date.now().toString(36);const J=[a,b].map(q=>({q,recu:[],ws:new WebSocket(B.replace('http','ws')+'/salle/'+code,{headers:{Origin:process.env.ORIGINE||'https://paulalainpichereau-create.github.io'}})}));let fin=null,scores=[],refus=0;
for(const j of J){j.ws.onopen=()=>j.ws.send(JSON.stringify({k:'moi',id:j.q.id,cle:j.q.cle}));j.ws.onmessage=e=>{const m=JSON.parse(e.data);j.recu.push(m);if(m.k==='place')j.i=m.place;if(m.k==='debut'){j.g=new Duel({emit:(k,d)=>{if(k==='end')j.end=d},send:m=>j.ws.send(JSON.stringify(m))});j.g.startDuel(m.premier===j.i?0:1);j.main=main_(j.g,{prec:.07,tim:55,f:.55,fh:.8})}if(m.k==='refus')refus++;if(m.k==='score'&&j===J[0])scores.push(m);if(m.k==='cote')j.cote=m;if((m.k==='s'||m.k==='m'||m.k==='o')&&j.g)j.g.hear(m)};j.ws.onclose=e=>{if(!j.cote)console.log('fermé',e.code,e.reason)}}
const t0=Date.now();let der=performance.now();while(Date.now()-t0<540000&&!(J[0].cote&&J[1].cote&&J[0].end&&J[1].end)){await new Promise(r=>setTimeout(r,8));const t=performance.now(),dt=Math.min(.05,(t-der)/1000);der=t;for(const j of J)if(j.g){j.main(t);j.g.avance(dt,t)}}
const s=scores.at(-1);ok('match terminé et arbitré',!!J[0].cote,s&&JSON.stringify(s.passes)+' en '+Math.round((Date.now()-t0)/1000)+' s');ok('aucun refus à tort',refus===0,refus);ok('scores des téléphones = score du serveur',J[0].g&&[J[0].g.score.join('-'),J[0].g.score.slice().reverse().join('-')].includes(s.passes[0].join('-')),J.map(j=>j.g.score.join('-')).join(' / '));
c=await get('/classement');const v=c.filter(j=>!j.robot);ok('les deux joueurs entrent au classement, deux bots s’effacent',v.length===2&&c.length===60,JSON.stringify(v));ok('les cotes ont bougé',J.every(j=>j.cote.avant!==j.cote.apres),J.map(j=>j.cote.avant+'→'+j.cote.apres).join(', '));
console.log(ko?ko+' ÉCHECS':'TOUT VERT');process.exit(ko?1:0);
