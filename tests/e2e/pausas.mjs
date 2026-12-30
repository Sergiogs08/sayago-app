// Unos días sin entrenar y una molestia en mitad de un ejercicio: qué ve cada uno y qué deja de insistirse
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ir = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(60); await p.waitForFunction(() => !document.querySelector('[data-sale]')) }
const es = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Madrid' }) // el día de la app es el de España, no el de la máquina que prueba
await enCada('pausa-atleta', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click()
  const mas = async () => { const m = p.getByRole('button', { name: /^Más opciones/ }); await m.waitFor(); if (await m.getAttribute('aria-expanded') !== 'true') await m.click() } // en la vista sencilla, al final de Hoy
  await mas(); await p.getByRole('button', { name: /^¿Vacaciones/ }).click(); await foto('avisar')
  await p.getByRole('radio', { name: 'Lesión' }).click(); await p.getByText('SAYAGO no hace diagnósticos').waitFor()
  await p.getByRole('textbox', { name: 'Último día' }).fill(es(-2)); assert.equal(await p.getByRole('button', { name: 'Avisar', exact: true }).isDisabled(), true)
  await p.getByRole('radio', { name: 'Vacaciones o viaje' }).click(); await p.getByRole('textbox', { name: 'Último día' }).fill(es(9)); await p.getByText(/^10 días/).waitFor()
  await p.getByRole('button', { name: 'Avisar', exact: true }).click(); await p.getByText('Tu preparador ya lo sabe.').waitFor(); await p.getByRole('heading', { name: 'De vacaciones', exact: true }).waitFor(); await foto('de-vacaciones')
  await p.reload(); await p.getByRole('button', { name: 'Ya he vuelto' }).click(); await mas(); await p.getByRole('button', { name: /^¿Vacaciones/ }).waitFor()
  // molesta: otro ejercicio y el preparador lo sabe
  await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.locator('.marcha').waitFor(); const antes = await p.locator('.cab h1').innerText()
  await p.locator('.cambia').click(); await p.getByRole('button', { name: 'Me molesta' }).click(); await p.getByRole('textbox', { name: 'Dónde y en qué momento' }).fill('Hombro derecho, al bajar.'); await foto('molesta')
  const otro = await p.locator('dialog .fila-boton b').first().innerText(); await p.locator('dialog .fila-boton').first().click(); await p.locator('.cab h1').filter({ hasText: otro }).waitFor()
  await p.locator('.cambia').click(); await p.getByRole('button', { name: 'Me molesta' }).click(); await p.getByRole('button', { name: 'Dejarlo por hoy y avisar' }).click(); await p.waitForFunction(([a, b]) => ![a, b].includes(document.querySelector('.cab h1')?.textContent), [antes, otro])
  await ir(p, '/mensajes'); const t = await p.locator('.charla').innerText(); assert.ok(t.includes(`Me molesta al hacer ${antes.toLowerCase()}: hombro derecho, al bajar. Hoy lo cambio por ${otro.toLowerCase()}.`), t.slice(-300)); assert.match(t, /Hoy no lo hago\./)
}, { tres: false })
await enCada('pausa-preparador', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como preparador' }).click(); await p.locator('.pendientes, .equipo').first().waitFor(); await p.locator('.pendientes a').first().waitFor()
  const id = 'a01'; await ir(p, `/equipo/${id}`); await p.getByRole('button', { name: 'Apuntar vacaciones o una baja' }).click()
  await p.getByRole('textbox', { name: 'Desde' }).fill(es(-15)); await p.getByRole('textbox', { name: 'Último día' }).fill(es(-2)); await p.getByRole('button', { name: 'Apuntar', exact: true }).click()
  await p.getByRole('heading', { name: 'Vuelve de vacaciones' }).waitFor(); await foto('vuelve'); await ir(p, '/equipo'); await p.locator('.pendientes').getByText('Vuelve de vacaciones').first().waitFor()
  await ir(p, `/equipo/${id}`); await p.getByRole('button', { name: /^(Seguir donde lo dejó|Dejarlo como está|Sigue igual)$/ }).first().click(); await p.getByText(/Borrador listo|sigue con su plan/).waitFor(); await foto('retoma')
  await ir(p, `/equipo/${id}`); assert.equal(await p.getByRole('heading', { name: 'Vuelve de vacaciones' }).count(), 0)
}, { tres: false })
await fin()
