/* Todas las lecciones de Academy, hechas de principio a fin por la propia app sobre la práctica. Una lección rota es la que se pierde, la que no acaba o la que da un error.
   Uso: URL_APP=... node tests/e2e/academia.mjs [390|1440] [curso o lección…]   (TROZO=1/3 para repartir; DIA=2027-01-05T10:00 para probar otro día y otra hora; VISTA=completa con la vista completa) */
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url.replace(/tests.*/, ''))('playwright'), URL_ = process.env.URL_APP ?? 'http://127.0.0.1:5180/'
const [, , an = '390', ...solo] = process.argv, ancho = +an, [tr, de] = (process.env.TROZO ?? '1/1').split('/').map(Number)
// sin 3D por defecto: aquí se pinta por software y la espera acabaría midiendo el servidor Las que enseñan la figura sí lo llevan (CON3D=1 para todas)
const FIGURA = ['modelo-3d', 'musculos-ejercicio', 'fallo-tipico'], sin = await chromium.launch({ args: ['--disable-3d-apis'] }), con = await chromium.launch(), malas = [], figura = (l) => !!process.env.CON3D || FIGURA.includes(l.id); let hechas = 0
const abre = async (rol, b = sin) => {
  const c = await b.newContext({ viewport: { width: ancho, height: ancho > 900 ? 900 : 844 }, reducedMotion: 'reduce', hasTouch: ancho < 900 }), p = await c.newPage(); p.err = []; p.on('pageerror', (e) => p.err.push(String(e).slice(0, 160)))
  if (process.env.DIA) await p.clock.install({ time: new Date(process.env.DIA) }); await p.addInitScript((v) => { window.__prisa = 25; if (v && !localStorage.getItem('sayago-preferencias')) localStorage.setItem('sayago-preferencias', JSON.stringify({ tema: 'oscuro', vista: v, v: 2 })) }, process.env.VISTA ?? ''); await p.goto(URL_); await p.getByText('Entrar como ' + (rol === 'preparador' ? rol : 'atleta')).click(); await p.locator('.nav').waitFor(); await p.waitForFunction(() => window.__academia); await p.waitForTimeout(400); p.antes = await guardado(p); return p
}
/** Lo guardado de verdad, dato a dato. Practicar solo puede dejar «lección hecha»: cualquier otra diferencia es un fallo grave */
const guardado = (p) => p.evaluate(async () => { const o = {}; for (const { name: n } of await indexedDB.databases()) { if (!n.startsWith('sayago') || n.includes('practica')) continue; const db = await new Promise((ok) => { const r = indexedDB.open(n); r.onsuccess = () => ok(r.result) }); for (const s of ['registros', 'mensajes', 'adjuntos', 'cola']) if (db.objectStoreNames.contains(s)) for (const x of await new Promise((ok) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result) })) o[`${s} ${x.clase ?? ''} ${x.id ?? x.opId ?? JSON.stringify(x).slice(0, 60)}`] = JSON.stringify(x); db.close() } return o })
const cierra = async (p) => { if (!p) return; await p.waitForTimeout(400); const h = await guardado(p).catch(() => null); if (h) { cotejados += Object.keys(p.antes).length; for (const k of new Set([...Object.keys(h), ...Object.keys(p.antes)])) if (h[k] !== p.antes[k] && !(k.includes('vitrina') && /"tipo":"leccion"/.test(h[k]))) { malas.push('datos'); console.log('MAL  la práctica ha tocado un dato de verdad:', k) } } await p.context().close() }
let cotejados = 0
const p0 = await abre('atleta'), todas = (await p0.evaluate(() => window.__academia)).filter((l) => !solo.length || solo.includes(l.curso) || solo.includes(l.id)).filter((l) => !l.ancha || ancho >= 900).filter((_, i) => i % de === tr - 1); await p0.context().close()
let p, rol = ''
for (const l of todas) {
  const quien = l.rol + figura(l); if (rol !== quien) { await cierra(p); p = await abre(l.rol, figura(l) ? con : sin); rol = quien }
  p.err.length = 0; await p.evaluate((l) => { window.__pasos = []; dispatchEvent(new CustomEvent('sayago-practica', { detail: { leccion: l.id, rol: l.rol, modo: 'demo' } })) }, l)
  // la figura se pinta aquí sin tarjeta gráfica: con el ordenador cargado cada paso va lento, así que esas lecciones tienen más margen
  const fase = await p.waitForFunction((id) => { const c = document.querySelector(`.academia-carta[data-leccion="${id}"]`), f = c?.dataset.fase; return f === 'fin' || f === 'perdido' ? f + ' ' + c.dataset.paso : null }, l.id, { timeout: (9000 + l.pasos * 2500) * (figura(l) ? 3 : 1) }).then((h) => h.jsonValue()).catch(async () => 'parada ' + await p.evaluate(() => document.querySelector('.academia-carta')?.dataset.paso))
  if (fase.startsWith('fin') && !p.err.length) hechas++
  else { const dice = await p.evaluate(() => document.querySelector('.academia-dice')?.textContent?.slice(0, 80)); malas.push(l.id); console.log(`MAL  ${l.curso}/${l.id} de ${l.pasos}: ${fase} ${p.err.join(' ')} ${fase.startsWith('fin') ? '' : dice}`); if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${l.id}.png` }) }
  if (fase.startsWith('parada') || p.err.length) { await cierra(p); rol = ''; p = undefined }
}
await cierra(p); await sin.close(); await con.close(); console.log(malas.length ? `${malas.length} rotas: ${malas.join(' ')}` : `bien  ${hechas} lecciones a ${ancho}, y los ${cotejados} datos guardados siguen igual`); process.exit(malas.length ? 1 : 0)
