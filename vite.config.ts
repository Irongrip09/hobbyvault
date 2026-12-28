import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// base = repo name, because the app is served from GitHub Pages under
// https://<user>.github.io/hobbyvault/
export default defineConfig({
  base: '/hobbyvault/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'HobbyVault — Warhammer painting recipes',
        short_name: 'HobbyVault',
        description: 'Your paint inventory, armies and recipes — offline, on any device.',
        theme_color: '#14110f',
        background_color: '#14110f',
        display: 'standalone',
        start_url: '.',
        icons: [
          // SVG keeps the repo text-only (deployable via the GitHub API);
          // regenerate PNGs locally with `node scripts/gen-icons.mjs` if you
          // prefer raster icons.
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,json,svg,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
});
