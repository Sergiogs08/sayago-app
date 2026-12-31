/* Director's Cut en la demostración: fotograma a fotograma, velocidad, repetición de un tramo, zoom, herramientas, atajos, comparar, sincronizar por dos puntos, transparencia y apaisado.
   La voz y el envío entre cuentas de verdad los prueba estudio.mjs. Uso: npx vite & node tests/e2e/mesa.mjs */
import { assert, enCada, fin, URL_ as U } from './comun.mjs'
const abre = async (p) => { await p.goto(U); await p.getByRole('button', { name: /preparador/i }).click(); await p.locator('.nav').waitFor(); await p.goto(U + 'equipo/a08/estudio/a08-tm5'); await p.waitForFunction(() => document.querySelector('.escenario video')?.readyState >= 2) }, pos = (p) => p.evaluate(() => +document.querySelector('.rail .linea-tiempo').value)

await enCada('mesa', async ({ p, movil, foto }) => {
  const b = (n, exact = true) => p.getByRole('button', { name: n, exact }), t = (k) => p.keyboard.press(k), quieto = () => p.waitForTimeout(140)
  await abre(p); const r = await p.locator('.escenario').boundingBox(), en = (x, y) => [r.x + r.width * x, r.y + r.height * y]
  const verde = p.locator('.estudio-cab .principal'), ya = await verde.innerText()
  // Fotograma a fotograma: cada paso avanza lo mismo y se puede deshacer hacia atrás
  const p0 = await pos(p); await t('ArrowRight'); await quieto(); const p1 = await pos(p); await t('ArrowRight'); await quieto(); const p2 = await pos(p); assert.ok(p1 > p0 && Math.abs((p2 - p1) - (p1 - p0)) < 0.02, `pasos iguales: ${p0} ${p1} ${p2}`); await t('Shift+ArrowRight'); await quieto(); assert.ok(await pos(p) > p2 + (p1 - p0) * 6, 'diez de golpe'); await t('ArrowLeft'); await quieto(); const p3 = await pos(p)
  // A media velocidad avanza la mitad
  await t('ArrowDown'); await b('Velocidad 0.5. Cambiar').waitFor(); await t(' '); await p.waitForTimeout(800); await t('k'); await quieto(); const p4 = await pos(p); assert.ok(p4 - p3 > 0.15 && p4 - p3 < 0.75, `a media velocidad: ${p4 - p3}`)
  // Repetir un tramo
  await t('b'); await b('Repetir hasta aquí').waitFor(); await t('Shift+ArrowRight'); await quieto(); const fin1 = await pos(p); await t('b'); await b('Quitar la repetición').waitFor(); await t('ArrowUp'); await t(' '); await p.waitForTimeout(1300); await t(' '); await quieto(); const p5 = await pos(p); assert.ok(p5 >= p4 - 0.12 && p5 <= fin1 + 0.12, `da vueltas en el tramo: ${p4} ${p5} ${fin1}`); await t('b')
  // Zoom y vuelta
  await t('+'); await t('+'); await b(/ver entero$/).waitFor(); await t('0'); await quieto(); assert.equal(await b(/ver entero$/).count(), 0)
  // Herramientas: línea, ángulo con sus grados y texto; deshacer, rehacer y borrar el elegido
  const traza = async (a, z) => { await p.mouse.move(...en(...a)); await p.mouse.down(); await p.mouse.move(...en(...z), { steps: 6 }); await p.mouse.up() }, trazos = () => p.evaluate(() => document.querySelectorAll('.muescas i:not(.apunte)').length)
  await t('l'); await traza([0.4, 0.4], [0.6, 0.4]); await t('a'); for (const q of [[0.42, 0.5], [0.5, 0.6], [0.58, 0.5]]) await p.mouse.click(...en(...q)); await t('t'); await p.mouse.click(...en(0.45, 0.7)); await p.locator('dialog input').fill('Cadera'); await b('Guardar').or(b('Poner')).first().click(); await quieto(); assert.equal(await trazos(), 3); await foto('mesa-trazos')
  assert.notEqual(ya, 'Está bien', 'una respuesta a otra corrección se valida, no se despacha'); assert.equal(await verde.innerText(), 'Enviar')
  await t('Control+z'); assert.equal(await trazos(), 2); await t('Control+Shift+z'); assert.equal(await trazos(), 3); await t('v'); await p.mouse.click(...en(0.5, 0.4)); await quieto(); await t('Delete'); assert.equal(await trazos(), 2, 'se borra el elegido')
  await t('m'); await p.locator('dialog textarea').fill('Aquí rompe la paralela'); await b('Guardar').click(); await p.locator('.muescas .apunte').waitFor({ state: 'attached' })
  // Comparar con la primera serie: dos puntos en común ajustan inicio y ritmo; encima, con transparencia
  await b('Comparar con otra serie').click(); await p.getByRole('dialog').getByRole('button', { name: /Sentadilla/ }).first().click(); await p.waitForFunction(() => { const v = [...document.querySelectorAll('.escenario video:not(.cara)')]; return v.length > 1 && v.every((q) => q.readyState >= 2) }); await p.getByText(new RegExp([34, 35].map((n) => '^' + new Date(Date.now() - n * 864e5).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).replace('.', '')).join('|'))).first().waitFor(); await foto('mesa-lado')
  await b('Comparación').click(); const h = p.locator('.sincro-hoja'), pone = async (a, z) => { await h.getByLabel('Esta serie', { exact: true }).fill(String(a)); await h.getByLabel('La otra', { exact: true }).fill(String(z)); await quieto() }; await pone(1, 1.5); await b('Coinciden aquí').click(); await pone(3, 4.5); await b('Aquí también coinciden').click(); await h.waitFor({ state: 'detached' })
  await b('Comparación').click(); await h.getByText('Ahora: 0', { exact: false }).or(h.getByText('Lleva las dos', { exact: false })).first().waitFor(); await h.getByRole('button', { name: 'Encima' }).click(); await h.getByLabel('Transparencia del segundo vídeo').fill('0.3'); await b('Listo').click(); await p.locator('.rail .linea-tiempo').fill('2'); await p.waitForTimeout(500)
  const ts = await p.evaluate(() => [...document.querySelectorAll('.escenario video:not(.cara)')].map((v) => v.currentTime)); assert.ok(Math.abs(ts[0] - 2) < 0.06 && Math.abs(ts[1] - 3) < 0.08, 'al mismo punto del movimiento: ' + ts); await foto('mesa-capa'); await t('c'); await quieto()
  // Todo sigue ahí al volver
  await b('Salir del estudio').click(); await p.getByRole('heading', { name: 'Sentadilla trasera' }).waitFor(); await p.goto(U + 'equipo/a08/estudio/a08-tm5'); await p.locator('.muescas .apunte').waitFor({ state: 'attached' }); assert.equal(await trazos(), 2); await b('Comparación').waitFor()
  // Apaisado, como se graba en el móvil: el vídeo no se queda sin sitio
  if (movil) { await p.setViewportSize({ width: 780, height: 360 }); await p.waitForTimeout(250); const v = await p.locator('.escenario').boundingBox(); assert.ok(v.height > 180, `apaisado: ${v.height}`); await foto('mesa-apaisado') }
}, { tres: false })
await fin()
