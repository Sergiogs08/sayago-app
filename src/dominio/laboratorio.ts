import { delDia } from './deporte/agenda.ts'
import { dietaDe, previsto, rutinaVigente, volumenPrevisto, type Alimentos, type Ejercicios, type Expediente } from './analisis.ts'
import { rutinaEn } from './bloque.ts'
import { ajusteDieta } from './copiloto.ts'
import { efecto } from './efecto.ts'
import { fechaValida as esFecha } from './decisiones.ts'
import { num, sumar } from './fechas.ts'
import { PRUEBA } from './notas.ts'
import { semana } from './seguimiento.ts'
import { IDS_MUSCULO, type Musculo } from './tipos.ts'

/* Laboratorio: comparar caminos antes de decidir y guardar qué se probó. Solo hace cuentas con su plan y con lo que él mismo registra.
   No predice cuánto músculo ganará ni cuánto pesará, y no toca ningún plan. */

/** De qué se parte: su plan de esta semana y su media real */
export interface Partida { kcal: number | null; p: number | null; h: number | null; g: number | null; pasos: number | null; cardio: number | null; series: number; dias: number; rir: number | null; mins: number | null; peso: number | null; mantiene: { kcal: number; mas: number } | null; musculos: Partial<Record<Musculo, number>> }
export function partida(x: Expediente, ej: Ejercicios, al: Alimentos, ref: string): Partida {
  const r = rutinaVigente(x, ref), w = r && rutinaEn(r, ref), ds = w?.dias.filter((d) => d.items.length) ?? [], ser = ds.flatMap((d) => d.items.flatMap((i) => i.pauta.map((s) => ({ s, i })))), con = ser.filter(({ s }) => !s.amrap), v = r && w ? volumenPrevisto(w, ej) : null
  const dt = x.dieta?.contenido, ms = dt ? Array.from({ length: 7 }, (_, i) => dietaDe(dt, r, sumar(ref, i), delDia(x, sumar(ref, i)))).flatMap((d) => { if (!d) return []; const m = previsto(dt, d, al); return m.kcal ? [m] : [] }) : [], media = (k: 'kcal' | 'p' | 'h' | 'g') => ms.length ? Math.round(ms.reduce((a, m) => a + m[k], 0) / ms.length) : null
  const s = semana(x, sumar(ref, -7)), aj = ajusteDieta(x, al, ref)
  return { kcal: media('kcal'), p: media('p'), h: media('h'), g: media('g'), pasos: s.pasos === null ? x.ficha.pasos ?? null : Math.round(s.pasos), cardio: s.cardio, series: ser.length, dias: ds.length, rir: con.length ? con.reduce((a, { s: q }) => a + q.rir, 0) / con.length : null,
    mins: ds.length ? ser.reduce((a, { i }) => a + (i.descanso + 45) / 60, 0) / ds.length : null, peso: s.peso ?? x.dias.findLast((d) => d.peso)?.peso ?? null, mantiene: aj?.mantiene ?? null, musculos: v ? Object.fromEntries(IDS_MUSCULO.filter((m) => v[m] > 0).map((m) => [m, v[m]])) : {} }
}
/** Lo que cambia respecto a su plan. Lo que falta se queda igual. */
export interface Opcion { kcal?: number; p?: number; g?: number; pasos?: number; cardio?: number; /** series por semana, en % */ volumen?: number; dias?: number; rir?: number; musculo?: Musculo; semanas: number }
export interface Cuenta { t: string; v: string; ojo?: boolean }
const kc = (n: number) => `${num(n, 0)} kcal`
/** Las cuentas de una opción. `ojo` marca lo que se sale de lo prudente o de los rangos de su ficha. */
export function cuentas(b: Partida, o: Opcion, rangos: Partial<Record<Musculo, [number, number]>> = {}): Cuenta[] {
  const r: Cuenta[] = []
  if (b.kcal !== null) {
    const k = b.kcal + (o.kcal ?? 0), p = (b.p ?? 0) + (o.p ?? 0), g = (b.g ?? 0) + (o.g ?? 0), h = (k - p * 4 - g * 9) / 4
    r.push({ t: 'Energía', v: `${kc(k)} al día${b.peso ? `, ${num(k / b.peso, 0)} por kilo` : ''}`, ojo: !!b.peso && k / b.peso < 24 }, { t: 'Proteína', v: `${num(p, 0)} g${b.peso ? `, ${num(p / b.peso, 1)} por kilo` : ''}`, ojo: !!b.peso && p / b.peso < 1.4 }, { t: 'Hidratos y grasa', v: h < 0 ? 'No cuadra: la proteína y la grasa ya pasan de esa energía' : `${num(h, 0)} g y ${num(g, 0)} g`, ojo: h < 0 || (!!b.peso && g / b.peso < 0.6) })
    if (b.mantiene) { const a = k - b.mantiene.kcal - b.mantiene.mas, z = k - b.mantiene.kcal + b.mantiene.mas; r.push({ t: 'Frente a lo que gasta', v: a > 0 ? `De ${num(a, 0)} a ${num(z, 0)} kcal de más al día` : z < 0 ? `De ${num(-z, 0)} a ${num(-a, 0)} kcal de menos al día` : 'Cerca de mantenerse, dentro del margen de error' }) }
  }
  if (b.series) {
    const f = (o.volumen ?? 100) / 100, n = Math.round(b.series * f), d = o.dias ?? b.dias, extra = o.musculo ? b.musculos[o.musculo] ?? 0 : 0
    // con un músculo elegido, solo se mueven sus series
    const tot = o.musculo ? Math.round(b.series + extra * (f - 1)) : n, por = d ? tot / d : 0, mins = b.mins && b.dias ? (b.mins * b.dias / b.series) * por : 0
    r.push({ t: 'Series por semana', v: `${num(tot, 0)}, ${num(por, 0)} por sesión en ${d} ${d === 1 ? 'día' : 'días'}`, ojo: por > 28 }); if (mins) r.push({ t: 'Duración de cada sesión', v: `Unos ${num(Math.round(mins / 5) * 5, 0)} minutos`, ojo: mins > 100 })
    const fuera = (Object.entries(b.musculos) as [Musculo, number][]).filter(([m, v]) => { const q = rangos[m]; return q && (!o.musculo || o.musculo === m) && (v * f > q[1] || v * f < q[0]) }).length
    if (Object.keys(rangos).length) r.push({ t: 'Músculos fuera de su rango', v: fuera ? String(fuera) : 'Ninguno', ojo: fuera > 0 })
    if (b.rir !== null || o.rir !== undefined) r.push({ t: 'RIR medio', v: num(o.rir ?? b.rir!, 1), ojo: (o.rir ?? b.rir!) < 0.5 })
  }
  if (b.pasos !== null || o.pasos) r.push({ t: 'Pasos al día', v: num((b.pasos ?? 0) + (o.pasos ?? 0), 0) })
  if (b.cardio !== null || o.cardio) r.push({ t: 'Cardio por semana', v: kc((b.cardio ?? 0) + (o.cardio ?? 0)) })
  return r
}
const CAMPO: [keyof Opcion, string, string][] = [['kcal', 'kcal al día', ''], ['p', 'g de proteína', ''], ['g', 'g de grasa', ''], ['pasos', 'pasos al día', ''], ['cardio', 'kcal de cardio por semana', '']]
export function describe(o: Opcion, nombre: (m: Musculo) => string): string {
  const r = CAMPO.flatMap(([k, t]) => { const v = o[k] as number | undefined; return v ? [`${v > 0 ? '+' : '−'}${num(Math.abs(v), 0)} ${t}`] : [] })
  if (o.volumen !== undefined && o.volumen !== 100) r.push(`${num(o.volumen, 0)} % de las series${o.musculo ? ` de ${nombre(o.musculo).toLowerCase()}` : ''}`); if (o.dias !== undefined) r.push(`${o.dias} días de entreno`); if (o.rir !== undefined) r.push(`RIR ${num(o.rir, 1)}`)
  return r.length ? r.join(', ') : 'Seguir igual'
}

export type Mira = 'peso' | 'fuerza' | 'adherencia' | 'fatiga'
export const MIRA: Record<Mira, string> = { peso: 'Ritmo de peso', fuerza: 'Marcas', adherencia: 'Cumplimiento', fatiga: 'Energía, sueño y RIR' }
/** Una prueba con esta persona: qué se espera, qué se hizo y qué se decidió después */
export interface Prueba { hipotesis: string; opcion: Opcion; que: string; mira: Mira; inicio: string; resultado: string; decision: '' | 'mantener' | 'revertir' | 'repetir' }
export const DECIDE = { mantener: 'Se queda', revertir: 'Se deshace', repetir: 'Hay que repetirla' } as const
export const finPrueba = (p: Pick<Prueba, 'inicio' | 'opcion'>) => sumar(p.inicio, p.opcion.semanas * 7)
const num_ = (v: unknown, a: number, b: number) => v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b)
export function pruebas(notas: { id: string; texto: string; at: string }[]): (Prueba & { id: string })[] {
  return notas.flatMap((n) => {
    if (!n.id.startsWith(PRUEBA)) return []
    try { const p = JSON.parse(n.texto) as Prueba, o = p.opcion; if (typeof p.hipotesis !== 'string' || typeof p.que !== 'string' || typeof p.resultado !== 'string' || !(p.mira in MIRA) || !esFecha(p.inicio) || !['', 'mantener', 'revertir', 'repetir'].includes(p.decision) || !o || !num_(o.semanas, 1, 12) || o.semanas === undefined || !num_(o.kcal, -1500, 1500) || !num_(o.volumen, 0, 200)) return []; return [{ ...p, id: n.id }] } catch { return [] }
  }).sort((a, b) => b.inicio.localeCompare(a.inicio))
}
/** Una prueba necesita su propio tiempo: antes y después con la misma duración, hasta cuatro semanas */
export const medir = (x: Expediente, p: Pick<Prueba, 'inicio' | 'opcion'>, ref: string, ej: Ejercicios) => efecto(x, p.inicio, [ref, finPrueba(p)].sort()[0]!, ej, Math.min(4, p.opcion.semanas))
