import { defineConfig } from 'vite';
import langue from './outils/langue.mjs';
// base : le jeu est servi sous https://…github.io/contre-pied/
export default defineConfig({ plugins: [langue()], base: '/contre-pied/', build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
