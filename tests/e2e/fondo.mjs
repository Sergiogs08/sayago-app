/* Navegar con la app en segundo plano o tapada: ahí el navegador no hace avanzar las animaciones, y una pantalla que espera al final de la suya para irse se queda encima de la nueva.
   Se simula parando el reloj de las animaciones. Uso: URL_APP=… node tests/e2e/fondo.mjs */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const PARA = () => { const de = Element.prototype.animate; Element.prototype.animate = function (...a) { const an = de.apply(this, a); if (window.__fondo) an.pause(); return an } }
/** Lo que se ve de verdad en el centro de la pantalla: qué hoja está encima y si queda alguna de despedida */
const mira = async (p) => { await p.waitForFunction(() => !document.querySelector('[data-sale]'), null, { timeout: 5000 }).catch(() => {}); return p.evaluate(() => { const h = [...document.querySelectorAll('.hoja, .marcha')].filter((e) => { const c = e.getBoundingClientRect(); return c.left < innerWidth / 2 && c.right > innerWidth / 2 && c.top < innerHeight / 2 && c.bottom > innerHeight / 2 }); return { ve: h.map((e) => e.getAttribute('aria-label')), quedan: document.querySelectorAll('[data-sale]').length } }) }
await enCada('atleta', async ({ p, foto }) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.addInitScript(PARA); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(1200)
  await p.evaluate(() => { window.__fondo = true })
  for (const [n, t] of [['Entreno', 'Entreno'], ['Nutrición', 'Dieta'], ['Progreso', 'Progreso'], ['Hoy', 'Hoy']]) { await p.locator('.nav').getByRole('link', { name: n, exact: true }).click(); await p.waitForTimeout(1500); const q = await mira(p); assert.equal(q.quedan, 0, `${n}: la pantalla anterior sigue encima (${q.ve})`); assert.equal(q.ve.length, 1, `${n}: se ve ${q.ve}`) }
  await foto('fondo-hoy')
  // una ventana que se cierra tampoco se queda
  await p.getByRole('button', { name: /^Anotar: peso/ }).click(); await p.locator('dialog[open]').waitFor(); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 5000 }).catch(() => {}); assert.equal(await p.locator('dialog').count(), 0, 'la ventana cerrada sigue en pantalla')
  // y al volver, todo sigue animado y navegable
  await p.evaluate(() => { window.__fondo = false }); await p.locator('.nav').getByRole('link', { name: 'Arena', exact: true }).click(); await p.waitForTimeout(1500); assert.equal((await mira(p)).quedan, 0)
})
await enCada('preparador', async ({ p }) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.addInitScript(PARA); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como preparador' }).click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(1200); await p.evaluate(() => { window.__fondo = true })
  for (const n of ['Clientes', 'Planificar', 'Mensajes', 'Negocio', 'Radar']) { await p.locator('.nav').getByRole('link', { name: n }).click(); await p.waitForTimeout(1500); const q = await mira(p); assert.equal(q.quedan, 0, `${n}: la pantalla anterior sigue encima (${q.ve})`) }
})
await fin()
