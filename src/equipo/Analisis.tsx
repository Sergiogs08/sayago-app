import { useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import type { Aviso, Expediente } from '../dominio/analisis.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { APLAZA, AREA, informe, type Informe, type Propuesta, type Tono } from '../dominio/informe.ts'
import { useMarco } from '../ui/contexto.tsx'
import './analisis.css'

export const RUTA: Record<Aviso['ir'], string> = { revisiones: 'revision', rutina: 'rutina', dieta: 'dieta', progreso: 'progreso', historial: 'progreso/historial', ficha: 'ficha', tareas: 'tareas', seguimiento: 'seguimiento' }
export const useInforme = (x: Expediente): Informe => { const d = useDatos(); return informe(x, d.ejercicios, d.alimentos, hoy()) }
const DICE: Record<Tono, string> = { alerta: 'Atención', mira: 'Conviene mirarlo', falta: 'Faltan datos', bien: 'Va bien' }
export const ESTADOS: Record<Informe['estado'], string> = { alerta: 'Necesita algo', revisar: 'Conviene mirarlo', bien: 'Va bien', 'sin-datos': 'Faltan datos' }
export const Marca = ({ t }: { t: Tono }) => <i className={`marca-tono t-${t}`} role="img" aria-label={DICE[t]} />

/** Lo que dicen sus datos, con los números y los días en que se apoya cada cosa */
export function Senales({ x, f, max, aplazar }: { x: Expediente; f: Informe; max?: number; /** deja apartarlas una semana */ aplazar?: boolean }) {
  const d = useDatos(), { avisar } = useMarco(), [todo, ver] = useState(false), xs = max && !todo ? f.senales.slice(0, max) : f.senales, ref = hoy(), queda = f.senales.length - xs.length
  const pon = (id: string, hasta: string, t: string) => { const clave = APLAZA[id] ?? 'inf:' + id; void d.guardar('aplazada', `${x.id}:apl:${clave}`, x.id, { clave, hasta }).then((ok) => { if (ok) avisar(t) }) }
  return <><ul className="senales">{xs.map((s) => <li key={s.id} className={s.hasta ? 'apartada' : ''}><Link href={`/equipo/${x.id}/${RUTA[s.ir]}`}><Marca t={s.hasta ? 'bien' : s.tono} /><span><b>{s.titulo}</b><span className="chica">{s.detalle}</span><span className="suave chica">{s.hasta ? `Aplazada hasta el ${corta(s.hasta)}` : s.periodo}</span></span></Link>{aplazar && (s.hasta ? <button type="button" className="enlace chica" onClick={() => pon(s.id, sumar(ref, -1), 'Vuelve a contar.')}>Recuperar</button> : (s.tono === 'alerta' || s.tono === 'mira') && <button type="button" className="enlace chica" onClick={() => pon(s.id, sumar(ref, 7), 'Aplazado una semana.')}>Aplazar</button>)}</li>)}</ul>{queda > 0 && <button type="button" className="enlace" onClick={() => ver(true)}>{queda === 1 ? 'Una lectura más' : `${queda} lecturas más`}</button>}</>
}
/** Qué haría falta valorar. Lleva al editor; nunca cambia nada por su cuenta. */
export function Propuestas({ x, f, usar }: { x: Expediente; f: Informe; /** pasar la propuesta a la decisión privada */ usar?: (p: Propuesta) => void }) {
  if (!f.propuestas.length) return null
  return <ul className="propuestas">{f.propuestas.map((p) => <li key={p.id}><span className="etiqueta">{AREA[p.area]}</span><b>{p.titulo}</b>{p.porque.map((t) => <p key={t} className="chica">{t}</p>)}<dl><div><dt>Lo mínimo</dt><dd>{p.minima}</dd></div><div><dt>Volver a mirarlo</dt><dd>El {corta(p.vuelve.fecha)}, {p.vuelve.que}.</dd></div></dl>
    <details className="opciones-prop"><summary>{p.otras.length ? 'Otras opciones y límites' : 'Qué puede engañar'}</summary>{p.otras.length > 0 && <ul>{p.otras.map((t) => <li key={t}>{t}.</li>)}</ul>}<p className="suave chica">{p.limite}</p></details>
    <div className="fila envuelve">{p.area !== 'mantener' && <Link className="boton chico" href={`/equipo/${x.id}/${RUTA[p.ir]}`}>{p.ir === 'rutina' ? 'Abrir la rutina' : p.ir === 'dieta' ? 'Abrir la dieta' : 'Ver los datos'}</Link>}{usar && <button type="button" className="enlace" onClick={() => usar(p)}>Anotar como decisión</button>}</div></li>)}</ul>
}
