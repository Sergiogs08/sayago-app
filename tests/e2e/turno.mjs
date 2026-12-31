/* El preparador despacha su lista: al leer un mensaje, el siguiente pendiente queda a un toque y sin tapar la caja de escribir. Ctrl K lleva a cualquier sitio. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('turno', async ({ p }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor()
  // el Radar abre la decisión, con sus mensajes delante; la conversación entera sigue teniendo la barra del siguiente
  const m = p.locator('.pendientes li').filter({ hasText: 'Mensaje sin leer' }).first(), id = await m.getAttribute('data-id'); await m.locator('a').first().click(); await p.locator('.decide').first().waitFor(); await p.goto(URL_ + `equipo/${id}/mensajes`)
  const s = p.locator('.siguiente:not([data-sale])'); await s.waitFor()
  await p.waitForFunction(() => !document.getAnimations().some((q) => q.timeline === document.timeline && q.playState === 'running' && q.effect?.getTiming().iterations === 1)) // las dos llegan en movimiento
  const pastilla = await p.locator('.pestanas .corre').boundingBox(), activa = await p.locator('.pestanas [aria-current]').boundingBox(); assert.ok(Math.abs(pastilla.x - activa.x) < 2 && Math.abs(pastilla.width - activa.width) < 2, 'la pastilla no está bajo la pestaña abierta')
  const a = await s.boundingBox(), c = await p.locator('.redactar').boundingBox(); assert.ok(a.y + a.height <= c.y || a.x >= c.x + c.width, 'la barra tapa la caja de escribir')
  const ir = await s.locator('a').getAttribute('href'); await s.locator('a').click(); await p.waitForURL('**' + ir); await s.waitFor({ state: 'detached' })
  const abre = async (t) => { await p.keyboard.press('Control+k'); await p.getByPlaceholder('Atleta, sección o ejercicio').fill(t) }
  await abre('lucia die'); await p.keyboard.press('Enter'); await p.waitForURL('**/dieta')
  await abre('zzzz'); await p.getByText('Nada coincide').waitFor(); await p.keyboard.press('Escape')
  await abre('prensa'); await p.locator('.hallados li').first().waitFor(); await p.keyboard.press('Enter'); await p.locator('.galeria li').first().waitFor()
  // en el móvil no hay Ctrl K: la lupa de la cabecera abre lo mismo
  const lupa = p.locator('.busca-movil'); if (await lupa.isVisible()) { await lupa.click(); await p.getByPlaceholder('Atleta, sección o ejercicio').fill('carmen'); await p.keyboard.press('Enter'); await p.waitForURL('**/equipo/**') } else assert.ok(p.viewportSize().width >= 900, 'sin lupa en el móvil')
})
await fin()
