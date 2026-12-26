import { continuidad, referencia, resultado } from './criterios.ts'
import { cargaDe, fuerzaDe, series, type Expediente } from '../dominio/analisis.ts'
import { lunes, sumar } from '../dominio/fechas.ts'
import type { Ejercicio, Serie } from '../dominio/tipos.ts'

type Cerrada = { id: string; fecha: string; plan: string; dia:string; completa:boolean; filas: Serie[] }

export function cerradas(ss: Expediente['sesiones'], hoy: string): Cerrada[] {
  const vistas = new Set<string>()
  return [...ss].sort((a,b) => a.fecha.localeCompare(b.fecha) || a.inicio-b.inicio).flatMap(s => {
    if (!s.fin || s.fecha > hoy || vistas.has(s.id)) return []
    vistas.add(s.id)
    const filas = series(s).filter(q => Number.isFinite(q.kg) && q.kg >= 0 && Number.isInteger(q.reps))
    return filas.length ? [{ id: s.id, fecha: s.fecha, plan: s.planId, dia:s.diaId, completa:s.previstas>0 && filas.length>=s.previstas, filas }] : []
  })
}

/** Una semana activa requiere una sesión terminada. La semana en curso no corta la racha. */
export function carrera(ss: Cerrada[], hoy: string, pausas: Parameters<typeof continuidad>[2] = []) {
  const semanas = new Set(ss.map(s => lunes(s.fecha)))
  const {mejor,racha}=continuidad(semanas,hoy,pausas)
  const dias = new Set(ss.map(s => s.fecha)).size
  const xp = dias * 100 + semanas.size * 200
  const bancaKg = ss.reduce((max,s) => s.filas.reduce((k,q) => q.ejercicioId === 'press-banca' ? Math.max(k,q.kg) : k,max),0)
  const hitos = [
    ['Primer paso', dias, 1], ['En marcha', dias, 10], ['Veterano', dias, 100],
    ['Dos seguidas', mejor, 2], ['Un trimestre', mejor, 13], ['Un año', mejor, 52],
    ['Club 100', bancaKg, 100], ['Élite', bancaKg, 140], ['Olympia', bancaKg, 200],
    ['Medio siglo', dias, 50], ['Doble centena', dias, 200], ['Leyenda', dias, 500]
  ] as const
  return { racha, xp, bancaKg, nivel: 1 + Math.floor(xp / 1000), hitos }
}

const meta = [0, 5, 10, 20, 35, 50]
export function historial(ss: Cerrada[], e: Ejercicio, x: Pick<Expediente, 'dias'>) {
  const carga = cargaDe(x, e)
  const puntos = (q: Serie) => fuerzaDe(q, carga)
  const asistencia = carga.ayuda || /asistid/i.test(e.nombre)
  const referencias = new Set<number>()
  let cargaConocida = true
  let max = -Infinity, peso = -Infinity, inicial = 0, records = 0
  const reps = new Map<number, number>()
  const filas = ss.flatMap(s => {
    const qs = s.filas.filter(q => q.ejercicioId === e.id)
    if (!qs.length) return []
    const mejor = qs.reduce((a,b) => puntos(b) > puntos(a) ? b : a)
    const kg = Math.max(...qs.map(q => q.kg))
    referencias.add(mejor.kg)
    cargaConocida &&= carga.de(mejor.kg) > 0
    const comparable = referencias.size === 1 || cargaConocida
    const marca = max === -Infinity ? '' : comparable && puntos(mejor) > max + 1e-6 ? 'serie'
      : !asistencia && kg > peso ? 'carga'
      : qs.some(q => reps.has(q.kg) && q.reps > reps.get(q.kg)!) ? 'repeticiones' : ''
    const premiada = marca === 'carga' ? qs.find(q => q.kg === kg)! :
      marca === 'repeticiones' ? qs.find(q => reps.has(q.kg) && q.reps > reps.get(q.kg)!)! : mejor
    if (marca) records++
    for (const q of qs) reps.set(q.kg, Math.max(reps.get(q.kg) ?? 0, q.reps))
    if (max === -Infinity) inicial = puntos(mejor)
    max = Math.max(max, puntos(mejor))
    peso = Math.max(peso, kg)
    return [{ ...s, filas: qs, mejor, marca, premiada, valor: puntos(mejor) }]
  })
  // Sin peso corporal conocido, cambiar de asistencia no permite deducir una mejora.
  const comparable = filas.length && (cargaConocida || referencias.size === 1)
  const pct = comparable ? (max / inicial - 1) * 100 : null
  const rango = pct === null ? 0 : meta.filter(v => v <= pct + 1e-6).length
  return { filas, records, pct, rango, siguiente: meta[rango] }
}

type Fila = ReturnType<typeof historial>['filas'][number]
export function ghost(filas: Fila[], personal: boolean) {
  const hoy = filas.at(-1)
  if (!hoy) return
  const mejor = (a: Serie, b: Serie) => b.reps > a.reps ||
    (b.reps === a.reps && (b.rir ?? -1) > (a.rir ?? -1)) ? b : a
  for (const kg of new Set([hoy.mejor.kg, ...hoy.filas.map(q => q.kg)])) {
    const ref=referencia(filas.slice(0,-1),hoy.mejor.ejercicioId,kg,personal)
    if(!ref) continue
    const a=ref.serie, b=hoy.filas.filter(q=>q.kg===kg).reduce(mejor)
    return {a,b,fecha:ref.fecha,...resultado(a,b)}

  }
}

export function comparar(filas: Fila[], porPlan: boolean, semanas: number, fecha: string) {
  const planes = [...new Set(filas.map(f => f.plan).filter(Boolean).reverse())].reverse()
  const corte = sumar(fecha, 1 - semanas * 7), inicio = sumar(corte, -semanas * 7)
  return [0,1].map(i => {
    const grupo = filas.filter(f => porPlan ? f.plan === planes.at(i - 2)
      : i ? f.fecha >= corte : f.fecha >= inicio && f.fecha < corte)
    if (!grupo.length) return null
    const mejor = grupo.reduce((a,b) => b.valor > a.valor ? b : a)
    const series=grupo.flatMap(f=>f.filas)
    const esfuerzo=series.flatMap(q=>q.rir===null?[]:[q.rir])
    const dias=new Set(grupo.map(f=>f.fecha)).size
    const media=esfuerzo.length?esfuerzo.reduce((t,v)=>t+v,0)/esfuerzo.length:null
    return { dias, media, registradas:esfuerzo.length, desde: grupo[0].fecha, hasta: grupo.at(-1)!.fecha, plan: mejor.plan,
      sesiones: grupo.length, series: grupo.reduce((n,f) => n + f.filas.length, 0), mejor: mejor.mejor }
  })
}

export function revision(filas: Fila[], n: number, umbral: number) {
  const ultimas = filas.slice(-n)
  if (ultimas.length < n) return 'Faltan sesiones para evaluar esta regla.'
  if (new Set(ultimas.map(f => f.mejor.kg)).size !== 1) return 'Cargas distintas. Compara las series en Ghost.'
  const base = ultimas[0].mejor.reps
  if (ultimas.slice(1).every(f => f.mejor.reps <= base - umbral))
    return 'Revisar con el atleta la ejecución, el esfuerzo y el descanso antes de ajustar la pauta.'
  if (ultimas.every(f => f.mejor.reps === base)) return 'Repeticiones estables. Revisa el RIR antes de subir carga.'
  return 'Sin caída sostenida según esta regla.'
}

export function resumen(ss: Cerrada[], desde: string, hasta: string) {
  const periodo = ss.filter(s => s.fecha >= desde && s.fecha <= hasta)
  const total = periodo.reduce((n,s) => n + s.filas.length, 0)
  const ejercicios = new Set(periodo.flatMap(s => s.filas.map(q => q.ejercicioId))).size
  return ['SAYAGO · ' + desde + ' — ' + hasta, periodo.length + (periodo.length === 1 ? ' sesión' : ' sesiones'),
    total + (total === 1 ? ' serie' : ' series'), ejercicios + (ejercicios === 1 ? ' ejercicio' : ' ejercicios')].join('\n')
}

/** Hitos de juego para banca plana con barra. No usan estimaciones de 1RM. */
export const banca = [[0,'Inicio'],[70,'Intermedio'],[100,'Avanzado'],[120,'Experto'],[140,'Élite'],[170,'Legendario'],[200,'Olympia']] as const
export const grado = (kg: number) => banca.findLastIndex(([min]) => kg >= min)
export function ascenso(e: Ejercicio, s: Serie, ss: Expediente['sesiones']) {
  if (e.id !== 'press-banca' || e.equipo !== 'barra' || s.reps < 1 || !Number.isFinite(s.kg)) return ''
  const i = grado(s.kg)
  if (i < 1 || ss.some(f => series(f).some(q => q.ejercicioId === e.id && q.id !== s.id && q.kg >= banca[i][0]))) return ''
  return 'Rango ' + banca[i][1] + ' en banca · ' + s.kg + ' kg'
}

export function tendencia(filas: Fila[]) {
  const actual = filas.at(-1)?.mejor
  if (!actual) return []
  return filas.flatMap(f => {
    const grupo = f.filas.filter(s => s.kg === actual.kg)
    if (!grupo.length) return []
    const top = grupo.reduce((a,b) => a.reps > b.reps || (a.reps === b.reps && (a.rir ?? -1) >= (b.rir ?? -1)) ? a : b)
    return [{fecha:f.fecha, ...top}]
  }).slice(-8)
}

export function regla(clave: string): [number, number] {
  try {
    const [n,u] = JSON.parse(localStorage.getItem(clave) ?? '[]')
    if ([3,4,5].includes(n) && [1,2,3].includes(u)) return [n,u]
  } catch { /* almacenamiento restringido */ }
  return [3,2]
}
