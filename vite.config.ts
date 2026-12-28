import { defineConfig } from 'vite';
import { readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { VitePWA } from 'vite-plugin-pwa';

/** Lists every picture and sound, so offline.ts knows what to keep. */
const fileList = {
  name: 'file-list',
  writeBundle(o: { dir?: string }): void {
    const all = readdirSync('public', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative('public', join(f.parentPath, f.name)).replaceAll('\\', '/'));
    writeFileSync(join(o.dir!, 'files.json'), JSON.stringify(all.filter((f) => /^(art|music)\//.test(f))));
  },
};

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  worker: { format: 'es' },
  plugins: [
    fileList,
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Chesslike', short_name: 'Chesslike', description: 'A chess roguelike inside a comic book.',
        display: 'fullscreen', orientation: 'any', background_color: '#08080c', theme_color: '#08080c', start_url: './', scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The first screen is stored at once. Everything else is fetched quietly later (see offline.ts).
        globPatterns: ['**/*.{js,css,html,woff2}', 'icons/*.png', 'art/pieces/{light,dark}-*.webp', 'art/faces/{light,dark,dark-ink}.webp'],
        maximumFileSizeToCacheInBytes: 8e6,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/phone/],
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          { urlPattern: /\/art\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'art' } },
          { urlPattern: /\/music\//, handler: 'CacheFirst', options: { cacheName: 'music', rangeRequests: true } },
        ],
      },
    }),
  ],
});
