import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', injectRegister: false,
      includeAssets: ['iconos/*.png'],
      manifest: {
        id: '/', name: 'SAYAGO', short_name: 'SAYAGO', lang: 'es',
        description: 'Entrenamiento, nutrición y seguimiento con tu preparador.',
        start_url: '/', scope: '/', display: 'standalone', dir: 'ltr', prefer_related_applications: false, orientation: 'portrait',
        background_color: '#0b0d10', theme_color: '#0b0d10', categories: ['fitness', 'health'],
        icons: [
          { src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webp}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/maniqui\//],
        globIgnores: ['**/figura/4/hd/**', '**/comidas/**', '**/maniqui/**'],
        // la versión de alta resolución se guarda según se va viendo
        runtimeCaching: [{ urlPattern: /\/maniqui\/foto/, handler: 'CacheFirst', options: { cacheName: 'fotos-11', expiration: { maxEntries: 260 } } }, { urlPattern: /\/maniqui\//, handler: 'CacheFirst', options: { cacheName: 'maniqui-11', expiration: { maxEntries: 12 } } }, { urlPattern: /\/figura\/4\/hd\//, handler: 'CacheFirst', options: { cacheName: 'figura-hd-4', expiration: { maxEntries: 100 } } }, { urlPattern: /\/comidas\//, handler: 'CacheFirst', options: { cacheName: 'comidas', expiration: { maxEntries: 80 } } }],
        cleanupOutdatedCaches: true, importScripts: ['/avisos.js'],
      },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
})
