/* Lo que señaló la auditoría del 30/12/2026, en pantalla: entrenar en un día de descanso, adelantar una sesión, cerrar a medias o sin nada hecho, una noche de 24 h y la nota que no cuadra con la descarga.
   Uso: URL_APP=… node tests/e2e/auditoria.mjs */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ve = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(400) }, dia = (n) => new Date(Date.UTC(2026, 11, 30 + n, 9)), UNO = { tres: false, tamanos: [[390, 844]] }
const celebra = async (p) => { const g = p.locator('dialog.gloria'); await g.waitFor({ timeout: 2500 }).catch(() => {}); for (let i = 0; i < 5 && await g.count(); i++) { await g.getByRole('button', { name: /^(Siguiente|Seguir)$/ }).click(); await p.waitForTimeout(500) } }
const serie = async (p, kg) => { const s = p.getByRole('button', { name: 'Saltar', exact: true }); if (await s.count()) await s.first().click(); await p.getByRole('textbox', { name: /Kilos|Lastre/ }).fill(kg); await p.locator('.cab').click(); await p.locator('.guarda-rir button').nth(2).click(); const q = p.getByRole('dialog').getByRole('button', { name: /^Sí, guardar/ }); await q.or(p.getByText('Serie guardada')).or(p.locator('.descanso')).first().waitFor(); if (await q.count()) await q.click(); await celebra(p) }
await enCada('adelantar', async ({ p, foto }) => {
  await p.clock.install({ time: dia(0) }); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.hoy-cab').waitFor(); let n = 0
  do { await p.clock.setSystemTime(dia(++n)); await p.reload(); await p.locator('.hoy-cab').waitFor() } while (n < 7 && !/Hoy\s+descansas/i.test((await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' '))); assert.ok(n < 7, 'hay un día de descanso')
  await ve(p, '/dieta'); const menu = () => p.locator('.se-come').first().innerText(), antes = await menu(); await ve(p, '/entreno'); const nombre = (await p.locator('main h1').first().innerText()).trim(); await p.getByRole('button', { name: /^Hacer hoy/ }).click(); await p.locator('.losa').waitFor()
  // Hoy, la dieta y Arena cuentan lo mismo: hoy tocaba descansar y está entrenando
  await ve(p, '/hoy'); const cab = (await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' '); assert.match(cab, new RegExp(nombre, 'i')); assert.match(cab, /Hoy estaba previsto descansar/); assert.match(cab, /min de unos \d+/); await foto('abierta')
  await ve(p, '/dieta'); await p.getByText(/fuera de su día. El menú no cambia solo/).waitFor(); assert.equal(await menu(), antes, 'el menú no cambia'); await ve(p, '/arena/contracts'); await p.getByText(`${nombre}, en curso`).waitFor(); assert.equal(await p.locator('section', { has: p.getByRole('heading', { name: 'Hoy', exact: true }) }).getByText('Descansa', { exact: true }).count(), 0)
  await ve(p, '/hoy'); await p.getByRole('button', { name: 'Seguir entrenando' }).click(); await p.locator('.losa').waitFor()
  // sin una sola serie no hay nada que adelantar
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('heading', { name: /^Te faltan/ }).waitFor(); assert.equal(await p.getByText('Sí, cuenta por esa').count(), 0); await p.getByRole('button', { name: 'Volver', exact: true }).click(); await p.locator('.losa').waitFor()
  await serie(p, '20'); await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByText('Sí, cuenta por esa').click(); await foto('final'); await p.getByRole('button', { name: 'Terminar', exact: true }).click(); await p.getByText(/^Sesión parcial guardada, 1 de \d+ series\.$/).waitFor(); await p.waitForFunction(() => location.pathname === '/hoy'); await celebra(p)
  assert.match((await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' '), new RegExp(`${nombre}, a medias[\\s\\S]*1 de \\d+ series`, 'i'))
  // ese día queda libre, y Hoy y Entreno proponen la siguiente
  let libre = false; for (let k = 1; k < 6 && !libre; k++) { await p.clock.setSystemTime(dia(n + k)); await p.reload(); await p.locator('.hoy-cab').waitFor(); libre = new RegExp(`${nombre} ya la hiciste antes`, 'i').test((await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' ')) } assert.ok(libre, 'el día adelantado queda libre'); await foto('libre'); await ve(p, '/entreno'); assert.notEqual((await p.locator('main h1').first().innerText()).trim(), nombre)
}, UNO)
await enCada('vacia', async ({ p, foto }) => {
  // abrir el entreno sin querer y cerrarlo sin una serie: ni es un entreno hecho ni impide empezarlo después
  await p.clock.install({ time: dia(0) }); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.hoy-cab').waitFor(); const nombre = (await p.locator('.hoy-cab h1').textContent()).trim(), cuenta = () => p.getByText(/^\d+ de \d+ entrenos/).first().innerText(), antes = await cuenta(); await p.getByRole('button', { name: 'Empezar entreno', exact: true }).click(); await p.locator('.losa').waitFor()
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByText('Sin ninguna serie no cuenta como entreno').waitFor(); await p.getByRole('button', { name: 'Terminar', exact: true }).click(); await p.getByText('Cerrada sin series').waitFor(); await p.waitForFunction(() => location.pathname === '/hoy'); await foto('vacia')
  assert.equal((await p.locator('.hoy-cab h1').textContent()).trim(), nombre, 'no sale como hecho ni a medias'); assert.equal(await cuenta(), antes); await p.getByRole('button', { name: 'Empezar entreno', exact: true }).click(); await p.locator('.losa').waitFor(); await serie(p, '20')
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('button', { name: 'Terminar', exact: true }).click(); await p.waitForFunction(() => location.pathname === '/hoy'); await celebra(p); await p.getByRole('heading', { name: `${nombre}, a medias` }).waitFor()
}, UNO)
await enCada('sueno', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.registros').waitFor(); await ve(p, '/seguimiento/recuperacion'); const antes = await p.locator('main header').innerText(); await ve(p, '/dia'); const c = p.locator('#sueno-hoy'); await c.fill('24'); await c.blur(); await p.getByText('¿24 h esta noche?').waitFor(); assert.equal(await c.inputValue(), '24')
  await ve(p, '/seguimiento/recuperacion'); await p.getByText('No está claro cómo descansas').waitFor(); await p.getByText(/Con ese dato, .* noches; sin él, /).waitFor(); await foto('duda')
  await p.getByRole('button', { name: 'Corregir' }).click(); await p.waitForFunction(() => location.pathname === '/dia'); await c.fill('7'); await c.blur(); await p.locator('.confirma').waitFor({ state: 'detached' }); await ve(p, '/seguimiento/recuperacion'); assert.equal((await p.locator('main header').innerText()).split('.')[0], antes.split('.')[0], 'corregido, la conclusión vuelve')
  await ve(p, '/dia'); await c.fill('24'); await c.blur(); await p.getByRole('button', { name: 'Sí, es correcto' }).click(); await p.locator('.confirma').waitFor({ state: 'detached' }); await ve(p, '/seguimiento/recuperacion'); assert.equal(await p.getByText('No está claro').count(), 0); await p.reload(); await p.locator('main h1').waitFor(); assert.equal(await p.locator('.confirma').count(), 0, 'la confirmación queda guardada')
}, UNO)
await enCada('peso', async ({ p, foto }) => {
  // un dedo de más en la báscula: se pregunta antes de guardar, y lo normal se guarda sin preguntar
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.registros').waitFor(); await ve(p, '/dia'); const c = p.getByRole('textbox', { name: 'Peso en kilos' }), bien = p.locator('.peso-dia').getByText('Anotado')
  await c.fill('181,3'); await p.getByRole('button', { name: /^Guardar 181,3/ }).click(); await p.getByText('¿181,3 kg?').waitFor(); await foto('peso'); assert.equal(await bien.count(), 0, 'no se guarda sin confirmar')
  await p.getByRole('button', { name: 'Corregir' }).click(); await c.fill('81,2'); await p.getByRole('button', { name: /^Guardar 81,2/ }).click(); await bien.waitFor(); await p.reload(); await bien.waitFor()
  await c.fill('181,3'); await p.getByRole('button', { name: /^Guardar 181,3/ }).click(); await p.getByRole('button', { name: 'Sí, guardar' }).click(); await bien.waitFor(); assert.match(await c.inputValue(), /^181[.,]3/)
}, UNO)
await enCada('nota', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como preparador' }).click(); await p.locator('.nav').waitFor(); await ve(p, '/equipo/a01/rutina'); await p.getByRole('button', { name: /^Editar|^Cambiar la rutina|^Modificar/ }).first().click(); await p.locator('.con-camara .fila-boton').first().click()
  await p.getByLabel('Nota para el atleta').fill('Pausa abajo'); assert.equal(await p.getByText(/La nota habla de/).count(), 0); await p.getByLabel('Nota para el atleta').fill('TOP + 6 BACK-OFF'); await p.getByText(/La nota habla de 7 series/).waitFor(); await foto('nota')
}, UNO)
await fin()
