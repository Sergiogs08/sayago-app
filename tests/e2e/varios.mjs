/* Escribir a varios: nadie elegido de entrada, se ve cómo queda, y llega a cada conversación por separado con su nombre */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('varios', async ({ p, w, foto }) => {
  await p.goto(URL_ + 'mensajes'); await p.getByText('Entrar como preparador').click(); await p.getByRole('link', { name: /^Mensajes/ }).first().click(); await p.getByRole('button', { name: 'Escribir a varios' }).click()
  const h = p.getByRole('dialog'), envia = h.locator('.principal'); assert.equal(await envia.innerText(), 'Elige a quién'); await h.getByText('Hugo Medina').click(); await h.getByText('Sara Molina').click(); assert.ok(await envia.isDisabled())
  await h.getByRole('textbox').fill('Hola, {nombre}. El lunes no hay consulta.'); await h.getByText('Hola, Hugo. El lunes no hay consulta.').waitFor(); await foto('varios'); await h.getByRole('button', { name: 'Enviar a 2 personas, por separado' }).click(); await h.waitFor({ state: 'detached' })
  for (const n of ['Hugo', 'Sara']) await p.locator('.fila-boton').filter({ hasText: `Hola, ${n}. El lunes` }).waitFor()
  assert.equal(await p.locator('.fila-boton').filter({ hasText: 'El lunes no hay consulta' }).count(), 2)
  // un dato de cada uno, y uno cambiado a mano: a cada cual lo suyo
  await p.getByRole('button', { name: 'Escribir a varios' }).click(); await h.getByText('Hugo Medina').click(); await h.getByText('Sara Molina').click(); await h.getByRole('textbox').fill('Tu peso medio fue '); await h.getByRole('button', { name: 'Peso medio' }).click(); await h.locator('.varios-ve').getByText(/Tu peso medio fue [\d,]+ kg/).waitFor()
  await h.getByRole('button', { name: 'Mensaje siguiente' }).click(); await h.getByText('Así le llega a Sara Molina').waitFor(); await h.getByRole('button', { name: 'Cambiar solo el suyo' }).click(); await h.getByRole('textbox', { name: 'Mensaje solo para Sara Molina' }).fill('Sara, a ti te llamo mañana.'); await foto('varios-datos'); await h.getByRole('button', { name: 'Enviar a 2 personas, por separado' }).click(); await h.waitFor({ state: 'detached' })
  await p.locator('.fila-boton').filter({ hasText: /Tu peso medio fue [\d,]+ kg/ }).waitFor(); await p.locator('.fila-boton').filter({ hasText: 'Sara, a ti te llamo mañana.' }).waitFor()
  // con un grupo hay un texto de partida, y lo escrito a mano no se pisa al cambiar de grupo
  await p.getByRole('button', { name: 'Escribir a varios' }).click(); const g = h.locator('.varios-grupos button'); if (await g.count() > 1) { await g.nth(1).click(); assert.match(await h.getByRole('textbox').inputValue(), /\{nombre\}/); await foto('varios-grupo'); await h.getByRole('textbox').fill('Mío'); await g.first().click(); assert.equal(await h.getByRole('textbox').inputValue(), 'Mío') }
  assert.ok(w)
}, { tres: false })
await fin()
