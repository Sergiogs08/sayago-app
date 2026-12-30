/* Avance propio, fantasma, resumen, trofeos y Coach DNA en la demostración, recorridos como lo haría una persona */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ir = (p, q) => p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, q)
await enCada('progreso', async ({ p, foto, w }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.getByRole('link', { name: 'Entreno', exact: true }).waitFor()
  // La dirección de antes lleva a Arena, y el atleta no ve baremos ni rangos de nadie
  await ir(p, '/progreso/logros'); await p.waitForFunction(() => location.pathname === '/arena'); await p.getByRole('heading', { level: 1, name: 'Arena' }).waitFor({ state: 'attached' })
  await ir(p, '/progreso/press-banca'); await p.locator('.rango-ej').getByText('sobre tu primer día').waitFor(); assert.equal(await p.getByText(/Referencia técnica|Baremo|Principiante|Experto|Élite/).count(), 0); await foto('avance')
  assert.ok(await p.locator('.pista-fantasma li').count() >= 3); await p.getByRole('button', { name: 'Mejor día' }).click()
  await p.getByText('Comparar bloques').click(); await p.getByRole('button', { name: 'Planes' }).click(); await p.locator('.tabla td').first().waitFor()
  await p.getByRole('button', { name: 'Compartir el récord' }).click(); await p.locator('dialog img.cartel').waitFor({ timeout: 30000 }); await foto('postal'); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  // El resumen se pasa a mano, cambia de periodo y da una imagen de 1080 × 1920
  await ir(p, '/arena/legacy'); await p.getByRole('button', { name: /^Tu resumen/ }).click(); const caja = await p.locator('.historia').boundingBox()
  await p.locator('a[download]').waitFor({ timeout: 30000 }); const tam = await p.locator('a[download]').evaluate(async (a) => { const b = await createImageBitmap(await (await fetch(a.href)).blob()); return [b.width, b.height] }); assert.deepEqual(tam, [1080, 1920]); await foto('historia')
  await p.mouse.click(caja.x + caja.width * 0.8, caja.y + 200); const cuenta = (k) => p.getByRole('dialog').getByText(new RegExp(`^${k} de \\d`)).waitFor(); await cuenta(2); await p.mouse.click(caja.x + 20, caja.y + 200); await cuenta(1)
  for (const q of ['Semana', 'Año']) { await p.getByRole('dialog').getByRole('button', { name: q }).click(); await p.locator('.historia').waitFor() } await p.locator('a[download]').waitFor({ timeout: 30000 }); await p.getByRole('button', { name: 'Periodo anterior' }).isDisabled(); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click()
  // Entrenando: el fantasma pide lo justo para ganarle, y una serie que cruza un escalón se celebra a pantalla completa
  await ir(p, '/entreno'); if (await p.getByRole('button', { name: /^Empezar/ }).count() === 0) await p.locator('.fila-boton').first().click()
  await p.getByRole('button', { name: /^Empezar/ }).first().click(); await p.locator('.losa').waitFor(); await p.getByRole('button', { name: /^Más de este ejercicio/ }).click(); await p.getByRole('heading', { name: /^Supera tu marca/ }).waitFor(); await p.getByText(/^Para ganarle esta serie|descarga|^Toma la serie anterior/).waitFor()
  await p.locator('.fantasma').scrollIntoViewIfNeeded(); await foto('fantasma')
  await p.getByRole('textbox', { name: 'Kilos' }).fill('102,5'); await p.locator('.cab').click(); await p.locator('.guarda-rir .pide').first().click(); const g = p.locator('dialog.gloria'); const si = p.getByRole('dialog').getByRole('button', { name: /^Sí, guardar/ }); await si.or(g).first().waitFor(); if (await si.count()) await si.click()
  await g.waitFor(); await p.waitForTimeout(1200); await foto('ascenso'); assert.match(await g.innerText(), /Arranque|Impulso|Ascenso|Salto|Transformación/i); assert.match(await g.innerText(), /sobre tu primer día/); const b = await g.getByRole('button', { name: 'Seguir' }).boundingBox(), t = await g.locator('.gloria-texto').boundingBox(); assert.ok(t.y + t.height <= b.y + 1, `el texto pisa el botón: ${t.y + t.height} > ${b.y}`); await g.getByRole('button', { name: 'Seguir' }).click(); await g.waitFor({ state: 'detached' }); assert.equal(await p.locator('.series .hecha').count(), 1)
  // Al terminar se dicen los puntos, y si sube de nivel o gana un trofeo se celebra antes de volver a Hoy
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); { const v = p.getByRole('button', { name: /^Cómo te ha ido/ }); if (await v.count() && await v.getAttribute('aria-expanded') !== 'true') await v.click() } await p.getByRole('heading', { name: /^\+\d+ puntos/ }).waitFor(); await foto('cierre'); await p.getByRole('button', { name: 'Terminar', exact: true }).click(); await g.waitFor(); await p.waitForTimeout(1200); await foto('trofeo'); let vistos = ''; for (let i = 0; i < 4 && await g.count(); i++) { vistos += await g.innerText(); await g.getByRole('button', { name: /^(Siguiente|Seguir)$/ }).click(); await p.waitForTimeout(400) } assert.match(vistos, /Club 100/i); assert.match(vistos, /Medalla de/); await p.waitForFunction(() => location.pathname === '/hoy')
  // Cuerpo: seis semanas por músculo
  await ir(p, '/cuerpo'); await p.getByRole('button', { name: /Dorsal|Pecho/ }).first().click().catch(() => {}); if (w) await p.waitForTimeout(400)
}, { tres: false })
await enCada('coach-dna', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('nav').first().waitFor(); const id = 'a01'
  await ir(p, `/equipo/${id}/progreso/logros`); await p.getByRole('heading', { name: 'Coach DNA' }).waitFor(); await p.getByRole('heading', { name: 'Tu forma de programar' }).waitFor(); assert.equal(await p.locator('.adn > div').count(), 6); await foto('adn')
  // La referencia técnica de fuerza es solo para quien programa
  await ir(p, `/equipo/${id}/ficha`); await p.getByLabel('Baremo de fuerza').selectOption('hombre'); await p.getByRole('button', { name: /^Guardar/ }).first().click(); await p.waitForTimeout(300); await ir(p, `/equipo/${id}/progreso/logros`)
  await p.getByText('Referencia técnica').click(); await p.locator('.patrones li').first().waitFor(); assert.ok(await p.locator('.patrones li').count() >= 5)
  await p.getByRole('button', { name: 'Cambiar', exact: true }).first().click(); await p.getByRole('button', { name: '4', exact: true }).click(); await p.getByRole('button', { name: /^Solo / }).click(); await p.waitForTimeout(300); await foto('criterio'); await p.getByRole('button', { name: 'Guardar criterio' }).click(); await p.getByText('Criterio guardado.').waitFor(); await p.getByText(/^4 sesiones.*puesto para este cliente/).waitFor()
}, { tres: false })
await fin()
