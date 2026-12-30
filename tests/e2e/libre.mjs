// Comer sin menú: un día libre dentro de una dieta cerrada, y alguien que no tiene dieta. Uso: ANCHO=390 node tests/e2e/libre.mjs
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('libre', async ({ p, foto }) => {
  const boton = (name, o = {}) => p.getByRole('button', { name, ...o }), D = p.locator('dialog'), DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
  const entrar = async (n) => { await p.getByText(n).click(); await p.locator('.nav').waitFor() }, salir = async () => { await p.goto(URL_ + 'ajustes'); await boton(/^(Salir|Cerrar sesión)/).last().click(); await p.getByText('Entrar como atleta').waitFor() }
  const n = await p.evaluate(() => new Date().getDay() || 7), hoy = DIAS[n - 1]
  // El preparador añade un día libre a una dieta con menú y lo pone hoy
  await p.goto(URL_); await entrar('Entrar como preparador'); await p.goto(URL_ + 'equipo/a01/dieta'); await boton('Modificar la dieta').click(); 
  // con la semana ya completa se cambia el propio día; quitándolo se puede añadir uno suelto, que se propone en el hueco
  await p.getByRole('group', { name: 'Días', exact: true }).getByRole('button', { name: hoy, exact: true }).click(); await boton('Quitar este día').click(); await boton('Añadir día libre').click()
  const dias = p.getByRole('group', { name: 'Días de la semana' }); assert.equal(await dias.getByRole('button', { name: hoy }).getAttribute('aria-pressed'), 'true', 'el día libre va al hueco que queda'); assert.equal(await dias.locator('[aria-pressed=true]').count(), 1)
  await boton('Con menú').click(); await p.getByText('Con objetivo').waitFor({ state: 'detached' }); await boton('Libre, lo apunta').click(); await p.getByText('Con objetivo').waitFor(); await foto('libre-editor')
  await p.getByText('Con objetivo').click(); await p.getByRole('region', { name: 'Objetivo' }).waitFor(); await foto('libre-objetivo'); await p.getByText('Con objetivo').click(); await p.getByRole('region', { name: 'Objetivo' }).waitFor({ state: 'detached' })
  await p.getByLabel(/^Motivo/).fill('Un día a la semana sin menú.'); await boton('Aprobar dieta').click(); await p.getByText(/Dieta aprobada/).waitFor(); await p.goto(URL_ + 'equipo/a01/dieta'); await p.getByRole('heading', { name: 'Su día libre' }).waitFor(); await foto('libre-coach')
  // El atleta lo apunta desde Hoy, sin pasar por Dieta
  await salir(); await entrar('Entrar como atleta'); await p.goto(URL_ + 'hoy'); await p.getByText('Día libre: come lo que quieras y apúntalo.').waitFor(); await boton('Apuntar comida').click(); await D.getByLabel('Buscar alimento').waitFor()
  await D.getByRole('button', { name: "McDonald's" }).click(); assert.equal(await D.getByLabel('Buscar alimento').inputValue(), "McDonald's "); await D.getByText('Productos y marcas').waitFor(); await foto('libre-marca')
  await D.getByLabel('Buscar alimento').fill('fabada'); await D.locator('.selector .mando').first().click(); await boton(/^Listo, 1/).click(); await p.getByRole('heading', { name: /^\d+ kcal hoy$/ }).waitFor(); await foto('libre-hoy')
  await p.goto(URL_ + 'dieta'); await p.locator('.aro-dia').waitFor(); await p.getByText('Día libre: come lo que quieras y apúntalo').waitFor(); await foto('libre-dieta')
  // Los demás días siguen con su menú
  await p.locator('.tira-semana [role=group] button').nth(n === 1 ? 1 : 0).click(); await p.locator('.se-come').waitFor(); assert.equal(await p.locator('.aro-dia').count(), 0); await p.locator('.vistas').getByRole('link', { name: 'Semana' }).click(); await p.getByText('Comes lo que elijas y lo apuntas.').waitFor(); await foto('libre-semana')
  // Sin ninguna dieta también se apunta
  await p.evaluate(async () => { const db = await new Promise((ok) => { const r = indexedDB.open('sayago-demo-3'); r.onsuccess = () => ok(r.result) }), tx = db.transaction('registros', 'readwrite'), s = tx.objectStore('registros'); await new Promise((ok) => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if ((c.value.clase === 'plan' && c.value.datos.tipo === 'dieta') || c.value.clase === 'dia') c.delete(); c.continue() }; tx.oncomplete = ok }); db.close() })
  await p.goto(URL_ + 'hoy'); await p.getByRole('heading', { name: '¿Qué has comido hoy?' }).waitFor(); await boton('Apuntar comida').click(); await D.getByText('Lo más corriente a esta hora').waitFor(); await foto('sin-dieta'); await D.locator('.selector .mando').first().click(); await boton(/^Listo, 1/).click(); await p.getByRole('heading', { name: /^\d+ kcal hoy$/ }).waitFor()
}, { tres: false })
await fin()
