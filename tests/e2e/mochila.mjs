/* Lo que se guarda para entrenar sin cobertura: si la señal se corta a medias, al volver se termina; una página de error no se guarda como si fuera una foto.
   Contra un compilado con service worker. Uso: URL_APP=... node tests/e2e/mochila.mjs */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:5181/', b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage()
const foto = readFileSync('public/foto/2/espalda-2-480.avif'); let corta = true, veces = 0, html = ''
await c.route(/\/foto\/2\//, (r) => { const u = new URL(r.request().url()).pathname; if (corta) { veces++; return r.abort() } html ||= u; return u === html ? r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }) : r.fulfill({ status: 200, contentType: 'image/avif', body: foto }) })
await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor()
const hay = (n) => p.evaluate(async (q) => (await (await caches.open(q)).keys()).map((r) => new URL(r.url).pathname), n)
for (let i = 0; i < 60 && veces < 6; i++) await p.waitForTimeout(250); await p.waitForTimeout(500)
assert.ok(veces >= 6, 'intenta guardar las fotos de la semana'); assert.equal((await hay('foto-2')).length, 0)
corta = false; await p.evaluate(() => dispatchEvent(new Event('online')))
let xs = []; for (let i = 0; i < 60 && xs.length < 5; i++) { await p.waitForTimeout(250); xs = await hay('foto-2') }
assert.ok(xs.length >= 5, 'al volver la señal sigue: ' + xs.length); assert.ok(html && !xs.includes(html), 'guarda una página como si fuera una foto')
assert.ok((await p.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('fotos-')))).length, 'las fotos de los ejercicios también')
let fs = []; for (let i = 0; i < 240 && fs.length < 90; i++) { await p.waitForTimeout(250); fs = await hay('figura-12') } assert.equal(fs.length, 90, 'los 30 ángulos del cuerpo quedan guardados')
await b.close(); console.log(`bien  ${xs.length} fotos de la semana guardadas tras un corte`)
