/* Registro de series en la demostración: rellena con la última vez, repetir es un toque, ajustar no guarda, marca, corrección y recarga. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('series', async ({ p, foto, w }) => {
  await p.goto(URL_); if (process.env.TEMA) { await p.evaluate((t) => localStorage.setItem('sayago-preferencias', JSON.stringify({ tema: t })), process.env.TEMA); await p.reload() } await p.getByText('Entrar como atleta').click()
  await p.getByRole('link', { name: 'Entreno', exact: true }).click()
  if (await p.getByRole('button', { name: /^Empezar/ }).count() === 0) await p.locator('.fila-boton').first().click()
  await p.getByRole('button', { name: /^Empezar/ }).first().click(); await p.locator('.losa').waitFor()
  const val = () => p.locator('.valor input').evaluateAll((e) => e.map((x) => x.value)), G = p.locator('.guarda-rir .pide').first(), hechas = () => p.locator('.series .hecha').count()
  const ref = async (i) => { const m = (await p.locator('.series tbody tr').nth(i).locator('td').nth(2).innerText()).match(/([\d.,]+) × (\d+)(?: RIR (\d+))?/); return [m[1], m[2]] }
  const saltar = async () => { await p.getByRole('button', { name: 'Saltar' }).click(); await p.locator('.guarda-rir').waitFor() }, reloj = p.locator('.descanso [role=timer] b')
  const r1 = await ref(0); assert.deepEqual(await val(), r1); assert.equal(await hechas(), 0); await foto('serie')
  // Las barras de series van en una línea, dentro de la losa y sin pisar los mandos
  const barras = await p.locator('.cab').evaluate((c) => { const k = [...c.querySelectorAll('.pasos > *')].map((e) => e.getBoundingClientRect()), l = c.closest('.losa').getBoundingClientRect(), m = document.querySelector('.losa .mando').getBoundingClientRect(); return { n: k.length, linea: Math.max(...k.map((r) => r.top)) - Math.min(...k.map((r) => r.top)), dentro: c.getBoundingClientRect().top >= l.top, libre: Math.max(...k.map((r) => r.bottom)) <= m.top } }); assert.ok(barras.n === 4 && barras.linea < 6 && barras.dentro && barras.libre, JSON.stringify(barras))
  // Nada tapa ni recorta el botón principal
  assert.ok(await G.evaluate((e) => { const r = e.getBoundingClientRect(); return [[.5, .04], [.5, .96], [.1, .5]].every(([x, y]) => { const q = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return q && e.contains(q) }) }), 'botón tapado')
  // Repetir: un toque (y un doble toque no guarda dos)
  await G.dblclick(); await p.getByText('Serie guardada').waitFor(); await p.waitForTimeout(300); assert.equal(await hechas(), 1); await foto('guardada')
  await reloj.waitFor(); await foto('descanso'); const seg = async () => { const [m, s] = (await reloj.innerText()).split(':'); return m * 60 + +s }
  const t0 = Date.now(), antes = await seg(); await p.getByRole('button', { name: 'Añadir 15 segundos' }).click(); const mas = await seg(), t1 = Date.now(), van = (t1 - t0) / 1000; assert.ok(mas <= antes + 15 && mas >= antes + 15 - van - 1.1, `sumar 15: de ${antes} a ${mas} en ${van} s`)
  await p.getByRole('button', { name: 'Quitar 15 segundos' }).click(); const menos = await seg(), van2 = (Date.now() - t1) / 1000; assert.ok(menos <= mas - 15 + 1 && menos >= mas - 15 - van2 - 1.1, `quitar 15: de ${mas} a ${menos} en ${van2} s`)
  const r2 = await ref(1); assert.deepEqual(await val(), r2); await saltar(); assert.equal(await hechas(), 1)
  // Ajustar no guarda; al recargar sigue la serie 1 y se descarta el ajuste
  await p.getByRole('button', { name: 'Subir kilos' }).click(); assert.notEqual((await val())[0], r2[0]); assert.equal(await hechas(), 1)
  await p.reload(); await p.locator('.losa').waitFor(); assert.equal(await hechas(), 1); assert.deepEqual(await val(), r2)
  // Una serie guardada sin querer se deshace de un toque, para el descanso y todavía se puede recuperar
  await G.click(); await reloj.waitFor(); assert.equal(await hechas(), 2); await p.getByRole('button', { name: 'Deshacer', exact: true }).click(); await p.waitForFunction(() => document.querySelectorAll('.series .hecha').length === 1); await p.locator('.guarda-rir').waitFor(); if (w < 500) await foto('deshecha') // en grande la captura tarda más de lo que dura el aviso
  await p.getByRole('button', { name: 'Recuperar' }).dispatchEvent('click'); await p.waitForFunction(() => document.querySelectorAll('.series .hecha').length === 2); await p.getByRole('button', { name: 'Borrar serie 2' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Borrar serie' }).click(); await p.waitForFunction(() => document.querySelectorAll('.series .hecha').length === 1)
  // Marca nueva, escribiendo el peso
  await p.getByRole('textbox', { name: 'Kilos' }).fill('300'); await p.locator('.cab').click(); await G.click()
  await p.getByRole('heading', { name: '¿Seguro que son 300 kg?' }).waitFor(); assert.equal(await hechas(), 1); await p.waitForTimeout(350); await foto('duda'); await p.getByRole('button', { name: 'Corregir el peso' }).click(); await p.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Kilos', null, { timeout: 4000 })
  // Un peso alto pero posible no pregunta y sí es marca. Sin cruzar un escalón, basta un aviso
  await p.getByRole('textbox', { name: 'Kilos' }).fill('74'); await p.locator('.cab').click(); await G.click(); await p.getByRole('status').filter({ hasText: /mejor marca|mayor peso/ }).waitFor(); await foto('marca'); assert.equal(await p.locator('.marca-nueva').count(), 1)
  // Corregirla quita la marca
  await reloj.waitFor(); await p.getByRole('button', { name: 'Editar', exact: true }).click(); await p.waitForTimeout(350); await foto('editar'); await p.getByRole('textbox', { name: 'Kilos' }).fill('70'); await p.locator('.cab').click(); await p.getByRole('button', { name: 'Guardar', exact: true }).click()
  await p.locator('.marca-nueva').waitFor({ state: 'detached' }); assert.equal(await hechas(), 2)
  // Borrarla pide confirmación y queda borrada tras recargar
  await p.waitForTimeout(650); await p.getByRole('button', { name: 'Borrar serie 2' }).click(); await p.waitForTimeout(350); await foto('tabla'); await p.getByRole('dialog').getByRole('button', { name: 'Borrar serie' }).click(); await p.getByText('Serie borrada.').waitFor(); assert.equal(await hechas(), 1); await p.reload(); await p.locator('.losa').waitFor(); assert.equal(await hechas(), 1)
  // La demostración en 3D usa la figura que ya está en la serie, carga los kilos de la serie y puede devolver otros
  await p.locator('.vivo[data-listo]').waitFor(); const pedidos = []; p.on('request', (r) => /\/maniqui\/(?!foto)/.test(r.url()) && !/\/src\//.test(r.url()) && pedidos.push(r.url())); await p.waitForTimeout(300); assert.equal(pedidos.length, 0); const puesto = (await val())[0]
  await p.getByRole('button', { name: /^Ver ejecución/ }).click(); await p.locator('.demo-escena[data-listo]').waitFor(); assert.deepEqual(pedidos, [], 'el 3D ya cargado no se vuelve a descargar'); assert.equal(await p.locator('.demo-peso b').innerText(), `${puesto} kg`); await p.waitForTimeout(1500); await foto('demo')
  // se mira lo que se ve en pantalla, no el lienzo por dentro: el lienzo no guarda el fotograma, para no copiarlo en cada uno
  const vista = (await p.locator('.demo-escena canvas').screenshot()).toString('base64'), color = await p.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const t = document.createElement('canvas'); t.width = 60; t.height = 60; const x = t.getContext('2d'); x.drawImage(i, 0, 0, 60, 60); const q = x.getImageData(0, 0, 60, 60).data, s = new Set(); for (let k = 0; k < q.length; k += 4) s.add((q[k] >> 4) + ',' + (q[k + 1] >> 4) + ',' + (q[k + 2] >> 4)); return s.size }, vista); assert.ok(color > 20, `la escena está vacía (${color} colores)`)
  await p.getByRole('button', { name: 'Ver con más peso' }).click(); const otro = (await p.locator('.demo-peso b').innerText()).replace(' kg', ''); assert.notEqual(otro, puesto); await p.getByRole('button', { name: `Poner ${otro} kg en mi serie` }).click(); await p.locator('.demo-escena').waitFor({ state: 'detached' }); assert.equal((await val())[0], otro)
  await p.getByRole('button', { name: 'Ejercicio siguiente' }).click(); await p.getByText(/^2 de/).waitFor()
  // Terminar y comprobar que queda tras recargar
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('button', { name: '8', exact: true }).click(); await p.getByRole('button', { name: 'Terminar', exact: true }).click(); await p.getByText(/^Sesión parcial guardada, \d+ de \d+ series\.$/).waitFor()
  await p.reload(); await p.getByRole('link', { name: 'Entreno', exact: true }).click(); await p.locator('.vistas').getByRole('link', { name: 'Sesiones' }).click(); await p.getByText('esfuerzo 8').first().waitFor()
}, { tres: false })
await fin()
