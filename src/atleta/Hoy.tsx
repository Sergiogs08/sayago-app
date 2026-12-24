import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import type { Almacen } from '../datos/almacen.ts'
import { dietaDe, macros, periodoDe, planDeHoy, revisionPendiente, semanaDe, series, tareasDe, type Expediente } from '../dominio/analisis.ts'
import { aFecha, corta, DIAS, hoy, larga, num } from '../dominio/fechas.ts'
import type { Tarea } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { AvisoClave } from '../ui/AvisoClave.tsx'
import { AvisoInstalar } from '../ui/Instalar.tsx'
import { Lamina, Numero } from '../ui/piezas.tsx'
import { empezar, enCurso, guardarDia, resumenItem } from './acciones.ts'

export const marcarTarea = (d: Almacen, x: Expediente, t: Tarea & { id: string }, hecha: boolean) => { const periodo = periodoDe(t, hoy()); return d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha, at: new Date().toISOString() }) }
const FREC = { una: '', diaria: 'Cada día', semanal: 'Cada semana' }

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy()
  const r = x.rutina?.contenido ?? null, dia = r && planDeHoy(r, f), ej = d.ejercicios
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && s.fin && s.diaId === dia?.id), ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f), sig = comidas?.comidas.find((c) => !dd?.comidas[c.id])
  const [peso, ponPeso] = useState<number | null>(null), tareas = tareasDe(x, f), pend = revisionPendiente(x, f), sin = d.noLeidos(x.id)
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const proximo = r?.dias.filter((q) => q.dia).map((q) => ({ q, n: (q.dia! - (aFecha(f).getDay() || 7) + 7) % 7 || 7 })).sort((a, b) => a.n - b.n)[0]
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.basadoEn && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  return (
    <Lamina titulo="Hoy" ancho={1080}>
      <div className="dos par">
        <section className="pila">
          <header><p className="suave">{larga(f)[0]!.toUpperCase() + larga(f).slice(1)}</p><h1>{dia ? dia.nombre : 'Hoy descansas'}</h1>
            <p className="suave">{dia ? `${dia.items.length} ${dia.items.length === 1 ? 'ejercicio' : 'ejercicios'}, ${total} series. Unos ${Math.round(dia.items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5} minutos.` : proximo ? `Lo siguiente es ${proximo.q.nombre}, el ${DIAS[proximo.q.dia! - 1]!.toLowerCase()}.` : 'Tu preparador todavía no ha publicado una rutina.'}</p></header>
          {dia && <button type="button" className="boton principal lleno" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : 'Empezar'}</button>}
          {!dia && r && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}
          {dia && <ol className="lista">{dia.items.map((i) => { const n = ses ? series(ses).filter((s) => s.itemId === i.id).length : 0; return <li key={i.id}><button type="button" className="fila-boton" onClick={() => void comenzar(i.id)}><span className="crece"><b>{ej.get(i.ejercicioId)?.nombre}</b><br /><span className="suave num chica">{resumenItem(i)}</span></span>{ses ? <span className="pasos" aria-label={`${n} de ${i.series} series`}>{Array.from({ length: i.series }, (_, k) => <i key={k} className={k < n ? 'si' : ''} />)}</span> : null}</button></li> })}</ol>}
        </section>
        <div className="pila ancha">
          <AvisoClave />
          {(sin > 0 || pend || cambio) && <section className="pila junta">
            {sin > 0 && <Link href="/mensajes" className="tarjeta fila entre fila-aviso" style={{ textDecoration: 'none' }}><b>Tu preparador te ha escrito</b><span className="cuenta">{sin}</span></Link>}
            {pend && <Link href="/revision/enviar" className="tarjeta" style={{ textDecoration: 'none' }}><b>Toca enviar la revisión</b><br /><span className="suave chica">Semana del {corta(pend)}. Tardas un minuto.</span></Link>}
            {cambio && <Link href="/revision/cambios" className="tarjeta" style={{ textDecoration: 'none' }}><b>Tu {cambio.tipo} ha cambiado</b><br /><span className="suave chica">{cambio.motivo}</span></Link>}
          </section>}
          {tareas.length > 0 && <section><h2>Tareas</h2><ul className="lista">{tareas.map((t) => <li key={t.id} className="fila" style={{ padding: '13px 0' }}><button type="button" className="casilla" role="checkbox" aria-checked={t.hecha} aria-label={t.titulo} onClick={() => void marcarTarea(d, x, t, !t.hecha)} /><div className="crece"><b>{t.titulo}</b>{(t.detalle || t.para || FREC[t.repetir]) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), FREC[t.repetir], t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}</div></li>)}</ul></section>}
          {sig && <section className="fila entre"><div className="crece"><h2>{sig.nombre}, a las {sig.hora}</h2><p className="suave num chica">{num(macros(sig.items, d.alimentos).kcal, 0)} kcal, {num(macros(sig.items, d.alimentos).p, 0)} g de proteína</p></div><Link href="/dieta" className="boton chico">Ver comida</Link></section>}
          <section className="fila entre">
            <label className="crece" htmlFor="peso-hoy"><h2>Peso de hoy</h2><span className="suave chica">{dd?.peso ? `Guardado: ${num(dd.peso)} kg` : 'En ayunas, si puedes'}</span></label>
            <Numero id="peso-hoy" className="entrada" style={{ width: 88, textAlign: 'center' }} v={peso ?? dd?.peso ?? null} alCambiar={ponPeso} dec={1} max={350} placeholder="kg" />
            <button type="button" className="boton chico" disabled={!peso || peso < 25} onClick={() => { void guardarDia(d, x, f, { peso: peso! }).then(() => ponPeso(null)) }}>Guardar</button>
          </section>
          {x.ficha.pasos ? <Pasos hechos={dd?.pasos} meta={x.ficha.pasos} guardar={(pasos) => guardarDia(d, x, f, { pasos })} /> : null}
        </div>
        <AvisoInstalar />
      </div>
    </Lamina>
  )
}
function Pasos({ hechos, meta, guardar }: { hechos?: number; meta: number; guardar: (n: number) => Promise<boolean> }) {
  const [n, pon] = useState<number | null>(null)
  return <section className="fila entre"><label className="crece" htmlFor="pasos-hoy"><h2>Pasos</h2><span className="suave chica num">Objetivo, {num(meta, 0)}</span></label><Numero id="pasos-hoy" className="entrada" style={{ width: 88, textAlign: 'center' }} v={n ?? hechos ?? null} alCambiar={pon} dec={0} max={99999} /><button type="button" className="boton chico" disabled={n === null} onClick={() => { void guardar(n!).then(() => pon(null)) }}>Guardar</button></section>
}
