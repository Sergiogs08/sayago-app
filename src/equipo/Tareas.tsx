import { lazy, Suspense, useState } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { avance, cumplimiento, hechaEn, pesos, textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import type { Objetivo, Tarea } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Barra, Dialogo, Fecha, Lamina, Numero, Segmento } from '../ui/piezas.tsx'

const Mandar = lazy(() => import('../academia/Guias.tsx').then((m) => ({ default: m.Mandar })))
const REP = [['una', 'Una vez'], ['diaria', 'Cada día'], ['semanal', 'Cada semana']] as const
export function Tareas() {
  const { d, x } = useSujeto(), ref = hoy(), [nueva, ponN] = useState<'tarea' | 'objetivo' | 'leccion' | null>(null), vivas = x.tareas.filter((t) => t.activa), sinId = <T extends { id: string }>({ id: _i, ...t }: T) => t
  const estado = (t: Tarea & { id: string }) => { if (t.repetir !== 'una') { const c = cumplimiento(x, t, ref); return { t: `${c.hechas} de ${c.total} ${t.repetir === 'diaria' ? 'días' : 'semanas'}`, c: c.hechas / c.total >= 0.7 ? 'bien' : 'oro', pct: (c.hechas / c.total) * 100 } } const h = hechaEn(x, t, ref); return { t: h ? 'Hecha' : t.para && t.para < ref ? 'Fuera de plazo' : 'Pendiente', c: h ? 'bien' : t.para && t.para < ref ? 'mal' : 'oro', pct: null } }
  return (
    <Lamina titulo="Tareas y objetivos" ancho={1080}>
      <div className="dos par">
        <section className="pila"><header className="fila entre"><h1>Tareas</h1><div className="fila"><button type="button" className="boton chico" onClick={() => ponN('tarea')}>Añadir tarea</button><button type="button" className="boton chico" onClick={() => ponN('leccion')}>Enseñarle algo</button></div></header>
          {!vivas.length && <p className="suave">Encargos que no son entreno ni dieta: subir vídeos, dormir antes, pedir cita. Aparecen en su pantalla de hoy.</p>}
          <ul className="lista">{vivas.map((t) => { const e = estado(t); return <li key={t.id} className="pila junta" style={{ padding: '13px 0' }}><div className="fila entre"><b>{t.titulo}</b><span className={'pastilla ' + e.c}>{e.t}</span></div>{(t.detalle || t.para) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}{e.pct !== null && <Barra pct={e.pct} />}<button type="button" className="enlace" onClick={() => void d.guardar('tarea', t.id, x.id, { ...sinId(t), activa: false })}>Retirar</button></li> })}</ul></section>
        <section className="pila"><header className="fila entre"><h1>Objetivos</h1><button type="button" className="boton chico" onClick={() => ponN('objetivo')}>Añadir objetivo</button></header>
          {!x.objetivos.length && <p className="suave">Un peso, una marca o una meta escrita. El avance sale de lo que registra.</p>}
          <ul className="lista">{[...x.objetivos].reverse().map((o) => { const a = avance(x, o); return <li key={o.id} className="pila junta" style={{ padding: '13px 0' }}><div className="fila entre"><b>{o.titulo}</b><span className="suave num chica fijo">{o.estado !== 'abierto' ? (o.estado === 'logrado' ? 'Logrado' : 'Cerrado') : a.actual !== null && o.meta !== undefined ? `${num(a.actual)} de ${num(o.meta)} kg` : o.para ? `para el ${corta(o.para)}` : ''}</span></div>{a.pct !== null && <Barra pct={a.pct} />}{o.estado === 'abierto' && <div className="fila"><button type="button" className="enlace" onClick={() => void d.guardar('objetivo', o.id, x.id, { ...sinId(o), estado: 'logrado', logrado: hoy() })}>Marcar logrado</button><button type="button" className="enlace" onClick={() => void d.guardar('objetivo', o.id, x.id, { ...sinId(o), estado: 'cerrado' })}>Cerrar</button></div>}</li> })}</ul></section>
      </div>
      {nueva === 'tarea' && <NuevaTarea cerrar={() => ponN(null)} />}{nueva === 'leccion' && <Suspense fallback={null}><Mandar a={x.id} cerrar={() => ponN(null)} /></Suspense>}{nueva === 'objetivo' && <NuevoObjetivo cerrar={() => ponN(null)} />}
    </Lamina>
  )
}
function NuevaTarea({ cerrar }: { cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisarEnvio } = useMarco(), [t, pon] = useState<{ titulo: string; detalle: string; repetir: Tarea['repetir']; para: string }>({ titulo: '', detalle: '', repetir: 'una', para: '' })
  const crear = async () => { if (await d.guardar('tarea', nuevoId(), x.id, { titulo: t.titulo.trim(), ...(t.detalle.trim() && { detalle: t.detalle.trim() }), repetir: t.repetir, ...(t.repetir === 'una' && t.para && { para: t.para }), creada: hoy(), activa: true })) { avisarEnvio('Tarea enviada.'); cerrar() } }
  return <Dialogo titulo="Añadir tarea" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void crear() }}>
    <label className="campo"><span>Qué tiene que hacer</span><input value={t.titulo} maxLength={120} required autoFocus onChange={(e) => pon({ ...t, titulo: e.target.value })} /></label>
    <label className="campo"><span>Detalle, si hace falta</span><textarea value={t.detalle} maxLength={1000} onChange={(e) => pon({ ...t, detalle: e.target.value })} /></label>
    <Segmento nombre="Frecuencia" v={t.repetir} op={REP} alCambiar={(repetir) => pon({ ...t, repetir })} />
    {t.repetir === 'una' && <Fecha etiqueta="Para cuándo, si tiene fecha" min={hoy()} v={t.para} alCambiar={(q) => pon({ ...t, para: q })} />}
    <button className="boton principal lleno" disabled={!t.titulo.trim()}>Enviar tarea</button></form></Dialogo>
}
function NuevoObjetivo({ cerrar }: { cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [tipo, ponT] = useState<Objetivo['tipo']>('marca'), [titulo, ponTi] = useState(''), [meta, ponM] = useState<number | null>(null), [reps, ponR] = useState<number | null>(5), [para, ponP] = useState('')
  const ids = [...new Set([...(x.rutina?.contenido.dias.flatMap((q) => q.items.map((i) => i.ejercicioId)) ?? []), ...d.ejercicios.keys()])], [ej, ponEj] = useState(ids[0]!)
  const vale = tipo === 'libre' ? !!titulo.trim() : !!meta && (tipo === 'peso' || !!reps)
  const crear = async () => {
    const desde = tipo === 'peso' ? pesos(x.dias).at(-1)?.v : tipo === 'marca' ? avance(x, { tipo, titulo: '', ejercicioId: ej, reps: reps!, estado: 'abierto', creado: hoy() }).actual ?? undefined : undefined
    const o: Objetivo = { tipo, titulo: tipo === 'libre' ? titulo.trim() : tipo === 'peso' ? `Pesar ${num(meta!)} kg` : `${d.ejercicios.get(ej)!.nombre}, ${textoSerie({ kg: meta!, reps: reps! }, d.ejercicios.get(ej))}`, estado: 'abierto', creado: hoy(), ...(para && { para }), ...(tipo !== 'libre' && { meta: meta!, ...(desde !== undefined && { desde }) }), ...(tipo === 'marca' && { ejercicioId: ej, reps: reps! }) }
    if (await d.guardar('objetivo', nuevoId(), x.id, o)) { avisar('Objetivo guardado.'); cerrar() }
  }
  return <Dialogo titulo="Añadir objetivo" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void crear() }}>
    <Segmento nombre="Tipo" v={tipo} op={[['marca', 'Marca'], ['peso', 'Peso'], ['libre', 'Otro']]} alCambiar={ponT} />
    {tipo === 'libre' && <label className="campo"><span>Objetivo</span><input value={titulo} maxLength={120} onChange={(e) => ponTi(e.target.value)} /></label>}
    {tipo === 'marca' && <label className="campo"><span>Ejercicio</span><select value={ej} onChange={(e) => ponEj(e.target.value)}>{ids.map((i) => <option key={i} value={i}>{d.ejercicios.get(i)?.nombre}</option>)}</select></label>}
    {tipo !== 'libre' && <div className="rejilla"><label className="campo"><span>{tipo === 'peso' ? 'Peso corporal (kg)' : 'Kilos'}</span><Numero v={meta} alCambiar={ponM} max={1000} /></label>{tipo === 'marca' && <label className="campo"><span>Repeticiones</span><Numero v={reps} alCambiar={ponR} dec={0} max={60} /></label>}</div>}
    <Fecha etiqueta="Para cuándo, si tiene fecha" min={hoy()} v={para} alCambiar={(q) => ponP(q)} />
    <button className="boton principal lleno" disabled={!vale}>Guardar objetivo</button></form></Dialogo>
}
