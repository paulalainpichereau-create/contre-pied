import {match} from './outil.mjs';import {OPPS} from '../src/moteur.js';
const M={tac:'humain',f:.55,prec:.07,tim:55,rea:290,vit:1.6};for(let i=0;i<6;i++){let w=0,a=0,b=0;for(let j=0;j<25;j++){const m=match(i,{...M,tier:1});w+=m.end&&m.end.win?1:0;a+=m.g.score[0];b+=m.g.score[1]}console.log('or',OPPS[i].id,w*4+'%',(a/25).toFixed(1),(b/25).toFixed(1))}
