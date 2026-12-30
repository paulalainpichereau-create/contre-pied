# Sidespin

Tennis de table 3D pour téléphone, à un doigt : la raquette suit le doigt, on balaye à travers la balle pour frapper.

**Jouer :** https://paulalainpichereau-create.github.io/contre-pied/

- Six adversaires aux styles différents, puis des circuits de plus en plus difficiles
- Une raquette à régler : bois, revêtement, mousse
- À deux : « À deux », « Créer un match », puis envoyer le lien. Liaison directe entre les deux téléphones.

## Développer

```
npm install
npm run dev      # jeu en local, rechargé à chaque modification
npm test         # matchs de référence, déterminisme, arbitre
npm run build    # produit dist/, prêt pour /contre-pied/
```

`?debug=determinism` à la fin de l'adresse rejoue un échange et affiche l'écart entre deux exécutions (il doit valoir 0).

**Publication :** le code vit sur la branche `code`. La branche `main` ne contient que le jeu construit (`npm run build`, contenu de `dist/`), servi tel quel par GitHub Pages. Le serveur (`serveur/`) est un Worker Cloudflare : `node outils/serveur.mjs dossier` prépare ses modules.

## Organisation

- `src/physics/` : la simulation, sans écran ni réseau. Les réglages sont dans `constants.js`
- `src/ai/` : adversaires, circuits, décisions, leçons
- `src/render/` : salle, table, raquettes, balle (Three.js)
- `src/input/` : doigt et souris
- `src/net/` : match à deux. `duel.js` est le protocole, `liaison.js` la liaison PeerJS
- `src/ui/` : écrans, messages, sons, revue du match, sauvegarde
- `src/main.js` : la boucle de jeu
- `src/moteur.js` : le moteur complet pour Node et pour le serveur
- `serveur/` : arbitre, classement et ligues pour Cloudflare (prototype, pas encore relié au jeu)

**Hasard :** chaque match reçoit une graine (`Game.semer`), tirée hors de la simulation. Même graine et mêmes gestes donnent le même match. Sans graine fournie, elle vaut 1.

Bibliothèques : [Three.js](https://threejs.org) 0.170.0 et [PeerJS](https://peerjs.com) 1.5.5, licence MIT.

Police : Barlow Condensed, licence SIL OFL.

La mise en relation à deux passe par le service public gratuit de PeerJS. Certains réseaux mobiles bloquent la liaison directe ; dans ce cas, essayer en Wi-Fi.
