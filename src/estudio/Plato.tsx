import { memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Expediente } from '../dominio/analisis.ts'
import { rango } from '../dominio/cine.ts'
import { corta, num } from '../dominio/fechas.ts'
import type { Escena, Modo2 } from '../dominio/tipos.ts'
import { FIGURA } from '../escena/partes.ts'
import { useFoto } from '../ui/Fotos.tsx'
import { Escenario, useArchivo } from './Escenario.tsx'
import type { Mesa } from './mesa.ts'
import { Tablero } from './tablero.ts'

/**
 * El plató: una escena de la revisión en un marco de 4:5. Todo se mide con el ancho del marco, así que lo que el preparador señala
 * en su pantalla cae en el mismo sitio en el móvil del atleta.
 */
export function Plato({ e, x, semana, modo, opacidad, vivo, mesa, tablero, children, ...p }: { e: Escena; x: Expediente; semana: string; modo: Modo2; opacidad: number; /** al tocar una gráfica dice el valor: solo cuando nadie la está grabando */ vivo?: boolean; mesa: (m: Mesa | null) => void; tablero: (t: Tablero | null) => void; children?: ReactNode } & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>) {
  const marco = useRef<HTMLDivElement>(null), dentro = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => { const t = new Tablero(marco.current!, dentro.current!, lienzo.current!); tablero(t); return () => { tablero(null); t.destruir() } }, []) // eslint-disable-line
  return <div className="marco-plato"><div className="plato-cine" ref={marco} {...p}>
    <div className="plato-dentro" ref={dentro}><div className={'escena e-' + e.tipo} key={e.id}>{e.tipo === 'portada' ? <Portada e={e} semana={semana} /> : <><h2>{e.titulo}</h2>
      {e.tipo === 'cifras' ? <dl className={'esc-cifras' + (e.datos.length < 4 ? ' pocas' : '')}>{e.datos.map((q) => <div key={q.t}><dt>{q.t}</dt><dd>{q.v}{q.u && <small> {q.u}</small>}</dd>{q.antes && <dd className="previo">{q.antes}</dd>}</div>)}</dl>
        : e.tipo === 'grafica' ? <Grafica e={e} vivo={vivo} /> : e.tipo === 'fotos' ? <Fotos e={e} modo={modo} opacidad={opacidad} /> : e.tipo === 'video' ? <Video e={e} x={x} modo={modo} mesa={mesa} /> : <ul className="esc-puntos">{e.puntos.map((q, i) => <li key={i}>{q}</li>)}</ul>}</>}</div></div>
    <canvas ref={lienzo} aria-hidden="true" />{children}
  </div></div>
}
function Portada({ e, semana }: { e: Extract<Escena, { tipo: 'portada' }>; semana: string }) {
  return <><img className="esc-figura" src={`${FIGURA}/hd/m18.webp`} alt="" draggable={false} /><div className="esc-titular"><p>{rango(semana)}</p><h2>{e.titulo}</h2>{e.texto && <p>{e.texto}</p>}</div></>
}
function Fotos({ e, modo, opacidad }: { e: Extract<Escena, { tipo: 'fotos' }>; modo: Modo2; opacidad: number }) {
  const a = useFoto(e.a.ruta), b = useFoto(e.b.ruta), foto = (q: typeof a, f: string) => q.url ? <img src={q.url} alt={`Foto del ${corta(f)}`} draggable={false} /> : <span className="hueco-foto">{q.error ? 'No se puede traer' : ''}</span>
  return <div className={'esc-fotos ' + modo}><figure>{foto(a, e.a.fecha)}<figcaption>{corta(e.a.fecha)}</figcaption></figure><figure style={modo === 'capa' ? { opacity: opacidad } : undefined}>{foto(b, e.b.fecha)}<figcaption>{corta(e.b.fecha)}</figcaption></figure></div>
}
function Video({ e, x, modo, mesa }: { e: Extract<Escena, { tipo: 'video' }>; x: Expediente; modo: Modo2; mesa: (m: Mesa | null) => void }) {
  const ta = x.tomas.find((t) => t.id === e.tomaId), tb = e.con ? x.tomas.find((t) => t.id === e.con) : undefined, a = useArchivo(ta && !ta.sinVideo ? ta.archivo.ruta : null), b = useArchivo(tb && !tb.sinVideo ? tb.archivo.ruta : null)
  if (!ta || ta.sinVideo) return <div className="escenario vacio"><p>{ta ? `El vídeo del ${corta(ta.fecha)} se liberó para ahorrar espacio.` : 'Este vídeo se ha borrado.'}</p></div>
  return <Escenario a={a} b={tb ? b : null} mesa={mesa} etiqueta={`${e.titulo}, vídeo del ${corta(ta.fecha)}`}>{tb && modo === 'lado' ? <><span className="cartel-dia uno">{corta(ta.fecha)}</span><span className="cartel-dia dos">{corta(tb.fecha)}</span></> : <span className="cartel-dia uno">{corta(ta.fecha)}{tb && modo === 'capa' ? ` y ${corta(tb.fecha)}` : ''}</span>}</Escenario>
}

// ——— Gráficas ———
/** Tres o cuatro cortes redondos que abarcan los datos */
export function cortes(lo: number, hi: number, n = 3): number[] { const r = hi - lo || Math.abs(hi) || 1, b = 10 ** Math.floor(Math.log10(r / n)), paso = [1, 2, 2.5, 5, 10].map((k) => k * b).find((k) => r / k <= n)!, de = Math.floor(lo / paso), a = Math.max(de + 1, Math.ceil(hi / paso)); return Array.from({ length: a - de + 1 }, (_, i) => Math.round((de + i) * paso * 1e6) / 1e6) }
const W = 880, H = 800, IZ = 96, DE = 40, AR = 90, AB = 78
/** Una sola serie, siempre en el mismo sitio: se dibuja con medidas fijas y se escala entera */
const Grafica = memo(function Grafica({ e, vivo }: { e: Extract<Escena, { tipo: 'grafica' }>; vivo?: boolean }) {
  const ps = e.puntos, v = ps.map((p) => p.v), barras = e.forma === 'barras', ys = cortes(barras ? 0 : Math.min(...v), Math.max(...v)), y0 = ys[0]!, y1 = ys.at(-1)!, Y = (n: number) => H - AB - ((n - y0) / (y1 - y0)) * (H - AB - AR), slot = (W - IZ - DE) / (barras ? ps.length : Math.max(1, ps.length - 1)), X = (i: number) => IZ + (barras ? slot * (i + 0.5) : slot * i + (ps.length === 1 ? 0 : 0)), [sel, pon] = useState<number | null>(null)
  const fin = ps.length - 1, dec = v.some((n) => n % 1) && y1 < 1000 ? 1 : 0, k = vivo ? sel : null, q = k ?? fin, tope = v.indexOf(Math.max(...v)), ancho = Math.min(64, slot * 0.62), marcas = ps.length <= 4 ? ps.map((_, i) => i) : [0, Math.round(fin / 2), fin]
  const toca = (ev: React.PointerEvent<SVGSVGElement>) => { if (!vivo || (ev.type === 'pointermove' && ev.pointerType !== 'mouse')) return; const r = ev.currentTarget.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * W; pon(Math.max(0, Math.min(fin, Math.round((px - IZ) / slot - (barras ? 0.5 : 0))))) }
  const alto = (i: number) => { const x = X(i) - ancho / 2, y = Y(v[i]!), r = Math.min(12, ancho / 2, H - AB - y); return `M${x} ${H - AB}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + ancho - r}Q${x + ancho} ${y} ${x + ancho} ${y + r}V${H - AB}Z` }
  // lo más alto de la línea debajo de un letrero: así nunca la tapa
  const altura = (px: number) => { const q = Math.max(0, Math.min(fin, (px - IZ) / slot)), k = Math.min(fin - 1, Math.floor(q)); return Y(v[k]!) + (Y(v[k + 1]!) - Y(v[k]!)) * (q - k) }
  const letrero = (i: number, grande: boolean) => { const t = num(v[i]!, dec), a = X(i), an = (t.length * (grande ? 36 : 21) + (grande ? 60 : 20)) * 1.05, cerca = a > W - 130 ? 'end' : a < IZ + 90 && !barras ? 'start' : 'middle', x0 = cerca === 'end' ? a + 34 - an : cerca === 'start' ? a : a - an / 2, sobre = barras ? Y(v[i]!) : Math.min(...Array.from({ length: 13 }, (_, k) => altura(x0 - 12 + ((an + 24) * k) / 12))); return <text x={cerca === 'end' ? Math.min(W - 4, a + 34) : a} y={Math.max(60, sobre - (grande ? 30 : 26))} textAnchor={cerca} className={grande ? 'valor-graf' : 'otro-graf'}>{t}{grande && <tspan className="u-graf"> {e.u}</tspan>}</text> }
  return <div className="esc-graf">{e.texto && <p>{e.texto}</p>}<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${e.titulo}: de ${num(v[0]!, dec)} a ${num(v[fin]!, dec)} ${e.u}`} onPointerMove={toca} onPointerDown={toca} onPointerLeave={(q) => { if (q.pointerType === 'mouse') pon(null) }}>
    {ys.map((n) => <g key={n}><line x1={IZ} x2={W - 8} y1={Y(n)} y2={Y(n)} className="raya-graf" /><text x={IZ - 16} y={Y(n) + 10} textAnchor="end" className="eje-graf">{num(n, 1)}</text></g>)}
    {marcas.map((i) => <text key={i} x={X(i)} y={H - 26} textAnchor={!barras && i === fin ? 'end' : !barras && i === 0 ? 'start' : 'middle'} className="eje-graf">{ps[i]!.e}</text>)}
    {barras ? ps.map((_, i) => v[i]! > 0 && <path key={i} d={alto(i)} className={i === q ? 'barra-graf si' : 'barra-graf'} />) : <>
      <path d={`M${ps.map((_, i) => `${X(i)} ${Y(v[i]!)}`).join('L')}L${X(fin)} ${H - AB}L${X(0)} ${H - AB}Z`} className="fondo-graf" /><path d={`M${ps.map((_, i) => `${X(i)} ${Y(v[i]!)}`).join('L')}`} className="linea-graf" />
      {k !== null && <line x1={X(k)} x2={X(k)} y1={AR - 20} y2={H - AB} className="raya-graf" />}<circle cx={X(0)} cy={Y(v[0]!)} r="9" className="punto-graf" /><circle cx={X(q)} cy={Y(v[q]!)} r="15" className="punto-graf" /></>}
    {k === null && !barras && ps.length > 3 && letrero(0, false)}{k === null && barras && tope !== fin && Math.abs(tope - fin) > 1 && letrero(tope, false)}{letrero(q, true)}{k !== null && k !== fin && !marcas.includes(k) && <text x={X(k)} y={H - 26} textAnchor="middle" className="eje-graf fuerte">{ps[k]!.e}</text>}
  </svg><table className="oculto"><caption>{e.titulo}</caption><tbody>{ps.map((p, i) => <tr key={i}><th scope="row">{p.e}</th><td>{num(p.v, dec)} {e.u}</td></tr>)}</tbody></table></div>
})
