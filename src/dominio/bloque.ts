import { diasEntre, lunes, sumar } from './fechas.ts'
import type { DiaRutina, ItemRutina, PautaSemana, Rutina, SemanaBloque, SeriePauta, Tecnica } from './tipos.ts'

/** Programación por semanas. Cada ejercicio guarda solo las semanas en las que algo cambia; las demás heredan la anterior. */
export const MAX_SEMANAS = 16
export const TECNICAS: Record<Tecnica, { nombre: string; corto: string; detalle: string; como: string }> = {
  rp: { nombre: 'Rest-pause', corto: 'RP', detalle: '20 s y 3–5 reps más', como: 'Al acabar la última serie, descansa unos segundos y saca las repeticiones que puedas con el mismo peso.' },
  myo: { nombre: 'Myo-reps', corto: 'Myo', detalle: '2 tandas de 3–5 reps', como: 'Después de la última serie, haz tandas cortas con el mismo peso y muy poco descanso entre ellas.' },
  drop: { nombre: 'Drop set', corto: 'Drop', detalle: '20–25 % menos de peso', como: 'Nada más acabar la última serie, baja el peso y sigue sin descansar.' },
  parciales: { nombre: 'Parciales', corto: 'Parciales', detalle: 'Hasta no poder más', como: 'Cuando ya no salga una repetición completa, sigue con medio recorrido en la parte estirada.' },
}
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export const mismoRango = (a: SeriePauta, b: SeriePauta) => a.repMin === b.repMin && a.repMax === b.repMax && !a.amrap === !b.amrap && a.seg?.[0] === b.seg?.[0] && a.seg?.[1] === b.seg?.[1]
const serieDe = (i: ItemRutina): SeriePauta => ({ repMin: i.repMin, repMax: i.repMax, rir: i.rir })

/** Lo que pide un ejercicio en la semana `k` (desde 0) */
export function pautaDe(i: ItemRutina, k = 0): PautaSemana {
  for (let q = Math.min(k, (i.semanas?.length ?? 0) - 1); q >= 0; q--) { const p = i.semanas![q]; if (p) return p }
  return { series: Array.from({ length: i.series }, () => serieDe(i)) }
}
/** Un ejercicio tal y como toca una semana concreta: series, repeticiones y RIR ya resueltos */
export type ItemSemana = ItemRutina & Pick<PautaSemana, 'tecnica'> & { pauta: SeriePauta[] }
export type DiaSemana = Omit<DiaRutina, 'items'> & { items: ItemSemana[] }
export type RutinaSemana = Omit<Rutina, 'dias'> & { dias: DiaSemana[] }
export function itemEn(i: ItemRutina, k = 0): ItemSemana {
  const p = pautaDe(i, k), s = p.series, { semanas: _s, ...resto } = i
  return { ...resto, pauta: s, series: s.length, ...(s.length > 0 && { repMin: Math.min(...s.map((q) => q.repMin)), repMax: Math.max(...s.map((q) => q.repMax)), rir: Math.min(...s.map((q) => q.rir)) }), video: p.video ?? i.video, ...(p.tecnica && { tecnica: p.tecnica }) }
}
export const seriesDe = (i: ItemRutina): SeriePauta[] => (i as Partial<ItemSemana>).pauta ?? pautaDe(i).series

export interface Donde extends SemanaBloque { /** desde 0 */ k: number; n: number; /** el bloque todavía no ha empezado */ antes: boolean; /** ya ha terminado: se queda en la última semana */ despues: boolean }
/** En qué semana del bloque cae una fecha; null si la rutina no va por semanas */
export function semanaBloque(r: Rutina, fecha: string): Donde | null {
  const b = r.bloque; if (!b?.semanas.length) return null
  const n = b.semanas.length, q = Math.floor(diasEntre(lunes(b.inicio), fecha) / 7), k = Math.max(0, Math.min(n - 1, q))
  return { ...b.semanas[k]!, k, n, antes: q < 0, despues: q >= n }
}
const memo = new WeakMap<Rutina, Map<number, RutinaSemana>>()
/** La rutina resuelta para la semana `k`. Los ejercicios que esa semana no tocan desaparecen. */
export function rutinaSemana(r: Rutina, k: number): RutinaSemana {
  let m = memo.get(r); if (!m) memo.set(r, m = new Map())
  let q = m.get(k); if (!q) m.set(k, q = { ...r, dias: r.dias.map((d) => ({ ...d, items: d.items.map((i) => itemEn(i, k)).filter((i) => i.series > 0) })) })
  return q
}
export const rutinaEn = (r: Rutina, fecha: string) => rutinaSemana(r, semanaBloque(r, fecha)?.k ?? 0)
/** Cuántas semanas distintas tiene la rutina; 1 si siempre es igual */
export const semanasDe = (r: Rutina) => Math.max(1, r.bloque?.semanas.length ?? 1)

// ——— Texto ———
const dos = (r: [number, number]) => r[0] === r[1] ? `${r[0]}` : `${r[0]}–${r[1]}`, rango = (s: SeriePauta) => s.amrap ? 'máx.' : s.seg ? `${dos(s.seg)} s` : s.repMin === s.repMax ? `${s.repMin}` : `${s.repMin}–${s.repMax}`
/** «RIR 2» o «RPE 7», según cómo lo pida la pauta: son dos escalas y no se mezclan */
export const textoEsfuerzo = (s: SeriePauta) => s.amrap ? '' : s.rpe ? `RPE ${s.rpe[0] === 0 && s.rpe[1] > 0 ? `≤${s.rpe[1]}` : dos(s.rpe)}`.replace(/\./g, ',') : `RIR ${textoRir(s)}`
const cuantas = (s: SeriePauta) => s.seg ? rango(s) : `${rango(s)} ${rango(s) === '1' ? 'rep' : 'reps'}${s.lado ? ' por lado' : ''}`
export const textoRir = (s: SeriePauta) => s.amrap ? '–' : s.rirMax !== undefined && s.rirMax > s.rir ? `${s.rir}–${s.rirMax}` : `${s.rir}`
const juntos = (xs: string[]) => xs.filter((q, i) => q !== xs[i - 1])
/** «3 × 5–7 / 7–9  RIR 1 / 1 / 0» */
export function resumenItem(i: ItemRutina): string {
  const s = seriesDe(i); if (!s.length) return 'No toca esta semana'
  const r = s.map(textoRir), uno = r.every((q) => q === r[0]), rp = s.some((q) => q.rpe), e = s.map(textoEsfuerzo)
  return `${s.length} × ${juntos(s.map(rango)).join(' / ')}${s.some((q) => q.lado) ? ' por lado' : ''}${s.every((q) => q.amrap) ? '' : rp ? `  ${juntos(e).join(' / ')}` : `  RIR ${uno ? r[0] : r.join(' / ')}`}`
}
/** Lo mismo, dicho para quien no conoce la jerga: «4 series de 8 a 10» */
export function resumenFacil(i: ItemRutina): string {
  const s = seriesDe(i); if (!s.length) return 'No toca esta semana'
  if (s.every((q) => q.amrap)) return `${s.length} ${s.length === 1 ? 'serie' : 'series'}, todas las que puedas`
  if (s.every((q) => q.seg)) return `${s.length} ${s.length === 1 ? 'serie' : 'series'} de ${rango(s[0]!)}`
  const v = s.filter((q) => !q.amrap), a = Math.min(...v.map((q) => q.repMin)), b = Math.max(...v.map((q) => q.repMax)); return `${s.length} ${s.length === 1 ? 'serie' : 'series'} de ${a === b ? a : `${a} a ${b}`}`
}
/** «Top set» y «Back-off» solo cuando la primera serie es más pesada que las demás */
export function papel(i: ItemRutina, k: number): string {
  const s = seriesDe(i), a = s[0], b = s[Math.min(k, s.length - 1)]; if (!a || !b) return ''
  if (b.amrap) return 'AMRAP'
  return s.some((q) => !q.amrap && q.repMax > a.repMax) ? mismoRango(a, b) ? 'Top set' : 'Back-off' : ''
}
export const objetivoSerie = (i: ItemRutina, k: number) => { const s = seriesDe(i), q = s[Math.min(k, s.length - 1)]; return !q ? '' : q.amrap ? 'Todas las que puedas' : `${cuantas(q)}, ${textoEsfuerzo(q)}` }

/** Lo mismo sin siglas: «6–8 reps, y que aún puedas 2 más» */
export function objetivoFacil(i: ItemRutina, k: number): string {
  const s = seriesDe(i), q = s[Math.min(k, s.length - 1)]; if (!q) return ''; if (q.amrap) return 'Todas las que puedas'
  if (q.rpe) return `${cuantas(q)}, esfuerzo ${dos(q.rpe).replace(/\./g, ',')} de 10`
  const m = Math.max(q.rir, q.rirMax ?? 0); return `${cuantas(q)}, ${m === 0 ? 'hasta no poder más' : `y que aún puedas ${m > q.rir ? `${q.rir} o ${m}` : m} más`}`
}

// ——— Notas que hablan de series ———
/** Cuántas series de trabajo dice una nota escrita a mano: «TOP + 2 BACK-OFF» son 3; «4 x 10», 4. `null` si no habla de eso o no está claro. */
export function seriesDeNota(nota: string | undefined): number | null {
  const t = (nota ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(?:una|un|uno)\b/g, '1').replace(/\bdos\b/g, '2').replace(/\btres\b/g, '3').replace(/\bcuatro\b/g, '4').replace(/\bcinco\b/g, '5')
  const top = t.match(/(?:(\d)\s*)?(?:x\s*)?(?:series?\s+)?(?:top(?:\s*sets?)?|principal(?:es)?)\s*(?:\+|y|mas|,)\s*(?:(\d{1,2})\s*)?(?:x\s*)?(?:series?\s+)?(?:back\s*-?\s*offs?(?:\s*sets?)?|de\s+(?:bajada|descarga))/)
  if (top) return Number(top[1] ?? 1) + Number(top[2] ?? 1)
  const xs = new Set([...t.matchAll(/\b(\d{1,2})\s*[x×]\s*\d{1,3}(?!\d|\s*(?:kg|kilos|s\b|seg|min|[.,]\d))/g), ...t.matchAll(/\b(\d{1,2})\s+series?\b(?!\s+(?:de\s+)?(?:aprox|calent|mas\b|menos\b|extra))/g)].map((m) => Number(m[1])).filter((n) => n > 0 && n <= 12))
  return xs.size === 1 ? [...xs][0]! : null
}
/** La nota pide unas series y la semana, otras. No se cambia nada: se avisa a los dos. */
export function notaNoCuadra(i: ItemRutina): { nota: number; toca: number } | null {
  const nota = seriesDeNota(i.nota), toca = seriesDe(i).length; return nota !== null && toca > 0 && nota !== toca ? { nota, toca } : null
}
/** En qué semanas (desde 0) la nota de un ejercicio dice otra cosa que su pauta */
export const semanasSinCuadrar = (i: ItemRutina, n: number) => Array.from({ length: n }, (_, k) => k).filter((k) => notaNoCuadra(itemEn(i, k)))

// ——— Edición ———
const limpia = (p: PautaSemana): PautaSemana => ({ series: p.series, ...(p.tecnica && { tecnica: p.tecnica }), ...(p.video !== undefined && { video: p.video }) })
/** Guarda en un ejercicio la lista completa de semanas: quita lo repetido y deja la primera también en los campos de siempre */
export function conSemanas(i: ItemRutina, todas: PautaSemana[]): ItemRutina {
  const ps = todas.map(limpia), a = (ps.find((p) => p.series.length) ?? ps[0]!), s = a.series[0] ?? serieDe(i), { semanas: _s, ...resto } = i
  const base: ItemRutina = { ...resto, series: Math.max(1, a.series.length), repMin: s.repMin, repMax: s.repMax, rir: Math.min(6, s.rir) }, llana = pautaDe(base)
  if (ps.every((p) => igual(p, llana))) return base
  return { ...base, semanas: ps.map((p, k) => k && igual(p, ps[k - 1]) ? null : p) }
}
export const todasLasSemanas = (i: ItemRutina, n: number) => Array.from({ length: n }, (_, k) => pautaDe(i, k))
/** Cambia la pauta de la semana `k`. Con `sigue`, también las posteriores salvo las de descarga, que tienen su propia dosis. */
export function ponerPauta(r: Rutina, i: ItemRutina, k: number, sigue: boolean, p: PautaSemana): ItemRutina {
  const n = semanasDe(r); return conSemanas(i, todasLasSemanas(i, n).map((q, w) => w === k || (sigue && w > k && !r.bloque?.semanas[w]?.descarga) ? p : q))
}
/** Un 40 % menos de series, dos repeticiones más en reserva y sin técnicas */
export const pautaDescarga = (p: PautaSemana): PautaSemana => ({ series: p.series.slice(0, p.series.length && Math.max(1, Math.round(p.series.length * 0.6))).map((s) => ({ repMin: s.amrap ? 8 : s.repMin, repMax: s.amrap ? 12 : s.repMax, rir: Math.min(5, s.rir + 2) })) })
/** Convierte la rutina en un bloque de `n` semanas, o cambia cuántas tiene. Las nuevas copian la última que no sea de descarga. */
export function conBloque(r: Rutina, n: number, inicio: string, descargaFinal: boolean): Rutina {
  const antes = r.bloque?.semanas ?? [], modelo = Math.max(0, antes.findLastIndex((s) => !s.descarga))
  const quedan = antes.slice(0, descargaFinal && antes.at(-1)?.descarga ? -1 : undefined).slice(0, descargaFinal ? n - 1 : n), semanas: SemanaBloque[] = Array.from({ length: n }, (_, k) => descargaFinal && k === n - 1 ? { nombre: 'Descarga', ...(antes.at(-1)?.descarga && antes.at(-1)), descarga: true } : quedan[k] ?? {})
  const items = (i: ItemRutina) => { const v = todasLasSemanas(i, Math.max(1, antes.length)), m = v[modelo]!, ult = v.at(-1)!; return conSemanas(i, semanas.map((_, k) => descargaFinal && k === n - 1 ? (antes.at(-1)?.descarga ? ult : pautaDescarga(m)) : k < quedan.length ? v[k]! : m)) }
  return { ...r, bloque: { inicio, semanas }, dias: r.dias.map((d) => ({ ...d, items: d.items.map(items) })) }
}
/** Deja de ir por semanas y se queda con la pauta de la semana `k` */
/** El mismo plan para empezarlo otro día: el lunes que se indique o, si no, el próximo (hoy, si es lunes) */
export const desdeLunes = (r: Rutina, ref: string, f = lunes(sumar(ref, 6))): Rutina => r.bloque ? { ...r, bloque: { ...r.bloque, inicio: f } } : r
export const finBloque = (r: Rutina) => r.bloque && sumar(r.bloque.inicio, r.bloque.semanas.length * 7 - 1)
export const sinBloque = (r: Rutina, k: number): Rutina => { const { bloque: _b, ...resto } = r; return { ...resto, dias: r.dias.map((d) => ({ ...d, items: d.items.flatMap((i) => { const p = pautaDe(i, k); return p.series.length ? [conSemanas(i, [p])] : [] }) })) } }
