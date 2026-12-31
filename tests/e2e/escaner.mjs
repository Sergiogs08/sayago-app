// Escanear, crear lo que falta, y recetas. La cámara es un vídeo con un código EAN dibujado torcido, borroso y con grano. Uso: node tests/e2e/escaner.mjs
import { createRequire } from 'node:module'
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:5173/', FOTOS = process.env.FOTOS, dir = mkdtempSync(tmpdir() + '/ean-')
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const inv = (s) => [...s].map((c) => c === '0' ? '1' : '0').join(''), rev = (s) => [...s].reverse().join('')
const barras = (c) => '101' + [...c.slice(1, 7)].map((n, i) => P[+c[0]][i] === 'L' ? L[n] : rev(inv(L[n]))).join('') + '01010' + [...c.slice(7)].map((n) => inv(L[n])).join('') + '101'
/** Vídeo y4m de 640 × 480 con el código girado `g` grados */
function video(codigo, g) {
  const W = 640, H = 480, b = barras(codigo), m = 3.4, a = (g * Math.PI) / 180, trozos = [Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420\n`)]
  for (let k = 0; k < 4; k++) { const Y = Buffer.alloc(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let q = -1; q <= 1; q++) { const X = x + q * 0.8 - W / 2 - k * 2, Z = y - H / 2, u = X * Math.cos(a) + Z * Math.sin(a), v = -X * Math.sin(a) + Z * Math.cos(a), i = Math.floor(u / m + 47.5); s += Math.abs(v) > 90 || i < -9 || i > 103 ? 105 : b[i] === '1' ? 42 : 205 } Y[y * W + x] = Math.max(0, Math.min(255, s / 3 + (Math.random() - 0.5) * 26)) } trozos.push(Buffer.from('FRAME\n'), Y, Buffer.alloc((W * H) / 2, 128)) }
  const f = `${dir}/${codigo}-${g}-${Math.random()}.y4m`; writeFileSync(f, Buffer.concat(trozos)); return f
}
const abre = async (codigo, giro, w, permiso = true) => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', ...(permiso ? ['--use-fake-ui-for-media-stream'] : []), '--use-file-for-fake-video-capture=' + video(codigo, giro)] }), c = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1, hasTouch: true, reducedMotion: 'reduce', locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'block' }), p = await c.newPage(), err = []; p.setDefaultTimeout(15000)
  if (!permiso) await c.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')) })
  await c.addInitScript(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.pistas = []; navigator.mediaDevices.getUserMedia = async (q) => { const s = await g(q); window.pistas.push(...s.getTracks()); return s }; localStorage.setItem('sayago-preferencias', JSON.stringify({ tres: 'no' })) })
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) err.push(m.text()) })
  await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); await p.goto(U + 'dieta'); await p.getByRole('button', { name: /^Apuntar comida|^Apuntar$/ }).first().click()
  return { b, p, err, D: p.locator('dialog').last(), boton: (name, o = {}) => p.getByRole('button', { name, ...o }), foto: async (n) => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}.png` }) }, bien: () => assert.deepEqual(err, []) }
}
const pruebas = {
  async conocido() { // está en el catálogo del móvil: no se pregunta a nadie
    const q = await abre('8480000210906', 8, 390); let fuera = 0; await q.p.route('**/world.openfoodfacts.org/**', (r) => { fuera++; return r.abort() })
    const t = Date.now(); await q.boton('Escanear código de barras').click(); await q.p.locator('[data-cam=mira]').waitFor({ timeout: 2500 }).catch(() => {}); await q.foto('esc-mira'); await q.p.getByRole('heading', { name: /Griego/i }).waitFor(); console.log(`  leído en ${Date.now() - t} ms`); await q.foto('esc-ficha')
    assert.equal(await q.p.evaluate(() => pistas.every((t) => t.readyState === 'ended')), true, 'la cámara sigue encendida'); assert.equal(fuera, 0); await q.p.getByLabel('Cantidad').fill('125'); await q.boton('Apuntar', { exact: true }).last().click(); await q.p.getByText('125 g').waitFor(); q.bien(); await q.b.close()
  },
  async falta() { // no está en ningún sitio: se crea con la etiqueta y la segunda vez sale solo
    const q = await abre('2000000000008', -12, 360); await q.p.route('**/world.openfoodfacts.org/**', (r) => r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
    await q.boton('Escanear código de barras').click(); await q.boton('Crearlo con su etiqueta').click(); await q.p.getByLabel('Nombre').fill('Pan del horno'); await q.p.getByLabel('Calorías').fill('250'); await q.p.getByLabel('Proteína, g').fill('9'); await q.p.getByLabel('Hidratos, g').fill('49'); await q.p.getByLabel('Grasa, g').fill('1,5'); await q.boton('Guardar alimento').click(); await q.p.getByRole('heading', { name: 'Pan del horno' }).waitFor(); await q.boton('Elegir otro alimento').click()
    await q.boton('Escanear código de barras').click(); await q.p.getByRole('heading', { name: 'Pan del horno' }).waitFor(); q.bien(); await q.b.close()
  },
  async sinpermiso() { // sin cámara se escribe el número
    const q = await abre('8480000210906', 0, 390, false); await q.boton('Escanear código de barras').click(); await q.p.getByText('no tiene permiso para usar la cámara').waitFor(); await q.p.getByLabel('O escribe el número').fill('8480000210905'); await q.boton('Buscar', { exact: true }).last().click(); await q.p.getByText('no es un código de barras completo').waitFor()
    await q.p.getByLabel('O escribe el número').fill('8480000210906'); await q.boton('Buscar', { exact: true }).last().click(); await q.p.getByRole('heading', { name: /Griego/i }).waitFor(); q.bien(); await q.b.close()
  },
  async receta() {
    const q = await abre('8480000210906', 0, 390); await q.boton('Míos').click(); await q.boton('Crear receta').click(); await q.p.getByLabel('Nombre').fill('Arroz con pollo'); const pon = async (n, g) => { await q.boton('Añadir ingrediente').click(); await q.p.getByLabel('Buscar alimento').fill(n); await q.p.locator('.selector .fila-boton').first().click(); const gr = q.boton('Gramos', { exact: true }); if (await gr.count()) await gr.click(); await q.p.getByLabel('Cantidad').fill(g); await q.boton('Añadir', { exact: true }).click() }
    await pon('arroz', '200'); await pon('pechuga de pollo', '300'); await q.p.getByLabel('Raciones').fill('4'); await q.p.getByLabel('Peso ya hecha, g').fill('800'); await q.foto('esc-receta'); const kcal = async (t) => +(await q.p.locator('.nutri div').filter({ hasText: t }).locator('dd').innerText()).match(/[\d.]+/)[0].replace('.', ''), racion = await kcal('Una ración'), entera = await kcal('Entera'), cien = await kcal('100 g'); assert.ok(Math.abs(racion * 4 - entera) <= 4 && Math.abs(cien * 8 - entera) <= 8, `${racion} ${cien} ${entera}`)
    await q.boton('Guardar', { exact: true }).click(); await q.p.locator('.selector .fila-boton').filter({ hasText: 'Arroz con pollo' }).click(); await q.boton('Gramos', { exact: true }).click(); await q.p.getByLabel('Cantidad').fill('400'); /* el número sube contando: se espera a que pare */ let v = NaN; for (let i = 0, w; i < 30; i++) { w = +(await q.p.locator('dialog .cuenta-kcal b').innerText()).replace('.', ''); if (w === v && Math.abs(v - entera / 2) <= 4) break; v = w; await q.p.waitForTimeout(100) } assert.ok(Math.abs(v - entera / 2) <= 4, `400 g de 800: ${v}`); await q.boton('Apuntar', { exact: true }).last().click(); await q.p.getByText('Arroz con pollo').first().waitFor()
    // cambiarla no toca lo apuntado
    await q.boton(/^Apuntar comida|^Apuntar$/).first().click(); await q.boton('Míos').click(); await q.p.locator('.selector .fila-boton').filter({ hasText: 'Arroz con pollo' }).click(); await q.boton('Cambiar la receta').click(); await q.p.getByLabel('Peso ya hecha, g').fill('400'); await q.boton('Guardar', { exact: true }).click(); await q.boton('Cerrar', { exact: true }).last().click(); await q.p.getByText(String(v)).first().waitFor(); q.bien(); await q.b.close()
  },
}
let mal = 0; await Promise.all(Object.entries(pruebas).filter(([n]) => !process.argv[2] || n === process.argv[2]).map(async ([n, f]) => { try { await f(); console.log('bien  ' + n) } catch (e) { mal++; console.log(`MAL   ${n}: ${String(e.stack).slice(0, 700)}`) } }))
rmSync(dir, { recursive: true }); process.exit(mal ? 1 : 0)
