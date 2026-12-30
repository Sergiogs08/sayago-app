/* Pasar de una persona a otra sin salir del apartado, con botón y con teclado, y la hoja de atajos. Cuenta los pasos: antes eran volver, buscar a la siguiente y abrir otra vez su apartado. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('personas', async ({ p, movil, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor()
  const ruta = () => new URL(p.url()).pathname, ir = async (r) => { await p.evaluate((x) => { history.pushState({}, '', x); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.locator('.sujeto').waitFor() }, quien = () => p.locator('.sujeto-nombre .nombre').innerText()
  for (const q of ['dieta', 'rutina', 'progreso/peso']) { await ir('/equipo/a01/' + q); const n = await quien(); await p.getByRole('button', { name: /^Persona siguiente/ }).click(); await p.waitForFunction((x) => document.querySelector('.sujeto-nombre .nombre')?.textContent !== x, n); assert.match(ruta(), new RegExp(`^/equipo/(?!a01)[^/]+/${q}$`)); await p.getByRole('button', { name: /^Persona anterior/ }).click(); await p.waitForFunction((x) => document.querySelector('.sujeto-nombre .nombre')?.textContent === x, n); assert.equal(ruta(), '/equipo/a01/' + q) }
  await foto('personas')
  if (movil) return
  await p.keyboard.press('j'); await p.waitForURL(/\/equipo\/(?!a01)[^/]+\/progreso\/peso$/); await p.keyboard.press('k'); await p.waitForURL(/a01\/progreso\/peso$/); await p.keyboard.press('3'); await p.waitForURL(/a01\/dieta$/); await p.keyboard.press('Alt+2'); await p.waitForURL(/\/clientes$/)
  // escribiendo no salta nada
  await ir('/equipo/a01'); await p.getByLabel('Nota nueva').fill('jk3'); await p.getByLabel('Nota nueva').press('j'); assert.equal(ruta(), '/equipo/a01'); await p.getByLabel('Nota nueva').blur(); await p.keyboard.press('?'); await p.getByRole('dialog', { name: 'Atajos de teclado' }).waitFor(); await foto('atajos')
}, { tres: false })
await fin()
