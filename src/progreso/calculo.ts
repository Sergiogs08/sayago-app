import { cargaDe, fuerzaDe, kilosDe, series, type Carga, type Ejercicios, type Expediente } from '../dominio/analisis.ts'
import { lunes, sumar } from '../dominio/fechas.ts'
import { enPausa } from '../dominio/pausas.ts'
import type { Criterio, Ejercicio, Musculo, Pausa, Plantilla, Serie } from '../dominio/tipos.ts'

/* Todo sale de las sesiones guardadas y no se guarda nada aparte: corregir o borrar una serie corrige también los puntos, los rangos y los trofeos,
   y en dos móviles sale siempre lo mismo. */

export interface Cerrada { id: string; fecha: string; plan: string; dia: string; completa: boolean; /** semana entera pasada de una hoja: se sabe la semana, no el día */ traida: boolean; filas: Serie[] }
/** Sesiones terminadas y con alguna serie, de antigua a reciente. Lo abierto, lo futuro y lo borrado no cuenta. */
export const cerradas = (ss: Expediente['sesiones'], ref: string): Cerrada[] => {
  const vistas = new Set<string>()
  return [...ss].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio).flatMap((s) => {
    if (!s.fin || s.fecha > ref || vistas.has(s.id)) return []
    vistas.add(s.id); const filas = series(s).filter((q) => Number.isFinite(q.kg) && q.kg >= 0)
    return filas.length ? [{ id: s.id, fecha: s.fecha, plan: s.planId, dia: s.diaId, completa: s.previstas > 0 && filas.length >= s.previstas, traida: !!s.traida, filas }] : []
  })
}

// ——— Constancia, puntos y trofeos ———
/** Semanas seguidas entrenando. La que está en curso no la corta, y una semana entera de pausa la conserva sin sumar. */
export function continuidad(semanas: Set<string>, ref: string, pausas: readonly Pick<Pausa, 'desde' | 'hasta'>[] = []) {
  const ini = [...semanas].sort()[0], actual = lunes(ref); let racha = 0, mejor = 0
  if (ini) for (let f = ini; f <= actual; f = sumar(f, 7)) {
    if (semanas.has(f)) mejor = Math.max(mejor, ++racha)
    else if (f !== actual && !Array.from({ length: 7 }, (_, i) => sumar(f, i)).every((q) => pausas.some((p) => p.desde <= q && p.hasta >= q))) racha = 0
  }
  return { racha, mejor }
}
export const PUNTOS = { dia: 100, semana: 200, nivel: 1000 } as const
export type Familia = 'dias' | 'racha' | 'banca'
export interface Trofeo { id: string; nombre: string; familia: Familia; /** bronce, plata u oro */ grado: 0 | 1 | 2; v: number; meta: number; /** cuándo se consiguió */ fecha: string | null }
const TROFEOS: [string, Familia, 0 | 1 | 2, number][] = [
  ['Primer paso', 'dias', 0, 1], ['En marcha', 'dias', 0, 10], ['Medio siglo', 'dias', 1, 50], ['Veterano', 'dias', 1, 100], ['Doble centena', 'dias', 2, 200], ['Leyenda', 'dias', 2, 500],
  ['Dos seguidas', 'racha', 0, 2], ['Un trimestre', 'racha', 1, 13], ['Un año', 'racha', 2, 52],
  ['Club 100', 'banca', 0, 100], ['Club 140', 'banca', 1, 140], ['Club 200', 'banca', 2, 200],
]
export const UNIDAD: Record<Familia, string> = { dias: 'días entrenados', racha: 'semanas seguidas', banca: 'kg en press banca' }
export interface Carrera { racha: number; mejorRacha: number; dias: number; semanas: number; xp: number; nivel: number; /** puntos dentro del nivel */ en: number; trofeos: Trofeo[] }
/** 100 puntos por día entrenado y 200 por semana con al menos un entreno. No dan más por hacer más series: premiar el exceso sería premiar una lesión. */
/** Conserva los puntos históricos. Desde el siguiente lunes solo puntúa una vez cada día de rutina por semana. */
export function puntosDias(ss:Cerrada[],desde=''){
  const sesiones=new Set<string>(),fechas=new Set<string>()
  for(const s of ss){
    const clave=JSON.stringify([lunes(s.fecha),s.plan,s.dia])
    if(s.fecha>='2026-12-28'&&s.dia&&sesiones.has(clave))continue
    sesiones.add(clave)
    if(s.fecha>=desde)fechas.add(s.fecha)
  }
  return fechas.size*PUNTOS.dia
}
export function carrera(ss: Cerrada[], ref: string, pausas: readonly Pick<Pausa, 'desde' | 'hasta'>[] = []): Carrera {
  const fechas = [...new Set(ss.map((s) => s.fecha))], semanas = new Set(fechas.map(lunes)), { racha, mejor } = continuidad(semanas, ref, pausas), xp = puntosDias(ss) + semanas.size * PUNTOS.semana
  let banca = 0; const cuando: Record<string, string> = {}
  for (const s of ss) for (const q of s.filas) if (q.ejercicioId === 'press-banca' && q.kg > banca) { for (const [n, f, , m] of TROFEOS) if (f === 'banca' && banca < m && q.kg >= m) cuando[n] = s.fecha; banca = q.kg }
  const orden = [...semanas].sort(), logra = (f: Familia, m: number, n: string) => f === 'dias' ? fechas[m - 1] ?? null : f === 'banca' ? cuando[n] ?? null : mejor < m ? null : orden.find((q) => continuidad(new Set(orden.filter((w) => w <= q)), q, pausas).mejor >= m) ?? null
  return { racha, mejorRacha: mejor, dias: fechas.length, semanas: semanas.size, xp, nivel: 1 + Math.floor(xp / PUNTOS.nivel), en: xp % PUNTOS.nivel, trofeos: TROFEOS.map(([nombre, familia, grado, meta]) => ({ id: nombre, nombre, familia, grado, meta, v: familia === 'dias' ? fechas.length : familia === 'racha' ? mejor : banca, fecha: logra(familia, meta, nombre) })) }
}
// ——— Historial de un ejercicio ———
export interface Fila { id: string; fecha: string; plan: string; filas: Serie[]; mejor: Serie; valor: number; /** qué récord fue */ marca: '' | 'serie' | 'carga' | 'repeticiones'; premiada: Serie }
export const ESCALA = [0, 5, 10, 20, 35, 50] as const
export interface Historia { filas: Fila[]; records: number; /** % de mejora sobre el primer día; null si no se puede comparar */ pct: number | null; /** 1 a 6 */ paso: number; sigue: number | null }
export function historia(ss: Cerrada[], e: Ejercicio, x: Pick<Expediente, 'dias'>): Historia {
  const c = cargaDe(x, e), val = (q: Serie) => fuerzaDe(q, c), cargas = new Set<number>(), reps = new Map<number, number>()
  let sabe = true, max = -Infinity, peso = -Infinity, ini = 0, records = 0
  const filas = ss.flatMap((s): Fila[] => {
    const qs = s.filas.filter((q) => q.ejercicioId === e.id); if (!qs.length) return []
    const mejor = qs.reduce((a, b) => val(b) > val(a) ? b : a), kg = Math.max(...qs.map((q) => q.kg)); cargas.add(mejor.kg); sabe &&= c.de(mejor.kg) > 0
    const masReps = qs.find((q) => reps.has(q.kg) && q.reps > reps.get(q.kg)!)
    const marca: Fila['marca'] = max === -Infinity ? '' : (cargas.size === 1 || sabe) && val(mejor) > max + 1e-6 ? 'serie' : !c.ayuda && kg > peso ? 'carga' : masReps ? 'repeticiones' : ''
    const premiada = marca === 'carga' ? qs.find((q) => q.kg === kg)! : marca === 'repeticiones' ? masReps! : mejor
    if (marca) records++; for (const q of qs) reps.set(q.kg, Math.max(reps.get(q.kg) ?? 0, q.reps))
    if (max === -Infinity) ini = val(mejor); max = Math.max(max, val(mejor)); peso = Math.max(peso, kg)
    return [{ id: s.id, fecha: s.fecha, plan: s.plan, filas: qs, mejor, valor: val(mejor), marca, premiada }]
  }), pct = filas.length && ini > 0 && (sabe || cargas.size === 1) ? (max / ini - 1) * 100 : null, paso = pct === null ? 0 : ESCALA.filter((v) => v <= pct + 1e-6).length
  return { filas, records, pct, paso, sigue: ESCALA[paso] ?? null }
}
/** Seis escalones medidos contra el primer día de cada uno. No salen de ninguna tabla ni de nadie más. */
export const PASOS = ['Base', 'Arranque', 'Impulso', 'Ascenso', 'Salto', 'Transformación'] as const
export interface Avance { e: Ejercicio; de: number; a: number; serie: Serie; pct: number; siguiente: number | null }
/** Lo que cambia al guardar una serie: solo si con ella se cruza un escalón al que ninguna otra había llegado. El primer día no se celebra: marca el punto de partida. */
export function avanza(x: Pick<Expediente, 'sesiones' | 'dias'>, sesion: Expediente['sesiones'][number], s: Serie, e: Ejercicio, ref: string): Avance | null {
  const h = historia(cerradas(x.sesiones.filter((q) => q.id !== sesion.id), ref), e, x); if (h.pct === null) return null
  const c = cargaDe(x, e), ini = h.filas[0]!.valor, v = fuerzaDe(s, c); if (c.de(s.kg) <= 0 && h.filas.some((f) => f.mejor.kg !== s.kg)) return null
  const hoy_ = Object.values(sesion.series).filter((q) => q.id !== s.id && !q.borrada && q.ejercicioId === e.id).map((q) => fuerzaDe(q, c)), en = (k: number) => ESCALA.filter((q) => q <= (k / ini - 1) * 100 + 1e-6).length
  const de = Math.max(h.paso, ...hoy_.map(en)), a = en(v); return a > de && a > 1 ? { e, de, a, serie: s, pct: (v / ini - 1) * 100, siguiente: ESCALA[a] ?? null } : null
}
/** Las series con el mismo peso que la última, para ver subir las repeticiones a carga igual */
export function aIgualCarga(filas: Fila[], n = 8) {
  const u = filas.at(-1)?.mejor; if (!u) return []
  return filas.flatMap((f) => { const g = f.filas.filter((q) => q.kg === u.kg); return g.length ? [{ fecha: f.fecha, s: g.reduce(tope) }] : [] }).slice(-n)
}

// ——— Fantasma: tú contra ti ———
const tope = (a: Serie, b: Serie) => b.reps > a.reps || (b.reps === a.reps && (b.rir ?? -1) > (a.rir ?? -1)) ? b : a
export type Modo = 'ultima' | 'mejor'
export interface Fantasma { fecha: string; series: Serie[] }
/** Contra quién se compite: el último día que hizo el ejercicio, o el día de su mejor serie */
export function fantasma(filas: Fila[], modo: Modo): Fantasma | null { const f = modo === 'ultima' ? filas.at(-1) : filas.reduce<Fila | null>((a, b) => !a || b.valor > a.valor ? b : a, null); return f ? { fecha: f.fecha, series: f.filas } : null }
export type Duelo = 'gana' | 'pierde' | 'igual' | 'distinto'
/** Compara dos series sin hacer trampas: más repeticiones a costa de menos reserva no es ganar, es apretar más. Sin RIR apuntado, deciden peso y repeticiones. */
export function duelo(a: Serie, b: Serie, c: Carga): Duelo {
  const d = fuerzaDe(b, c) - fuerzaDe(a, c), reps = b.reps - a.reps, igual = Math.abs(d) < 1e-6, rir = a.rir !== null && b.rir !== null ? b.rir - a.rir : 0
  if (igual) return rir > 0 ? 'gana' : rir < 0 ? 'distinto' : 'igual'
  if (a.kg === b.kg) return d > 0 ? (rir < 0 && -rir >= reps ? 'distinto' : 'gana') : rir > 0 && rir >= -reps ? 'distinto' : 'pierde'
  return d > 0 ? 'gana' : 'pierde'
}
/** Repeticiones que hacen falta con `kg` para ganar esa serie. null si con ese peso no tiene sentido comparar. */
export function paraGanar(a: Serie, kg: number, c: Carga): number | null {
  const mio = c.de(kg), suyo = c.de(a.kg); if (kg === a.kg) return a.reps + 1
  if (mio <= 0 || suyo <= 0 || mio / suyo > 1.2 || mio / suyo < 0.8) return null
  const n = Math.floor((fuerzaDe(a, c) / mio - 1) * 30 + 1e-6) + 1; return n >= 1 && n <= 25 ? n : null
}
/** Marcador de la carrera: serie a serie, hasta donde va el que entrena */
export function marcador(f: Fantasma, hoy: Serie[], c: Carga) {
  const xs = hoy.map((b, i) => { const a = f.series[i]; return a ? duelo(a, b, c) : null }), n = Math.min(hoy.length, f.series.length), kg = (q: Serie[]) => q.reduce((t, s) => t + Math.max(0, c.de(s.kg)) * s.reps, 0)
  return { series: xs, gana: xs.filter((q) => q === 'gana').length, pierde: xs.filter((q) => q === 'pierde').length, /** kilos por repeticiones a la misma altura del ejercicio */ ventaja: kg(hoy.slice(0, n)) - kg(f.series.slice(0, n)), reps: hoy.slice(0, n).reduce((t, s) => t + s.reps, 0) - f.series.slice(0, n).reduce((t, s) => t + s.reps, 0), hechas: n, total: f.series.length }
}

// ——— Laboratorio: un bloque frente a otro ———
export interface Tramo { desde: string; hasta: string; sesiones: number; series: number; porDia: number; rir: number | null; conRir: number; mejor: Serie; valor: number }
/** `semanas` 0 compara los dos últimos planes; si no, dos periodos seguidos de esas semanas */
export function comparar(filas: Fila[], semanas: number, ref: string): [Tramo | null, Tramo | null] {
  const planes: string[] = []; for (const f of filas) { const i = planes.indexOf(f.plan); if (i >= 0) planes.splice(i, 1); planes.push(f.plan) } // por orden de último uso
  const corte = sumar(ref, 1 - semanas * 7), ini = sumar(corte, -semanas * 7)
  const de = (i: 0 | 1): Tramo | null => {
    const g = filas.filter((f) => semanas ? i ? f.fecha >= corte : f.fecha >= ini && f.fecha < corte : f.plan === planes.at(i - 2) && (i || planes.length > 1)); if (!g.length) return null
    const m = g.reduce((a, b) => b.valor > a.valor ? b : a), s = g.flatMap((f) => f.filas), r = s.flatMap((q) => q.rir === null ? [] : [q.rir])
    return { desde: g[0]!.fecha, hasta: g.at(-1)!.fecha, sesiones: g.length, series: s.length, porDia: s.length / new Set(g.map((f) => f.fecha)).size, rir: r.length ? r.reduce((a, b) => a + b, 0) / r.length : null, conRir: r.length, mejor: m.mejor, valor: m.valor }
  }
  return [de(0), de(1)]
}

// ——— Mapa muscular: seis semanas ———
export interface SemanaMusculo { inicio: string; directas: number; indirectas: number; dias: number }
export function seisSemanas(ss: Cerrada[], ej: Ejercicios, m: Musculo, ref: string, n = 6): SemanaMusculo[] {
  const l = lunes(ref); return Array.from({ length: n }, (_, i) => {
    const a = sumar(l, (i - n + 1) * 7), b = sumar(a, 6), dias = new Set<string>(); let directas = 0, indirectas = 0
    for (const s of ss) if (s.fecha >= a && s.fecha <= b) for (const q of s.filas) { const e = ej.get(q.ejercicioId); if (e?.primarios.includes(m)) { directas++; dias.add(s.fecha) } else if (e?.secundarios.includes(m)) indirectas++ }
    return { inicio: a, directas, indirectas, dias: dias.size }
  })
}

// ——— Coach DNA: el criterio del preparador ———
export const CRITERIO: Criterio = { sesiones: 3, caida: 2, rir: 0 }
type ConPara = Extract<Plantilla, { tipo: 'criterio' }>
/** Manda lo más concreto: el del ejercicio en ese cliente, luego el del cliente, luego el general */
export const criterioDe = (ps: readonly Plantilla[], atletaId: string, ejercicioId?: string): { c: Criterio; de: 'ejercicio' | 'cliente' | 'general' | 'serie' } => {
  const cs = ps.filter((p): p is ConPara & { nombre: string; creada: string } => p.tipo === 'criterio'), a = ejercicioId && cs.find((p) => p.para?.atletaId === atletaId && p.para.ejercicioId === ejercicioId), b = cs.find((p) => p.para?.atletaId === atletaId && !p.para.ejercicioId), g = cs.find((p) => !p.para)
  return a ? { c: a.criterio, de: 'ejercicio' } : b ? { c: b.criterio, de: 'cliente' } : g ? { c: g.criterio, de: 'general' } : { c: CRITERIO, de: 'serie' }
}
export interface Lectura { tono: 'mira' | 'sube' | 'nada'; /** de qué va, para juntar los ejercicios a los que les pasa lo mismo */ que?: 'margen' | 'cae' | 'clavado' | 'limite'; t: string }
/** Solo describe lo registrado con el criterio elegido. No toca el plan ni adivina por qué. */
export function lecturas(filas: Fila[], c: Criterio): Lectura[] {
  const v = filas.slice(-c.sesiones); if (v.length < c.sesiones) return [{ tono: 'nada', t: `Faltan ${c.sesiones - v.length === 1 ? 'una sesión' : `${c.sesiones - v.length} sesiones`} para mirarlo con tu criterio.` }]
  const a = v[0]!.mejor, o = v.slice(1).map((f) => f.mejor), r: Lectura[] = []
  if (o.every((q) => q.kg === a.kg)) {
    if (o.every((q) => q.reps <= a.reps - c.caida)) r.push({ tono: 'mira', que: 'cae', t: `Pierde ${a.reps - Math.max(...o.map((q) => q.reps))} repeticiones o más con el mismo peso en ${c.sesiones} sesiones.` })
    else if (o.every((q) => q.reps === a.reps)) r.push(a.rir !== null && o.every((q) => q.rir !== null && q.rir > a.rir!) ? { tono: 'sube', que: 'margen', t: 'Hace las mismas repeticiones con más reserva: tiene margen para subir.' } : { tono: 'mira', que: 'clavado', t: `Lleva ${c.sesiones} sesiones clavado en ${a.reps} repeticiones con el mismo peso.` })
  }
  if (v.every((f) => f.mejor.rir !== null && f.mejor.rir <= c.rir)) r.push({ tono: 'mira', que: 'limite', t: `Todas sus mejores series acaban en RIR ${c.rir}${c.rir ? ' o menos' : ''}.` })
  const sin = v.filter((f) => f.mejor.rir === null).length; if (sin) r.push({ tono: 'nada', t: `${sin === 1 ? 'Una sesión no lleva' : `${sin} sesiones no llevan`} RIR: el esfuerzo no se puede valorar.` })
  return r.length ? r : [{ tono: 'nada', t: 'Nada que revisar con tu criterio.' }]
}

// ——— Resumen del periodo ———
export interface Resumen {
  desde: string; hasta: string; sesiones: number; dias: string[]; series: number; reps: number; kilos: number; ejercicios: number; musculos: [Musculo, number][]; oro: Partial<Record<Musculo, number>>
  records: { e: Ejercicio; s: Serie; fecha: string }[]; /** el que más ha subido entre la primera y la mejor sesión del periodo */ sube: { e: Ejercicio; de: Serie; a: Serie; pct: number } | null
  /** la serie con más kilos */ pesada: { e: Ejercicio; s: Serie } | null; /** el entreno con más kilos */ gorda: { fecha: string; kilos: number } | null; semanas: number; racha: number; xp: number; antes: { dias: number; series: number; kilos: number } | null
}
export function resumen(x: Expediente, ej: Ejercicios, desde: string, hasta: string): Resumen | null {
  const todas = cerradas(x.sesiones, hasta), ss = todas.filter((s) => s.fecha >= desde); if (!ss.length) return null
  const filas = ss.flatMap((s) => s.filas), mus = new Map<Musculo, number>(); for (const q of filas) ej.get(q.ejercicioId)?.primarios.forEach((m) => mus.set(m, (mus.get(m) ?? 0) + 1))
  const musculos = [...mus].sort((a, b) => b[1] - a[1]), alto = musculos[0]?.[1] ?? 1, dias = [...new Set(ss.map((s) => s.fecha))], semanas = new Set(dias.map(lunes)).size
  const ids = [...new Set(filas.map((q) => q.ejercicioId))], records: Resumen['records'] = []; let sube: Resumen['sube'] = null, pesada: Resumen['pesada'] = null
  for (const id of ids) {
    const e = ej.get(id); if (!e) continue
    const h = historia(todas, e, x), en = h.filas.filter((f) => f.fecha >= desde), m = en.filter((f) => f.marca === 'serie' || f.marca === 'carga').at(-1); if (m) records.push({ e, s: m.premiada, fecha: m.fecha })
    const a = en[0], b = en.reduce<Fila | undefined>((p, q) => !p || q.valor > p.valor ? q : p, undefined), pct = a && b && a.valor > 0.5 ? (b.valor / a.valor - 1) * 100 : 0
    if (a && b && pct > (sube?.pct ?? 0.5) && pct < 200) sube = { e, de: a.mejor, a: b.mejor, pct }
    if (e.equipo === 'barra' || e.equipo === 'mancuernas') for (const f of en) for (const q of f.filas) if (q.kg > (pesada?.s.kg ?? 0)) pesada = { e, s: q }
  }
  const largo = Math.round((+new Date(hasta + 'T12:00') - +new Date(desde + 'T12:00')) / 864e5) + 1, pa = sumar(desde, -largo), pb = sumar(desde, -1), previas = todas.filter((s) => s.fecha >= pa && s.fecha <= pb), porDia = dias.map((f) => ({ fecha: f, kilos: kilosDe(ss.filter((s) => s.fecha === f).flatMap((s) => s.filas), ej) }))
  return {
    desde, hasta, sesiones: ss.length, dias, series: filas.length, reps: filas.reduce((a, q) => a + q.reps + (q.extra ?? 0), 0), kilos: kilosDe(filas, ej), ejercicios: ids.length, musculos, oro: Object.fromEntries(musculos.map(([m, n]) => [m, Math.max(0.35, n / alto)])),
    records: records.sort((a, b) => b.s.kg - a.s.kg), sube, pesada, gorda: porDia.reduce<Resumen['gorda']>((a, b) => !a || b.kilos > a.kilos ? b : a, null), semanas, racha: carrera(todas, hasta, x.pausas).racha, xp: puntosDias(todas,desde) + semanas * PUNTOS.semana,
    antes: previas.length ? { dias: new Set(previas.map((s) => s.fecha)).size, series: previas.reduce((a, s) => a + s.filas.length, 0), kilos: kilosDe(previas.flatMap((s) => s.filas), ej) } : null,
  }
}
/** Reto de la semana: los días de la rutina, cada uno una vez y con todas sus series */
export function reto(x: Expediente, dias: readonly { id: string }[], ss: Cerrada[], ref: string) {
  if (!x.rutina || !dias.length || enPausa(x, ref)) return null
  const l = lunes(ref), hechos = dias.filter((d) => ss.some((s) => s.fecha >= l && s.plan === x.rutina!.id && s.dia === d.id && s.completa)).length; return { hechos, de: dias.length }
}
