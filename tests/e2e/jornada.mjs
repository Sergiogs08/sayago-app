/* Una jornada entera con 30 asesorados inventados: 16 van bien, 8 con ajustes, 4 con cambios y 2 que piden atención, más vacaciones, datos a medias, molestia, vídeo, pago vencido, mensajes y una revisión pospuesta.
   Comprueba que se llega al final, que cada caso raro está donde toca y que nada se envía, aprueba o borra solo. Cuenta pulsaciones; no mide a una persona. */
import { assert, decidir, enCada, fin, URL_ } from './comun.mjs'
import { siembra } from './equipo30.mjs'
const DIA = 864e5, iso = (n) => { const d = new Date(Date.now() + n * DIA); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const RARO = { vacas: 'z03', medias: 'z05', escribe: 'z07', debe: 'z10', aparte: 'z12', video: 'z14', escribe2: 'z20' }
/** Lo que se sale de lo normal, encima de las 30 */
const raros = (p) => p.evaluate(async ({ R, h, antes, dentro, hace3 }) => {
  const db = await new Promise((si) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => si(q.result) }), pide = (q) => new Promise((si) => { q.onsuccess = () => si(q.result) }), t = db.transaction(['registros', 'mensajes'], 'readwrite'), A = t.objectStore('registros'), M = t.objectStore('mensajes'), rs = await pide(A.getAll()), at = Date.now() - 36e5
  const pon = (clase, id, atletaId, datos, autor = 'demo-preparador') => A.put({ clase, id, atletaId, datos, at, autor }), borra = (r) => A.delete(A.keyPath instanceof Array ? A.keyPath.map((k) => r[k]) : r[A.keyPath])
  pon('pausa', R.vacas + '-pau', R.vacas, { desde: hace3, hasta: dentro, motivo: 'vacaciones', creada: new Date(at).toISOString() }, R.vacas)
  for (const r of rs) { if (r.atletaId === R.medias && ['dia', 'sesion'].includes(r.clase) && r.datos.fecha >= antes) borra(r); if (r.atletaId === R.vacas && r.clase === 'sesion' && r.datos.fecha >= hace3) borra(r) }
  const rev = rs.filter((r) => r.atletaId === R.aparte && r.clase === 'revision').sort((a, b) => a.datos.semana.localeCompare(b.datos.semana)).at(-1)
  pon('aplazada', R.aparte + ':apl:x', R.aparte, { clave: `rad:revision:${rev.id}`.slice(0, 80), hasta: dentro })
  const toma = rs.find((r) => r.clase === 'toma'); if (toma) pon('toma', R.video + '-tmx', R.video, { ...toma.datos, fecha: h, creada: new Date(at).toISOString(), de: undefined }, R.video)
  for (const id of [R.escribe, R.escribe2]) M.put({ id: id + '-mx', atletaId: id, autorId: id, texto: '¿Puedo cambiar la prensa por la hack? Está siempre ocupada.', creado: new Date(at).toISOString(), leido: null })
  await new Promise((si) => { t.oncomplete = si }); db.close()
}, { R: RARO, h: iso(0), antes: iso(-14), dentro: iso(5), hace3: iso(-3) })
const lee = (p) => p.evaluate(async () => { const db = await new Promise((s) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => s(q.result) }), g = (t) => new Promise((s) => { const q = db.transaction(t).objectStore(t).getAll(); q.onsuccess = () => s(q.result) }), rs = await g('registros'), ms = await g('mensajes'); db.close(); return { respuestas: rs.filter((r) => r.clase === 'respuesta').length, planes: rs.filter((r) => r.clase === 'plan').map((r) => r.id + r.datos.estado).sort(), sesiones: rs.filter((r) => r.clase === 'sesion').length, mios: ms.filter((m) => m.autorId === 'demo-preparador').length, nombres: Object.fromEntries(rs.filter((r) => r.clase === 'atleta').map((r) => [r.id, r.datos.nombre])) } })
await enCada('jornada', async ({ p, w, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.pendientes a').first().waitFor(); await siembra(p); await raros(p)
  const t0 = Date.now(); await p.reload(); await p.locator('.centro-cola [data-id]').first().waitFor(); const abre = Date.now() - t0, antes = await lee(p), N = antes.nombres; assert.equal(Object.keys(N).length, 30)
  let toques = 0; const da = async (l) => { toques++; await l.click() }, filtro = (n) => p.getByRole('button', { name: new RegExp(n + '$') }), radar = async () => { await da(p.getByRole('link', { name: /^Radar/ }).first()); await p.locator('.centro-cola').waitFor() }, clases = (id) => p.locator(`.centro-cola [data-id="${id}"]`).evaluateAll((es) => es.map((e) => e.dataset.clase + ' ' + e.innerText.replace(/\n/g, ' ')))
  await foto('radar')
  // El titular y la cola cuentan a la misma gente, o el titular dice quién sobra
  const cuadra = async () => { const c = await p.locator('.centro-cab').innerText(), n = Number(/Te esperan (\d+)/i.exec(c)?.[1] ?? 1), mas = Number(/Otras (\d+)/.exec(c)?.[1] ?? (/Otra persona/.test(c) ? 1 : 0)), todo = Number(/\d+/.exec(await p.locator('.centro-filtros button').first().innerText())[0]); assert.equal(n + mas, todo, c) }; await cuadra()
  // Cada caso raro, donde toca
  await filtro('Revisiones').click(); assert.equal(await p.locator(`.centro-cola [data-id="${RARO.aparte}"]`).count(), 0, 'la pospuesta no vuelve antes de su día')
  await filtro('Todo').click(); const vac = (await clases(RARO.vacas)).join(); assert.doesNotMatch(vac, /sin entrenar|no entrena|días sin/i, 'de vacaciones no se le reclama entrenar: ' + vac)
  // Las revisiones, seguidas y con lo que propone cada borrador; donde no hay, se escribe
  await da(p.locator('.centro-revisa')); let hechas = 0, escritas = 0, conCambio = 0, seguidas = 0
  for (;;) {
    const c = p.locator('.tanda-una'); const q0 = decidir(c); await q0.listo(); const n = await c.locator('h2').first().innerText(); assert.notEqual(n, N[RARO.aparte], 'la pospuesta no entra en la tanda')
    const frena = await q0.frena() > 0, cambia = !frena && !/No cambia su plan/.test(await q0.de.locator('.opciones-caso [data-si]').first().innerText()); if (cambia) { conCambio++; await da(q0.de.locator('.decide-mas').getByRole('button', { name: 'Mantener' })) } if (await q0.atiende('Lo he visto. Hoy te escribo con calma y vemos esa molestia antes de tocar nada.')) { escritas++; toques++ } if (frena) toques++; if (!frena && !cambia) seguidas++
    if (!hechas) await foto('tanda'); await da(q0.aprueba); hechas++
    await p.waitForFunction((q) => { const h = document.querySelector('.tanda-una h2'); return !h || h.innerText !== q }, n); if (!await c.count()) break
  }
  await foto('tanda-fin'); const tr = toques, d1 = await lee(p); assert.equal(d1.respuestas - antes.respuestas, hechas, 'una respuesta por cada envío, ni una más'); assert.equal(hechas, 29); assert.deepEqual(d1.planes, antes.planes, 'mantener no toca ningún plan'); assert.ok(escritas >= 1 && escritas <= 6, 'solo se escribe a mano donde hay que leer despacio: ' + escritas); assert.ok(seguidas >= 12, 'los que van bien se aprueban de un toque: ' + seguidas)
  // Mensajes: quien también envió su revisión queda atendido en la misma decisión, con lo suyo leído
  await radar(); assert.equal(await filtro('Mensajes').count(), 0, 'no queda ningún mensaje por abrir'); for (const id of [RARO.escribe, RARO.escribe2]) assert.ok(!(await clases(id)).join().includes('mensajes'), N[id])
  assert.equal((await lee(p)).mios, antes.mios, 'ningún mensaje sale solo')
  // Vídeo sin mirar
  await filtro('Técnica').click(); toques++; assert.ok((await clases(RARO.video)).length, 'falta el vídeo de ' + N[RARO.video])
  // Planes que se acaban: borradores, sin aprobar ninguno
  const d2 = await lee(p), activos = (d) => d.planes.filter((q) => !q.endsWith('borrador')); assert.deepEqual(activos(d2), activos(antes)); assert.equal(d2.sesiones, antes.sesiones, 'el historial no se toca')
  await filtro('Todo').click(); const quedan = await p.locator('.centro-cola [data-id]').evaluateAll((es) => new Set(es.map((e) => e.dataset.id)).size); await cuadra(); await foto('final')
  console.log(JSON.stringify({ ancho: w, abre_ms: abre, revisiones: hechas, a_mano: escritas, de_un_toque: seguidas, con_cambio_preparado: conCambio, pulsaciones_revisiones: tr, pulsaciones: toques, quedan_en_radar: quedan }))
}, { tres: false })
await fin()
