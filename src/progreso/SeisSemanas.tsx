import { useMemo } from 'react'
import { corta, hoy, num } from '../dominio/fechas.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { cerradas, seisSemanas } from './calculo.ts'
import './progreso.css'
/** Series de un músculo semana a semana: llenas las que lo trabajan de forma directa, rayadas las que lo ayudan */
export function SeisSemanas({ m }: { m: Musculo }) {
  const { d, x } = useSujeto(), ref = hoy(), xs = useMemo(() => seisSemanas(cerradas(x.sesiones, ref), d.ejercicios, m, ref), [x.sesiones, d.ejercicios, m, ref]), alto = Math.max(1, ...xs.map((q) => q.directas + q.indirectas)); if (!xs.some((q) => q.directas + q.indirectas)) return null
  const u = xs.at(-1)!, conAyuda = xs.some((q) => q.indirectas)
  return <section className="pila junta"><h2>Sus seis últimas semanas</h2><ol className="columnas dobles">{xs.map((q, i) => <li key={q.inicio} className={i === xs.length - 1 ? 'hoy' : ''} aria-label={`Semana del ${corta(q.inicio)}: ${q.directas} series directas y ${q.indirectas} de ayuda`}><b className="num">{q.directas}</b><i className="ayuda" style={{ height: `${76 * (q.indirectas / alto)}px` }} /><i style={{ height: `${Math.max(q.directas ? 4 : 0, 76 * (q.directas / alto))}px` }} /><span className="suave num">{corta(q.inicio)}</span></li>)}</ol><p className="suave chica">Series directas de cada semana{conAyuda ? '; encima, rayadas, las de ejercicios donde solo ayuda' : ''}. Esta va por {num(u.directas, 0)} en {u.dias} {u.dias === 1 ? 'día' : 'días'}.</p></section>
}
