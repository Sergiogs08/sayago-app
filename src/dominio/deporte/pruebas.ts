import { num } from '../fechas.ts'
import { CAMPOS_PRUEBA, type Campo } from './modalidades.ts'
import { compara, diceTiempo, escribeTiempo, leeTiempo, media, red } from './tiempo.ts'
import type { ClaseMarca, Convocatoria, Intento, Marca, Prueba, TipoPrueba, Unidad } from './tipos.ts'

export const TIPOS_PRUEBA: Record<TipoPrueba, { t: string; unidad: Unidad; exigente: boolean }> = {
  carrera: { t: 'Carrera', unidad: 's', exigente: true }, natacion: { t: 'Natación', unidad: 's', exigente: true }, buceo: { t: 'Buceo y natación', unidad: 's', exigente: true }, cuerda: { t: 'Cuerda', unidad: 's', exigente: false }, salto: { t: 'Salto horizontal', unidad: 'cm', exigente: false }, barra: { t: 'Levantamiento de barra', unidad: 'kg', exigente: false }, paleado: { t: 'Paleado', unidad: 's', exigente: true }, torre: { t: 'Torre y transportes', unidad: 's', exigente: true },
  equilibrio: { t: 'Equilibrio', unidad: 's', exigente: false }, vertigo: { t: 'Vértigo', unidad: 'apto', exigente: false }, dominadas: { t: 'Dominadas', unidad: 'reps', exigente: false }, arrastre: { t: 'Arrastre', unidad: 's', exigente: true }, agilidad: { t: 'Agilidad', unidad: 's', exigente: false }, otra: { t: 'Otra prueba', unidad: 's', exigente: false },
}
export const CLASES: Record<ClaseMarca, { t: string; q: string }> = {
  ensayo: { t: 'Ensayo completo', q: 'Entera y con las condiciones de la prueba. Es la única que cuenta como marca de examen.' }, simulacro: { t: 'Simulacro', q: 'Dentro de un simulacro, con otras pruebas el mismo día.' }, submaximo: { t: 'Control sin ir al límite', q: 'Entera, pero reservando.' }, parcial: { t: 'Solo una parte', q: 'Un trozo de la prueba.' }, entrenamiento: { t: 'Entrenamiento', q: 'Salió entrenando, sin las condiciones de la prueba.' },
  declarada: { t: 'Me la sé de antes', q: 'La dices tú, sin registro.' }, historica: { t: 'De hace tiempo', q: 'Con fecha antigua: sirve para comparar.' }, estimada: { t: 'Estimada', q: 'Calculada, no hecha.' },
}
export const UNIDADES: Record<Unidad, string> = { s: 'tiempo', cm: 'centímetros', kg: 'kilos', reps: 'repeticiones', l: 'litros', m: 'metros', apto: 'apto o no apto' }
export const camposDe = (p: Prueba): Campo[] => [...(CAMPOS_PRUEBA[p.tipo] ?? []), ...(p.campos ?? [])]

/** Una distancia se puede escribir en metros o en centímetros: 2,40 y 240 son lo mismo. Más de 30 metros o menos de 30 cm no es un salto. */
export function leeValor(t: string, u: Unidad): number | null {
  if (u === 'apto') return null
  if (u === 's') return leeTiempo(t)
  const s = t.trim().replace(/\s/g, '').toLowerCase(), m = /^(\d+(?:[.,]\d+)?)(cm|m|kg|l|reps?)?$/.exec(s); if (!m) return null
  const n = Number(m[1]!.replace(',', '.')); if (!Number.isFinite(n)) return null
  if (u === 'cm') return red(m[2] === 'm' || (!m[2] && n < 10) ? n * 100 : n)
  if (u === 'm') return red(m[2] === 'cm' ? n / 100 : n)
  return u === 'reps' ? Number.isInteger(n) ? n : null : red(n)
}
export function diceValor(v: number | null | undefined, u: Unidad): string {
  if (v === null || v === undefined) return '–'
  return u === 's' ? diceTiempo(v) : u === 'cm' ? v >= 100 ? `${num(v / 100, 2)} m` : `${num(v, 1)} cm` : u === 'kg' ? `${num(v, 2)} kg` : u === 'l' ? `${num(v, 0)} l` : u === 'm' ? `${num(v, 2)} m` : `${num(v, 0)} ${v === 1 ? 'repetición' : 'repeticiones'}`
}
/** Lo que separa dos valores, dicho en su unidad: «10 s», «15 cm» */
export function diceDiferencia(d: number, u: Unidad): string { const a = Math.abs(d); return u === 's' ? a < 60 ? diceTiempo(a) : escribeTiempo(a) + ' min' : u === 'cm' ? `${num(a, 1)} cm` : diceValor(a, u) }

/** Positivo si va sobrado; negativo si no llega. Con tiempos se mejora bajando; con distancias y cargas, subiendo. */
export const margen = (p: Pick<Prueba, 'sentido'>, valor: number, corte: number) => { const c = compara(p.sentido === 'menos' ? corte : valor, p.sentido === 'menos' ? valor : corte); return c / 100 }
export const mejorQue = (p: Pick<Prueba, 'sentido'>, a: number, b: number) => p.sentido === 'menos' ? compara(a, b) < 0 : compara(a, b) > 0

/** Puntos orientativos según el baremo que haya puesto el preparador. Fuera del último escalón, los de ese escalón; sin llegar al primero, null. */
export function puntos(p: Prueba, valor: number): number | null {
  const xs = [...(p.baremo ?? [])].sort((a, b) => p.sentido === 'menos' ? b.v - a.v : a.v - b.v); if (!xs.length) return null
  // de menos a más exigente: se queda en el último que supera
  let i = -1; xs.forEach((e, k) => { if (margen(p, valor, e.v) >= 0) i = k }); if (i < 0) return null
  const a = xs[i]!, b = xs[i + 1]; if (!p.lineal || !b) return a.p
  const t = (valor - a.v) / (b.v - a.v); return red(a.p + Math.max(0, Math.min(1, t)) * (b.p - a.p))
}
export type Estado = 'sin-marca' | 'supera' | 'no-llega' | 'sin-corte' | 'apto' | 'no-apto'
/** ¿Vale como marca de examen? Solo un ensayo completo y válido; lo que decida el preparador manda. */
export const cuenta = (m: Marca) => m.clase === 'ensayo' && (m.visto ? m.visto.valida : m.valida)
export interface Resumen {
  prueba: Prueba; /** todo lo apuntado, por fecha */ todas: (Marca & { id: string })[]; validas: (Marca & { id: string })[]
  ultima: (Marca & { id: string }) | null; mejor: (Marca & { id: string }) | null; primera: (Marca & { id: string }) | null
  estado: Estado; /** frente al mínimo, con la mejor válida */ margen: number | null; /** cuánto queda para el objetivo */ alObjetivo: number | null; puntos: number | null; /** de 0 a 1, entre el punto de partida y el objetivo */ avance: number | null
  /** cambio entre las dos últimas válidas, en la unidad; positivo es mejor */ tendencia: number | null; sinRevisar: number
}
export function resumen(p: Prueba, conv: string, ms: (Marca & { id: string })[]): Resumen {
  const todas = ms.filter((m) => m.convocatoriaId === conv && m.pruebaId === p.id).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creada.localeCompare(b.creada)), validas = todas.filter((m) => cuenta(m) && (p.unidad === 'apto' || m.valor !== null)), sinRevisar = todas.filter((m) => m.clase === 'ensayo' && !m.visto).length, base = { prueba: p, todas, validas, sinRevisar, ultima: validas.at(-1) ?? null, primera: validas[0] ?? null }
  if (p.unidad === 'apto') { const u = validas.at(-1) ?? null; return { ...base, mejor: u, estado: !u ? 'sin-marca' : u.apto ? 'apto' : 'no-apto', margen: null, alObjetivo: null, puntos: null, avance: null, tendencia: null } }
  const mejor = validas.reduce<(Marca & { id: string }) | null>((a, m) => !a || mejorQue(p, m.valor!, a.valor!) ? m : a, null), v = mejor?.valor ?? null, k = p.corte, o = p.objetivo ?? p.corte, ini = p.inicial?.valor ?? validas[0]?.valor ?? null
  const mg = v !== null && k !== undefined ? margen(p, v, k) : null, [x, y] = validas.slice(-2)
  return { ...base, mejor, estado: v === null ? 'sin-marca' : k === undefined ? 'sin-corte' : mg! >= 0 ? 'supera' : 'no-llega', margen: mg, alObjetivo: v !== null && o !== undefined ? margen(p, v, o) : null, puntos: v === null ? null : puntos(p, v), avance: v !== null && o !== undefined && ini !== null && ini !== o ? Math.max(0, Math.min(1, (v - ini) / (o - ini))) : null, tendencia: x && y ? margen(p, y.valor!, x.valor!) : null }
}
/** «10 s por debajo del mínimo», «te faltan 15 cm». Nunca dice que se aprueba. */
export function diceMargen(p: Prueba, m: number): string { const d = diceDiferencia(m, p.unidad); return m === 0 ? 'Justo en el mínimo' : m > 0 ? `${d} de margen` : `${/^1 /.test(d) ? 'Falta' : 'Faltan'} ${d}` }
/** El mejor intento válido y la media de los válidos */
export function deIntentos(p: Prueba, xs: Intento[]) { const v = xs.filter((i) => i.valido && i.v !== null).map((i) => i.v!); return v.length ? { mejor: v.reduce((a, b) => mejorQue(p, b, a) ? b : a), media: red(media(v)!), validos: v.length } : null }
/** Qué le falta a una marca para poder contar como ensayo completo */
export function falta(p: Prueba, m: Pick<Marca, 'clase' | 'valor' | 'apto' | 'datos' | 'valida'>): string[] {
  if (m.clase !== 'ensayo') return []
  return [...(p.unidad === 'apto' ? m.apto === undefined ? ['Di si fue apto o no apto'] : [] : m.valor === null ? ['Falta el resultado'] : []), ...camposDe(p).filter((c) => c.pide && !m.datos[c.id]).map((c) => c.t)]
}
/** Días hasta la prueba: con fecha confirmada, esa; si no, la prevista */
export const fechaDe = (c: Convocatoria) => c.confirmada ? { fecha: c.confirmada, firme: true } : c.prevista ? { fecha: c.prevista, firme: false } : null
