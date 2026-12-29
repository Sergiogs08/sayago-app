/* Rangos, fantasma, resumen, trofeos y Coach DNA en la demostración, recorridos como lo haría una persona */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ir = (p, q) => p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, q)
await enCada('progreso', async ({ p, foto, w }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.getByRole('link', { name: 'Entreno', exact: true }).waitFor()
  // Sin elegir baremo se pregunta; al elegir, la cabecera pasa de nivel a rango sin recargar
  await ir(p, '/progreso/logros'); await p.getByRole('heading', { level: 1, name: /^Nivel \d/ }).waitFor(); await p.getByRole('button', { name: 'Hombre' }).click(); await p.getByRole('heading', { level: 1, name: /Principiante|Intermedio|Avanzado|Experto/ }).waitFor(); assert.ok(await p.locator('.patrones li').count() >= 5); await foto('logros')
  assert.ok(await p.locator('.emblema').evaluateAll((e) => e.every((i) => !i.complete || i.naturalWidth >= 260)), 'falta algún emblema')
  await p.locator('.vitrina button').first().click(); await p.getByRole('dialog').getByText('Conseguido el').waitFor(); await p.getByRole('button', { name: 'Cerrar' }).click()
  // Tocar un patrón lleva a su ejercicio, con su tabla de rangos
  await ir(p, '/progreso/press-banca'); await p.getByRole('button', { name: /^Rango .+ Ver todos/ }).click(); await p.waitForTimeout(300); assert.equal(await p.locator('.tabla-rangos li').count(), 7); assert.equal(await p.locator('.tabla-rangos [aria-current]').count(), 1); await foto('baremo'); await p.getByRole('button', { name: 'Cerrar' }).click()
  assert.ok(await p.locator('.pista-fantasma li').count() >= 3); await p.getByRole('button', { name: 'Mejor día' }).click()
  await p.getByText('Comparar bloques').click(); await p.getByRole('button', { name: 'Planes' }).click(); await p.locator('.tabla td').first().waitFor()
  await p.getByRole('button', { name: 'Compartir el récord' }).click(); await p.locator('dialog img.cartel').waitFor({ timeout: 30000 }); await foto('postal'); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  // El resumen se pasa a mano, cambia de periodo y da una imagen de 1080 × 1920
  await ir(p, '/progreso/logros'); await p.getByRole('button', { name: /^Tu resumen/ }).click(); const caja = await p.locator('.historia').boundingBox()
  await p.locator('a[download]').waitFor({ timeout: 30000 }); const tam = await p.locator('a[download]').evaluate(async (a) => { const b = await createImageBitmap(await (await fetch(a.href)).blob()); return [b.width, b.height] }); assert.deepEqual(tam, [1080, 1920]); await foto('historia')
  await p.mouse.click(caja.x + caja.width * 0.8, caja.y + 200); const cuenta = (k) => p.getByRole('dialog').getByText(new RegExp(`^${k} de \\d`)).waitFor(); await cuenta(2); await p.mouse.click(caja.x + 20, caja.y + 200); await cuenta(1)
  for (const q of ['Semana', 'Año']) { await p.getByRole('dialog').getByRole('button', { name: q }).click(); await p.locator('.historia').waitFor() } await p.locator('a[download]').waitFor({ timeout: 30000 }); await p.getByRole('button', { name: 'Periodo anterior' }).isDisabled(); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  // Entrenando: el fantasma pide lo justo para ganarle, y una serie que cruza un escalón se celebra a pantalla completa
  await ir(p, '/entreno'); if (await p.getByRole('button', { name: /^Empezar/ }).count() === 0) await p.locator('.fila-boton').first().click()
  await p.getByRole('button', { name: /^Empezar/ }).first().click(); await p.locator('.losa').waitFor(); await p.getByRole('heading', { name: /^Ghost/ }).waitFor(); await p.getByText(/^Para ganarle esta serie|descarga|^Toma la serie anterior/).waitFor()
  await p.locator('.fantasma').scrollIntoViewIfNeeded(); await foto('fantasma')
  await p.getByRole('textbox', { name: 'Kilos' }).fill('102,5'); await p.locator('.cab').click(); await p.locator('.guarda-rir .pide').first().click(); const g = p.locator('dialog.gloria'); await p.getByRole('dialog').getByRole('button', { name: /^Sí, guardar/ }).click({ timeout: 2500 }).catch(() => {})
  await g.waitFor(); await p.waitForTimeout(1200); await foto('ascenso'); assert.match(await g.innerText(), /Avanzado|Experto/); const b = await g.getByRole('button', { name: 'Seguir' }).boundingBox(), t = await g.locator('.gloria-texto').boundingBox(); assert.ok(t.y + t.height <= b.y + 1, `el texto pisa el botón: ${t.y + t.height} > ${b.y}`); await g.getByRole('button', { name: 'Seguir' }).click(); await g.waitFor({ state: 'detached' }); assert.equal(await p.locator('.series .hecha').count(), 1)
  // Al terminar se dicen los puntos, y si sube de nivel o gana un trofeo se celebra antes de volver a Hoy
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('heading', { name: /^\+\d+ puntos/ }).waitFor(); await foto('cierre'); await p.getByRole('button', { name: 'Terminar sin valorar' }).click(); await g.waitFor(); await p.waitForTimeout(1200); await foto('trofeo'); assert.match(await g.innerText(), /Club 100/); for (let i = 0; i < 6 && await g.getByRole('button', { name: 'Siguiente' }).count(); i++) await g.getByRole('button', { name: 'Siguiente' }).click(); await g.getByRole('button', { name: 'Seguir' }).click(); await p.waitForFunction(() => location.pathname === '/hoy')
  // Cuerpo: seis semanas por músculo
  await ir(p, '/cuerpo'); await p.getByRole('button', { name: /Dorsal|Pecho/ }).first().click().catch(() => {}); if (w) await p.waitForTimeout(400)
}, { tres: false })
await enCada('coach-dna', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('nav').first().waitFor(); const id = 'a01'
  await ir(p, `/equipo/${id}/progreso/logros`); await p.getByRole('heading', { name: 'Coach DNA' }).waitFor(); await p.getByRole('heading', { name: 'Tu forma de programar' }).waitFor(); assert.equal(await p.locator('.adn > div').count(), 6); await foto('adn')
  await p.getByRole('button', { name: 'Cambiar', exact: true }).first().click(); await p.getByRole('button', { name: '4', exact: true }).click(); await p.getByRole('button', { name: /^Solo / }).click(); await p.waitForTimeout(300); await foto('criterio'); await p.getByRole('button', { name: 'Guardar criterio' }).click(); await p.getByText('Criterio guardado.').waitFor(); await p.getByText(/^4 sesiones.*puesto para este cliente/).waitFor()
}, { tres: false })
await fin()
