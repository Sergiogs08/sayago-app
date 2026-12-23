/* Registro de series en la demostración: rellena con la última vez, repetir es un toque, ajustar no guarda, marca, corrección y recarga. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('series', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click()
  await p.getByRole('link', { name: 'Entreno', exact: true }).click()
  if (await p.getByRole('button', { name: /^Empezar/ }).count() === 0) await p.locator('.fila-boton').first().click()
  await p.getByRole('button', { name: /^Empezar/ }).first().click(); await p.locator('.losa').waitFor()
  const val = () => p.locator('.valor input').evaluateAll((e) => e.map((x) => x.value)), G = p.locator('.guardar'), hechas = () => p.locator('.series tbody button').count()
  const ref = async (i) => { const m = (await p.locator('.series tbody tr').nth(i).locator('td').nth(2).innerText()).match(/([\d.,]+) × (\d+)(?: RIR (\d+))?/); return [m[1], m[2], m[3] ?? ''] }
  const saltar = async () => { await p.waitForTimeout(700); await G.click(); await p.getByText('Guardar serie', { exact: true }).waitFor() }
  const r1 = await ref(0); assert.deepEqual(await val(), r1); assert.equal(await hechas(), 0); await foto('serie')
  // Repetir: un toque (y un doble toque no guarda dos)
  await G.dblclick(); await p.getByText('Serie guardada').waitFor(); await p.waitForTimeout(300); assert.equal(await hechas(), 1); await foto('guardada')
  await p.getByText(/^Descanso \d:\d\d$/).waitFor(); await foto('descanso')
  const antes = await G.innerText(); await p.getByRole('button', { name: '+15 s' }).click(); assert.notEqual(await G.innerText(), antes)
  const r2 = await ref(1); assert.deepEqual(await val(), r2); await saltar(); assert.equal(await hechas(), 1)
  // Ajustar no guarda; al recargar sigue la serie 1 y se descarta el ajuste
  await p.getByRole('button', { name: 'Subir kilos' }).click(); assert.notEqual((await val())[0], r2[0]); assert.equal(await hechas(), 1)
  await p.reload(); await p.locator('.losa').waitFor(); assert.equal(await hechas(), 1); assert.deepEqual(await val(), r2)
  // Marca nueva, escribiendo el peso
  await p.getByRole('textbox', { name: 'Kilos' }).fill('300'); await p.locator('.cab').click(); await G.click(); await p.getByRole('status').filter({ hasText: /mejor marca|mayor peso/ }).waitFor(); await foto('marca'); assert.equal(await p.locator('.marca-nueva').count(), 1)
  // Corregirla quita la marca
  await p.waitForTimeout(700); await p.getByRole('button', { name: 'Corregir serie 2' }).click(); await p.getByRole('textbox', { name: 'Kilos' }).fill('20'); await p.locator('.cab').click(); await G.click()
  await p.locator('.marca-nueva').waitFor({ state: 'detached' }); assert.equal(await hechas(), 2)
  // Cambiar de ejercicio y vídeo: no se descarga hasta abrirlo
  const pedidos = []; p.on('request', (r) => r.url().includes('.mp4') && pedidos.push(r.url()))
  await p.waitForTimeout(300); assert.equal(pedidos.length, 0)
  await p.getByRole('button', { name: /^Ver ejecución/ }).click(); await p.locator('video').waitFor(); const v = await p.locator('video').evaluate((e) => ({ l: e.loop, m: e.muted, t: e.querySelector('track')?.srclang })); assert.deepEqual(v, { l: true, m: true, t: 'es' }); await p.getByText('CC BY-SA 4.0').first().waitFor(); await p.waitForTimeout(500); await foto('video'); assert.ok(pedidos.length >= 1)
  await p.getByRole('button', { name: 'Cerrar' }).click()
  await p.getByRole('button', { name: 'Ejercicio siguiente' }).click(); await p.getByText(/^2 de/).waitFor()
  // Terminar y comprobar que queda tras recargar
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('button', { name: '8', exact: true }).click(); await p.getByText('Entreno guardado.').waitFor()
  await p.reload(); await p.getByRole('link', { name: 'Progreso', exact: true }).click(); await p.getByRole('button', { name: 'Sesiones' }).click(); await p.getByText('esfuerzo 8').first().waitFor()
}, { tres: false })
await fin()
