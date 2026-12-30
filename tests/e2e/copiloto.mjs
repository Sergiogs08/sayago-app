// El preparador cambia el ritmo buscado, la app hace la cuenta y deja el borrador; hasta que él aprueba, el atleta no ve nada. Uso: node tests/e2e/copiloto.mjs [url]
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright'), U = process.argv[2] ?? process.env.URL_APP ?? 'http://127.0.0.1:5173/', FOTO = process.env.FOTO
const br = await chromium.launch(), mal = []; let ok = 0
const ve = (c, t) => { if (c) ok++; else mal.push(t) }
const pag = async (w, h) => { const c = await br.newContext({ viewport: { width: w, height: h }, locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => mal.push(e.message)); p.on('console', (m) => m.type() === 'error' && mal.push(m.text())); await p.goto(U); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); return p }
try {
  const p = await pag(1440, 900); await p.goto(U + 'equipo/a01/ficha')
  await p.getByLabel('Mínimo').fill('0,2'); await p.getByLabel('Máximo').fill('0,5'); await p.getByRole('button', { name: /^Guardar/ }).first().click(); await p.waitForTimeout(500)
  await p.goto(U + 'equipo/a01/dieta'); const q = p.locator('.ajuste-datos'); await q.waitFor(); ve(await q.getAttribute('data-estado') === 'ajustar', 'no propone ajuste: ' + await q.innerText())
  await q.getByRole('button', { name: 'De dónde sale' }).click(); ve(/7\.700/.test(await q.innerText()), 'no explica la cuenta'); if (FOTO) await p.screenshot({ path: FOTO + 'aj-a.png' })
  const b = q.getByRole('button', { name: /Preparar el borrador/ }), n = (await b.innerText()).match(/\+(\d+)/)?.[1]; ve(+n >= 75 && +n <= 260, 'cantidad rara: ' + n); await b.click()
  await p.getByText('Borrador').first().waitFor(); await p.waitForTimeout(400); const t = await p.locator('main').innerText(); ve(t.includes(`Ajuste de +${n} kcal`) || (await p.locator('textarea').evaluateAll((xs) => xs.map((x) => x.value).join())).includes(`Ajuste de +${n}`), 'el borrador no dice el motivo'); if (FOTO) await p.screenshot({ path: FOTO + 'aj-b.png', fullPage: true })
  await p.goto(U + 'equipo/a01/revision/cambios'); await p.waitForTimeout(600)
  const m = await pag(390, 844); await m.goto(U + 'equipo/a04/revision'); await m.getByText('Por responder').first().click(); const tx = m.locator('textarea'); await m.getByRole('button', { name: 'Escribirla con sus datos' }).click(); const v = await tx.inputValue(); ve(v.length > 80 && v.startsWith('Carmen') && !/undefined|NaN/.test(v), 'respuesta propuesta: ' + v)
  await tx.fill(v + ' Hablamos el lunes.'); await m.getByRole('button', { name: 'Responder revisión' }).click(); await m.getByText('Respuesta enviada').waitFor(); ok++
} catch (e) { mal.push(e.message.slice(0, 400)) }
await br.close(); console.log(`${ok} comprobaciones bien, ${mal.length} mal`); mal.forEach((q) => console.log(' ✗', q)); process.exit(mal.length ? 1 : 0)
