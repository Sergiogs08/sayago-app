/* Todas las colas dicen lo mismo: lo pospuesto en el Radar no vuelve al responder otra revisión, y un aviso de pago abre ese pago */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('colas', async ({ p, w, foto }) => {
  const ancho = w >= 1100, radar = async () => { await p.getByRole('link', { name: /^Radar/ }).first().click(); await p.locator('.centro-cola').waitFor() }, fila = (n) => p.locator('.centro-cola [data-id]').filter({ hasText: n }), filtro = (n) => p.getByRole('button', { name: new RegExp(n + '$') })
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.centro-cola').waitFor()
  await filtro('Revisiones').click(); const nombres = await p.locator('.centro-cola [data-id] b').allInnerTexts(); assert.ok(nombres.length >= 3, 'la demostración trae tres revisiones: ' + nombres)
  const [A, B, C] = nombres, abrir = async (n) => { if (!ancho || !await p.getByRole('article', { name: new RegExp(n) }).count()) await fila(n).getByRole('link').first().click(); if (ancho) { await p.getByRole('article', { name: new RegExp(n) }).waitFor(); await p.locator('.panel-hacer').getByRole('link', { name: 'Responder la revisión' }).click() } await p.locator('.rev-responde textarea').waitFor() }
  if (ancho) { await p.getByRole('article', { name: new RegExp(A) }).waitFor(); await p.keyboard.press('p') } else await fila(A).getByRole('button', { name: /Posponer o descartar/ }).first().click()
  await p.getByRole('dialog').getByRole('button', { name: /En una semana/ }).click(); await fila(A).waitFor({ state: 'detached' })
  await abrir(B); assert.match(await p.getByRole('navigation', { name: 'Revisiones por responder' }).innerText(), /1 de 2/)
  await p.locator('.rev-responde textarea').fill('Respuesta de prueba.'); await p.getByRole('button', { name: 'Responder revisión' }).click()
  const sig = p.locator('.rev-responde').getByRole('link'); await sig.waitFor(); assert.equal(await sig.innerText(), 'Siguiente: ' + C, 'ofrece a quien se pospuso'); await foto('siguiente'); await sig.click()
  await p.locator('.rev-cab').waitFor(); await p.waitForFunction((n) => document.querySelector('.sujeto .nombre')?.textContent === n, C); await p.locator('.rev-responde textarea').fill('Otra respuesta.'); await p.getByRole('button', { name: 'Responder revisión' }).click()
  await p.getByText('Revisiones al día').waitFor(); assert.ok(!(await p.locator('.rev-responde').innerText()).includes(A), 'la pospuesta vuelve al acabar')
  // Lo acordado que termina abre ese acuerdo, no la lista entera
  await radar(); await filtro('Cobros').click(); const ren = p.locator('.centro-cola [data-clase="renovar"]').first(), suyo = (await ren.locator('b').first().innerText()).trim(); if (!ancho || !await p.getByRole('article', { name: new RegExp(suyo) }).count()) await ren.getByRole('link').first().click(); if (ancho) { await p.getByRole('article', { name: new RegExp(suyo) }).waitFor(); await p.locator('.panel-hacer .principal').click() }
  const ac = p.locator('dialog:modal'); await ac.getByRole('heading', { name: suyo }).waitFor(); await ac.getByRole('button', { name: 'Alargarlo lo mismo que duró' }).waitFor(); await foto('renovar'); await ac.getByRole('button', { name: 'Cerrar' }).click()
  // Un aviso de pago abre a esa persona y ese pago
  await radar(); await filtro('Cobros').click(); const pago = p.locator('.centro-cola [data-clase="cobro"]').first(), quien = (await pago.locator('b').first().innerText()).trim(); if (ancho) { if (!await p.getByRole('article', { name: new RegExp(quien) }).count()) await pago.getByRole('link').first().click(); await p.getByRole('article', { name: new RegExp(quien) }).waitFor() } if (!ancho) await fila(quien).getByRole('link').first().click(); else await p.locator('.panel-hacer .principal').click()
  const d = p.locator('dialog:modal'); await d.getByRole('heading', { name: quien }).waitFor(); assert.match(p.url(), /negocio\?de=/); await foto('pago')
  const n = await d.getByRole('button', { name: 'Ya lo ha pagado' }).count(); assert.ok(n > 0); for (let i = 0; i < n; i++) { await d.getByRole('button', { name: 'Ya lo ha pagado' }).first().click(); await p.waitForFunction((k) => document.querySelectorAll('dialog:modal .neg-deuda li').length === k, n - 1 - i) }
  await p.locator('.siguiente').waitFor(); await foto('tras-pago'); await p.reload(); await p.locator('.neg-cifras').waitFor(); await d.getByText('No debe nada').waitFor()
})
await fin()
