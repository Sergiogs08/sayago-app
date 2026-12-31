import {tecnica} from '../dominio/inteligencia.ts'
import { Cartelon } from '../ui/Cartelon.tsx'
import { Objeto } from '../ui/Objeto.tsx'
import {lecturaSerie} from './lecturaSerie.ts'
import {Maquina} from './Maquina.tsx'
import { Guia } from '../ui/Guia.tsx'
import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import { Link, useLocation } from 'wouter'
import { diaCon } from '../dominio/deporte/agenda.ts'
import { adelanta, adelantados, adelanto, cargaDe, entrenada, kilosDe, marcasDe, mejorMarca, minutosDe, pesoRaro, propuesta, series, sesionDeTurno, superaMarca, textoSerie, ultimaVez, valoresSerie } from '../dominio/analisis.ts'
import { itemEn, notaNoCuadra, objetivoFacil, objetivoSerie, papel, resumenFacil, resumenItem, rutinaEn, rutinaSemana, semanaBloque, seriesDe, TECNICAS, type Donde, type ItemSemana } from '../dominio/bloque.ts'
import { Semanas, tituloSemana } from '../ui/Bloque.tsx'
import { Mas, useDetalle } from '../ui/vista.tsx'
import { explica } from '../dominio/carga.ts'
import { parcial } from '../dominio/seguimiento.ts'
import { enPausa } from '../dominio/pausas.ts'
import { DIAS, diaSemana, hace, hoy, num, sumar } from '../dominio/fechas.ts'
import type { Ejercicio, Rutina, Serie, Sesion } from '../dominio/tipos.ts'
import { MUSCULOS } from '../dominio/tipos.ts'
import { Hueco, poseMusculo, type Oro } from '../escena/Escena.tsx'
import { motor } from '../escena/motor.ts'
import { oroDe } from '../escena/oro.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { sonar } from '../ui/sonido.ts'
import { Cifra, Mando, Regla, type Campo } from '../ui/Dial.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Ajuste, Cuenta, Dialogo, Lamina, Segmento } from '../ui/piezas.tsx'
import { BotonVideo } from '../ui/Video.tsx'
import { aproxima, frio } from '../dominio/aproximacion.ts'
import { EcoSerie } from '../estudio/Eco.tsx'
import { correccionViva } from '../dominio/tecnica.ts'
import { BotonPedido, Pedidos } from '../ui/Pedidos.tsx'
import { pedidos } from '../dominio/envios.ts'
import { tieneDemo } from '../maniqui/indice.ts'
import { rutaFoto } from '../ui/FotoEj.tsx'
import { useDespierta } from '../ui/despierta.ts'
import { Cambio, Comparado, guardaCambio, leeCambios, olvidaCambios } from './Cambio.tsx'
import { Tecnica } from './Tecnica.tsx'
import { Cartel } from '../ui/Cartel.tsx'
import { Toma } from '../ui/Toma.tsx'
import { deDia, elige } from '../dominio/portada.ts'
import { editarSesion, empezar, guardarDia, enCurso, ponerSerie } from './acciones.ts'
import { descanso, useDescanso } from './descanso.ts'
import { patronDe, resume, type Repe } from '../dominio/repes.ts'
import { Barras } from '../camara/Barras.tsx'
import { alCerrar } from '../arena/cierre.ts'
import { AlCerrar, premiosDe } from '../progreso/Cierre.tsx'
import { EnCarrera } from '../progreso/Fantasma.tsx'
import type { Premio } from '../progreso/Gloria.tsx'
import { avanza } from '../progreso/calculo.ts'
import { desliza } from '../ui/movimiento.ts'
import { FILAS_RIR, filaRir, pideRir } from '../dominio/numero.ts'
import { Termino } from '../ui/Termino.tsx'

/** «El sábado», «Mañana» o «Hoy», y en qué semana del bloque está */
const cuandoToca = (f: string | undefined, id: string, r: Rutina) => { const n = f ? Math.round((Date.parse(f) - Date.parse(hoy())) / 864e5) : null, d = r.dias.find((q) => q.id === id)?.dia; return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n ? `El ${DIAS[diaSemana(f!) - 1]!.toLowerCase()}` : d ? `Los ${DIAS[d - 1]!.toLowerCase().replace(/(sábado|domingo)$/, '$1s')}` : 'Sin día fijo' }

export function Entreno() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), entera = x.rutina?.contenido, aqui = entera ? semanaBloque(entera, hoy()) : null, [k, ponK] = useState(aqui?.k ?? 0), r = entera && rutinaSemana(entera, k), abierta = enCurso(x), otra = !!aqui && k !== aqui.k
  const { pref } = useMarco(), { sencilla } = useDetalle(), hechaHoy = x.sesiones.findLast((s) => s.fecha === hoy() && entrenada(s))?.diaId, turno = entera ? sesionDeTurno(entera, hoy(), abierta?.diaId, hechaHoy, adelantados(x)) : null, [elegida, elige_] = useState<string | null>(null)
  if (!r || !entera) return <Lamina titulo="Entreno" alto={40} toma={elige(['gimnasio'], { fecha: hoy(), persona: x.id })} portada={<header><h1>Sin rutina todavía</h1><p className="suave">Aparecerá aquí en cuanto tu preparador la apruebe. Llega el primer día sabiendo hacer los ejercicios.</p></header>}><Tecnica /></Lamina>
  const ab = elegida ?? turno?.id ?? null, ver = r.dias.find((q) => q.id === ab) ?? r.dias[0], esTurno = !elegida || elegida === turno?.id, esHoy = esTurno && turno?.cuando === 'hoy'
  // cuánto pesar, ya antes de empezar: según su última vez y solo con la sesión de hoy por hacer
  const consejo = (i: ItemSemana) => { const e = d.ejercicios.get(i.ejercicioId); return !sencilla && esHoy && !otra && e && !aqui?.despues && !enPausa(x, hoy()) ? propuesta(i, e, ultimaVez(x.sesiones.filter((s) => s.fin && s.fecha < hoy()), e.id), 0, { descarga: !!aqui?.descarga }).texto : '' }
  const foto = (q: typeof r.dias[number]) => { const n = q.dia ? ((q.dia - (new Date(hoy() + 'T12:00').getDay() || 7) + 7) % 7) : 0; return deDia(entera, entera.dias.find((z) => z.id === q.id) ?? q, d.ejercicios, { fecha: sumar(hoy(), n), persona: x.id, gusto: pref.fotos }).foto }
  const iniciar = async (id: string) => { const n = abierta?.id ?? await empezar(d, x, r.dias.find((q) => q.id === id)!); if (n) ir('/entreno/' + n) }
  const cambia = (id: string) => { elige_(id); document.querySelector('.cuerpo-hoja')?.scrollTo({ top: 0, behavior: desliza() }) }, total = ver?.items.reduce((a, i) => a + i.series, 0) ?? 0, resto = r.dias.filter((q) => q.id !== ver?.id), pide = pedidos(x, d.charla(x.id), hoy()).filter((p) => !p.enviado && !p.toma).length
  return (
    <Lamina titulo="Entreno" alto={abierta ? 34 : 38} toma={foto(ver ?? r.dias[0]!)} portada={<>
        <header><Cartelon tope={118} t={abierta && esTurno ? abierta.nombre : ver?.nombre ?? 'Entreno'} />
          {ver && <p className="linea-datos num"><span><b>{ver.items.length}</b> {ver.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><span><b>{total}</b> series</span>{total > 0 && <span><b>{minutosDe(ver.items)}</b> minutos</span>}</p>}
          <p className="suave">{[abierta && esTurno ? 'A medias' : otra ? `Como será en la semana ${k + 1}` : ver && cuandoToca(esTurno ? turno?.fecha : undefined, ver.id, r), aqui && !otra ? tituloSemana(entera, k) : !aqui ? r.nombre : ''].filter(Boolean).join('. ')}.</p></header>
        {abierta ? <Link href={'/entreno/' + abierta.id} className="boton principal brasa lleno" data-son="abre">Seguir con {abierta.nombre}</Link>
          : !otra && ver && ver.items.length > 0 && <button type="button" className={'boton lleno' + (esHoy ? ' principal brasa' : '')} data-son="abre" onClick={() => void iniciar(ver.id)}>{esHoy ? `Empezar ${ver.nombre}` : `Hacer hoy ${ver.nombre}`}</button>}</>}>
      <div className="pila ancha">
        {ver && <section className="pila junta" aria-label={ver.nombre}>
          {(aqui?.nota ?? r.notas) && !otra && <p>{aqui?.nota ?? r.notas}</p>}
          <ol className="pila junta">{ver.items.map((i) => { const ej = d.ejercicios.get(i.ejercicioId); return <li key={i.id} className="fila entre">{ej && <BotonVideo ej={ej} foto />}<span className="crece"><b>{ej?.nombre}</b><br /><span className="suave num chica">{sencilla ? resumenFacil(i) : resumenItem(i)}{i.tecnica && <span className="oro">, {TECNICAS[i.tecnica.tipo].nombre.toLowerCase()}</span>}</span>{consejo(i) && <><br /><span className="chica">{consejo(i)}</span></>}</span>{i.video && !otra && <BotonPedido item={i} redondo />}</li> })}</ol>
          <Link href="/cuerpo" className="enlace">Ver en 3D los músculos de tu semana</Link></section>}
        {resto.length > 0 && <section className="pila junta con-objeto"><Objeto n="barra" /><h2>Los otros días</h2><ul className="lista">{resto.map((q) => (
          <li key={q.id}><button type="button" className="fila-boton" onClick={() => cambia(q.id)}><Toma foto={foto(q)} oculta medidas="64px" clase="toma-mini" /><span className="crece"><b>{q.nombre}</b><span className="suave chica" style={{ display: 'block' }}>{q.dia ? DIAS[q.dia - 1] : 'Día libre'}, {q.items.length} {q.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span></span>{q.id === turno?.id && turno.cuando === 'hoy' ? <span className="pastilla oro">Hoy</span> : <Trazo n="delante" />}</button></li>))}</ul></section>}
        {aqui && <Mas t="Las semanas del bloque" q={`Vas por la ${aqui.k + 1} de ${aqui.n}`}><Semanas r={entera} k={k} pon={ponK} hoy={aqui} />{r.notas && aqui.nota && <p className="suave">{r.notas}</p>}</Mas>}
        {pide > 0 && <Mas siempre t="Vídeos que te pide" q={`${pide} por mandar esta semana`}><Pedidos /></Mas>}
        <Mas siempre t="Todos los ejercicios en 3D" q="Busca cualquiera y mira cómo se hace"><Tecnica /></Mas>
      </div>
    </Lamina>
  )
}

/** Si el plan de esa sesión ya no está, los ejercicios salen de lo que se registró */
const deLoHecho = (s: Sesion): ItemSemana[] => [...new Set(series(s).map((q) => q.itemId))].map((id) => { const qs = series(s).filter((q) => q.itemId === id), rs = qs.map((q) => q.reps); return itemEn({ id, ejercicioId: qs[0]!.ejercicioId, series: qs.length, repMin: Math.min(...rs), repMax: Math.max(...rs), rir: Math.min(6, qs[0]!.rir ?? 1), descanso: 120 }) })
/** Lo que tocaba ese día, con la variante que se eligió */
const pautaDeSesion = (plan: Rutina, s: Sesion): ItemSemana[] | undefined => { const dia = rutinaEn(plan, s.fecha).dias.find((q) => q.id === s.diaId), v = s.variante ? plan.dias.find((q) => q.id === s.diaId)?.variantes?.find((q) => q.id === s.variante) : undefined; return dia && diaCon(dia, v, (semanaBloque(plan, s.fecha)?.k ?? 0) + 1).items as ItemSemana[] }
export function EnCurso({ id }: { id: string }) {
  const { d, x } = useSujeto(), [, ir] = useLocation(), { avisar, celebrar } = useMarco()
  const s = x.sesiones.find((q) => q.id === id), plan = x.planes.find((p) => p.id === s?.planId)?.contenido as Rutina | undefined
  const [cambios, ponCambios] = useState(() => leeCambios(id)), [cambia, ponCambia] = useState(false), /** los que hoy no se hacen porque molestan */ [saltados, ponSaltados] = useState<string[]>([])
  const pauta = useMemo(() => s ? (plan && pautaDeSesion(plan, s)) ?? deLoHecho(s) : [], [plan, s?.diaId, s?.fecha]) // eslint-disable-line
  // Si la máquina estaba ocupada, lo que se hace hoy en su lugar: lo elegido ahora o lo que ya dicen sus series
  const items = useMemo(() => pauta.map((i) => { const id = cambios[i.id] ?? (s && series(s).filter((q) => q.itemId === i.id).at(-1)?.ejercicioId); return id && id !== i.ejercicioId && d.ejercicios.has(id) ? { ...i, ejercicioId: id } : i }), [pauta, cambios, s, d.ejercicios])
  const hechas = (i: ItemSemana) => s ? series(s).filter((q) => q.itemId === i.id) : []
  const [n, ponN] = useState(() => { const h = items.findIndex((i) => '#' + i.id === location.hash); if (h >= 0) return h; const p = items.findIndex((i) => hechas(i).length < i.series); return p < 0 ? 0 : p })
  const item = items[n], ej = item && d.ejercicios.get(item.ejercicioId), [fin, ponFin] = useState(false)
  useDespierta(!!s && !s.fin)
  if (!s) return <Lamina titulo="Entreno"><h1>Este entreno no está en el dispositivo</h1><Link href="/entreno" className="enlace">Volver a la rutina</Link></Lamina>
  const terminar = async (c: { esfuerzo?: number; nota?: string; molestia?: boolean } = {}) => { descanso.parar(); const ps = premiosDe(x, d.ejercicios, s); if (await editarSesion(d, x, s, { fin: s.fin ?? Date.now(), ...(c.esfuerzo && { esfuerzo: c.esfuerzo }), ...(c.nota && { nota: c.nota }) })) { if (c.molestia && d.ampliado(x.id)) void guardarDia(d, x, s.fecha, { molestia: true }); olvidaCambios(s.id); const p = parcial(s); avisar(p ? p.hechas ? `Sesión parcial guardada, ${p.hechas} de ${p.previstas} series.` : 'Cerrada sin series: no cuenta como entreno.' : 'Entreno guardado.'); ir('/hoy'); if (ps.length) celebrar(ps) } }
  const oro = oroDe(items, d.ejercicios, (i) => Math.min(1, hechas(i).length / i.series))
  if (fin || !item || !ej) return <Final s={s} oro={oro} volver={() => ponFin(false)} terminar={terminar} />
  const propio = d.ejercicios.get(pauta[n]!.ejercicioId) ?? ej
  const cual = (sin = saltados) => { const falta = (i: ItemSemana) => !sin.includes(i.id) && hechas(i).length < i.series, p = items.findIndex((i, k) => k > n && falta(i)); return p >= 0 ? p : items.findIndex((i, k) => k !== n && falta(i)) }, siguiente = (sin = saltados) => { const q = cual(sin); if (q >= 0) ponN(q); else ponFin(true) }, despues = d.ejercicios.get(items[cual()]?.ejercicioId ?? '')?.nombre
  return <><Registro key={item.id + ej.id} enVezDe={propio.id !== ej.id ? propio.nombre : undefined} cambiar={() => ponCambia(true)} semana={plan ? semanaBloque(plan, s.fecha) : null} inicio={plan?.bloque?.inicio} oro={oro} item={item} ej={ej} hechas={hechas(item)} sesion={s} n={n} de={items.length} ir={ponN} terminar={() => ponFin(true)}
    siguiente={() => siguiente()} despues={despues} />
    {cambia && <Cambio ej={ej} propio={propio} hoy={new Set(items.map((i) => i.ejercicioId))} sesion={s} cerrar={() => ponCambia(false)} saltar={() => { const q = [...saltados, item.id]; ponSaltados(q); ponCambia(false); siguiente(q) }} elegir={(id) => { ponCambios(guardaCambio(s.id, item.id, id)); ponCambia(false); avisar(id === propio.id ? 'Vuelves al de tu rutina.' : `Hoy, ${d.ejercicios.get(id)?.nombre.toLowerCase()}.`) }} />}</>
}

/** El final: qué se ha hecho, dos preguntas y lo siguiente. Nada se cierra hasta pulsar «Terminar». */
function Final({ s, oro, volver, terminar }: { s: Sesion & { id: string }; oro: Oro; volver: () => void; terminar: (c?: { esfuerzo?: number; nota?: string; molestia?: boolean }) => Promise<void> }) {
  const { d, x } = useSujeto(), { pref } = useMarco(), { sencilla } = useDetalle(), [cartel, ponCartel] = useState(false), [esf, ponEsf] = useState(s.esfuerzo ?? 0), [duele, ponDuele] = useState<'no' | 'si' | ''>(''), [nota, ponNota] = useState(s.nota ?? ''), [va, ocupa] = useState(false), [escribe, ponEscribe] = useState(!!s.nota)
  const total = series(s).length, faltan = s.previstas - total, r = x.rutina?.contenido, ya = adelantados(x), dela = r && total ? adelanta(r, s.fecha, s.diaId, ya) : null, [vale, ponVale] = useState<'si' | 'no' | ''>(''), sig = r ? sesionDeTurno(r, hoy(), undefined, s.diaId, vale === 'si' && dela ? new Set([...ya, dela]) : ya) : null, nom = sig && r!.dias.find((q) => q.id === sig.id)?.nombre
  const marcas = marcasDe(s, x, d.ejercicios), sem = useMemo(() => alCerrar(x, d.ejercicios, s, hoy())?.semana ?? null, [x, s, d.ejercicios]) // rehace toda la Arena: una vez, no por cada letra de la nota
  // si la app se cierra a mitad de contestar, al volver sigue contestado
  const medias = useRef(false), clave = 'final:' + s.id
  useEffect(() => { let vivo = true; void d.borradorRevision(clave).then((t) => { if (vivo && t) { const q = JSON.parse(t) as { esf: number; duele: '' | 'no' | 'si'; nota: string }; ponEsf(q.esf); ponDuele(q.duele); ponNota(q.nota); if (q.nota) ponEscribe(true) } }).catch(() => {}).finally(() => { medias.current = true }); return () => { vivo = false } }, [clave]) // eslint-disable-line
  useEffect(() => { if (medias.current && (esf || duele || nota)) void d.borradorRevision(clave, JSON.stringify({ esf, duele, nota })).catch(() => {}) }, [esf, duele, nota]) // eslint-disable-line
  const cierra = () => { ocupa(true); void d.borradorRevision(clave, null).catch(() => {}); if (dela && vale) { const q = adelanto(x.id, dela, vale === 'si'); void d.guardar('cumplida', q.id, x.id, q.datos) } void terminar({ ...(esf && { esfuerzo: esf }), ...(nota.trim() && { nota: nota.trim() }), molestia: duele === 'si' }).finally(() => ocupa(false)) }
  return (
    <Lamina titulo="Terminar entreno" ancho={520} alto={faltan <= 0 ? 60 : 38} toma={elige(faltan <= 0 ? ['logro'] : ['hecho'], { fecha: s.fecha, persona: x.id, gusto: pref.fotos, hueco: faltan <= 0 ? series(s).length : s.previstas })} portada={<><header className={faltan <= 0 ? 'fin-cab' : undefined}>{faltan <= 0 && <p>Completo</p>}<h1 className={faltan <= 0 ? s.nombre.length > 15 ? 'larga' : undefined : 'medio'}>{faltan <= 0 ? s.nombre : faltan === 1 ? 'Te falta 1 serie' : `Te faltan ${faltan} series`}</h1>{faltan > 0 && <p className="suave">{total ? 'Si hoy lo dejas aquí, no hace falta que las recuperes otro día.' : 'Sin ninguna serie no cuenta como entreno. Podrás empezarlo otra vez cuando quieras.'}</p>}</header><Balance s={s} />
        {total > 0 && <div className="fin-datos">{marcas.length > 0 && <ul className="fin-marcas" aria-label={marcas.length === 1 ? 'Marca nueva' : 'Marcas nuevas'}>{marcas.slice(0, 3).map((z) => <li key={z.id}><b>{d.ejercicios.get(z.ejercicioId)?.nombre ?? 'Ejercicio'}</b><span className="num">{textoSerie(z, d.ejercicios.get(z.ejercicioId))}</span></li>)}</ul>}
          {sem && sem.de > 0 && <div className="avance-dia"><i aria-hidden="true">{Array.from({ length: sem.de }, (_, i) => <b key={i} className={i < sem.hechos ? 'si' : ''} style={{ ['--i' as string]: i }} />)}</i><span className="num">{sem.hechos >= sem.de ? 'Semana cumplida' : `${sem.hechos} de ${sem.de} entrenos esta semana`}{nom && sig?.fecha && `. Siguiente, ${nom}, ${cuandoToca(sig.fecha, sig.id, r!).toLowerCase()}`}</span></div>}</div>}</>}
      pie={<div className="fila"><button type="button" className="boton chico" onClick={volver}>Volver</button><button type="button" className="boton principal chico crece" disabled={va} onClick={cierra}>Terminar</button></div>}>
      <div className="pila ancha">
        <section className="pila junta"><div className="fila entre"><h2>¿Cuánto te ha costado?</h2><span className="suave chica">{esf ? esf >= 10 ? 'Al máximo' : esf >= 8 ? 'Duro' : esf >= 5 ? 'Normal' : 'Suave' : 'Opcional'}</span></div>
          <div className="esfuerzo" role="group" aria-label="Esfuerzo, de 1 a 10">{Array.from({ length: 10 }, (_, i) => <button key={i} type="button" aria-pressed={esf === i + 1} className={'boton' + (esf === i + 1 ? ' principal' : '')} onClick={() => ponEsf(esf === i + 1 ? 0 : i + 1)}>{i + 1}</button>)}</div></section>
        {dela && <section className="pila junta"><h2>¿Es la {cuandoToca(dela, s.diaId, r!).replace(/^El /, 'del ').replace(/^Mañana/, 'de mañana')}, adelantada?</h2><Segmento nombre="Es la sesión de otro día, adelantada" v={vale as 'si'} op={[['si', 'Sí, cuenta por esa'], ['no', 'Es una de más']]} alCambiar={ponVale} /><p className="suave chica">{vale === 'si' ? 'Ese día te quedará libre. La dieta no cambia sola: si dudas, pregunta a tu preparador.' : vale === 'no' ? 'Ese día te la volverá a pedir.' : 'Si no contestas, ese día te la volverá a pedir.'}</p></section>}
        <section className="pila junta"><h2>¿Alguna molestia?</h2><Segmento nombre="Alguna molestia" v={duele as 'no'} op={[['no', 'No'], ['si', 'Sí']]} alCambiar={ponDuele} />
          {!(duele === 'si' || escribe) ? <button type="button" className="enlace" onClick={() => ponEscribe(true)}>Añadir una nota</button> : <label className="campo"><span>{duele === 'si' ? 'Dónde y en qué ejercicio' : 'Algo que tu preparador deba saber'}</span><textarea maxLength={1000} rows={2} value={nota} onChange={(e) => ponNota(e.target.value)} /></label>}{duele === 'si' && <p className="suave chica">Tu preparador lo verá. Si es fuerte o no se va, consulta a un profesional sanitario.</p>}</section>
        {sencilla ? <Mas t="Cómo te ha ido" q="Frente a la última vez y lo que ganas en Arena"><Comparado s={s} /><AlCerrar s={s} /></Mas> : <><Comparado s={s} /><AlCerrar s={s} /></>}
        {total > 0 && <button type="button" className="boton lleno" onClick={() => ponCartel(true)}><Trazo n="compartir" />Compartir en una imagen</button>}
      </div>
      {cartel && <Cartel e={{ nombre: s.nombre, fecha: s.fecha, series: total, kilos: Math.round(kilosDe(series(s), d.ejercicios)), marcas: marcas.map((z) => ({ nombre: d.ejercicios.get(z.ejercicioId)?.nombre ?? 'Ejercicio', serie: textoSerie(z, d.ejercicios.get(z.ejercicioId)) })), oro }} cerrar={() => ponCartel(false)} />}
    </Lamina>
  )
}
/** Lo que se ha movido hoy, contando hacia arriba mientras la estatua da una vuelta */
function Balance({ s }: { s: Parameters<typeof ponerSerie>[2] }) {
  const { d, x } = useSujeto(), q = series(s), kg = kilosDe(q, d.ejercicios), marcas = marcasDe(s, x, d.ejercicios).length, min = Math.round(((s.fin ?? Date.now()) - s.inicio) / 60000)
  useEffect(() => { sonar('final'); motor.gira(360); const h = [500, 1900].map((t, i) => setTimeout(() => motor.destello(!i), t)); return () => h.forEach(clearTimeout) }, [])
  return <dl className="resumen"><div><dt>Series</dt><dd><Cuenta v={q.length} /></dd></div>{min > 0 && min < 300 && <div><dt>Minutos</dt><dd><Cuenta v={min} /></dd></div>}<div><dt>Kilos movidos</dt><dd><Cuenta v={Math.round(kg)} /></dd></div>{marcas > 0 && <div><dt>{marcas === 1 ? 'Marca nueva' : 'Marcas nuevas'}</dt><dd className="oro"><Cuenta v={marcas} /></dd></div>}</dl>
}

type Valores = Record<Campo, number | null>
const texto = (s: Valores & { seg?: number; rpe?: number }, ej: Ejercicio) => `${textoSerie({ kg: s.kg ?? 0, reps: s.reps ?? 0, ...(s.seg && { seg: s.seg }) }, ej)}${s.rpe !== undefined ? `, RPE ${num(s.rpe)}` : s.rir !== null ? `, RIR ${s.rir}` : ''}`

const Gloria = lazy(() => import('../progreso/Gloria.tsx').then((m) => ({ default: m.Gloria }))), Vivo = lazy(() => import('../maniqui/Vivo.tsx')), Camara = lazy(() => import('../camara/Camara.tsx'))
/** Cada serie llega rellena con la de la última vez. Nada se guarda hasta pulsar el botón. */
function Registro({ enVezDe, cambiar, semana, inicio, oro, item, ej, hechas, sesion, n, de, ir, terminar, siguiente, despues }: { /** el ejercicio que viene; sin él, se acaba */ despues: string | undefined; /** el de la rutina, si hoy se hace otro */ enVezDe?: string; cambiar: () => void; semana: Donde | null; inicio?: string; oro: Oro; item: ItemSemana; ej: Ejercicio; hechas: Serie[]; sesion: Parameters<typeof ponerSerie>[2]; n: number; de: number; ir: (n: number) => void; terminar: () => void; siguiente: () => void }) {
  const { d, x } = useSujeto(), des = useDescanso(sesion.id), { avisar } = useMarco(), { sencilla } = useDetalle()
  // Al acabar un ejercicio se pasa solo al siguiente, pero cualquier toque lo para: quien va a deshacer, editar o elegir otro manda
  const espera_ = useRef(0), quieto = () => clearTimeout(espera_.current), luego = (f: () => void, ms: number) => { quieto(); espera_.current = window.setTimeout(f, ms) }, alSiguiente = useRef(siguiente); alSiguiente.current = siguiente
  useEffect(() => quieto, []) // eslint-disable-line
  const [otra, ponOtra] = useState(false), /** la fila de RIR elegida a mano; si no, la de la pauta */ [fila, ponFila] = useState<keyof typeof FILAS_RIR | null>(null)
  const previa = useMemo(() => ultimaVez(x.sesiones, ej.id, sesion.id), [x.sesiones, ej.id, sesion.id])
  const carga = useMemo(() => cargaDe(x, ej), [x.dias, ej]), mejor = useMemo(() => mejorMarca(x.sesiones, ej.id, carga), [x.sesiones, ej.id, carga]) // eslint-disable-line
  const k = hechas.length, [edita, ponEdita] = useState<Serie | null>(null), [luce, ponLuce] = useState(false), [duda, ponDuda] = useState<[number, number] | [] | null>(null), [borrar, ponBorrar] = useState<Serie | null>(null), kilos = useRef<HTMLDivElement>(null)
  const primera = useMemo(() => inicio ? series(x.sesiones.find((q) => q.fecha >= inicio && q.id !== sesion.id && series(q).some((z) => z.itemId === item.id)) ?? sesion).find((z) => z.itemId === item.id)?.kg : undefined, [x.sesiones, inicio, item.id, sesion])
  const va = edita ? hechas.findIndex((h) => h.id === edita.id) : k, pide = seriesDe(item)[Math.min(va, item.series - 1)]!, /** se pide y se apunta en RPE */ enRpe = !!pide.rpe, /** va por segundos aguantados */ enSeg = !!pide.seg, prop = enRpe || enSeg || item.tecnico ? { kg: null, texto: '' } : propuesta(item, ej, previa, va, { descarga: semana?.descarga, kgInicio: primera }), [tec, ponTec] = useState<{ s: Serie; n: number } | null>(null)
  const ref = previa?.series[Math.min(edita ? hechas.findIndex((h) => h.id === edita.id) : k, previa.series.length - 1)]
  const [v, pon] = useState<Valores>(() => ({...valoresSerie(item, previa, k, hechas.filter((h) => h.ejercicioId === ej.id)),rir:null})), ocupado = useRef(false)
  useEffect(() => { ponFila(null); ponOtra(false); pon(edita ? { kg: edita.kg, reps: edita.seg ?? edita.reps, rir: edita.rpe ?? edita.rir } : {...valoresSerie(item, previa, k, hechas.filter((h) => h.ejercicioId === ej.id)),rir:null}) }, [k, edita]) // eslint-disable-line
  useEffect(() => { if (!luce) return; const h = setTimeout(() => ponLuce(false), 1400); return () => clearTimeout(h) }, [luce])
  // El plató con el ejercicio de verdad. Si el móvil no puede con él, o no hay red la primera vez, se queda la estatua
  const [vivo, ponVivo] = useState<'' | 'si' | 'no'>(() => tieneDemo(ej.id) ? '' : 'no'), [sinFoto, ponSinFoto] = useState(false), [golpe, ponGolpe] = useState(0)
  // La cámara propone las repeticiones; se guardan con la serie solo si no se han cambiado a mano
  const patron = patronDe(ej.id), [cam, ponCam] = useState(false), medida = useRef<{ g: number[]; s: number[] } | null>(null), espera = patron ? Math.abs(patron[2] - patron[1]) : 90
  const contadas = (rs: Repe[]) => { const r = resume(ej.id, rs); ponCam(false); if (!r) return; const xs = rs.slice(-r.n); medida.current = { g: xs.map((q) => Math.round(q.g)), s: xs.map((q) => Math.round(q.sube * 10) / 10) }; pon((a) => ({ ...a, reps: r.n })); avisar(`${r.n} ${r.n === 1 ? 'repetición apuntada' : 'repeticiones apuntadas'}. Revisa el peso y guarda.`) }
  const [gloria, ponGloria] = useState<Premio[] | null>(null), pasa = useRef(false)
  const PASO = { kg: ej.salto || 1, reps: 1, rir: 1 }, MAX = { kg: 1000, reps: enSeg ? 3600 : 99, rir: 10 }
  const mover = (c: Campo, q: number) => { sonar('rueda'); pon((a) => ({ ...a, [c]: Math.max(0, Math.min(MAX[c], Math.round(((a[c] ?? 0) + q * PASO[c]) * 100) / 100)) })) }
  const [consejo,orientar]=useState('')
  const dudaRir = useRef<number | null>(null) // el margen elegido, mientras se confirma un peso raro
  const guardar = async (rir: number | null = v.rir, seguro = false) => {
    if (!v.reps || ocupado.current) return
    if (v.kg === null && !corporal) { avisar('Pon primero los kilos.'); kilos.current?.querySelector('input')?.focus(); return } // un cero por descuido estropearía su progreso
    if (!seguro) { const q = pesoRaro(x.sesiones.map((s) => edita && s.id === sesion.id ? { ...s, series: { ...s.series, [edita.id]: { ...edita, borrada: true } } } : s), ej.id, v.kg ?? 0, ej.salto); if (q) { dudaRir.current = rir; return ponDuda(q) } }
    ocupado.current = true; setTimeout(() => { ocupado.current = false }, 600) // un doble toque no guarda dos series
    const s: Serie = { id: edita?.id ?? crypto.randomUUID(), ejercicioId: ej.id, itemId: item.id, orden: edita?.orden ?? (hechas.at(-1)?.orden ?? -1) + 1, kg: v.kg ?? 0, reps: enSeg ? 1 : v.reps, rir: enRpe ? null : rir, ...(enRpe && rir !== null && { rpe: rir }), ...(enSeg && { seg: v.reps }), ...(item.tecnico && { tec: true as const }), at: Date.now(), ...(edita?.extra && { extra: edita.extra }), ...(edita ? edita.cam && edita.reps === v.reps && { cam: edita.cam } : medida.current?.g.length === v.reps && { cam: medida.current }) }, marca = superaMarca(x.sesiones, s, carga), sube = edita || s.tec || s.seg ? null : avanza(x, sesion, s, ej, hoy())
    if (!(await ponerSerie(d, x, sesion, s))) return
    if (!edita) medida.current = null
    const lectura=edita||enRpe||enSeg||item.tecnico?'':lecturaSerie(s,pide,previa?.series[k],k+1>=item.series,!!semana?.descarga)
    const siguientePauta=seriesDe(item)[k+1]
    orientar(edita?'':lectura+(siguientePauta?' Siguiente: '+(sencilla?objetivoFacil(item,k+1):objetivoSerie(item,k+1)):'')+(tecnica(s.cam)?' Cámara, '+tecnica(s.cam):''))
    if(!edita&&!marca&&!sube&&lectura&&k+1<item.series&&s.rir!==null&&!pide.amrap&&(s.rir<pide.rir||s.reps<pide.repMin))avisar(lectura)
    if (sube) ponGloria([{ tipo: 'avance', a: sube }]); else if (marca) { sonar('serie', k); setTimeout(() => sonar('record'), 180) } else if (edita) sonar('marca'); else sonar(k + 1 === item.series ? 'ejercicio' : 'serie', k)
    if (!edita) { motor.destello(true); ponGolpe((q) => q + 1) }
    if (marca && !sube) avisar(marca.tipo === 'peso' ? `Tu mayor peso en ${ej.nombre}: ${num(s.kg, 2)} kg. Antes, ${num(marca.antes.kg, 2)} kg.` : `Nueva mejor marca en ${ej.nombre}: ${textoSerie(s, ej)}. Antes, ${textoSerie(marca.antes, ej)}.`)
    if (edita) { ponEdita(null); return }
    ponLuce(true)
    if (item.tecnica && k + 1 === item.series) return luego(() => ponTec({ s, n: s.extra ?? 0 }), 900) // la técnica va pegada a la última serie: el descanso empieza después
    descanso.iniciar(item.descanso, sesion.id)
    if (k + 1 === item.series) { if (sube) pasa.current = true; else { luego(() => alSiguiente.current(), 1200); if (!marca) avisar(`${ej.nombre}, hecho.`, { texto: 'Deshacer la última', hacer: () => { ir(n); deshacer(s) } }) } } // con un ascenso delante, se cambia de ejercicio al cerrarlo
  }
  const cierraTec = async (n: number) => { const q = tec; if (!q) return; if (n && !(await ponerSerie(d, x, sesion, { ...q.s, extra: n, at: Date.now() }))) return; ponTec(null); descanso.iniciar(item.descanso, sesion.id); siguiente() }
  const quitar = (q: Serie) => { void ponerSerie(d, x, sesion, { ...q, borrada: true, at: Date.now() }).then((ok) => { if (!ok) return; orientar(''); avisar('Serie borrada.', { texto: 'Recuperar', hacer: () => void ponerSerie(d, x, sesion, { ...q, at: Date.now() }) }) }); ponBorrar(null); ponEdita(null) }
  const deshacer = (q: Serie) => { quieto(); ponLuce(false); descanso.parar(); quitar(q) }
  const editar = (q: Serie, e?: { currentTarget: Element }) => { ponEdita(q); e?.currentTarget.closest('.marcha')?.scrollTo({ top: 0, behavior: desliza() }) }, ultima = hechas.at(-1)
  const sube = !edita && !des && prop.kg !== null && ref && (carga.ayuda ? prop.kg < ref.kg : prop.kg > ref.kg) && v.kg !== prop.kg
  // Antes de la primera serie de cada zona, los escalones hasta el peso de trabajo. No cuentan como series: se apuntan solo aquí
  const llaveA = `sayago-aprox:${sesion.id}:${item.id}`, [ap, ponAp] = useState(() => { try { return Number(localStorage.getItem(llaveA)) || 0 } catch { return 0 } })
  const escala = !k && !edita && !des && ap < 9 && frio(ej, series(sesion).flatMap((z) => d.ejercicios.get(z.ejercicioId) ?? [])) ? aproxima(ej, v.kg, pide.repMin) : [], calienta = escala[ap]
  const paso = (q: number) => { ponAp(q); try { localStorage.setItem(llaveA, String(q)) } catch { /* sin sitio: solo se pierde la marca */ } sonar(q >= escala.length ? 'ejercicio' : 'marca') }
  const montar = v.kg ? explica(ej, v.kg) : '', corporal = ej.equipo === 'peso corporal'
  const acabado = !edita && !otra && !tec && k >= item.series, filaDe = fila ?? filaRir(pide), filas = Array.from({ length: Math.max(item.series, acabado ? k : k + 1) }, (_, i) => i), largo = ej.nombre.length
  const reloj = des && `${Math.floor(des.queda / 60)}:${String(des.queda % 60).padStart(2, '0')}`
  return (
    <main className={'marcha' + (luce ? ' guardada' : '') + (calienta ? ' calienta' : '')} data-n={n} aria-label={ej.nombre} onPointerDownCapture={quieto} onKeyDownCapture={quieto}>
      <div className="vista">
        <section className={'portada' + (vivo === 'si' ? ' con-vivo' : '')}>{vivo !== 'no' && !cam && <Suspense fallback={null}><Vivo ej={ej} kg={calienta?.kg ?? v.kg} hecho={Math.min(1, k / item.series)} golpe={golpe} listo={() => ponVivo('si')} falla={() => ponVivo('no')} /></Suspense>}{!vivo && !sinFoto && !cam ? <img className="espera-vivo" src={rutaFoto(ej.id)} alt="" onError={() => ponSinFoto(true)} /> : vivo !== 'si' && <Hueco pose={{ ...poseMusculo(ej.primarios[0]!), oro, foco: ej.primarios[0]!, fuerza: 0.3 }} etiqueta={`${MUSCULOS[ej.primarios[0]!].nombre}: se enciende con cada serie`} />}</section>
        <div className="sobre-escena"><Link href="/entreno" className="boton redondo" aria-label="Volver a la rutina"><Trazo n="atras" /></Link><button type="button" className="boton redondo cambia" aria-label={`Cambiar ${ej.nombre} por otro`} onClick={cambiar}><Trazo n="cambio" /></button>
          <span className="fila" style={{ gap: 6 }}><button type="button" className="boton redondo" aria-label="Ejercicio anterior" disabled={!n} onClick={() => ir(n - 1)}><Trazo n="arriba" /></button><span className="pastilla">{n + 1} de {de}</span><button type="button" className="boton redondo" aria-label="Ejercicio siguiente" disabled={n + 1 >= de} onClick={() => ir(n + 1)}><Trazo n="abajo" /></button></span>
          <span className="dos-botones"><BotonVideo ej={ej} icono kg={v.kg} usar={(kg) => pon((a) => ({ ...a, kg }))} />{(item.video || correccionViva(x, ej.id)) && <BotonPedido item={item} redondo sesionId={sesion.id} serie={ultima && { kg: ultima.kg, reps: ultima.reps, rir: ultima.rir }} detalle={ultima ? `Serie ${k}: ${textoSerie(ultima, ej)}${ultima.rir !== null ? `, RIR ${ultima.rir}` : ''}` : undefined} />}</span></div>
        <EcoSerie ejercicioId={ej.id} n={Math.min(k + 1, item.series)} total={item.series} sesionId={sesion.id} serie={ultima && { kg: ultima.kg, reps: ultima.reps, rir: ultima.rir }} />
        {des && !luce && !edita ? <div className="descanso" style={{ ['--k' as string]: des.k }}><div role="timer" aria-label="Descanso"><b>{reloj}</b></div><p>{k < item.series ? <>Prepara la serie {k + 1}{v.kg ? <>: <b>{num(v.kg, 2)} kg</b></> : null}</> : 'Todas hechas'}</p>{montar && k < item.series && <p className="monta">{montar}</p>}</div> : calienta ? <div className="aprox" role="group" aria-label="Series de aproximación"><p><b>Entra en calor</b></p>
          <ol>{escala.map((q, i) => <li key={i}><button type="button" aria-pressed={i < ap} aria-current={i === ap ? 'step' : undefined} aria-label={`Aproximación ${i + 1}: ${num(q.kg, 2)} kilos por ${q.reps}${i < ap ? ', hecha' : ''}`} onClick={() => paso(i < ap ? i : i + 1)}>{i < ap ? <Trazo n="bien" /> : null}<b className="num">{num(q.kg, 2)}</b><span className="num">× {q.reps}</span></button></li>)}</ol>
          <p className="monta"><span className="crece">{explica(ej, calienta.kg)}</span><button type="button" className="enlace" onClick={() => paso(9)}>Saltar</button></p><p className="monta meta-luego">Después, serie 1: <b>{sencilla ? objetivoFacil(item, 0).split(',')[0] : objetivoSerie(item, 0)}</b></p></div> : <p className="meta-serie">{!sencilla && papel(item, va) && <b>{papel(item, va)}</b>}<span>{va < item.series ? (sencilla ? objetivoFacil : objetivoSerie)(item, va) : acabado ? 'Ejercicio hecho' : `Objetivo cumplido, ${resumenItem(item)}`}</span>{item.tecnica && va === item.series - 1 && <b className="oro">{TECNICAS[item.tecnica.tipo].nombre}</b>}</p>}
        <section className="losa" aria-label="Registrar serie">
          <header className="cab"><h1 className={largo > 21 ? 'xl' : largo > 13 ? 'l' : ''}>{ej.nombre}</h1><div className="serie"><span>{edita ? `Corregir ${hechas.findIndex((h) => h.id === edita.id) + 1}` : k < item.series ? `Serie ${k + 1} de ${item.series}` : acabado ? `${k} de ${item.series}` : 'Serie extra'}</span><span className={'pasos' + (item.series > 4 ? ' m' : '')}>{Array.from({ length: item.series }, (_, i) => <i key={i} className={(i < k ? 'si' : '') + (i === (edita ? hechas.findIndex((h) => h.id === edita.id) : k) ? ' ya' : '')} />)}</span></div></header>
          <div className="kg" ref={kilos}><Mando nombre="Bajar kilos" mover={() => mover('kg', -1)} /><Cifra c="kg" nombre={corporal ? 'Lastre en kilos' : carga.ayuda ? 'Kilos de ayuda' : 'Kilos'} v={v.kg} unidad={corporal ? 'kg +' : 'kg'} alCambiar={(q) => pon({ ...v, kg: q })} /><Mando mas nombre="Subir kilos" mover={() => mover('kg', 1)} /></div>
          <Regla v={v.kg ?? 0} paso={PASO.kg} mover={(q) => mover('kg', q)} />
          <p className="antes">{des && !edita && ultima ? <>Guardada: {textoSerie(ultima, ej)} <button type="button" className="en-linea" onClick={() => deshacer(ultima)}>Deshacer</button> <button type="button" className="en-linea" onClick={() => editar(ultima)}>Editar</button></>
            : !ref && v.kg === null && !corporal ? <><b>Primera vez. Toca el recuadro y pon los kilos</b> con los que vas a probar.</> : !ref ? `Primera vez. Busca ${sencilla ? resumenFacil(item) : resumenItem(item)}` : sube ? <>Última vez {textoSerie(ref, ej)} <button type="button" className="en-linea" onClick={() => pon({ kg: prop.kg, reps: pide.repMin, rir: null })}>Probar {textoSerie({ kg: prop.kg!, reps: pide.repMin }, ej)}</button></> : `Última vez ${sencilla ? textoSerie(ref, ej) : texto(ref, ej)}`}</p>
          <div className={'pozos' + (edita || (patron && !sencilla) ? '' : ' uno')}>{(edita ? ['reps', 'rir'] as const : ['reps'] as const).map((c) => { const t = c === 'reps' ? enSeg ? 'segundos' : 'repeticiones' : enRpe ? 'RPE' : 'RIR'; return <div key={c} className="pozo"><Mando nombre={`Bajar ${t}`} mover={() => mover(c, -1)} /><div><Cifra c={c} nombre={c === 'reps' ? enSeg ? 'Segundos' : 'Repeticiones' : enRpe ? 'RPE' : 'RIR'} v={v[c]} alCambiar={(q) => pon({ ...v, [c]: q })} /><p>{c === 'reps' ? enSeg ? 'segundos' : 'reps' : enRpe ? 'RPE' : 'RIR'}</p></div><Mando mas nombre={`Subir ${t}`} mover={() => mover(c, 1)} /></div> })}{!edita && !sencilla && patron && <button type="button" className="pozo cuenta-ojo" data-son="abre" onClick={() => ponCam(true)}><Trazo n="ojo" /><span>Contar con la cámara</span></button>}</div>
          {edita ? <div className="hueco-guardar"><button type="button" className="boton peligro" onClick={() => ponBorrar(edita)}>Borrar</button><button type="button" className="boton principal" data-son="no" disabled={!v.reps} onClick={() => void guardar()}>Guardar</button><button type="button" className="boton" onClick={() => ponEdita(null)}>Cancelar</button></div>
            : acabado ? <div className="hueco-guardar hecho"><button type="button" className="boton" onClick={() => { if (!ocupado.current) ponOtra(true) }}>Otra serie</button><button type="button" className="boton principal" data-son="abre" data-pasa={luce || undefined} onClick={() => { if (!ocupado.current) siguiente() }}><span><small>{despues ? 'Siguiente' : 'Has acabado'}</small><b>{despues ?? 'Terminar entreno'}</b></span><Trazo n="delante" /></button></div>
            : des && !luce ? <div className="hueco-guardar reposo pozo" style={{ ['--k' as string]: des.k }} role="group" aria-label="Descanso"><button type="button" className="boton" aria-label="Quitar 15 segundos" onClick={() => descanso.sumar(-15)}>−15 s</button><button type="button" className="boton saltar" onClick={() => descanso.parar()}>Saltar descanso</button><button type="button" className="boton" aria-label="Añadir 15 segundos" onClick={() => descanso.sumar(15)}>+15 s</button></div>
            : luce ? <button type="button" className="guardar" disabled><Trazo n="bien" /><span>Serie guardada</span></button>
            // el margen real y guardar son el mismo toque: ni se inventa un RIR ni se queda la serie sin él. Cada botón guarda lo que dice: «4+» no guarda, abre los números altos
            : enRpe ? <div className="guarda-rir en-rpe" role="group" aria-label="Guardar la serie diciendo cuánto ha costado"><p>Guardar: esfuerzo, de 0 a 10 <Termino t="rpe" /></p><div>{[3, 4, 5, 6, 7, 8, 9, 10].map((r) => <button key={r} type="button" data-son="no" className={r >= pide.rpe![0] && r <= pide.rpe![1] ? 'pide' : ''} disabled={!v.reps} aria-label={`Guardar con RPE ${r}`} onClick={() => void guardar(r)}>{r}</button>)}<button type="button" data-son="no" className="nose" disabled={!v.reps} aria-label="Guardar sin RPE" onClick={() => void guardar(null)}>No sé</button></div></div>
            : <div className="guarda-rir" role="group" aria-label="Guardar la serie diciendo cuántas repeticiones más podías hacer"><p>Guardar: ¿cuántas más podías? <Termino t="rir" /></p><div>
                {filaDe === 'alta' && <button type="button" data-son="toque" className="otros" aria-label="Tres o menos: elegir cuántas" onClick={() => ponFila('baja')}>0–3</button>}
                {FILAS_RIR[filaDe].map((r) => <button key={r} type="button" data-son="no" className={pideRir(r, pide) ? 'pide' : ''} disabled={!v.reps} aria-label={`Guardar con RIR ${r}`} onClick={() => void guardar(r)}>{r}</button>)}
                {filaDe === 'baja' && <button type="button" data-son="toque" className={'otros' + (pideRir(4, pide) ? ' pide' : '')} aria-label="Cuatro o más: elegir cuántas" onClick={() => ponFila('alta')}>4+</button>}
                <button type="button" data-son="no" className="nose" disabled={!v.reps} aria-label="Guardar sin RIR" onClick={() => void guardar(null)}>No sé</button></div></div>}
        </section>
      </div>
      <section className="bajo"><div className="pila ancha">
        {consejo&&<p className="tarjeta" role="status"><b>Para la siguiente</b><br/>{consejo}</p>}
        {!sencilla && !enSeg && !item.tecnico && <EnCarrera minimo={pide.repMin} maximo={pide.amrap?null:pide.repMax} margen={pide.rir} sesion={sesion} ej={ej} kg={v.kg} hechas={hechas} va={va} descarga={semana?.descarga} />}
        <table className="series">
          <thead><tr><th>Serie</th><th>Hoy</th><th>{previa ? hace(previa.fecha)[0]!.toUpperCase() + hace(previa.fecha).slice(1) : 'Anterior'}</th></tr></thead>
          <tbody>{filas.map((i) => { const h = hechas[i], p = previa?.series[i]; return <tr key={i} className={i === k && !edita ? 'actual' : ''}><td>{i + 1}</td><td colSpan={h ? 2 : 1}>{h ? <div className="hecha"><span><b>{h.seg ? textoSerie(h, ej) : `${num(h.kg, 2)} × ${h.reps}`}{h.extra ? ` + ${h.extra}` : ''}</b>{h.rir !== null && <span className="suave"> RIR {h.rir}</span>}{h.rpe !== undefined && <span className="suave"> RPE {num(h.rpe)}</span>}{superaMarca(x.sesiones, h, carga) && <span className="pastilla oro marca-nueva">Marca</span>}{h.cam && <Barras peq esp={espera} rs={h.cam.g.map((g, i) => ({ g, sube: h.cam!.s[i] ?? 0 }))} />}</span><span><button type="button" className="enlace" aria-label={`Editar serie ${i + 1}`} onClick={(e) => editar(h, e)}>Editar</button><button type="button" className="enlace borra" aria-label={`Borrar serie ${i + 1}`} onClick={() => ponBorrar(h)}>Borrar</button></span></div> : i === k ? 'Ahora' : ''}</td>{!h && <td className="suave">{p ? `${p.seg ? textoSerie(p, ej) : `${num(p.kg, 2)} × ${p.reps}`}${p.rpe !== undefined ? ` RPE ${num(p.rpe)}` : p.rir !== null ? ` RIR ${p.rir}` : ''}` : ''}</td>}</tr> })}</tbody>
        </table>
        <section className="pila junta"><h2>Objetivo, {sencilla ? resumenFacil(item) : resumenItem(item)}</h2>{enVezDe && <p>Hoy lo haces en vez de {enVezDe.toLowerCase()}. El peso no es comparable: guíate por las repeticiones y el RIR.</p>}{semana && <p className="suave">Semana {semana.k + 1} de {semana.n}{semana.nombre && `: ${semana.nombre}`}.</p>}{prop.texto && <p><b>Con qué peso</b><br/>{prop.texto}</p>}{item.tecnica && <p><b>{TECNICAS[item.tecnica.tipo].nombre} en la última serie.</b> {TECNICAS[item.tecnica.tipo].como} {item.tecnica.detalle ?? TECNICAS[item.tecnica.tipo].detalle}.</p>}{mejor && <p className="suave">Tu mejor serie: {textoSerie(mejor, ej)}.</p>}{montar && <p className="suave">{montar}.</p>}{item.nota && (notaNoCuadra(item) ? <><p><b>Hoy, {item.series} {item.series === 1 ? 'serie' : 'series'}.</b> La nota se escribió para {notaNoCuadra(item)!.nota}: manda lo de esta semana.</p><p className="suave">Nota de tu preparador: {item.nota}</p></> : <p className="oro">{item.nota}</p>)}</section>
        {item.video && <section className="fila entre"><div className="crece"><h2>Graba una serie</h2><p className="suave chica">Tu preparador quiere ver cómo lo haces. De lado y con el cuerpo entero.</p></div><BotonPedido item={item} detalle={ultima ? `Serie ${k}: ${textoSerie(ultima, ej)}${ultima.rir !== null ? `, RIR ${ultima.rir}` : ''}` : undefined} /></section>}
        {sencilla && <Mas t="Más de este ejercicio" q="Tu última vez, la cámara y los ajustes de tu máquina">{!enSeg && !item.tecnico && <EnCarrera minimo={pide.repMin} maximo={pide.amrap?null:pide.repMax} margen={pide.rir} sesion={sesion} ej={ej} kg={v.kg} hechas={hechas} va={va} descarga={semana?.descarga} />}{patron && !acabado && <button type="button" className="boton lleno" data-son="abre" onClick={() => ponCam(true)}><Trazo n="ojo" />Contar con la cámara</button>}<Maquina key={ej.id} ej={ej} sesion={sesion.id}/></Mas>}
        {!sencilla && <Maquina key={ej.id} ej={ej} sesion={sesion.id}/>}
        <section className="pila junta"><div className="fila entre"><h2>Cómo hacerlo</h2><Guia ruta="/entreno/sesion" id={d.usuario.id} /></div><p>{ej.preparacion}</p><ol className="pila junta numerada">{ej.claves.map((c) => <li key={c}>{c}</li>)}</ol><p><b>Error habitual.</b> {ej.error}</p><div><BotonVideo ej={ej} falla kg={v.kg} /></div>
          <p className="suave">Trabaja {ej.primarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}{ej.secundarios.length > 0 && `. Ayudan ${ej.secundarios.map((m) => MUSCULOS[m].nombre.toLowerCase()).join(', ')}`}.</p></section>
        <button type="button" className="boton lleno" onClick={terminar}>Terminar entreno</button>
      </div></section>
      {cam && <Suspense fallback={null}><Camara ej={ej} usar={contadas} boton={(n) => `Apuntar ${n}`} cerrar={() => ponCam(false)} /></Suspense>}
      {tec && item.tecnica && <Dialogo titulo={TECNICAS[item.tecnica.tipo].nombre} cerrar={() => void cierraTec(0)}><p>{TECNICAS[item.tecnica.tipo].como} <b>{item.tecnica.detalle ?? TECNICAS[item.tecnica.tipo].detalle}.</b></p>
        <Ajuste nombre="Repeticiones de más" v={tec.n} max={60} alCambiar={(n) => ponTec({ ...tec, n })} /><button type="button" className="boton principal lleno" disabled={!tec.n} onClick={() => void cierraTec(tec.n)}>{tec.n ? `Guardar ${tec.n} más` : 'Pon cuántas has sacado'}</button><button type="button" className="boton lleno" onClick={() => void cierraTec(0)}>Hoy no la hago</button></Dialogo>}
      {gloria && <Suspense fallback={null}><Gloria ps={gloria} cerrar={() => { ponGloria(null); if (pasa.current) { pasa.current = false; siguiente() } }} /></Suspense>}
      {duda && <Dialogo titulo={`¿Seguro que son ${num(v.kg ?? 0, 2)}\u00a0kg?`} cerrar={() => ponDuda(null)}><p>{duda.length ? duda[0] === duda[1] ? `En ${ej.nombre} vienes haciendo ${num(duda[0], 2)} kg.` : `En ${ej.nombre} te mueves entre ${num(duda[0], 2)} y ${num(duda[1], 2)} kg.` : `Es tu primera vez en ${ej.nombre}.`} Todavía no se ha guardado.</p>
        <button type="button" className="boton principal lleno" onClick={() => { ponDuda(null); setTimeout(() => kilos.current?.querySelector('input')?.focus(), 60) }}>Corregir el peso</button><button type="button" className="boton lleno" onClick={() => { ponDuda(null); void guardar(dudaRir.current, true) }}>Sí, guardar {num(v.kg ?? 0, 2)} kg</button></Dialogo>}
      {borrar && <Dialogo titulo={`Borrar la serie de ${textoSerie(borrar, ej)}`} cerrar={() => ponBorrar(null)}><p>Deja de contar en tu progreso y en tus marcas.</p><button type="button" className="boton lleno peligro" onClick={() => quitar(borrar)}>Borrar serie</button></Dialogo>}
    </main>
  )
}
