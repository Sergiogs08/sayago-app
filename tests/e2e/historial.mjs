/* Treinta asesorados inventados con dos años de historial cada uno: cuánto tarda en abrir y en cambiar de pantalla. Uso: URL_APP=... node tests/e2e/historial.mjs [semanas] */
import { createRequire } from 'node:module'
import { siembra } from './equipo30.mjs'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://127.0.0.1:5181/', SEM = +(process.argv[2] ?? 104), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' })).newPage(); p.setDefaultTimeout(60000)
await p.goto(U); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a, .centro-cola').first().waitFor(); await siembra(p)
const n = await p.evaluate(async (SEM) => {
  const db = await new Promise((s) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => s(q.result) }), t = db.transaction('registros', 'readwrite'), R = t.objectStore('registros'), rs = await new Promise((s) => { const q = R.getAll(); q.onsuccess = () => s(q.result) })
  const menos = (f, d) => { const x = new Date(f + 'T12:00Z'); x.setUTCDate(x.getUTCDate() - d); return x.toISOString().slice(0, 10) }; let n = rs.length
  const base = rs.filter((r) => r.atletaId && ['sesion', 'dia', 'revision', 'respuesta'].includes(r.clase)), claves = { sesion: 'fecha', dia: 'fecha', revision: 'semana' }
  for (let v = 1; v * 12 < SEM; v++) for (const r of base) { const c = structuredClone(r), k = claves[r.clase]; c.id = r.clase === 'dia' ? r.id.replace(/\d{4}-\d\d-\d\d/, (f) => menos(f, v * 84)) : `${r.id}-h${v}`; if (k) c.datos[k] = menos(c.datos[k], v * 84); if (r.clase === 'respuesta') c.datos.revisionId += `-h${v}`; if (c.id !== r.id) { R.put(c); n++ } }
  await new Promise((s) => { t.oncomplete = s }); db.close(); return n
}, SEM)
const mide = async (t, f) => { const a = Date.now(); await f(); console.log(`${t}: ${Date.now() - a} ms`); return Date.now() - a }
console.log(`${n} registros, ${SEM} semanas`)
await mide('abrir el Radar en frío', async () => { await p.reload(); await p.locator('.centro-cola [data-id]').first().waitFor() })
const va = (r, sel) => mide('/' + r, async () => { await p.evaluate((q) => { history.pushState({}, '', '/' + q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.locator(sel).first().waitFor() })
await va('clientes', '.clientes li'); await va('equipo/z01', 'h1'); await va('equipo/z01/seguimiento', 'table'); await va('equipo/z01/progreso', 'h1'); await va('planificar', 'h2'); await va('equipo', '.centro-cola [data-id]')
await mide('anotar una nota y volver a pintar', async () => { await p.evaluate(() => { history.pushState({}, '', '/equipo/z02'); dispatchEvent(new PopStateEvent('popstate')) }); await p.getByPlaceholder('Apunta algo').fill('Nota de prueba'); await p.getByRole('button', { name: 'Guardar', exact: true }).first().click(); await p.getByText('Nota de prueba').last().waitFor() })
console.log('memoria', Math.round(await p.evaluate(() => performance.memory.usedJSHeapSize / 1e6)), 'MB'); await b.close()
