import { coccion } from './nutricion.ts'
import { DIAS, corta, diasEntre, diaSemana, hoy, iso, lunes, num, sumar } from './fechas.ts'
import { cumple, delDia, esMulti } from './deporte/agenda.ts'
import { pautaEn, resumenPauta } from './deporte/tramos.ts'
import type { Actividad, Ajuste, Autorizacion, Convocatoria, Marca, Referencia, Temporada } from './deporte/tipos.ts'
import { rellena, sinRepetir } from './salud.ts'
import type { Conexion, Salud, ItemDieta, Comida, Acuse, Alimento, Aplazada, Atleta, Cine, Correccion, Cumplida, Despensa, Dia, Dieta, Eco, Ejercicio, Evaluacion, Excepcion, Extra, Inicial, ItemRutina, Medida, Modo, Musculo, Nota, Objetivo, Pasaporte, Pausa, Plan, Reconocimiento, Registro, Respuesta, Revision, Rutina, Serie, SeriePauta, Sesion, Tarea, TipoDia, Toma, Valores, Vitrina } from './tipos.ts'
import { IDS_MUSCULO } from './tipos.ts'
import { conSemanas, itemEn, mismoRango, pautaDe, pautaDescarga, rutinaEn, semanaBloque, semanasDe, seriesDe, sinBloque, TECNICAS, textoRir, resumenItem, type DiaSemana } from './bloque.ts'
import { molestia } from './molestia.ts'
import { proximoControl } from './seguimiento.ts'
import { diasPausa, enPausa } from './pausas.ts'

type Con<T> = T & { id: string }
/** Todo lo que se sabe de un atleta, ordenado de antiguo a reciente. */
export interface Expediente {
  id: string; ficha: Atleta
  sesiones: (Sesion & { id: string })[]; dias: Dia[]
  revisiones: (Revision & { id: string })[]; respuestas: Map<string, Respuesta>
  /** la que toca hoy */ rutina: (Plan<Rutina> & { id: string }) | null; /** ya aprobada, pero su bloque empieza más adelante */ siguiente: (Plan<Rutina> & { id: string }) | null; dieta: (Plan<Dieta> & { id: string }) | null
  planes: (Plan & { id: string })[]; aplazadas: Aplazada[]; /** alimentos, comidas, recetas y favoritos del atleta */ despensa: (Despensa & { id: string })[]; /** objetivos de un día suelto, puestos por el preparador */ excepciones: (Excepcion & { id: string })[]
  tareas: (Tarea & { id: string })[]; cumplidas: Map<string, Cumplida>; objetivos: (Objetivo & { id: string })[]; notas: (Nota & { id: string })[]
  medidas: (Medida & { id: string })[]; /** cuestionario de entrada, también a medias */ inicial: Inicial | null
  /** vacaciones, bajas y viajes, por fecha */ pausas: (Pausa & { id: string })[]
  /** medallas y validaciones de su preparador, por fecha */ reconocimientos: (Reconocimiento & { id: string })[]; /** lo que el atleta elige y aprende en Arena */ vitrina: (Vitrina & { id: string })[]
  /** Preparación multidisciplinar: lo hecho fuera del gimnasio, sus marcas, sus convocatorias y lo que se calcula con ellas */ actividades: Con<Actividad>[]; marcas: Con<Marca>[]; convocatorias: Con<Convocatoria>[]; referencias: Con<Referencia>[]; temporadas: Con<Temporada>[]; ajustes: Con<Ajuste>[]; autorizaciones: Con<Autorizacion>[]
  /** Coaching Studio, de antiguo a reciente */ tomas: (Toma & { id: string })[]; correcciones: (Correccion & { id: string })[]; evaluaciones: (Evaluacion & { id: string })[]; ecos: (Eco & { id: string })[]; cines: (Cine & { id: string })[]
  /** un resumen por día de lo que manda su móvil, y los móviles que ha conectado */ salud: (Salud & { id: string })[]; conexiones: (Conexion & { id: string })[]
  /** por lo que se ha visto */ acuses: Map<string, Acuse>; /** por ejercicio */ pasaportes: Map<string, Pasaporte & { id: string }>
}
export type Ejercicios = Map<string, Ejercicio>
export type Alimentos = Map<string, Alimento>

export function expediente(id: string, rs: Registro[], ref = hoy()): Expediente | null {
  const de = rs.filter((r) => !r.borrado && r.atletaId === id)
  const ficha = de.find((r) => r.clase === 'atleta')?.datos as Atleta | undefined
  if (!ficha) return null
  const sacar = <T,>(c: string) => de.filter((r) => r.clase === c).map((r) => ({ ...(r.datos as object), id: r.id }) as T & { id: string })
  const planes = sacar<Plan>('plan').sort((a, b) => (a.aprobado ?? a.creado).localeCompare(b.aprobado ?? b.creado))
  const activo = (t: string) => planes.findLast((p) => p.tipo === t && p.estado === 'activo') ?? null
  // Un bloque aprobado con antelación no quita el que se está haciendo: se cambia el día que empieza
  const act = activo('rutina') as Expediente['rutina'], antes = act?.contenido.bloque && act.contenido.bloque.inicio > ref ? planes.findLast((p) => p.tipo === 'rutina' && p.estado === 'anterior' && !((p.contenido as Rutina).bloque && (p.contenido as Rutina).bloque!.inicio > ref)) as Expediente['rutina'] ?? null : null
  const sesiones = sacar<Sesion>('sesion').sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio), actividades = sacar<Actividad>('actividad').sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.inicio ?? a.fin ?? 0) - (b.inicio ?? b.fin ?? 0)), salud = sacar<Salud>('salud').map((s) => s.entrenos && s.entrenos.length > 1 ? { ...s, entrenos: sinRepetir(s.entrenos) } : s).sort((a, b) => a.fecha.localeCompare(b.fecha))
  return {
    id, ficha, planes, sesiones, salud, conexiones: sacar<Conexion>('conexion').sort((a, b) => a.alta.localeCompare(b.alta)),
    // los huecos del diario se completan con lo que manda el móvil; lo escrito a mano no se toca
    dias: rellena(id, sacar<Dia>('dia').sort((a, b) => a.fecha.localeCompare(b.fecha)), salud, salud.length ? [...sesiones, ...actividades] : []) as (Dia & { id: string })[],
    revisiones: sacar<Revision>('revision').sort((a, b) => a.semana.localeCompare(b.semana)),
    respuestas: new Map(sacar<Respuesta>('respuesta').map((r) => [r.revisionId, r])),
    rutina: antes ?? act, siguiente: antes ? act : null, dieta: activo('dieta') as Expediente['dieta'],
    aplazadas: sacar<Aplazada>('aplazada'),
    tareas: sacar<Tarea>('tarea').sort((a, b) => a.creada.localeCompare(b.creada)), cumplidas: new Map(sacar<Cumplida>('cumplida').map((c) => [`${c.tareaId}:${c.periodo}`, c])),
    inicial: sacar<Inicial>('inicial')[0] ?? null,
    despensa: sacar<Despensa>('despensa'), excepciones: sacar<Excepcion>('excepcion'),
    reconocimientos: sacar<Reconocimiento>('reconocimiento').sort((a, b) => a.fecha.localeCompare(b.fecha)), vitrina: sacar<Vitrina>('vitrina'),
    pausas: sacar<Pausa>('pausa').sort((a, b) => a.desde.localeCompare(b.desde)),
    medidas: sacar<Medida>('medida').sort((a, b) => a.fecha.localeCompare(b.fecha)),
    actividades, marcas: sacar<Marca>('marca').sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creada.localeCompare(b.creada)), convocatorias: sacar<Convocatoria>('convocatoria').sort((a, b) => a.creada.localeCompare(b.creada)), referencias: sacar<Referencia>('referencia').sort((a, b) => a.creada.localeCompare(b.creada)), temporadas: sacar<Temporada>('temporada').sort((a, b) => a.desde.localeCompare(b.desde)), ajustes: sacar<Ajuste>('ajuste').sort((a, b) => a.creado.localeCompare(b.creado)), autorizaciones: sacar<Autorizacion>('autorizacion').sort((a, b) => a.creada.localeCompare(b.creada)),
    tomas: sacar<Toma>('toma').sort((a, b) => a.creada.localeCompare(b.creada)), correcciones: sacar<Correccion>('correccion').sort((a, b) => a.creada.localeCompare(b.creada)), evaluaciones: sacar<Evaluacion>('evaluacion').sort((a, b) => a.at.localeCompare(b.at)),
    ecos: sacar<Eco>('eco').sort((a, b) => a.creada.localeCompare(b.creada)), cines: sacar<Cine>('cine').sort((a, b) => a.semana.localeCompare(b.semana) || a.creada.localeCompare(b.creada)),
    acuses: new Map(sacar<Acuse>('acuse').map((a) => [a.sobre, a])), pasaportes: new Map(sacar<Pasaporte>('pasaporte').map((p) => [p.ejercicioId, p])),
    objetivos: sacar<Objetivo>('objetivo').sort((a, b) => a.creado.localeCompare(b.creado)), notas: sacar<Nota>('nota').sort((a, b) => b.at.localeCompare(a.at)),
  }
}

/** Guarda lo calculado mientras no cambie la ficha: el almacén crea una nueva con cada cambio de esa persona */
export function porFicha<T>(f: (x: Expediente, ej: Ejercicios, ref: string) => T) {
  const m = new WeakMap<Expediente, { ej: Ejercicios; ref: string; v: T }>()
  return (x: Expediente, ej: Ejercicios, ref: string): T => { const h = m.get(x); if (h?.ej === ej && h.ref === ref) return h.v; const v = f(x, ej, ref); m.set(x, { ej, ref, v }); return v }
}

// ——— Entrenamiento ———
export const series = (s: Sesion): Serie[] => Object.values(s.series).filter((x) => !x.borrada && x.reps > 0).sort((a, b) => a.orden - b.orden || a.at - b.at)
/** Lo que de verdad se levanta en un ejercicio. En dominadas y fondos se mueve el cuerpo entero más el lastre, y en las máquinas asistidas, el cuerpo menos la ayuda. */
export interface Carga { /** kilos reales de una serie; 0 si no se sabe el peso de la persona */ de: (kg: number) => number; /** aquí más placa es más fácil */ ayuda: boolean }
const TAL: Carga = { de: (kg) => kg, ayuda: false }
const conAyuda = (e?: Ejercicio) => !!e && /asistid[ao]s/i.test(e.nombre)
const cuerpoEntero = (e: Ejercicio) => conAyuda(e) || /dominada(?!.*austral)|fondos(?!.*banco)|muscle.?up/i.test(e.nombre)
/** El peso es el de ahora también para lo antiguo: así la comparación habla de repeticiones y lastre, y adelgazar no parece perder fuerza. */
export function cargaDe(x: Pick<Expediente, 'dias'>, e?: Ejercicio): Carga {
  if (!e || (e.equipo !== 'peso corporal' && !conAyuda(e))) return TAL
  if (!cuerpoEntero(e)) return { de: () => 0, ayuda: false } // se mueve solo parte del cuerpo, y no sabemos cuánta: aquí mandan las repeticiones
  const yo = mediaMovil(pesos(x.dias)).at(-1)?.v, ayuda = conAyuda(e)
  return { de: (kg) => yo ? Math.max(0, ayuda ? yo - kg : yo + kg) : 0, ayuda }
}
/** Kilos movidos. La ayuda de una máquina no se levanta: no suma. */
export const kilosDe = (xs: Serie[], ej: Ejercicios) => xs.reduce((a, z) => conAyuda(ej.get(z.ejercicioId)) ? a : a + z.kg * (z.reps + (z.extra ?? 0)), 0)
/** Una serie, dicha sin que se confunda con «series × repeticiones» */
export const textoSerie = (s: Pick<Serie, 'kg' | 'reps' | 'seg'>, e?: Ejercicio) => { if (s.seg) return s.kg ? `${num(s.kg, 2)}\u00a0kg\u00a0×\u00a0${s.seg}\u00a0s` : `${s.seg}\u00a0s`; const kg = `${num(s.kg, 2)}\u00a0kg`, por = `\u00a0×\u00a0${s.reps}`; return conAyuda(e) ? `${kg} de ayuda${por}` : e?.equipo !== 'peso corporal' ? kg + por : s.kg ? `+${kg}${por}` : `${s.reps}\u00a0${s.reps === 1 ? 'rep' : 'reps'}` }
/** Estimación de 1RM (Epley con repeticiones en reserva; una sola al fallo es ella misma). Es una referencia para comparar series, no una medida. */
export const rmEstimado = (s: Pick<Serie, 'kg' | 'reps' | 'rir'>, c = TAL) => { const kg = c.de(s.kg), n = s.reps + Math.min(s.rir ?? 0, 5); return kg <= 0 ? 0 : n <= 1 ? kg : kg * (1 + n / 30) }

export type Volumen = Record<Musculo, number>
const vacio = () => Object.fromEntries(IDS_MUSCULO.map((m) => [m, 0])) as Volumen
/** Series por músculo: 1 si es principal, 0,5 si ayuda. Una serie muy lejos del fallo (RIR > 4) no cuenta. */
function sumarVolumen(v: Volumen, ej: Ejercicio | undefined, n: number) {
  ej?.primarios.forEach((m) => { v[m] += n })
  ej?.secundarios.forEach((m) => { v[m] += n / 2 })
}
/** ¿Cuenta como serie de trabajo? Lo técnico no, y lo que se queda muy lejos del límite tampoco: RIR de más de 4 o RPE por debajo de 6 */
export const esVolumen = (x: Pick<Serie, 'rir' | 'rpe' | 'tec'>) => !x.tec && (x.rpe !== undefined ? x.rpe >= 6 : (x.rir ?? 0) <= 4)
export function volumenHecho(ss: Sesion[], ej: Ejercicios): Volumen {
  const v = vacio()
  for (const s of ss) for (const x of series(s)) if (esVolumen(x)) sumarVolumen(v, ej.get(x.ejercicioId), 1)
  return v
}
export function volumenPrevisto(r: Rutina, ej: Ejercicios): Volumen {
  const v = vacio()
  for (const d of r.dias) for (const i of d.items) if (!i.tecnico && i.rir <= 4) sumarVolumen(v, ej.get(i.ejercicioId), i.series)
  return v
}
export type Nivel = 'nada' | 'bajo' | 'rango' | 'alto' | 'libre'
export const nivelVolumen = (n: number, r?: [number, number]): Nivel => n === 0 ? 'nada' : !r ? 'libre' : n < r[0] ? 'bajo' : n > r[1] ? 'alto' : 'rango'
export const NIVELES: Record<Nivel, { nombre: string; color: string }> = {
  nada: { nombre: 'Sin series', color: '#d8ccb6' },
  libre: { nombre: 'Sin objetivo fijado', color: '#d9bd86' },
  bajo: { nombre: 'Por debajo del objetivo', color: '#d9bd86' },
  rango: { nombre: 'En objetivo', color: '#a87f3a' },
  alto: { nombre: 'Por encima del objetivo', color: '#7c3a26' },
}
export const enSemana = <T extends { fecha: string }>(xs: T[], l: string) => xs.filter((x) => x.fecha >= l && x.fecha < sumar(l, 7))
export const entre = <T extends { fecha: string }>(xs: T[], a: string, b: string) => xs.filter((x) => x.fecha >= a && x.fecha <= b)

/** Mejor serie de un ejercicio en cada sesión, para ver su evolución */
export function evolucion(ss: Sesion[], ejercicioId: string, c = TAL) {
  return ss.flatMap((s) => {
    const xs = series(s).filter((x) => x.ejercicioId === ejercicioId)
    if (!xs.length) return []
    const gana = (b: Serie, a: Serie) => rmEstimado(b, c) - rmEstimado(a, c) || b.reps - a.reps
    const mejor = xs.reduce((a, b) => gana(b, a) > 0 ? b : a)
    return [{ fecha: s.fecha, rm: rmEstimado(mejor, c), /** con más de 15 repeticiones la fórmula se aleja de la realidad: sirve para comparar, no para decir un máximo */ fiable: mejor.reps + (mejor.rir ?? 0) <= 15, mejor, series: xs }]
  })
}
export type Previa = { fecha: string; series: Serie[] }
export const ultimaVez = (ss: (Sesion & { id: string })[], ejercicioId: string, salvo?: string): Previa | null => evolucion(ss.filter((s) => s.id !== salvo), ejercicioId).at(-1) ?? null

/** Con qué se rellena la serie n: lo que se hizo en esa misma serie la última vez. Sin historial, lo de hoy o lo que pide el plan. */
export function valoresSerie(item: ItemRutina, previa: Previa | null, n: number, deHoy: Serie[]): Pick<Serie, 'reps' | 'rir'> & { kg: number | null } {
  const ps = seriesDe(item), p: SeriePauta = ps[Math.min(n, ps.length - 1)] ?? item, sg = (q: Serie | undefined) => p.seg ? q?.seg ?? p.seg[0] : q!.reps, s = previa?.series[Math.min(n, previa.series.length - 1)], a = deHoy.at(-1), pa = ps[Math.min(n - 1, ps.length - 1)]
  if (s) return { kg: s.kg, reps: sg(s), rir: s.rir }
  return a && (!pa || mismoRango(pa, p)) ? { kg: a.kg, reps: sg(a), rir: a.rir } : { kg: a?.kg ?? null, reps: p.seg ? p.seg[0] : p.repMin, rir: p.rir }
}

/** Fuerza de una serie solo con lo levantado (kg y repeticiones), sin contar el RIR, que es una apreciación */
export const fuerzaDe = (s: Pick<Serie, 'kg' | 'reps'>, c = TAL) => { const kg = c.de(s.kg); return kg > 0 ? kg * (1 + s.reps / 30) : s.reps / 1000 }
/** Rango de kg de las cinco últimas sesiones si `kg` se sale mucho de él; null si es normal. Un error al teclear no debe convertirse en marca. */
export function pesoRaro(ss: Sesion[], ejercicioId: string, kg: number, salto = 2.5): [number, number] | [] | null {
  const ks = ss.filter((s) => series(s).some((q) => q.ejercicioId === ejercicioId)).slice(-5).flatMap((s) => series(s).filter((q) => q.ejercicioId === ejercicioId && q.kg > 0).map((q) => q.kg))
  if (!ks.length) return kg > 200 ? [] : null
  const a = Math.min(...ks), b = Math.max(...ks)
  return kg > Math.max(b * 1.25, b + salto * 4) || (kg > 0 && kg < a * 0.4) ? [a, b] : null
}
/** Mejor serie registrada de un ejercicio, sin contar `salvo` */
export function mejorMarca(ss: Sesion[], ejercicioId: string, c = TAL, salvo?: string): Serie | null {
  return ss.flatMap(series).filter((s) => s.ejercicioId === ejercicioId && s.id !== salvo).reduce<Serie | null>((a, b) => !a || fuerzaDe(b, c) > fuerzaDe(a, c) ? b : a, null)
}
/** Hay marca nueva con más peso que nunca o con una serie mejor que la mejor. La primera vez no cuenta. */
export function superaMarca(ss: Sesion[], s: Serie, c = TAL): { antes: Serie; tipo: 'peso' | 'serie' } | null {
  if (s.tec || s.seg) return null
  const otras = ss.flatMap(series).filter((q) => q.ejercicioId === s.ejercicioId && q.id !== s.id && q.at < s.at && !q.seg)
  if (!otras.length) return null
  const antes = otras.reduce((a, b) => fuerzaDe(b, c) > fuerzaDe(a, c) ? b : a)
  if (fuerzaDe(s, c) > fuerzaDe(antes, c) + 1e-6) return { antes, tipo: 'serie' }
  if (c.ayuda) return null
  const pesada = otras.reduce((a, b) => b.kg > a.kg ? b : a)
  return s.kg > pesada.kg ? { antes: pesada, tipo: 'peso' } : null
}
/** La mejor serie de cada ejercicio que en esta sesión ha superado lo anterior */
export const marcasDe = (s: Sesion & { id: string }, x: Expediente, ej: Ejercicios) => { const m = new Map<string, Serie>(); for (const z of series(s)) { const c = cargaDe(x, ej.get(z.ejercicioId)), a = m.get(z.ejercicioId); if (superaMarca(x.sesiones, z, c) && (!a || fuerzaDe(z, c) >= fuerzaDe(a, c))) m.set(z.ejercicioId, z) } return [...m.values()] }

/** Doble progresión: primero repeticiones, después carga. Compara cada serie con las que tienen su mismo rango, para no mezclar top set y back-off. */
export function propuesta(item: ItemRutina, ej: Ejercicio, previa: Previa | null, n = 0, ctx: { descarga?: boolean; /** kg de la primera serie al empezar el bloque */ kgInicio?: number } = {}): { kg: number | null; texto: string } {
  const ps = seriesDe(item), en = (i: number): SeriePauta => ps[Math.min(i, ps.length - 1)] ?? item, p = en(n)
  if (p.amrap) return { kg: ctx.kgInicio ?? null, texto: `Haz todas las repeticiones que puedas con buena técnica${ctx.kgInicio ? `, con los ${num(ctx.kgInicio, 2)} kg con los que empezaste el bloque` : ''}.` }
  if (!previa) return { kg: null, texto: `Primera vez: elige una carga con la que llegues a ${p.repMin}–${p.repMax} dejando ${textoRir(p)} en reserva.` }
  const mias = previa.series.map((s, i) => ({ s, p: en(i) })).filter((q) => mismoRango(q.p, p))
  if (!mias.length) return { kg: null, texto: `Aún no la has hecho en ${p.repMin}–${p.repMax}. Baja un poco el peso de la serie pesada.` }
  const ayuda = conAyuda(ej), kg = (ayuda ? Math.min : Math.max)(...mias.map((q) => q.s.kg)), top = mias.filter((q) => q.s.kg === kg), piden = ps.filter((q) => mismoRango(q, p)).length
  if (ctx.descarga) return { kg, texto: `Semana de descarga: ${num(kg, 2)} kg o algo menos, dejando ${textoRir(p)} en reserva. Hoy no toca subir.` }
  if (top.some(q => q.s.rir == null)) return { kg, texto: 'Falta el RIR anterior. Ajusta la carga a la pauta y anota el margen real antes de progresar.' }
  if (top.some(q => q.s.rir! < q.p.rir)) return { kg, texto: 'La última vez quedó menos margen del previsto. Prioriza el RIR indicado y ajusta la carga si hace falta.' }
  const /* una serie sin apuntar no frena la progresión; dos sí */ cumple = top.length >= Math.min(piden, Math.max(mias.length, piden - 1)) && top.every(q => q.s.reps >= p.repMax)
  if (!cumple && top.some(q => q.s.reps >= p.repMax)) return { kg, texto: `${kg ? `Repite ${num(kg, 2)} kg${ayuda ? ' de ayuda' : ''} hasta` : 'Procura'} llegar a ${p.repMax} en todas las series, dejando ${textoRir(p)} en reserva.` }
  if (cumple && ayuda && !kg) return { kg, texto: 'Ya lo haces sin ayuda: coméntale a tu preparador pasar a la versión libre.' }
  if (cumple && ayuda && ej.salto > 0) { const m = Math.max(0, kg - ej.salto); return { kg: m, texto: `Completaste ${p.repMax} ${top.length > 1 ? 'en todas' : 'con margen'}. ${m ? `Quita ayuda: ${num(m, 2)} kg.` : 'Prueba sin ayuda.'}` } }
  if (cumple && !ayuda && ej.salto > 0) return { kg: kg + ej.salto, texto: `Completaste ${p.repMax} ${top.length > 1 ? 'en todas' : 'con margen'}. ${ej.equipo === 'peso corporal' && !kg ? `Añade ${num(ej.salto, 2)} kg de lastre` : `Sube a ${num(kg + ej.salto, 2)} kg`}.` }
  if (top.every((q) => q.s.reps < p.repMin)) return { kg, texto: `Te quedaste por debajo de ${p.repMin}. ${kg ? `Repite ${num(kg, 2)} kg o ${ayuda ? 'pon algo más de ayuda' : 'baja un poco'}` : 'Haz las que salgan con buena técnica'}.` }
  return { kg, texto: `${kg ? `Repite ${num(kg, 2)} kg y busca` : 'Busca'} una repetición más.${ej.salto > 0 ? ` Con ${p.repMax} en todas, ${ayuda ? 'quitas ayuda' : 'subes'}.` : ''}` }
}

/** El entreno de una fecha, con las series que tocan esa semana del bloque */
export const planDeHoy = (r: Rutina, fecha: string): DiaSemana | null => r.bloque && fecha < r.bloque.inicio ? null /* aún no ha empezado: antes de su lunes no toca nada */ : rutinaEn(r, fecha).dias.find((d) => d.dia === diaSemana(fecha) && (d.items.length > 0 || !r.dias.find((q) => q.id === d.id)!.items.length)) ?? null
export const diasFijos = (r: Rutina) => r.dias.filter((d) => d.dia).length || r.dias.length

/** La rutina que tocaba ese día: la última aprobada para entonces cuyo bloque ya había empezado. Cambiar de rutina no reescribe lo que se le pedía antes. */
export function rutinaVigente(x: Pick<Expediente, 'planes' | 'rutina'>, f: string): Rutina | null {
  const p = x.planes.findLast((q) => q.tipo === 'rutina' && (q.estado === 'activo' || q.estado === 'anterior') && !!q.aprobado && desdeCuando(q) <= f)
  return (p?.contenido as Rutina | undefined) ?? x.rutina?.contenido ?? null
}
export const desdeCuando = (p: Plan) => { const a = iso(new Date(p.aprobado!)), b = p.tipo === 'rutina' ? (p.contenido as Rutina).bloque?.inicio : undefined; return b && b > a ? b : a }

/** Abrir una sesión y cerrarla sin una sola serie no es entrenar. Las que trajo el preparador de sus hojas valen como están. */
export const conAlgo = (s: Pick<Sesion, 'series' | 'traida'>) => !!s.traida || Object.values(s.series).some((q) => !q.borrada)
/** Sesión cerrada y con algo hecho: lo que cuenta como haber entrenado, en toda la app */
export const entrenada = (s: Pick<Sesion, 'fin' | 'series' | 'traida'>) => !!s.fin && conAlgo(s)
/** Sesiones terminadas frente a previstas en los últimos `n` días completos. Los días de pausa no se le exigen; si en ellos entrena, suma. */
export function adherencia(x: Expediente, ref: string, n = 28) {
  if (!x.rutina) return null
  // Antes de su primera rutina no se le pedía nada
  const primera = x.planes.filter((p) => p.tipo === 'rutina' && p.aprobado && (p.estado === 'activo' || p.estado === 'anterior')).map(desdeCuando).sort()[0]
  const ini = [sumar(ref, -n), x.ficha.alta, primera ?? ''].sort().at(-1)!
  const d = diasEntre(ini, ref) - diasPausa(x, ini, sumar(ref, -1))
  if (d < 7) return null
  // con carrera, agua o lo que sea además del gimnasio, cuenta todo lo previsto; las complementarias, no
  if (esMulti(x)) { const c = cumple(x, ini, sumar(ref, -1)); return { hechas: c.hechas, previstas: c.previstas, pct: c.previstas ? Math.min(100, Math.round((c.hechas / c.previstas) * 100)) : 0 } }
  let pide = 0; for (let f = ini; f < ref; f = sumar(f, 1)) if (!enPausa(x, f)) pide += diasFijos(rutinaVigente(x, f)!) // cada día con la rutina que tenía entonces
  const prev = Math.round(pide / 7)
  const hechas = x.sesiones.filter((s) => s.fecha >= ini && s.fecha < ref && entrenada(s)).length
  return { hechas, previstas: prev, pct: prev ? Math.min(100, Math.round((hechas / prev) * 100)) : 0 }
}

// ——— Nutrición ———
export interface Macros { kcal: number; p: number; h: number; g: number }
/** Los gramos de la tabla, que van en crudo, aunque la pauta los pida ya cocinados */
export const enCrudo = (i: { gramos: number; pesado?: 'crudo' | 'cocinado' }, a: Alimento | undefined) => i.pesado === 'cocinado' && a ? i.gramos / (coccion(a) ?? 1) : i.gramos
export function macros(items: { alimentoId: string; gramos: number; pesado?: 'crudo' | 'cocinado' }[], al: Alimentos): Macros {
  const t = { kcal: 0, p: 0, h: 0, g: 0 }
  for (const i of items) { const a = al.get(i.alimentoId); if (a) for (const k of ['kcal', 'p', 'h', 'g'] as const) t[k] += (a[k] * enCrudo(i, a)) / 100 }
  return t
}
export const macrosDia = (d: TipoDia, al: Alimentos) => macros(d.comidas.flatMap((c) => c.items), al)
/** Lo previsto para ese día: el objetivo en las flexibles e híbridas, la suma de las comidas en las cerradas */
export const modoDe = (d: Dieta | null | undefined): Modo => d?.modo ?? 'cerrada'
/** Cómo se come ese día concreto: un día libre se elige y se apunta aunque el resto de la dieta sea cerrada */
export const modoDia = (d: Dieta | null | undefined, t: TipoDia | null | undefined): Modo => t?.libre ? 'flexible' : modoDe(d)
/** Lo que se espera que coma. Un día libre sin objetivo no espera nada: cero aquí es «sin cifra». */
export const previsto = (dt: Dieta | null | undefined, d: TipoDia, al: Alimentos): Macros => modoDia(dt, d) !== 'cerrada' && d.meta ? d.meta : d.libre ? { kcal: 0, p: 0, h: 0, g: 0 } : macrosDia(d, al)
/** Qué entrena ese día quien hace más de un deporte. Solo elige entre los menús que ya aprobó el preparador: no cambia ninguna cantidad. */
export interface QueHay { modalidades: string[]; sesiones: number; prueba: boolean }
export function dietaDe(d: Dieta, r: Rutina | null, fecha: string, hay?: QueHay | null): TipoDia | null {
  const entreno = hay ? hay.sesiones > 0 : !!(r && planDeHoy(r, fecha)), n = diaSemana(fecha), especial = (t: TipoDia) => !!t.modalidades?.length || !!t.sesiones || !!t.prueba, resto = d.dias.filter((t) => !t.dias?.length && !especial(t))
  if (hay) { const q = d.dias.find((t) => t.fechas?.includes(fecha)) ?? (hay.prueba ? d.dias.find((t) => t.prueba) : undefined) ?? (hay.sesiones > 1 ? d.dias.find((t) => t.sesiones) : undefined) ?? d.dias.find((t) => t.modalidades?.some((m) => hay.modalidades.includes(m))); if (q) return q }
  return d.dias.find((t) => t.fechas?.includes(fecha)) ?? d.dias.find((t) => t.dias?.includes(n)) ?? resto.find((t) => t.cuando === (entreno ? 'entreno' : 'descanso')) ?? resto.find((t) => t.cuando === 'siempre') ?? resto[0] ?? d.dias[0] ?? null
}
/** La dieta que estaba en vigor ese día: aprobar una nueva no cambia lo que ya pasó */
export function dietaEn(x: Pick<Expediente, 'planes' | 'dieta'>, f: string): Expediente['dieta'] {
  const ds = x.planes.filter((p) => p.tipo === 'dieta' && p.aprobado && (p.estado === 'activo' || p.estado === 'anterior')) as NonNullable<Expediente['dieta']>[]
  return ds.findLast((p) => iso(new Date(p.aprobado!)) <= f) ?? ds[0] ?? x.dieta
}
/** El día de dieta que tocaba en una fecha, con la dieta y la rutina de entonces */
export const tipoEn = (x: Expediente, f: string): TipoDia | null => { const dt = dietaEn(x, f); return dt && dietaDe(dt.contenido, rutinaVigente(x, f), f, delDia(x, f)) }
const vivos = (d: Dia | undefined) => Object.values(d?.extras ?? {}).filter((e) => !e.borrada).sort((a, b) => a.at - b.at)
/** Lo comido que ha apuntado el atleta, en el orden en que lo hizo */
export const extrasDe = (d: Dia | undefined): Extra[] => vivos(d).filter((e) => !e.previsto)
/** Lo que ha dejado preparado y aún no ha comido: no suma */
export const previstosDe = (d: Dia | undefined): Extra[] => vivos(d).filter((e) => e.previsto)
export const suma = (...ms: Macros[]): Macros => ms.reduce((t, m) => ({ kcal: t.kcal + m.kcal, p: t.p + m.p, h: t.h + m.h, g: t.g + m.g }), { kcal: 0, p: 0, h: 0, g: 0 })
/** Lo que lleva una comida ese día, con las opciones del plan que haya elegido */
export const itemsDe = (c: Comida, dia: Dia | undefined): ItemDieta[] => dia?.cambios ? c.items.map((i) => { const o = i.cambios?.find((q) => q.alimentoId === dia.cambios![i.id]); return o ? { ...i, ...o } : i }) : c.items
/** «Arroz blanco en vez de pasta», por cada opción del plan que ha usado ese día */
export const cambiosDe = (t: TipoDia, dia: Dia | undefined, al: Alimentos): string[] => { const nom = (id: string) => al.get(id)?.nombre ?? 'Alimento retirado'; return t.comidas.flatMap((c) => itemsDe(c, dia).flatMap((i, k) => i.alimentoId === c.items[k]!.alimentoId ? [] : [`${nom(i.alimentoId)} en vez de ${nom(c.items[k]!.alimentoId).toLowerCase()}`])) }
/** Lo comido un día: comidas del plan marcadas más lo apuntado */
export function comido(x: Expediente, fecha: string, al: Alimentos) {
  const dia = x.dias.find((q) => q.fecha === fecha), plan = tipoEn(x, fecha), extras = extrasDe(dia)
  const hechas = plan?.comidas.filter((c) => dia?.comidas[c.id]) ?? []
  // cada comida marcada vale lo que valía al marcarla; las de antes de guardar ese dato, lo que diga el plan
  const valores: Record<string, Valores> = Object.fromEntries(hechas.filter((c) => c.items.length).map((c) => [c.id, dia?.valores?.[c.id] ?? macros(itemsDe(c, dia), al)]))
  // lo que marcó con otra dieta ese mismo día sigue contando: ya se lo había comido
  for (const [c, v] of Object.entries(dia?.valores ?? {})) if (dia!.comidas[c] && !plan?.comidas.some((q) => q.id === c)) valores[c] = v
  return { plan, extras, hechas, valores, total: suma(...Object.values(valores), ...extras), hay: hechas.length > 0 || Object.keys(valores).length > 0 || extras.length > 0 }
}
/** Lo cerca que ha quedado del objetivo un día de dieta flexible: 1 hasta un 10 % de diferencia, 0,5 hasta un 20 %. `null` si no apuntó o no había objetivo. */
export function cercania(x: Expediente, d: Dia): number | null {
  const q0 = tipoEn(x, d.fecha), t = q0 && modoDia(dietaEn(x, d.fecha)?.contenido, q0) !== 'cerrada' ? q0 : null, meta = x.excepciones.find((e) => e.fecha === d.fecha)?.meta ?? t?.meta; if (!t || !meta?.kcal) return null
  const k = extrasDe(d).reduce((a, e) => a + e.kcal, 0) + Object.entries(d.valores ?? {}).reduce((a, [c, v]) => a + (d.comidas[c] ? v.kcal : 0), 0), q = Math.abs(k - meta.kcal) / meta.kcal; return k ? q <= 0.1 ? 1 : q <= 0.2 ? 0.5 : 0 : null
}
export function adherenciaDieta(x: Expediente, ref: string, n = 14) {
  if (!x.dieta) return null
  const ds = x.dias.filter((d) => d.fecha >= sumar(ref, -n) && d.fecha < ref && Object.keys(d.comidas).length && !tipoEn(x, d.fecha)?.libre)
  if ((x.dieta.contenido.modo ?? 'cerrada') !== 'cerrada') { // sin comidas que marcar: cuánto se acerca al objetivo los días que apunta
    const q = x.dias.filter((d) => d.fecha >= sumar(ref, -n) && d.fecha < ref).flatMap((d) => { const k = cercania(x, d); return k === null ? [] : [k] })
    return q.length < 3 ? null : { pct: Math.round(q.reduce((a, b) => a + b, 0) / q.length * 100), dias: q.length }
  }
  if (ds.length < 3) return null
  let hechas = 0, total = 0
  for (const d of ds) { const k = Object.values(d.comidas).filter(Boolean).length; total += Math.max(k, tipoEn(x, d.fecha)?.comidas.length ?? 0); hechas += k }
  return { pct: total ? Math.min(100, Math.round((hechas / total) * 100)) : 0, dias: ds.length }
}

// ——— Peso ———
export const pesos = (ds: Dia[]) => ds.filter((d) => d.peso).map((d) => ({ fecha: d.fecha, v: d.peso! }))
export function mediaMovil(xs: { fecha: string; v: number }[]) {
  let a = 0, s = 0 // ventana que avanza: `xs` va de antiguo a reciente
  return xs.map((x, i) => { s += x.v; const ini = sumar(x.fecha, -6); while (xs[a]!.fecha < ini) s -= xs[a++]!.v; return { fecha: x.fecha, v: s / (i - a + 1) } })
}
/** Ritmo semanal en % del peso, comparando la media de los últimos 7 días con la de dos semanas antes */
/** Recta que mejor sigue los pesos: pendiente por día y su error */
export function recta(ps: { fecha: string; v: number }[]) {
  const n = ps.length, x = ps.map((p) => diasEntre(ps[0]!.fecha, p.fecha)), mx = x.reduce((a, b) => a + b, 0) / n, my = ps.reduce((a, p) => a + p.v, 0) / n, sx = x.reduce((a, q) => a + (q - mx) ** 2, 0), b = x.reduce((a, q, i) => a + (q - mx) * (ps[i]!.v - my), 0) / sx
  return { b, media: my, error: Math.sqrt(ps.reduce((a, p, i) => a + (p.v - my - b * (x[i]! - mx)) ** 2, 0) / Math.max(1, n - 2) / sx) }
}
/** Cambio de peso por semana, en %. Con pesadas suficientes en tres semanas manda la recta, que un día suelto no mueve: es la misma cuenta que usa el ajuste de la dieta. */
export function ritmoPeso(x: Expediente, ref: string) {
  const media = (a: string, b: string) => { const v = pesos(entre(x.dias, a, b)); return v.length >= 3 ? v.reduce((q, y) => q + y.v, 0) / v.length : null }
  const ahora = media(sumar(ref, -6), ref), antes = media(sumar(ref, -20), sumar(ref, -14))
  const ps = pesos(entre(x.dias, sumar(ref, -21), ref)), r = ps.length >= 8 && diasEntre(ps[0]!.fecha, ps.at(-1)!.fecha) >= 13 ? recta(ps) : null
  return ahora && antes ? { ahora, antes, pct: r ? ((r.b * 7) / r.media) * 100 : ((ahora / antes - 1) * 100) / 2 } : null
}

// ——— Atención ———
export type Motivo = 'revision' | 'sin-revision' | 'sin-entrenos' | 'adherencia' | 'estancamiento' | 'fatiga' | 'molestia' | 'peso' | 'sin-plan' | 'borrador' | 'tarea' | 'medidas'
export interface Aviso { clave: Motivo; peso: number; titulo: string; detalle: string; ir: 'revisiones' | 'rutina' | 'dieta' | 'progreso' | 'historial' | 'ficha' | 'tareas' | 'seguimiento' }

/** Mejor marca estimada de las tres últimas semanas frente a las tres anteriores, por ejercicio de la rutina */
export const tendencias = porFicha((x: Expediente, ej: Ejercicios, ref: string) => {
  if (!x.rutina) return []
  const ss = x.sesiones.filter((s) => s.fecha > sumar(ref, -42) && s.fecha <= ref)
  const ids = new Set(x.rutina.contenido.dias.flatMap((d) => d.items.map((i) => i.ejercicioId)))
  return [...ids].flatMap((id) => {
    const ev = evolucion(ss, id, cargaDe(x, ej.get(id))).filter((e) => e.rm > 0)
    const rec = ev.filter((e) => e.fecha > sumar(ref, -21)), ant = ev.filter((e) => e.fecha <= sumar(ref, -21))
    if (rec.length < 2 || ant.length < 2) return []
    const a = Math.max(...ant.map((e) => e.rm)), r = Math.max(...rec.map((e) => e.rm)), pct = (r / a - 1) * 100
    return [{ id, nombre: ej.get(id)?.nombre ?? id, pct }]
  }).sort((a, b) => a.pct - b.pct)
})
/** Hay estancamiento si al menos tres ejercicios, y no menos del 40 % de los que tienen datos, llevan tres semanas sin superar su mejor marca.
    Bajando de peso, mantener la fuerza ya es lo que se busca: ahí solo cuenta perderla. */
/** Su objetivo de ritmo es bajar de peso */
const pierdePeso = (x: Expediente) => x.ficha.ritmo[1] <= 0
export function estancados(x: Expediente, ej: Ejercicios, ref: string) {
  const t = tendencias(x, ej, ref), e = t.filter((q) => q.pct < (pierdePeso(x) ? -3 : 0.5))
  return e.length >= 3 && e.length >= t.length * 0.4 ? e : []
}
/** Señales que suelen acompañar a la fatiga. No es un diagnóstico: son datos registrados que conviene comentar. */
export function senalesFatiga(x: Expediente, ej: Ejercicios, ref: string): string[] {
  const out: string[] = []
  const rev = x.revisiones.at(-1)
  if (rev && diasEntre(rev.semana, ref) <= 14) {
    if (rev.energia <= 2) out.push(`energía ${rev.energia}/5`)
    if (rev.sueno <= 2) out.push(`sueño ${rev.sueno}/5`)
    if (rev.agujetas >= 4) out.push(`agujetas ${rev.agujetas}/5`)
    if (rev.estres >= 4) out.push(`estrés ${rev.estres}/5`)
  }
  if (!enPausa(x,ref)) {
    const dias=x.dias.filter(d=>d.fecha<=ref&&d.fecha>sumar(ref,-7)&&!enPausa(x,d.fecha))
    const dieta=dias.filter(d=>d.dieta)
    if(dieta.length>=4&&dieta.filter(d=>d.dieta!=='si').length>dieta.length/2) out.push('dieta completa en '+dieta.filter(d=>d.dieta==='si').length+' de '+dieta.length+' días informados')
    const horas=dias.flatMap(d=>d.sueno??[])
    if(horas.length>=4&&horas.filter(h=>h<6).length>=3&&!out.some(t=>t.startsWith('sueño')))out.push('menos de 6 h de sueño en '+horas.filter(h=>h<6).length+' noches')
    const tensas=new Set<string>()
    for(const s of x.sesiones){
      if(!s.fin||s.traida||s.fecha>ref||s.fecha<=sumar(ref,-14)||enPausa(x,s.fecha))continue
      const plan=x.planes.find(p=>p.id===s.planId&&p.tipo==='rutina'&&p.aprobado)
      if(!plan)continue
      const items=rutinaEn(plan.contenido as Rutina,s.fecha).dias.find(d=>d.id===s.diaId)?.items??[]
      let fallos=0
      for(const i of items){
        const hechas=series(s).filter(q=>q.itemId===i.id)
        i.pauta.forEach((p,k)=>{const q=hechas[k];if(!p.amrap&&q?.ejercicioId===i.ejercicioId&&q.rir!=null&&q.rir<p.rir)fallos++})
      }
      if(fallos>=2)tensas.add(s.fecha)
    }
    if(tensas.size>=2)out.push('menos RIR del pautado en varias series de '+tensas.size+' días')
  }
  const caen = tendencias(x, ej, ref).filter((e) => e.pct <= -3)
  if (caen.length) out.push(`baja el rendimiento en ${caen.slice(0, 2).map((c) => c.nombre.toLowerCase()).join(' y ')}`)
  const ult = x.sesiones.filter((s) => s.fecha > sumar(ref, -10) && s.esfuerzo)
  if (ult.length >= 2 && ult.reduce((a, s) => a + s.esfuerzo!, 0) / ult.length >= 9) out.push('esfuerzo medio de 9 o más sobre 10')
  return out
}

export const avisos = porFicha((x: Expediente, ej: Ejercicios, ref: string): Aviso[] => {
  const a: Aviso[] = [], parado = enPausa(x, ref), /** días de los últimos `n` en los que sí se le esperaba */ activos = (n: number) => n - diasPausa(x, sumar(ref, 1 - n), ref), add = (clave: Motivo, peso: number, titulo: string, detalle: string, ir: Aviso['ir']) => a.push({ clave, peso, titulo, detalle, ir })
  const pend = x.revisiones.filter((r) => !x.respuestas.has(r.id)).at(-1)
  if (pend) add('revision', 70 + Math.min(20, diasEntre(pend.enviada.slice(0, 10), ref) * 4), 'Revisión pendiente', `Enviada ${rel(diasEntre(pend.enviada.slice(0, 10), ref))}. Espera tu respuesta.`, 'revisiones')
  const ultR = x.revisiones.at(-1)
  const plan1 = conPlanDesde(x)
  if (!pend && !parado && plan1 && activos(diasEntre(ultR?.semana ?? plan1, ref)) > 13) add('sin-revision', 35, 'No envía la revisión', ultR ? `La última es de la semana del ${ultR.semana.split('-').reverse().slice(0, 2).join('/')}.` : 'Todavía no ha enviado ninguna.', 'revisiones')
  const duele = entre(x.dias, sumar(ref, -6), ref).filter((d) => d.molestia)
  const cuenta = molestia(pend?.molestias)
  if (cuenta) add('molestia', 85, 'Cuenta una molestia', `«${cuenta.slice(0, 110)}»`, 'revisiones')
  else if (duele.length > 1) add('molestia', 66, 'Molestias varios días', `Las ha marcado ${duele.length} de los últimos 7 días${duele.at(-1)!.nota ? `. «${duele.at(-1)!.nota!.slice(0, 90)}»` : '.'}`, 'seguimiento')
  if (!x.rutina && x.ficha.servicio !== 'dieta') add('sin-plan', 60, 'Sin rutina activa', x.inicial?.enviada ? 'Ya ha respondido el cuestionario: tienes lo necesario para hacerla.' : 'Crea una rutina y apruébala para que pueda empezar.', 'rutina')
  const ult = x.sesiones.filter(entrenada).at(-1), sin = activos(diasEntre(ult?.fecha ?? plan1 ?? x.ficha.alta, ref))
  if (x.rutina && !parado && sin >= 6) add('sin-entrenos', 55 + Math.min(35, sin * 2), 'Sin entrenos', ult ? `Lleva ${sin} días sin registrar una sesión.` : `No ha registrado ninguna sesión en ${sin} días.`, 'historial')
  else {
    const ad = adherencia(x, ref, 21)
    if (ad && ad.pct < 70) add('adherencia', 50 + (70 - ad.pct) / 2, 'Baja adherencia', `${ad.hechas} de ${ad.previstas} sesiones en tres semanas (${ad.pct} %).`, 'historial')
  }
  const dt = adherenciaDieta(x, ref)
  if (dt && !parado && dt.pct < 70) add('adherencia', 45, 'La dieta se le escapa', (x.dieta?.contenido.modo ?? 'cerrada') === 'cerrada' ? `${dt.pct} % de las comidas marcadas en los últimos ${dt.dias} días con registro.` : `Se aleja de sus calorías: ${dt.pct} % de cumplimiento en ${dt.dias} días apuntados.`, 'dieta')
  const atras = x.tareas.filter((t) => t.activa && t.repetir === 'una' && t.para && t.para < ref && !hechaEn(x, t, ref))
  if (atras.length) add('tarea', 38, atras.length === 1 ? 'Tarea sin hacer' : `${atras.length} tareas sin hacer`, `${atras[0]!.titulo}. Era para el ${atras[0]!.para!.split('-').reverse().slice(0, 2).join('/')}.`, 'tareas')
  const fat = senalesFatiga(x, ej, ref)
  if (!parado && fat.length >= 2) add('fatiga', Math.min(80,60 + fat.length * 5), 'Revisar recuperación y adherencia', mayus(fat.join(', ') + '.'), 'progreso')
  const est = estancados(x, ej, ref)
  if (est.length) add('estancamiento', 40 + est.length * 2, pierdePeso(x) ? 'Pierde fuerza' : 'Estancamiento', `${pierdePeso(x) ? 'Baja más de un 3 % respecto a hace tres semanas en' : 'Tres semanas sin mejorar en'} ${est.slice(0, 3).map((e) => e.nombre.toLowerCase()).join(', ')}.`, 'progreso')
  const rp = ritmoPeso(x, ref)
  if (rp && (rp.pct < x.ficha.ritmo[0] - 0.15 || rp.pct > x.ficha.ritmo[1] + 0.15)) add('peso', 42, 'Peso fuera del ritmo', `${signo(rp.pct)} % por semana; el objetivo es de ${signo(x.ficha.ritmo[0])} a ${signo(x.ficha.ritmo[1])} %.`, x.dieta ? 'dieta' /* allí está la cuenta hecha y el borrador a un toque */ : 'progreso')
  const pc = x.medidas.length ? proximoControl(x, ref) : null
  if (pc && !parado && pc.faltan < -7) add('medidas', 32, 'Falta el control de medidas', `Era el ${pc.prevista.split('-').reverse().slice(0, 2).join('/')}, el de la semana ${pc.semana}.`, 'seguimiento')
  return a.filter((v) => !x.aplazadas.some((p) => p.clave === v.clave && p.hasta >= ref)).sort((p, q) => q.peso - p.peso)
})
const rel = (d: number) => d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
const mayus = (s: string) => s[0].toUpperCase() + s.slice(1)
export const signo = (x: number, dec = 1, n = Math.round(x * 10 ** dec) / 10 ** dec) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), dec)

// ——— Comparación entre periodos ———
export function resumenPeriodo(x: Expediente, a: string, b: string, ej: Ejercicios) {
  const ss = entre(x.sesiones, a, b).filter((s) => s.fin), semanas = (diasEntre(a, b) + 1) / 7
  const w = pesos(entre(x.dias, a, b)), rv = x.revisiones.filter((r) => r.semana >= a && r.semana <= b)
  const v = volumenHecho(ss, ej), media = (k: 'energia' | 'sueno') => rv.length ? rv.reduce((q, r) => q + r[k], 0) / rv.length : null
  return {
    sesiones: ss.length, porSemana: ss.length / semanas,
    series: ss.reduce((q, s) => q + series(s).length, 0) / semanas,
    peso: w.length ? w.reduce((q, y) => q + y.v, 0) / w.length : null,
    energia: media('energia'), sueno: media('sueno'),
    volumen: Object.fromEntries(IDS_MUSCULO.map((m) => [m, v[m] / semanas])) as Volumen,
    mejores: new Map([...new Set(ss.flatMap((s) => series(s).map((q) => q.ejercicioId)))].map((id) => [id, evolucion(ss, id, cargaDe(x, ej.get(id))).reduce((m, e) => e.rm > m.rm ? e : m)])),
  }
}

// ——— Cambios entre versiones de un plan ———
const desc = (i: ItemRutina, k = 0) => { const q = itemEn(i, k); return q.series ? resumenItem(q).replace('  ', ', ') + (q.tecnica ? `, ${TECNICAS[q.tecnica.tipo].nombre.toLowerCase()}` : '') : 'nada' }
/** «Semanas 3 a 5: » de una lista de semanas desde 0 */
const deSemanas = (ks: number[]) => { const g: [number, number][] = []; for (const k of ks) { const u = g.at(-1); if (u && u[1] === k - 1) u[1] = k; else g.push([k, k]) } return `${ks.length > 1 ? 'Semanas' : 'Semana'} ${g.map(([a, b]) => a === b ? a + 1 : b === a + 1 ? `${a + 1} y ${b + 1}` : `${a + 1} a ${b + 1}`).join(', ')}` }
/** Iguales aunque cambie el orden de las claves: guardar y volver a leer lo cambia */
const orden = (x: unknown): unknown => Array.isArray(x) ? x.map(orden) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, orden(v)])) : x
const mismoDato = (a: unknown, b: unknown) => JSON.stringify(orden(a)) === JSON.stringify(orden(b))
export function diferencias(antes: Plan['contenido'] | null, desp: Plan['contenido'], tipo: Plan['tipo'], ej: Ejercicios, al: Alimentos): string[] {
  if (!antes) return ['Primera versión del plan.']
  const out: string[] = []
  if (antes.nombre !== desp.nombre) out.push(`Pasa a llamarse «${desp.nombre}».`)
  if (tipo === 'rutina') {
    const A = antes as Rutina, B = desp as Rutina, n = (i: ItemRutina) => ej.get(i.ejercicioId)?.nombre ?? i.ejercicioId, N = semanasDe(B), mismo = N === semanasDe(A) && A.bloque?.inicio === B.bloque?.inicio
    if (!mismo && B.bloque) out.push(`${A.bloque ? 'Bloque nuevo' : 'Pasa a ser un bloque'} de ${N} semanas desde el ${corta(B.bloque.inicio)}.`)
    if (A.bloque && !B.bloque) out.push('Deja de ir por semanas: la misma pauta siempre.')
    if (mismo && JSON.stringify(A.bloque) !== JSON.stringify(B.bloque)) out.push('Cambia el objetivo de alguna semana.')
    for (const d of B.dias) {
      const v = A.dias.find((x) => x.id === d.id)
      if (!v) { out.push(`${d.nombre}: día nuevo.`); continue }
      if (v.dia !== d.dia) out.push(`${d.nombre}: cambia de día.`)
      if (v.nombre !== d.nombre) out.push(`${v.nombre} pasa a llamarse ${d.nombre}.`)
      for (const i of d.items) {
        const w = v.items.find((x) => x.id === i.id)
        if (!w) out.push(`${d.nombre}: entra ${n(i)} (${desc(i)}).`)
        else if (w.ejercicioId !== i.ejercicioId) out.push(`${d.nombre}: ${n(w)} se cambia por ${n(i)} (${desc(i)}).`)
        else {
          const van = new Map<string, number[]>()
          for (let k = 0; k < (mismo ? N : 1); k++) { const a = desc(w, k), b = desc(i, k); if (a !== b) van.set(`de ${a} a ${b}`, [...(van.get(`de ${a} a ${b}`) ?? []), k]) }
          for (const [t, ks] of van) out.push(`${d.nombre}: ${n(i)} pasa ${t}${ks.length < (mismo ? N : 1) ? `. ${deSemanas(ks)}` : ''}.`)
          if (w.descanso !== i.descanso) out.push(`${d.nombre}: descanso de ${n(i)}, de ${w.descanso} a ${i.descanso} s.`)
          if (!!w.video !== !!i.video) out.push(`${d.nombre}: ${i.video ? 'se pide vídeo de' : 'ya no hace falta vídeo de'} ${n(i)}.`)
          if ((w.nota ?? '') !== (i.nota ?? '')) out.push(`${d.nombre}: nueva indicación en ${n(i)}.`)
        }
      }
      for (const w of v.items) if (!d.items.some((i) => i.id === w.id)) out.push(`${d.nombre}: sale ${n(w)}.`)
      const o = d.items.filter((i) => v.items.some((w) => w.id === i.id)).map((i) => i.id).join(), p = v.items.filter((w) => d.items.some((i) => i.id === w.id)).map((w) => w.id).join()
      if (o !== p) out.push(`${d.nombre}: cambia el orden.`)
    }
    for (const v of A.dias) if (!B.dias.some((d) => d.id === v.id)) out.push(`Se elimina ${v.nombre}.`)
    for (const d of B.dias) { const v = A.dias.find((x) => x.id === d.id); if (v && !mismoDato(v.variantes ?? [], d.variantes ?? [])) out.push(`${d.nombre}: cambian sus otras versiones.`) }
    for (const s of B.otras ?? []) {
      const v = A.otras?.find((x) => x.id === s.id), dia = (q: typeof s) => q.dia ? DIAS[q.dia - 1]!.toLowerCase() : 'sin día fijo'
      if (!v) { out.push(`Entra ${s.nombre}, ${dia(s)}.`); continue }
      if (v.dia !== s.dia || v.hora !== s.hora) out.push(`${s.nombre}: pasa a ${dia(s)}${s.hora ? ` a las ${s.hora}` : ''}.`)
      const van = new Map<string, number[]>(); for (let k = 0; k < N; k++) { const a = pautaEn(v, k + 1), b = pautaEn(s, k + 1), t = (p: typeof a) => p.libre ? 'no toca' : resumenPauta(p, s.modalidad) || (p.minutos ? `${p.minutos} min` : 'sin pauta'); if (!mismoDato(a, b)) { const q = t(a) === t(b) ? 'cambian los detalles' : `de ${t(a)} a ${t(b)}`; van.set(q, [...(van.get(q) ?? []), k]) } }
      for (const [t, ks] of van) out.push(`${s.nombre}: ${t}${ks.length < N ? `. ${deSemanas(ks)}` : ''}.`.slice(0, 300))
      if (!mismoDato(v.variantes ?? [], s.variantes ?? [])) out.push(`${s.nombre}: cambian sus otras versiones.`)
    }
    for (const v of A.otras ?? []) if (!B.otras?.some((s) => s.id === v.id)) out.push(`Sale ${v.nombre}.`)
    if ((A.notas ?? '') !== (B.notas ?? '')) out.push('Cambian las notas generales.')
  } else {
    const A = antes as Dieta, B = desp as Dieta, n = (id: string) => al.get(id)?.nombre ?? id
    if ((A.modo ?? 'cerrada') !== (B.modo ?? 'cerrada')) out.push(`La dieta pasa de ${A.modo === 'hibrida' ? 'híbrida' : A.modo ?? 'cerrada'} a ${B.modo === 'hibrida' ? 'híbrida' : B.modo ?? 'cerrada'}.`)
    for (const d of B.dias) {
      const v = A.dias.find((x) => x.id === d.id)
      if (!v) { out.push(`${d.nombre}: día nuevo.`); continue }
      if (v.nombre !== d.nombre) out.push(`${v.nombre} pasa a llamarse ${d.nombre}.`)
      if (v.cuando !== d.cuando || (v.dias ?? []).join() !== (d.dias ?? []).join()) out.push(`${d.nombre}: cambia cuándo toca.`)
      const [a, b] = [macrosDia(v, al), macrosDia(d, al)]
      const [y, z] = [v.meta, d.meta]; if (JSON.stringify(y) !== JSON.stringify(z)) out.push(z ? `${d.nombre}: objetivo de ${num(z.kcal, 0)} kcal, ${num(z.p, 0)} P, ${num(z.h, 0)} H, ${num(z.g, 0)} G${y ? ` (antes ${num(y.kcal, 0)})` : ''}.` : `${d.nombre}: ya no lleva objetivo propio.`)
      if (!!v.libre !== !!d.libre) out.push(`${d.nombre}: ${d.libre ? 'pasa a ser día libre, elige y apunta' : 'deja de ser día libre'}.`)
      if ((v.fechas ?? []).join() !== (d.fechas ?? []).join()) out.push(`${d.nombre}: cambian sus fechas.`)
      if (!d.libre && Math.abs(b.kcal - a.kcal) >= 5) out.push(`${d.nombre}: de ${num(a.kcal, 0)} a ${num(b.kcal, 0)} kcal.`)
      for (const c of d.comidas) {
        const w = v.comidas.find((x) => x.id === c.id)
        if (!w) { out.push(`${d.nombre}: comida nueva, ${c.nombre}.`); continue }
        if (!!w.libre !== !!c.libre) out.push(`${d.nombre}, ${c.nombre}: ${c.libre ? 'pasa a ser comida libre' : 'deja de ser comida libre'}.`)
        if (w.nombre !== c.nombre) out.push(`${d.nombre}: ${w.nombre} pasa a llamarse ${c.nombre}.`)
        if ((w.nota ?? '') !== (c.nota ?? '')) out.push(`${d.nombre}, ${c.nombre}: nueva indicación.`)
        if (w.hora !== c.hora) out.push(`${d.nombre}, ${c.nombre}: pasa a las ${c.hora}.`)
        for (const i of c.items) {
          const j = w.items.find((x) => x.id === i.id)
          if (!j) out.push(`${d.nombre}, ${c.nombre}: entra ${n(i.alimentoId)} (${i.gramos} g).`)
          else if (j.alimentoId !== i.alimentoId) out.push(`${d.nombre}, ${c.nombre}: ${n(j.alimentoId)} se cambia por ${n(i.alimentoId)} (${i.gramos} g).`)
          else if (j.gramos !== i.gramos) out.push(`${d.nombre}, ${c.nombre}: ${n(i.alimentoId)}, de ${j.gramos} a ${i.gramos} g.`)
        }
        for (const j of w.items) if (!c.items.some((i) => i.id === j.id)) out.push(`${d.nombre}, ${c.nombre}: sale ${n(j.alimentoId)}.`)
      }
      for (const w of v.comidas) if (!d.comidas.some((c) => c.id === w.id)) out.push(`${d.nombre}: se quita ${w.nombre}.`)
    }
    for (const v of A.dias) if (!B.dias.some((d) => d.id === v.id)) out.push(`Se elimina ${v.nombre}.`)
    if ((A.notas ?? '') !== (B.notas ?? '')) out.push('Cambian las notas generales.')
  }
  // Lo que no tiene frase propia (una foto, el orden de las comidas) también cuenta como cambio: si no, no dejaría aprobarlo
  if (!out.length && JSON.stringify(antes) !== JSON.stringify(desp)) out.push('Cambian otros detalles del plan.')
  return out.slice(0, 60).map((s) => s.slice(0, 300))
}

/** Borrador de descarga: 40 % menos de series y dos repeticiones más en reserva */
export const descarga = (r: Rutina, fecha = hoy()): Rutina => sinBloque({ ...r, dias: r.dias.map((d) => ({ ...d, items: d.items.map((i) => conSemanas(i, [pautaDescarga(pautaDe(i, semanaBloque(r, fecha)?.k ?? 0))])) })) }, 0)

/** Progreso de un grupo muscular en una semana, solo con lo registrado: compara cada ejercicio con su último registro anterior */
export function progresoMusculo(x: Expediente, m: Musculo, l: string, ej: Ejercicios) {
  const fin = sumar(l, 6)
  const ids = [...new Set(enSemana(x.sesiones, l).flatMap((s) => series(s).map((q) => q.ejercicioId)))].filter((id) => ej.get(id)?.primarios.includes(m))
  return ids.flatMap((id) => {
    const ev = evolucion(x.sesiones, id, cargaDe(x, ej.get(id))), sem = ev.filter((e) => e.fecha >= l && e.fecha <= fin), ant = ev.filter((e) => e.fecha < l).at(-1)
    const mejor = sem.reduce((a, b) => b.rm > a.rm ? b : a)
    return [{ id, nombre: ej.get(id)!.nombre, mejor: mejor.mejor, antes: ant?.mejor ?? null, pct: ant && ant.rm && mejor.rm ? (mejor.rm / ant.rm - 1) * 100 : null }]
  }).sort((a, b) => (b.pct ?? -99) - (a.pct ?? -99))
}
export const semanaDe = lunes

// ——— Asignaciones ———
export const periodoDe = (t: Tarea, fecha: string) => t.repetir === 'una' ? 'una' : t.repetir === 'diaria' ? fecha : lunes(fecha)
export const hechaEn = (x: Expediente, t: Tarea & { id: string }, fecha: string) => x.cumplidas.get(`${t.id}:${periodoDe(t, fecha)}`)?.hecha ?? false
/** Lo que el atleta tiene que hacer hoy. Las de una vez desaparecen al día siguiente de completarlas. */
export const tareasDe = (x: Expediente, fecha: string) => x.tareas.filter((t) => t.activa && t.creada <= fecha).map((t) => ({ ...t, hecha: hechaEn(x, t, fecha) })).filter((t) => t.repetir !== 'una' || !t.hecha || x.cumplidas.get(`${t.id}:una`)!.at.slice(0, 10) >= fecha)
/** Veces cumplida en los últimos periodos cerrados y el actual */
export function cumplimiento(x: Expediente, t: Tarea & { id: string }, ref: string) {
  if (t.repetir === 'una') return { hechas: hechaEn(x, t, ref) ? 1 : 0, total: 1 }
  const paso = t.repetir === 'diaria' ? 1 : 7, ini = periodoDe(t, t.creada), fs: string[] = []
  for (let f = periodoDe(t, ref), i = 0; f >= ini && i < (paso === 1 ? 14 : 8); f = sumar(f, -paso), i++) fs.push(f)
  return { hechas: fs.filter((f) => x.cumplidas.get(`${t.id}:${f}`)?.hecha).length, total: fs.length }
}
/** Valor actual y avance de un objetivo, solo con lo registrado */
export function avance(x: Expediente, o: Objetivo): { actual: number | null; pct: number | null } {
  if (o.tipo === 'libre') return { actual: null, pct: o.estado === 'logrado' ? 100 : null }
  const actual = o.tipo === 'peso' ? mediaMovil(pesos(x.dias)).at(-1)?.v ?? null
    : Math.max(0, ...x.sesiones.flatMap(series).filter((s) => s.ejercicioId === o.ejercicioId && s.reps >= (o.reps ?? 1)).map((s) => s.kg)) || null
  if (actual === null || o.meta === undefined) return { actual, pct: null }
  const d = o.desde ?? actual
  return { actual, pct: d === o.meta ? (actual === o.meta ? 100 : 0) : Math.max(0, Math.min(100, Math.round(((actual - d) / (o.meta - d)) * 100))) }
}
/** Día en que tuvo su primer plan. Antes no hay nada que revisar. */
export const conPlanDesde = (x: Expediente) => x.planes.flatMap((p) => p.aprobado ? [iso(new Date(p.aprobado))] : []).sort()[0] ?? null
/** Semana cuya revisión toca enviar, o null si está enviada o aún no toca */
export function revisionPendiente(x: Expediente, ref: string): string | null {
  const s = diaSemana(ref) >= (x.ficha.diaRevision ?? 7) ? lunes(ref) : sumar(lunes(ref), -7), desde = conPlanDesde(x)
  return !desde || s < lunes(desde) || diasPausa(x, s, sumar(s, 6)) > 3 || x.revisiones.some((r) => r.semana === s) ? null : s
}

/** Lo que dura un día de la rutina: series, su descanso y unos 45 segundos por serie, redondeado a cinco minutos */
export const minutosDe = (items: { series: number; descanso: number }[]) => Math.round(items.reduce((a, i) => a + i.series * (i.descanso + 45), 0) / 300) * 5
/** Días del plan que ya están hechos porque la persona adelantó su sesión y dijo que valía por la de ese día. Si después cambia la rutina y ese día toca otra, se le pide. */
export const adelantados = (x: Pick<Expediente, 'cumplidas'> & Partial<Pick<Expediente, 'sesiones' | 'planes' | 'rutina'>>): ReadonlySet<string> => new Set([...(x.cumplidas?.values() ?? [])].filter((c) => c.tareaId === ADELANTA && c.hecha).map((c) => c.periodo).filter((f) => {
  if (!x.sesiones) return true
  const r = rutinaVigente({ planes: x.planes ?? [], rutina: x.rutina ?? null }, f), toca = r && planDeHoy(r, f); return !!toca && x.sesiones.some((s) => entrenada(s) && s.diaId === toca.id && s.fecha < f && s.fecha >= lunes(f))
}))
const ADELANTA = 'adelanta'
export const adelanto = (atletaId: string, fecha: string, vale: boolean, at = new Date().toISOString()) => ({ id: `${atletaId}:${ADELANTA}:${fecha}`, datos: { tareaId: ADELANTA, periodo: fecha, hecha: vale, at } })
/** Si la sesión que se hace en `f` es la de otro día que aún no ha llegado esta semana, cuál. Hacerla antes puede valer por esa o ser una de más: lo decide quien entrena. */
export function adelanta(r: Rutina, f: string, diaId: string, ya: ReadonlySet<string> = new Set()): string | null {
  if (planDeHoy(r, f)?.id === diaId) return null
  for (let n = 1; diaSemana(f) + n <= 7; n++) { const q = sumar(f, n); if (planDeHoy(r, q)?.id === diaId) return ya.has(q) ? null : q }
  return null
}
/** Qué sesión se enseña al entrar: la que está abierta, la de hoy, o la próxima que toca. Hoy y Entreno preguntan aquí para no decir cosas distintas. */
export function sesionDeTurno(r: Rutina, f: string, abierta?: string, hechaHoy?: string, ya: ReadonlySet<string> = new Set()): { id: string; cuando: 'abierta' | 'hoy' | 'proxima' | 'libre'; fecha?: string } | null {
  if (abierta && r.dias.some((d) => d.id === abierta)) return { id: abierta, cuando: 'abierta' }
  const hoyToca = planDeHoy(r, f); if (hoyToca && hoyToca.id !== hechaHoy && !ya.has(f)) return { id: hoyToca.id, cuando: 'hoy', fecha: f }
  for (let n = 1; n <= 7; n++) { const q = sumar(f, n), d = ya.has(q) ? null : planDeHoy(r, q); if (d) return { id: d.id, cuando: 'proxima', fecha: q } }
  return r.dias[0] ? { id: r.dias[0].id, cuando: 'libre' } : null
}
