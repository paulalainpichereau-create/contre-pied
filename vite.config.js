import { defineConfig } from 'vite';
import langue from './outils/langue.mjs';
// base : le jeu est servi sous https://…github.io/contre-pied/ ; BASE=/ quand il aura son propre domaine
export default defineConfig({ plugins: [langue()], base: process.env.BASE || '/contre-pied/', build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
