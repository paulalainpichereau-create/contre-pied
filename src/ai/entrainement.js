// ===== ENTRAÎNEMENT : les leçons du lance-balles =====
// Une leçon : key = le coup attendu, n = réussites à atteindre, spin = effet haut ou bas de la balle, cote = effet latéral, x = où elle tombe, T = durée du vol, haut = marge au-dessus du filet
// cal : ce que la leçon mesure ; vise : la vitesse « type » que le jeu lui prête, pour que le coup réussisse quelle que soit la main
export const TUTO = [ // la découverte : tous les gestes, une fois
  { key: 'block', n: 2, text: 'Place la raquette sur le cercle', spin: 0, x: [-.3, .35] },
  { key: 'drive', n: 3, text: 'Balaye vers le haut quand le cercle se ferme', spin: 0, x: [.2, -.2], cal: 'n', vise: 2.2 },
  { key: 'drive', n: 2, text: 'Maintenant, frappe fort !', spin: 0, x: [-.15, .2], cal: 'f', vise: 2.9 },
  { key: 'side', n: 2, text: 'Balaye en diagonale pour viser un coin', spin: 0, x: [0, .1] },
  { key: 'lift', n: 2, text: 'Traînée bleue : balle coupée. Balaye franchement vers le haut', spin: -.6, x: [.1, -.25] },
  { key: 'chop', n: 2, text: 'Tranche franchement vers le bas', spin: 0, x: [.15, -.1], cal: 'c', vise: 3.7 },
  { key: 'chop', n: 3, text: 'Encore vers le bas, mais tout doucement', spin: 0, x: [-.1, .2], cal: 'd', vise: 1.4 },
  { key: 'drop', n: 2, text: 'À toi : fais mourir la balle dans la zone dorée', spin: 0, x: [.1, -.15] }
];
// Un atelier par type de frappe. `coup` : +1 la balle arrive côté coup droit, -1 côté revers. Chacun mesure ta main, puis règle ce type de frappe, et lui seul
const fond = coup => [
  { key: 'drive', coup, n: 5, text: 'Frappe normale, vers le haut', spin: 0, x: [.32, .44, .38], cal: 'n', vise: 2.2 },
  { key: 'drive', coup, n: 4, text: 'Même geste, mais fort', spin: 0, x: [.36, .42], cal: 'f', vise: 2.9 }];
export const ATELIERS = {
  cd: { nom: 'Coup droit', mot: 'Balles de ton côté fort', regle: 'force et moment de frappe', pas: fond(1) },
  rv: { nom: 'Revers', mot: 'Balles de l’autre côté', regle: 'force et moment de frappe', pas: fond(-1) },
  ef: { nom: 'Effet', mot: 'Viser les coins, lire une balle qui dévie', regle: 'angle de tes diagonales', pas: [
    { key: 'side', n: 5, text: 'Balaye en diagonale vers un coin', spin: 0, x: [0, .12, -.12], cal: 'a', vise: 2.2 },
    { key: 'drive', n: 4, text: 'Traînée verte : la balle dévie, suis-la', spin: .1, cote: [.95, -.95], x: [-.12, .12] }] },
  li: { nom: 'Lift', mot: 'Remonter une balle coupée', regle: null, pas: [{ key: 'lift', n: 7, text: 'Balle coupée : balaye franchement vers le haut', spin: -.7, x: [.15, -.25, 0] }] },
  cp: { nom: 'Coupée', mot: 'Trancher vers le bas', regle: 'force de tes coupées', pas: [{ key: 'chop', n: 6, text: 'Tranche franchement vers le bas', spin: 0, x: [.15, -.15, 0], cal: 'c', vise: 3.7 }] },
  am: { nom: 'Amortie', mot: 'Faire mourir la balle près du filet', regle: 'douceur de tes amorties', pas: [
    { key: 'chop', n: 5, text: 'Vers le bas, tout doucement', spin: 0, x: [-.1, .2, 0], cal: 'd', vise: 1.4 },
    { key: 'drop', n: 3, text: 'Fais mourir la balle dans la zone dorée', spin: 0, x: [.1, -.15] }] },
  sm: { nom: 'Smash', mot: 'Punir une balle haute', regle: 'moment du smash', pas: [{ key: 'smash', n: 6, text: 'Balle haute : balaye fort !', spin: 0, x: [.12, -.16, 0], T: 1.05, haut: .5 }] },
  bl: { nom: 'Bloc', mot: 'Renvoyer une balle rapide sans frapper', regle: null, pas: [{ key: 'mur', n: 7, text: 'Pose la raquette devant la balle, sans frapper', spin: .3, x: [-.25, .28, 0], T: .5 }] }
};
