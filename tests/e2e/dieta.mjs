// Dieta cerrada: qué toca a cada hora, alternativas del plan, deshacer, vista sencilla y completa, y el editor del preparador. Uso: ANCHO=390 node tests/e2e/dieta.mjs
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('dieta', async ({ p, foto }) => {
  const boton = (name, o = {}) => p.getByRole('button', { name, ...o }), D = p.locator('dialog'), ve = async (q) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, q); await p.waitForTimeout(250) }
  const vista = (v) => p.evaluate((v) => { const k = 'sayago-preferencias', q = JSON.parse(localStorage.getItem(k) ?? '{}'); localStorage.setItem(k, JSON.stringify({ ...q, vista: v })) }, v)
  await p.clock.install({ time: new Date('2026-12-30T13:00:00') }); await p.goto(URL_); await vista('completa'); await p.reload(); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); await ve('/dieta')
  // A la una toca la comida, no el desayuno; y lo que lleva se ve sin desplazar
  await p.getByRole('heading', { name: 'Comida', exact: true, level: 1 }).waitFor(); await p.getByText('Hay una anterior sin marcar').waitFor(); const u = await boton('Ya la he comido').boundingBox(), alto = p.viewportSize().height; assert.ok(u.y + u.height < alto, `el botón queda fuera: ${u.y + u.height} de ${alto}`); await foto('dieta')
  const kcal = async () => +(await p.locator('.heroe-pie b').innerText()).replace(/\D/g, ''), antes = await kcal()
  // Una alternativa del plan: sus gramos, sus calorías y deshacer
  await boton(/^Pasta, /).click(); await D.getByText('Se pesa en crudo').waitFor(); await foto('alimento'); const dif = +(await D.locator('li').filter({ hasText: 'Arroz blanco' }).locator('.suave.chica').innerText()).match(/−(\d+) kcal/)[1]
  await boton('Hoy Arroz blanco').click(); await boton(/^Arroz blanco, \d+ gramos/).waitFor(); assert.ok(Math.abs(antes - dif - await kcal()) <= 1, `${antes} − ${dif} no es ${await kcal()}`)
  await boton('Deshacer').click(); await boton(/^Pasta, /).waitFor(); assert.equal(await kcal(), antes)
  await boton(/^Pasta, /).click(); await boton('Hoy Arroz blanco').click(); await boton(/^Arroz blanco/).waitFor(); const conArroz = await kcal()
  // Marcar suma lo que ha comido de verdad y sobrevive a recargar
  const suya = +(await p.locator('.toca p.num').innerText()).match(/([\d.]+) kcal/)[1].replace('.', ''); await boton('Ya la he comido').click(); await p.getByText('Comida, hecha').waitFor(); assert.ok(Math.abs(conArroz - suya - await kcal()) <= 1); await p.waitForTimeout(300)
  await p.reload(); await p.locator('.resto-dia').waitFor(); assert.ok(Math.abs(conArroz - suya - await kcal()) <= 1, 'no sobrevive a recargar'); await p.locator('.resto-dia .fila-boton').filter({ hasText: 'Comida' }).click(); await boton(/^Arroz blanco/).waitFor()
  // Con la vista sencilla no hay macros de entrada, pero siguen a un toque; los datos son los mismos
  await vista('sencilla'); await p.reload(); await p.locator('.resto-dia').waitFor(); assert.equal(await p.locator('.macros').count(), 0); await p.getByText('1 de 4 comidas').waitFor(); await boton(/^Calorías y macros/).click(); await p.locator('.macros').waitFor(); await foto('dieta-sencilla')
  // Semana y compra tienen su pestaña y su dirección
  await p.locator('.vistas').getByRole('link', { name: 'Semana' }).click(); await p.getByRole('link', { name: /^Jueves/ }).click(); await p.waitForFunction(() => location.search.startsWith('?dia=2026-12-31')); await p.getByText('Mañana, ').waitFor(); await p.locator('.vistas').getByRole('link', { name: 'Compra' }).click(); await p.getByRole('checkbox').first().waitFor()
  // El preparador: alternativa con su equivalencia, huevos enteros y aviso de alergias
  await p.goto(URL_ + 'ajustes'); await boton(/^(Salir|Cerrar sesión)/).last().click(); await p.getByText('Entrar como preparador').click(); await p.locator('nav').first().waitFor(); await p.goto(URL_ + 'equipo/a01/dieta'); await boton('Modificar la dieta').click()
  await boton(/^Martes/).first().click(); await p.locator('.fila-boton').filter({ hasText: 'Desayuno' }).first().click(); const g = p.getByLabel('Gramos de Huevo', { exact: true }); await g.fill('90'); await p.getByText('No sale con huevos enteros.').waitFor(); await boton('2 huevos, 120 g').click(); assert.equal(await g.inputValue(), '120')
  await boton('Dejar que cambie Pan integral por otro').click(); await D.getByRole('searchbox').or(D.getByRole('textbox')).first().fill('patata'); await D.locator('.fila-boton').filter({ hasText: /^Patata/ }).first().click(); await p.getByLabel('Gramos de Patata, en vez de Pan integral').waitFor(); await foto('editor-cambio'); assert.ok(+(await p.getByLabel('Gramos de Patata, en vez de Pan integral').inputValue()) > 150)
}, { tres: false })
await fin()
