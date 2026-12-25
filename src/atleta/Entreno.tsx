import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import { Link, useLocation } from 'wouter'
import { mejorMarca, pesoRaro, planDeHoy, propuesta, rmEstimado, series, superaMarca, ultimaVez, valoresSerie } from '../dominio/analisis.ts'
import { itemEn, objetivoSerie, papel, resumenItem, rutinaEn, rutinaSemana, semanaBloque, seriesDe, TECNICAS, type Donde, type ItemSemana } from '../dominio/bloque.ts'
import { Semanas } from '../ui/Bloque.tsx'
import { explica } from '../dominio/carga.ts'
import { DIAS, hace, hoy, num } from '../dominio/fechas.ts'
import type { Ejercicio, Rutina, Serie, Sesion } from '../dominio/tipos.ts'
import { IDS_MUSCULO, MUSCULOS } from '../dominio/tipos.ts'
import { Hueco, Mini, poseDe, poseMusculo, type Oro } from '../escena/Escena.tsx'
import { motor } from '../escena/motor.ts'
import { oroDe } from '../escena/oro.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { sonar } from '../ui/sonido.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Ajuste, Cuenta, Dialogo, Lamina } from '../ui/piezas.tsx'
import { BotonVideo } from '../ui/Video.tsx'
import { BotonPedido, Pedidos } from '../ui/Pedidos.tsx'
import { tieneDemo } from '../maniqui/indice.ts'
import { useDespierta } from '../ui/despierta.ts'
import { Cambio, Comparado, guardaCambio, leeCambios, olvidaCambios } from './Cambio.tsx'
import { Tecnica } from './Tecnica.tsx'
import { Cartel } from '../ui/Cartel.tsx'
import { editarSesion, empezar, enCurso, ponerSerie } from './acciones.ts'
import { descanso, useDescanso } from './descanso.ts'

export function Entreno() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), entera = x.rutina?.contenido, aqui = entera ? semanaBloque(entera, hoy()) : null, [k, ponK] = useState(aqui?.k ?? 0), r = entera && rutinaSemana(entera, k), de = entera && planDeHoy(entera, hoy()), abierta = enCurso(x), otra = !!aqui && k !== aqui.k
  const [ab, ponAb] = useState<string | null>(de?.id ?? r?.dias[0]?.id ?? null)
  if (!r || !entera) return <Lamina titulo="Entreno" alto={52} pose={{ giro: 202, y: 0.93, alto: 1.36 }} portada={<header><h1>Sin rutina todavía</h1><p className="suave">Aparecerá aquí en cuanto tu preparador la apruebe. Llega el primer día sabiendo hacer los ejercicios.</p></header>}><Tecnica /></Lamina>
  const iniciar = async (id: string) => { const n = abierta?.id ?? await empezar(d, x, r.dias.find((q) => q.id === id)!); if (n) ir('/entreno/' + n) }
  const ver = r.dias.find((q) => q.id === ab), oro = ver ? oroDe(ver.items, d.ejercicios) : {}
  return (
    <Lamina titulo="Entreno" alto={52} etiqueta={ver ? `Músculos de ${ver.nombre} resaltados` : 'Figura'} pose={{ ...poseDe(IDS_MUSCULO.filter((m) => oro[m]), 0.93, 1.36), oro }} portada={<>
        <header><h1 className="medio">{r.nombre}</h1>{r.notas && <p className="suave">{r.notas}</p>}</header>
        {abierta && <Link href={'/entreno/' + abierta.id} className="boton principal lleno" data-son="abre">Seguir con {abierta.nombre}</Link>}</>}>
      <div className="pila ancha">
        <Semanas r={entera} k={k} pon={ponK} hoy={aqui} />
        <ul className="lista">{r.dias.map((q) => (
          <li key={q.id}>
            <button type="button" className="fila-boton" aria-expanded={ab === q.id} onClick={() => ponAb(ab === q.id ? null : q.id)}><Mini oro={oroDe(q.items, d.ejercicios)} /><span className="crece"><h2>{q.nombre}</h2><span className="suave chica">{q.dia ? DIAS[q.dia - 1] : 'Día libre'}, {q.items.length} {q.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span></span>{q.id === de?.id && !otra && <span className="pastilla oro">Hoy</span>}</button>
            {ab === q.id && <div className="pila detalle">
              <ol className="pila junta">{q.items.map((i) => { const ej = d.ejercicios.get(i.ejercicioId); return <li key={i.id} className="fila entre">{ej && <BotonVideo ej={ej} foto />}<span className="crece"><b>{ej?.nombre}</b><br /><span className="suave num chica">{resumenItem(i)}{i.tecnica && <span className="oro">, {TECNICAS[i.tecnica.tipo].nombre.toLowerCase()}</span>}</span></span>{i.video && !otra && <BotonPedido item={i} redondo />}</li> })}</ol>
              {!abierta && !otra && q.items.length > 0 && <button type="button" className="boton principal lleno" data-son="abre" onClick={() => void iniciar(q.id)}>Empezar {q.nombre}</button>}
            </div>}
          </li>))}</ul>
        <Pedidos />
        <Tecnica />
      </div>
    </Lamina>
  )
}

/** Si el plan de esa sesión ya no está, los ejercicios salen de lo que se registró */
const deLoHecho = (s: Sesion): ItemSemana[] => [...new Set(series(s).map((q) => q.itemId))].map((id) => { const qs = series(s).filter((q) => q.itemId === id), rs = qs.map((q) => q.reps); return itemEn({ id, ejercicioId: qs[0]!.ejercicioId, series: qs.length, repMin: Math.min(...rs), repMax: Math.max(...rs), rir: Math.min(6, qs[0]!.rir ?? 1), descanso: 120 }) })
export function EnCurso({ id }: { id: string }) {
  const { d, x } = useSujeto(), [, ir] = useLocation(), { avisar } = useMarco()
  const s = x.sesiones.find((q) => q.id === id), plan = x.planes.find((p) => p.id === s?.planId)?.contenido as Rutina | undefined
  const [cambios, ponCambios] = useState(() => leeCambios(id)), [cambia, ponCambia] = useState(false)
  const pauta = useMemo(() => s ? (plan && rutinaEn(plan, s.fecha).dias.find((q) => q.id === s.diaId)?.items) ?? deLoHecho(s) : [], [plan, s?.diaId, s?.fecha]) // eslint-disable-line
  // Si la máquina estaba ocupada, lo que se hace hoy en su lugar: lo elegido ahora o lo que ya dicen sus series
  const items = useMemo(() => pauta.map((i) => { const id = cambios[i.id] ?? (s && series(s).filter((q) => q.itemId === i.id).at(-1)?.ejercicioId); return id && id !== i.ejercicioId && d.ejercicios.has(id) ? { ...i, ejercicioId: id } : i }), [pauta, cambios, s, d.ejercicios])
  const hechas = (i: ItemSemana) => s ? series(s).filter((q) => q.itemId === i.id) : []
  const [n, ponN] = useState(() => { const h = items.findIndex((i) => '#' + i.id === location.hash); if (h >= 0) return h; const p = items.findIndex((i) => hechas(i).length < i.series); return p < 0 ? 0 : p })
  const item = items[n], ej = item && d.ejercicios.get(item.ejercicioId), [fin, ponFin] = useState(false), [cartel, ponCartel] = useState(false)
  useDespierta(!!s && !s.fin)
  if (!s) return <Lamina titulo="Entreno"><h1>Este entreno no está en el dispositivo</h1><Link href="/entreno" className="enlace">Volver a la rutina</Link></Lamina>
  const total = series(s).length
  const terminar = async (esfuerzo?: number) => { descanso.parar(); if (await editarSesion(d, x, s, { fin: s.fin ?? Date.now(), ...(esfuerzo && { esfuerzo }) })) { olvidaCambios(s.id); avisar('Entreno guardado.'); ir('/hoy') } }
  const oro = oroDe(items, d.ejercicios, (i) => Math.min(1, hechas(i).length / i.series))
  if (fin || !item || !ej) return (
    <Lamina titulo="Terminar entreno" ancho={520} alto={54} etiqueta="Figura con los músculos de hoy resaltados" pose={{ ...poseDe(IDS_MUSCULO.filter((m) => (oro[m] ?? 0) > 0.5), 0.84, 1.46), oro }} portada={<><h1>{total >= s.previstas ? 'Entreno completo' : `${total} de ${s.previstas} series`}</h1><Balance s={s} /></>}>
      <div className="pila ancha">
        <Comparado s={s} />
        <header className="pila junta"><h2>¿Cuánto te ha costado?</h2><p className="suave">De 1, muy fácil, a 10, el máximo. Al elegir se cierra el entreno.</p></header>
        <div className="esfuerzo">{Array.from({ length: 10 }, (_, i) => <button key={i} type="button" className={'boton' + (s.esfuerzo === i + 1 ? ' principal' : '')} onClick={() => void terminar(i + 1)}>{i + 1}</button>)}</div>
        {total > 0 && <button type="button" className="boton lleno" onClick={() => ponCartel(true)}><Trazo n="compartir" />Compartir en una imagen</button>}
        <div className="fila"><button type="button" className="boton crece" onClick={() => ponFin(false)}>Volver</button><button type="button" className="boton crece" onClick={() => void terminar()}>Terminar sin valorar</button></div>
      </div>
      {cartel && <Cartel e={{ nombre: s.nombre, fecha: s.fecha, series: total, kilos: Math.round(series(s).reduce((a, z) => a + z.kg * (z.reps + (z.extra ?? 0)), 0)), marcas: marcasDe(s, x.sesiones).map((z) => ({ nombre: d.ejercicios.get(z.ejercicioId)?.nombre ?? 'Ejercicio', kg: z.kg, reps: z.reps })), oro }} cerrar={() => ponCartel(false)} />}
    </Lamina>
  )
  const propio = d.ejercicios.get(pauta[n]!.ejercicioId) ?? ej
  return <><Registro key={item.id + ej.id} enVezDe={propio.id !== ej.id ? propio.nombre : undefined} cambiar={() => ponCambia(true)} semana={plan ? semanaBloque(plan, s.fecha) : null} inicio={plan?.bloque?.inicio} oro={oro} item={item} ej={ej} hechas={hechas(item)} sesion={s} n={n} de={items.length} ir={ponN} terminar={() => ponFin(true)}
    siguiente={() => { const p = items.findIndex((i, k) => k > n && hechas(i).length < i.series), q = p >= 0 ? p : items.findIndex((i, k) => k !== n && hechas(i).length < i.series); if (q >= 0) ponN(q); else ponFin(true) }} />
    {cambia && <Cambio ej={ej} propio={propio} hoy={new Set(items.map((i) => i.ejercicioId))} sesion={s} cerrar={() => ponCambia(false)} elegir={(id) => { ponCambios(guardaCambio(s.id, item.id, id)); ponCambia(false); avisar(id === propio.id ? 'Vuelves al de tu rutina.' : `Hoy, ${d.ejercicios.get(id)?.nombre.toLowerCase()}.`) }} />}</>
}

/** La mejor serie de cada ejercicio que hoy ha superado lo anterior */
const marcasDe = (s: Sesion & { id: string }, ss: Parameters<typeof superaMarca>[0]) => { const m = new Map<string, Serie>(); for (const z of series(s)) if (superaMarca(ss, z) && (!m.has(z.ejercicioId) || rmEstimado(z) >= rmEstimado(m.get(z.ejercicioId)!))) m.set(z.ejercicioId, z); return [...m.values()] }
/** Lo que se ha movido hoy, contando hacia arriba mientras la estatua da una vuelta */
function Balance({ s }: { s: Parameters<typeof ponerSerie>[2] }) {
  const { x } = useSujeto(), q = series(s), kg = q.reduce((a, z) => a + z.kg * (z.reps + (z.extra ?? 0)), 0), marcas = new Set(q.filter((z) => superaMarca(x.sesiones, z)).map((z) => z.ejercicioId)).size
  useEffect(() => { sonar('final'); motor.gira(360); const h = [500, 1900].map((t, i) => setTimeout(() => motor.destello(!i), t)); return () => h.forEach(clearTimeout) }, [])
  return <dl className="resumen"><div><dt>Series</dt><dd><Cuenta v={q.length} /></dd></div><div><dt>Kilos movidos</dt><dd><Cuenta v={Math.round(kg)} /></dd></div>{marcas > 0 && <div><dt>{marcas === 1 ? 'Marca nueva' : 'Marcas nuevas'}</dt><dd className="oro"><Cuenta v={marcas} /></dd></div>}</dl>
}

type Campo = 'kg' | 'reps' | 'rir'
type Valores = Record<Campo, number | null>
const texto = (s: Valores) => `${num(s.kg ?? 0, 2)} kg × ${s.reps ?? 0}${s.rir !== null ? `, RIR ${s.rir}` : ''}`
const plano = (v: number | null) => v === null ? '–' : num(v, 2).replace(/\./g, '')

/** Cifra grande: se mueve con los mandos y se puede tocar para escribirla */
function Cifra({ v, c, nombre, alCambiar, unidad }: { v: number | null; c: Campo; nombre: string; alCambiar: (n: number | null) => void; unidad?: string }) {
  const t = plano(v), antes = useRef({ t, v }), [escribe, ponE] = useState<string | null>(null), a = antes.current
  useEffect(() => { antes.current = { t, v } }, [t, v])
  const sentido = a.t === t ? '' : (v ?? -1) > (a.v ?? -1) ? ' sube' : ' baja', previo = a.t.length === t.length ? a.t : ''
  return (
    <div className={'valor' + (t.length > 4 ? ' xl' : t.length > 3 && c === 'kg' && !t.includes(',') ? ' l' : '')}>
      <input aria-label={nombre} inputMode={c === 'kg' ? 'decimal' : 'numeric'} autoComplete="off" value={escribe ?? (v === null ? '' : t)} onFocus={(e) => { ponE(v === null ? '' : t); e.target.select() }} onBlur={() => ponE(null)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onChange={(e) => { const s = e.target.value; if (!(c === 'kg' ? /^\d{0,3}([.,]\d{0,2})?$/ : /^\d{0,2}$/).test(s)) return; ponE(s); alCambiar(s === '' ? (c === 'kg' ? 0 : null) : parseFloat(s.replace(',', '.'))) }} />
      <span key={t} className={sentido.trim()} aria-hidden="true">{[...t].map((q, i) => q === ',' ? <span key={i} className="coma">,</span> : <span key={i} className={'cifra' + (previo[i] !== q ? ' n' : '')}>{q}</span>)}</span>
      {unidad && <span className="unidad" aria-hidden="true">{unidad}</span>}
    </div>
  )
}
/** Mando de + o −. Si se mantiene pulsado, repite. */
function Mando({ mas, nombre, mover }: { mas?: boolean; nombre: string; mover: () => void }) {
  const f = useRef(mover), h = useRef<number[]>([]); f.current = mover
  const parar = () => { h.current.forEach((q) => { clearTimeout(q); clearInterval(q) }); h.current = [] }
  useEffect(() => parar, [])
  return <button type="button" className="mando" aria-label={nombre} data-son="no" onClick={() => f.current()} onContextMenu={(e) => e.preventDefault()} onPointerDown={() => { parar(); h.current.push(window.setTimeout(() => { h.current.push(window.setInterval(() => f.current(), 95)) }, 480)) }} onPointerUp={parar} onPointerLeave={parar} onPointerCancel={parar}><Trazo n={mas ? 'mas' : 'menos'} /></button>
}

/** Regla de pesos: se arrastra y cada raya es un salto de la máquina o de los discos. Repite lo que ya hacen los mandos, por eso no se anuncia. */
function Regla({ v, paso, mover }: { v: number; paso: number; mover: (n: number) => void }) {
  const r = useRef<{ x: number; n: number } | null>(null), [coge, pon] = useState(false), i = v / paso, c = Math.round(i), suelta = () => { r.current = null; pon(false) }
  return <div className={'regla' + (coge ? ' coge' : '')} aria-hidden="true" onPointerDown={(e) => { r.current = { x: e.clientX, n: 0 }; e.currentTarget.setPointerCapture(e.pointerId); pon(true) }}
    onPointerMove={(e) => { const q = r.current; if (!q) return; const n = Math.round((q.x - e.clientX) / 11); if (n !== q.n) { mover(n - q.n); q.n = n } }} onPointerUp={suelta} onPointerCancel={suelta}>
    <div style={{ transform: `translateX(${-i * 11}px)` }}>{Array.from({ length: 49 }, (_, k) => c - 24 + k).filter((k) => k >= 0).map((k) => <i key={k} className={k % 5 ? '' : 'm'} style={{ marginLeft: k * 11 - 0.75 }} />)}</div></div>
}

const Vivo = lazy(() => import('../maniqui/Vivo.tsx'))
/** Cada serie llega rellena con la de la última vez. Nada se guarda hasta pulsar el botón. */
function Registro({ enVezDe, cambiar, semana, inicio, oro, item, ej, hechas, sesion, n, de, ir, terminar, siguiente }: { /** el de la rutina, si hoy se hace otro */ enVezDe?: string; cambiar: () => void; semana: Donde | null; inicio?: string; oro: Oro; item: ItemSemana; ej: Ejercicio; hechas: Serie[]; sesion: Parameters<typeof ponerSerie>[2]; n: number; de: number; ir: (n: number) => void; terminar: () => void; siguiente: () => void }) {
  const { d, x } = useSujeto(), des = useDescanso(sesion.id), { avisar } = useMarco()
  const previa = useMemo(() => ultimaVez(x.sesiones, ej.id, sesion.id), [x.sesiones, ej.id, sesion.id])
  const mejor = useMemo(() => mejorMarca(x.sesiones, ej.id), [x.sesiones, ej.id])
  const k = hechas.length, [edita, ponEdita] = useState<Serie | null>(null), [luce, ponLuce] = useState(false), [duda, ponDuda] = useState<[number, number] | [] | null>(null), [borrar, ponBorrar] = useState<Serie | null>(null), kilos = useRef<HTMLDivElement>(null)
  const primera = useMemo(() => inicio ? series(x.sesiones.find((q) => q.fecha >= inicio && q.id !== sesion.id && series(q).some((z) => z.itemId === item.id)) ?? sesion).find((z) => z.itemId === item.id)?.kg : undefined, [x.sesiones, inicio, item.id, sesion])
  const va = edita ? hechas.findIndex((h) => h.id === edita.id) : k, pide = seriesDe(item)[Math.min(va, item.series - 1)]!, prop = propuesta(item, ej, previa, va, { descarga: semana?.descarga, kgInicio: primera }), [tec, ponTec] = useState<{ s: Serie; n: number } | null>(null)
  const ref = previa?.series[Math.min(edita ? hechas.findIndex((h) => h.id === edita.id) : k, previa.series.length - 1)]
  const [v, pon] = useState<Valores>(() => valoresSerie(item, previa, k, hechas.filter((h) => h.ejercicioId === ej.id))), ocupado = useRef(false)
  useEffect(() => { pon(edita ? { kg: edita.kg, reps: edita.reps, rir: edita.rir } : valoresSerie(item, previa, k, hechas.filter((h) => h.ejercicioId === ej.id))) }, [k, edita]) // eslint-disable-line
  useEffect(() => { if (!luce) return; const h = setTimeout(() => ponLuce(false), 1400); return () => clearTimeout(h) }, [luce])
  // El plató con el ejercicio de verdad. Si el móvil no puede con él, o no hay red la primera vez, se queda la estatua
  const [vivo, ponVivo] = useState<'' | 'si' | 'no'>(() => tieneDemo(ej.id) ? '' : 'no'), [golpe, ponGolpe] = useState(0)
  const PASO = { kg: ej.salto || 1, reps: 1, rir: 1 }, MAX = { kg: 1000, reps: 99, rir: 10 }
  const mover = (c: Campo, q: number) => { sonar('rueda'); pon((a) => ({ ...a, [c]: Math.max(0, Math.min(MAX[c], Math.round(((a[c] ?? 0) + q * PASO[c]) * 100) / 100)) })) }
  const guardar = async (seguro = false) => {
    if (!v.reps || ocupado.current) return
    if (v.kg === null && !corporal) { avisar('Pon primero los kilos.'); kilos.current?.querySelector('input')?.focus(); return } // un cero por descuido estropearía su progreso
    if (!seguro) { const q = pesoRaro(x.sesiones.map((s) => edita && s.id === sesion.id ? { ...s, series: { ...s.series, [edita.id]: { ...edita, borrada: true } } } : s), ej.id, v.kg ?? 0, ej.salto); if (q) return ponDuda(q) }
    ocupado.current = true; setTimeout(() => { ocupado.current = false }, 600) // un doble toque no guarda dos series
    const s: Serie = { id: edita?.id ?? crypto.randomUUID(), ejercicioId: ej.id, itemId: item.id, orden: edita?.orden ?? (hechas.at(-1)?.orden ?? -1) + 1, kg: v.kg ?? 0, reps: v.reps, rir: v.rir, at: Date.now(), ...(edita?.extra && { extra: edita.extra }) }, marca = superaMarca(x.sesiones, s)
    if (!(await ponerSerie(d, x, sesion, s))) return
    if (marca) { sonar('serie', k); setTimeout(() => sonar('record'), 180) } else if (edita) sonar('marca'); else sonar(k + 1 === item.series ? 'ejercicio' : 'serie', k)
    if (!edita) { motor.destello(true); ponGolpe((q) => q + 1) }
    if (marca) avisar(marca.tipo === 'peso' ? `Tu mayor peso en ${ej.nombre}: ${num(s.kg, 2)} kg. Antes, ${num(marca.antes.kg, 2)} kg.` : `Nueva mejor marca en ${ej.nombre}: ${num(s.kg, 2)} × ${s.reps}. Antes, ${num(marca.antes.kg, 2)} × ${marca.antes.reps}.`)
    if (edita) { ponEdita(null); return }
    ponLuce(true)
    if (item.tecnica && k + 1 === item.series) return void setTimeout(() => ponTec({ s, n: s.extra ?? 0 }), 900) // la técnica va pegada a la última serie: el descanso empieza después
    descanso.iniciar(item.descanso, sesion.id)
    if (k + 1 === item.series) setTimeout(siguiente, 1200)
  }
  const cierraTec = async (n: number) => { const q = tec; if (!q) return; if (n && !(await ponerSerie(d, x, sesion, { ...q.s, extra: n, at: Date.now() }))) return; ponTec(null); descanso.iniciar(item.descanso, sesion.id); siguiente() }
  const quitar = (q: Serie) => { void ponerSerie(d, x, sesion, { ...q, borrada: true, at: Date.now() }).then((ok) => { if (ok) avisar('Serie borrada.') }); ponBorrar(null); ponEdita(null) }
  const editar = (q: Serie, e?: { currentTarget: Element }) => { ponEdita(q); e?.currentTarget.closest('.marcha')?.scrollTo({ top: 0, behavior: 'smooth' }) }, ultima = hechas.at(-1)
  const sube = !edita && !des && prop.kg !== null && ref && prop.kg > ref.kg && v.kg !== prop.kg
  const montar = v.kg ? explica(ej, v.kg) : '', corporal = ej.equipo === 'peso corporal'
  const filas = Array.from({ length: Math.max(item.series, k + 1) }, (_, i) => i), largo = ej.nombre.length
  const reloj = des && `${Math.floor(des.queda / 60)}:${String(des.queda % 60).padStart(2, '0')}`
  return (
    <main className={'marcha' + (luce ? ' guardada' : '')} aria-label={ej.nombre}>
      <div className="vista">
        <section className={'portada' + (vivo === 'si' ? ' con-vivo' : '')}>{vivo !== 'no' && <Suspense fallback={null}><Vivo ej={ej} kg={v.kg} hecho={Math.min(1, k / item.series)} golpe={golpe} listo={() => ponVivo('si')} falla={() => ponVivo('no')} /></Suspense>}{vivo !== 'si' && <Hueco pose={{ ...poseMusculo(ej.primarios[0]!), oro, foco: ej.primarios[0]!, fuerza: 0.3 }} etiqueta={`${MUSCULOS[ej.primarios[0]!].nombre}: se enciende con cada serie`} />}</section>
        <div className="sobre-escena"><Link href="/entreno" className="boton redondo" aria-label="Volver a la rutina"><Trazo n="atras" /></Link><button type="button" className="boton redondo cambia" aria-label={`Cambiar ${ej.nombre} por otro`} onClick={cambiar}><Trazo n="cambio" /></button>
          <span className="fila" style={{ gap: 6 }}><button type="button" className="boton redondo" aria-label="Ejercicio anterior" disabled={!n} onClick={() => ir(n - 1)}><Trazo n="arriba" /></button><span className="pastilla">{n + 1} de {de}</span><button type="button" className="boton redondo" aria-label="Ejercicio siguiente" disabled={n + 1 >= de} onClick={() => ir(n + 1)}><Trazo n="abajo" /></button></span>
          <span className="dos-botones"><BotonVideo ej={ej} icono kg={v.kg} usar={(kg) => pon((a) => ({ ...a, kg }))} />{item.video && <BotonPedido item={item} redondo detalle={ultima ? `Serie ${k}: ${num(ultima.kg, 2)} × ${ultima.reps}${ultima.rir !== null ? `, RIR ${ultima.rir}` : ''}` : undefined} />}</span></div>
        {des && !luce && !edita ? <div className="descanso" style={{ ['--k' as string]: des.k }}><div role="timer" aria-label="Descanso"><b>{reloj}</b></div><p>{k < item.series ? <>Prepara la serie {k + 1}{v.kg ? <>: <b>{num(v.kg, 2)} kg</b></> : null}</> : 'Todas hechas'}</p>{montar && k < item.series && <p className="monta">{montar}</p>}</div> : <p className="meta-serie">{papel(item, va) && <b>{papel(item, va)}</b>}<span>{va < item.series ? objetivoSerie(item, va) : `Objetivo cumplido, ${resumenItem(item)}`}</span>{item.tecnica && va === item.series - 1 && <b className="oro">{TECNICAS[item.tecnica.tipo].nombre}</b>}</p>}
        <section className="losa" aria-label="Registrar serie">
          <header className="cab"><h1 className={largo > 21 ? 'xl' : largo > 13 ? 'l' : ''}>{ej.nombre}</h1><div className="serie"><span>{edita ? `Corregir ${hechas.findIndex((h) => h.id === edita.id) + 1}` : k < item.series ? `Serie ${k + 1} de ${item.series}` : 'Serie extra'}</span><span className={'pasos' + (item.series > 4 ? ' m' : '')}>{Array.from({ length: item.series }, (_, i) => <i key={i} className={(i < k ? 'si' : '') + (i === (edita ? hechas.findIndex((h) => h.id === edita.id) : k) ? ' ya' : '')} />)}</span></div></header>
          <div className="kg" ref={kilos}><Mando nombre="Bajar kilos" mover={() => mover('kg', -1)} /><Cifra c="kg" nombre={corporal ? 'Lastre en kilos' : 'Kilos'} v={v.kg} unidad={corporal ? 'kg +' : 'kg'} alCambiar={(q) => pon({ ...v, kg: q })} /><Mando mas nombre="Subir kilos" mover={() => mover('kg', 1)} /></div>
          <Regla v={v.kg ?? 0} paso={PASO.kg} mover={(q) => mover('kg', q)} />
          <p className="antes">{des && !edita && ultima ? <>Guardada: {num(ultima.kg, 2)} × {ultima.reps} <button type="button" className="en-linea" onClick={() => editar(ultima)}>Editar o borrar</button></>
            : !ref ? `Primera vez. Busca ${resumenItem(item)}` : sube ? <>Última vez {num(ref.kg, 2)} × {ref.reps} <button type="button" className="en-linea" onClick={() => pon({ kg: prop.kg, reps: pide.repMin, rir: pide.rir })}>Probar {num(prop.kg!, 2)} × {pide.repMin}</button></> : `Última vez ${texto(ref)}`}</p>
          <div className="pozos">{(['reps', 'rir'] as const).map((c) => { const t = c === 'reps' ? 'repeticiones' : 'RIR'; return <div key={c} className="pozo"><Mando nombre={`Bajar ${t}`} mover={() => mover(c, -1)} /><div><Cifra c={c} nombre={c === 'reps' ? 'Repeticiones' : 'RIR'} v={v[c]} alCambiar={(q) => pon({ ...v, [c]: q })} /><p>{c === 'reps' ? 'reps' : 'RIR'}</p></div><Mando mas nombre={`Subir ${t}`} mover={() => mover(c, 1)} /></div> })}</div>
          {edita ? <div className="hueco-guardar"><button type="button" className="boton peligro" onClick={() => ponBorrar(edita)}>Borrar</button><button type="button" className="boton principal" data-son="no" disabled={!v.reps} onClick={() => void guardar()}>Guardar</button><button type="button" className="boton" onClick={() => ponEdita(null)}>Cancelar</button></div>
            : des && !luce ? <div className="hueco-guardar reposo pozo" style={{ ['--k' as string]: des.k }} role="group" aria-label="Descanso"><button type="button" className="boton" aria-label="Quitar 15 segundos" onClick={() => descanso.sumar(-15)}>−15 s</button><button type="button" className="boton saltar" onClick={() => descanso.parar()}>Saltar descanso</button><button type="button" className="boton" aria-label="Añadir 15 segundos" onClick={() => descanso.sumar(15)}>+15 s</button></div>
            : <button type="button" className="guardar" data-son="no" disabled={!v.reps || luce} onClick={() => void guardar()}><Trazo n="bien" /><span>{luce ? 'Serie guardada' : 'Guardar serie'}</span></button>}
        </section>
      </div>
      <section className="bajo"><div className="pila ancha">
        {item.video && <section className="fila entre"><div className="crece"><h2>Graba una serie</h2><p className="suave chica">Tu preparador quiere ver cómo lo haces. De lado y con el cuerpo entero.</p></div><BotonPedido item={item} detalle={ultima ? `Serie ${k}: ${num(ultima.kg, 2)} × ${ultima.reps}${ultima.rir !== null ? `, RIR ${ultima.rir}` : ''}` : undefined} /></section>}
        <table className="series">
          <thead><tr><th>Serie</th><th>Hoy</th><th>{previa ? hace(previa.fecha)[0]!.toUpperCase() + hace(previa.fecha).slice(1) : 'Anterior'}</th></tr></thead>
          <tbody>{filas.map((i) => { const h = hechas[i], p = previa?.series[i]; return <tr key={i} className={i === k && !edita ? 'actual' : ''}><td>{i + 1}</td><td colSpan={h ? 2 : 1}>{h ? <div className="hecha"><span><b>{num(h.kg, 2)} × {h.reps}{h.extra ? ` + ${h.extra}` : ''}</b>{h.rir !== null && <span className="suave"> RIR {h.rir}</span>}{superaMarca(x.sesiones, h) && <span className="pastilla oro marca-nueva">Marca</span>}</span><span><button type="button" className="enlace" aria-label={`Editar serie ${i + 1}`} onClick={(e) => editar(h, e)}>Editar</button><button type="button" className="enlace borra" aria-label={`Borrar serie ${i + 1}`} onClick={() => ponBorrar(h)}>Borrar</button></span></div> : i === k ? 'Ahora' : ''}</td>{!h && <td className="suave">{p ? `${num(p.kg, 2)} × ${p.reps}${p.rir !== null ? ` RIR ${p.rir}` : ''}` : ''}</td>}</tr> })}</tbody>
        </table>
        <section className="pila junta"><h2>Objetivo, {resumenItem(item)}</h2>{enVezDe && <p>Hoy lo haces en vez de {enVezDe.toLowerCase()}. El peso no es comparable: guíate por las repeticiones y el RIR.</p>}{semana && <p className="suave">Semana {semana.k + 1} de {semana.n}{semana.nombre && `: ${semana.nombre}`}.</p>}{prop.texto && <p>{prop.texto}</p>}{item.tecnica && <p><b>{TECNICAS[item.tecnica.tipo].nombre} en la última serie.</b> {TECNICAS[item.tecnica.tipo].como} {item.tecnica.detalle ?? TECNICAS[item.tecnica.tipo].detalle}.</p>}{mejor && <p className="suave">Tu mejor serie: {num(mejor.kg, 2)} kg × {mejor.reps}.</p>}{montar && <p className="suave">{montar}.</p>}{item.nota && <p className="oro">{item.nota}</p>}</section>
        <section className="pila junta"><h2>Cómo hacerlo</h2><p>{ej.preparacion}</p><ol className="pila junta numerada">{ej.claves.map((c) => <li key={c}>{c}</li>)}</ol><p><b>Error habitual.</b> {ej.error}</p>
          <p className="suave">Trabaja {ej.primarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}{ej.secundarios.length > 0 && `. Ayudan ${ej.secundarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}`}.</p></section>
        <button type="button" className="boton lleno" onClick={terminar}>Terminar entreno</button>
      </div></section>
      {tec && item.tecnica && <Dialogo titulo={TECNICAS[item.tecnica.tipo].nombre} cerrar={() => void cierraTec(0)}><p>{TECNICAS[item.tecnica.tipo].como} <b>{item.tecnica.detalle ?? TECNICAS[item.tecnica.tipo].detalle}.</b></p>
        <Ajuste nombre="Repeticiones de más" v={tec.n} max={60} alCambiar={(n) => ponTec({ ...tec, n })} /><button type="button" className="boton principal lleno" disabled={!tec.n} onClick={() => void cierraTec(tec.n)}>{tec.n ? `Guardar ${tec.n} más` : 'Pon cuántas has sacado'}</button><button type="button" className="boton lleno" onClick={() => void cierraTec(0)}>Hoy no la hago</button></Dialogo>}
      {duda && <Dialogo titulo={`¿Seguro que son ${num(v.kg ?? 0, 2)}\u00a0kg?`} cerrar={() => ponDuda(null)}><p>{duda.length ? duda[0] === duda[1] ? `En ${ej.nombre} vienes haciendo ${num(duda[0], 2)} kg.` : `En ${ej.nombre} te mueves entre ${num(duda[0], 2)} y ${num(duda[1], 2)} kg.` : `Es tu primera vez en ${ej.nombre}.`} Todavía no se ha guardado.</p>
        <button type="button" className="boton principal lleno" onClick={() => { ponDuda(null); setTimeout(() => kilos.current?.querySelector('input')?.focus(), 60) }}>Corregir el peso</button><button type="button" className="boton lleno" onClick={() => { ponDuda(null); void guardar(true) }}>Sí, guardar {num(v.kg ?? 0, 2)} kg</button></Dialogo>}
      {borrar && <Dialogo titulo={`Borrar la serie de ${num(borrar.kg, 2)}\u00a0×\u00a0${borrar.reps}`} cerrar={() => ponBorrar(null)}><p>Deja de contar en tu progreso y en tus marcas.</p><button type="button" className="boton lleno peligro" onClick={() => quitar(borrar)}>Borrar serie</button></Dialogo>}
    </main>
  )
}
