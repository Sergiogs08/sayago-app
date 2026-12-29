import { useEffect, useRef, useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import { hoy } from '../dominio/fechas.ts'
import { archivosDe } from '../dominio/tecnica.ts'
import type { Archivo, Plantilla } from '../dominio/tipos.ts'
import { grabarVoz } from '../media/comprimir.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { tiempo } from './Escenario.tsx'

export interface VozNueva { blob: Blob; dur: number }
let sonando: HTMLAudioElement | null = null
/** Botón que hace sonar una indicación. Solo suena una a la vez. */
export function Escuchar({ voz, blob, texto = 'Escuchar', grande, oida }: { voz?: Archivo; blob?: Blob; texto?: string; grande?: boolean; oida?: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [e, pon] = useState<'' | 'trae' | 'suena'>(''), a = useRef<HTMLAudioElement | null>(null), [k, ponK] = useState(0), dur = voz?.dur ?? 0
  useEffect(() => () => { a.current?.pause(); if (a.current?.src) URL.revokeObjectURL(a.current.src) }, [])
  const tocar = async () => {
    if (e === 'suena') { a.current?.pause(); return }
    // El elemento se crea dentro del toque: en iPhone, si no, no suena
    const q = a.current ?? (a.current = new Audio()); sonando?.pause(); sonando = q
    try {
      if (!q.src) { pon('trae'); q.src = URL.createObjectURL(blob ?? await d.traerArchivo(voz!.ruta)); q.onended = q.onpause = () => { pon(''); ponK(0) }; q.ontimeupdate = () => ponK(q.currentTime) }
      await q.play(); pon('suena'); oida?.()
    } catch (x) { pon(''); avisar(explicar(x)) }
  }
  return <button type="button" className={'boton escucha' + (grande ? ' lleno' : ' chico')} aria-label={e === 'suena' ? 'Parar la voz' : texto} onClick={() => void tocar()}><Trazo n={e === 'suena' ? 'pausa' : 'voz'} /><span>{e === 'trae' ? 'Trayendo' : texto}</span>{dur > 0 && <span className="num suave">{tiempo(e === 'suena' ? Math.max(0, dur - k) : dur)}</span>}</button>
}
/** Grabar una frase corta, oírla y repetirla */
export function PonerVoz({ v, pon, max = 45 }: { v: VozNueva | null; pon: (v: VozNueva | null) => void; max?: number }) {
  const { avisar } = useMarco(), g = useRef<Awaited<ReturnType<typeof grabarVoz>> | null>(null), [s, ponS] = useState<number | null>(null), acaba = useRef(async () => {})
  acaba.current = async () => { const q = g.current; g.current = null; if (!q) return; const r = await q.parar(); ponS(null); if (r.dur < 0.6) avisar('Ha durado muy poco.'); else pon({ blob: r.blob, dur: Math.round(r.dur * 10) / 10 }) }
  useEffect(() => { if (s === null) return; const h = setTimeout(() => { if (s + 1 >= max) void acaba.current(); else ponS(s + 1) }, 1000); return () => clearTimeout(h) }, [s, max])
  useEffect(() => () => g.current?.tirar(), [])
  if (v) return <div className="fila"><Escuchar blob={v.blob} voz={{ ruta: '', dur: v.dur }} texto="Oírla" /><button type="button" className="enlace" onClick={() => pon(null)}>Quitar la voz</button></div>
  return <button type="button" className={'boton lleno' + (s !== null ? ' rojo' : '')} onClick={() => { if (s !== null) void acaba.current(); else void grabarVoz().then((q) => { g.current = q; ponS(0) }).catch((e) => avisar((e as Error).message)) }}><Trazo n="micro" />{s !== null ? <>Terminar <span className="num">{tiempo(s)}</span></> : 'Decirlo con tu voz'}</button>
}

type Indicacion = Extract<Plantilla, { tipo: 'indicacion' }> & { id: string }
export const indicaciones = (ps: (Plantilla & { id: string })[]) => ps.filter((p): p is Indicacion => p.tipo === 'indicacion')
/** Biblioteca del preparador: sus frases, con o sin voz, para no repetirse */
export function Indicaciones({ ejercicioId, usar, cerrar }: { ejercicioId?: string; usar?: (p: Indicacion) => void; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [q, ponQ] = useState(''), [nueva, ponN] = useState(false), todas = indicaciones(d.plantillas), xs = todas.filter((p) => (p.texto + ' ' + (p.error ?? '')).toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => +(b.ejercicioId === ejercicioId && !!ejercicioId) - +(a.ejercicioId === ejercicioId && !!ejercicioId) || a.texto.localeCompare(b.texto))
  const quitar = async (p: Indicacion) => {
    // Si alguna indicación ya enviada usa esa misma voz, el archivo se queda: borrar la plantilla no puede dejar mudo a nadie
    const enUso = d.atletas.some((x) => x.ecos.some((e) => e.voz?.ruta === p.voz?.ruta)); if (await d.borrar('plantilla', p.id)) { if (!enUso) await d.quitarArchivos(archivosDe(p)); avisar('Indicación quitada.') }
  }
  if (nueva) return <NuevaIndicacion ejercicioId={ejercicioId} cerrar={() => ponN(false)} />
  return <Dialogo titulo="Mis indicaciones" cerrar={cerrar}>
    {todas.length > 4 && <input className="entrada" type="search" placeholder="Buscar" aria-label="Buscar una indicación" value={q} onChange={(e) => ponQ(e.target.value)} />}
    {xs.length ? <ul className="lista">{xs.map((p) => <li key={p.id} className="pila junta" style={{ padding: '14px 0' }}><p><b>{p.texto}</b>{(p.error || p.ejercicioId) && <><br /><span className="suave chica">{[p.error, p.ejercicioId && d.ejercicios.get(p.ejercicioId)?.nombre].filter(Boolean).join(', ')}</span></>}</p><div className="fila envuelve">{usar && <button type="button" className="boton chico" onClick={() => usar(p)}>Usar</button>}{p.voz && <Escuchar voz={p.voz} />}<button type="button" className="enlace" onClick={() => void quitar(p)}>Quitar</button></div></li>)}</ul> : <p className="suave">{todas.length ? 'Ninguna coincide.' : 'Guarda aquí las frases que más repites. Con tu voz, suenan igual para todos.'}</p>}
    <button type="button" className="boton principal lleno" onClick={() => ponN(true)}>Nueva indicación</button>
  </Dialogo>
}
function NuevaIndicacion({ ejercicioId, cerrar }: { ejercicioId?: string; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [t, pon] = useState(''), [err, ponE] = useState(''), [v, ponV] = useState<VozNueva | null>(null), [solo, ponSolo] = useState(!!ejercicioId), [ya, ponYa] = useState(false)
  const guardar = async () => { ponYa(true); const ruta = v && (await d.guardarArchivo(d.usuario.id, v.blob)); if (await d.guardar('plantilla', nuevoId(), null, { tipo: 'indicacion', nombre: t.trim().slice(0, 80), creada: hoy(), texto: t.trim(), ...(ruta && { voz: { ruta, dur: v!.dur, bytes: v!.blob.size } }), ...(solo && ejercicioId && { ejercicioId }), ...(err.trim() && { error: err.trim() }) })) { avisar('Indicación guardada.'); cerrar() } else ponYa(false) }
  return <Dialogo titulo="Nueva indicación" cerrar={cerrar}><label className="campo"><span>La frase</span><textarea rows={3} maxLength={300} value={t} onChange={(e) => pon(e.target.value)} placeholder="Empuja el suelo, no la barra." /></label><label className="campo"><span>Qué fallo corrige, si quieres</span><input value={err} maxLength={60} onChange={(e) => ponE(e.target.value)} placeholder="Se levanta la cadera" /></label><PonerVoz v={v} pon={ponV} />
    {ejercicioId && <label className="marcar"><input type="checkbox" checked={solo} onChange={(e) => ponSolo(e.target.checked)} /><i /><span>Sobre todo para {d.ejercicios.get(ejercicioId)?.nombre.toLowerCase()}</span></label>}
    <button type="button" className="boton principal lleno" disabled={!t.trim() || ya} onClick={() => void guardar()}>Guardar indicación</button></Dialogo>
}
