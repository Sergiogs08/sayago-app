/* Quien tiene la app instalada recibe lo que se publica: al volver a ella sale el aviso, «Actualizar» carga lo nuevo y lo apuntado sigue. Uso: npm run build:pruebas && node tests/e2e/version.mjs */
import { createServer } from 'node:http'; import { existsSync, readFileSync, statSync } from 'node:fs'; import { extname } from 'node:path'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' }
let v = 1, pedidos = 0
const s = createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname; let f = 'dist-pruebas' + decodeURI(u); if (!existsSync(f) || statSync(f).isDirectory()) f = 'dist-pruebas/index.html'; let b = readFileSync(f); if (u === '/sw.js') { pedidos++; b = String(b).replace(/(url:"index\.html",revision:")[^"]*/, `$1v${v}`) + `\n// v${v}` } if (f.endsWith('index.html')) b = String(b).replace('<html', `<html data-v="${v}"`).replace(/(name="version" content=")[^"]*/, `$1v${v}`); r.writeHead(200, { 'Content-Type': T[extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(b) }).listen(4197)
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', reducedMotion: 'reduce' }), p = await c.newPage(), err = []; p.setDefaultTimeout(20000); p.on('pageerror', (e) => err.push(e.message))
await p.addInitScript(() => { localStorage.setItem('sayago-preferencias', JSON.stringify({ tres: 'no' })); const real = Date.now.bind(Date); window.salto = 0; Date.now = () => real() + window.salto; let oculto = false; Object.defineProperty(document, 'hidden', { get: () => oculto }); window.sale = () => { oculto = true; document.dispatchEvent(new Event('visibilitychange')) }; window.vuelve = (min) => { window.salto += min * 6e4; oculto = false; document.dispatchEvent(new Event('visibilitychange')) } })
const version = () => p.evaluate(() => document.documentElement.dataset.v), aviso = p.getByText('Hay una versión nueva de SAYAGO.')
const acaba = async () => { await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.locator('.marcha').waitFor(); await p.getByRole('button', { name: 'Guardar con RIR 1' }).click(); await p.waitForTimeout(600); await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('button', { name: /^(Terminar|Acabar|Guardar)/ }).last().click(); await p.waitForFunction(() => !localStorage.getItem('sayago-entreno-abierto')) }
try {
  await p.goto('http://localhost:4197/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); await p.locator('.nav').waitFor(); assert.equal(await version(), '1')
  await p.goto('http://localhost:4197/mensajes'); await p.getByRole('textbox').first().fill('Antes de actualizar'); await p.getByRole('button', { name: 'Enviar' }).click(); await p.getByText('Antes de actualizar').waitFor()
  // volver sin que haya nada nuevo no molesta, y volver enseguida ni siquiera pregunta
  await p.waitForTimeout(3500); let n = pedidos; // el navegador ya ha hecho su comprobación al abrir
  await p.evaluate(() => { sale(); vuelve(1) }); await p.waitForTimeout(700); assert.equal(pedidos, n, 'pregunta demasiado'); await p.evaluate(() => { sale(); vuelve(10) }); await p.waitForTimeout(2500); assert.equal(pedidos, n + 1); assert.equal(await aviso.count(), 0)
  // se publica: con la app abierta en segundo plano no recarga sola; al volver, avisa
  v = 2; await p.evaluate(() => sale()); await p.waitForTimeout(300); await p.evaluate(() => vuelve(10)); await aviso.waitFor(); assert.equal(await version(), '1', 'se ha recargado sola')
  if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/version.png' })
  await p.getByRole('button', { name: 'Actualizar', exact: true }).click(); await p.waitForFunction(() => document.documentElement.dataset.v === '2'); await p.getByText('Antes de actualizar').waitFor(); await p.waitForTimeout(2500); assert.equal(await aviso.count(), 0, 'sigue avisando'); assert.equal(await version(), '2')
  // con un entreno en marcha espera a que acabe
  await p.getByRole('link', { name: 'Hoy', exact: true }).click(); await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.locator('.nav').waitFor({ state: 'detached' }); v = 3; await p.evaluate(() => { sale(); vuelve(10) }); await p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting); await p.waitForTimeout(2200); assert.equal(await aviso.count(), 0, 'avisa a mitad de un entreno')
  await p.goBack(); await p.locator('.nav').waitFor(); await aviso.waitFor()
  // sin hacer caso al aviso: al volver a abrir entra sola, una vez, y no se queda recargando
  // con el entreno sin terminar, ni cerrando y abriendo la app entra sola
  assert.equal(await version(), '2'); await p.reload(); await p.locator('.nav').waitFor(); await p.waitForTimeout(4000); assert.equal(await version(), '2', 'se actualiza con un entreno abierto')
  // ni al volver tras una hora fuera
  await p.evaluate(() => { sale(); vuelve(60) }); await p.waitForTimeout(3000); assert.equal(await version(), '2', 'se actualiza al volver con un entreno abierto')
  await acaba(); await p.reload(); await p.waitForFunction(() => document.documentElement.dataset.v === '3'); await p.locator('.nav').waitFor(); let cargas = 0; p.on('load', () => cargas++); await p.waitForTimeout(8000); assert.equal(cargas, 0, 'se queda recargando'); assert.equal(await aviso.count(), 0)
  // sin nada abierto, al volver tras un rato largo entra sola; escribiendo un mensaje, no
  await p.goto('http://localhost:4197/mensajes'); await p.getByRole('textbox').first().click(); await p.keyboard.type('A medias'); v = 5; await p.evaluate(() => { sale(); vuelve(60) }); await p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting); await p.evaluate(() => { sale(); vuelve(60) }); await p.waitForTimeout(2500); assert.equal(await version(), '3', 'recarga con un mensaje a medias')
  await p.getByRole('textbox').first().fill(''); await p.evaluate(() => { document.activeElement.blur(); sale(); vuelve(60) }); await p.waitForFunction(() => document.documentElement.dataset.v === '5')
  // volver atrás es publicar lo de antes: llega igual
  await p.locator('.nav').waitFor(); v = 3; await p.waitForTimeout(1500); await p.evaluate(() => { sale(); vuelve(60) }); await p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting || document.documentElement.dataset.v === '3'); await p.evaluate(() => { sale(); vuelve(60) }); await p.waitForFunction(() => document.documentElement.dataset.v === '3')
  // y desde Ajustes se pide en el momento
  await p.goto('http://localhost:4197/ajustes'); await p.getByRole('button', { name: 'Ayuda', exact: true }).or(p.getByRole('radio', { name: 'Ayuda' })).or(p.getByText('Ayuda', { exact: true })).first().click(); const busca = p.getByRole('button', { name: 'Buscar versión nueva' }); await busca.click(); await p.getByText('Ya tienes la última versión.').waitFor()
  if (process.env.FOTOS) { await busca.scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.FOTOS + '/version-ajustes.png' }) }
  v = 6; await busca.click(); await p.waitForFunction(() => document.documentElement.dataset.v === '6')
  assert.deepEqual(err, []); console.log('bien  las actualizaciones llegan a quien ya la tiene instalada')
} catch (e) { process.exitCode = 1; console.log('MAL   ' + String(e.stack).slice(0, 700)) }
await b.close(); s.close(); process.exit()
