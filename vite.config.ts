import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const isPwa = mode === 'pwa';

  return {
    base: isPwa ? '/chirkut/app/' : '/',
    build: {
      outDir: isPwa ? 'dist-pwa' : 'dist',
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        disable: !isPwa,
        registerType: 'prompt',
        includeAssets: [
          'favicon.png',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
        ],
        manifest: {
          name: 'Chirkut — Encrypted Sticky Notes',
          short_name: 'Chirkut',
          description:
            'Free, local-first, AES-256-GCM encrypted sticky notes in English, বাংলা, and العربية.',
          theme_color: '#fcfaf5',
          background_color: '#fcfaf5',
          display: 'standalone',
          scope: '/chirkut/app/',
          start_url: '/chirkut/app/',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
          ],
        },
      }),
    ],
    clearScreen: false,
    server: {
      port: 5173,
      strictPort: true,
    },
  };
});
