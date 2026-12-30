import { useId, useState } from 'react'
import { num } from '../dominio/fechas.ts'
import './curva.css'

export interface PuntoCurva { /** lo que se lee al señalarlo */ e: string; v: number | null; /** qué tuvo de especial, para leerlo: «semana de descarga» */ nota?: string; /** aún no ha terminado: se dibuja hueco y no es la cifra que manda */ curso?: boolean }
/** Una serie en el tiempo, pequeña y con su cifra a la vista. Donde no hay dato se corta la línea: un hueco no es un cero. */
export function Curva({ t, u = '', xs, dec = 1, barras, banda, cambio }: { t: string; u?: string; xs: PuntoCurva[]; dec?: number; /** cantidades por periodo, desde cero */ barras?: boolean; /** margen buscado */ banda?: [number, number]; /** enseña cuánto ha variado de punta a punta */ cambio?: boolean }) {
  const id = useId(), [sel, ver] = useState<number | null>(null), vs = xs.flatMap((q) => q.v === null ? [] : [q.v]), W = 240, H = 64
  if (!vs.length) return <figure className="curva-mini vacia"><figcaption><span>{t}</span><b>–</b></figcaption><p className="suave chica">Sin registros.</p></figure>
  const lo0 = barras ? 0 : Math.min(...vs, ...(banda ?? [])), hi0 = Math.max(...vs, ...(banda ?? [])), aire = barras ? 0 : (hi0 - lo0 || Math.abs(hi0) * 0.02 || 1) * 0.16, lo = lo0 - aire, hi = hi0 + aire || 1
  const X = (i: number) => barras ? (i + 0.5) * (W / xs.length) : xs.length < 2 ? W / 2 : 5 + (i / (xs.length - 1)) * (W - 10), Y = (v: number) => H - 3 - ((v - lo) / (hi - lo || 1)) * (H - 8)
  const trazos: string[] = [], u1 = xs.length - 1, cola = !barras && xs[u1]!.curso && xs[u1]!.v !== null && u1 > 0 && xs[u1 - 1]!.v !== null ? `M${X(u1 - 1)} ${Y(xs[u1 - 1]!.v!)}L${X(u1)} ${Y(xs[u1]!.v!)}` : ''; let p = ''; xs.forEach((q, i) => { if (q.v === null || (cola && i === u1)) { if (p) trazos.push(p); p = '' } else p += `${p ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(q.v).toFixed(1)}` }); if (p) trazos.push(p)
  const cerrada = xs.findLastIndex((q) => q.v !== null && !q.curso), ult = cerrada >= 0 ? cerrada : xs.findLastIndex((q) => q.v !== null), i = sel ?? ult, q = xs[i]!, prim = vs[0]!, fin = xs[ult]!.v!, f = (v: number) => `${num(v, dec)}${u && ` ${u}`}`, dif = fin - prim
  return <figure className="curva-mini" onPointerLeave={() => ver(null)}>
    <figcaption><span>{t}</span><b className="num">{q.v === null ? 'Sin dato' : <>{num(q.v, dec)}<small>{u && ` ${u}`}</small></>}</b></figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-labelledby={id} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), k = (e.clientX - r.left) / r.width; ver(Math.max(0, Math.min(xs.length - 1, barras ? Math.floor(k * xs.length) : Math.round(k * (xs.length - 1))))) }}>
      <title id={id}>{`${t}. ${xs.map((k) => `${k.e}: ${k.v === null ? 'sin dato' : f(k.v)}${k.nota ? ` (${k.nota})` : ''}`).join('. ')}.`}</title>
      {banda && <rect className="banda" x="0" width={W} y={Y(banda[1])} height={Math.max(1, Y(banda[0]) - Y(banda[1]))} />}
      {barras ? xs.map((k, j) => <rect key={j} className={(j === i ? 'barrita ya' : 'barrita') + (k.curso ? ' curso' : k.v === null ? ' hueca' : '')} x={j * (W / xs.length) + 1.5} width={W / xs.length - 3} y={k.v ? Y(k.v) : H - 4} height={k.v ? H - 3 - Y(k.v) : k.v === null ? 1 : 2} />)
        : <>{trazos.map((k) => <path key={k} className="linea" d={k.includes('L') ? k : `${k}h.01`} />)}{cola && <path className="linea cola" d={cola} />}{q.v !== null && <path className="punta" d={`M${X(i)} ${Y(q.v)}h.01`} />}</>}
    </svg>
    <p className="suave chica"><span>{sel !== null ? `${q.e}${q.nota ? `, ${q.nota}` : ''}` : xs[ult]!.curso ? `${xs[ult]!.e}, en curso` : cambio && ult > 0 && vs.length > 1 ? `${dif > 0 ? '+' : dif < 0 ? '−' : ''}${f(Math.abs(dif))} desde el ${xs[xs.findIndex((k) => k.v !== null)]!.e}` : `Semana del ${xs[ult]!.e}`}</span></p>
  </figure>
}
