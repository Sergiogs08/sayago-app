// Dieta flexible de punta a punta: el preparador pone objetivos y aprueba; el atleta busca, apunta, repite y copia; el preparador lo ve. Uso: ANCHO=390 node tests/e2e/nutricion.mjs
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('nutricion', async ({ p, foto }) => {
  const boton = (name, o = {}) => p.getByRole('button', { name, ...o }), D = p.locator('dialog'), cifra = async (s = '.heroe-pie.num') => +(await p.locator(s).first().innerText()).replace(/^\D*([\d.]+).*$/s, '$1').replace('.', '')
  const entrar = async (n, id) => { await p.getByText(n).click(); await p.locator('.nav').waitFor() }, salir = async () => { await p.goto(URL_ + 'ajustes'); await boton(/^(Salir|Cerrar sesión)/).last().click(); await p.getByText('Entrar como atleta').waitFor() }
  await p.goto(URL_); await entrar('Entrar como preparador'); await p.goto(URL_ + 'equipo/a01/dieta'); await boton('Modificar la dieta').click()
  await p.getByRole('group', { name: 'Tipo de dieta' }).getByRole('button', { name: 'Flexible' }).click(); await p.getByRole('region', { name: 'Objetivo' }).waitFor(); await foto('nutri-editor')
  await p.getByLabel(/^Motivo/).fill('Pasamos a dieta flexible: eliges tú qué comer.'); await boton('Aprobar dieta').click(); await p.getByText(/Dieta aprobada/).waitFor()
  await p.goto(URL_ + 'equipo/a01/dieta'); await p.getByText('Su objetivo, dieta flexible').waitFor(); await foto('nutri-coach')
  // Un día suelto con otro objetivo manda sobre la dieta; quitarlo la repone
  await boton('Cambiar un día').click(); const sab = D.getByRole('button', { name: 'Guardar', exact: true }); assert.ok(await sab.isDisabled(), 'sin motivo no se guarda'); await D.getByLabel(/^Motivo/).fill('Recarga'); await D.getByLabel('Calorías', { exact: true }).fill('3100'); await sab.click(); await p.getByText('Recarga').waitFor(); await foto('nutri-excepcion')
  await salir(); await entrar('Entrar como atleta'); await p.goto(URL_ + 'hoy'); await p.getByRole('heading', { name: /^Te quedan/ }).waitFor(); await foto('nutri-hoy')
  await p.goto(URL_ + 'dieta'); await p.locator('.aro-dia').waitFor(); await foto('nutri-vacio')
  // Producto de supermercado, con una errata
  await boton(/^Añadir a /).first().click(); await p.getByLabel('Buscar alimento').fill('yogur griego hacndado'); await D.getByText(/Hacendado/).first().waitFor(); await foto('nutri-busca')
  await D.locator('.selector .fila-boton').first().click(); await D.getByLabel('Cantidad').fill('150'); if (await boton('Son gramos').count()) { assert.ok(await boton('Apuntar', { exact: true }).last().isDisabled() || await cifra('dialog .cuenta-kcal') > 0); await boton('Son gramos').click() } await foto('nutri-ficha'); const v = await cifra('dialog .cuenta-kcal'); assert.ok(v > 0); await boton('Apuntar', { exact: true }).last().click(); await D.waitFor({ state: 'detached' }); await p.waitForTimeout(700)
  assert.equal(await cifra(), v, 'el total no es lo apuntado')
  // De la app, por unidades y de un toque
  await boton('Apuntar', { exact: true }).click(); await p.getByLabel('Buscar alimento').fill('huevo'); await D.locator('.selector .mando').first().click(); await boton(/^Listo, 1/).click(); const v2 = await cifra(); assert.ok(v2 > v, 'el toque rápido no suma')
  await p.waitForTimeout(600); await foto('nutri-dia')
  // Alimento propio con datos que faltan
  await boton('Apuntar', { exact: true }).click(); await p.getByLabel('Buscar alimento').fill('zxqv casera'); await boton('Crear alimento').click(); await p.getByLabel('Calorías').fill('200'); await p.getByLabel('Proteína, g').fill('10'); await boton('Guardar alimento').click(); await D.getByText('Sin dato').first().waitFor(); await D.getByLabel('Cantidad').fill('100'); await boton('Apuntar', { exact: true }).last().click(); await D.waitFor({ state: 'detached' })
  assert.equal(await cifra(), v2 + 200); await p.reload(); await p.locator('.aro-dia').waitFor(); await p.waitForTimeout(300); assert.equal(await cifra(), v2 + 200, 'no sobrevive a recargar')
  // Copiar el día a mañana queda previsto, no comido
  await boton('Copiar o preparar días').click(); await boton(/^Copiar \d cosas/).click(); await p.getByText('kcal por comer').waitFor(); await p.getByText(/^Previsto/).first().waitFor(); assert.equal(await cifra(), 0, 'lo previsto no cuenta'); await p.getByText('Llevas 0 de 3.100').waitFor(); await p.getByText('Recarga').waitFor(); await foto('nutri-manana')
  // Completar: propone, se quita algo que no apetece y se deja previsto; no apunta nada por su cuenta
  const pr = await p.getByText(/^Previsto/).count(); await boton('Completar lo que falta').click(); const nom = () => D.locator('.fila-mas b').allInnerTexts(), a1 = await nom(); assert.ok(a1.length >= 1 && a1.length <= 4, String(a1)); await foto('nutri-completar'); await boton('Otra idea').click(); assert.notDeepEqual(await nom(), a1); const quita = (await nom())[0]; await boton(`${quita}: hoy no`).click(); assert.ok(!(await nom()).includes(quita)); const cuantas = (await nom()).length; await boton('Dejarlo previsto').click(); await D.waitFor({ state: 'detached' }); assert.equal(await p.getByText(/^Previsto/).count(), pr + cuantas); assert.equal(await cifra(), 0)
  // Lo ve el preparador
  await salir(); await entrar('Entrar como preparador'); await p.goto(URL_ + 'equipo/a01/dieta'); { const c = p.locator('details.pliega', { hasText: 'Lo que ha comido' }); await c.waitFor(); if (await c.getAttribute('open') === null) await c.locator('summary').click() } await p.getByText('3 cosas apuntadas').waitFor(); await p.getByText(/Ha apuntado \d de/).waitFor(); await foto('nutri-coach2')
}, { tres: false })
await fin()
