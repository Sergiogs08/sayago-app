/* Radar: posponer quita de la cola sin resolver, se deshace, lo descartado queda a la vista y aguanta recargar */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('radar', async ({ p, w, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.centro-cola').waitFor(); const fila = p.locator('.centro-cola [data-id]').filter({ hasText: 'Elena Navas' }), dlg = p.getByRole('dialog'), ancho = w >= 1100
  const abre = async () => { if (ancho) { if (!await p.getByRole('article', { name: /Elena Navas/ }).count()) await fila.getByRole('link').first().click(); await p.getByRole('article', { name: /Elena Navas/ }).waitFor(); await p.keyboard.press('p') } else await fila.getByRole('button', { name: /Posponer o descartar/ }).first().click(); await dlg.waitFor() }
  assert.match(await fila.innerText(), /Mensaje sin leer/); await abre(); await foto('posponer'); await dlg.getByRole('button', { name: /En una semana/ }).click()
  await p.getByRole('status').getByText(/^Vuelve el/).waitFor(); await p.waitForFunction(() => !/Mensaje sin leer/.test([...document.querySelectorAll('.centro-cola [data-id]')].find((e) => /Elena Navas/.test(e.textContent))?.innerText ?? '')); await p.getByRole('button', { name: 'Deshacer' }).click(); await fila.getByText('Mensaje sin leer').waitFor()
  await abre(); await dlg.getByRole('button', { name: /Descartar/ }).click(); await p.getByText('Una cosa apartada').waitFor(); await p.reload(); await p.getByText('Una cosa apartada').click(); await p.getByText('Descartado', { exact: true }).waitFor(); await foto('apartadas')
  await p.getByRole('button', { name: 'Recuperar' }).click(); await fila.getByText('Mensaje sin leer').waitFor(); assert.equal(await p.getByText(/cosas? apartadas?/).count(), 0)
  // al salir no queda en el dispositivo nada que pueda llevar el nombre de un cliente
  await p.getByPlaceholder('Pregunta por tu equipo').fill('Elena Navas'); await p.keyboard.press('Enter'); await p.waitForFunction(() => /Elena/.test(sessionStorage.getItem('sayago-centro') ?? '')); await p.evaluate(() => { localStorage.setItem('sayago-centro-preguntas', '["cómo va Elena"]'); sessionStorage.setItem('sayago-tanda', '{}'); history.pushState({}, '', '/ajustes'); dispatchEvent(new PopStateEvent('popstate')) })
  await p.getByRole('button', { name: 'Salir de la demostración' }).click(); await p.getByText('Entrar como preparador').waitFor(); assert.equal(await p.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).match(/Elena|sayago-tanda/)?.[0] ?? ''), '')
  await p.getByText('Entrar como preparador').click(); await p.locator('.centro-cola').waitFor(); assert.equal(await p.getByPlaceholder('Pregunta por tu equipo').inputValue(), '')
})
await fin()
