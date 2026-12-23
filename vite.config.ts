import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Todas las pruebas corren con la hora de Bolivia, sin importar la máquina.
process.env.TZ = 'America/La_Paz';

export default defineConfig({
  // Rutas relativas: el mismo build sirve en /gym/ (GitHub Pages) o en la raíz (Cloudflare).
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt' y no 'autoUpdate': una versión nueva nunca recarga la app a mitad de una serie.
      registerType: 'prompt',
      includeAssets: ['icono.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['compartir.js'],
        importScripts: ['compartir.js'],
      },
      manifest: {
        name: 'Progreso muscular',
        short_name: 'Progreso',
        description: 'Entrenamientos, comida y medidas, guardados en tu celular.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        share_target: {
          action: './compartir',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        background_color: '#EDF0F4',
        theme_color: '#1B4FA8',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
});
