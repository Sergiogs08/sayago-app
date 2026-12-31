import { useMemo } from 'react'
import type { Expediente } from '../dominio/analisis.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { FUENTES, avisosSalud, cobertura, compara, conexionDe, estadoConexion, DICE_ESTADO, metrica, saludDe, type DiaCon, type Fila } from '../dominio/salud.ts'
import { Trazo } from './iconos.tsx'
import './movil.css'

/** De dónde sale un dato que no ha escrito la persona */
export const Origen = ({ dia, k }: { dia?: DiaCon | undefined; k: string }) => { const f = dia?.de?.[k]; return f ? <span className="segun-movil"><Trazo n="movil" />{FUENTES[f]}</span> : null }
export const cuando = (iso: string | undefined) => { if (!iso) return 'todavía no'; const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); return m < 2 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : m < 2880 ? 'ayer' : `el ${corta(iso.slice(0, 10))}` }

/** Cuatro semanas de un vistazo: cada barra es un día y su altura, cuánto de lo pedido ha llegado. Un hueco es un hueco. */
export function Cobertura({ x, lee }: { x: Expediente; /** se está leyendo ahora */ lee?: boolean }) {
  const c = conexionDe(x), pide = c?.metricas.length || 1, ref = hoy(), ds = Array.from({ length: 28 }, (_, i) => sumar(ref, i - 27)), v = ds.map((f) => { const s = saludDe(x, f); return s ? Math.min(1, (c?.metricas ?? []).filter((m) => (m === 'entrenos' ? s.entrenos?.length : metrica(m)?.trae.some((k) => s.v[k] !== undefined))).length / pide) : 0 }), con = v.filter(Boolean).length
  return <figure className="tira-movil" data-lee={lee || undefined}><div aria-hidden="true">{v.map((q, i) => <i key={ds[i]} style={{ ['--v' as string]: q, ['--i' as string]: i }} data-v={q ? '' : undefined} />)}</div><figcaption><span>{corta(ds[0]!)}</span><span>{con} de 28 días con datos</span><span>Hoy</span></figcaption></figure>
}
const di = (q: Fila, n: number | null) => n === null ? null : `${num(n, q.dec)}${q.u ? ' ' + q.u : ''}`
/** Siete, catorce y veintiocho días, y su franja de siempre. Cada persona frente a sí misma. */
export function TablaMovil({ x }: { x: Expediente }) {
  const fs = useMemo(() => compara(x), [x]); if (!fs.length) return null
  return <table className="tabla compara"><thead><tr><th><span className="oculto">Dato</span></th><th>7 días</th><th>14 días</th><th>28 días</th></tr></thead><tbody>{fs.map((q) => <tr key={q.k}><th scope="row">{q.t}{q.franja && <span className="suave chica">Lo suyo, {num(q.franja[0], q.dec)} a {num(q.franja[1], q.dec)}</span>}</th>{q.v.map((n, i) => <td key={i} className={n === null ? 'suave' : 'num'}>{di(q, n) ?? (q.n[i] ? `${q.n[i]} ${q.n[i] === 1 ? 'día' : 'días'}` : 'Sin datos')}</td>)}</tr>)}</tbody></table>
}
/** Lo que ve el preparador sin salir de la revisión: si llega, cuánto llega, qué ha cambiado y con qué límites */
export function DelMovil({ x }: { x: Expediente }) {
  const ref = hoy(), e = estadoConexion(x, ref), av = useMemo(() => avisosSalud(x, ref), [x, ref]), c = cobertura(x, ref), cx = c.conexion; if (!x.salud.length && e === 'sin') return null
  const llega = [c.pasos && `pasos ${c.pasos}`, c.sueno && `sueño ${c.sueno}`, c.peso && `peso ${c.peso}`].filter(Boolean).join(', ')
  return <details className="memoria"><summary><span><b>Su móvil</b><span className="suave chica">{cx ? `${FUENTES[cx.de]}. ${DICE_ESTADO[e]}` : 'Sin conectar'}{av.length > 0 ? `. ${av.length === 1 ? 'Un cambio' : `${av.length} cambios`} que mirar` : ''}</span></span></summary>
    <div className="pila junta del-movil">{(e === 'parada' || e === 'fallo') && <p className="nota-aviso"><Trazo n="atencion" />{e === 'fallo' ? cx!.fallo : `No llega nada desde ${cuando(cx!.ultima ?? cx!.alta)}. Puede que no haya abierto la app.`}</p>}
      {c.calladas.length > 0 && <p className="suave chica">Pedido y sin llegar: {c.calladas.map((m) => metrica(m)?.t.toLowerCase()).join(', ')}. Puede que no lo mida o que falte el permiso: el móvil no lo dice.</p>}
      <p className="suave chica">{llega ? `Días con dato, de los últimos 14: ${llega}. Los que faltan no cuentan como fallo.` : 'Sin días con dato en las dos últimas semanas.'}</p>
      {av.length > 0 && <ul className="avisos-movil">{av.map((a) => <li key={a.k}><b>{a.que}</b><p>{a.detalle}</p><p className="suave chica">{a.limite}</p></li>)}</ul>}
      <TablaMovil x={x} /></div></details>
}
