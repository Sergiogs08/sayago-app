import { useState } from 'react'
import type { Expediente } from '../dominio/analisis.ts'
import { balance } from '../dominio/balance.ts'
import { corta, sumar } from '../dominio/fechas.ts'
import { Curva } from './Curva.tsx'
import { Segmento } from './piezas.tsx'

type N = '4' | '8' | '12' | '24'
/** Sus semanas una detrás de otra, hasta la que se mira. Solo aparecen las medidas que alguna vez ha registrado. */
export function Tendencias({ x, hasta, titulo = 'Tendencias', de = '8' }: { x: Expediente; hasta: string; titulo?: string; de?: N }) {
  const [n, pon] = useState<N>(de), k = Number(n), ss = Array.from({ length: k }, (_, i) => balance(x, sumar(hasta, -7 * (k - 1 - i)))), v = (g: (s: (typeof ss)[number]) => number | null) => ss.map((s) => ({ e: corta(s.lunes), v: g(s) }))
  const todas = [
    { t: 'Peso medio', u: 'kg', cambio: true, xs: v((s) => s.peso) },
    { t: 'Entrenos', dec: 0, barras: true, xs: v((s) => s.entrenos) },
    { t: 'Series', dec: 0, barras: true, xs: v((s) => s.series) },
    { t: 'RIR medio', xs: v((s) => s.rir) },
    { t: 'Dieta completa', u: '%', dec: 0, barras: true, xs: v((s) => s.dieta ? Math.round((s.dieta.bien / s.dieta.total) * 100) : null) },
    { t: 'Objetivos del día', u: '%', dec: 0, barras: true, xs: v((s) => s.objetivos) },
    { t: 'Sueño', u: 'h', xs: v((s) => s.sueno) },
    { t: 'Energía', u: 'de 10', xs: v((s) => s.energia) },
    { t: 'Hambre', u: 'de 10', xs: v((s) => s.hambre) },
    { t: 'Estrés', u: 'de 10', xs: v((s) => s.estres) },
    { t: 'Pasos al día', dec: 0, xs: v((s) => s.pasos) },
    { t: 'Cardio', u: 'kcal', dec: 0, barras: true, xs: v((s) => s.cardio) },
    { t: 'Agua', u: 'l', xs: v((s) => s.agua) },
  ].filter((q) => q.xs.some((p) => p.v)), sin = 13 - todas.length
  return <section className="pila"><div className="fila entre envuelve"><h2>{titulo}</h2><div className="semanas-ver"><Segmento nombre="Semanas que se miran" v={n} op={[['4', '4'], ['8', '8'], ['12', '12'], ['24', '24']]} alCambiar={pon} /><span className="suave chica">semanas</span></div></div>
    {todas.length ? <div className="curvas">{todas.map((q) => <Curva key={q.t} {...q} />)}</div> : <p className="suave">Todavía no hay registros en estas semanas.</p>}
    {todas.length > 0 && <p className="suave chica">Medias de cada semana. La última puede estar a medias.{sin > 0 && ' Lo que nunca se ha registrado no aparece.'}</p>}
  </section>
}
