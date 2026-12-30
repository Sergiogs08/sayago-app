import { pesos, type Expediente } from '../dominio/analisis.ts'
import { ESCALAS } from '../dominio/seguimiento.ts'
import type { Dia } from '../dominio/tipos.ts'
import type { Registro } from '../dominio/vista.ts'
import vacia from '../assets/agua/vacia.webp'
import llena from '../assets/agua/llena.webp'

/** Cada registro de Hoy con su propio instrumento: se reconoce por la forma antes de leerlo. Solo dibuja datos que existen; sin dato, el instrumento está en reposo. */
export function Instrumento({ k, x, dd, pct }: { k: Registro; x: Expediente; dd: Dia | undefined; pct?: number | undefined }) {
  if (k === 'agua') { const n = Math.min(1, pct ?? (dd?.agua ?? 0) / 2.5), y = 93.6 - 66.4 * n; return <span className="ins agua" aria-hidden="true"><img src={vacia} alt="" /><img src={llena} alt="" style={{ clipPath: `inset(${y}% 0 0)` }} /></span> }
  if (k === 'peso') {
    const ps = pesos(x.dias).slice(-14).map((p) => p.v); if (ps.length < 2) return <span className="ins" aria-hidden="true" />
    const a = Math.min(...ps), b = Math.max(...ps, a + 0.6), X = (i: number) => (i / (ps.length - 1)) * 100, Y = (v: number) => 34 - ((v - a) / (b - a)) * 28
    return <svg className="ins peso" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d={'M' + ps.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')} /></svg>
  }
  if (k === 'sueno') { const n = Math.round(Math.min(1, (dd?.sueno ?? 0) / (x.ficha.metas?.sueno ?? 8)) * 21); return <svg className="ins sueno" viewBox="0 0 100 54" aria-hidden="true">{Array.from({ length: 21 }, (_, i) => <rect key={i} x="49" y="4" width="2" height={i % 5 ? 8 : 12} rx="1" className={i < n ? 'si' : ''} transform={`rotate(${-90 + i * 9} 50 52)`} />)}</svg> }
  const n = k === 'pasos' ? Math.min(1, pct ?? 0) * 10 : ESCALAS.filter(([e]) => dd?.[e] !== undefined).length * (10 / ESCALAS.length)
  return <span className="ins tramos" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < Math.round(n) ? 'si' : ''} />)}</span>
}
