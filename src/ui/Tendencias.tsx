import { useState } from 'react'
import type { Expediente } from '../dominio/analisis.ts'
import { corta, hoy } from '../dominio/fechas.ts'
import { semanas } from '../dominio/pilares.ts'
import { Curva } from './Curva.tsx'
import { Segmento } from './piezas.tsx'

const PILARES = ['Evolución física', 'Rendimiento', 'Adherencia', 'Recuperación']
type N = '4' | '8' | '12' | '24'
/** Sus semanas una detrás de otra, hasta la que se mira. Solo aparecen las medidas que alguna vez ha registrado. */
export function Tendencias({ x, hasta, titulo = 'Tendencias', de = '8' }: { x: Expediente; hasta: string; titulo?: string; de?: N }) {
  const [n, pon] = useState<N>(de), k = Number(n), ref = hoy(), ss = semanas(x, hasta, k, ref), v = (g: (s: (typeof ss)[number]) => number | null) => ss.map((s) => ({ e: corta(s.lunes), v: g(s), nota: s.dice, curso: s.marca === 'curso' }))
  const todas = [
    { g: 'Evolución física', t: 'Peso medio', u: 'kg', cambio: true, xs: v((s) => s.peso) },
    { g: 'Adherencia', t: 'Entrenos', dec: 0, barras: true, xs: v((s) => s.entrenos) },
    { g: 'Rendimiento', t: 'Series', dec: 0, barras: true, xs: v((s) => s.series) },
    { g: 'Rendimiento', t: 'RIR medio', xs: v((s) => s.rir) },
    { g: 'Adherencia', t: 'Días de dieta completa', u: '%', dec: 0, barras: true, xs: v((s) => s.dieta ? Math.round((s.dieta.bien / s.dieta.total) * 100) : null) },
    { g: 'Adherencia', t: 'Objetivos del día', u: '%', dec: 0, barras: true, xs: v((s) => s.objetivos) },
    { g: 'Recuperación', t: 'Sueño', u: 'h', xs: v((s) => s.sueno) },
    { g: 'Recuperación', t: 'Energía', u: 'de 10', xs: v((s) => s.energia) },
    { g: 'Recuperación', t: 'Hambre', u: 'de 10', xs: v((s) => s.hambre) },
    { g: 'Recuperación', t: 'Estrés', u: 'de 10', xs: v((s) => s.estres) },
    { g: 'Adherencia', t: 'Pasos al día', dec: 0, xs: v((s) => s.pasos) },
    { g: 'Adherencia', t: 'Cardio', u: 'kcal', dec: 0, barras: true, xs: v((s) => s.cardio) },
    { g: 'Adherencia', t: 'Agua', u: 'l', xs: v((s) => s.agua) },
  ].filter((q) => q.xs.some((p) => p.v)), sin = 13 - todas.length
  const raras = ss.filter((s) => s.dice && s.marca !== 'antes')
  return <section className="pila"><div className="fila entre envuelve">{titulo && <h2>{titulo}</h2>}<div className="semanas-ver"><Segmento nombre="Semanas que se miran" v={n} op={[['4', '4'], ['8', '8'], ['12', '12'], ['24', '24']]} alCambiar={pon} /><span className="suave chica">semanas</span></div></div>
    {todas.length ? PILARES.map((g) => { const qs = todas.filter((q) => q.g === g); return qs.length > 0 && <div key={g} className="pilar-curvas"><h3>{g}</h3><div className="curvas">{qs.map(({ g: _, ...q }) => <Curva key={q.t} {...q} />)}</div></div> }) : <p className="suave">Todavía no hay registros en estas semanas.</p>}
    {todas.length > 0 && <p className="suave chica">Cada cifra es de la última semana completa.{ss.at(-1)!.marca === 'curso' && ' La que está en curso va hueca: todavía no se puede comparar.'}{sin > 0 && ' Lo que nunca se ha registrado no aparece.'}</p>}
    {raras.length > 0 && <details className="aun"><summary className="enlace">Semanas distintas a las demás</summary><ul className="chica">{raras.map((s) => <li key={s.lunes}><b>{corta(s.lunes)}</b>, {s.dice}</li>)}</ul></details>}
  </section>
}
