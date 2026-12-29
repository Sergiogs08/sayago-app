/* Laboratorio: sin mover nada no hay cuentas repetidas; al mover, salen solo las que cambian; y anotar una prueba no toca el plan */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('laboratorio', async ({ p, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); await p.goto(URL_ + 'equipo/a01/perfil'); await p.getByText('Mueve una cifra y aquí verás qué cambia.').waitFor()
  const filas = p.locator('.labo-tabla > .labo-fila.res'), antes = await filas.count(), probar = p.getByRole('button', { name: 'Probar A' }); assert.equal(await probar.isDisabled(), true)
  for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Bajar energía en la opción A' }).click()
  assert.ok(await filas.count() > antes, 'lo que cambia se ve'); assert.equal(await p.getByText('Mueve una cifra').count(), 0); await p.locator('.labo-igual summary').click(); await p.locator('.labo-igual .res').first().waitFor(); await foto('cambia')
  await p.getByRole('button', { name: 'Empezar de cero' }).click(); assert.equal(await filas.count(), antes); await p.getByRole('button', { name: 'Bajar energía en la opción A' }).click(); await probar.click(); const caja = p.getByRole('dialog'); await caja.getByLabel('Qué esperas que pase, y por qué').fill('Que el ritmo no cambie'); await caja.getByRole('button', { name: 'Anotar prueba' }).click(); await caja.waitFor({ state: 'detached' }); await p.getByRole('heading', { name: 'Pruebas' }).waitFor()
  await p.goto(URL_ + 'equipo/a01/dieta'); await p.locator('main').waitFor(); await p.waitForTimeout(500); assert.equal(await p.getByText(/borrador/i).count(), 0, 'anotar una prueba no crea un plan')
})
await fin()
