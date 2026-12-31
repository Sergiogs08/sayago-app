import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
export { assert }
const { chromium } = createRequire('/')('playwright')
export const URL_ = process.env.URL_APP ?? 'http://localhost:5173/', FOTOS = process.env.FOTOS
export const TAMANOS = [[360, 740], [390, 844], [1440, 900]].filter(([w]) => !process.env.ANCHO || process.env.ANCHO === String(w))
let nav
/** Sin transiciones: aquí se prueba qué hace cada cosa; cómo se mueve lo prueba movimiento.mjs. Abre la app en cada tamaño, falla con cualquier error o aviso de consola */
export async function enCada(nombre, prueba, { tres = true, tamanos = TAMANOS } = {}) {
  nav ??= await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let mal = 0
  await Promise.all(tamanos.map(async ([w, h]) => {
    const ctx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, reducedMotion: 'reduce', locale: 'es-ES', timezoneId: 'Europe/Madrid', deviceScaleFactor: FOTOS ? 2 : 1 }), p = await ctx.newPage(), errores = []
    p.setDefaultTimeout(tres ? 45000 : 12000)
    if (!tres) await ctx.addInitScript(() => localStorage.setItem('sayago-preferencias', JSON.stringify({ tres: 'no', ...JSON.parse(localStorage.getItem('sayago-preferencias') ?? '{}') })))
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|\[vite\]/.test(m.text())) errores.push(m.text().slice(0, 400)) })
    p.on('pageerror', (e) => errores.push(e.message))
    const foto = async (n) => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}-${w}.png` }) }
    const escena = async (s) => { if (tres) await p.waitForFunction((q) => document.querySelector('.mundo')?.dataset.seccion === q, s) }
    try {
      await prueba({ p, ctx, w, h, foto, escena, movil: w < 900 })
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'hay desbordamiento horizontal')
      assert.deepEqual(errores, [], 'errores de consola')
      console.log(`bien  ${nombre} ${w}`)
    } catch (e) { mal++; console.log(`MAL   ${nombre} ${w}: ${String(e.message).slice(0, 700)}\n${errores.join('\n')}`); await p.screenshot({ path: `${process.env.FOTOS ?? '/tmp'}/fallo-${nombre}-${w}.png` }).catch(() => {}) }
    await ctx.close()
  }))
  if (mal) process.exitCode = 1
}
/** Un caso en «Decidir»: la caja, el botón que aprueba y cómo dejarlo listo. Lo que obliga a leer se marca; lo que pide respuesta se contesta. */
export const decidir = (una) => { const de = una.locator('.decide'), caja = de.locator('textarea[aria-label^="Tu respuesta"]'), aprueba = de.locator('.decide-pie .principal'); return { de, caja, aprueba,
  listo: async () => { await caja.waitFor(); await una.page().waitForFunction(() => { const t = document.querySelector('.decide textarea[aria-label^="Tu respuesta"]'); return t && !t.disabled }) },
  frena: () => de.locator('.decide-freno').count(),
  /** devuelve si hubo que escribir a mano */ atiende: async (texto) => { let mano = false; if (await de.locator('.decide-freno').count()) await de.locator('.decide-freno .marcar').click(); if (!(await caja.inputValue()).trim()) { mano = true; await caja.fill(texto) } else if (await de.locator('.decide-pide .marcar').count()) await de.locator('.decide-pide .marcar').click(); return mano } } }
/** Un filtro del Radar: los de cada día son botones y el resto está en «Más filtros» */
export const filtra = async (p, n) => { const b = p.locator('.centro-filtros').getByRole('button', { name: new RegExp(n + '$') }); if (await b.count()) return b.click(); const s = p.getByLabel('Más filtros'), v = await s.locator('option').evaluateAll((os, q) => os.find((o) => o.textContent.startsWith(q))?.value, n); assert.ok(v, 'no está el filtro ' + n); await s.selectOption(v) }
export const hayFiltro = async (p, n) => await p.locator('.centro-filtros').getByRole('button', { name: new RegExp(n) }).count() + await p.locator('.mas-filtros option').filter({ hasText: n }).count() > 0
export const fin = async () => { await nav?.close() }
