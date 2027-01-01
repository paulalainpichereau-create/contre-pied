// ===== CONFIG =====
export const TB = { L: 1.37, W: 0.7625, H: 0.76, NET: 0.1525, R: 0.02 };
export const CAM = { x: 0, y: 2.2, z: 5.6, ty: 0.98, tz: -0.3, K: 0.215 };
export const CFG = {
  G: 9.81, KD: 0.14, KM: 0.7, KS: .7, // effet 1 = 100 tours par seconde
  reb: [.92, .015], mu: .25, tour: 12.57, // rebond sur la table : hauteur rendue (un peu moins si elle tape fort), frottement, vitesse de la surface à 100 tr/s (m/s)
  DT: 1 / 240,
  target: 11,             // points pour gagner
  swipe: 1.0,             // vitesse mini (largeurs d'écran/s) d'un vrai coup
  hitR: 0.118,            // rayon de contact (largeur d'écran)
  early: 0.15, late: 0.17,// fenêtre de frappe autour de l'instant idéal (s de jeu)
  netLag: .13, netT: .85, // une frappe parfaite prend de vitesse
  dropLag: .22,           // surprise de l'adversaire sur une amortie réussie (s)
  vol: [.58, .28], lift: [.2, .25, .85], lat: [.15, .45], coupe: [.45, .35], gearFx: .28, rebond: .75, rPal: .088, gene: .9, // effets du joueur : lift, latéral, coupé ; part de la raquette par point d'effet
  tReponse: .04,          // retard moyen (s) entre la balle arrivée chez l'autre et sa réponse, réparti sur tout le vol
  plane: 1,               // part de la portance gardée par une balle coupée
  tTrajet: .28,            // temps ajouté (s) quand la balle part loin de la raquette, par largeur d'écran à parcourir au-delà d'un quart
  fond: [-.42, .68, -.46, .24], derive: .3, // profondeur : un geste doux tombe court, un geste appuyé tombe long ; dérive de côté d'une frappe mal synchronisée (m)
  bas: .48,              // un geste ne coupe la balle que s'il descend franchement ; un geste de côté qui plonge un peu reste une frappe
  dropS: 2.7,             // vers le bas, sous cette vitesse : amortie
  buffer: 130,            // geste mémorisé (ms)
  tMin: .40, tSide: .65,  // temps minimal laissé au joueur (s) : au centre, puis en plus vers les bords
  tHumain: .36, tVif: .24, tSmash: .20, tCourse: .72, // temps réel garanti : réagir, puis courir (s, s par largeur d'écran)
  touche: .12, passe: .2, pose: .1, flick: .28, croise: 170, bord: .5, portee: .28,            // raquette posée ou arrivée tard : elle doit vraiment toucher la balle à l'écran (rayon de la palette et de la balle, en largeur d'écran)
  hitstop: 65,            // arrêt à l'impact, pendant lequel le geste est lu (ms)
  zc: 1.55                // profondeur idéale de contact
};
// ===== RAQUETTE : des compromis, chaque pièce donne et reprend =====  v vitesse, c contrôle, e effet, t toucher
export const GEAR = {
  bois: [
    { id: 'club', name: 'Cinq plis', txt: 'Équilibré, sans surprise', m: {}, col: '#d3a566' },
    { id: 'tendre', name: 'Bois tendre', txt: 'Pardonne le mauvais timing', m: { v: -2, c: 2 }, col: '#ead2a0', from: 'viktor' },
    { id: 'carbone', name: 'Carbone', full: 'bois carbone', txt: 'Très rapide, exige d’être précis', m: { v: 2, c: -2 }, col: '#3a3a3e', from: 'teo' },
    { id: 'cypres', name: 'Cyprès', full: 'bois de cyprès', txt: 'Vif et doux, peu d’effet', m: { v: 1, t: 1, e: -2 }, col: '#c98a5c', from: 'iris' }],
  rev: [
    { id: 'lisse', name: 'Lisse', txt: 'Le revêtement de club', m: {} },
    { id: 'picots', name: 'Picots', full: 'revêtement à picots', txt: 'Ignore les coupes adverses', m: { e: -2, c: 1, t: 1 }, from: 'ada' },
    { id: 'adherent', name: 'Adhérent', full: 'revêtement adhérent', txt: 'Gros effets, mais sensible à ceux d’en face', m: { e: 2, v: -1, c: -1 }, from: 'suri' },
    { id: 'tendu', name: 'Tendu', txt: 'Catapulte la balle, difficile à doser', m: { v: 1, e: 1, t: -1, c: -1 }, price: 220 }],
  mousse: [
    { id: 'moyenne', name: 'Moyenne', txt: 'Entre puissance et toucher', m: {} },
    { id: 'fine', name: 'Fine', full: 'mousse fine', txt: 'Amorties et blocs précis', m: { t: 2, v: -2 }, from: 'milo' },
    { id: 'epaisse', name: 'Épaisse', txt: 'Puissance, au détriment du toucher', m: { v: 2, t: -2 }, price: 120 }]
};
export function gearSum(eq) { const r = { v: 0, c: 0, e: 0, t: 0 }; for (const k in GEAR) { const o = GEAR[k].find(o => o.id === (eq || {})[k]) || GEAR[k][0]; for (const a in o.m) r[a] += o.m[a]; } return r; }
export const ZONE = .62; // amortie réussie : premier rebond à moins de 62 cm du filet
export const ARC = .84; // vols plus tendus : la balle va plus vite dans un temps un peu ralenti, donc plus bas, au même rythme pour le joueur
export const SERVICE = .64; // la balle de service se place jusqu'à 64 cm à gauche ou à droite de l'axe
