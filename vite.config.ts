import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// base = repo name, because the app is served from GitHub Pages under
// https://<user>.github.io/hobbyvault/
export default defineConfig({
  base: '/hobbyvault/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'HobbyVault — Warhammer painting recipes',
        short_name: 'HobbyVault',
        description: 'Your paint inventory, armies and recipes — offline, on any device.',
        theme_color: '#14110f',
        background_color: '#14110f',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,json,svg,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
});
