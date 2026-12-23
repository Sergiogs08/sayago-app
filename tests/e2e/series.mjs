import { assert, enCada, fin, URL_ } from './comun.mjs'
const tres = !process.argv.includes('--sin3d')
await enCada('series', async ({ p, foto, escena }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await escena('hoy'); await foto('hoy')
  await p.getByRole('link', { name: 'Entreno', exact: true }).click(); await escena('entreno'); await foto('entreno')
  if (await p.getByRole('button', { name: /^Empezar/ }).count() === 0) await p.locator('.fila-boton').first().click()
  await p.getByRole('button', { name: /^Empezar/ }).first().click(); await p.locator('.serie-actual').waitFor()
  await p.waitForTimeout(tres ? 4000 : 200)
  const val = () => p.locator('.paso input').evaluateAll((e) => e.map((x) => x.value))
  const ref = async (i) => (await p.locator('.series tbody tr').nth(i).locator('td').nth(2).innerText()).match(/([\d.,]+) × (\d+)(?:, RIR (\d+))?/)
  // Llega rellena con la última vez y todavía no hay nada guardado
  const r1 = await ref(0); assert.deepEqual(await val(), [r1[1], r1[2], r1[3] ?? '']); assert.equal(await p.locator('.series tbody button').count(), 0)
  await foto('serie')
  // Repetir: un toque (y un doble toque no guarda dos)
  await p.locator('.hecha').dblclick(); await p.locator('.descanso').waitFor()
  await p.waitForTimeout(300); assert.equal(await p.locator('.series tbody button').count(), 1)
  const r2 = await ref(1); assert.deepEqual(await val(), [r2[1], r2[2], r2[3] ?? ''])
  // Ajustar no guarda; al recargar sigue la serie 1 y se descarta el ajuste
  await p.getByRole('button', { name: 'Subir Kg' }).click(); await p.waitForTimeout(150); assert.notEqual((await val())[0], r2[1]); assert.equal(await p.locator('.series tbody button').count(), 1)
  await p.reload(); await p.locator('.descanso').waitFor(); assert.equal(await p.locator('.series tbody button').count(), 1); assert.deepEqual(await val(), [r2[1], r2[2], r2[3] ?? ''])
  // Marca nueva
  await p.getByLabel('Kg').or(p.getByLabel('Lastre (kg)')).first().fill('300'); await p.waitForTimeout(700); await p.locator('.hecha').click()
  await p.getByRole('status').filter({ hasText: /mejor marca|mayor peso/ }).waitFor(); await foto('marca')
  assert.equal(await p.locator('.marca-nueva').count(), 1)
  // Corregirla quita la marca
  await p.getByRole('button', { name: 'Corregir serie 2' }).click(); await p.locator('.paso input').first().fill('20'); await p.waitForTimeout(700); await p.locator('.hecha').click()
  await p.locator('.marca-nueva').waitFor({ state: 'detached' })
  // Terminar y comprobar que queda tras recargar
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); await p.getByRole('button', { name: '8', exact: true }).click(); await p.getByText('Entreno guardado.').waitFor()
}, { tres })
await fin()
