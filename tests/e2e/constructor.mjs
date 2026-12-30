/* Los dos constructores de principio a fin, con datos inventados: cambiar, deshacer, guardar solo, aprobar, conservar la versión anterior, recuperarla, plantilla y copia a otra persona. Y que el asesorado solo ve lo aprobado.
   Uso: URL_APP=... node tests/e2e/constructor.mjs */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const DB = 'sayago-demo-3', planes = (p, id, tipo) => p.evaluate(async ([D, id, tipo]) => { const db = await new Promise((s) => { const q = indexedDB.open(D); q.onsuccess = () => s(q.result) }), rs = await new Promise((s) => { const q = db.transaction('registros').objectStore('registros').getAll(); q.onsuccess = () => s(q.result) }); db.close(); return rs.filter((r) => r.clase === 'plan' && r.atletaId === id && !r.borrado && r.datos.tipo === tipo).map((r) => r.datos).sort((a, b) => a.version - b.version) }, [DB, id, tipo])
const abre = async (p, q) => { await p.evaluate((x) => { history.pushState({}, '', x); dispatchEvent(new PopStateEvent('popstate')) }, q) }
await enCada('constructor', async ({ p, foto }) => {
  const B = (name, exact = true) => p.getByRole('button', { name, exact }), D = p.locator('dialog:modal'), hay = async (t) => p.locator('.cambios').getByText(t).first().waitFor(), quieto = () => p.getByText(/Borrador guardado/).waitFor()
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor()
  // ——— Entrenamiento ———
  await abre(p, '/equipo/a01/rutina'); const de = await planes(p, 'a01', 'rutina'), v0 = de.find((q) => q.estado === 'activo'), copia0 = JSON.stringify(v0.contenido)
  await B('Modificar la rutina').click(); await p.getByLabel('Nombre', { exact: true }).fill('Torso y pierna, ajustada'); await p.locator('.cambios li').first().waitFor()
  // series y descanso del primer ejercicio, y se deshace con el teclado
  await p.locator('.fila-boton[aria-expanded]').first().click(); await B('Subir series').first().click(); await hay(/Press banca/); const n1 = await p.locator('.cambios li').count(); await p.locator('h2').first().click(); await p.keyboard.press('Control+z'); await p.waitForFunction((n) => document.querySelectorAll('.cambios li').length < n, n1); await p.keyboard.press('Control+Shift+Z'); await p.waitForFunction((n) => document.querySelectorAll('.cambios li').length === n, n1)
  // varios ejercicios a la vez, y de vuelta con un solo deshacer
  const lin = () => p.locator('.cambios li').allInnerTexts(), l0 = JSON.stringify(await lin()); await B('Editar varios ejercicios a la vez').click(); assert.ok(await D.locator('.boton.principal').isDisabled()); await D.getByLabel('Ajuste por serie').selectOption('rep+'); await B('Elegir todos').click(); await foto('varios'); await D.getByRole('button', { name: /^Aplicar a \d+ series/ }).click(); await D.waitFor({ state: 'detached' })
  await p.waitForTimeout(150); assert.notEqual(JSON.stringify(await lin()), l0, 'el ajuste se ve en los cambios'); await B('Deshacer').first().click(); await p.waitForTimeout(150); assert.equal(JSON.stringify(await lin()), l0, 'un solo deshacer lo devuelve todo')
  await B('Subir descanso').click(); await B('Bajar en el orden').click()
  // cambiar un ejercicio por otro parecido, añadir uno y un día nuevo
  await B('Cambiar ejercicio').click(); await D.locator('.fila-boton').first().click(); await B('Añadir ejercicio').click(); await D.getByRole('searchbox').fill('face pull'); await D.locator('.fila-boton').first().click(); await hay(/Face pull/i)
  await B('Añadir día').click(); await B('Añadir ejercicio').click(); await D.getByRole('searchbox').fill('plancha'); await D.locator('.fila-boton').first().click()
  await quieto(); await foto('rutina'); const nota = await p.locator('.cambios li').count()
  // se guarda solo: al recargar está todo
  await p.waitForTimeout(700); await p.reload(); await p.getByLabel('Nombre', { exact: true }).waitFor(); assert.equal(await p.getByLabel('Nombre', { exact: true }).inputValue(), 'Torso y pierna, ajustada'); assert.equal(await p.locator('.cambios li').count(), nota, 'el borrador vuelve entero')
  assert.equal(JSON.stringify((await planes(p, 'a01', 'rutina')).find((q) => q.estado === 'activo').contenido), copia0, 'el borrador no toca lo que ve el cliente')
  // sin motivo no se aprueba
  assert.ok(await B('Escribe el motivo para aprobar').isDisabled()); await p.getByLabel(/^Motivo/).fill('Un día más y otro ejercicio de hombro.'); await B('Guardar como plantilla').click(); await D.getByRole('textbox').first().fill('Mi torso y pierna'); await D.locator('.boton.principal').click(); await D.waitFor({ state: 'detached' })
  await B('Aprobar rutina').click(); await p.locator('.aviso-flota', { hasText: 'Rutina aprobada' }).waitFor(); await B('Modificar la rutina').waitFor()
  const tras = await planes(p, 'a01', 'rutina'), va = tras.find((q) => q.estado === 'activo'), ant = tras.find((q) => q.version === v0.version); assert.equal(va.version, v0.version + 1); assert.equal(ant.estado, 'anterior'); assert.equal(JSON.stringify(ant.contenido), copia0, 'la versión anterior queda intacta'); assert.equal(va.contenido.dias.length, v0.contenido.dias.length + 1); assert.ok(va.motivo.startsWith('Un día más'))
  // recuperar la anterior abre un borrador, no la pone
  await B('Empezar otra rutina').click(); await D.getByRole('button', { name: new RegExp('Recuperar versión ' + v0.version) }).click(); await p.getByLabel('Nombre', { exact: true }).waitFor(); assert.equal((await planes(p, 'a01', 'rutina')).find((q) => q.estado === 'activo').version, va.version); await B('Descartar borrador').click(); await D.getByRole('button', { name: 'Descartar', exact: true }).click(); await B('Modificar la rutina').waitFor()
  // la plantilla, a otra persona
  await abre(p, '/equipo/a03/rutina'); await p.getByRole('button', { name: /^(Empezar otra|Crear la) rutina/ }).click(); await D.getByRole('button', { name: /^Mi torso y pierna/ }).click(); assert.equal(await p.getByLabel('Nombre', { exact: true }).inputValue(), 'Mi torso y pierna'); await B('Descartar borrador').click(); await D.getByRole('button', { name: 'Descartar', exact: true }).click()
  // ——— Nutrición ———
  await abre(p, '/equipo/a01/dieta'); const d0 = (await planes(p, 'a01', 'dieta')).find((q) => q.estado === 'activo'), dc = JSON.stringify(d0.contenido); await B('Modificar la dieta').click(); await p.getByLabel(/^Motivo/).waitFor() // la ficha también tiene filas que se abren: hay que estar ya en el editor
  await p.locator('.fila-boton[aria-expanded]').first().click(); await p.getByRole('textbox', { name: /^Gramos de/ }).first().fill('123'); await hay(/123/); await B('Añadir alimento').click(); await D.getByRole('searchbox').fill('arándano'); await D.locator('.fila-boton').first().click(); await hay(/arándano/i)
  const kcal = async () => p.locator('.datos.tarjeta dd').first().innerText(), k0 = await kcal(); await B('Subir o bajar kcal de este día').click(); await D.getByLabel('Cuánto cambia, en kcal').selectOption('-100'); await D.locator('.boton.principal').click(); await p.waitForFunction((k) => document.querySelector('.datos.tarjeta dd').innerText !== k, k0)
  await B('Deshacer').click(); await p.waitForFunction((k) => document.querySelector('.datos.tarjeta dd').innerText === k, k0); await B('Rehacer').click()
  await B('Añadir comida').click(); await foto('dieta'); await p.getByLabel(/^Motivo/).fill('Menos hidratos por la noche.'); await quieto(); await B('Aprobar dieta').click(); await p.locator('.aviso-flota', { hasText: 'Dieta aprobada' }).waitFor()
  const dt = await planes(p, 'a01', 'dieta'), dn = dt.find((q) => q.estado === 'activo'); assert.equal(dn.version, d0.version + 1); assert.equal(JSON.stringify(dt.find((q) => q.version === d0.version).contenido), dc, 'la dieta anterior queda intacta')
  // flexible e híbrida: se ven los objetivos y se descarta sin dejar rastro
  await B('Modificar la dieta').click(); for (const m of ['Flexible', 'Híbrida']) { await B(m).click(); await p.getByRole('region', { name: 'Objetivo' }).or(p.getByLabel('Objetivo', { exact: true })).first().waitFor() } await B('Descartar borrador').click(); await D.getByRole('button', { name: 'Descartar', exact: true }).click(); await B('Modificar la dieta').waitFor(); assert.equal((await planes(p, 'a01', 'dieta')).filter((q) => q.estado === 'borrador').length, 0)
}, { tres: false })
await fin()
