/* Radar: una pregunta guardada se queda a mano con su recuento, y lo respondido aparece en «Hecho hoy» */
import { assert, decidir, enCada, fin, URL_ } from './comun.mjs'
await enCada('vistas', async ({ p, w, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.centro-cola').waitFor(); assert.equal(await p.locator('.mis-vistas').count(), 0)
  const caja = p.getByRole('textbox', { name: 'Pregunta sobre tu equipo' }); await caja.click(); await p.locator('.ideas-caja button').first().click(); await p.getByRole('button', { name: 'Guardar vista' }).click()
  await p.getByRole('button', { name: 'Quitar de mis vistas' }).waitFor(); const b = p.locator('.mis-vistas button').first(), t = await b.innerText(); assert.match(t, /\d+$/); assert.ok(await p.evaluate(() => document.querySelector('.consulta').scrollWidth <= document.querySelector('.consulta').clientWidth + 1 && [...document.querySelectorAll('.consulta *')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)), 'nada se sale por la derecha'); await foto('vista')
  await b.click(); await p.locator('.consulta .respuesta').waitFor({ state: 'detached' }); await p.reload(); await b.waitFor(); assert.equal(await b.innerText(), t, 'sigue ahí al volver a abrir'); await b.click(); await p.getByRole('button', { name: 'Quitar de mis vistas' }).click(); await b.waitFor({ state: 'detached' })
  const quien = (await p.locator('.centro-cola [data-clase="revision"] b').first().innerText()).trim(); await p.locator('.centro-revisa').click(); await p.locator('.tanda-grupos button, .rev-responde textarea').first().waitFor()
  if (await p.locator('.tanda-grupos button').count()) await p.locator('.tanda-grupos button').first().click(); { const D = decidir(p.locator('.tanda-una')); await D.listo(); if (await D.frena()) await D.de.locator('.decide-freno .marcar').click(); await D.caja.fill('Vas bien, seguimos igual.'); await D.aprueba.click() }
  await p.getByRole('link', { name: /^Radar/ }).first().click(); const h = p.locator('.hechos'); await h.getByText(/1 revisión respondida/).first().waitFor(); await h.locator('summary').click(); await h.locator('li a').first().waitFor(); await h.scrollIntoViewIfNeeded(); await foto('hecho'); assert.ok(quien)
}, { tres: false })
await fin()
