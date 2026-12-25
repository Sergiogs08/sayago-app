/* El preparador despacha su lista: al leer un mensaje, el siguiente pendiente queda a un toque y sin tapar la caja de escribir. Ctrl K lleva a cualquier sitio. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('turno', async ({ p }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor()
  await p.locator('.pendientes a').filter({ hasText: 'Mensaje sin leer' }).first().click(); const s = p.locator('.siguiente'); await s.waitFor()
  const a = await s.boundingBox(), c = await p.locator('.redactar').boundingBox(); assert.ok(a.y + a.height <= c.y || a.x >= c.x + c.width, 'la barra tapa la caja de escribir')
  const ir = await s.locator('a').getAttribute('href'); await s.locator('a').click(); await p.waitForURL('**' + ir); assert.equal(await s.count(), 0)
  const abre = async (t) => { await p.keyboard.press('Control+k'); await p.getByPlaceholder('Atleta, sección o ejercicio').fill(t) }
  await abre('lucia die'); await p.keyboard.press('Enter'); await p.waitForURL('**/dieta')
  await abre('zzzz'); await p.getByText('Nada coincide').waitFor(); await p.keyboard.press('Escape')
  await abre('prensa'); await p.locator('.hallados li').first().waitFor(); await p.keyboard.press('Enter'); await p.locator('.galeria li').first().waitFor()
})
await fin()
