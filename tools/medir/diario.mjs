/* Lo que cuesta a un asesorado lo de cada día: pulsaciones, teclas y píxeles de desplazamiento, desde que la app está abierta en Hoy.
   Los segundos son los de la máquina (la app, sin nadie leyendo ni pensando): NO son lo que tarda una persona.
   Uso: node tools/medir/diario.mjs <url> antes|ahora [ancho] */
import { createRequire } from 'node:module'
const { chromium } = createRequire('/')('playwright'), [, , U, V, W = 390] = process.argv, b = await chromium.launch({ args: ['--disable-3d-apis'] }), ahora = V === 'ahora'
async function haz(nombre, f, dia = '2027-01-03T10:00:00+01:00') {
  const c = await b.newContext({ viewport: { width: +W, height: +W < 900 ? 844 : 900 }, hasTouch: +W < 900, serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'Europe/Madrid', locale: 'es-ES' }), p = await c.newPage(); p.setDefaultTimeout(6000)
  await p.clock.install({ time: new Date(dia) }); await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(900)
  const n = { toques: 0, teclas: 0, px: 0 }, va = async (l) => { await l.waitFor(); n.px += await l.evaluate((e) => { const r = e.getBoundingClientRect(), t = 60, z = innerHeight - (document.querySelector('.nav')?.getBoundingClientRect().top > innerHeight / 2 && !e.closest('dialog') ? 74 : 0), d = r.bottom > z ? r.bottom - z : r.top < t ? r.top - t : 0; if (d) (e.closest('.cuerpo-hoja, dialog, .marcha') ?? document.scrollingElement).scrollBy(0, d); return Math.abs(Math.round(d)) }) }
  const toca = async (l) => { l = l.first(); await va(l); await l.click(); n.toques++ }, teclea = async (l, t) => { await l.first().fill(t); n.teclas += t.length }
  const t0 = Date.now(); try { await f(p, toca, teclea, va); console.log(`${nombre} | ${n.toques} | ${n.teclas} | ${n.px} | ${((Date.now() - t0) / 1000).toFixed(1)} s de máquina`) } catch (e) { console.log(`${nombre} | NO MEDIDO: ${e.message.split('\n')[0]}`) } await c.close()
}
const B = (p, n) => p.getByRole('button', { name: n })
console.log(`${V}, a ${W} px\ntarea | pulsaciones | teclas | desplazamiento | máquina`)
await haz('Empezar el entreno', async (p, toca) => { await toca(B(p, /^Empezar/)); await p.locator('.marcha').waitFor() })
await haz('Guardar una serie como la última', async (p, toca) => { await B(p, /^Empezar/).first().click(); await p.locator('.marcha').waitFor(); await p.waitForTimeout(600); await toca(p.locator('.guarda-rir button').nth(1)); await p.getByText(/^Guardada|Serie 2 de/).first().waitFor() })
await haz('Ver la próxima comida, con cantidades', async (p, toca, _t, va) => { await toca(p.locator('.nav').getByRole('link', { name: /Nutrición/ })); await va(p.locator('main').getByText(/^\d+ g$/).first()) })
await haz('Marcar una comida', async (p, toca) => { await toca(ahora ? B(p, /comida hecha$/) : B(p, 'Comida hecha')) })
// abre la hoja, toca el campo si no está ya listo para escribir, escribe y la cierra como la app pida
const hoja = async (p, toca, teclea, abre, v) => { await toca(abre); const d = p.locator('dialog[open]').first(), i = d.locator('input').first(); await i.waitFor(); await p.waitForTimeout(250); if (!await i.evaluate((e) => e === document.activeElement)) await toca(i); await teclea(i, v); await i.press("Tab"); const g = d.getByRole('button', { name: /^(Guardar|Listo)/ }); if (await g.count() && await g.first().isEnabled()) await toca(g); await p.waitForTimeout(400); if (await d.count()) await toca(d.getByRole('button', { name: 'Cerrar' })); await d.waitFor({ state: 'detached' }) }
await haz('Anotar el peso', (p, toca, teclea) => hoja(p, toca, teclea, ahora ? B(p, 'Anotar: peso') : B(p, /^Peso/), '80,7'))
await haz('Peso, sueño, agua y pasos', async (p, toca, teclea) => { for (const [n, a, v] of [['peso', /^Peso/, '80,7'], ['sueño', /dormido/, '7,5'], ['pasos', /^Pasos/, '9000']]) await hoja(p, toca, teclea, ahora ? B(p, 'Anotar: ' + n) : B(p, a), v); await toca(B(p, ahora ? /^Beber 250/ : /^Agua/)) })
await haz('Enviar la revisión semanal, con un comentario', async (p, toca, teclea, va) => { await toca(p.locator('main').getByRole('link', { name: ahora ? /^Envía tu revisión/ : /^Enviar la revisión/ })); await p.locator('.escala').first().waitFor(); await p.waitForTimeout(400); for (const g of await p.locator('.escala').all()) if (!await g.locator('[aria-pressed=true]').count()) await toca(g.getByRole('button').nth(3)); const t = p.getByLabel('Cómo ha ido la semana'); await toca(t); await teclea(t, 'Bien, con sueño el jueves.'); await toca(B(p, 'Enviar revisión')); await p.getByText('Esperando respuesta').waitFor() })
await b.close()
