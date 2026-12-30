import { useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { hoy } from '../dominio/fechas.ts'
import { grupo, para, QUIENES, type Quienes } from '../dominio/varios.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

/** Un mismo mensaje a varias personas, a cada una por separado. Se ve cómo queda antes de enviarlo. */
export function Varios({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), [q, pon] = useState<Quienes>('todos'), [no, quita] = useState<string[]>(() => d.atletas.map((x) => x.id)), [t, escribe] = useState(''), [mio, esMio] = useState(false), [ya, ocupa] = useState(false)
  const xs = grupo(d.atletas, q, ref), van = xs.filter((x) => !no.includes(x.id)), n = van.length, uno = van[0], rapidas = d.plantillas.flatMap((p) => p.tipo === 'mensaje' ? [p] : [])
  const cambia = (k: Quienes) => { pon(k); quita(k === 'todos' ? d.atletas.map((x) => x.id) : []); if (!mio) escribe(QUIENES[k].texto) }
  // si se corta a medias, los que ya han salido dejan de estar elegidos: reintentar no les escribe dos veces
  const envia = async () => {
    ocupa(true); const salen: string[] = []
    try { for (const x of van) { await d.enviarMensaje(x.id, para(t, x.ficha.nombre)); salen.push(x.id) } } catch { quita([...no, ...salen]); avisar(`Se han quedado ${n - salen.length} sin guardar. Vuelve a intentarlo: a los demás no se les repite.`); return } finally { ocupa(false) }
    const k = salen.length; cerrar(); avisar(d.conexion === 'sin-conexion' ? `${k === 1 ? 'Un mensaje guardado' : `${k} mensajes guardados`}. Salen al volver la conexión.` : k === 1 ? 'Un mensaje en camino.' : `${k} mensajes en camino.`)
  }
  return <Dialogo titulo="Escribir a varios" cerrar={cerrar}><div className="pila varios">
    <div className="varios-grupos" role="group" aria-label="A quién">{(Object.keys(QUIENES) as Quienes[]).map((k) => { const c = grupo(d.atletas, k, ref).length; return c || k === 'todos' ? <button key={k} type="button" aria-pressed={q === k} onClick={() => cambia(k)}>{QUIENES[k].t}<b className="num">{c}</b></button> : null })}</div>
    <details open={q === 'todos' || undefined}><summary><span>{n === xs.length ? `Las ${n} personas` : n ? `${n} de ${xs.length} personas` : 'Nadie elegido'}</span></summary><div className="fila"><button type="button" className="enlace" onClick={() => quita(n === xs.length ? xs.map((x) => x.id) : [])}>{n === xs.length ? 'Quitar a todas' : 'Elegir a todas'}</button></div><div className="varios-quien">{xs.map((x) => <label key={x.id} className="marcar"><input type="checkbox" checked={!no.includes(x.id)} onChange={(e) => quita(e.target.checked ? no.filter((i) => i !== x.id) : [...no, x.id])} /><i /><span>{x.ficha.nombre}</span></label>)}</div></details>
    <label className="campo"><span>Mensaje. Donde pongas {'{nombre}'} saldrá el de cada uno</span><textarea rows={4} maxLength={2000} value={t} onChange={(e) => { escribe(e.target.value); esMio(!!e.target.value) }} /></label>
    {rapidas.length > 0 && !t.trim() && <div className="fila envuelve">{rapidas.slice(0, 5).map((r) => <button key={r.id} type="button" className="boton chico recorta" onClick={() => { escribe(r.texto); esMio(true) }}>{r.nombre}</button>)}</div>}
    {uno && t.trim() && <div className="varios-ve"><p className="suave chica">Así le llega a {uno.ficha.nombre}</p><p>{para(t, uno.ficha.nombre)}</p></div>}
    <button type="button" className="boton principal lleno" disabled={!n || !t.trim() || ya} onClick={() => void envia()}>{!n ? 'Elige a quién' : !t.trim() ? 'Escribe el mensaje' : n === 1 ? 'Enviar a una persona' : `Enviar a ${n} personas, por separado`}</button>
  </div></Dialogo>
}
