import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Redirect, useLocation } from 'wouter'
import { signo } from '../dominio/analisis.ts'
import { corta, hoy, larga, num } from '../dominio/fechas.ts'
import { cambioDe, cinturaCadera, FOTOS, PERIMETROS, PLIEGUES, proximoControl, PUNTO, PUNTOS, serieDe, sumaPliegues, type Punto_ } from '../dominio/seguimiento.ts'
import type { Musculo } from '../dominio/tipos.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Comparador, TresFotos } from '../ui/Fotos.tsx'
import { Confirmar, Fecha, Lamina, Numero } from '../ui/piezas.tsx'
import { Curva } from '../ui/Heroe.tsx'
import { sonar } from '../ui/sonido.ts'
import { guardarMedida, idMedida } from './acciones.ts'
import { desliza } from '../ui/movimiento.ts'
import { SubVistas } from '../ui/Vistas.tsx'

const Medir = lazy(() => import('../maniqui/Medir.tsx').then((m) => ({ default: m.Medir })))
export const useBase = () => { const { base, soyPreparador } = useSujeto(); return soyPreparador ? base + '/seguimiento' : '/medidas' }
const MUSCULO: Record<string, Musculo> = { cuello: 'trapecio_superior', hombros: 'deltoides_lateral', pecho: 'pecho_medio', brazo: 'biceps', antebrazo: 'antebrazo', cintura: 'oblicuos', abdomen: 'abdomen', cadera: 'gluteo_mayor', muslo: 'cuadriceps', gemelo: 'gemelos', 'pl-triceps': 'triceps', 'pl-subescapular': 'dorsal', 'pl-suprailiaco': 'oblicuos', 'pl-abdominal': 'abdomen', 'pl-muslo': 'cuadriceps' }
const musculoDe = (id: string) => MUSCULO[id.replace(/-[di]$/, '')]!
/** Todo lo que abraza la cinta, no solo un lado */
const ZONA: Partial<Record<string, Musculo[]>> = { hombros: ['deltoides_anterior', 'deltoides_lateral', 'deltoides_posterior'], pecho: ['pecho_superior', 'pecho_medio'], cintura: ['abdomen', 'oblicuos'], abdomen: ['abdomen', 'oblicuos'], brazo: ['biceps', 'triceps', 'braquial'], cadera: ['gluteo_mayor', 'gluteo_medio'], muslo: ['cuadriceps', 'aductores', 'isquios'] }
const zonaDe = (id: string) => ZONA[id.replace(/-[di]$/, '')] ?? [musculoDe(id)]
export const cuando = (c: NonNullable<ReturnType<typeof proximoControl>>) => c.faltan > 1 ? `${c.semana ? `Siguiente control, a las ${c.semana} semanas: ` : 'Primer control: '}${larga(c.prevista)}, dentro de ${c.faltan} días.` : c.faltan === 1 ? 'Mañana toca control.' : c.faltan === 0 ? 'Hoy toca control.' : `${c.semana ? `El control de las ${c.semana} semanas` : 'El primero'} era el ${corta(c.prevista)}.`

export function Medidas({ que }: { que?: string }) {
  const { x } = useSujeto(), c = proximoControl(x), [sel, ponSel] = useState<string>('cintura')
  if (que) return <Tomar key={que} que={que} />
  const q = cambioDe(x, sel), p = PUNTO.get(sel)!, oro = Object.fromEntries(zonaDe(sel).map((m) => [m, 1]))
  return <Lamina titulo="Medidas" alto={84} pose={x.medidas.length ? { giro: 0, y: 0.6, alto: 2.08, oro, anclas: true } : { giro: 0, y: 0.6, alto: 2.08 }} etiqueta="Tu cuerpo con lo que mide cada zona. Debajo está todo en una lista." sobre={<Cinta sel={sel} ponSel={ponSel} />}
    portada={<><SubVistas de="cuerpo" v="/medidas" /><header><h1 className={q ? 'menor fila entre' : 'menor'}>{q ? <><span>{p.nombre}</span><span className="num fijo">{num(q.ultima.v)} <small className="suave">{p.u}</small></span></> : 'Tus medidas'}</h1><p className="suave">{q && <>{q.cambio === null ? '' : `${Math.abs(q.cambio) < 0.05 ? 'Igual que' : `${signo(q.cambio)} ${p.u} desde`} el ${corta(q.primera.fecha)}. `}</>}{!x.medidas.length ? 'Con una cinta y, si quieres, tres fotos. Son tu punto de partida: después verás cuánto cambia cada zona.' : c && (c.faltan > 1 ? `Siguiente control en ${c.faltan} días.` : cuando(c))}</p></header><Link href="/medidas/nueva" className={'boton lleno' + (c && c.faltan <= 7 ? ' principal' : '')}>{x.medidas.some((m) => m.fecha === hoy()) ? 'Seguir con las de hoy' : 'Tomar medidas'}</Link></>}>
    <div className="pila ancha"><Evolucion sel={sel} ponSel={ponSel} /></div>
  </Lamina>
}
/** Dónde abraza la cinta cada zona, en metros sobre la estatua de frente, y a qué lado se cuelga su cifra */
const CINTA: [ids: string[], nombre: string, lado: -1 | 1, x: number, z: number][] = [[['hombros'], 'Hombros', -1, 0.2, 1.41], [['brazo-d', 'brazo-i'], 'Brazo', -1, 0.25, 1.19], [['antebrazo-d', 'antebrazo-i'], 'Antebrazo', -1, 0.31, 0.97], [['muslo-d', 'muslo-i'], 'Muslo', -1, 0.13, 0.66], [['pecho'], 'Pecho', 1, 0.12, 1.31], [['cintura'], 'Cintura', 1, 0.12, 1.1], [['cadera'], 'Cadera', 1, 0.16, 0.89], [['gemelo-d', 'gemelo-i'], 'Gemelo', 1, 0.13, 0.38]]
/** Las medidas colgadas del cuerpo, como en el patrón de un sastre. Al tocar una, arde su zona y pasa a ser la cifra grande */
function Cinta({ sel, ponSel }: { sel: string; ponSel: (id: string) => void }) {
  const { x } = useSujeto()
  return <div className="cinta">{CINTA.map(([ids, nombre, lado, X, z]) => { const id = ids.find((i) => cambioDe(x, i)), q = id && cambioDe(x, id); return id && q && <button key={nombre} type="button" className={lado < 0 ? 'izda' : 'dcha'} aria-pressed={ids.includes(sel)} style={{ ['--x' as string]: X * lado, ['--z' as string]: z }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { sonar('marca'); ponSel(id) }}><span>{nombre}</span><b className="num">{num(q.ultima.v)}</b></button> })}</div>
}
/** Todo lo medido: última cifra, cambio desde el inicio, evolución, fotos e historial */
export function Evolucion({ sel, ponSel }: { sel: string; ponSel: (id: string) => void }) {
  const { x, soyPreparador } = useSujeto(), base = useBase(), [k, ponK] = useState<number | null>(null), ms = x.medidas, dir = useRef<HTMLDivElement>(null)
  if (!ms.length) return <p className="suave">{soyPreparador ? 'Todavía no hay ninguna medida. Puede tomarlas desde su app o puedes apuntarlas tú.' : 'Todavía no has tomado ninguna. Con las primeras tendrás el punto de partida con el que comparar.'}</p>
  const con = PUNTOS.filter((p) => serieDe(x, p.id).length), p = PUNTO.get(sel), ps = serieDe(x, sel).map((q) => ({ id: q.fecha, fecha: q.fecha, v: q.v, texto: `${num(q.v)} ${p!.u}` })), i = k !== null && ps[k] ? k : ps.length - 1
  const elige = (id: string) => { ponK(null); ponSel(id); if (dir.current && dir.current.getBoundingClientRect().top < 60) dir.current.scrollIntoView({ block: 'center', behavior: desliza() }) }
  const Fila = ({ a, b, nombre }: { a: Punto_; b?: Punto_; nombre: string }) => { const q = cambioDe(x, a.id), z = b && cambioDe(x, b.id), una = (w: ReturnType<typeof cambioDe>, id: string, lado?: string) => w && <button type="button" className="medida" aria-pressed={sel === id} aria-label={`${lado ? lado + ' ' : ''}${num(w.ultima.v)} ${w.cambio === null ? a.u : signo(w.cambio)}, ${PUNTO.get(id)!.nombre}`} onClick={() => elige(id)}>{lado && <span className="suave chica">{lado}</span>}<b className="num">{num(w.ultima.v)}</b><span className="suave chica num">{w.cambio === null ? a.u : `${signo(w.cambio)}`}</span></button>
    return <li className="fila entre"><span className="crece">{nombre}</span>{una(q, a.id, b && 'Dcho.')}{b && una(z ?? null, b.id, 'Izdo.')}</li> }
  const filas = (xs: Punto_[]) => <ul className="lista medidas">{xs.filter((q) => con.includes(q) && !q.id.endsWith('-i') || (q.id.endsWith('-i') && con.includes(q) && !con.some((o) => o.id === q.par))).map((q) => { const b = q.id.endsWith('-d') ? PUNTO.get(q.par!) : undefined; return <Fila key={q.id} a={q} b={b && con.includes(b) ? b : undefined} nombre={b && con.includes(b) ? q.nombre.replace(' derecho', '') : q.nombre} /> })}</ul>
  const u = ms.at(-1)!, cc = cinturaCadera(u.v), su = sumaPliegues(u.v), plie = PLIEGUES.filter((q) => con.includes(q))
  return <>
    {p && ps.length > 0 && <section className="pila" ref={dir}><h2 className={soyPreparador ? undefined : 'oculto'}>{p.nombre}</h2>{ps.length > 1 ? <Curva ps={ps} sel={i} elegir={ponK} unidad={p.u} nombre={p.nombre} /> : <p className="suave">Con el próximo control verás aquí la evolución.</p>}<p className="fila entre heroe-dia"><span className="suave">{larga(ps[i]!.fecha)}</span><b className="num grande">{ps[i]!.texto}</b></p></section>}
    <section><h2>Perímetros <span className="suave chica">cm{ms.length > 1 && ', y cambio desde el inicio'}</span></h2>{filas(PERIMETROS)}</section>
    {plie.length > 0 && <section><h2>Pliegues <span className="suave chica">mm</span></h2>{filas(PLIEGUES)}</section>}
    {(cc || su) && <dl className="datos">{cc && <div className="dato"><dt>Cintura entre cadera</dt><dd>{num(cc, 2)}</dd></div>}{su && <div className="dato"><dt>Suma de pliegues</dt><dd>{num(su)}<small> mm</small></dd></div>}</dl>}
    <Grafico que="medidas" />
    <Comparador x={x} />
    <section className="pila"><h2>Todos los controles</h2><div className="ancho-libre"><table className="tabla hoja-calculo"><thead><tr><th>Medida</th>{ms.map((m) => <th key={m.id}><Link href={`${base}/${m.fecha}`} className="enlace">{corta(m.fecha)}</Link></th>)}</tr></thead><tbody>
      {con.map((q) => <tr key={q.id}><th>{q.nombre}{q.u === 'mm' && ' (mm)'}</th>{ms.map((m) => <td key={m.id} className="num">{m.v[q.id] === undefined ? '' : num(m.v[q.id]!)}</td>)}</tr>)}
      <tr><th>Fotos</th>{ms.map((m) => <td key={m.id} className="num">{Object.keys(m.fotos).length || ''}</td>)}</tr></tbody></table></div><p className="suave chica">Toca una fecha para abrir o corregir ese control.</p></section>
  </>
}

/** Toma de medidas paso a paso. Cada cifra se guarda al pasar a la siguiente: se puede dejar a medias. */
export function Tomar({ que }: { que: string }) {
  const { d, x, soyPreparador } = useSujeto(), { avisar } = useMarco(), [, ir] = useLocation(), base = useBase(), ref = hoy(), nueva = que === 'nueva', [fecha, ponF] = useState(nueva ? ref : que), m = x.medidas.find((q) => q.fecha === fecha), previa = x.medidas.findLast((q) => q.fecha < fecha)
  const [plie, ponP] = useState(() => soyPreparador || PLIEGUES.some((p) => (m ?? previa)?.v[p.id] !== undefined)), pasos = plie ? PUNTOS : PERIMETROS, [modo, ponM] = useState<'guia' | 'lista'>(nueva && !soyPreparador ? 'guia' : 'lista'), [i, ponI] = useState(() => { const k = PERIMETROS.findIndex((p) => m?.v[p.id] === undefined); return k < 0 ? PERIMETROS.length : k })
  const [n, ponN] = useState<number | null>(null), campo = useRef<HTMLFormElement>(null), [borra, ponB] = useState(false), [nota, ponNota] = useState<string | null>(null)
  useEffect(() => { ponN(null) }, [fecha])
  if (!nueva && (!/^\d{4}-\d\d-\d\d$/.test(que) || !m)) return <Redirect to={base} replace />
  const fin = i >= pasos.length, p = pasos[Math.min(i, pasos.length - 1)]!, v = n ?? m?.v[p.id] ?? null, ant = previa?.v[p.id] ?? (p.par ? m?.v[p.par] : undefined), raro = n !== null && ant !== undefined && Math.abs(n / ant - 1) > 0.12 && n >= (p.u === 'cm' ? 10 : 2), vale = (q: number | null): q is number => q !== null && q >= 1 && q <= 400
  // primero se avanza y luego se guarda: lo que se escribe deprisa en la siguiente no se pierde
  const pasa = (k: number) => { if (vale(n) && n !== m?.v[p.id]) { void guardarMedida(d, x, fecha, { v: { [p.id]: n } }); sonar('serie', Math.min(10, k)) } ponN(null); ponI(Math.max(0, Math.min(pasos.length, k))); if (document.activeElement instanceof HTMLInputElement) requestAnimationFrame(() => campo.current?.querySelector('input')?.select()) }
  const hechas = pasos.filter((q) => m?.v[q.id] !== undefined).length
  return (
    <Lamina titulo="Tomar medidas"><div className={'pila' + (modo === 'guia' ? '' : ' ancha')}>
      {modo === 'guia' ? <header className="fila entre"><h1 className="oculto">Tomar medidas</h1><Link href={base} className="enlace">Dejarlo aquí</Link><button type="button" className="enlace" onClick={() => ponM('lista')}>Ver todas juntas</button></header> : <header><Link href={base} className="enlace">{soyPreparador ? 'Seguimiento' : 'Tus medidas'}</Link><h1 className="medio">{nueva ? 'Tomar medidas' : `Control del ${corta(fecha)}`}</h1><p className="suave num">{hechas} de {pasos.length} apuntadas.{previa ? ` La vez anterior, el ${corta(previa.fecha)}.` : ''}</p></header>}
      {modo === 'lista' && <button type="button" className="boton lleno" onClick={() => ponM('guia')}>Ir paso a paso con la cinta en 3D</button>}
      {modo === 'guia' ? <section className="toma">
        <ol className="hilo" aria-hidden="true">{[...pasos, null].map((q, k) => <li key={k} className={(k === i ? 'aqui' : '') + (q && m?.v[q.id] !== undefined ? ' si' : '')} />)}</ol>
        {!fin ? <>
          <Suspense fallback={<div className="demo-escena medir"><p className="demo-carga">Preparando la demostración</p></div>}><Medir id={p.id} nombre={p.nombre} /></Suspense>
          <form ref={campo} className="pila" onSubmit={(e) => { e.preventDefault(); pasa(i + 1) }}>
            <header><h2 className="grande">{p.nombre}</h2><p>{p.como}</p></header>
            <div className="fila"><Numero aria-label={`${p.nombre} en ${p.u === 'cm' ? 'centímetros' : 'milímetros'}`} className="entrada cifra-medida" v={v} alCambiar={ponN} dec={1} max={400} placeholder={ant !== undefined ? num(ant) : ''} enterKeyHint="next" /><span className="suave">{p.u}</span><span className="crece suave chica num" style={{ textAlign: 'right' }}>{previa?.v[p.id] !== undefined ? <>Antes, {num(previa.v[p.id]!)}{vale(v) && <><br /><b className="oro">{signo(v - previa.v[p.id]!)} {p.u}</b></>}</> : ''}</span></div>
            {raro && <p className="aviso-suave" role="status">Es mucha diferencia con {previa?.v[p.id] !== undefined ? 'la vez anterior' : 'el otro lado'} ({num(ant!)} {p.u}). Comprueba la cinta antes de seguir.</p>}
            <div className="fila"><button type="button" className="boton" disabled={!i} onClick={() => pasa(i - 1)}>Anterior</button><button className="boton principal chico crece">{vale(v) ? 'Siguiente' : 'Saltar'}</button></div>
          </form></> : <Remate x={x} fecha={fecha} terminar={() => { sonar('final'); avisar('Control guardado.'); ir(base) }} volver={() => ponI(0)} />}
      </section> : <>
        {nueva && <Fecha etiqueta="Día en que se tomaron" v={fecha} max={ref} min="2015-01-01" alCambiar={(q) => { if (q) ponF(q) }} />}
        <section className="pila"><h2>Perímetros, en cm</h2><Campos ps={PERIMETROS} fecha={fecha} /></section>
        {plie ? <section className="pila"><h2>Pliegues, en mm</h2><Campos ps={PLIEGUES} fecha={fecha} /></section> : <button type="button" className="boton lleno" onClick={() => ponP(true)}>Añadir pliegues</button>}
        <section className="pila"><header><h2>Fotos de control</h2><p className="suave chica">Solo las {soyPreparador ? 'veis tu cliente y tú' : 'veis tu preparador y tú'}. Se guardan hasta que las borres.</p></header><TresFotos x={x} fecha={fecha} /></section>
        <label className="campo"><span>Observaciones</span><textarea maxLength={500} value={nota ?? m?.nota ?? ''} onChange={(e) => ponNota(e.target.value)} onBlur={() => { if (nota !== null && nota.trim() !== (m?.nota ?? '')) void guardarMedida(d, x, fecha, { nota: nota.trim() }) }} /></label>
        <button type="button" className="boton principal lleno" disabled={!m} onClick={() => ir(base)}>Listo</button>
        {m && <button type="button" className="boton lleno peligro" onClick={() => ponB(true)}>Borrar este control</button>}</>}
      {borra && m && <Confirmar titulo="Borrar este control" texto="Se borran sus medidas y sus fotos. No se puede deshacer." boton="Borrar control" cerrar={() => ponB(false)} hacer={async () => { const rs = Object.values(m.fotos); if (await d.borrar('medida', idMedida(x, fecha))) { rs.forEach((r) => void d.quitarFoto(r)); avisar('Control borrado.'); ir(base) } }} />}
    </div></Lamina>
  )
}
function Remate({ x, fecha, terminar, volver }: { x: ReturnType<typeof useSujeto>['x']; fecha: string; terminar: () => void; volver: () => void }) {
  const m = x.medidas.find((q) => q.fecha === fecha), previa = x.medidas.findLast((q) => q.fecha < fecha), cs = m && previa ? PUNTOS.filter((p) => m.v[p.id] !== undefined && previa.v[p.id] !== undefined).map((p) => ({ p, c: m.v[p.id]! - previa.v[p.id]! })).filter((q) => Math.abs(q.c) >= 0.1).sort((a, b) => Math.abs(b.c) - Math.abs(a.c)).slice(0, 4) : [], nf = m ? FOTOS.filter(([k]) => m.fotos[k]).length : 0
  return <div className="pila ancha">
    {cs.length > 0 && <section className="pila junta"><h2>Lo que más ha cambiado</h2><ul className="lista">{cs.map(({ p, c }) => <li key={p.id} className="fila entre" style={{ padding: '12px 0' }}><span>{p.nombre}</span><b className="num grande">{signo(c)} {p.u}</b></li>)}</ul></section>}
    <section className="pila"><header><h2>Fotos de control</h2><p className="suave chica">Opcionales. Solo las veis tu preparador y tú, y puedes borrarlas cuando quieras.</p></header><TresFotos x={x} fecha={fecha} /></section>
    <div className="pila"><button type="button" className="boton principal lleno" disabled={!m} onClick={terminar}>{nf || !m ? 'Terminar' : 'Terminar sin fotos'}</button><button type="button" className="boton lleno" onClick={volver}>Repasar las medidas</button></div>
  </div>
}
function Campos({ ps, fecha }: { ps: Punto_[]; fecha: string }) {
  const { x } = useSujeto(), m = x.medidas.find((q) => q.fecha === fecha), previa = x.medidas.findLast((q) => q.fecha < fecha)
  return <div className="rejilla">{ps.map((p) => <Campo key={p.id + fecha} p={p} fecha={fecha} v={m?.v[p.id] ?? null} antes={previa?.v[p.id]} />)}</div>
}
function Campo({ p, fecha, v, antes }: { p: Punto_; fecha: string; v: number | null; antes?: number }) {
  const { d, x } = useSujeto(), [n, pon] = useState<number | null | undefined>(undefined)
  const guarda = () => { if (n === undefined || n === v || (n !== null && (n < 1 || n > 400))) return; void guardarMedida(d, x, fecha, { v: { [p.id]: n } }).then(() => pon(undefined)) }
  return <label className="campo"><span>{p.nombre}</span><Numero v={n === undefined ? v : n} alCambiar={pon} dec={1} max={400} placeholder={antes !== undefined ? num(antes) : ''} onBlurCapture={guarda} /></label>
}
