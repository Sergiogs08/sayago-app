/* Un equipo inventado de 30 para medir el trabajo del preparador. Parte de las fichas de la demostración: las repite con otro nombre dentro del navegador, sin tocar la app ni el servidor.
   Reparto: 16 que evolucionan bien, 8 con ajustes habituales, 4 con cambios de peso y 2 que piden atención. A todos les falta la respuesta de su última revisión. */
export const REPARTO = { bien: ['a01', 'a07', 'a09', 'a10', 'a12', 'a08'], ajuste: ['a03', 'a05', 'a06', 'a11'], cambio: ['a11', 'a06'], atencion: ['a02', 'a04'] }
const N = 'Adrián Soler,Alba Quintana,Bruno Lago,Celia Duarte,Diego Ferrer,Elsa Marín,Fabio Rueda,Gema Luján,Iker Bravo,Inés Tovar,Jorge Peña,Julia Ramos,Kevin Sanz,Laia Vidal,León Castro,Lorena Gil,Mario Vega,Marta Ríos,Nico Parra,Noa Serra,Óscar Mena,Olga Prado,Pablo Rey,Raquel Sáez,Rubén Cano,Sonia Vera,Teo Nadal,Vera Pons,Víctor Leal,Zoe Arias'.split(',')
/** Quién sale de qué ficha */
export const EQUIPO = Object.entries({ bien: 16, ajuste: 8, cambio: 4, atencion: 2 }).flatMap(([t, n]) => Array.from({ length: n }, (_, i) => ({ t, de: REPARTO[t][i % REPARTO[t].length] }))).map((q, i) => ({ ...q, id: 'z' + String(i + 1).padStart(2, '0'), n: N[i] }))
/** Con la app ya abierta en la demostración del preparador, cambia sus fichas por las 30 y vuelve a cargar */
export async function siembra(p, equipo = EQUIPO) {
  await p.evaluate(async (equipo) => {
    const db = await new Promise((si, no) => { const q = indexedDB.open('sayago-demo-3'); q.onsuccess = () => si(q.result); q.onerror = () => no(q.error) }), pide = (q) => new Promise((si, no) => { q.onsuccess = () => si(q.result); q.onerror = () => no(q.error) })
    const t = db.transaction(['registros', 'mensajes', 'cola'], 'readwrite'), R = t.objectStore('registros'), M = t.objectStore('mensajes'), rs = await pide(R.getAll()), ms = await pide(M.getAll()); R.clear(); M.clear(); t.objectStore('cola').clear()
    const cambia = (o, de, id) => JSON.parse(JSON.stringify(o).replaceAll(de, id))
    for (const r of rs) if (!r.atletaId) R.put(r)
    for (const q of equipo) {
      const suyos = rs.filter((r) => r.atletaId === q.de), ult = suyos.filter((r) => r.clase === 'revision').sort((a, b) => a.datos.semana.localeCompare(b.datos.semana)).at(-1)
      for (const r of suyos) {
        if (r.clase === 'respuesta' && r.datos.revisionId === ult?.id) continue
        const c = cambia(r, q.de, q.id); if (c.clase === 'atleta') c.datos.nombre = q.n
        // la molestia de la ficha de origen solo la conserva quien pide atención
        if (c.clase === 'revision' && q.t !== 'atencion' && r === ult) { c.datos.molestias = ''; }
        R.put(c)
      }
      for (const m of ms) if (m.atletaId === q.de) M.put({ ...cambia(m, q.de, q.id), leido: m.leido ?? new Date().toISOString() })
    }
    await new Promise((si, no) => { t.oncomplete = si; t.onerror = () => no(t.error) }); db.close(); sessionStorage.removeItem('sayago-centro')
  }, equipo)
  await p.reload(); await p.locator('.pendientes a').first().waitFor()
}
