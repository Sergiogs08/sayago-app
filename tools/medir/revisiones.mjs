/* Pulsaciones, texto y recorrido para responder las 30 revisiones de un equipo inventado. MODO=antes (ficha a ficha) o ahora (seguidas); ANCHO y URL_APP como en las pruebas.
   No mide a una persona: cuenta lo que la pantalla le obliga a pulsar, leer y desplazar. */
import { createRequire } from 'node:module'
import { siembra } from '../../tests/e2e/equipo30.mjs'
const { chromium } = createRequire('/')('playwright'), MODO = process.env.MODO, U = process.env.URL_APP, W = +process.env.ANCHO, H = W < 900 ? 844 : 900
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce', locale: 'es-ES', timezoneId: 'Europe/Madrid' })).newPage(); p.setDefaultTimeout(12000)
await p.goto(U); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor(); await siembra(p)
let toques = 0, vistas = 1, scroll = 0, palabras = 0, caja = 0; const t0 = Date.now()
/** Cuánto hay que desplazar para que se vea lo que se va a pulsar, y pulsarlo */
const da = async (l) => { const r = await l.evaluate((e) => { let s = 0, n = e.parentElement; const y = e.getBoundingClientRect(); if (y.bottom > innerHeight - (innerWidth < 900 ? 70 : 0) || y.top < 0) s = Math.abs(y.top - innerHeight / 2); return s }); scroll += r; toques++; await l.click() }
const lee = async (sel) => { palabras += await p.locator(sel).evaluateAll((es) => es.map((e) => e.innerText).join(' ').split(/\s+/).filter((w) => /\p{L}|\d/u.test(w)).length); caja += await p.locator('main, .hoja').first().evaluate((e) => Math.max(e.scrollHeight, document.documentElement.scrollHeight) / innerHeight) }
const quedan = () => p.locator('.pendientes li').count()
let hechas = 0
if (MODO === 'antes') {
  await da(p.locator('.centro-filtros button').filter({ hasText: 'Revisiones' })); await da(p.locator('.pendientes a').first()); await p.waitForTimeout(400); if (!p.url().includes('/revision/')) await da(p.locator('.panel-hacer .principal')); vistas++
  for (;;) {
    await p.locator('.rev-responde textarea').waitFor(); await p.locator('.rev-responde textarea:not([disabled])').waitFor(); await lee('.rev'); await da(p.getByRole('button', { name: 'Escribirla con sus datos' })); await da(p.getByRole('button', { name: 'Responder revisión' })); hechas++
    const s = p.locator('.rev-responde a.principal'); await s.waitFor(); if (!/^Siguiente/.test(await s.innerText())) break; const u = p.url(); await da(s); vistas++; await p.waitForFunction((q) => location.href !== q, u)
  }
} else {
  await da(p.locator('.centro-revisa')); vistas++
  for (;;) {
    const c = p.locator('.tanda-una'); await c.locator('.rev-responde textarea:not([disabled])').waitFor(); const n = await c.locator('h2').first().innerText(); await lee('.tanda-una')
    // donde el borrador no viene escrito, hay que pedirlo o escribirlo: aquí se cuenta el toque de pedirlo, igual que antes
    if (!await c.locator('.rev-responde textarea').inputValue()) await da(c.getByRole('button', { name: 'Escribirla con sus datos' }))
    await da(c.getByRole('button', { name: 'Enviar y siguiente' })); hechas++; vistas++
    await p.waitForFunction((q) => { const h = document.querySelector('.tanda-una h2'); return !h || h.innerText !== q }, n); if (!await p.locator('.tanda-una').count()) break
  }
}
const seg = (Date.now() - t0) / 1000
await p.goto(U + 'equipo'); await p.locator('.pendientes a').first().waitFor().catch(() => {}); const rest = await p.locator('.centro-filtros button').filter({ hasText: 'Revisiones' }).count()
console.log(JSON.stringify({ MODO, W, hechas, revisionesRestantes: rest, toques, vistas, scrollPorCliente: Math.round(scroll / hechas), palabrasPorCliente: Math.round(palabras / hechas), segMaquina: +seg.toFixed(1) })); await b.close()
