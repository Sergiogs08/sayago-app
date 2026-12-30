import { useRef, useState } from 'react'
import './plano.css'

export interface Trozo { v: number; /** 0 acero, 1 fuego, 2 hueso */ mat: 0 | 1 | 2 }
export interface Celda { trozos: Trozo[]; /** lo que se lee al señalarla */ texto: string }
export interface Datos { titulo: string; /** qué se mide */ que: string; filas: string[]; /** nombre entero de cada fila, si en el margen va abreviado */ enteras?: readonly string[]; cols: string[]; /** rótulos cortos bajo las columnas; vacío no se pinta */ bajo?: string[]; celdas: Celda[][]; max: number; /** la escala no empieza en cero: se dibuja con línea, porque una barra recortada engaña */ recorta?: boolean; meta?: number; rotuloMeta?: string; leyenda?: [mat: 0 | 1 | 2, texto: string][] }

const suma = (c: Celda) => c.trozos.reduce((a, t) => a + t.v, 0)
/** Una medida en el tiempo, plana y con sus columnas alineadas. Señala, toca o usa las flechas para leer cada valor. Siempre con su tabla. */
export function Plano({ datos: q }: { datos: Datos }) {
  const n = q.cols.length, varias = q.filas.length > 1, hay = (i: number) => q.celdas[i]!.findLastIndex((c) => c.trozos.length > 0), [sel, ponSel] = useState<[number, number]>(() => { const i = varias ? q.filas.length - 1 : 0; return [i, Math.max(0, hay(i))] }), [tabla, ponTabla] = useState(false), caja = useRef<HTMLDivElement>(null)
  const f = Math.min(sel[0], q.filas.length - 1), c = Math.min(sel[1], n - 1), celda = q.celdas[f]![c]!
  const elige = (x: number, y: number) => { const zs = [...caja.current!.querySelectorAll<HTMLElement>('.plano-zona')], r = zs.map((z) => z.getBoundingClientRect()), i = Math.max(0, r.findLastIndex((b) => y >= b.top)), b = r[i]!; ponSel([i, Math.max(0, Math.min(n - 1, Math.floor(((x - b.left) / b.width) * n)))]) }
  const mover = (e: React.KeyboardEvent) => { const p = ({ ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] } as Record<string, [number, number]>)[e.key]; if (!p) return; const i = f + p[0], k = c + p[1]; if (i < 0 || k < 0 || i >= q.filas.length || k >= n) return; e.preventDefault(); ponSel([i, k]) }
  return <section className="plano pila junta">
    <div className="fila entre"><h2>{q.titulo}</h2><button type="button" className="enlace chica" onClick={() => ponTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</button></div>
    {tabla ? <div className="con-scroll"><table className="tabla"><thead><tr><th>{q.que}</th>{varias ? q.filas.map((t) => <th key={t}>{t}</th>) : <th><span className="oculto">Dato</span></th>}</tr></thead><tbody>{q.cols.map((t, j) => ({ t, j })).reverse().filter(({ j }) => q.celdas.some((w) => w[j]!.trozos.some((z) => z.v))).map(({ t, j }) => <tr key={j}><th>{t}</th>{q.celdas.map((w, i) => <td key={i} className="num">{w[j]!.texto}</td>)}</tr>)}</tbody></table></div> : <>
      <p className="suave chica">{q.que}{q.recorta && '. La escala no empieza en cero'}.</p>
      <p className="lectura" aria-live="polite"><b>{varias ? `${(q.enteras ?? q.filas)[f]}, ${q.cols[c]}` : q.cols[c]}</b><span>{celda.texto}</span></p>
      <div ref={caja} className="plano-caja" data-varias={varias || undefined} tabIndex={0} role="application" aria-label={`${q.titulo}. ${q.que}. Flechas para recorrer los valores.`} onKeyDown={mover} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) elige(e.clientX, e.clientY) }} onPointerDown={(e) => elige(e.clientX, e.clientY)}>
        {q.meta && !varias && <span className="plano-meta" style={{ bottom: `${(q.meta / q.max) * 100}%` }} />}
        {q.celdas.map((w, i) => <div key={i} className="plano-fila" data-ya={(varias && i === f) || undefined}>{varias && <span className="plano-nombre">{q.filas[i]}</span>}<div className="plano-zona">{q.recorta ? <Linea w={w} max={q.max} ya={i === f ? c : -1} /> : w.map((z, j) => <i key={j} data-ya={(i === f && j === c) || undefined}>{suma(z) > 0 ? z.trozos.map((t, k) => t.v > 0 && <b key={k} className={'m' + t.mat} style={{ height: `${(t.v / q.max) * 100}%` }} />) : <b className="nada" />}</i>)}</div></div>)}
      </div>
      <div className="plano-pie" data-varias={varias || undefined} data-llena={n > 5 || undefined} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-hidden="true">{(q.bajo ?? q.cols).map((t, j) => <span key={j}>{t}</span>)}</div>
      {q.leyenda && <ul className="leyenda-3d">{q.leyenda.map(([m, t]) => <li key={t}><i className={'m' + m} />{t}</li>)}{q.rotuloMeta && <li><i className="raya" />{q.rotuloMeta}</li>}</ul>}</>}
  </section>
}
/** Donde falta un dato la línea se corta */
function Linea({ w, max, ya }: { w: Celda[]; max: number; ya: number }) {
  const X = (j: number) => ((j + 0.5) / w.length) * 100, Y = (v: number) => 100 - (v / max) * 100; let p = '', abre = true
  w.forEach((c, j) => { if (!c.trozos.length) { abre = true; return } p += `${abre ? 'M' : 'L'}${X(j).toFixed(2)} ${Y(suma(c)).toFixed(2)}`; abre = false })
  return <><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={p} /></svg>{w.map((c, j) => c.trozos.length > 0 && <em key={j} data-ya={j === ya || undefined} className={c.trozos.at(-1)!.mat === 1 ? 'm1' : undefined} style={{ left: `${X(j)}%`, top: `${Y(suma(c))}%` }} />)}</>
}
