import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['iconos/*.png', 'modelos/cuerpo.glb'],
      manifest: {
        id: '/', name: 'SAYAGO', short_name: 'SAYAGO', lang: 'es',
        description: 'Entrenamiento, nutrición y seguimiento con tu preparador.',
        start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
        background_color: '#0c1a30', theme_color: '#0c1a30', categories: ['fitness', 'health'],
        icons: [
          { src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,glb}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { proxy: { '/api': 'http://127.0.0.1:8788' } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
})
