// Preparación con más de un deporte, de punta a punta: el archivo entra una sola vez, se aprueba, dos sesiones el mismo martes van cada una por su lado y las marcas cuentan solo si valen
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assert, enCada, fin, URL_ } from './comun.mjs'
import { muestra } from '../../src/datos/muestraBloque.ts'

const dir = mkdtempSync(join(tmpdir(), 'hib-')), json = join(dir, 'bloque.json'), csv = join(dir, 'tabla.csv'), malo = join(dir, 'malo.json')
writeFileSync(json, JSON.stringify(muestra())); writeFileSync(malo, '{"version": 1, "gym": ['); writeFileSync(csv, '\uFEFFDía;Tipo;Sesión;Ejercicio;Semana 1;Semana 2\nLunes;Gimnasio;Fuerza;Press banca;3 × 8 RIR 3;4 × 8 RIR 2\nSábado;Pista;Pista;;6 × 200 m a RPE 6;5 × 400 m a RPE 7\n')
const MARTES = '2027-01-05T17:30:00+01:00'
const ir = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(250) }
const entra = async (p, q) => { await p.getByRole('button', { name: `Entrar como ${q}` }).click(); await p.locator('.nav').waitFor() }
const sale = async (p) => { await p.evaluate(() => localStorage.setItem('sayago-salida', '1')); await p.evaluate(() => localStorage.removeItem('sayago-acceso')); await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/acceso/.test(k)) localStorage.removeItem(k) }); await p.goto(URL_) }
const tx = async (l) => (await l.innerText()).replace(/\s+/g, ' ')
const abre = async (p, f) => { await ir(p, '/equipo/a01/rutina'); await p.getByRole('button', { name: /^(Empezar otra|Crear la) rutina$/ }).click(); await p.getByRole('button', { name: /^Traer una planificación completa/ }).click(); await p.locator('dialog input[type=file]').setInputFiles(f) }

await enCada('importar-y-entrenar', async ({ p, foto }) => {
  await p.clock.setSystemTime(new Date(MARTES)); await p.goto(URL_)
  // un cliente de siempre no ve nada de esto
  await entra(p, 'atleta'); await ir(p, '/progreso'); const t0 = await tx(p.locator('.vistas')); assert.ok(!/Pruebas|Carga/.test(t0), t0); await ir(p, '/hoy'); assert.equal(await p.locator('.dia-multi').count(), 0)
  await sale(p); await entra(p, 'preparador'); await ir(p, '/equipo/a01'); assert.ok(!/Preparación/.test(await tx(p.locator('.pestanas'))))
  // un archivo cortado se explica
  await abre(p, malo); await p.getByText('El archivo no es un JSON válido').waitFor()
  await p.locator('dialog input[type=file]').setInputFiles(json); const d = p.locator('dialog'); await d.getByText('Bloque ficticio de validación').waitFor(); const res = await tx(d.locator('.datos')); for (const n of ['31', '186', '18', '15', '35', '3']) assert.ok(new RegExp(`\\b${n}\\b`).test(res), `${n} en ${res}`); await foto('importar-dudas')
  while (await d.getByRole('button', { name: 'Sí, es ese' }).count()) await d.getByRole('button', { name: 'Sí, es ese' }).first().click()
  await d.getByText('Todo lo imprescindible está resuelto.').waitFor(); await d.getByRole('button', { name: 'Contenido' }).click(); for (let i = 0; i < 5; i++) await d.getByRole('button', { name: 'Semana siguiente' }).click(); await d.getByText('Semana 6 de 6').waitFor(); assert.match(await tx(d), /1\.500 m cronometrados/); await foto('importar-contenido')
  await d.getByRole('button', { name: 'Guardar', exact: true }).click(); await foto('importar-guardar'); await d.getByRole('button', { name: 'Crear los borradores' }).click(); await p.getByText('no ve los planes hasta que los apruebes').waitFor()
  await p.getByRole('heading', { name: 'Otras sesiones' }).waitFor(); await foto('borrador')
  // la segunda vez no duplica nada
  await p.evaluate(() => history.pushState({}, '', '/equipo')); const cuenta = () => p.evaluate(async () => { const db = await new Promise((ok) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => ok(q.result) }), xs = await new Promise((ok) => { const q = db.transaction('registros').objectStore('registros').getAll(); q.onsuccess = () => ok(q.result) }); db.close(); return xs.filter((r) => r.atletaId === 'a01' && !r.borrado && ['plan', 'convocatoria', 'referencia', 'nota', 'atleta'].includes(r.clase)).length }), n1 = await cuenta()
  await ir(p, '/equipo/a01/rutina'); await p.locator('main').getByRole('textbox', { name: /Motivo/ }).fill('Primer bloque de la oposición, con carrera y agua.'); await p.getByRole('button', { name: /^Aprobar/ }).last().click(); await p.getByRole('dialog').getByRole('button', { name: /Aprobar|Sí/ }).click({ timeout: 2500 }).catch(() => {}); await p.getByRole('button', { name: 'Modificar la rutina' }).waitFor()
  await abre(p, json); await d.getByText('Bloque ficticio de validación').waitFor(); while (await d.getByRole('button', { name: 'Sí, es ese' }).count()) await d.getByRole('button', { name: 'Sí, es ese' }).first().click(); await d.getByRole('button', { name: 'Guardar', exact: true }).click(); await d.getByText('Ya lo aprobaste. No se vuelve a crear.').waitFor(); await d.getByRole('button', { name: 'Crear los borradores' }).click(); await p.locator('dialog').waitFor({ state: 'detached' }); await p.waitForTimeout(300); assert.equal(await cuenta(), n1, 'importar dos veces no duplica')
  // tabla en CSV
  await abre(p, csv); await d.getByRole('button', { name: 'Contenido' }).click(); assert.match(await tx(d), /6 × 200 m, a RPE 6/); await p.keyboard.press('Escape')
  await ir(p, '/equipo/a01/calendario'); assert.match(await tx(p.locator('.agenda')), /Rodaje.*19:30 Pádel/); await foto('calendario')

  // el martes del atleta: dos sesiones, cada una por su lado
  await sale(p); await entra(p, 'atleta'); await p.locator('.dia-multi').waitFor(); assert.equal(await p.locator('.dia-multi > li').count(), 2); await foto('hoy-dos')
  const hace = async (n, min, rpe) => { await p.locator('.dia-multi .fila-boton', { hasText: n }).click(); await p.getByRole('button', { name: 'Ya la he hecho' }).click(); const g = p.locator('.registro-act'); await g.getByRole('group', { name: 'Esfuerzo de toda la sesión' }).getByRole('button', { name: String(rpe), exact: true }).click(); await g.getByLabel('Duración total, min').fill(String(min)); await g.getByLabel('Duración total, min').blur(); await foto('registro-' + n); await g.getByRole('button', { name: 'Dar por hecha' }).click(); await p.locator('.dia-multi').waitFor() }
  await hace('Rodaje', 30, 3); assert.match(await tx(p.locator('.dia-multi > li').nth(0)), /Hecha/); assert.match(await tx(p.locator('.dia-multi > li').nth(1)), /Por hacer/, 'acabar el rodaje no acaba el pádel'); await hace('Pádel', 60, 6)
  await ir(p, '/carga'); await p.getByRole('button', { name: /Semana del 4 ene/ }).click(); assert.match(await tx(p.locator('main')), /\b450\b/, 'carga del martes'); await foto('carga')
  // marcas: un entreno no es una marca; un ensayo, sí
  await ir(p, '/pruebas'); await p.getByRole('link', { name: 'SEPA', exact: true }).click(); await p.getByRole('link', { name: /Cuerda de 6 metros/ }).click()
  const apunta = async (clase, v) => { await p.getByRole('button', { name: 'Apuntar una marca' }).click(); const q = p.locator('dialog'); await q.getByLabel('Qué ha sido').selectOption({ label: clase }); await q.getByLabel('Tiempo', { exact: true }).fill(v); await q.getByLabel('Tiempo', { exact: true }).blur(); await q.getByRole('button', { name: 'Guardar marca' }).click(); await q.waitFor({ state: 'detached' }) }
  await apunta('Entrenamiento', '11,5'); assert.match(await tx(p.locator('.prueba-cab')), /Sin marca válida/); await apunta('Ensayo completo', '12,01'); assert.match(await tx(p.locator('.prueba-cab')), /Faltan 0,01 s/); await apunta('Ensayo completo', '12'); assert.match(await tx(p.locator('.prueba-cab')), /Justo en el mínimo/); await foto('prueba')
  await ir(p, '/pruebas'); await p.getByRole('link', { name: /Oviedo/ }).click(); await p.getByRole('link', { name: /Buceo 25/ }).click(); await p.getByText('Falta una autorización').waitFor(); assert.equal(await p.getByRole('button', { name: 'Apuntar una marca' }).count(), 0, 'sin autorización no se apunta')
}, { tres: false })

await enCada('cronometro', async ({ p, foto, ctx }) => {
  await p.clock.install({ time: new Date('2027-01-07T18:00:00+01:00') }); const pasa = (s) => p.clock.runFor(s * 1000); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como opositor' }).click(); await pasa(3); await p.locator('.dia-multi').waitFor(); await p.locator('.principal.brasa').click(); await pasa(1); await p.getByRole('button', { name: 'Empezar con cronómetro' }).click(); await pasa(1); await p.locator('.crono').waitFor()
  await pasa(240); await p.getByRole('button', { name: 'He llegado' }).click(); await foto('crono'); const nombre = await tx(p.locator('.crono h1'))
  // se cierra a medias y sin red: al volver, el tiempo se rehace
  await ctx.setOffline(true); await pasa(20); await ctx.setOffline(false); await p.reload(); await pasa(3); await p.getByRole('button', { name: 'Volver al cronómetro' }).click(); await pasa(1); assert.equal(await tx(p.locator('.crono h1')), nombre); const s = await tx(p.locator('.crono-reloj b')); assert.ok(/^0:(2[0-9]|3[0-9])$/.test(s), `sigue contando: ${s}`)
  await p.getByRole('button', { name: 'Acabar' }).click(); await pasa(0.3); await p.getByRole('button', { name: 'Acabar y registrar' }).click(); await pasa(1); await p.locator('.registro-act').waitFor(); await foto('tras-crono')
}, { tres: false })

await enCada('teclear', async ({ p }) => {
  // como en un móvil: tecla a tecla, y pulsando el botón sin salir antes del campo
  await p.clock.setSystemTime(new Date('2027-01-02T18:00:00+01:00')); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como opositor' }).click(); await p.locator('.dia-multi .fila-boton', { hasText: 'Pista' }).click(); await p.getByRole('button', { name: 'Ya la he hecho' }).click()
  const g = p.locator('.registro-act'), escribe = async (l, t) => { await l.focus(); for (const c of t) await p.keyboard.press(c); assert.equal(await l.evaluate((e) => e === document.activeElement), true, `${t}: pierde el foco`) }
  await escribe(g.getByLabel('Distancia, m'), '3200'); await escribe(g.locator('.parciales .tiempo input').first(), '2:31'); await escribe(g.getByLabel('Duración total, min'), '55'); await g.getByRole('button', { name: 'Dar por hecha' }).evaluate((e) => e.click()); await p.locator('.dia-multi').waitFor()
  await p.locator('.dia-multi .fila-boton', { hasText: 'Pista' }).click(); assert.equal(await g.getByLabel('Distancia, m').inputValue(), '3200'); assert.equal(await g.getByLabel('Duración total, min').inputValue(), '55'); assert.equal(await g.locator('.parciales .tiempo input').first().inputValue(), '2:31')
}, { tres: false })

await enCada('variante-corta', async ({ p, foto }) => {
  await p.clock.setSystemTime(new Date('2027-01-08T17:00:00+01:00')); await p.goto(URL_); await p.getByRole('button', { name: 'Entrar como opositor' }).click(); await p.locator('.dia-multi').waitFor(); await p.getByRole('button', { name: 'Elegir otra versión' }).click(); await foto('elegir-version'); await p.locator('dialog').getByRole('button', { name: /Viernes corto/ }).click(); await p.locator('.marcha').waitFor(); assert.match(await tx(p.locator('.sobre-escena .pastilla').first()), /1 de 3/); await p.getByRole('group', { name: /cuánto ha costado/ }).waitFor(); await foto('serie-rpe')
}, { tres: false })
await fin()
