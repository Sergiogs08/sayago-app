/* Mensajes del preparador: en ancho, lista y conversación juntas; nada se da por leído sin abrirlo y lo que se deja a medias sigue ahí */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('mensajes', async ({ p, foto, w }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); await p.goto(URL_ + 'mensajes'); await p.getByText('2 conversaciones sin leer.').waitFor(); await p.waitForTimeout(600); assert.equal(await p.getByText('2 conversaciones sin leer.').count(), 1, 'mirar la lista no lee nada')
  await p.getByLabel('Buscar conversación').fill('carmen'); assert.equal(await p.locator('.lista .fila-boton').count(), 1); await p.locator('.lista .fila-boton').click(); const caja = p.getByRole('textbox', { name: 'Mensaje', exact: true }); await caja.waitFor(); await caja.fill('Esto lo termino luego')
  if (w >= 1100) {
    assert.match(new URL(p.url()).pathname, /^\/mensajes\/a\d+$/); await p.getByText('1 conversación sin leer.').waitFor(); await foto('bandeja'); await p.getByLabel('Buscar conversación').fill(''); await p.getByRole('link', { name: /^MV|Marcos Vidal/ }).first().click(); await p.getByRole('heading', { name: 'Marcos Vidal' }).waitFor(); assert.equal(await caja.inputValue(), '', 'el borrador de una no pasa a otra')
    await p.getByRole('link', { name: /Carmen Soto/ }).first().click(); await p.getByRole('heading', { name: 'Carmen Soto' }).waitFor()
  } else { assert.match(new URL(p.url()).pathname, /^\/equipo\/a\d+\/mensajes$/); await p.goBack(); await p.locator('.lista .fila-boton').first().waitFor(); await p.getByLabel('Buscar conversación').fill('carmen'); await p.locator('.lista .fila-boton').click(); await caja.waitFor() }
  assert.equal(await caja.inputValue(), 'Esto lo termino luego'); await caja.fill('Prueba el agarre neutro'); await p.getByRole('button', { name: 'Enviar', exact: true }).click(); await p.locator('.charla').getByText('Prueba el agarre neutro').waitFor(); assert.equal(await caja.inputValue(), '')
})
await fin()
