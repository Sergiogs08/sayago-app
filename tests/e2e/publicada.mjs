/* La compilación que se publica: cabeceras de seguridad reales, instalable, abre sin conexión y sin errores. Uso: npm run build && node tests/e2e/publicada.mjs */
import { createServer } from 'node:http'; import { existsSync, readFileSync, statSync } from 'node:fs'; import { extname } from 'node:path'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.txt': 'text/plain' }
const comunes = Object.fromEntries(readFileSync('dist/_headers', 'utf8').split(/^\/assets/m)[0].split('\n').slice(1).filter((l) => l.trim()).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const s = createServer((q, r) => { let f = 'dist' + decodeURI(new URL(q.url, 'http://x').pathname); if (!existsSync(f) || statSync(f).isDirectory()) f = 'dist/index.html'; r.writeHead(200, { ...comunes, 'Content-Type': T[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)) }).listen(4199)
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), err = []; p.setDefaultTimeout(10000)
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/INTERNET_DISCONNECTED|GL Driver/.test(m.text()) && !/\/hd\//.test(m.location().url) /* sin red, la estatua se queda con la versión pequeña */) err.push(m.text() + ' ' + m.location().url) }); p.on('pageerror', (e) => err.push(e.message))
await p.goto('http://localhost:4199/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor()
const m = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8')); for (const i of m.icons) assert.ok(existsSync('dist' + i.src), i.src)
// Se pregunta cada poco: `waitForFunction` da por buena cualquier promesa, aunque acabe en falso
const guardado = (q) => p.evaluate(async (q) => { let n = 0; for (const k of await caches.keys()) if (k.startsWith(q)) n += (await (await caches.open(k)).keys()).length; return n }, q), espera = async (q, n) => { for (let i = 0; await guardado(q) < n; i++) { assert.ok(i < 80, `${q}: guardados ${await guardado(q)} de ${n}`); await p.waitForTimeout(400) } }
await espera('workbox-precache', 100)
// Las fotos de su rutina y el atleta en 3D quedan guardados sin haberlos abierto
await espera('maniqui-', 10); await espera('fotos-', 230)
await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.goto('http://localhost:4199/entreno'); await p.locator('.nav').waitFor(); await p.getByRole('heading').first().waitFor()
// Y sin cobertura se entrena viendo la máquina
await p.getByRole('link', { name: 'Hoy', exact: true }).click(); await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.locator('.con-vivo .vivo[data-listo]').waitFor({ timeout: 40000 })
assert.deepEqual(err, []); console.log('bien  compilación publicada: cabeceras, instalable y sin conexión'); await b.close(); s.close(); process.exit()
