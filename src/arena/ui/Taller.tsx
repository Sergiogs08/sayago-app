import { useEffect, useRef, useState, type PointerEvent as Puntero } from 'react'
import { nuevoId } from '../../datos/almacen.ts'
import { corta, hoy } from '../../dominio/fechas.ts'
import { MAX_AUDIO } from '../../dominio/validar.ts'
import type { Contenidos } from '../../dominio/tipos.ts'
import { grabarVoz } from '../../media/comprimir.ts'
import { Confirmar, Dialogo, Segmento } from '../../ui/piezas.tsx'
import { FASES } from '../jefes.ts'
import { piezaFirma } from './forjado.ts'
import { Glifo, Medallon, Placas, useArena } from './piezas.tsx'
import { Dedicada } from './Salas1.tsx'

type Medalla = Extract<Contenidos['reconocimiento'], { tipo: 'medalla' }>
const TOPE = 20
/** Lo que el preparador puede reconocerle a una persona: medallas a mano y gestos validados. Y cómo va su Arena, sin tocar nada. */
export function Taller() {
  const { d, x, a, ref, avisar } = useArena(), [crea, ponC] = useState(false), [ver, ponV] = useState<string | null>(null), [fuera, ponF] = useState<string | null>(null), [nodo, ponN] = useState<string | null>(null)
  const ms = x.reconocimientos.flatMap((r) => r.tipo === 'medalla' ? [r] : []).reverse(), notas = new Map(x.reconocimientos.flatMap((r) => r.tipo === 'maestria' ? [[r.nodo, r] as const] : [])), m = ms.find((q) => q.id === ver), t = a.temporadas.find((q) => q.abierta && !q.f), tec = a.maestria.filter((q) => q.n.mano), n = tec.find((q) => q.n.id === nodo), j = a.jefe
  return <div className="pila ancha arena taller">
    <section className="pila junta"><div className="fila entre"><h2>Medallas de tu mano</h2><button type="button" className="boton principal" onClick={() => ponC(true)}>Dedicar una</button></div>
      {ms.length ? <ul className="lista">{ms.map((q) => <li key={q.id}><button type="button" className="fila-boton" onClick={() => ponV(q.id)}><Medallon p={piezaFirma(q)} t={64} /><span className="crece"><b>{q.titulo}</b><br /><span className="suave chica">{q.motivo}</span></span><span className="suave num chica">{corta(q.fecha)}</span></button></li>)}</ul> : <p className="suave">Todavía no le has dedicado ninguna. Vale más una con motivo que muchas seguidas.</p>}</section>
    <section className="pila junta"><h2>Técnica</h2><p className="suave">Valida un gesto cuando sea suyo de verdad. Le abre un nodo en su árbol de habilidades.</p>
      <ul className="lista">{tec.map(({ n: q }) => { const r = notas.get(q.id); return <li key={q.id}><button type="button" className="fila-boton" onClick={() => ponN(q.id)}><Glifo n={r ? 'visto' : 'diana'} /><span className="crece">{q.nombre}<br /><span className="suave chica">{r ? `Validado el ${corta(r.fecha)}` : q.dice}</span></span></button></li> })}</ul></section>
    <section className="pila junta"><h2>Cómo va su Arena</h2><p>Nivel {a.nivel}. {t ? `Expedición ${t.t.nombre}, ${t.hechos} de 5 capítulos.` : 'Todas las expediciones completas.'}</p>{j && <div className="franja"><span className="fila entre"><b className="franja-t">{j.tipo.nombre}</b><span className="suave num">{FASES[j.fase]}</span></span><Placas j={j} /></div>}
      <p className="suave chica">Su progreso depende solo de cumplir el plan que le pones. Un objetivo con fecha dentro del bloque abre el núcleo de su jefe. Los objetivos de peso no dan recompensas.</p></section>
    {crea && <Dedicar cerrar={() => ponC(false)} />}
    {m && <Dialogo titulo={m.titulo} cerrar={() => ponV(null)}><Dedicada m={m} /><button type="button" className="boton lleno peligro" onClick={() => { ponV(null); ponF(m.id) }}>Retirar esta medalla</button></Dialogo>}
    {fuera && <Confirmar titulo="Retirar la medalla" texto={`${x.ficha.nombre} dejará de verla. No se puede deshacer.`} boton="Retirar" hacer={async () => { await d.borrar('reconocimiento', fuera); avisar('Medalla retirada.') }} cerrar={() => ponF(null)} />}
    {n && <Validar key={n.n.id} id={n.n.id} nombre={n.n.nombre} dice={n.n.dice} nota={(() => { const r = notas.get(n.n.id); return r?.tipo === 'maestria' ? r.nota ?? '' : '' })()} ya={notas.has(n.n.id)} cerrar={() => ponN(null)}
      valida={async (nota) => { const v = notas.get(n.n.id); if (await d.guardar('reconocimiento', v?.id ?? `${x.id}:maestria:${n.n.id}`, x.id, { tipo: 'maestria', nodo: n.n.id, ...(nota && { nota }), fecha: v?.fecha ?? ref, de: d.usuario.nombre })) { avisar(`${n.n.nombre}: validado.`); ponN(null) } }}
      quita={async () => { await d.borrar('reconocimiento', notas.get(n.n.id)!.id); avisar('Validación retirada.'); ponN(null) }} />}
  </div>
}
function Validar({ nombre, dice, nota, ya, valida, quita, cerrar }: { id: string; nombre: string; dice: string; nota: string; ya: boolean; valida: (nota: string) => Promise<void>; quita: () => Promise<void>; cerrar: () => void }) {
  const [t, pon] = useState(nota), [sale, ponS] = useState(false), hace = (f: () => Promise<void>) => { ponS(true); void f().finally(() => ponS(false)) }
  return <Dialogo titulo={nombre} cerrar={cerrar}><p className="suave">{dice}</p><label className="campo"><span>Nota, si quieres</span><textarea rows={3} maxLength={300} value={t} onChange={(e) => pon(e.target.value)} placeholder="Qué has visto" /></label><button type="button" className="boton principal lleno" disabled={sale} onClick={() => hace(() => valida(t.trim()))}>{ya ? 'Guardar la nota' : 'Validar'}</button>{ya && <button type="button" className="boton lleno peligro" disabled={sale} onClick={() => hace(quita)}>Quitar la validación</button>}</Dialogo>
}
const vacia = { titulo: '', motivo: '', dedicatoria: '' }
function Dedicar({ cerrar }: { cerrar: () => void }) {
  const { d, x, avisar } = useArena(), [t, ponT] = useState(vacia), [forma, ponForma] = useState<Medalla['forma']>('escudo'), [metal, ponMetal] = useState<Medalla['metal']>('oro'), [firma, ponFirma] = useState(''), [voz, ponVoz] = useState<{ audio: string; dur: number } | null>(null), [sale, ponS] = useState(false)
  const m: Medalla = { tipo: 'medalla', titulo: t.titulo.trim(), motivo: t.motivo.trim(), ...(t.dedicatoria.trim() && { dedicatoria: t.dedicatoria.trim() }), fecha: hoy(), de: d.usuario.nombre, forma, metal, ...(firma && { firma }), ...(voz && { audio: voz.audio, dur: voz.dur }) }, falta = !m.titulo ? 'Ponle un título.' : !m.motivo ? 'Cuéntale el motivo.' : ''
  const campo = (k: keyof typeof vacia) => ({ value: t[k], onChange: (e: { target: { value: string } }) => ponT({ ...t, [k]: e.target.value }) })
  const dar = async () => { ponS(true); if (await d.guardar('reconocimiento', nuevoId(), x.id, m)) { avisar(`Medalla dedicada a ${x.ficha.nombre}.`); cerrar() } else ponS(false) }
  // la vista previa se vuelve a forjar cuando se deja de escribir
  const [previa, ponP] = useState(m), junto = JSON.stringify([m.titulo, forma, metal, firma]); useEffect(() => { const q = setTimeout(() => ponP(m), 350); return () => clearTimeout(q) }, [junto]) // eslint-disable-line
  const p = piezaFirma({ ...previa, id: 'previa' + JSON.stringify([previa.titulo, previa.forma, previa.metal]), titulo: previa.titulo || 'Título' })
  return <Dialogo titulo={`Medalla para ${x.ficha.nombre}`} cerrar={cerrar}><div className="pila dedicar">
    <div className="previa"><Medallon key={p.clave} p={p} t={168} /></div>
    <Segmento nombre="Forma" v={forma} op={[['escudo', 'Escudo'], ['disco', 'Disco'], ['hexagono', 'Hexágono'], ['estrella', 'Estrella']]} alCambiar={ponForma} /><Segmento nombre="Metal" v={metal} op={[['bronce', 'Bronce'], ['plata', 'Plata'], ['oro', 'Oro']]} alCambiar={ponMetal} />
    <label className="campo"><span>Título</span><input maxLength={40} autoComplete="off" placeholder="Volvió más fuerte" {...campo('titulo')} /></label>
    <label className="campo"><span>Motivo</span><textarea rows={2} maxLength={300} placeholder="Qué ha hecho para merecerla" {...campo('motivo')} /></label>
    <label className="campo"><span>Dedicatoria, si quieres</span><textarea rows={3} maxLength={600} {...campo('dedicatoria')} /></label>
    <Firma v={firma} alCambiar={ponFirma} /><Voz v={voz} alCambiar={ponVoz} />
    <button type="button" className="boton principal lleno" disabled={!!falta || sale} onClick={() => void dar()}>Dedicar la medalla</button>{falta && <p className="suave chica">{falta}</p>}
  </div></Dialogo>
}
/** Se firma con el dedo. Se guarda el trazo, no una foto: pesa unos cientos de letras y se puede grabar en el metal. */
function Firma({ v, alCambiar }: { v: string; alCambiar: (t: string) => void }) {
  const r = useRef<SVGSVGElement>(null), viva = useRef<[number, number][]>([]), [ahora, pon] = useState('')
  const sitio = (e: Puntero): [number, number] => { const q = r.current!.getBoundingClientRect(); return [Math.max(0, Math.min(300, Math.round(((e.clientX - q.left) / q.width) * 300))), Math.max(0, Math.min(120, Math.round(((e.clientY - q.top) / q.height) * 120)))] }
  const trazo = (p: [number, number][]) => p.length < 2 ? '' : `M${p[0]!.join(' ')}` + p.slice(1, -1).map((q, i) => { const s = p[i + 2]!; return `Q${q.join(' ')} ${Math.round((q[0] + s[0]) / 2)} ${Math.round((q[1] + s[1]) / 2)}` }).join('') + `L${p.at(-1)!.join(' ')}`
  const acaba = () => { const t = trazo(viva.current); viva.current = []; pon(''); if (t && v.length + t.length <= 12000) alCambiar(v + t) }
  return <div className="campo"><div className="fila entre"><span id="t-firma">Firma, con el dedo</span>{v && <button type="button" className="enlace" onClick={() => alCambiar('')}>Borrar</button>}</div>
    <svg ref={r} className="firmar" viewBox="0 0 300 120" role="img" aria-labelledby="t-firma" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); viva.current = [sitio(e)] }} onPointerMove={(e) => { const p = viva.current; if (!p.length) return; const q = sitio(e), u = p.at(-1)!; if (Math.hypot(q[0] - u[0], q[1] - u[1]) < 3) return; p.push(q); pon(trazo(p)) }} onPointerUp={acaba} onPointerCancel={acaba}><path d="M20 92L280 92" className="raya" /><path d={v + ahora || 'M0 0'} /></svg></div>
}
function Voz({ v, alCambiar }: { v: { audio: string; dur: number } | null; alCambiar: (q: { audio: string; dur: number } | null) => void }) {
  const { avisar } = useArena(), g = useRef<Awaited<ReturnType<typeof grabarVoz>> | null>(null), [s, pon] = useState<number | null>(null), reloj = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => { clearInterval(reloj.current); g.current?.tirar() }, [])
  const para = async () => { clearInterval(reloj.current); const q = g.current; g.current = null; pon(null); if (!q) return; const { blob, dur } = await q.parar(), audio = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(blob) }); if (dur < 0.6) return; if (audio.length > MAX_AUDIO) { avisar('La nota ha salido demasiado larga. Prueba con una más corta.'); return } alCambiar({ audio, dur: Math.round(Math.min(60, dur) * 10) / 10 }) }
  const graba = async () => { try { g.current = await grabarVoz(); const ini = Date.now(); pon(0); reloj.current = setInterval(() => { const q = (Date.now() - ini) / 1000; pon(Math.floor(q)); if (q >= TOPE) void para() }, 200) } catch (e) { avisar((e as Error).message) } }
  return <div className="campo"><span>Tu voz, hasta {TOPE} segundos</span>{v ? <div className="fila"><audio controls preload="metadata" src={v.audio} className="crece" /><button type="button" className="enlace" onClick={() => alCambiar(null)}>Borrar</button></div> : s === null ? <button type="button" className="boton" onClick={() => void graba()}>Grabar</button> : <button type="button" className="boton" onClick={() => void para()}>Parar, {s} s</button>}</div>
}
