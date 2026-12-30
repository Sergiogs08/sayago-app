/* SAYAGO Arena recorrida entera: las trece salas, lo que se elige y se queda guardado, y lo que concede el preparador */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ir = (p, q) => p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, q)
const SALAS = [['legacy', 'Tu carrera'], ['forge', 'Medallas'], ['expeditions', 'El paso del norte'], ['boss', 'Óxido'], ['contracts', 'Retos semanales'], ['mastery', 'Habilidades'], ['hall', 'Museo'], ['signature', 'De tu preparador'], ['ghost', 'Supera tu marca'], ['time', 'Tu historia'], ['evolution', 'La sala de hierro'], ['collections', 'Colecciones secretas'], ['story', 'Tu relato'], ['explorar', 'Explorar Arena']]
const SOLO = process.env.SOLO
/** Entra y va a Arena desde el menú */
const entra = async (p) => { await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.getByRole('link', { name: 'Arena', exact: true }).first().click(); await p.locator('.ar-portada').waitFor() }
/** Lo mínimo de cada pantalla: nada cortado, nada que no se pueda tocar con el pulgar y nada que huela a competir */
async function revisa(p, sala) {
  const m = await p.evaluate(() => {
    const W = innerWidth, corta = [], chicos = []
    for (const e of document.querySelectorAll('.hoja .cuerpo-hoja :is(h1,h2,b,p,span,button,a,td)')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.oculto,.escenario,.mapa,.estante' /* se desliza a lo ancho */)) continue; if (r.right > W + 1 || r.left < -1) corta.push(e.textContent.slice(0, 40)) }
    for (const e of document.querySelectorAll('.hoja .cuerpo-hoja :is(button,a)')) { const r = e.getBoundingClientRect(); if (r.width && r.height < 40 && !e.closest('p') && !e.classList.contains('en-linea')) chicos.push(`${e.textContent.slice(0, 30)} ${Math.round(r.height)}`) }
    return { corta, chicos, texto: document.querySelector('.hoja').innerText }
  })
  assert.deepEqual(m.corta, [], sala + ': se sale de la pantalla'); assert.deepEqual(m.chicos, [], sala + ': objetivos pequeños')
  for (const mal of [/.*(ranking|percentil|rival\b(?! eres tú)|\bliga\b|% de (los )?(usuarios|atletas)).*/i, /.*(undefined|\bNaN\b|\[object).*/]) assert.equal(mal.exec(m.texto)?.[0], undefined, sala + ': texto impropio')
}
if (!SOLO || SOLO === 'salas') await enCada('arena-salas', async ({ p, foto }) => {
  await entra(p); await p.getByText('te ha dedicado una medalla').waitFor(); await revisa(p, 'inicio'); await foto('arena')
  // La portada enseña un reto, una medalla y un logro; las trece salas están en Explorar, con nombres en español
  assert.ok(await p.locator('.cuerpo-hoja a').count() <= 9, 'portada cargada'); for (const h of ['Tu reto', 'Tu próxima medalla', 'Tu vitrina']) await p.getByRole('heading', { name: h }).waitFor()
  await p.getByRole('link', { name: 'Explorar Arena' }).click(); await p.locator('.ar-salas li').first().waitFor(); assert.equal(await p.locator('.ar-salas li').count(), 13); assert.doesNotMatch(await p.locator('.hoja').innerText(), /forge|boss|mastery|contracts|hall of fame|en construcción/i)
  for (const [q, h] of SALAS) { await ir(p, '/arena/' + q); await p.getByRole('heading', { level: 1, name: h }).waitFor(); if (['boss', 'hall', 'evolution'].includes(q)) await p.locator('.escenario[data-e="ya"]').waitFor({ timeout: 45000 }); await p.waitForTimeout(250); await revisa(p, q); await foto('arena-' + q) }
  await ir(p, '/arena/no-existe'); await p.waitForFunction(() => location.pathname === '/arena')
})
if (!SOLO || SOLO === 'usa') await enCada('arena-usa', async ({ p, foto }) => {
  await entra(p)
  // La medalla del preparador se abre desde la portada, y al volver ya no se anuncia como nueva
  await p.getByRole('link', { name: /te ha dedicado una medalla/ }).click(); const dlg = p.getByRole('dialog'); await dlg.getByText('Has sostenido el plan entero').waitFor(); await dlg.getByRole('button', { name: 'Ver el dorso' }).click(); await p.waitForTimeout(300); await foto('dedicada'); await dlg.getByRole('button', { name: 'Cerrar' }).click(); await ir(p, '/arena'); await p.locator('.ar-portada').waitFor(); assert.equal(await p.getByText('te ha dedicado una medalla').count(), 0)
  // Lo elegido se queda, y lo que no se ha ganado no se puede poner
  await ir(p, '/arena/legacy'); await p.getByRole('button', { name: 'Mano firme' }).click(); await p.getByRole('button', { name: 'Eslabones' }).click(); await p.getByRole('button', { name: 'Brasa' }).click(); await p.locator('.tarjeta-carrera[data-marco="eslabon"][data-fondo="brasa"]').waitFor(); assert.ok(await p.getByRole('button', { name: /^Legado/ }).isDisabled()); await foto('legacy-puesto')
  await p.getByRole('button', { name: 'Elegir', exact: true }).click(); await dlg.locator('.forja button[aria-pressed="false"]').first().click(); assert.equal(await dlg.locator('.forja button[aria-pressed="true"]').count(), 3); await dlg.getByRole('button', { name: 'Cerrar' }).click()
  await p.reload(); await p.getByText('Entrar como atleta').click().catch(() => {}); await ir(p, '/arena'); await p.locator('.tarjeta-carrera[data-marco="eslabon"]').getByText('Mano firme').waitFor()
  // Una lección: fallar no cuesta nada y acertar enciende su nodo
  await ir(p, '/arena/mastery'); await p.getByRole('button', { name: 'Conocimientos' }).click(); const antes = await p.locator('.constelacion .nodo.ya').count(); await p.locator('.lista .fila-boton', { hasText: 'Un minuto' }).first().click(); let fallos = 0; for (const b of await dlg.locator('.opcion').all()) { await b.click(); if (await dlg.getByRole('button', { name: 'Hecho' }).count()) break; fallos++; await dlg.getByText('No es esa').waitFor() } assert.ok(fallos < 4); await foto('leccion'); await dlg.getByRole('button', { name: 'Hecho' }).click(); await p.waitForFunction((n) => document.querySelectorAll('.lista .fila-boton').length && [...document.querySelectorAll('.lista .fila-boton')].filter((e) => /Aprendida/.test(e.textContent)).length === n, 5); assert.ok(await p.locator('.constelacion .nodo.ya').count() >= antes)
  // Fantasma: cambiar de ejercicio y de día
  await ir(p, '/arena/ghost'); await p.getByRole('button', { name: 'Tu primer día' }).click(); assert.ok(await p.locator('.condiciones li').count() >= 4); await p.locator('.heroe .boton').click(); await dlg.locator('.fila-boton').nth(3).click(); await p.waitForFunction(() => /\/arena\/ghost\/.+/.test(location.pathname)); await p.locator('.versus').waitFor()
  // Tiempo: moverse cambia la fecha; el teclado también vale
  await ir(p, '/arena/time'); const f = () => p.locator('.fecha-tm').innerText(), f0 = await f(); await p.getByRole('button', { name: 'Hito siguiente' }).click(); assert.notEqual(await f(), f0); await p.getByRole('slider').focus(); await p.keyboard.press('Home'); assert.match(await f(), /octubre/); await p.getByText('Quién eras').waitFor()
  // Medalla en grande y expediciones de antes
  await ir(p, '/arena/forge'); await p.getByRole('button', { name: 'Conseguidas' }).click(); assert.equal(await p.locator('.familia button:not([data-ya])').count(), 0); await p.locator('.familia button').first().click(); await dlg.locator('canvas').waitFor(); await foto('medalla'); await dlg.getByRole('button', { name: 'Cerrar' }).click()
  await ir(p, '/arena/expeditions'); await p.getByRole('button', { name: /La primera piedra/ }).click(); await p.getByRole('heading', { level: 1, name: 'La primera piedra' }).waitFor(); assert.equal(await p.locator('.mapa button[data-e="hecho"]').count(), 5); await p.getByRole('button', { name: /^Capítulo 2/ }).click()
})
if (!SOLO || SOLO === 'tres') await enCada('arena-tres', async ({ p, foto }) => {
  await entra(p); const ya = () => p.locator('.escenario[data-e="ya"]').waitFor({ timeout: 45000 })
  // Museo: de pieza en pieza, con botones y desde la lista
  await ir(p, '/arena/hall'); await ya(); const t = () => p.locator('.museo-mando b').innerText(), t0 = await t(); await p.getByRole('button', { name: 'Pieza anterior' }).click(); await p.waitForTimeout(300); assert.notEqual(await t(), t0); await p.locator('.lista .fila-boton').first().click(); await p.waitForTimeout(600); assert.equal(await t(), 'El primer día'); assert.ok(await p.getByRole('button', { name: 'Pieza anterior' }).isDisabled()); await foto('museo-inicio')
  // Gimnasio: ver por adelantado no cambia el tuyo; colocar una pieza sí
  await ir(p, '/arena/evolution'); await ya(); await p.getByRole('button', { name: /^El templo/ }).click(); await p.getByText('Será tuyo en el nivel 40').waitFor(); await p.waitForTimeout(500); await foto('gimnasio-templo'); await p.getByRole('button', { name: /^El garaje/ }).click(); await p.getByRole('heading', { level: 1, name: 'El garaje' }).waitFor(); await p.getByRole('button', { name: 'Jaula de sentadillas' }).click(); await p.locator('.elige [aria-pressed="true"]', { hasText: 'Jaula' }).waitFor(); await p.waitForTimeout(400); await foto('gimnasio-garaje')
  await ir(p, '/arena/boss'); await ya(); await p.getByRole('button', { name: /El Lastre/ }).click(); await p.getByRole('heading', { level: 1, name: /Lastre/ }).waitFor(); await ya(); await p.waitForTimeout(400); await foto('jefe-vencido')
  // Al salir se suelta el 3D y la estatua vuelve
  await ir(p, '/progreso'); await p.waitForTimeout(300); assert.equal(await p.locator('.escenario canvas').count(), 0)
})
if (!SOLO || SOLO === 'coach') await enCada('arena-coach', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('nav').first().waitFor(); await ir(p, '/equipo/a02/progreso/logros'); await p.getByRole('button', { name: 'Dedicar una' }).click(); const dlg = p.getByRole('dialog'); assert.ok(await dlg.getByRole('button', { name: 'Dedicar la medalla' }).isDisabled())
  await dlg.getByLabel('Título').fill('Volvió más fuerte'); await dlg.getByLabel('Motivo').fill('Ha respetado cada descanso de la lesión.'); await dlg.getByRole('button', { name: 'Hexágono' }).click(); await dlg.locator('.firmar').scrollIntoViewIfNeeded(); const c = await dlg.locator('.firmar').boundingBox(); await p.mouse.move(c.x + 30, c.y + 60); await p.mouse.down(); for (let i = 1; i < 14; i++) await p.mouse.move(c.x + 30 + i * 14, c.y + 60 + (i % 2 ? -22 : 22)); await p.mouse.up(); assert.match(await dlg.locator('.firmar path').last().getAttribute('d'), /^M\d+ \d+Q/); await foto('dedicar')
  await dlg.getByRole('button', { name: 'Dedicar la medalla' }).click(); await p.getByText(/^Medalla dedicada a /).waitFor(); await p.getByRole('button', { name: /Volvió más fuerte/ }).click(); await dlg.getByText('Ha respetado cada descanso').waitFor(); await foto('dedicada-coach'); await dlg.getByRole('button', { name: 'Retirar esta medalla' }).click(); await dlg.getByRole('button', { name: 'Retirar', exact: true }).click(); await p.getByText('Medalla retirada.').waitFor(); assert.equal(await p.getByRole('button', { name: /Volvió más fuerte/ }).count(), 0)
  await p.getByRole('button', { name: /^Tracción/ }).click(); await dlg.getByLabel(/^Nota/).fill('Codo pegado y pausa arriba.'); await dlg.getByRole('button', { name: 'Validar' }).click(); await p.getByText('Tracción: validado.').waitFor(); await p.getByRole('button', { name: /^Tracción\s*Validado el/ }).waitFor(); await foto('taller')
}, { tres: false })
await fin()
