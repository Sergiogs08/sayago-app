/* Vista sencilla y completa: cambia lo que se enseña, nunca lo guardado. El orden de lo que se anota, deshacer, lo que recomienda el preparador y que Hoy y Entreno propongan la misma sesión en un día de descanso.
   Uso: URL_APP=… node tests/e2e/sencilla.mjs */
import { assert, enCada, fin, URL_ } from './comun.mjs'
const ve = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(300) }
const datos = (p) => p.evaluate(async () => { const db = await new Promise((s) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => s(q.result) }), rs = await new Promise((s) => { const q = db.transaction('registros').objectStore('registros').getAll(); q.onsuccess = () => s(q.result) }); db.close(); return JSON.stringify(rs.map((r) => [r.id, r.datos]).sort()) })
await enCada('vista', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.registros').waitFor(); const antes = await datos(p)
  const kcal = async () => { await ve(p, '/dieta'); await p.locator('.toca, .heroe').first().waitFor(); return (await p.locator('main').innerText()).match(/\d kcal/g)?.length ?? 0 }
  const poco = await kcal(); await ve(p, '/ajustes'); await p.getByText('Es la que te recomienda tu preparador.').waitFor(); await p.getByRole('group', { name: 'Cuánto quieres ver' }).or(p.getByRole('radiogroup', { name: 'Cuánto quieres ver' })).first().getByText('Completa', { exact: true }).click()
  const mucho = await kcal(); assert.ok(mucho > poco, `la completa enseña más cifras: ${poco} → ${mucho}`); await foto('completa'); await p.reload(); await p.locator('.nav').waitFor(); assert.equal(await kcal(), mucho, 'la vista elegida sigue al volver a abrir')
  await ve(p, '/ajustes'); await p.getByText('Sencilla', { exact: true }).first().click(); assert.equal(await kcal(), poco); assert.equal(await datos(p), antes, 'cambiar de vista no toca ni un dato')
  // el orden de lo que se anota
  await ve(p, '/hoy'); const orden = () => p.locator('.registros li button > span:first-child').allInnerTexts(), de = await orden(); await ve(p, '/ajustes'); await p.getByRole('button', { name: `Subir ${de[1].toLowerCase()}` }).click(); await ve(p, '/hoy'); assert.deepEqual((await orden()).slice(0, 2), [de[1], de[0]])
  await ve(p, '/ajustes'); await p.getByRole('button', { name: 'Como venía' }).click(); await ve(p, '/hoy'); assert.deepEqual(await orden(), de); assert.equal(await datos(p), antes, 'ordenar tampoco')
  // apuntar y deshacer deja el día como estaba
  const agua = p.locator('.registros button').filter({ hasText: 'Agua' }), sin = await agua.innerText(); await agua.click(); await p.waitForFunction((t) => [...document.querySelectorAll('.registros button')].find((e) => e.innerText.includes('Agua'))?.innerText !== t, sin); const des = p.getByRole('button', { name: 'Deshacer' }); await des.click(); await p.waitForFunction((t) => [...document.querySelectorAll('.registros button')].find((e) => e.innerText.includes('Agua'))?.innerText === t, sin)
}, { tres: false })
await enCada('descanso', async ({ p }) => {
  // la demostración siempre siembra un día de entreno: se siembra hoy y se abre en los días siguientes hasta dar con uno de descanso
  const D = (n) => new Date(Date.UTC(2026, 11, 30 + n, 9)); await p.clock.install({ time: D(0) }); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.hoy-cab').waitFor(); let hay = false
  for (let n = 1; n < 7 && !hay; n++) { await p.clock.setSystemTime(D(n)); await p.reload(); await p.locator('.hoy-cab').waitFor(); hay = /Hoy\s+descansas/i.test((await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' ')) }
  assert.ok(hay, 'hay un día de descanso en la semana')
  const t = (await p.locator('.hoy-cab').innerText()).replace(/\s+/g, ' '), sig = t.match(/(?:Mañana, |Lo siguiente es )([^.,]+)/)?.[1]; assert.ok(sig, t); await ve(p, '/entreno'); const h = (await p.locator('main h1').first().innerText()).replace(/\s+/g, ' '); assert.equal(h.trim().toLowerCase(), sig.trim().toLowerCase(), 'Hoy y Entreno proponen la misma sesión')
}, { tres: false, tamanos: [[390, 844]] })
await enCada('recomendada', async ({ p }) => {
  await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como preparador' }).click(); await p.locator('.nav').waitFor(); await ve(p, '/equipo/a01/ficha'); await p.getByLabel('De entrada ve').selectOption('completa'); await p.getByRole('button', { name: /^Guardar/ }).first().click(); await p.waitForTimeout(600)
  await ve(p, '/ajustes'); const salir = p.getByRole('button', { name: /^Salir de la demo/ }); await salir.first().click(); await p.getByRole('button', { name: 'Entrar como atleta' }).click(); await p.locator('.nav').waitFor(); await ve(p, '/ajustes'); await p.getByText('También cifras, análisis y herramientas. Es la que te recomienda tu preparador.').waitFor()
}, { tres: false, tamanos: [[390, 844]] })
await fin()
