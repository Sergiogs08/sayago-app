import { useEffect, useLayoutEffect, useMemo, useRef, type PointerEvent as PE } from 'react'
import { corta, num } from '../dominio/fechas.ts'
import type { Comida } from '../dominio/tipos.ts'
import { Foto } from './Foto.tsx'
import type { Punto } from './piezas.tsx'
import { sonar } from './sonido.ts'

/** Cifra grande de una pantalla: llega a `alto` y solo mengua si no cabe. `como`: lo que se mide, para que una cifra que cambia no baile */
export function Titular({ t, como = t, alto, unidad }: { t: string; como?: string; /** tope del cuerpo de letra */ alto: number; unidad?: string }) {
  const r = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const c = r.current!, s = c.firstElementChild as HTMLElement, pon = () => { const t0 = s.firstChild!.nodeValue; s.firstChild!.nodeValue = como.replace(/\d/g, '0'); const ancho = (s.style.fontSize = '100px', s.offsetWidth || 1), f = Math.min((c.clientWidth / ancho) * 100, alto, innerHeight * 0.2); s.style.fontSize = f + 'px'; s.firstChild!.nodeValue = t0; c.style.height = f * (como.includes(',') ? 0.84 : 0.74) + 'px' }
    pon(); void document.fonts?.ready.then(pon); const o = new ResizeObserver(pon); o.observe(c.parentElement!); return () => o.disconnect()
  }, [como.replace(/\d/g, '0'), alto, unidad]) // eslint-disable-line
  return <div ref={r} className="titular" aria-hidden="true"><span>{t}{unidad && <small>{unidad}</small>}</span></div>
}

/** La evolución de lado a lado. Se recorre con el dedo y la cifra grande cambia con ella; los puntos encendidos son las veces que se batió todo lo anterior */
export function Curva({ ps, sel, elegir, nombre, unidad, suave, marcas, menos }: { /** se mejora bajando: arriba queda lo mejor */ menos?: boolean; ps: Punto[]; sel: number; elegir: (i: number) => void; nombre: string; unidad: string; suave?: number[]; marcas?: boolean }) {
  const g = useMemo(() => {
    const vs = ps.map((p) => p.v), to = [...vs, ...(suave ?? [])], a0 = Math.min(...to), b0 = Math.max(...to), aire = Math.max(0, (unidad === 'repeticiones' ? 4 : Math.abs(b0) * (suave ? 0.02 : 0.08)) - (b0 - a0)) / 2, /* una repetición arriba o abajo no se dibuja como un desplome */ a = a0 - aire, b = b0 + aire, t = (f: string) => new Date(f).getTime(), t0 = t(ps[0]!.fecha), t1 = t(ps.at(-1)!.fecha)
    const X = ps.map((p) => 5 + ((t(p.fecha) - t0) / (t1 - t0 || 1)) * 89), Y = (v: number) => { const r = ((v - a) / (b - a || 1)) * 70; return menos ? 16 + r : 86 - r }
    // curva monótona: pasa por todos los puntos y no inventa subidas ni bajadas entre ellos
    const camino = (v: number[]) => { const y = v.map(Y), n = y.length, d = y.slice(1).map((q, i) => (q - y[i]!) / (X[i + 1]! - X[i]! || 1)), m = y.map((_, i) => i === 0 ? d[0]! : i === n - 1 ? d[n - 2]! : d[i - 1]! * d[i]! <= 0 ? 0 : (2 * d[i - 1]! * d[i]!) / (d[i - 1]! + d[i]!)); return y.map((q, i) => { if (!i) return `M${X[0]} ${q}`; const h = (X[i]! - X[i - 1]!) / 3; return `C${X[i - 1]! + h} ${y[i - 1]! + m[i - 1]! * h} ${X[i]! - h} ${q - m[i]! * h} ${X[i]} ${q}` }).join('') }
    let tope = -Infinity; const top = ps.flatMap((p, i) => { const w = menos ? -p.v : p.v, si = w > tope + 1e-6; tope = Math.max(tope, w); return si && i ? [i] : [] })
    return { X, Y, l: camino(suave ?? vs), fina: suave ? camino(vs) : '', top }
  }, [ps, suave, unidad, menos])
  const cerca = (e: PE<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 100; let k = 0; g.X.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(g.X[k]! - x)) k = i }); if (k !== sel) { sonar('rueda'); elegir(k) } }
  // el dedo busca el registro más cercano por fecha; el control nativo de debajo solo atiende al teclado y al lector de pantalla
  const dedo = useRef(false), suelta = () => setTimeout(() => { dedo.current = false }, 0)
  const y = g.Y(suave?.[sel] ?? ps[sel]!.v)
  return <div className="curva" onPointerUp={suelta} onPointerCancel={suelta} onPointerDown={(e) => { dedo.current = true; cerca(e) }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') cerca(e) }}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="curva-a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" /><stop offset="1" /></linearGradient></defs>
      <path className="fondo" d={`${g.l}L${g.X.at(-1)} 100L${g.X[0]} 100Z`} />{g.fina && <path className="fina" d={g.fina} />}<path className="trazo" pathLength={1} d={g.l} /></svg>
    {marcas && g.top.map((i) => <i key={i} className="marca-curva" style={{ left: g.X[i] + '%', top: g.Y(ps[i]!.v) + '%' }} />)}
    <i className="hilo" style={{ left: g.X[sel] + '%', top: y + '%' }} /><i className="mira" style={{ left: g.X[sel] + '%', top: y + '%' }} />
    <span className="num" style={{ left: g.X[0] + '%' }}>{corta(ps[0]!.fecha)}</span><span className="num fin" style={{ left: g.X.at(-1) + '%' }}>{corta(ps.at(-1)!.fecha)}</span>
    <input type="range" className="curva-rango" aria-label={`Registros de ${nombre}`} aria-valuetext={`${ps[sel]!.texto}, ${num(ps[sel]!.v, 1)} ${unidad}, ${corta(ps[sel]!.fecha)}`} min={0} max={ps.length - 1} value={sel} onChange={(e) => { if (!dedo.current) elegir(+e.target.value) }} />
  </div>
}

/** La comida que toca, a sangre, y debajo el día entero: cada tramo es una comida, tan largo como sus calorías, y se enciende al hacerla */
export function Plato({ comidas, kcal, hechas, sel, elegir }: { comidas: Comida[]; kcal: number[]; hechas: Record<string, boolean>; sel: number; elegir: (i: number) => void }) {
  const ini = useRef<number | null>(null), mueve = (n: number) => { sonar('muesca'); elegir((sel + n + comidas.length) % comidas.length) }
  useEffect(() => { for (const q of [comidas[(sel + 1) % comidas.length]]) if (q) void import('../dominio/fotos.ts').then(({ fotoDe, rutaFoto }) => { const f = fotoDe(q); if (f) new Image().src = rutaFoto(f) }) }, [sel, comidas])
  const c = comidas[sel], hora = +(c?.hora ?? '12').slice(0, 2)
  return <div className="plato-dia" data-momento={hora < 11 ? 'manana' : hora < 16 ? 'mediodia' : hora < 20 ? 'tarde' : 'noche'} onPointerDown={(e) => { ini.current = e.clientX }} onPointerUp={(e) => { const d = e.clientX - (ini.current ?? e.clientX); ini.current = null; if (Math.abs(d) > 40) mueve(d < 0 ? 1 : -1) }}>
    <div className="plato-foto" key={c?.id}>{c && (c.libre && !c.items.length ? <b>Comida libre</b> : <Foto c={c} />)}</div>
    {comidas.length > 1 && <div className="plato-tramos" role="group" aria-label="Comidas del día">{comidas.map((q, i) => <button key={q.id} type="button" data-son="no" className={hechas[q.id] ? 'hecha' : ''} style={{ flexGrow: Math.max(kcal[i]!, 200) }} aria-label={`${q.nombre}${hechas[q.id] ? ', hecha' : ''}`} aria-pressed={i === sel} onClick={() => { if (i !== sel) { sonar('muesca'); elegir(i) } }}><i /><span className="num" aria-hidden="true">{q.hora}</span></button>)}</div>}
  </div>
}
