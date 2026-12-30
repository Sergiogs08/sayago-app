/* Pulsaciones de tres tareas de grupo con el equipo inventado de 30. MODO=antes o ahora, URL_APP y ANCHO como en las pruebas. Escribir y elegir en un desplegable cuenta como una pulsación.
   En el «antes» se hacen tres personas de verdad y se multiplica: el camino es el mismo para todas. */
import { createRequire } from 'node:module'
import { siembra } from '../../tests/e2e/equipo30.mjs'
const { chromium } = createRequire('/')('playwright'), MODO = process.env.MODO, U = process.env.URL_APP, W = +(process.env.ANCHO ?? 390)
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: W, height: 844 }, reducedMotion: 'reduce', locale: 'es-ES', timezoneId: 'Europe/Madrid' })).newPage(); p.setDefaultTimeout(9000)
await p.goto(U); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor(); await siembra(p)
let n = 0; const da = async (l) => { n++; await l.click() }, pon = async (l, t) => { n++; await l.fill(t) }, menu = (t) => p.getByRole('link', { name: new RegExp('^' + t) }).last(), h = p.getByRole('dialog'), mide = async (f) => { n = 0; const k = await f(); return { toques: n, ...(k && { por: k }) } }
const NOMBRES = ['Jorge Peña', 'Julia Ramos', 'Kevin Sanz']
const antes = {
  async repartir() { for (const q of NOMBRES) { await da(menu('Clientes')); await da(p.getByRole('link', { name: new RegExp(q) }).first()); await da(p.getByRole('link', { name: /^Ficha/ }).first()); const s = p.getByLabel(/D[ií]a de (la )?revisi[oó]n/i).first(); n++; await s.selectOption('3'); const g = p.getByRole('button', { name: /^Guardar/ }).first(); if (await g.count()) await da(g) } return 3 },
  async escribir() { await da(menu('Mensajes')); for (const q of NOMBRES) { await da(p.getByRole('link', { name: new RegExp(q) }).first()); await pon(p.getByRole('textbox', { name: 'Mensaje' }), 'Hola. ¿Cómo llevas la semana?'); await da(p.locator('form:has(textarea[aria-label="Mensaje"]) button.principal, form:has(textarea[aria-label="Mensaje"]) button[type=submit], form:has(textarea[aria-label="Mensaje"]) button:not([type])').first()); await da(menu('Mensajes')) } return 3 },
  async renovar() { for (const q of ['Rubén Cano', 'Teo Nadal', 'Sonia Vera']) { await da(menu('Planificar')); await da(p.locator('.mapa-fila').filter({ hasText: q })); await da(p.getByRole('button', { name: 'Modificar la rutina' })); await p.getByText('Borrador de rutina').first().waitFor().catch(() => {}); n++ /* la fecha nueva, como mínimo un toque */ } return 3 },
}
const ahora = {
  async repartir() { await da(menu('Planificar')); await da(p.getByRole('button', { name: 'Repartirlas en más días' })); await da(h.getByRole('button', { name: /^Miércoles/ })); await da(h.getByRole('button', { name: /^Viernes/ })); await da(h.getByRole('button', { name: 'Cambiar el día' })); await p.getByText('Cambiado el día de 20').waitFor() },
  async escribir() { await da(menu('Mensajes')); await da(p.getByRole('button', { name: 'Escribir a varios' })); for (const q of NOMBRES) await da(h.getByText(q)); await pon(h.getByRole('textbox'), 'Hola, {nombre}. ¿Cómo llevas la semana?'); await da(h.locator('.principal')); await p.getByText('3 mensajes en camino.').waitFor() },
  async renovar() { await da(menu('Planificar')); await da(p.getByRole('button', { name: 'Preparar los borradores' })); await da(h.locator('.principal')); await p.getByText('4 borradores creados').waitFor() },
}
for (const [k, f] of Object.entries(MODO === 'antes' ? antes : ahora)) console.log(MODO, k, await mide(f).then(JSON.stringify, (e) => 'MAL ' + e.message.slice(0, 700)))
await b.close()
