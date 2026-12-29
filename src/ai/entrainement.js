// les leçons du lance-balles
export const TUTO = [ // cal : ce que la leçon mesure ; vise : la vitesse « type » que le jeu lui prête, pour que le coup réussisse quelle que soit la main
  { key: 'block', n: 2, text: 'Place la raquette sur le cercle', spin: 0, x: [-.3, .35] },
  { key: 'drive', n: 3, text: 'Balaye vers le haut quand le cercle se ferme', spin: 0, x: [.2, -.2], cal: 'n', vise: 2.2 },
  { key: 'drive', n: 2, text: 'Maintenant, frappe fort !', spin: 0, x: [-.15, .2], cal: 'f', vise: 2.9 },
  { key: 'side', n: 2, text: 'Balaye en diagonale pour viser un coin', spin: 0, x: [0, .1] },
  { key: 'lift', n: 2, text: 'Traînée bleue : balle coupée. Balaye franchement vers le haut', spin: -.8, x: [.1, -.25] },
  { key: 'chop', n: 2, text: 'Tranche franchement vers le bas', spin: 0, x: [.15, -.1], cal: 'c', vise: 3.7 },
  { key: 'chop', n: 3, text: 'Encore vers le bas, mais tout doucement', spin: 0, x: [-.1, .2], cal: 'd', vise: 1.4 },
  { key: 'drop', n: 2, text: 'À toi : fais mourir la balle dans la zone dorée', spin: 0, x: [.1, -.15] }
];
