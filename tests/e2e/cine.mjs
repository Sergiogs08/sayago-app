/* Coaching Cinema y Coach Intelligence en la demostración: montar, ordenar, dibujar, comparar y enviar una revisión; verla a mano y por enlace directo; y la página Estudio.
   La grabación con voz y el envío entre cuentas de verdad los prueba estudio.mjs. Uso: npx vite & node tests/e2e/cine.mjs */
import { assert, enCada, fin, URL_ as U } from './comun.mjs'

const entra = async (p, rol) => { await p.goto(U); await p.getByRole('button', { name: rol }).click(); await p.locator('.nav').waitFor() }, chicos = (p, raiz) => p.evaluate((q) => [...document.querySelectorAll(q + ' :is(button, a, input[type=range])')].flatMap((b) => { const r = b.getBoundingClientRect(); return r.width && b.type !== 'range' && !b.classList.contains('enlace') && (r.width < 40 || r.height < 40) ? [(b.ariaLabel || b.textContent) + ` ${Math.round(r.width)}×${Math.round(r.height)}`] : [] }), raiz)

await enCada('cine: montaje', async ({ p, movil, foto }) => {
  const b = (n, exact = true) => p.getByRole('button', { name: n, exact }), escena = (n) => p.locator('.tira-escenas button').nth(n), titulos = () => p.locator('.tira-escenas li button:not(.mas) span').allInnerTexts(), panel = async (f) => { if (movil) await b('Cambiar').click(); await f(); if (movil) await b('Cerrar').click() }
  await entra(p, /preparador/i); await p.goto(U + 'equipo/a08/revision'); await b('Otra semana').click(); await p.locator('dialog .lista button').nth(2).click(); await p.locator('.montaje').waitFor(); await foto('cine-montaje')
  const antes = await titulos(); assert.ok(antes.length >= 4, 'viene montada'); assert.deepEqual(await chicos(p, '.montaje'), [], 'dianas pequeñas')
  // Añadir, ordenar y quitar
  await escena(0).click(); await b('Escena').click(); await p.getByRole('dialog').getByRole('button', { name: /Entrenos por semana/ }).click(); assert.equal((await titulos())[1], 'Entrenos por semana'); await panel(async () => { await b('Mover después').click(); await b('Mover después').click() }); assert.equal((await titulos())[3], 'Entrenos por semana', 'se mueve'); assert.equal(await p.locator('.barra-graf').count() > 2, true)
  await panel(async () => { await p.getByLabel('Título de la escena').fill('Constancia') }); assert.equal(await p.locator('.escena h2').innerText(), 'Constancia'); if (movil) { await b('Cambiar').click(); await b('Quitar').click(); await b('Cerrar').click() } else await b('Quitar').click(); assert.equal((await titulos()).length, antes.length)
  // Cada trazo se queda en su escena y donde se puso, también al volver a entrar
  await escena(1).click(); const r = await p.locator('.plato-cine').boundingBox(), traza = async (n, x) => { await b(n).click(); await p.mouse.move(r.x + r.width * x, r.y + r.height * 0.3); await p.mouse.down(); await p.mouse.move(r.x + r.width * (x + 0.1), r.y + r.height * 0.4, { steps: 5 }); await p.mouse.up() }, tinta = () => p.evaluate(() => { const c = document.querySelector('.plato-cine > canvas'), o = new OffscreenCanvas(c.width, c.height).getContext('2d', { willReadFrequently: true }); o.drawImage(c, 0, 0); const d = o.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n })
  await traza('Círculo', 0.2); await traza('Flecha', 0.5); await p.waitForTimeout(150); const dos = await tinta(); assert.ok(dos > 200, 'se ve lo dibujado'); await p.keyboard.press('Control+z'); await p.waitForTimeout(150); assert.ok(await tinta() < dos, 'deshacer'); await p.keyboard.press('Control+Shift+z'); await p.waitForTimeout(150); assert.equal(await tinta(), dos, 'rehacer'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); assert.equal(await tinta(), 0, 'la escena siguiente está limpia')
  await b('Salir de la revisión').click(); await p.getByRole('link', { name: /Borrador, solo lo ves tú/ }).click(); await p.locator('.montaje').waitFor(); await escena(1).click(); await p.waitForTimeout(250); assert.ok(await tinta() > 200, 'el borrador guarda los trazos'); assert.deepEqual((await titulos()), antes)
  // Vídeo comparado: lado, encima con transparencia y solo
  await b('Escena').click(); { const v = p.getByRole('dialog').getByRole('button', { name: /Vídeo del/ }).first(); if (await v.count()) { await v.click(); await p.locator('.escenario video').first().waitFor({ state: 'attached' }) } else await b('Cerrar').click() }
  const j = b('Lado a lado'); if (await j.count()) { await j.click(); await p.getByRole('slider', { name: 'Transparencia' }).fill('0.8'); await foto('cine-encima'); await b('Encima').click(); assert.equal(await b('Solo uno').count(), 1) }
  // Enviar: responde de paso la revisión pendiente si la hay, y la deja en la lista
  await b('Enviar').click(); await p.getByLabel('Título', { exact: true }).fill('Tres semanas de diciembre'); await b('Enviar revisión').click(); await p.getByRole('link', { name: /Tres semanas de diciembre/ }).waitFor(); assert.equal(await p.getByRole('link', { name: /Borrador, solo/ }).count(), 0); await foto('cine-lista')
}, { tres: false })

await enCada('cine: verla', async ({ p, movil, foto }) => {
  const b = (n) => p.getByRole('button', { name: n, exact: true })
  await entra(p, /cliente|atleta/i); await p.locator('a[href="/cine/a01-ci1"]').click(); await p.locator('.sala-cine .capitulos button').first().waitFor(); await foto('cine-ver'); assert.deepEqual(await chicos(p, '.sala-cine'), [], 'dianas pequeñas'); const n = await p.locator('.capitulos button').count()
  await b('Escena siguiente').click(); assert.match(await p.locator('.sala-cine .escena h2').innerText(), /cifras/); await p.locator('.capitulos button', { hasText: 'Peso, media' }).click(); await p.locator('.linea-graf').waitFor(); assert.match(p.url(), /#peso$/)
  // La gráfica se puede tocar para leer cada punto
  const g = await p.locator('.esc-graf svg').boundingBox(), v0 = await p.locator('.valor-graf').textContent(); if (movil) await p.touchscreen.tap(g.x + g.width * 0.45, g.y + g.height * 0.5); else await p.mouse.move(g.x + g.width * 0.45, g.y + g.height * 0.5); await p.waitForFunction((q) => document.querySelector('.valor-graf').textContent !== q, v0)
  await p.getByRole('link', { name: 'Ver mi peso' }).click(); assert.match(p.url(), /progreso\/peso/)
  // Enlace directo a un apartado, y la revisión ya no sale como nueva
  await p.goto(U + 'cine/a01-ci1#peso'); await p.locator('.linea-graf').waitFor(); for (let i = 0; i < n; i++) await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('.capitulos button').last().getAttribute('aria-current'), 'step'); await b('Lo tengo claro').click(); await b('Lo tienes claro').waitFor()
  await p.goto(U + 'hoy'); await p.locator('.nav').waitFor(); await p.waitForTimeout(300); assert.equal(await p.locator('a[href="/cine/a01-ci1"]').count(), 0); await p.goto(U + 'cine/no-existe'); await p.getByText('Esta revisión ya no está').waitFor(); await p.goto(U + 'cine/a08-ci1'); await p.getByText('Esta revisión ya no está').waitFor()
}, { tres: false })

await enCada('estudio: el trabajo del preparador', async ({ p, foto }) => {
  const b = (n) => p.getByRole('button', { name: n, exact: true })
  await entra(p, /preparador/i); const est = p.locator('.nav').getByRole('link', { name: 'Estudio' }); if (await est.isVisible()) await est.click(); else { await p.locator('.nav').getByRole('link', { name: 'Planificar' }).click(); await p.locator('.vistas').getByRole('link', { name: 'Estudio' }).click() } // en el móvil se entra por Planificar
  await p.getByRole('heading', { name: 'Por corregir' }).waitFor(); await foto('oficio'); assert.deepEqual(await chicos(p, 'main'), [], 'dianas pequeñas')
  if (!await p.getByLabel('Mes', { exact: true }).count()) await p.locator('summary', { hasText: 'Tu mes' }).click(); // en el móvil llega plegado, con su resumen
  await p.getByLabel('Mes', { exact: true }).selectOption({ index: 1 }); await p.locator('.oficio').getByText(/oct, 0/).first().waitFor(); await p.locator('.medio-ano button').last().click(); await p.locator('.oficio').getByText(/nov, /).first().waitFor()
  await p.getByRole('button', { name: /^Hombros atrás/ }).click(); await p.getByLabel('Qué le dices').fill('Pega los hombros al banco.'); await b('Guardar').click(); await p.getByRole('button', { name: /^Pega los hombros/ }).waitFor()
  if (!await p.getByRole('button', { name: 'Echo', exact: true }).count()) await p.locator('summary', { hasText: 'Historial' }).click()
  await p.getByRole('button', { name: 'Echo', exact: true }).click(); assert.equal(await p.getByRole('link', { name: /indicación/i }).count() > 0, true); await p.getByLabel('Persona', { exact: true }).selectOption({ label: 'Elena Navas' }); await p.getByText('Nada de esto todavía.').waitFor(); await p.getByRole('button', { name: 'Todo', exact: true }).click(); await p.getByRole('link', { name: /conseguida/ }).click(); await p.getByRole('heading', { name: 'Sentadilla trasera' }).waitFor()
  await p.goto(U + 'estudio'); await p.locator('.serie-toma').first().click(); await p.locator('.estudio').waitFor(); assert.match(p.url(), /\/estudio\//)
}, { tres: false })
await fin()
