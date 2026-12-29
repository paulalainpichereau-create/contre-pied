import fs from 'fs';import {verifie} from '../src/rejeu.js';
let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,x)};
for(let a=0;a<6;a++)for(const g of [1,77,4242]){const r=verifie(g,{adversaire:a,coups:60});ok(`adversaire ${a}, graine ${g}`,r.ecart===0&&r.temoin>0&&r.frappes>10,`${r.frappes} frappes, écart ${r.ecart}`)}
const mal=[];for(const d of ['src/physics','src/ai'])for(const f of fs.readdirSync(d)){const s=fs.readFileSync(d+'/'+f,'utf8').replace(/\/\/.*$/gm,'');for(const m of ['Math.random','Date.now','performance','document','window','THREE','Peer','navigator','localStorage'])if(s.includes(m))mal.push(f+' : '+m)}
ok('moteur sans écran, réseau, horloge ni hasard libre',!mal.length,mal.join(', '));console.log(ko?ko+' ÉCHECS':'TOUT VERT');process.exitCode=ko?1:0;
