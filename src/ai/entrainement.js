// ===== ENTRAÎNEMENT : les leçons du lance-balles =====
// Une leçon : key = le coup attendu, n = réussites à atteindre, spin = effet haut ou bas de la balle, cote = effet latéral, x = où elle tombe, T = durée du vol, haut = marge au-dessus du filet
// text : un ou deux mots, la main fantôme montre le reste
// cal : ce que la leçon mesure ; vise : la vitesse « type » que le jeu lui prête, pour que le coup réussisse quelle que soit la main
export const TUTO = [ // la découverte : tous les gestes, une fois
  { key: 'block', n: 2, text: 'Pose', spin: 0, x: [-.3, .35] },
  { key: 'drive', n: 3, text: '↑ Frappe', spin: 0, x: [.2, -.2], cal: 'n', vise: 2.2 },
  { key: 'drive', n: 2, text: '↑ Fort !', spin: 0, x: [-.15, .2], cal: 'f', vise: 2.9 },
  { key: 'side', n: 2, text: '↗ En diagonale', spin: 0, x: [0, .1] },
  { key: 'lift', n: 2, text: '↑ Remonte', spin: -.6, x: [.1, -.25] },
  { key: 'chop', n: 2, text: '↓ Tranche', spin: 0, x: [.15, -.1], cal: 'c', vise: 3.7 },
  { key: 'chop', n: 3, text: '↓ Tout doux', spin: 0, x: [-.1, .2], cal: 'd', vise: 1.4 },
  { key: 'drop', n: 2, text: '↓ Dans la zone', spin: 0, x: [.1, -.15] }
];
// Un atelier par type de frappe. `coup` : +1 la balle arrive côté coup droit, -1 côté revers. Chacun mesure ta main, puis règle ce type de frappe, et lui seul
const fond = coup => [
  { key: 'drive', coup, n: 5, text: '↑ Frappe', spin: 0, x: [.32, .44, .38], cal: 'n', vise: 2.2 },
  { key: 'drive', coup, n: 4, text: '↑ Fort !', spin: 0, x: [.36, .42], cal: 'f', vise: 2.9 }];
export const ATELIERS = {
  cd: { nom: 'Coup droit', pas: fond(1) },
  rv: { nom: 'Revers', pas: fond(-1) },
  ef: { nom: 'Effet', pas: [
    { key: 'side', n: 5, text: '↗ En diagonale', spin: 0, x: [0, .12, -.12], cal: 'a', vise: 2.2 },
    { key: 'drive', n: 4, text: 'Elle dévie', spin: .1, cote: [.95, -.95], x: [-.12, .12] }] },
  li: { nom: 'Lift', pas: [{ key: 'lift', n: 7, text: '↑ Remonte', spin: -.7, x: [.15, -.25, 0] }] },
  cp: { nom: 'Coupée', pas: [{ key: 'chop', n: 4, text: '↓ Tranche', spin: 0, x: [.15, -.15, 0], cal: 'c', vise: 3.7 },
    { key: 'chop', n: 3, text: '↙ À gauche', spin: 0, x: [0, .1], cal: 'c', vise: 3.7, dir: -1 }, { key: 'chop', n: 3, text: '↘ À droite', spin: 0, x: [0, -.1], cal: 'c', vise: 3.7, dir: 1 }] },
  am: { nom: 'Amortie', pas: [
    { key: 'chop', n: 5, text: '↓ Tout doux', spin: 0, x: [-.1, .2, 0], cal: 'd', vise: 1.4 },
    { key: 'drop', n: 3, text: '↓ Dans la zone', spin: 0, x: [.1, -.15] }] },
  sm: { nom: 'Smash', pas: [{ key: 'smash', n: 6, text: 'Smash !', spin: 0, x: [.12, -.16, 0], T: 1.05, haut: .5 }] },
  bl: { nom: 'Bloc', pas: [{ key: 'mur', n: 7, text: 'Pose', spin: .3, x: [-.25, .28, 0], T: .5 }] }
};
