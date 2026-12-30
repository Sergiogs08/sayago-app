/* Una pantalla que falla no se lleva la app: se rompe a propósito y se comprueba que se puede seguir, que lo guardado está y que se recupera.
   Uso: npm run build:pruebas && node tests/e2e/caida.mjs */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), PUERTO = 5391, U = `http://localhost:${PUERTO}/`
const v = spawn('npx', ['vite', 'preview', '--port', String(PUERTO), '--strictPort', '--outDir', 'dist-pruebas', '--bypass-lock'], { detached: true, stdio: 'ignore' })
for (let i = 0; i < 60; i++) { if (await fetch(U).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)) }
const nav = await chromium.launch(), abre = async () => { const c = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(15000); await p.goto(U); return p }
const ir = (p, n) => p.locator('.nav').getByRole('link', { name: n }).click()
try {
  // 1. Error al pintar: la barra sigue, otra pantalla funciona y al volver se recupera
  const p = await abre(); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.nav').waitFor()
  await p.goto(U + 'mensajes'); await p.locator('.nav').waitFor(); await p.getByRole('textbox').first().fill('Antes de la caída'); await p.getByRole('button', { name: 'Enviar' }).click(); await p.getByText('Antes de la caída').waitFor()
  await p.evaluate(() => { const m = Map.prototype.get; window.__arregla = () => { Map.prototype.get = m }; Map.prototype.get = function (k) { if (typeof k === 'string' && /^(press|remo|jalon|sentadilla|elevacion)/.test(k)) throw Error('rota a propósito'); return m.call(this, k) } })
  await ir(p, 'Entreno'); await p.getByRole('heading', { name: 'Esta pantalla ha fallado' }).waitFor(); await p.getByText('rota a propósito').waitFor(); assert.ok(await p.locator('.nav').isVisible(), 'la barra sigue')
  await p.evaluate(() => window.__arregla()); await p.getByRole('button', { name: 'Probar otra vez' }).click(); await p.getByRole('heading', { name: 'Esta pantalla ha fallado' }).waitFor({ state: 'detached' }); await p.getByText('Las semanas del bloque').waitFor()
  await p.goto(U + 'mensajes'); await p.getByText('Antes de la caída').waitFor(); console.log('bien  un error al pintar se queda en su pantalla y no pierde nada')
  // 2. Trozo de código que ya no existe tras publicar: pide recargar y se arregla
  const q = await abre(); await q.route(/assets\/Rutas-.*\.js/, (r) => r.abort()); await q.getByRole('button', { name: 'Entrar como preparador' }).click(); await q.getByRole('heading', { name: 'Hay una versión nueva' }).waitFor()
  await q.unroute(/assets\/Rutas-.*\.js/); await q.getByRole('button', { name: 'Volver a cargar' }).click(); await q.locator('.pendientes').waitFor(); console.log('bien  una versión vieja se recupera recargando')
  // 3. La hoja de estilos o el programa faltan un momento mientras se publica: se vuelven a pedir solos
  const c3 = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', serviceWorkers: 'block', reducedMotion: 'reduce' }), h = await c3.newPage(); h.setDefaultTimeout(15000); let css = 0, js = 0
  await h.route(/assets\/index-.*\.css/, (r) => css++ < 2 ? r.fulfill({ status: 404, contentType: 'text/plain', body: 'no' }) : r.continue()); await h.route(/assets\/index-.*\.js/, (r) => js++ < 1 ? r.fulfill({ status: 404, contentType: 'text/plain', body: 'no' }) : r.continue())
  await h.goto(U).catch(() => {}); await h.getByRole('button', { name: 'Entrar como atleta' }).waitFor(); await h.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--tinta').trim() !== ''); assert.ok(css >= 3 && js >= 2, `peticiones ${css} ${js}`); console.log('bien  si falta la hoja de estilos o el programa al publicar, se recupera sin tocar nada')
} catch (e) { process.exitCode = 1; console.log('MAL   ' + String(e.stack).slice(0, 900)) }
await nav.close(); try { process.kill(-v.pid) } catch { /* ya cerrado */ }
process.exit()
