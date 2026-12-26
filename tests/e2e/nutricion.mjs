// Dieta flexible de punta a punta: el preparador pone objetivos y aprueba; el atleta busca, apunta, repite y copia; el preparador lo ve. Uso: ANCHO=390 node tests/e2e/nutricion.mjs
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('nutricion', async ({ p, foto }) => {
  const boton = (name, o = {}) => p.getByRole('button', { name, ...o }), D = p.locator('dialog'), cifra = async (s = '.heroe-pie.num') => +(await p.locator(s).first().innerText()).replace(/^\D*([\d.]+).*$/s, '$1').replace('.', '')
  const entrar = async (n, id) => { await p.getByText(n).click(); await p.locator('.nav').waitFor() }, salir = async () => { await p.goto(URL_ + 'ajustes'); await boton(/^(Salir|Cerrar sesión)/).last().click(); await p.getByText('Entrar como atleta').waitFor() }
  await p.goto(URL_); await entrar('Entrar como preparador'); await p.goto(URL_ + 'equipo/a01/dieta'); await boton('Modificar la dieta').click()
  await p.getByRole('group', { name: 'Tipo de dieta' }).getByRole('button', { name: 'Flexible' }).click(); await p.getByRole('region', { name: 'Objetivo' }).waitFor(); await foto('nutri-editor')
  await p.getByLabel(/^Motivo/).fill('Pasamos a dieta flexible: eliges tú qué comer.'); await boton('Aprobar dieta').click(); await p.getByText(/Dieta aprobada/).waitFor()
  await p.goto(URL_ + 'equipo/a01/dieta'); await p.getByText('Su objetivo, dieta flexible').waitFor(); await foto('nutri-coach')
  await salir(); await entrar('Entrar como atleta'); await p.goto(URL_ + 'hoy'); await p.getByRole('heading', { name: /^Te quedan/ }).waitFor(); await foto('nutri-hoy')
  await p.goto(URL_ + 'dieta'); await p.locator('.aro-dia').waitFor(); await foto('nutri-vacio')
  // Producto de supermercado, con una errata
  await boton(/^Añadir a /).first().click(); await p.getByLabel('Buscar alimento').fill('yogur griego hacndado'); await D.getByText(/Hacendado/).first().waitFor(); await foto('nutri-busca')
  await D.locator('.selector .fila-boton').first().click(); await D.getByLabel('Cantidad').fill('150'); await foto('nutri-ficha'); const v = await cifra('dialog .cuenta-kcal'); assert.ok(v > 0); await boton('Apuntar', { exact: true }).last().click(); await D.waitFor({ state: 'detached' }); await p.waitForTimeout(700)
  assert.equal(await cifra(), v, 'el total no es lo apuntado')
  // De la app, por unidades y de un toque
  await boton('Apuntar', { exact: true }).click(); await p.getByLabel('Buscar alimento').fill('huevo'); await D.locator('.selector .mando').first().click(); await boton(/^Listo, 1/).click(); const v2 = await cifra(); assert.ok(v2 > v, 'el toque rápido no suma')
  await p.waitForTimeout(600); await foto('nutri-dia')
  // Alimento propio con datos que faltan
  await boton('Apuntar', { exact: true }).click(); await p.getByLabel('Buscar alimento').fill('zxqv casera'); await boton('Crear alimento').click(); await p.getByLabel('Calorías').fill('200'); await p.getByLabel('Proteína, g').fill('10'); await boton('Guardar alimento').click(); await D.getByText('Sin dato').first().waitFor(); await D.getByLabel('Cantidad').fill('100'); await boton('Apuntar', { exact: true }).last().click(); await D.waitFor({ state: 'detached' })
  assert.equal(await cifra(), v2 + 200); await p.reload(); await p.locator('.aro-dia').waitFor(); await p.waitForTimeout(300); assert.equal(await cifra(), v2 + 200, 'no sobrevive a recargar')
  // Copiar el día a mañana queda previsto, no comido
  await boton('Copiar o preparar días').click(); await boton(/^Copiar \d cosas/).click(); await p.getByText('kcal por comer').waitFor(); await p.getByText(/^Previsto/).first().waitFor(); assert.equal(await cifra(), 0, 'lo previsto no cuenta'); await foto('nutri-manana')
  // Lo ve el preparador
  await salir(); await entrar('Entrar como preparador'); await p.goto(URL_ + 'equipo/a01/dieta'); await p.getByText('3 cosas apuntadas').waitFor(); await p.getByText(/Ha apuntado \d de/).waitFor(); await foto('nutri-coach2')
}, { tres: false })
await fin()
