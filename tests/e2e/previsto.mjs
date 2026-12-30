/* Planificar: el trabajo de los próximos días, repartir las revisiones con deshacer, y la memoria de cada persona */
import { assert, enCada, fin, URL_ } from './comun.mjs'
import { siembra } from './equipo30.mjs'
const ir = (p, q) => p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, q)
await enCada('previsto', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor(); await siembra(p)
  await ir(p, '/planificar'); const v = p.locator('.previsto'); await v.waitFor(); assert.equal(await v.locator('.previsto-dias li').count(), 7); await foto('previsto-7')
  // nadie sale dos veces en la misma lista: por responder y sin enviar van aparte
  for (const l of await v.locator('.previsto-lista').all()) { const ns = await l.locator('b').allInnerTexts(); assert.equal(new Set(ns).size, ns.length, 'nombre repetido: ' + ns) }
  await v.getByRole('button', { name: '30 días' }).click(); await p.waitForFunction(() => document.querySelectorAll('.previsto-dias li').length === 30); await foto('previsto-30')
  // de domingo a tres días: se ve quién cambia antes de aplicarlo, y se deshace entero
  await v.getByRole('button', { name: 'Repartirlas en más días' }).click(); const h = p.getByRole('dialog'); await h.getByRole('button', { name: /^Miércoles/ }).click(); await h.getByRole('button', { name: /^Viernes/ }).click(); await h.getByRole('heading', { name: 'Cambian 20 personas' }).waitFor(); await foto('previsto-reparte')
  await h.getByRole('button', { name: 'Cambiar el día' }).click(); await p.getByText('Cambiado el día de 20 personas.').waitFor(); await h.waitFor({ state: 'detached' }); assert.equal(await v.getByRole('button', { name: 'Repartirlas en más días' }).count(), 0)
  await p.getByRole('button', { name: 'Deshacer' }).click(); await v.getByRole('button', { name: 'Repartirlas en más días' }).waitFor()
  // los planes que se acaban: un borrador para cada uno, nada aprobado, y se deshace
  const r = p.locator('.renovar'); await r.getByRole('button', { name: /Preparar/ }).click(); await h.getByRole('checkbox').first().waitFor(); const n = await h.getByRole('checkbox').count(); assert.ok(n > 1); await h.locator('.renovar-lista label').first().click(); await foto('renovar'); await h.getByRole('button', { name: new RegExp(`Crear (${n - 1}|un) borrador`) }).click()
  await p.getByRole('heading', { name: 'Borradores' }).waitFor(); await r.getByRole('button', { name: 'Preparar el borrador' }).waitFor(); await p.getByRole('button', { name: 'Deshacer' }).last().click(); await r.getByRole('button', { name: 'Preparar los borradores' }).waitFor()
  // la memoria se escribe a mano, sale al revisar y se borra con vuelta atrás
  await ir(p, '/equipo/z01/perfil'); const m = p.locator('.memoria-suya'); await m.getByRole('textbox').fill('Trabaja a turnos'); await m.getByRole('button', { name: 'Guardar' }).click(); await m.getByText('Trabaja a turnos').waitFor(); await foto('memoria')
  await ir(p, '/equipo/revisar'); await p.locator('.tanda-grupos button').filter({ hasText: 'Evolución favorable' }).click(); await p.locator('.tanda-lee').getByText('Trabaja a turnos').waitFor()
  await ir(p, '/equipo/z01/perfil'); await m.getByRole('button', { name: 'Borrar: Trabaja a turnos' }).click(); await m.getByText('Trabaja a turnos').waitFor({ state: 'detached' }); await p.getByRole('button', { name: 'Deshacer' }).last().click(); await m.getByText('Trabaja a turnos').waitFor()
}, { tres: false })
await fin()
