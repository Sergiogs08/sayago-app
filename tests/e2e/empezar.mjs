/* Empezar jornada: de lo más urgente a lo último sin volver al Radar. Contestar, dejar para luego, posponer, salir a la ficha y volver, cerrar y retomar. Nada sale solo. */
import { assert, decidir, enCada, fin, URL_ } from './comun.mjs'
await enCada('empezar', async ({ p, foto }) => {
  const una = p.locator('.jor-una'), que = async () => (await una.locator('h2').first().innerText()) + '|' + (await una.locator('.jor-cab .panel-frase').count() ? await una.locator('.jor-cab .panel-frase').innerText() : 'revision'), cambia = (q) => p.waitForFunction((q) => { const u = document.querySelector('.jor-una'); if (!u) return true; const f = u.querySelector('.jor-cab .panel-frase'); return u.querySelector('h2').innerText + '|' + (f ? f.innerText : 'revision') !== q }, q), quedan = async () => Number(/\d+/.exec(await p.locator('.tanda-cab h1').innerText())?.[0] ?? 1), va = (r) => p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r)
  await p.clock.install({ time: new Date('2026-12-30T08:00:00+01:00') }) // un mensaje sube de prioridad con las horas: con hora fija el orden es siempre el mismo
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.centro-cola').waitFor()
  // el Radar y la jornada cuentan lo mismo
  const total = (await p.locator('.centro-prisas dd').allInnerTexts()).reduce((a, b) => a + Number(b), 0); assert.equal(await p.locator('.cola-grupo').first().innerText(), 'Urgente'); await p.getByRole('link', { name: 'Empezar jornada' }).click(); await una.waitFor(); assert.equal(await quedan(), total); await foto('jornada')
  // primero la molestia, sin borrador escrito
  assert.match(await que(), /Carmen Soto\|revision/); const D = decidir(una); await D.listo(); assert.equal(await D.caja.inputValue(), ''); assert.ok(await D.aprueba.isDisabled()); await una.getByText('Mensaje sin leer', { exact: true }).waitFor()
  // una sola aprobación contesta la revisión y deja leído lo que escribió por el chat
  let q = await que(); await D.atiende('Para el press y cuéntame dónde te duele.'); await D.aprueba.click(); await cambia(q); assert.match(await que(), /^Carmen Soto/, 'sigue con la misma persona'); assert.equal(await quedan(), total - 2)
  // salir a resolverla en su sitio y volver con un toque
  q = await que(); await una.getByRole('link', { name: 'Corregir la serie' }).click(); const v = p.locator('.jor-vuelve'); await p.getByRole('button', { name: 'Salir del estudio' }).click(); await una.waitFor(); assert.equal(await que(), q)
  await una.getByRole('button', { name: 'Para luego' }).click(); await cambia(q); q = await que(); assert.match(q, /^Elena Navas/); await foto('jornada-mensaje')
  // abrirla no marca nada como leído. Pide algo en su revisión: sin contestarlo no se puede aprobar
  await D.listo(); await una.getByText('Mensaje sin leer', { exact: true }).waitFor(); await una.getByRole('heading', { name: 'Te pide algo' }).waitFor(); assert.ok(await D.aprueba.isDisabled()); assert.equal(await quedan(), total - 2); await D.caja.fill('Cámbiala por la hack y me cuentas.'); await D.aprueba.click(); await cambia(q); assert.equal(await quedan(), total - 4); q = await que()
  // deshacer un descarte
  await una.getByRole('button', { name: 'Descartar' }).click(); await cambia(q); assert.equal(await quedan(), total - 5); await p.getByRole('button', { name: 'Deshacer' }).last().click(); await p.waitForFunction((n) => document.querySelector('.tanda-cab h1').innerText.includes(n), String(total - 4))
  // cerrar y volver: sigue por donde iba
  q = await que(); await p.reload(); await una.waitFor(); assert.equal(await que(), q); assert.equal(await quedan(), total - 4); await va('/equipo'); await p.getByRole('link', { name: 'Seguir la jornada' }).click(); await una.waitFor(); assert.equal(await que(), q)
  // en otra pantalla, un botón lleva de vuelta
  for (let i = 0; i < 3 && !await una.getByRole('link', { name: 'Ver las medidas' }).count(); i++) { q = await que(); await una.getByRole('button', { name: 'Para luego' }).click(); await cambia(q) }
  await una.locator('.jor-hace, .tanda-escribe').first().waitFor(); { await una.getByRole('link', { name: 'Ver las medidas' }).click(); await v.waitFor(); await foto('jornada-vuelve'); assert.match(await v.innerText(), /Hecho/, 'abrir las medidas las da por vistas'); await v.getByRole('link').click(); await una.waitFor(); assert.equal(await quedan(), total - 5); q = await que() }
  // posponer con fecha
  await una.getByRole('button', { name: 'Posponer' }).click(); await p.getByRole('dialog').getByRole('button', { name: /En tres días/ }).click(); await cambia(q); assert.equal(await quedan(), total - 6)
  // el resto, para luego, hasta llegar al final; y se puede retomar
  for (let i = 0; i < 40 && await una.count(); i++) { q = await que(); const b = una.getByRole('button', { name: 'Para luego' }); if (await b.count()) await b.click(); else { await una.getByRole('button', { name: 'Posponer' }).click(); await p.getByRole('dialog').getByRole('button', { name: /Mañana/ }).click() } await cambia(q) }
  await p.getByRole('heading', { name: /Has resuelto 5 cosas/ }).waitFor(); await p.getByText('2 revisiones').first().waitFor(); await foto('jornada-fin'); await p.getByRole('button', { name: /^Seguir con/ }).click(); await una.waitFor()
  // ha salido una respuesta, una vez, y ningún mensaje de más
  const mios = await p.evaluate(async () => { const db = await new Promise((si) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => si(q.result) }), ms = await new Promise((si) => { const q = db.transaction('registros').objectStore('registros').getAll(); q.onsuccess = () => si(q.result) }); db.close(); return ms.filter((m) => m.clase === 'respuesta' && /por la hack y me cuentas/.test(m.datos.texto)).length }); assert.equal(mios, 1)
  // los tiempos quedan medidos, sin nombres
  const t = await p.evaluate(() => Object.entries(localStorage).filter(([k]) => /^sayago-(tiempos|jornada)/.test(k)).map(([, v]) => v).join()); assert.doesNotMatch(t, /Carmen|Elena|hombro/); await va('/planificar'); await p.locator('.tiempos summary').click(); await p.locator('.tiempos').getByText('Se queda en este dispositivo').waitFor(); await foto('tiempos')
}, { tres: false })
await fin()
