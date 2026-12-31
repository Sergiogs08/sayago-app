import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { VER, VER_FOTO } from './src/maniqui/indice.ts' // las cachés llevan la misma versión que `mochila.ts`: si no, sin cobertura no se encuentra lo guardado

/** El motor del detector de postura (14 MB) y el idioma del lector de etiquetas salen de sus paquetes: no se guardan en el repositorio ni entran en el código de la app */
const MOTOR = { '/vision/motor.js': '@mediapipe/tasks-vision/wasm/vision_wasm_internal.js', '/vision/motor.wasm': '@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm', '/texto/1/spa.traineddata.gz': '@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz' } as Record<string, string>, deMotor = (f: string) => readFileSync(new URL(`./node_modules/${f}`, import.meta.url))
const vision = (): Plugin => ({
  name: 'vision', apply: () => true,
  configureServer(s) { s.middlewares.use((q, r, sigue) => { const f = MOTOR[(q.url ?? '').split('?')[0]!]; if (!f) return sigue(); r.setHeader('Content-Type', f.endsWith('js') ? 'text/javascript' : f.endsWith('gz') ? 'application/octet-stream' : 'application/wasm'); r.end(deMotor(f)) }) },
  generateBundle() { for (const [u, f] of Object.entries(MOTOR)) this.emitFile({ type: 'asset', fileName: u.slice(1), source: deMotor(f) }) },
})

/** Cambia al rehacer el catálogo de alimentos: así los móviles se bajan el nuevo */
const CATALOGO = '2'

export default defineConfig(({ mode }) => ({
  define: { __DEMO__: JSON.stringify(mode !== 'production'), __CATALOGO__: JSON.stringify(CATALOGO), __VERSION__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7)), __HECHA__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(), vision(),
    { name: 'marca-de-version', transformIndexHtml: (h: string) => h.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta name="version" content="${Date.now().toString(36)}" />`) }, // para saber si la página abierta es la misma que hay guardada
    VitePWA({
      registerType: 'prompt', injectRegister: false,
      includeAssets: ['iconos/*.png'],
      manifest: {
        id: '/', name: 'SAYAGO', short_name: 'SAYAGO', lang: 'es',
        description: 'Entrenamiento, nutrición y seguimiento con tu preparador.',
        start_url: '/', scope: '/', display: 'standalone', dir: 'ltr', prefer_related_applications: false,
        display_override: ['standalone', 'minimal-ui'], launch_handler: { client_mode: ['navigate-existing', 'auto'] },
        background_color: '#090a0c', theme_color: '#090a0c', categories: ['fitness', 'health'],
        icons: [
          { src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/iconos/aviso-96.png', sizes: '96x96', type: 'image/png', purpose: 'monochrome' },
        ],
        shortcuts: [{ name: 'Entrenar', url: '/entreno' }, { name: 'Nutrición', url: '/dieta' }, { name: 'Mensajes', url: '/mensajes' }].map((q) => ({ ...q, icons: [{ src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' }] })),
        // capturas de la app de verdad, con gente inventada: Android las enseña al instalar (tools/capturas.mjs)
        screenshots: ['hoy', 'entreno', 'dieta', 'progreso'].map((q) => ({ src: `/capturas/${q}.webp`, sizes: '780x1688', type: 'image/webp', form_factor: 'narrow' as const, label: ({ hoy: 'Tu día', entreno: 'Tu entreno, serie a serie', dieta: 'Tu nutrición', progreso: 'Tu progreso' } as Record<string, string>)[q]! })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webp}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(maniqui|vision|alimentos|texto)\//],
        globIgnores: ['**/apertura/**', '**/capturas/**', '**/compartir.png', '**/tesseract-core*', '**/worker.min-*.js', '**/figura/12/hd/**', /* de frente y de espaldas basta para arrancar; los otros 30 ángulos, 3,5 MB, los guarda la mochila cuando la app ya está en uso */ '**/figura/12/[mox]!(02|18).webp', '**/comidas/**', '**/maniqui/**', '**/vision/**', '**/foto/**', '**/arena-3d*', '**/rango/*g.webp', '**/medallas/**', '**/marca/vitrina-*'],
        // la versión de alta resolución se guarda según se va viendo
        runtimeCaching: [{ urlPattern: /\/medallas\//, handler: 'CacheFirst', options: { cacheName: 'medallas-1', expiration: { maxEntries: 120 }, cacheableResponse: { statuses: [200] } } }, { urlPattern: /\/marca\/(vitrina|objeto)/, handler: 'CacheFirst', options: { cacheName: 'marca-1', expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } } }, { urlPattern: /\/foto\//, handler: 'CacheFirst', options: { cacheName: 'foto-2', expiration: { maxEntries: 90 }, cacheableResponse: { statuses: [200] } } }, { urlPattern: /\/assets\/arena-3d/, handler: 'CacheFirst', options: { cacheName: 'arena-3d-1', expiration: { maxEntries: 8 } } }, { urlPattern: /\/rango\/.+g\.webp/, handler: 'CacheFirst', options: { cacheName: 'rango-1', expiration: { maxEntries: 14 } } }, { urlPattern: /\/assets\/(tesseract-core|worker\.min)|\/texto\//, handler: 'CacheFirst', options: { cacheName: 'texto-1', expiration: { maxEntries: 4 } } }, { urlPattern: /zxing_reader.*\.wasm/, handler: 'CacheFirst', options: { cacheName: 'lector-1', expiration: { maxEntries: 2 } } }, { urlPattern: /\/vision\//, handler: 'CacheFirst', options: { cacheName: 'vision-1', expiration: { maxEntries: 4 } } }, { urlPattern: /\/maniqui\/foto/, handler: 'CacheFirst', options: { cacheName: `fotos-${VER_FOTO}`, expiration: { maxEntries: 260 } } }, { urlPattern: /\/maniqui\//, handler: 'CacheFirst', options: { cacheName: `maniqui-${VER}`, expiration: { maxEntries: 14 } } }, { urlPattern: /\/figura\/\d+\/[mox]\d\d\.webp/, handler: 'CacheFirst', options: { cacheName: 'figura-12', expiration: { maxEntries: 110 }, cacheableResponse: { statuses: [200] } } }, { urlPattern: /\/figura\/\d+\/hd\//, handler: 'CacheFirst', options: { cacheName: 'figura-hd-12', expiration: { maxEntries: 100 } } }, { urlPattern: /\/sala\//, handler: 'CacheFirst', options: { cacheName: 'sala-1', expiration: { maxEntries: 30 } } }, { urlPattern: /\/alimentos\//, handler: 'CacheFirst', options: { cacheName: 'alimentos-' + CATALOGO, expiration: { maxEntries: 6 } } }, { urlPattern: /\/comidas\//, handler: 'CacheFirst', options: { cacheName: 'comidas', expiration: { maxEntries: 80 } } }],
        cleanupOutdatedCaches: true, importScripts: ['/avisos.js'],
      },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 900,
    // las salas en 3D de Arena van aparte y con nombre propio: no se bajan al instalar, solo al entrar en una
    rolldownOptions: { output: { chunkFileNames: (c) => c.moduleIds.some((m) => /\/arena\/tres\/|node_modules\/three\//.test(m)) ? 'assets/arena-3d-[hash].js' : 'assets/[name]-[hash].js' } } },
  test: { include: ['tests/**/*.test.ts','src/**/*.test.ts','src/**/*.test.tsx'], environment: 'node' },
}))
