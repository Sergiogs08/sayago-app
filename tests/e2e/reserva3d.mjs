/* El cuerpo en 3D solo se enciende donde enseña algo: ni lienzo ni descarga en el día a día. Las medallas de Arena giran en su propio lienzo, pequeño, y no cuentan. Uso: URL_APP=... node tests/e2e/reserva3d.mjs */
import { createRequire } from 'node:module'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:5180/', b = await chromium.launch(), mal = []; let n = 0
const SIN = { atleta: ['hoy', 'entreno', 'progreso/historial', 'tecnica', 'dieta', 'dia', 'seguimiento', 'progreso', 'progreso/peso', 'progreso/comparar', 'revision', 'revision/enviar', 'mensajes', 'ajustes', 'arena'], preparador: ['equipo', 'clientes', 'planificar', 'equipo/nutricion', 'biblioteca', 'estudio', 'mensajes', 'negocio', 'ajustes', 'equipo/a01', 'equipo/a01/rutina', 'equipo/a01/dieta', 'equipo/a01/revision', 'equipo/a01/seguimiento', 'equipo/a01/ficha'] }
await Promise.all(Object.entries(SIN).map(async ([rol, rs]) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(); let pide = []
  p.on('request', (r) => { if (/\/maniqui\/[^/]+\.(bin|ktx2?|webp)|\/figura\/|\.glb/.test(r.url())) pide.push(new URL(r.url()).pathname) })
  await p.addInitScript(() => { globalThis.__gl = 0; const v = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) globalThis.__gl++; return v.call(this, t, ...a) } })
  await p.goto(U); await p.getByText('Entrar como ' + rol).click(); await p.locator('.nav').waitFor()
  for (const r of rs) { await p.evaluate((q) => { globalThis.__gl = 0; history.pushState({}, '', '/' + q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(900); const [gl, donde] = await p.evaluate(() => [globalThis.__gl, location.pathname.slice(1)]); if (donde !== r) mal.push(`${rol} /${r} no existe: acaba en /${donde}`); n++; if ((gl && r !== 'arena') || pide.length) mal.push(`${rol} /${r}: ${gl} lienzos, ${[...new Set(pide)].slice(0, 3).join(' ')}`); pide = [] }
}))
await b.close(); console.log(mal.length ? mal.join('\n') + `\n${mal.length} fallos` : `bien  ${n} pantallas sin motor 3D ni su descarga`); if (mal.length) process.exitCode = 1
