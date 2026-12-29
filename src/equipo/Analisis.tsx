import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import type { Aviso, Expediente } from '../dominio/analisis.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { AREA, informe, type Informe, type Propuesta, type Tono } from '../dominio/informe.ts'
import { cargaSemanal } from '../dominio/balance.ts'
import { Curva } from '../ui/Curva.tsx'
import { Segmento } from '../ui/piezas.tsx'
import './analisis.css'

export const RUTA: Record<Aviso['ir'], string> = { revisiones: 'revision', rutina: 'rutina', dieta: 'dieta', progreso: 'progreso', historial: 'progreso/historial', ficha: 'ficha', tareas: 'tareas', seguimiento: 'seguimiento' }
export const useInforme = (x: Expediente): Informe => { const d = useDatos(); return informe(x, d.ejercicios, d.alimentos, hoy()) }
const DICE: Record<Tono, string> = { alerta: 'Atención', mira: 'Conviene mirarlo', falta: 'Faltan datos', bien: 'Va bien' }
export const ESTADOS: Record<Informe['estado'], string> = { alerta: 'Necesita algo', revisar: 'Conviene mirarlo', bien: 'Va bien', 'sin-datos': 'Faltan datos' }
export const Marca = ({ t }: { t: Tono }) => <i className={`marca-tono t-${t}`} role="img" aria-label={DICE[t]} />

/** Lo que dicen sus datos, con los números y los días en que se apoya cada cosa */
export function Senales({ x, f, max }: { x: Expediente; f: Informe; max?: number }) {
  const [todo, ver] = useState(false), xs = max && !todo ? f.senales.slice(0, max) : f.senales
  return <><ul className="senales">{xs.map((s) => <li key={s.id}><Link href={`/equipo/${x.id}/${RUTA[s.ir]}`}><Marca t={s.tono} /><span><b>{s.titulo}</b><span className="chica">{s.detalle}</span><span className="suave chica">{s.periodo}</span></span></Link></li>)}</ul>{xs.length < f.senales.length && <button type="button" className="enlace" onClick={() => ver(true)}>{f.senales.length - xs.length === 1 ? 'Una lectura más' : `${f.senales.length - xs.length} lecturas más`}</button>}</>
}
/** Qué haría falta valorar. Lleva al editor; nunca cambia nada por su cuenta. */
export function Propuestas({ x, f, usar }: { x: Expediente; f: Informe; /** pasar la propuesta a la decisión privada */ usar?: (p: Propuesta) => void }) {
  if (!f.propuestas.length) return null
  return <ul className="propuestas">{f.propuestas.map((p) => <li key={p.id}><span className="etiqueta">{AREA[p.area]}</span><b>{p.titulo}</b>{p.porque.map((t) => <p key={t} className="chica">{t}</p>)}<p className="suave chica">{p.limite}</p>
    <div className="fila envuelve">{p.area !== 'mantener' && <Link className="boton chico" href={`/equipo/${x.id}/${RUTA[p.ir]}`}>{p.ir === 'rutina' ? 'Abrir la rutina' : p.ir === 'dieta' ? 'Abrir la dieta' : 'Ver los datos'}</Link>}{usar && <button type="button" className="enlace" onClick={() => usar(p)}>Anotar como decisión</button>}</div></li>)}</ul>
}
export function Tendencias({ x, f }: { x: Expediente; f: Informe }) {
  const [n, pon] = useState<'4' | '8' | '12'>('8'), ss = f.semanas.slice(-Number(n)), de = (g: (s: (typeof ss)[number]) => number | null) => ss.map((s) => ({ e: corta(s.lunes), v: g(s) })), carga = new Map(ss.map((s) => [s.lunes, cargaSemanal(x.sesiones, s.lunes)]))
  return <section className="pila"><div className="fila entre envuelve"><h3>Tendencias</h3><Segmento nombre="Semanas" v={n} op={[['4', '4 sem.'], ['8', '8 sem.'], ['12', '12 sem.']]} alCambiar={pon} /></div>
    <div className="curvas">
      <Curva t="Peso medio" u="kg" cambio xs={de((s) => s.peso)} />
      <Curva t="Entrenos" barras dec={0} xs={de((s) => s.entrenos)} />
      <Curva t="Series" barras dec={0} xs={de((s) => carga.get(s.lunes)!.series)} />
      <Curva t="RIR medio" xs={de((s) => carga.get(s.lunes)!.rir)} />
      <Curva t="Dieta completa" u="%" dec={0} barras xs={de((s) => s.dieta ? Math.round((s.dieta.bien / s.dieta.total) * 100) : null)} />
      <Curva t="Sueño" u="h" xs={de((s) => s.sueno)} />
      <Curva t="Energía" u="de 10" xs={de((s) => s.energia)} />
      <Curva t="Hambre" u="de 10" xs={de((s) => s.hambre)} />
      <Curva t="Pasos" dec={0} xs={de((s) => s.pasos)} />
    </div></section>
}
