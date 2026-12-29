import { rutinaSemana, semanasDe, type Donde } from '../dominio/bloque.ts'
import { corta, sumar } from '../dominio/fechas.ts'
import type { Rutina } from '../dominio/tipos.ts'

export const seriesSemana = (r: Rutina, k: number) => rutinaSemana(r, k).dias.reduce((a, d) => a + d.items.reduce((b, i) => b + i.series, 0), 0)
/** «Semana 3 de 6» y las fechas de esa semana */
export const tituloSemana = (r: Rutina, k: number) => `Semana ${k + 1} de ${semanasDe(r)}${r.bloque?.semanas[k]?.nombre ? `, ${r.bloque.semanas[k]!.nombre!.replace(/^[A-ZÁÉÍÓÚ](?=[a-záéíóúñ])/, (q) => q.toLowerCase())}` : ''}`

/** El bloque entero de un vistazo: una columna por semana, tan alta como sus series */
export function Semanas({ r, k, pon, hoy, rir }: { r: Rutina; k: number; pon: (k: number) => void; hoy?: Donde | null; /** para quien programa: el RIR de cada semana, bajo su número */ rir?: string[] }) {
  const b = r.bloque; if (!b) return null
  const vs = b.semanas.map((_, i) => seriesSemana(r, i)), max = Math.max(...vs, 1), s = b.semanas[k]!, aqui = hoy && !hoy.antes && !hoy.despues ? hoy.k : -1
  return (
    <section className="bloque" aria-label="Semanas del bloque">
      <div className="bloque-semanas" role="group" aria-label="Elegir semana">{b.semanas.map((q, i) => (
        <button key={i} type="button" aria-pressed={i === k} className={(i === aqui ? 'ahora' : '') + (q.descarga ? ' baja' : '') + (aqui >= 0 && i < aqui ? ' hecha' : '')} onClick={() => pon(i)}>
          <b>{vs[i]}<small className="oculto"> series, semana </small></b><i style={{ height: `${Math.round((vs[i]! / max) * 100)}%` }} /><span>{i + 1}{(q.nombre || i === aqui) && <small className="oculto">{q.nombre && `, ${q.nombre}`}{i === aqui && '. Es la de ahora'}</small>}</span>{rir && <em>{rir[i] === '—' ? 'Máx.' : <>RIR {rir[i]}</>}</em>}</button>))}</div>
      <div><h2>{tituloSemana(r, k)}</h2><p className="suave num">{corta(sumar(b.inicio, k * 7))} a {corta(sumar(b.inicio, k * 7 + 6))}, {vs[k]} series{k === aqui ? '. Es la de ahora' : ''}.</p>{s.nota && <p>{s.nota}</p>}</div>
    </section>
  )
}
