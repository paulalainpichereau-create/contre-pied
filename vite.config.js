import { defineConfig } from 'vite';
import langue from './outils/langue.mjs';
// base relative : le jeu marche à lilty.app comme sous /contre-pied/ ; BASE pour en imposer une autre (le fichier CNAME de la branche main porte l'adresse)
export default defineConfig({ plugins: [langue()], base: process.env.BASE || './', build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
