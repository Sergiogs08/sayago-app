/* Personas inventadas para recorrer la app con cada tipo de asesorado. Salen de las fichas de la demostración, dentro del navegador: no se toca la app ni ningún servidor. */
export const GENTE = {
  principiante: { de: 'a12', ficha: { nombre: 'Paula Rey', nivel: 'principiante', objetivo: 'Empezar a entrenar con seguridad.' } },
  grasa: { de: 'a09', ficha: { nombre: 'Hugo Medina', objetivo: 'Bajar peso y moverse más.' } },
  avanzado: { de: 'a05', ficha: { nombre: 'Iván Romero' } },
  culturista: { de: 'a02', ficha: { nombre: 'Lucía Ferrer' } },
  bombero: { de: 'a03', ficha: { nombre: 'Daniel Ortega', nivel: 'intermedio', fase: 'mantenimiento', objetivo: 'Preparar las pruebas físicas de bombero.', vista: { perfil: 'oposicion' } } },
  pocaAdherencia: { de: 'a06', ficha: { nombre: 'Nerea Campos' } },
  molestias: { de: 'a04', ficha: { nombre: 'Carmen Soto', limitaciones: 'Molestia en la rodilla derecha al bajar escaleras.' } },
  vacaciones: { de: 'a01', ficha: { nombre: 'Marcos Vidal' }, pausa: true },
  sinPlan: { de: 'a12', ficha: { nombre: 'Paula Rey' }, sin: ['plan', 'sesion', 'objetivo', 'tarea', 'cumplida', 'reconocimiento'] },
  recien: { de: 'a12', ficha: { nombre: 'Noa Serra' }, soloFicha: true },
  dosAnos: { de: 'a01', ficha: { nombre: 'Marcos Vidal' }, semanas: 104 },
}
/** Con la demostración del atleta ya abierta, convierte a su asesorado en otra persona y vuelve a cargar */
export async function esDe(p, quien) {
  const n = await p.evaluate(async (q) => {
    const db = await new Promise((s) => { const o = indexedDB.open('sayago-demo-3'); o.onsuccess = () => s(o.result) }), pide = (o) => new Promise((s, no) => { o.onsuccess = () => s(o.result); o.onerror = () => no(o.error) })
    const t = db.transaction(['registros', 'mensajes', 'cola'], 'readwrite'), R = t.objectStore('registros'), M = t.objectStore('mensajes'), rs = await pide(R.getAll()), ms = await pide(M.getAll()); R.clear(); M.clear(); t.objectStore('cola').clear()
    const pasa = (o) => JSON.parse(JSON.stringify(o).replaceAll(q.de, 'a01')), hoy = new Date().toLocaleDateString('sv'), mas = (f, d) => { const x = new Date(f + 'T12:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10) }
    let n = 0; const mete = (r) => { R.put(r); n++ }, suyos = rs.filter((r) => r.atletaId === q.de && !q.sin?.includes(r.clase) && (!q.soloFicha || r.clase === 'atleta')).map(pasa)
    for (const r of rs) if (!r.atletaId) mete(r)
    for (const r of suyos) { if (r.clase === 'atleta') { Object.assign(r.datos, q.ficha); if (q.soloFicha) { r.datos.alta = hoy; delete r.datos.metas } } mete(r) }
    if (q.pausa) mete({ clase: 'pausa', id: 'a01:pausa:v', atletaId: 'a01', autor: 'a01', at: Date.now(), datos: { desde: mas(hoy, -2), hasta: mas(hoy, 5), motivo: 'vacaciones', nota: 'Unos días en la playa.', creada: mas(hoy, -4) } })
    const claves = { sesion: 'fecha', dia: 'fecha', medida: 'fecha', revision: 'semana' }
    for (let v = 1; v * 12 < (q.semanas ?? 0); v++) for (const r of suyos) if (['sesion', 'dia', 'medida', 'revision', 'respuesta'].includes(r.clase)) { const c = structuredClone(r), k = claves[r.clase]; c.id = /\d{4}-\d\d-\d\d/.test(r.id) && r.clase !== 'sesion' ? r.id.replace(/\d{4}-\d\d-\d\d/, (f) => mas(f, -v * 84)) : `${r.id}-h${v}`; if (k) c.datos[k] = mas(c.datos[k], -v * 84); if (r.clase === 'respuesta') c.datos.revisionId = c.datos.revisionId.replace(/\d{4}-\d\d-\d\d/, (f) => mas(f, -v * 84)); mete(c) }
    if (!q.soloFicha) for (const m of ms) if (m.atletaId === q.de) M.put(pasa(m))
    await new Promise((s, no) => { t.oncomplete = s; t.onerror = () => no(t.error) }); db.close(); return n
  }, quien)
  await p.reload(); await p.locator('.nav').waitFor(); return n
}
