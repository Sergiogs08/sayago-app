/* Revisar seguidas: las 30 revisiones de un equipo inventado, ya leídas, una detrás de otra. Nada sale sin pulsar enviar. */
import { assert, decidir, enCada, fin, URL_ } from './comun.mjs'
import { siembra } from './equipo30.mjs'
await enCada('tanda', async ({ p, foto, movil }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor(); await siembra(p)
  await p.locator('.centro-revisa').click(); const una = p.locator('.tanda-una'), { caja, aprueba: envia, listo: lista, atiende, de } = decidir(una), nombre = una.locator('.tanda-lee h2'), va = () => p.locator('.tanda-cab h1').innerText()
  await lista(); assert.equal((await va()).toLowerCase(), '1 de 30'); await foto('tanda-atencion')
  // lo delicado va primero y sin borrador: no se puede despachar sin escribir
  assert.match(await una.locator('.tanda-v').innerText(), /Atención prioritaria/); assert.equal(await caja.inputValue(), ''); assert.ok(await envia.isDisabled()); await caja.fill('Vale.'); assert.ok(await envia.isDisabled(), 'hay que marcar que se ha leído'); await caja.fill(''); assert.ok(await una.locator('.senales a').count() > 0)
  // «luego» la aparta sin responderla
  const primero = await nombre.innerText(); await una.getByRole('button', { name: 'Dejar para luego' }).click(); await p.waitForFunction((q) => document.querySelector('.tanda-lee h2').innerText !== q, primero)
  // la que va bien trae el borrador, y se puede corregir antes de enviar
  await p.locator('.tanda-grupos button').filter({ hasText: 'Evolución favorable' }).click(); await una.locator('.tanda-v').getByText('Evolución favorable').waitFor(); await lista(); const texto = await caja.inputValue(); assert.ok(texto.length > 40); await foto('tanda-favorable')
  // un borrador que nadie ha tocado no se guarda como propio, ni sale nada por mirar
  const quien = await nombre.innerText(); await una.getByRole('link', { name: 'Revisión completa' }).click(); await p.locator('.rev-responde textarea:not([disabled])').waitFor(); assert.equal(await p.locator('.rev-responde textarea').inputValue(), ''); await p.goBack(); await lista(); assert.equal(await nombre.innerText(), quien)
  await de.locator('.decide-mas').getByRole('button', { name: 'Mantener' }).click(); await caja.fill(texto + ' Sigue así.'); if (movil) await envia.click(); else { await caja.focus(); await p.keyboard.press('Control+Enter') }
  await p.waitForFunction((q) => document.querySelector('.tanda-lee h2').innerText !== q, quien); await p.getByText('1 respondida').waitFor(); assert.equal(await p.locator('.tanda-barra [data-e=si]').count(), 1)
  // hasta el final: las que quedan se responden, la apartada espera y se puede retomar
  for (let i = 0; i < 40 && await una.count(); i++) { await lista(); const q = await nombre.innerText(); await atiende('Lo hablamos hoy.'); await envia.click(); await p.waitForFunction((q) => document.querySelector('.tanda-lee h2')?.innerText !== q, q) }
  await p.getByText('Has dejado una para luego.').waitFor(); await foto('tanda-fin'); await p.getByRole('button', { name: 'Seguir con ella' }).click(); await lista(); assert.equal(await nombre.innerText(), primero); await atiende('Para el press y cuéntame.'); await envia.click()
  await p.getByRole('heading', { name: 'Tanda terminada' }).waitFor(); await p.getByText('Has respondido 30 revisiones').waitFor(); await p.getByRole('link', { name: 'Volver al Radar' }).last().click(); await p.locator('.pendientes a').first().waitFor(); assert.equal(await p.locator('.centro-revisa').count(), 0)
}, { tres: false })
await fin()
