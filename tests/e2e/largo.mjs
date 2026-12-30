/* La app abierta mucho tiempo: cientos de cambios de pantalla, ventanas que se abren y se cierran e idas a segundo plano. Al final responde igual y no ha ido acumulando memoria, nodos ni escuchas.
   Uso: URL_APP=… node tests/e2e/largo.mjs [vueltas] */
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:5180/', N = +(process.argv[2] ?? 30), b = await chromium.launch({ args: ['--disable-3d-apis'] })
const RUTAS = { atleta: ['/entreno', '/dieta', '/progreso', '/progreso/peso', '/arena', '/mensajes', '/ajustes', '/hoy'], preparador: ['/clientes', '/equipo/a01', '/equipo/a01/dieta', '/equipo/a01/progreso', '/planificar', '/mensajes', '/negocio', '/equipo'] }
await Promise.all(Object.entries(RUTAS).map(async ([rol, rutas]) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES' }), p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); const t = await c.newCDPSession(p); await t.send('Performance.enable')
  await p.goto(U); await p.getByText('Entrar como ' + rol).click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(800)
  const mide = async () => { await p.waitForTimeout(700); for (let i = 0; i < 3; i++) await t.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await t.send('Performance.getMetrics')).metrics.map((q) => [q.name, q.value])); return { mb: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodos: m.Nodes, escuchas: m.JSEventListeners } }
  const vuelta = async () => { for (const r of rutas) { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(120) }
    if (rol === 'atleta') { await p.getByRole('button', { name: /^Anotar: peso/ }).click(); await p.locator('dialog[open]').waitFor(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' }) }
    // ir a segundo plano y volver, como al contestar una llamada
    await p.evaluate(() => { for (const v of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) } }) }
  for (let i = 0; i < 5; i++) await vuelta(); const a = await mide(); for (let i = 0; i < N; i++) await vuelta(); const z = await mide()
  console.log(`      ${rol}: ${JSON.stringify(a)} → ${JSON.stringify(z)} tras ${N * rutas.length} pantallas más`)
  assert.ok(z.mb < a.mb * 1.5 + 5, `${rol}: la memoria crece`); assert.ok(z.nodos < a.nodos * 1.6 + 500, `${rol}: se acumulan nodos`); assert.ok(z.escuchas < a.escuchas * 1.5 + 60, `${rol}: se acumulan escuchas`)
  const t0 = Date.now(); await p.locator('.nav').getByRole('link').nth(1).click(); await p.waitForFunction(() => !document.querySelector('[data-sale]') && document.querySelector('.hoja h1, .hoja h2')); console.log(`bien  ${rol}: el enlace responde en ${Date.now() - t0} ms`); assert.deepEqual(err, []); await c.close()
}))
await b.close()
