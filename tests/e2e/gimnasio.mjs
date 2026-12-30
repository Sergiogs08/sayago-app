// En el gimnasio y en el chat: cambiar un ejercicio ocupado, no guardar sin kilos, descanso, cierre, "Tu día" y corregir un vídeo con la técnica al lado
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:4188/', b = await chromium.launch(), errores = []
const nuevo = async (quien) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(25000); p.on('pageerror', (e) => errores.push(e.message)); await p.clock.setSystemTime(new Date('2026-12-27T18:00:00+01:00')) /* los trofeos de la demostración dependen del día */; await p.goto(U); await p.getByText(quien).click(); await p.locator('.nav').waitFor(); return p }
// la pantalla que se va sigue a la vista mientras sale empujada
const ir = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(60); await p.waitForFunction(() => !document.querySelector('[data-sale]')) }
/** Sin `atleta`, dice de quién hay sesiones en la demostración; con él, convierte lo enviado en un vídeo suyo de press banca */
const base = (p, almacen, atleta) => p.evaluate(async ([almacen, atleta]) => { for (const { name } of await indexedDB.databases()) { const d = await new Promise((r) => { const q = indexedDB.open(name); q.onsuccess = () => r(q.result) }); if (!d.objectStoreNames.contains(almacen)) { d.close(); continue } const s = d.transaction(almacen, 'readwrite').objectStore(almacen), todo = await new Promise((r) => { const q = s.getAll(); q.onsuccess = () => r(q.result) }), v = todo.find((q) => q.clase === 'sesion')?.atletaId; if (atleta) for (const m of todo) if (m.adjunto) { m.autorId = atleta; Object.assign(m.adjunto, { ejercicioId: 'press-banca', titulo: 'Press banca', detalle: 'Serie 2: 72,5 × 8' }); s.put(m) } d.close(); return v } }, [almacen, atleta])

const atleta = async () => {
  const p = await nuevo('Entrar como atleta'); await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.locator('.marcha').waitFor(); const antes = await p.locator('.cab h1').innerText()
  await p.locator('.cambia').click(); const otro = await p.locator('dialog .fila-boton b').first().innerText(); assert.notEqual(otro, antes); await p.locator('dialog .fila-boton').first().click(); await p.locator('.cab h1').filter({ hasText: otro }).waitFor()
  // sin kilos no se guarda un cero
  await p.locator('.guarda-rir .pide').first().click(); await p.getByText('Pon primero los kilos.').waitFor(); assert.equal(await p.locator('.series .hecha').count(), 0)
  await p.getByRole('textbox', { name: 'Kilos' }).fill('60'); await p.locator('.cab').click(); await p.locator('.guarda-rir .pide').first().click(); const si = p.getByRole('button', { name: /^Sí, guardar/ }); await p.locator('.series .hecha').or(si).first().waitFor(); if (await si.count()) await si.click(); await p.locator('.series .hecha').waitFor()
  assert.match(await p.locator('.descanso [role=timer] b').innerText(), /^\d:\d\d$/); assert.match(await p.locator('.descanso').innerText(), /Prepara la serie 2: 60 kg/)
  await p.reload(); await p.locator('.cab h1').filter({ hasText: otro }).waitFor(); assert.equal(await p.locator('.series .hecha').count(), 1)
  // vuelve al suyo y lo hecho no se pierde
  await p.locator('.cambia').click(); await p.locator('dialog .fila-boton').filter({ hasText: 'El de tu rutina' }).click(); await p.locator('.cab h1').filter({ hasText: antes }).waitFor(); assert.equal(await p.locator('.series .hecha').count(), 1)
  await p.getByRole('button', { name: 'Terminar entreno' }).click(); assert.match(await p.locator('.comparado').innerText(), new RegExp(otro)); await p.getByRole('button', { name: '8', exact: true }).click(); await p.getByText('Entreno guardado.').waitFor()
  // si trae trofeo o nivel, se cierra como lo cerraría una persona
  { const g = p.locator('dialog.gloria'); await g.waitFor({ timeout: 3000 }).catch(() => {}); while (await g.count()) { await g.getByRole('button', { name: /^(Siguiente|Seguir)$/ }).click(); await p.waitForTimeout(500) } }
  console.log('bien: ejercicio cambiado, sin ceros, descanso y cierre')
  await ir(p, '/dia'); await p.locator('.botella').click(); await p.getByRole('button', { name: '+ 500 ml' }).click(); assert.equal(await p.locator('.agua-cifra').innerText(), '0,75')
  await p.getByRole('button', { name: 'Subir peso' }).click(); const peso = (await p.getByRole('button', { name: /^Guardar \d/ }).innerText()).match(/[\d,]+/)[0]; await p.getByRole('button', { name: /^Guardar \d/ }).click(); await p.getByText('Anotado', { exact: true }).waitFor(); await p.getByRole('button', { name: 'Subir pasos' }).click(); await p.getByRole('button', { name: 'Subir sueño' }).click(); await p.getByText(/^4 de 11 anotado/).waitFor(); await p.waitForTimeout(500)
  await p.reload(); await p.getByText(/^4 de 11 anotado/).waitFor(); assert.equal(await p.getByRole('textbox', { name: 'Peso en kilos' }).inputValue(), peso); console.log('bien: Tu día en cinco toques, y queda tras recargar')
}
const preparador = async () => {
  const p = await nuevo('Entrar como preparador'); await p.waitForTimeout(400); const id = await base(p, 'registros')
  await ir(p, `/equipo/${id}/mensajes`); await p.locator('.redactar [data-envio]').setInputFiles('tests/e2e/serie.webm'); await p.getByText('Deja solo la serie').waitFor(); await p.getByRole('button', { name: 'Enviar', exact: true }).click(); await p.locator('.archivo').waitFor()
  await base(p, 'mensajes', id); await p.reload()
  await p.locator('.archivo').click(); await p.getByRole('button', { name: 'Con la técnica' }).click(); await p.locator('.modelo[data-listo] canvas').waitFor()
  const v = p.locator('.pantalla video').first(); for (const f of [0.1, 0.5, 0.8]) { await v.evaluate(async (q, f) => { q.pause(); await new Promise((r) => { q.onseeked = r; q.currentTime = q.duration * f }) }, f); await p.waitForTimeout(150); await p.locator('.sincro button').click() }
  await p.getByText(/Van a la vez/).waitFor(); await p.getByRole('button', { name: 'Dibujar una corrección' }).click(); const z = await p.locator('.corregir canvas').boundingBox(), n = await p.locator('.corregir canvas').evaluate((c) => c.width / c.height); assert.ok(n > 1.5, 'la corrección lleva el vídeo y la técnica')
  await p.mouse.move(z.x + 30, z.y + 30); await p.mouse.down(); await p.mouse.move(z.x + 90, z.y + 70, { steps: 6 }); await p.mouse.up(); await p.getByLabel('Qué tiene que corregir').fill('Baja más.'); await p.getByRole('button', { name: 'Enviar corrección' }).click(); await p.getByText('Corrección en camino').waitFor(); assert.equal(await p.locator('.archivo').count(), 2); await p.locator('.charla').getByText('Baja más.').waitFor(); console.log('bien: vídeo sincronizado con la técnica y corrección dibujada en el chat')
}
const r = await Promise.allSettled([atleta(), preparador()]); r.forEach((q) => q.reason && console.log('FALLO', q.reason.message.slice(0, 600))); console.log('errores', errores); await b.close(); process.exit(r.some((q) => q.reason) || errores.length ? 1 : 0)
