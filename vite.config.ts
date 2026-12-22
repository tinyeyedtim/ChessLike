import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  worker: { format: 'es' },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Chesslike', short_name: 'Chesslike', description: 'A chess roguelike in a living illuminated manuscript.',
        display: 'fullscreen', orientation: 'any', background_color: '#1a1310', theme_color: '#1a1310', start_url: './', scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The first screen is stored at once. Everything else is fetched quietly later (see offline.ts).
        globPatterns: ['**/*.{js,css,html,woff2}', 'icons/*.png', 'art/pieces/*.webp'],
        maximumFileSizeToCacheInBytes: 8e6,
        navigateFallback: 'index.html',
        runtimeCaching: [
          { urlPattern: /\/art\//, handler: 'CacheFirst', options: { cacheName: 'art' } },
          { urlPattern: /\/music\//, handler: 'CacheFirst', options: { cacheName: 'music', rangeRequests: true } },
        ],
      },
    }),
  ],
});
