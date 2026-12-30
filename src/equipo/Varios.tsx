import { useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { hoy } from '../dominio/fechas.ts'
import { DATOS, grupo, QUIENES, rellena, type Dato, type Quienes } from '../dominio/varios.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { Trazo } from '../ui/iconos.tsx'
import { useMarco } from '../ui/contexto.tsx'
import { Dialogo } from '../ui/piezas.tsx'

/** Un mismo mensaje a varias personas, a cada una por separado. Se ve cómo queda antes de enviarlo. */
export function Varios({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), [q, pon] = useState<Quienes>('todos'), [no, quita] = useState<string[]>(() => d.atletas.map((x) => x.id)), [t, escribe] = useState(''), [mio, esMio] = useState(false), [ya, ocupa] = useState(false), [suyos, ponSuyos] = useState<Record<string, string>>({}), [i, mira] = useState(0), caja = useRef<HTMLTextAreaElement>(null)
  const xs = grupo(d.atletas, q, ref), elegidos = xs.filter((x) => !no.includes(x.id)), texto = (x: Expediente) => suyos[x.id] !== undefined ? { texto: suyos[x.id]!.trim(), faltan: [] } : rellena(t, x, ref), sin = elegidos.filter((x) => texto(x).faltan.length), van = elegidos.filter((x) => { const q = texto(x); return !q.faltan.length && q.texto }), n = van.length, k0 = Math.min(i, Math.max(0, elegidos.length - 1)), uno = elegidos[k0], rapidas = d.plantillas.flatMap((p) => p.tipo === 'mensaje' ? [p] : [])
  const cambia = (k: Quienes) => { pon(k); quita(k === 'todos' ? d.atletas.map((x) => x.id) : []); if (!mio) escribe(QUIENES[k].texto) }
  // si se corta a medias, los que ya han salido dejan de estar elegidos: reintentar no les escribe dos veces
  const envia = async () => {
    ocupa(true); const salen: string[] = []
    try { for (const x of van) { await d.enviarMensaje(x.id, texto(x).texto); salen.push(x.id) } } catch { quita([...no, ...salen]); avisar(`Se han quedado ${n - salen.length} sin guardar. Vuelve a intentarlo: a los demás no se les repite.`); return } finally { ocupa(false) }
    const k = salen.length; cerrar(); avisar(d.conexion === 'sin-conexion' ? `${k === 1 ? 'Un mensaje guardado' : `${k} mensajes guardados`}. Salen al volver la conexión.` : k === 1 ? 'Un mensaje en camino.' : `${k} mensajes en camino.`)
  }
  const mete = (k: Dato) => { const c = caja.current, a = c?.selectionStart ?? t.length, b = c?.selectionEnd ?? a; escribe(`${t.slice(0, a)}{${k}}${t.slice(b)}`); esMio(true); requestAnimationFrame(() => { c?.focus(); c?.setSelectionRange(a + k.length + 2, a + k.length + 2) }) }
  return <Dialogo titulo="Escribir a varios" cerrar={cerrar}><div className="pila varios">
    <div className="varios-grupos" role="group" aria-label="A quién">{(Object.keys(QUIENES) as Quienes[]).map((k) => { const c = grupo(d.atletas, k, ref).length; return c || k === 'todos' ? <button key={k} type="button" aria-pressed={q === k} onClick={() => cambia(k)}>{QUIENES[k].t}<b className="num">{c}</b></button> : null })}</div>
    <details open={q === 'todos' || undefined}><summary><span>{elegidos.length === xs.length ? `Las ${xs.length} personas` : elegidos.length ? `${elegidos.length} de ${xs.length} personas` : 'Nadie elegido'}</span></summary><div className="fila"><button type="button" className="enlace" onClick={() => quita(elegidos.length === xs.length ? xs.map((x) => x.id) : [])}>{elegidos.length === xs.length ? 'Quitar a todas' : 'Elegir a todas'}</button></div><div className="varios-quien">{xs.map((x) => <label key={x.id} className="marcar"><input type="checkbox" checked={!no.includes(x.id)} onChange={(e) => quita(e.target.checked ? no.filter((i) => i !== x.id) : [...no, x.id])} /><i /><span>{x.ficha.nombre}</span></label>)}</div></details>
    <label className="campo"><span>Mensaje. Donde pongas {'{nombre}'} saldrá el de cada uno</span><textarea ref={caja} rows={4} maxLength={2000} value={t} onChange={(e) => { escribe(e.target.value); esMio(!!e.target.value) }} /></label>
    {rapidas.length > 0 && !t.trim() && <div className="fila envuelve">{rapidas.slice(0, 5).map((r) => <button key={r.id} type="button" className="boton chico recorta" onClick={() => { escribe(r.texto); esMio(true) }}>{r.nombre}</button>)}</div>}
    <div className="fila envuelve varios-datos" role="group" aria-label="Poner un dato de cada uno">{(Object.keys(DATOS) as Dato[]).map((k) => <button key={k} type="button" className="enlace chica" onClick={() => mete(k)}>{DATOS[k][0]}</button>)}</div>
    {uno && (t.trim() || suyos[uno.id]) && <div className="varios-ve"><div className="fila entre"><p className="suave chica">Así le llega a {uno.ficha.nombre}</p>{elegidos.length > 1 && <span className="fila"><button type="button" className="mando" aria-label="Mensaje anterior" disabled={!k0} onClick={() => mira(k0 - 1)}><Trazo n="atras" /></button><span className="num chica">{k0 + 1} de {elegidos.length}</span><button type="button" className="mando" aria-label="Mensaje siguiente" disabled={k0 >= elegidos.length - 1} onClick={() => mira(k0 + 1)}><Trazo n="delante" /></button></span>}</div>
      {suyos[uno.id] !== undefined ? <><textarea className="entrada" rows={4} maxLength={2000} aria-label={`Mensaje solo para ${uno.ficha.nombre}`} value={suyos[uno.id]} onChange={(e) => ponSuyos({ ...suyos, [uno.id]: e.target.value })} /><button type="button" className="enlace chica" onClick={() => { const { [uno.id]: _, ...q } = suyos; ponSuyos(q) }}>Volver al texto común</button></> : <><p>{texto(uno).texto}</p>{texto(uno).faltan.length > 0 && <p className="oro chica">Le falta: {texto(uno).faltan.join(', ')}.</p>}<button type="button" className="enlace chica" onClick={() => ponSuyos({ ...suyos, [uno.id]: texto(uno).texto })}>Cambiar solo el suyo</button></>}</div>}
    {sin.length > 0 && <p className="chica" role="status">{sin.length === 1 ? `A ${sin[0]!.ficha.nombre} le falta un dato: no se le envía. Cambia el suyo o quita ese dato.` : `A ${sin.length} personas les falta un dato: no se les envía. Cambia el suyo o quita ese dato.`}</p>}
    <button type="button" className="boton principal lleno" disabled={!n || ya} onClick={() => void envia()}>{!elegidos.length ? 'Elige a quién' : !n ? sin.length ? 'Faltan datos' : 'Escribe el mensaje' : n === 1 ? 'Enviar a una persona' : `Enviar a ${n} personas, por separado`}</button>
  </div></Dialogo>
}
