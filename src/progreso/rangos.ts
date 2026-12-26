import { cargaDe, series, type Expediente } from '../dominio/analisis.ts'
import type { Atleta, Ejercicio, Serie } from '../dominio/tipos.ts'
import { diasEntre } from '../dominio/fechas.ts'

/* Siete rangos que valen igual en cualquier ejercicio: un «Avanzado» en sentadilla cuesta lo que un «Avanzado» en banca.

   DE DÓNDE SALEN
   · Los escalones son los de press banca que fijó SAYAGO para un hombre de 85 kg: 70, 100, 120, 140, 170 y 200 kg.
   · Se llevan a sentadilla y peso muerto, y de hombre a mujer, con la proporción que guardan entre sí las marcas reales de competición sin equipar
     y con control antidopaje: percentil 90 de 18 a 35 años sobre 809.986 participaciones (van den Hoek y otros, J Sci Med Sport, 2024).
     Hombres 2,83 · 1,95 · 3,25 veces el peso corporal; mujeres 2,26 · 1,35 · 2,66. Con ese ajuste, «Legendario» queda alrededor de ese percentil 90.
   · Entre personas de distinto peso se escala con (peso / referencia)^(2/3), la relación habitual entre tamaño y fuerza.
   · Los demás ejercicios llevan un coeficiente frente a su básico. Es criterio propio de SAYAGO y la app lo dice: no hay datos de competición para ellos.
   · Las máquinas y las poleas no llevan baremo: 60 kg en una no son 60 kg en otra. Ahí solo cuenta tu propio avance. */

export const RANGOS = ['Inicio', 'Intermedio', 'Avanzado', 'Experto', 'Élite', 'Legendario', 'Olympia'] as const
export type Sexo = NonNullable<Atleta['sexo']>
/** Kilos de press banca con los que empieza cada rango, para un hombre de 85 kg */
export const BANCA = [0, 70, 100, 120, 140, 170, 200] as const
export const PESO_REF: Record<Sexo, number> = { hombre: 85, mujer: 65 }
type Basico = 'banca' | 'sentadilla' | 'muerto'
const P90: Record<Sexo, Record<Basico, number>> = { hombre: { sentadilla: 2.83, banca: 1.95, muerto: 3.25 }, mujer: { sentadilla: 2.26, banca: 1.35, muerto: 2.66 } }

export type Patron = 'empuje' | 'vertical' | 'traccion' | 'rodilla' | 'cadera' | 'brazo'
export const PATRONES: Record<Patron, string> = { empuje: 'Empuje de pecho', vertical: 'Empuje de hombro', traccion: 'Tracción', rodilla: 'Dominante de rodilla', cadera: 'Dominante de cadera', brazo: 'Brazos' }
/** `min`: repeticiones que tiene que tener la serie para contar. Nadie busca su máximo a una repetición en una elevación lateral. */
interface Norma { de: Basico; k: number; /** coeficiente en mujeres, si cambia */ km?: number; min: number; patron: Patron; fuente?: true }
const n = (patron: Patron, de: Basico, k: number, min = 1, km?: number): Norma => ({ patron, de, k, min, ...(km && { km }) })
const NORMAS: Record<string, Norma> = {
  'press-banca': { ...n('empuje', 'banca', 1), fuente: true }, sentadilla: { ...n('rodilla', 'sentadilla', 1), fuente: true }, 'peso-muerto': { ...n('cadera', 'muerto', 1), fuente: true }, 'peso-muerto-sumo': { ...n('cadera', 'muerto', 1), fuente: true },
  'press-banca-pausa': n('empuje', 'banca', 0.95), 'press-inclinado-barra': n('empuje', 'banca', 0.8), 'press-declinado-barra': n('empuje', 'banca', 1.03), 'press-cerrado': n('empuje', 'banca', 0.88), 'press-suelo': n('empuje', 'banca', 0.9),
  // por mancuerna, con cinco repeticiones o más
  'press-plano-manc': n('empuje', 'banca', 0.36, 5), 'press-inclinado-manc': n('empuje', 'banca', 0.32, 5),
  fondos: n('empuje', 'banca', 1.2),
  'press-militar': n('vertical', 'banca', 0.62), 'press-militar-sentado': n('vertical', 'banca', 0.66), 'press-hombro-manc': n('vertical', 'banca', 0.26, 5), 'press-arnold': n('vertical', 'banca', 0.22, 5),
  // en dominadas y fondos cuenta el cuerpo más el lastre
  dominadas: n('traccion', 'banca', 1, 1, 1.15), 'dominadas-supinas': n('traccion', 'banca', 1.03, 1, 1.18), 'dominadas-neutras': n('traccion', 'banca', 1.02, 1, 1.17),
  'remo-barra': n('traccion', 'banca', 0.78, 5), 'remo-pendlay': n('traccion', 'banca', 0.75, 3), 'remo-supino': n('traccion', 'banca', 0.8, 5), 'remo-foca': n('traccion', 'banca', 0.68, 5), 'remo-manc': n('traccion', 'banca', 0.36, 6),
  'sentadilla-frontal': n('rodilla', 'sentadilla', 0.8), bulgara: n('rodilla', 'sentadilla', 0.16, 6), zancadas: n('rodilla', 'sentadilla', 0.16, 6),
  rumano: n('cadera', 'muerto', 0.7, 5), 'peso-muerto-hexagonal': n('cadera', 'muerto', 1.04), 'peso-muerto-parcial': n('cadera', 'muerto', 1.15), 'hip-thrust': n('cadera', 'muerto', 0.95, 5), 'buenos-dias': n('cadera', 'muerto', 0.42, 5), 'rumano-mancuernas': n('cadera', 'muerto', 0.24, 6),
  'curl-barra': n('brazo', 'banca', 0.36, 6), 'curl-ez': n('brazo', 'banca', 0.36, 6), 'curl-scott-ez': n('brazo', 'banca', 0.31, 6), 'curl-mancuernas': n('brazo', 'banca', 0.145, 6), 'curl-inclinado': n('brazo', 'banca', 0.12, 6), 'curl-martillo': n('brazo', 'banca', 0.16, 6), 'press-frances': n('brazo', 'banca', 0.33, 6),
  'elevacion-lateral': n('vertical', 'banca', 0.105, 8),
}
export const normaDe = (e: Pick<Ejercicio, 'id' | 'propio'>): Norma | null => e.propio ? null : NORMAS[e.id] ?? null
export const CON_BAREMO = Object.keys(NORMAS)

/** Kilos reales con los que empieza cada rango. Sin peso conocido se usa el de referencia. */
export function baremo(e: Pick<Ejercicio, 'id' | 'propio' | 'equipo'>, sexo: Sexo, peso: number | null): number[] | null {
  const q = normaDe(e); if (!q) return null
  const ref = PESO_REF[sexo], basico = (P90[sexo][q.de] * ref) / (P90.hombre.banca * PESO_REF.hombre), k = basico * (sexo === 'mujer' ? q.km ?? q.k : q.k) * ((peso ?? ref) / ref) ** (2 / 3)
  const paso = e.equipo === 'mancuernas' ? 1 : e.equipo === 'peso corporal' ? 0.5 : 2.5
  let antes = 0; return BANCA.map((b, i) => i ? (antes = Math.max(antes + paso, Math.round((b * k) / paso) * paso)) : 0)
}

const VENTANA = 45
/** Lo que pesaba ese día: la media de la semana que acaba en él; si no se pesó, la pesada más cercana en mes y medio; si tampoco, null */
export function pesoEn(dias: Expediente['dias'], fecha: string): number | null {
  let suma = 0, k = 0, cerca: number | null = null, dist = VENTANA + 1
  for (const d of dias) { if (!d.peso) continue; const n = diasEntre(d.fecha, fecha); if (n >= 0 && n < 7) { suma += d.peso; k++ } else if (Math.abs(n) < dist) { dist = Math.abs(n); cerca = d.peso } }
  return k ? suma / k : cerca
}
export interface Rango { /** 0 a 6 */ i: number; nombre: string; /** la serie que lo da */ serie: Serie; fecha: string; /** kilos reales que cuentan */ kg: number; tabla: number[]; peso: number | null; /** camino hecho hasta el siguiente, de 0 a 1 */ k: number; /** kilos que faltan; null en lo más alto */ falta: number | null }
const enTabla = (t: number[], kg: number) => { let i = 0; while (i + 1 < t.length && kg >= t[i + 1]! - 1e-6) i++; return i }
/** De 0 a 7: rango con decimales, para comparar ejercicios distintos y ver cuál va por delante */
export const altura = (r: Rango) => r.i + r.k

/** Mejor rango conseguido. Cada serie se mide con lo que se pesaba ese día: un rango ganado no se pierde por engordar o adelgazar después. */
export function rangoDe(x: Pick<Expediente, 'sesiones' | 'dias'>, e: Ejercicio, sexo: Sexo | null, salvo?: string): Rango | null {
  const q = sexo && normaDe(e); if (!sexo || !q) return null
  const cuerpo = e.equipo === 'peso corporal', lastre = cargaDe(x, e).ayuda; if (lastre) return null
  let mejor: Rango | null = null; const tablas = new Map<string, { t: number[]; p: number | null }>()
  for (const s of x.sesiones) for (const z of series(s)) {
    if (z.ejercicioId !== e.id || z.id === salvo || z.reps < q.min || !Number.isFinite(z.kg)) continue
    let o = tablas.get(s.fecha); if (!o) { const p = pesoEn(x.dias, s.fecha); o = { t: baremo(e, sexo, p)!, p }; tablas.set(s.fecha, o) }
    if (cuerpo && o.p === null) continue // sin saber cuánto pesa no se sabe cuánto ha levantado
    const kg = cuerpo ? o.p! + z.kg : z.kg, i = enTabla(o.t, kg), sig = o.t[i + 1], k = sig === undefined ? 1 : Math.max(0, Math.min(0.999, (kg - o.t[i]!) / (sig - o.t[i]!)))
    if (kg > 0 && (!mejor || i + k > mejor.i + mejor.k)) mejor = { i, nombre: RANGOS[i]!, serie: z, fecha: s.fecha, kg, tabla: o.t, peso: o.p, k, falta: sig === undefined ? null : Math.ceil((sig - kg) * 2 - 1e-6) / 2 }
  }
  return mejor
}
export interface Ascenso { e: Ejercicio; de: number; a: number; serie: Serie; kg: number; siguiente: number | null }
/** Lo que cambia al guardar una serie. Solo hay ascenso si ninguna otra serie había llegado ya. El primer día de un ejercicio no se celebra: sitúa. */
export function ascenso(x: Pick<Expediente, 'sesiones' | 'dias'>, sesion: Expediente['sesiones'][number], s: Serie, e: Ejercicio, sexo: Sexo | null): Ascenso | null {
  if (!rangoDe({ ...x, sesiones: x.sesiones.filter((q) => q.id !== sesion.id) }, e, sexo)) return null
  const antes = rangoDe(x, e, sexo, s.id); if (!antes) return null
  const yo = { ...x, sesiones: [{ ...sesion, series: { [s.id]: s } }] }, r = rangoDe(yo, e, sexo); if (!r || r.i <= antes.i) return null
  return { e, de: antes.i, a: r.i, serie: s, kg: r.kg, siguiente: r.tabla[r.i + 1] ?? null }
}

export interface Perfil { /** el mejor ejercicio de cada patrón */ por: { patron: Patron; e: Ejercicio; r: Rango }[]; todos: { e: Ejercicio; r: Rango }[]; /** rango global: la media de sus patrones; hacen falta tres */ global: { i: number; k: number } | null }
export function perfil(x: Pick<Expediente, 'sesiones' | 'dias'>, ej: Map<string, Ejercicio>, sexo: Sexo | null): Perfil {
  const ids = new Set(x.sesiones.flatMap((s) => series(s).map((z) => z.ejercicioId))), todos = [...ids].flatMap((id) => { const e = ej.get(id), r = e && rangoDe(x, e, sexo); return e && r ? [{ e, r }] : [] }).sort((a, b) => altura(b.r) - altura(a.r))
  const por = (Object.keys(PATRONES) as Patron[]).flatMap((patron) => { const t = todos.find((q) => normaDe(q.e)!.patron === patron); return t ? [{ patron, ...t }] : [] }), m = por.reduce((a, q) => a + altura(q.r), 0) / por.length
  return { por, todos, global: por.length >= 3 ? { i: Math.min(6, Math.floor(m)), k: m >= 6 ? 1 : m % 1 } : null }
}
/** El baremo escrito como se carga: el lastre en dominadas y fondos, por mano en mancuernas */
export const escalon = (e: Pick<Ejercicio, 'equipo'>, kg: number, peso: number | null) => { const f = (q: number) => q.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + '\u00a0kg'; if (e.equipo !== 'peso corporal') return f(kg); const l = Math.round((kg - (peso ?? kg)) * 2) / 2; return l <= 0 ? 'sin lastre' : '+' + f(l) }
