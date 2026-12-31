import { useEffect, useRef, useState } from 'react'
import { num } from '../dominio/fechas.ts'
import { leeNumero } from '../dominio/numero.ts'
import { Trazo } from './iconos.tsx'

export type Campo = 'kg' | 'reps' | 'rir'
/** Lo que se puede ir escribiendo en cada campo: nunca más de lo que se puede guardar */
const ADMITE = { kg: /^\d{0,3}([.,]\d{0,2})?$/, reps: /^\d{0,2}$/, rir: /^(\d|10)?$/ }
const plano = (v: number | null) => v === null ? '–' : num(v, 2).replace(/\./g, '')

/** Cifra grande: se mueve con los mandos y se puede tocar para escribirla */
export function Cifra({ v, c, nombre, alCambiar, unidad, foco }: { /** en una ventana, queda lista para escribir al abrirla */ foco?: boolean; v: number | null; c: Campo; nombre: string; alCambiar: (n: number | null) => void; unidad?: string }) {
  const t = plano(v), antes = useRef({ t, v }), [escribe, ponE] = useState<string | null>(null), a = antes.current
  useEffect(() => { antes.current = { t, v } }, [t, v])
  const sentido = a.t === t ? '' : (v ?? -1) > (a.v ?? -1) ? ' sube' : ' baja', previo = a.t.length === t.length ? a.t : ''
  return (
    <div className={'valor' + (t.length > 4 ? ' xl' : t.length > 3 && c === 'kg' && !t.includes(',') ? ' l' : '')}>
      <input aria-label={nombre} data-foco={foco ? '' : undefined} inputMode={c === 'kg' ? 'decimal' : 'numeric'} autoComplete="off" placeholder={c === 'kg' && v === null ? '0' : undefined} value={escribe ?? (v === null ? '' : t)} onFocus={(e) => { ponE(v === null ? '' : t); e.target.select() }} onBlur={() => ponE(null)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onChange={(e) => { const s = e.target.value; if (!ADMITE[c].test(s)) return; ponE(s); alCambiar(leeNumero(s).n) }} />
      <span key={t} className={sentido.trim()} aria-hidden="true">{[...t].map((q, i) => q === ',' ? <span key={i} className="coma">,</span> : <span key={i} className={'cifra' + (previo[i] !== q ? ' n' : '')}>{q}</span>)}</span>
      {unidad && <span className="unidad" aria-hidden="true">{unidad}</span>}
    </div>
  )
}
/** Mando de + o −. Si se mantiene pulsado, repite. */
export function Mando({ mas, nombre, mover }: { mas?: boolean; nombre: string; mover: () => void }) {
  const f = useRef(mover), h = useRef<number[]>([]); f.current = mover
  const parar = () => { h.current.forEach((q) => { clearTimeout(q); clearInterval(q) }); h.current = [] }
  useEffect(() => parar, [])
  return <button type="button" className="mando" aria-label={nombre} data-son="no" onClick={() => f.current()} onContextMenu={(e) => e.preventDefault()} onPointerDown={() => { parar(); h.current.push(window.setTimeout(() => { h.current.push(window.setInterval(() => f.current(), 95)) }, 480)) }} onPointerUp={parar} onPointerLeave={parar} onPointerCancel={parar}><Trazo n={mas ? 'mas' : 'menos'} /></button>
}

/** Regla de pesos: se arrastra y cada raya es un salto de la máquina o de los discos. Repite lo que ya hacen los mandos, por eso no se anuncia. */
export function Regla({ v, paso, mover }: { v: number; paso: number; mover: (n: number) => void }) {
  const r = useRef<{ x: number; n: number } | null>(null), [coge, pon] = useState(false), i = v / paso, c = Math.round(i), suelta = () => { r.current = null; pon(false) }
  return <div className={'regla' + (coge ? ' coge' : '')} aria-hidden="true" onPointerDown={(e) => { r.current = { x: e.clientX, n: 0 }; e.currentTarget.setPointerCapture(e.pointerId); pon(true) }}
    onPointerMove={(e) => { const q = r.current; if (!q) return; const n = Math.round((q.x - e.clientX) / 11); if (n !== q.n) { mover(n - q.n); q.n = n } }} onPointerUp={suelta} onPointerCancel={suelta}>
    <div style={{ transform: `translateX(${-i * 11}px)` }}>{Array.from({ length: 49 }, (_, k) => c - 24 + k).filter((k) => k >= 0).map((k) => <i key={k} className={k % 5 ? '' : 'm'} style={{ marginLeft: k * 11 - 0.75 }} />)}</div></div>
}
