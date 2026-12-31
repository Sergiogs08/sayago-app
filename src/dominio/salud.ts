import type { Expediente } from './analisis.ts'
import type { Conexion, Dia, EntrenoSalud, Extra, Fuente, Salud } from './tipos.ts'
import { diasEntre, hoy, num, sumar } from './fechas.ts'

/* Datos de Apple Salud y Health Connect.
   Van en su propio registro, uno por día, y nunca se escriben encima del diario: `rellena` completa solo lo que la persona no ha apuntado.
   Por eso lo que corrige a mano manda siempre, y un día sin dato sigue siendo un día sin dato, no un cero. */

export type Grupo = 'basico' | 'esfuerzo' | 'comida' | 'cuerpo'
export interface Metrica { id: string; t: string; /** para qué se pide: se lee antes de aceptar */ para: string; u: string; dec: number; min: number; max: number; grupo: Grupo; /** claves que trae en el resumen del día */ trae: string[] }
const m = (id: string, grupo: Grupo, t: string, para: string, u: string, dec: number, min: number, max: number, trae = [id]): Metrica => ({ id, grupo, t, para, u, dec, min, max, trae })
export const METRICAS: readonly Metrica[] = [
  m('pasos', 'basico', 'Pasos', 'Ver tu actividad de cada día sin que la apuntes.', '', 0, 1, 150000),
  m('peso', 'basico', 'Peso', 'Seguir la media de la semana, que es lo que ajusta tu dieta.', 'kg', 2, 25, 350),
  m('sueno', 'basico', 'Sueño', 'Saber si descansas lo suficiente para lo que entrenas.', 'h', 1, 0.2, 24, ['sueno', 'profundo', 'rem', 'ligero']),
  m('entrenos', 'basico', 'Entrenamientos', 'Contar el cardio que haces fuera de la app: duración, distancia y pulso medio.', '', 0, 0, 40),
  m('fcr', 'basico', 'Pulso en reposo', 'Compararlo con el tuyo de siempre para ver cómo recuperas.', 'lpm', 0, 25, 150),
  m('distancia', 'basico', 'Distancia', 'Completar los pasos cuando caminas o corres. En Android cuenta también la bici.', 'km', 2, 0.01, 300),
  m('activas', 'esfuerzo', 'Calorías activas', 'Ver si te mueves más o menos que otras semanas. Es una estimación.', 'kcal', 0, 1, 15000),
  m('basal', 'esfuerzo', 'Gasto en reposo', 'Contexto para tu dieta. Es una estimación del dispositivo.', 'kcal', 0, 300, 6000),
  m('hrv', 'esfuerzo', 'Variabilidad del pulso', 'Compararla con la tuya de siempre, medida igual.', 'ms', 0, 3, 400),
  m('fcs', 'esfuerzo', 'Pulso durmiendo', 'Ver cambios que duran varios días.', 'lpm', 0, 25, 150),
  m('vo2', 'esfuerzo', 'VO₂ máx. estimado', 'Seguir tu forma física a largo plazo. Es una estimación.', 'ml/kg/min', 1, 10, 100),
  m('comida', 'comida', 'Lo que comes', 'Traer calorías, proteína, hidratos, grasa y fibra si las apuntas en otra app.', 'kcal', 0, 1, 15000, ['kcal', 'p', 'h', 'g', 'fib']),
  m('agua', 'comida', 'Agua', 'Traer lo que bebes si lo apuntas en otra app.', 'l', 2, 0.01, 20),
  m('grasa', 'cuerpo', 'Porcentaje de grasa', 'Ver la tendencia de tu báscula. Un valor suelto dice poco.', '%', 1, 2, 75),
  m('magra', 'cuerpo', 'Masa magra', 'Ver la tendencia de tu báscula. Un valor suelto dice poco.', 'kg', 1, 15, 200),
]
export const GRUPOS: Record<Grupo, string> = { basico: 'Lo que usa tu seguimiento', esfuerzo: 'Recuperación y gasto', comida: 'Comida y agua', cuerpo: 'Composición corporal' }
export const metrica = (id: string) => METRICAS.find((q) => q.id === id)
export const BASICAS = METRICAS.filter((q) => q.grupo === 'basico').map((q) => q.id)
/** límites de cada clave del resumen. Los mismos que en privado.vigila_salud. */
export const LIMITES: Record<string, [number, number]> = { ...Object.fromEntries(METRICAS.filter((q) => q.trae[0] === q.id && q.id !== 'entrenos').map((q) => [q.id, [q.min, q.max] as [number, number]])), profundo: [0, 24], rem: [0, 24], ligero: [0, 24], kcal: [1, 15000], p: [0, 1500], h: [0, 2500], g: [0, 1500], fib: [0, 500] }
/** a qué métrica pertenece cada clave: sin su permiso no se guarda */
export const DE_QUE: Record<string, string> = Object.fromEntries(METRICAS.flatMap((q) => q.trae.map((k) => [k, q.id])))

export const FUENTES: Record<Fuente, string> = { apple: 'Apple Salud', android: 'Health Connect' }
export const idSalud = (atletaId: string, fecha: string) => `${atletaId}:salud:${fecha}`
/** Lo que se lee de una vez la primera vez, y hasta dónde se vuelve a mirar cuando algo cambia o se borra */
export const VENTANA = 28

// ——— Lo que llega del móvil ———
const CARDIO = new Set(['caminar', 'correr', 'bici', 'nadar', 'remo', 'eliptica', 'escaleras', 'senderismo', 'cardio', 'intervalos', 'patines', 'esqui', 'baile', 'comba'])
export const esCardio = (e: Pick<EntrenoSalud, 'tipo'>) => CARDIO.has(e.tipo)
/** Deja solo lo pedido y posible. Un valor imposible se descarta: no se recorta, porque recortado parecería una medida. */
export function limpia(d: Salud, metricas: readonly string[]): Salud {
  const v: Record<string, number> = {}
  for (const [k, n] of Object.entries(d.v ?? {})) { const l = LIMITES[k]; if (l && metricas.includes(DE_QUE[k]!) && Number.isFinite(n) && n >= l[0] && n <= l[1]) v[k] = Math.round(n * 100) / 100 }
  const es = metricas.includes('entrenos') ? sinRepetir((d.entrenos ?? []).filter((e) => e.fin > e.ini && e.fin - e.ini < 864e5 && e.min > 0)).slice(0, 40) : []
  const { entrenos: _e, hrvm, ...r } = d
  return { ...r, v, ...(es.length && { entrenos: es }), ...(v.hrv !== undefined && hrvm && { hrvm }) }
}
const solape = (a: { ini: number; fin: number }, b: { ini: number; fin: number }) => Math.max(0, Math.min(a.fin, b.fin) - Math.max(a.ini, b.ini)) / Math.max(1, Math.min(a.fin - a.ini, b.fin - b.ini))
/** El mismo rato contado por el reloj y por una app deportiva es un entreno. Se queda el que más dice. */
export function sinRepetir(es: EntrenoSalud[]): EntrenoSalud[] {
  const dice = (e: EntrenoSalud) => +(e.km !== undefined) + +(e.fc !== undefined) + +(e.kcal !== undefined), r: EntrenoSalud[] = []
  for (const e of [...es].sort((a, b) => dice(b) - dice(a) || b.min - a.min)) if (!r.some((q) => solape(q, e) >= 0.5)) r.push(e)
  return r.sort((a, b) => a.ini - b.ini)
}
/** Une una lectura nueva con lo que ya había de ese día. `vacias`: métricas de las que esta vez no ha llegado nada en toda la ventana. */
export function une(antes: Salud | undefined, nueva: Salud, vacias: readonly string[] = []): Salud {
  if (!antes) return nueva
  // Si de una métrica no llega absolutamente nada, puede ser que se haya quitado el permiso: iOS no lo dice. Se conserva lo que había, no se da por borrado.
  const queda = Object.fromEntries(Object.entries(antes.v).filter(([k]) => vacias.includes(DE_QUE[k]!)))
  const r: Salud = { ...nueva, v: { ...queda, ...nueva.v } }
  if (vacias.includes('entrenos') && antes.entrenos && !nueva.entrenos) r.entrenos = antes.entrenos
  if (r.v.hrv !== undefined && nueva.v.hrv === undefined && antes.hrvm) r.hrvm = antes.hrvm
  return r
}
/** Dos lecturas que dicen lo mismo no se vuelven a enviar */
export const igual = (a: Salud | undefined, b: Salud) => !!a && a.completo === b.completo && a.de === b.de && a.conexion === b.conexion && orden(a.v) === orden(b.v) && JSON.stringify(a.entrenos ?? []) === JSON.stringify(b.entrenos ?? [])
const orden = (v: Record<string, number>) => JSON.stringify(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
export const nada = (d: Salud) => !Object.keys(d.v).length && !d.entrenos?.length

// ——— En el diario ———
type Ocupado = { fecha: string; inicio?: number | null; fin?: number | null }
/** Un entreno del reloj que ya está en SAYAGO: a la misma hora, o el mismo día si el de aquí no tiene hora */
export const yaEsta = (e: EntrenoSalud, fecha: string, suyos: Ocupado[]) => suyos.some((s) => s.fecha === fecha && (s.inicio && s.fin && s.fin > s.inicio ? solape(e, { ini: s.inicio, fin: s.fin }) >= 0.3 : esCardio(e)))
export type DiaCon = Dia & { id?: string; /** de dónde sale cada dato que no ha escrito la persona */ de?: Partial<Record<string, Fuente>> }
/** El diario con sus huecos rellenos. Solo días acabados: a media tarde, los pasos de hoy estropearían las medias. */
export function rellena(id: string, dias: DiaCon[], salud: Salud[], suyos: Ocupado[]): DiaCon[] {
  if (!salud.length) return dias
  const por = new Map(dias.map((d) => [d.fecha, d]))
  for (const s of salud) {
    const a = por.get(s.fecha), pon: Partial<Dia> = {}, de: Record<string, Fuente> = {}
    // borrar un dato a mano también es una corrección: no vuelve a aparecer solo
    const libre = (k: 'peso' | 'pasos' | 'agua' | 'sueno' | 'cardio') => a?.[k] === undefined && !(a?.m?.[k] !== undefined)
    for (const k of ['peso', 'pasos', 'agua', 'sueno'] as const) if (s.v[k] !== undefined && libre(k) && (s.completo || k === 'peso' || k === 'sueno')) { pon[k] = s.v[k]!; de[k] = s.de }
    const kc = (s.entrenos ?? []).filter((e) => esCardio(e) && !yaEsta(e, s.fecha, suyos)).reduce((n, e) => n + (e.kcal ?? 0), 0)
    if (kc > 0 && libre('cardio')) { pon.cardio = Math.round(kc); de.cardio = s.de }
    // lo que apunta en otra app cuenta solo si aquí no ha apuntado nada ese día: sumarlo sería contar dos veces
    const { kcal, p = 0, h = 0, g = 0, fib } = s.v, vacio = !Object.values(a?.comidas ?? {}).some(Boolean) && !Object.keys(a?.extras ?? {}).length
    if (s.completo && kcal && vacio) { pon.extras = { salud: { id: 'salud', nombre: `Apuntado en ${FUENTES[s.de]}`, kcal, p, h, g, ...(fib !== undefined && { fib }), at: Date.parse(s.leido) || 0 } as Extra }; de.comida = s.de }
    if (Object.keys(pon).length) por.set(s.fecha, { ...(a ?? { id: `${id}:${s.fecha}`, fecha: s.fecha, comidas: {}, m: {} }), ...pon, de })
  }
  return [...por.values()].sort((a, b) => a.fecha.localeCompare(b.fecha))
}
/** Lo que ha escrito la persona, sin lo que ha puesto el móvil. Es lo único que se vuelve a guardar. */
export function suyo(d: DiaCon): Dia {
  const { de, id: _i, ...r } = d; if (!de) return r as Dia
  for (const k of Object.keys(de)) if (k === 'comida') delete r.extras; else delete r[k as 'peso']
  return r as Dia
}
export const saludDe = (x: Pick<Expediente, 'salud'>, fecha: string) => x.salud.find((q) => q.fecha === fecha)

// ——— Lectura para decidir ———
export type EstadoConexion = 'sin' | 'bien' | 'parada' | 'fallo' | 'quitada'
export const conexionDe = (x: Pick<Expediente, 'conexiones'>): (Conexion & { id: string }) | null => x.conexiones.findLast((c) => c.estado === 'activa') ?? x.conexiones.at(-1) ?? null
export function estadoConexion(x: Pick<Expediente, 'conexiones'>, ref = hoy()): EstadoConexion {
  const c = conexionDe(x); if (!c) return 'sin'; if (c.estado !== 'activa') return 'quitada'; if (c.fallo) return 'fallo'
  return diasEntre((c.ultima ?? c.alta).slice(0, 10), ref) > 3 ? 'parada' : 'bien'
}
export const DICE_ESTADO: Record<EstadoConexion, string> = { sin: 'Sin conectar', bien: 'Al día', parada: 'Sin datos recientes', fallo: 'Con un fallo', quitada: 'Desconectada' }
const med = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const cuartil = (v: number[], q: number) => { const o = [...v].sort((a, b) => a - b), i = (o.length - 1) * q, a = Math.floor(i); return o[a]! + (o[Math.min(a + 1, o.length - 1)]! - o[a]!) * (i - a) }
const MIRA: [string, string][] = [['pasos', 'Pasos'], ['sueno', 'Sueño'], ['peso', 'Peso'], ['cardio', 'Cardio'], ['fcr', 'Pulso en reposo'], ['fcs', 'Pulso durmiendo'], ['hrv', 'Variabilidad del pulso'], ['activas', 'Calorías activas, estimadas'], ['vo2', 'VO₂ máx. estimado'], ['grasa', 'Grasa, según su báscula']]
export interface Fila { k: string; t: string; u: string; dec: number; /** medias de 7, 14 y 28 días; null si no llega a la mitad de los días */ v: (number | null)[]; /** cuántos días tienen dato */ n: number[]; /** de los 28 anteriores a la última semana: su franja habitual */ franja: [number, number] | null; /** cuántos de los últimos 7 quedan por debajo y por encima */ bajo: number; alto: number }
/** Cada persona, comparada solo consigo misma. Usa el diario ya completado, así que cuenta también lo apuntado a mano. */
export function compara(x: Expediente, ref = hoy()): Fila[] {
  const fin = sumar(ref, -1) /* hoy está a medias */, metodo = x.salud.findLast((q) => q.hrvm)?.hrvm
  const val = (k: string, f: string): number | undefined => {
    if (k === 'pasos' || k === 'sueno' || k === 'peso') return x.dias.find((d) => d.fecha === f)?.[k]
    if (k === 'cardio') { const s = saludDe(x, f), n = (s?.entrenos ?? []).filter(esCardio).reduce((a, e) => a + e.min, 0); return s && (n || x.conexiones.length) ? n || undefined : undefined }
    const s = saludDe(x, f); return k === 'hrv' && s?.hrvm !== metodo ? undefined : s?.v[k] // SDNN y RMSSD no se mezclan
  }
  return MIRA.flatMap(([k, t]) => {
    const de = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => val(k, sumar(fin, -(a + i)))).filter((q): q is number => q !== undefined)
    const s7 = de(0, 7), s14 = de(0, 14), s28 = de(0, 28), base = de(7, 35); if (!s28.length) return []
    const suma = k === 'cardio', franja: [number, number] | null = !suma && base.length >= 14 ? [cuartil(base, 0.25), cuartil(base, 0.75)] : null, q = metrica(k)
    return [{ k, t, u: suma ? 'min' : q?.u ?? '', dec: q?.dec ?? 0, v: suma ? [s7.reduce((a, b) => a + b, 0), s14.reduce((a, b) => a + b, 0) / 2, s28.reduce((a, b) => a + b, 0) / 4] : [[s7, 4], [s14, 7], [s28, 14]].map(([v, n]) => (v as number[]).length >= (n as number) ? med(v as number[]) : null), n: [s7.length, s14.length, s28.length], franja, bajo: franja ? s7.filter((z) => z < franja[0]).length : 0, alto: franja ? s7.filter((z) => z > franja[1]).length : 0 }]
  })
}
export interface Aviso { k: string; que: string; detalle: string; limite: string; /** pide mirarlo, o solo informa */ tono: 'mira' | 'dato' }
const ESTIMA = 'Lo mide un reloj o una pulsera: vale para comparar a esta persona consigo misma, no como prueba médica.'
/** Cambios que duran: cinco de los últimos siete días fuera de su franja habitual, la mitad central de sus 28 días anteriores. Sin umbrales de otros. */
export function avisosSalud(x: Expediente, ref = hoy()): Aviso[] {
  const r: Aviso[] = [], fs = compara(x, ref), f = (k: string) => fs.find((q) => q.k === k), dd = (q: Fila, n: number) => `${num(n, q.dec)}${q.u ? ' ' + q.u : ''}`
  const dura = (k: string, lado: 'bajo' | 'alto', que: string, limite: string) => { const q = f(k); if (q?.franja && q.n[0]! >= 5 && q[lado] >= 5) r.push({ k, que, detalle: `${q[lado]} de ${q.n[0]} días ${lado === 'bajo' ? 'por debajo' : 'por encima'} de lo suyo (${dd(q, q.franja[0])} a ${dd(q, q.franja[1])}). Media de la semana, ${dd(q, q.v[0]!)}.`, limite, tono: 'mira' }) }
  dura('pasos', 'bajo', 'Se mueve menos que antes', 'Puede ser que no lleve encima el móvil o el reloj.')
  dura('sueno', 'bajo', 'Duerme menos que antes', 'El reloj calcula el sueño por el movimiento y el pulso. Se equivoca más en noches cortadas.')
  dura('fcr', 'alto', 'Pulso en reposo más alto que el suyo', ESTIMA + ' Sube también con calor, alcohol, estrés o una infección.')
  dura('fcs', 'alto', 'Pulso durmiendo más alto que el suyo', ESTIMA)
  dura('hrv', 'bajo', 'Variabilidad del pulso más baja que la suya', ESTIMA + ' Solo se comparan medidas hechas con el mismo método.')
  // el objetivo se mira solo en días con dato: los que faltan no son incumplimientos
  const meta = x.ficha.pasos, p7 = Array.from({ length: 7 }, (_, i) => x.dias.find((d) => d.fecha === sumar(ref, -1 - i))?.pasos).filter((q): q is number => q !== undefined)
  if (meta && p7.length >= 5) { const bien = p7.filter((q) => q >= meta).length; if (bien <= p7.length / 3) r.push({ k: 'objetivo', que: 'Lejos de su objetivo de pasos', detalle: `Llega a ${num(meta, 0)} en ${bien} de los ${p7.length} días con dato.`, limite: 'Los días sin dato no cuentan como fallo.', tono: 'mira' }) }
  r.push(...contradice(x, ref)); return r
}
/** Lo que ha apuntado y lo que dice el dispositivo no cuadran. No se corrige nada: se pregunta. */
export function contradice(x: Expediente, ref = hoy()): Aviso[] {
  const v: string[] = []
  for (const s of x.salud) { if (s.fecha <= sumar(ref, -14) || s.fecha >= ref || !s.completo) continue; const d = x.dias.find((q) => q.fecha === s.fecha); if (!d) continue
    for (const [k, tope, u] of [['peso', 1.5, ' kg'], ['pasos', 0.3, ' pasos'], ['sueno', 0.3, ' h']] as const) { const a = d[k], b = s.v[k]; if (a === undefined || b === undefined || (d as DiaCon).de?.[k]) continue; if (k === 'peso' ? Math.abs(a - b) > tope : Math.abs(a - b) / Math.max(a, b) > tope) v.push(`${s.fecha.slice(8)}/${s.fecha.slice(5, 7)}: apuntó ${num(a, k === 'pasos' ? 0 : 1)} y el dispositivo dice ${num(b, k === 'pasos' ? 0 : 1)}${u}`) } }
  return v.length >= 2 ? [{ k: 'contradice', que: 'Lo apuntado y el dispositivo no cuadran', detalle: v.slice(-2).join('. ') + '.', limite: 'Se usa lo que ha apuntado. Pregúntale antes de sacar conclusiones.', tono: 'dato' }] : []
}
/** Cuánto hay para decidir: días acabados con dato en las dos últimas semanas */
export function cobertura(x: Expediente, ref = hoy()) {
  const c = conexionDe(x), f = Array.from({ length: 14 }, (_, i) => sumar(ref, -1 - i)), de = (k: 'pasos' | 'peso' | 'sueno') => f.filter((q) => x.dias.find((d) => d.fecha === q)?.[k] !== undefined).length
  return { estado: estadoConexion(x, ref), conexion: c, pasos: de('pasos'), peso: de('peso'), sueno: de('sueno'), sobre: 14, /** pedidas y de las que no llega nada */ calladas: c?.estado === 'activa' ? c.vacias ?? [] : [] }
}
/** Se ha cortado o llega a medias: para encontrarlos deprisa en el Radar */
export const conIncidencia = (x: Expediente, ref = hoy()) => { const e = estadoConexion(x, ref); return e === 'parada' || e === 'fallo' || (e === 'bien' && !!conexionDe(x)?.vacias?.length) }
