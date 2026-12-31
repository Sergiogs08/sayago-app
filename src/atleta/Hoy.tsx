import { agenda, conPruebas, delDia, esMulti, siguiente } from '../dominio/deporte/agenda.ts'
import { diceRpe } from '../dominio/deporte/tramos.ts'
import { mod } from '../dominio/deporte/modalidades.ts'
import { DiaMulti, SemanaMulti, useAbrir } from './deporte/Dia.tsx'
import { ProximaPrueba } from './deporte/ProximaPrueba.tsx'
import { tramo } from '../dominio/jornada.ts'
import { AvisoResumen } from '../progreso/AvisoResumen.tsx'
import { Children, useEffect, type ReactNode } from 'react'
import { horaYa, modoDia, tocaComer } from '../dominio/nutricion.ts'
import { Link, useLocation } from 'wouter'
import type { Almacen } from '../datos/almacen.ts'
import { resumenItem, semanaBloque } from '../dominio/bloque.ts'
import { adelantados, avance, dietaDe, entrenada, itemsDe, kilosDe, macros, marcasDe, minutosDe, periodoDe, planDeHoy, revisionPendiente, rutinaVigente, semanaDe, series, sesionDeTurno, tareasDe, type Expediente } from '../dominio/analisis.ts'
import { aFecha, corta, DIAS, hoy, num, sumar } from '../dominio/fechas.ts'
import { type Rutina, type Sesion, type Tarea } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { ProponerAvisos } from '../ui/Avisos.tsx'
import { AvisoInstalar } from '../ui/Instalar.tsx'
import { deDia, elige, portadaDe } from '../dominio/portada.ts'
import { Toma } from '../ui/Toma.tsx'
import './inicio.css'
import { tituloSemana } from '../ui/Bloque.tsx'
import { MiPausa } from '../ui/Pausa.tsx'
import { enPausa, MOTIVOS } from '../dominio/pausas.ts'
import { pedidos } from '../dominio/envios.ts'
import { useState, useRef } from 'react'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo, Lamina } from '../ui/piezas.tsx'
import { guardarDia, empezar, enCurso } from './acciones.ts'
import { Primeros, pasosPrimeros } from './Primeros.tsx'
import { Come } from './Come.tsx'
import { Cifra, Escala, Pasos, Peso } from './MiDia.tsx'
import { cuando } from './Medidas.tsx'
import { ejecucion, ESCALAS, parcial, proximoControl } from '../dominio/seguimiento.ts'
import { conModulo, REGISTROS, registrosDe, type Registro } from '../dominio/vista.ts'
import { Mas, useDetalle } from '../ui/vista.tsx'
import { Cartelon } from '../ui/Cartelon.tsx'
import { Instrumento } from './Instrumento.tsx'
import { ACCESOS, accesosDe } from '../dominio/accesos.ts'
import { correccionesDe } from '../dominio/tecnica.ts'
import { minutos, sinVer } from '../dominio/cine.ts'
import { entra } from '../academia/puerta.ts'
import { guardaAvance, leeAvance } from '../academia/progreso.ts'
import { VozCorta } from '../ui/VozCorta.tsx'

export const marcarTarea = (d: Almacen, x: Expediente, t: Tarea & { id: string }, hecha: boolean) => { const periodo = periodoDe(t, hoy()); return d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha, at: new Date().toISOString() }) }
const FREC = { una: '', diaria: 'Cada día', semanal: 'Cada semana' }

/** Lo que le espera, de una en una y con el mismo aspecto venga de donde venga */
const Aviso = ({ ir, t, q, mini }: { ir: string; t: string; q: string; mini?: string | undefined }) => <li><Link href={ir} className="fila-boton">{mini && <span className="mini-toma"><img src={mini} alt="" /></span>}<span className="crece"><b>{t}</b><br /><span className="suave chica">{q}</span></span><Trazo n="delante" /></Link></li>
/** Los dos primeros a la vista; el resto, a un toque */
function Espera({ children }: { children: ReactNode }) {
  const [todo, ver] = useState(false), cs = Children.toArray(children), van = todo || cs.length < 4 ? cs : cs.slice(0, 2)
  return cs.length ? <section className="pila junta"><h2>Te espera</h2><ul className="lista espera-hoy">{van}</ul>{van.length < cs.length && <button type="button" className="enlace" onClick={() => ver(true)}>Ver {cs.length - van.length} más</button>}</section> : null
}

export function Hoy() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), f = hoy(), { pref, avisar } = useMarco(), { sencilla } = useDetalle()
  const r = x.rutina?.contenido ?? null, ya = adelantados(x), multi = esMulti(x), hoyTocan = multi ? agenda(x, f) : [], delGym = hoyTocan.find((q) => q.tipo === 'gym') /* con los cambios de día y de versión que haya puesto su preparador */, previsto = multi ? (delGym?.dia as ReturnType<typeof planDeHoy> | undefined) ?? null : r && planDeHoy(r, f), dia = ya.has(f) && !delGym ? null : previsto, ej = d.ejercicios, sem = r && semanaBloque(r, f)
  const abierta = enCurso(x), hecha = x.sesiones.find((s) => s.fecha === f && entrenada(s) && s.diaId === dia?.id) /* cerrada sin una serie, se puede volver a empezar */, ses = abierta ?? hecha
  const dd = x.dias.find((q) => q.fecha === f), comidas = x.dieta && dietaDe(x.dieta.contenido, r, f, delDia(x, f)), faltan = modoDia(x.dieta?.contenido, comidas) === 'cerrada' ? comidas?.comidas.filter((c) => !dd?.comidas[c.id]) ?? [] : [], sig = tocaComer(faltan, horaYa()), atras = faltan.slice(0, faltan.indexOf(sig!)).length, come = !x.dieta || modoDia(x.dieta.contenido, comidas) !== 'cerrada'
  // con más de un deporte, la portada es de la sesión que va ahora, sea de lo que sea
  const ahora = multi ? siguiente(hoyTocan) : null, enDeporte = ahora?.tipo === 'deporte' && !abierta ? ahora : null, abrir = useAbrir(f), quedan = hoyTocan.filter((q) => q.situacion === 'pendiente' && q !== ahora).length
  const [campo,abrirCampo]=useState<Registro|null>(null), sumando=useRef(false)
  const agua=async()=>{
    if(sumando.current)return
    sumando.current=true
    try{const actual=d.expediente(x.id)?.dias.find(q=>q.fecha===f)?.agua??0
      if(actual<15){await guardarDia(d,x,f,{agua:Math.min(15,Math.round((actual+.25)*1000)/1000)});avisar(`Agua, ${num(Math.min(15,actual+.25),2)} litros`,{texto:'Deshacer',hacer:()=>void guardarDia(d,x,f,{agua:actual||null})})}
    }finally{sumando.current=false}
  }
  // solo a quien acaba de llegar: quien ya usa la app la conoce
  const [nuevo, ponNuevo] = useState(() => { const a = leeAvance(d.usuario.id); return !a.camino && !Object.keys(a.hechas).length && !x.sesiones.length })
  const tareas = tareasDe(x, f), pend = revisionPendiente(x, f), sin = d.noLeidos(x.id), corr = correccionesDe(x), cine = sinVer(x)[0], videos = pedidos(x, d.charla(x.id), f).filter((p) => !p.enviado && !p.toma).length
  const comenzar = async (item?: string) => { const id = abierta?.id ?? (dia && !hecha ? await empezar(d, x, dia, delGym?.variante?.id) : hecha?.id); if (id) ir(`/entreno/${id}${item ? '#' + item : ''}`) }
  const [hora,reloj]=useState(()=>new Date().getHours())
  useEffect(()=>{const actualizar=()=>reloj(new Date().getHours()),t=setInterval(actualizar,60000);document.addEventListener('visibilitychange',actualizar);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',actualizar)}},[])
  const completada=hecha??x.sesiones.findLast(s=>s.fecha===f&&entrenada(s))
  const total = dia?.items.reduce((a, i) => a + i.series, 0) ?? 0
  const turno = r && sesionDeTurno(r, f, abierta?.diaId, hecha?.diaId, ya), proximo = turno?.cuando === 'proxima' ? { nombre: r!.dias.find((q) => q.id === turno.id)!.nombre, fecha: turno.fecha! } : null
  // lo que se anota hoy, en una sola lista: por la mañana manda cómo se ha dormido y el peso; después, la comida y el agua
  const amp = d.ampliado(x.id), control = proximoControl(x, f), metas = x.ficha.metas, hechas = comidas?.comidas.filter((q) => dd?.comidas[q.id]).length ?? 0
  const estado = ESCALAS.filter(([k]) => dd?.[k] !== undefined).length, regs = registrosDe(x.ficha, pref.registros, hora, amp, f), nutre = conModulo(x.ficha, 'nutricion') && (x.ficha.servicio !== 'entreno' || !!x.dieta)
  const REG: Record<Registro, { v: string | null; q: string; di?: string; hace?: () => void; pct?: number | undefined }> = {
    peso: { v: dd?.peso ? `${num(dd.peso, 2)} kg` : null, q: 'En ayunas' }, sueno: { v: dd?.sueno == null ? null : `${num(dd.sueno)} h`, q: metas?.sueno ? `Objetivo, ${num(metas.sueno)} h` : 'Horas dormidas' },
    agua: { v: dd?.agua ? `${num(dd.agua, 2)} l` : null, q: metas?.agua ? `+ 250\u00a0ml, de ${num(metas.agua, 1)}\u00a0l` : '+ 250\u00a0ml', di: 'Beber 250 ml de agua', hace: () => void agua(), pct: metas?.agua ? (dd?.agua ?? 0) / metas.agua : undefined },
    pasos: { v: dd?.pasos == null ? null : num(dd.pasos, 0), q: x.ficha.pasos ? `Objetivo, ${num(x.ficha.pasos, 0)}` : 'De tu móvil', pct: x.ficha.pasos ? (dd?.pasos ?? 0) / x.ficha.pasos : undefined }, estado: { v: estado ? `${estado} de ${ESCALAS.length}` : null, q: 'Energía, hambre, estrés' },
  }
  const come1 = async () => { if (!sig) return; await guardarDia(d, x, f, { comida: [sig.id, true] }); avisar(`${sig.nombre}, hecha`, { texto: 'Deshacer', hacer: () => void guardarDia(d, x, f, { comida: [sig.id, false] }) }) }
  const registros = <section className="pila junta" key="reg"><div className="fila entre"><h2>{tramo(hora, !!abierta, !!completada)}</h2><Link className="enlace" href={amp ? '/dia' : '/permiso'}>{amp ? 'Todo el día' : 'Activar sueño y agua'}</Link></div>
    <ul className="registros">{regs.map((k) => { const q = REG[k]; return <li key={k} data-k={k}><button type="button" id={k === 'peso' ? 'peso-hoy' : undefined} data-hecho={q.v !== null || undefined} aria-label={q.di ?? `Anotar: ${REGISTROS[k].toLowerCase()}`} data-son={q.hace ? 'no' : undefined} onClick={q.hace ?? (() => abrirCampo(k))}><span>{REGISTROS[k]}</span><Instrumento k={k} x={x} pct={q.pct} dd={dd} /><b className="num">{q.v ?? (k === 'agua' ? '0 l' : 'Anotar')}</b><small className="suave num">{q.q}</small></button></li> })}</ul></section>
  const mesa = !nutre ? null : come ? <Come key="mesa" f={f} /> : sig ? <section className="comida-hoy" key="mesa"><Link href="/dieta" className="crece"><h2>{sig.nombre}{sig.hora && <span className="suave num">, {sig.hora}</span>}</h2><p className="suave">{itemsDe(sig, dd).map((i) => d.alimentos.get(i.alimentoId)?.nombre.split(',')[0]).filter((q): q is string => !!q).slice(0, 4).map((q, i) => i ? q[0]!.toLowerCase() + q.slice(1) : q).join(', ')}</p>{atras > 0 && <p className="suave chica">{atras === 1 ? 'Hay una comida anterior' : `Hay ${atras} comidas anteriores`} sin marcar</p>}{!sencilla && <p className="suave chica num">{num(macros(itemsDe(sig, dd), d.alimentos).kcal, 0)} kcal, {num(macros(itemsDe(sig, dd), d.alimentos).p, 0)} g de proteína</p>}</Link><button type="button" className="boton chico" data-son="no" aria-label={`${sig.nombre}: comida hecha`} onClick={() => void come1()}>Hecha</button></section>
    : comidas?.comidas.length ? <section className="comida-hoy" key="mesa"><Link href="/dieta" className="crece"><h2>Comidas</h2><p className="suave num">{hechas} de {comidas.comidas.length}, todas las del plan</p></Link></section> : null
  const parado = r ? enPausa(x, f) : null, atajos = accesosDe(pref.accesos).filter((k) => amp || (k !== 'dia' && k !== 'medidas'))
  const cambio = x.planes.filter((p) => p.estado === 'activo' && p.aprobado && p.basadoEn && p.aprobado.slice(0, 10) >= semanaDe(f)).at(-1)
  const ps = r ? null : pasosPrimeros(d, x), sigue = ps?.[0]!.hecho === false ? ps[0]! : null
  // La foto y el tono del día salen del plan de verdad: qué toca, qué se ha hecho ya y qué hora es
  const fin = hecha ?? completada, toma = portadaDe(x, r, ej, { fecha: f, hora, abierta: !!abierta, sesion: abierta?.diaId, hecha: !!fin, parado: !!parado, logro: x.objetivos.some((o) => o.estado === 'logrado' && o.logrado === f), gusto: pref.fotos }), manana = r && (hora >= 20 || !dia) ? ya.has(sumar(f, 1)) ? null : planDeHoy(rutinaVigente(x, sumar(f, 1)) ?? r, sumar(f, 1)) : null
  // entrenando lo que hoy no tocaba: se dice, sin regañar y sin tocar el menú
  const fuera = abierta && r && !parado && abierta.diaId !== previsto?.id ? `Hoy estaba previsto ${previsto && !ya.has(f) ? previsto.nombre : 'descansar'}.${x.dieta && !previsto ? ' El menú sigue siendo el de descanso.' : ''}` : '', planea = abierta && r ? minutosDe((x.planes.find((p) => p.id === abierta.planId)?.contenido as Rutina | undefined ?? r).dias.find((q) => q.id === abierta.diaId)?.items ?? []) : 0
  const titular = enDeporte && !parado ? enDeporte.nombre : multi && !abierta && !parado && !ahora && hoyTocan.some((q) => q.situacion === 'hecha') ? 'Día hecho' : abierta?.nombre ?? (parado ? MOTIVOS[parado.motivo].estado : fin ? parcial(fin) ? `${fin.nombre}, a medias` : `${fin.nombre}, hecho` : dia ? dia.nombre : r ? 'Hoy descansas' : sigue ? 'Empezamos por ti' : 'Tu plan está en camino')
  // lo que le espera va detrás de lo que anota. La revisión por enviar va sola y delante: es lo único con plazo
  const espera = <Espera>
          {sin > 0 && <Aviso ir="/mensajes" t="Tu preparador te ha escrito" q={sin === 1 ? 'Un mensaje sin leer.' : `${sin} mensajes sin leer.`} />}
          {cine && <Aviso ir={`/cine/${cine.id}`} t={cine.titulo} q={cine.narracion ? `Tu preparador te la explica en ${minutos(cine.narracion.dur)}.` : 'Tu preparador te ha montado la revisión.'} />}
          {corr.map(({ c, e, t }) => <Aviso key={c.id} ir={`/correccion/${c.id}`} mini={t?.mini} t={e === 'conseguida' ? `Conseguida: ${c.titulo}` : c.titulo} q={e === 'enviada' ? 'Corrección nueva de tu preparador.' : e === 'conseguida' ? 'Tu preparador la da por buena.' : e === 'repetir' ? 'Ha mirado tu serie. Toca grabarla otra vez.' : c.para ? `Grábalo de nuevo antes del ${corta(c.para)}.` : 'Grábalo la próxima vez que lo hagas.'} />)}
          {amp && control && control.faltan <= 7 && <Aviso ir="/medidas/nueva" t={control.semana ? 'Control de medidas' : 'Toma tus medidas de partida'} q={cuando(control)} />}
          {cambio && cambio.id !== x.siguiente?.id && <Aviso ir="/revision/cambios" t={`Tu ${cambio.tipo} ha cambiado`} q={cambio.motivo} />}
          {x.siguiente && <Aviso ir="/entreno" t={`Tu próximo bloque empieza el ${corta(x.siguiente.contenido.bloque!.inicio)}`} q={`${x.siguiente.contenido.nombre}. Hasta entonces sigues con el de ahora.`} />}
          {videos > 0 && <Aviso ir="/entreno" t={videos === 1 ? 'Te pide un vídeo esta semana' : `Te pide ${videos} vídeos esta semana`} q="Se graban desde el propio entreno." />}
        </Espera>
  // el día de un vistazo: entreno, comidas del plan y lo que se anota, cada cosa una marca
  const marcas = [...(multi ? hoyTocan.filter((q) => !q.espera && q.situacion !== 'no-hecha').map((q) => q.situacion === 'hecha') : dia || abierta || fin ? [!!fin] : []), ...(comidas && !come ? comidas.comidas.map((c) => !!dd?.comidas[c.id]) : []), ...regs.map((k) => k === 'agua' && REG.agua.pct !== undefined ? REG.agua.pct >= 1 : REG[k].v !== null)], hechasHoy = marcas.filter(Boolean).length
  // sin entreno que empezar, la portada es un encabezado: la siguiente comida y lo que se anota quedan a la vista
  const corto = !abierta && !enDeporte && !(dia && !fin && !parado) && !sigue, meta = x.objetivos.filter((o) => o.estado === 'abierto').sort((a, b) => (a.para ?? '9').localeCompare(b.para ?? '9'))[0], va = meta && avance(x, meta)
  return (
    <Lamina titulo="Hoy" ancho={1080} toma={enDeporte && !parado ? elige([mod(enDeporte.modalidad).tema], { fecha: f, persona: x.id, gusto: pref.fotos }) : toma.foto} alto={corto ? 34 : dia && !fin && !parado ? 62 : abierta ? 54 : 42} portada={<>
          <header className="hoy-cab"><p className="hoy-saluda">{hora < 6 || hora >= 21 ? 'Buenas noches' : hora < 14 ? 'Buenos días' : 'Buenas tardes'}, {x.ficha.nombre.split(' ')[0]}</p><Cartelon t={titular} {...(corto && { tope: 74, minimo: 34 })} />
            {abierta ? <p className="linea-datos num"><span><b>{series(abierta).length}</b> de {abierta.previstas} series</span><span><b>{Math.max(1, Math.round((Date.now() - abierta.inicio) / 60000))}</b> {planea > 0 ? `min de unos ${planea}` : 'minutos en marcha'}</span></p>
              : enDeporte && !parado ? <p className="linea-datos num">{enDeporte.minutos ? <span><b>{enDeporte.minutos}</b> minutos</span> : null}{enDeporte.rpe && <span><b>{diceRpe(enDeporte.rpe).slice(4)}</b> de esfuerzo</span>}{enDeporte.hora && <span><b>{enDeporte.hora}</b> prevista</span>}</p>
              : fin && !parado && !(multi && ahora) ? <Logro s={fin} />
              : dia && !parado ? <p className="linea-datos num"><span><b>{dia.items.length}</b> {dia.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><span><b>{total}</b> series</span><span><b>{minutosDe(dia.items)}</b> minutos</span></p> : null}
            <p className="suave">{parado && !abierta ? `Hasta el ${corta(parado.hasta)}. Sin prisa: tu rutina te espera.`
              : !r ? sigue ? 'Tu preparador hace tu plan a medida con lo que le cuentes.' : 'Tu preparador ya tiene tus respuestas. En cuanto apruebe tu rutina, la verás aquí.'
              : fuera ? fuera : [`${DIAS[(aFecha(f).getDay() + 6) % 7]}, ${corta(f)}`, dia && sem ? tituloSemana(r, sem.k) : '', ya.has(f) && !abierta && previsto ? `${previsto.nombre} ya la hiciste antes` : '', !abierta && !multi && manana ? `Mañana, ${manana.nombre}` : multi && ahora ? quedan ? `Después, ${quedan} más hoy` : '' : !dia && proximo ? `Lo siguiente es ${proximo.nombre}, el ${DIAS[(aFecha(proximo.fecha).getDay() + 6) % 7]!.toLowerCase()}` : !abierta && !multi && fin && hora >= 20 ? 'Mañana descansas' : ''].filter(Boolean).join('. ') + '.'}</p></header>
          {enDeporte && !parado ? <button type="button" className="boton lleno principal brasa" data-son="abre" onClick={() => void abrir(enDeporte)}>{enDeporte.situacion === 'en-curso' ? `Seguir con ${enDeporte.nombre}` : `Ver y empezar ${enDeporte.nombre}`}</button> : (dia || abierta) && !(multi && !ahora && !abierta) && <button type="button" className={'boton lleno' + ((parado || fin) && !abierta ? '' : ' principal brasa')} data-son="abre" onClick={() => void comenzar()}>{abierta ? 'Seguir entrenando' : hecha ? 'Ver el entreno de hoy' : parado ? `Entrenar igualmente, ${dia!.nombre}` : 'Empezar entreno'}</button>}
          {sigue && <Link href={sigue.ir} className="boton principal lleno">{x.inicial ? 'Seguir con el cuestionario' : 'Responder el cuestionario'}</Link>}
          {r && marcas.length > 1 && <div className="avance-dia"><i aria-hidden="true">{[...marcas].sort((a, b) => Number(b) - Number(a)).map((q, i) => <b key={i} className={q ? 'si' : ''} style={{ ['--i' as string]: i }} />)}</i><span className="num">{hechasHoy === marcas.length ? 'Todo lo de hoy, hecho' : `${hechasHoy} de ${marcas.length} cosas de hoy`}</span></div>}
    </>}>
      <div className="pila ancha">
        {!r && <Primeros pesar={() => abrirCampo('peso')} />}
        {parado && <MiPausa breve />}
        {nuevo && <section className="tarjeta pila junta"><h2>¿Primera vez aquí?</h2><p className="suave">Cinco minutos con datos inventados: puedes tocarlo todo, no se guarda nada tuyo.</p><div className="fila"><Link href="/academia/bienvenida" className="boton chico">Practicar con la app</Link><button type="button" className="enlace" onClick={() => { guardaAvance(d.usuario.id, (a) => ({ ...a, camino: 'luego' })); ponNuevo(false) }}>Ahora no</button></div></section>}
        {atajos.length > 0 && <nav className="accesos" aria-label="Tus accesos rápidos">{atajos.map((k) => <Link key={k} href={ACCESOS[k][1]}>{ACCESOS[k][0]}<Trazo n="delante" /></Link>)}</nav>}
        {multi && !parado && <DiaMulti fecha={f} />}{conPruebas(x) && <ProximaPrueba />}{mesa}{pend && <ul className="lista"><Aviso ir="/revision/enviar" t="Envía tu revisión semanal" q={`La de la semana del ${corta(pend)}. Tardas un minuto.`} /></ul>}{registros}{espera}{meta && <Link href="/progreso/logros" className="hoy-meta"><span className="crece"><small className="suave">Tu próximo objetivo{meta.para ? `, para el ${corta(meta.para)}` : ''}</small><b>{meta.titulo}</b></span>{va?.pct != null && <><b className="num">{Math.round(va.pct)} %</b><i aria-hidden="true"><s style={{ width: `${Math.min(100, Math.max(0, va.pct))}%` }} /></i></>}</Link>}
        {tareas.length > 0 && <section><h2>{tareas.every((t) => t.repetir === 'diaria') ? 'Hábitos' : 'Tareas'}</h2><ul className="lista">{tareas.map((t) => <li key={t.id} className="fila" style={{ padding: '13px 0' }}><button type="button" className="casilla" role="checkbox" aria-checked={t.hecha} aria-label={t.titulo} onClick={() => void marcarTarea(d, x, t, !t.hecha)} /><div className="crece"><b>{t.titulo}</b>{(t.detalle || t.para || FREC[t.repetir]) && <p className="suave chica">{[t.detalle?.trim().replace(/\.$/, ''), FREC[t.repetir], t.para && `Para el ${corta(t.para)}`].filter(Boolean).join('. ')}</p>}{t.guia && 'voz' in t.guia && t.guia.voz && <VozCorta audio={t.guia.voz} clase="voz-tarea" nombre="Nota de voz de tu preparador" />}</div>{t.guia && !t.hecha && <button type="button" className="boton chico" aria-label={`Aprenderlo: ${t.titulo}`} onClick={() => entra({ ...('propia' in t.guia! ? { propia: t.guia.propia } : { leccion: t.guia!.leccion }), tarea: t.id, rol: 'atleta', modo: 'guia' })}>Aprenderlo</button>}</li>)}</ul></section>}
        {multi && <SemanaMulti f={f} />}{r && !multi && <Semana r={r} f={f} ses={ses} comenzar={(id) => void comenzar(id)} />}
        {r && <Mas siempre t="Más opciones" q={parado ? 'Qué se anota y en qué orden' : dia ? 'Vacaciones, lesiones y qué se anota' : 'Entrenar hoy, vacaciones y qué se anota'}>{!dia && !parado && <Link href="/entreno" className="boton lleno">Entrenar otro día de la rutina</Link>}{!parado && <MiPausa />}<Link href="/ajustes?ver=hoy" className="enlace">Elegir qué anoto y en qué orden</Link></Mas>}
        <AvisoResumen /><AvisoInstalar /><ProponerAvisos />
      </div>
      {campo && <Dialogo titulo={REGISTROS[campo]} cerrar={() => abrirCampo(null)}><div className="pila una-cosa" onKeyDown={(e) => { if (e.key === 'Enter' && campo !== 'peso' && (e.target as HTMLElement).matches('input')) abrirCampo(null) }}>{campo === 'sueno' ? <Cifra fecha={f} k="sueno" paso={0.5} parte={metas?.sueno ?? 7.5} titulo="Sueño" ayuda="Horas de descanso" dec={1} max={24} /> : campo === 'peso' ? <Peso fecha={f} listo={() => abrirCampo(null)} /> : campo === 'estado' ? <div className="pila">{ESCALAS.map(([k, t, a, b]) => <Escala key={k} fecha={f} k={k} titulo={t} a={a} b={b} />)}</div> : <Pasos fecha={f} />}{campo !== 'peso' && <button type="button" className="boton principal lleno" onClick={() => abrirCampo(null)}>Listo</button>}</div></Dialogo>}
    </Lamina>
  )
}
/** Lo que ha salido de la sesión, con sus datos: nada que no esté registrado */
function Logro({ s }: { s: Sesion & { id: string } }) {
  const { d, x } = useSujeto(), qs = series(s), kg = Math.round(kilosDe(qs, d.ejercicios)), m = marcasDe(s, x, d.ejercicios).length, min = s.fin && !s.traida ? Math.round((s.fin - s.inicio) / 60000) : 0
  return <p className="linea-datos num"><span><b>{qs.length}</b> {parcial(s) ? `de ${s.previstas} series` : qs.length === 1 ? 'serie' : 'series'}</span>{kg > 0 && <span><b>{num(kg, 0)}</b> kg</span>}{min > 0 && min < 300 && <span><b>{min}</b> minutos</span>}{m > 0 && <span className="marca-hoy"><b>{m}</b> {m === 1 ? 'marca' : 'marcas'}</span>}</p>
}
/** La semana y, debajo, lo que hay en el día elegido: de entrada, hoy */
function Semana({ r, f, ses: hoyVa, comenzar }: { r: Rutina; f: string; ses: Sesion | undefined; comenzar: (item: string) => void }) {
  const { d, x } = useSujeto(), { pref } = useMarco(), ya = adelantados(x), l = semanaDe(f), { sencilla } = useDetalle(), [fecha, ver] = useState<string | null>(sencilla ? null : f)
  const dias = Array.from({ length: 7 }, (_, i) => { const q = sumar(l, i); return { q, plan: ya.has(q) ? null : planDeHoy(rutinaVigente(x, q) ?? r, q), antes: ya.has(q), ses: x.sesiones.filter((s) => s.fecha === q && entrenada(s)).at(-1) } }), tocan = dias.filter((q) => q.plan || q.antes).length, { sesiones: van, dias: enDias } = ejecucion(x, l, sumar(l, 6))
  const tope = Math.max(1, ...dias.map((q) => q.ses ? series(q.ses).length : q.plan?.items.reduce((a, z) => a + z.series, 0) ?? 0))
  const { plan, ses, q: dia } = dias.find((q) => q.q === fecha) ?? dias.find((q) => q.q === f)!, abre = fecha !== null, esHoy = dia === f, va = esHoy ? hoyVa : undefined
  return <section className="pila junta">
    <div className="fila entre"><h2>Tu semana</h2><span className="chica suave num">{van} de {Math.max(tocan, van)} entrenos{van > enDias ? `, en ${enDias} ${enDias === 1 ? 'día' : 'días'}` : ''}</span></div>
    <div className="sg-cal">{dias.map(({q,plan,ses,antes},i)=><button type="button" key={q} aria-current={q===f?'date':undefined} aria-pressed={abre&&q===dia} onClick={()=>ver(abre&&q===dia&&sencilla?null:q)}>
      <span className="oculto">{corta(q)}, {ses?'entrenado, '+ses.nombre:plan?.nombre??(antes?'adelantado':'descanso')}. </span><i className={ses ? 'hecho' : plan ? 'plan' : ''} style={{ ['--h' as string]: ses || plan ? 0.35 + 0.65 * Math.min(1, (ses ? series(ses).length : plan!.items.reduce((a, z) => a + z.series, 0)) / tope) : 0.12 }} /><b>{Number(q.slice(-2))}</b><small>{q===f?'Hoy':DIAS[i]!.slice(0,3)}</small>
    </button>)}</div>
    <div aria-live="polite">{abre && <><div className="fila entre">{!esHoy && plan && <Toma key={dia} oculta clase="toma-mini" medidas="64px" foto={deDia(rutinaVigente(x, dia) ?? r, plan, d.ejercicios, { fecha: dia, persona: x.id, gusto: pref.fotos }).foto} />}<h3 className="crece">{ses?.nombre ?? plan?.nombre ?? (ya.has(dia) ? 'Hecha antes' : 'Descanso')}</h3>{ses ? <Link className="enlace" href={'/progreso/historial?sesion=' + encodeURIComponent(ses.id)}>Ver {series(ses).length} series</Link> : <span className="suave chica">{esHoy ? 'Hoy' : corta(dia)}</span>}</div>
      {plan && !(ses && !esHoy) ? <ol className="lista ejes">{plan.items.map((i) => { const n = va ? series(va).filter((s) => s.itemId === i.id).length : 0, dice = <><span className="crece">{d.ejercicios.get(i.ejercicioId)?.nombre}</span><span className="suave num chica fijo">{va ? `${n} de ${i.series}` : resumenItem(i)}</span></>; return <li key={i.id}>{esHoy ? <button type="button" data-hecho={n >= i.series || undefined} onClick={() => comenzar(i.id)}>{dice}</button> : <div>{dice}</div>}</li> })}</ol>
        : !ses && <p className="suave">{ya.has(dia) ? 'Adelantaste la de este día. Te queda libre.' : 'Sin sesión programada.'}</p>}</>}</div>
    {tocan > 0 && abre && <Link href="/cuerpo" className="enlace">Ver en 3D los músculos de tu semana</Link>}
  </section>
}
