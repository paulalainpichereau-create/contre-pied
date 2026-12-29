// tournoi complet sur le vrai serveur local, sans jouer les balles : inscriptions, droits, créneaux, tableau
const B=process.env.SERVEUR||'http://127.0.0.1:8787';let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'OK ':'KO ',n,x)};
const post=async(p,o)=>{const r=await fetch(B+p,{method:'POST',body:JSON.stringify(o)});return{st:r.status,...await r.json()}},get=async p=>{const r=await fetch(B+p);return{st:r.status,...await r.json()}};
const J=[];for(const n of ['Paul','Léa','Tom','Zoé','Max'])J.push(await post('/joueur',{nom:n}));const c=(j,o={})=>({id:j.id,cle:j.cle,...o});
const t=await post('/tournoi',c(J[0],{max:4,habillage:{nom:'Coupe test',sol:'#224466'}}));ok('créé, organisateur inscrit',t.code&&t.chef&&t.inscrit&&t.joueurs.length===1);const P='/tournoi/'+t.code;
const v=await get(P);ok('lecture publique habillée, sans identifiant',v.habillage.nom==='Coupe test'&&!v.chef&&!J.some(j=>JSON.stringify(v).includes(j.id)));
for(const j of J.slice(1,4))await post(P+'/rejoindre',c(j));ok('complet',(await post(P+'/rejoindre',c(J[4]))).st===400);ok('un invité ne lance pas',(await post(P+'/lancer',c(J[1]))).st===400);
let e=await post(P+'/lancer',c(J[0]));ok('lancé',e.etape==='cours'&&e.tours.length===2&&e.match&&e.match.sets===2);
const moi=J.find(j=>j===J[0]),adv=J.find(j=>j.nom===e.match.contre),h=Math.ceil(Date.now()/9e5)*9e5+36e5;await post(P+'/creneaux',c(moi,{creneaux:[h,h+36e5]}));e=await post(P+'/accepter',c(adv,{creneau:h}));ok('créneau accepté',e.match.accord===h);
ok('un inconnu ne propose rien',(await post(P+'/creneaux',c(J[4],{creneaux:[h]}))).st===400);ok('mauvaise clé',(await post(P+'/voir',{id:J[0].id,cle:'x'})).st===401);
for(let k=0;k<3;k++){e=await post(P+'/voir',c(J[0]));const m=e.tours.flatMap(x=>x.matchs).find(m=>m.etat==='ouvert');if(!m)break;await post(P+'/trancher',c(J[0],{n:m.n,gagnant:'b'}))}
e=await post(P+'/voir',c(J[0]));ok('tableau joué jusqu’au vainqueur',e.etape==='fini'&&!!e.gagnant,e.gagnant);ok('tournoi inconnu',(await get('/tournoi/00000000')).st===404);
console.log(ko?ko+' ÉCHECS':'TOUT VERT');process.exit(ko?1:0);
