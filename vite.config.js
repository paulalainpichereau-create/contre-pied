import { defineConfig } from 'vite';
// base : le jeu est servi sous https://…github.io/contre-pied/
export default defineConfig({ base: '/contre-pied/', build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
