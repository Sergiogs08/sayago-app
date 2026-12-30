import { lunes, sumar } from '../fechas.ts'
import { equivale, mediana, media, red } from './tiempo.ts'
import type { Actividad, Marca, MetaPaso, Paso, Referencia } from './tipos.ts'

// ——— Fórmulas ——— «P + 3», «1,5 × P», «T100 / 2 + 6». Se leen con una gramática propia: nada se ejecuta.
type Ficha = { t: 'n'; v: number } | { t: 'r'; v: string } | { t: 'o'; v: string }
export class FormulaMala extends Error {}
function fichas(f: string): Ficha[] {
  const out: Ficha[] = [], s = f.replace(/[−–]/g, '-').replace(/[×·*]/g, '*').replace(/[÷:]/g, '/').replace(/(\d)\s*[xX]\s*(?=[A-Za-z(])/g, '$1 * ').replace(/([A-Za-z0-9)])\s+[xX]\s+(?=[A-Za-z0-9(])/g, '$1 * ').replace(/\b(segundos?|segs?|s)\b(?=\s*($|[-+)]))/gi, '')
  const re = /\s*(?:(\d+(?:[.,]\d+)?)|([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-z0-9ÁÉÍÓÚÑáéíóúñ_]*)|([-+*/()]))/y; let i = 0
  while (i < s.trimEnd().length) { re.lastIndex = i; const m = re.exec(s); if (!m) throw new FormulaMala(`No entiendo «${s.slice(i).trim()}»`); i = re.lastIndex; out.push(m[1] ? { t: 'n', v: Number(m[1].replace(',', '.')) } : m[2] ? { t: 'r', v: m[2] } : { t: 'o', v: m[3]! }) }
  if (!out.length) throw new FormulaMala('La fórmula está vacía'); return out
}
/** Referencias que usa una fórmula. Lanza si no se entiende. */
export function usa(f: string): string[] { calcula(f, () => 1); return [...new Set(fichas(f).flatMap((q) => q.t === 'r' ? [q.v] : []))] }
/** El resultado, o null si falta alguna referencia */
export function calcula(f: string, de: (clave: string) => number | null): number | null {
  const xs = fichas(f); let i = 0, falta = false
  const op = (...o: string[]) => { const q = xs[i]; return q?.t === 'o' && o.includes(q.v) ? (i++, q.v) : null }
  const factor = (): number => { if (op('-')) return -factor(); if (op('(')) { const v = suma(); if (!op(')')) throw new FormulaMala('Falta cerrar un paréntesis'); return v } const q = xs[i++]; if (!q || q.t === 'o') throw new FormulaMala('La fórmula está incompleta'); if (q.t === 'n') return q.v; const v = de(q.v); if (v === null) { falta = true; return 1 } return v }
  const prod = (): number => { let v = factor(); for (let o; (o = op('*', '/'));) { const w = factor(); if (o === '/' && w === 0) throw new FormulaMala('No se puede dividir entre cero'); v = o === '*' ? v * w : v / w } return v }
  const suma = (): number => { let v = prod(); for (let o; (o = op('+', '-'));) { const w = prod(); v = o === '+' ? v + w : v - w } return v }
  const v = suma(); if (i < xs.length) throw new FormulaMala('Sobra algo en la fórmula'); return falta || !Number.isFinite(v) ? null : red(v)
}

// ——— De dónde sale cada referencia ———
export interface Valor { clave: string; valor: number | null; /** de qué datos */ de: string; /** cuántos datos la sostienen */ n: number; mano: boolean; confirmada: boolean; /** ha cambiado desde que se confirmó */ cambio?: number }
export interface Datos { actividades: (Actividad & { id: string })[]; marcas: (Marca & { id: string })[]; /** semana del bloque de una fecha, 1 la primera */ semana: (fecha: string, planId: string | null) => number | null; /** mejor carga de un ejercicio con esas repeticiones o más */ carga?: (ejercicioId: string, reps: number) => number | null }
export const parciales = (a: Pick<Actividad, 'parciales'>) => Object.values(a.parciales).filter((p) => !p.borrada).sort((x, y) => x.orden - y.orden || x.at - y.at)
/** Los que cuentan para medias y referencias */
export const buenos = (a: Pick<Actividad, 'parciales'>) => parciales(a).filter((p) => !p.malo && (p.segundos ?? 0) > 0)
export function sale(r: Referencia, d: Datos): { valor: number | null; de: string; n: number } {
  const f = r.fuente, por = r.por ?? 0, de = (id: string, sem: number[]) => {
    // la misma sesión puede estar en dos bloques seguidos: valen los datos del último, sin mezclarlos con los de antes
    const xs = d.actividades.filter((a) => a.sesionId === id && a.fin !== null && !a.no).flatMap((a) => { const k = d.semana(a.fecha, a.planId); return k !== null && sem.includes(k) ? [{ a, ini: sumar(lunes(a.fecha), -7 * (k - 1)) }] : [] }), u = xs.map((q) => q.ini).sort().at(-1); return xs.filter((q) => q.ini === u).map((q) => q.a) }
  if (f.tipo === 'manual') return { valor: null, de: 'La pone tu preparador', n: 0 }
  if (f.tipo === 'parciales') {
    const ps = de(f.sesionId, [f.semana]).flatMap(buenos).filter((p) => p.metros === f.metros).map((p) => p.segundos!), v = f.como === 'mejor' ? (ps.length ? Math.min(...ps) : null) : (f.como === 'mediana' ? mediana : media)(ps)
    return { valor: v === null ? null : red(por && por !== f.metros ? equivale(v, f.metros, por)! : v), de: `${f.como === 'mejor' ? 'Mejor' : f.como === 'media' ? 'Media' : 'Mediana'} de ${ps.length} parciales de ${f.metros} m, semana ${f.semana}`, n: ps.length }
  }
  if (f.tipo === 'total') {
    // un esfuerzo entero de esa distancia: apuntado como parcial o como el total de la sesión
    const xs = de(f.sesionId, [f.semana]).flatMap((a) => { const p = buenos(a).filter((q) => q.metros === f.metros).map((q) => q.segundos!); return p.length ? [Math.min(...p)] : a.v.metros === f.metros && typeof a.v.segundos === 'number' ? [a.v.segundos] : [] })
    return { valor: xs.length ? red(equivale(Math.min(...xs), f.metros, por || f.metros)!) : null, de: `${f.metros.toLocaleString('es-ES', { useGrouping: 'always' } as never)} m de la semana ${f.semana}`, n: xs.length }
  }
  if (f.tipo === 'ritmo') {
    const xs = de(f.sesionId, f.semanas).flatMap((a) => { const p = buenos(a).filter((q) => (q.metros ?? 0) >= 800); return p.length ? p.map((q) => (q.segundos! * 1000) / q.metros!) : typeof a.v.metros === 'number' && typeof a.v.segundos === 'number' && a.v.metros >= 800 ? [(a.v.segundos * 1000) / a.v.metros] : [] }), v = mediana(xs)
    return { valor: v === null ? null : red(por ? equivale(v, 1000, por)! : v), de: `Ritmo de ${xs.length} ${xs.length === 1 ? 'tramo continuo' : 'tramos continuos'}, semana ${f.semanas.join(' y ')}`, n: xs.length }
  }
  if (f.tipo === 'marca') {
    const xs = d.marcas.filter((m) => m.convocatoriaId === f.convocatoriaId && m.pruebaId === f.pruebaId && m.valor !== null && (m.visto ? m.visto.valida : m.valida) && m.clase !== 'estimada').sort((a, b) => a.fecha.localeCompare(b.fecha)), v = f.cual === 'ultima' ? xs.at(-1)?.valor : r.unidad === 's' ? Math.min(...xs.map((m) => m.valor!)) : Math.max(...xs.map((m) => m.valor!))
    return { valor: xs.length ? v! : null, de: f.cual === 'ultima' ? 'Última marca apuntada' : 'Mejor marca apuntada', n: xs.length }
  }
  const v = d.carga?.(f.ejercicioId, f.reps) ?? null; return { valor: v, de: `Mejor carga con ${f.reps} repeticiones o más`, n: v === null ? 0 : 1 }
}
export function valorDe(r: Referencia, d: Datos): Valor {
  const s = sale(r, d), mano = r.valor !== undefined, valor = mano ? r.valor! : s.valor, c = r.confirmada
  return { clave: r.clave, valor, de: mano ? `Puesta por tu preparador${s.valor !== null ? `; con los datos saldría otra` : ''}` : s.de, n: s.n, mano, confirmada: !!c && c.valor === valor, ...(c && c.valor !== valor && { cambio: c.valor }) }
}
export const valores = (rs: Referencia[], d: Datos) => new Map(rs.map((r) => [r.clave.toUpperCase(), valorDe(r, d)]))

/** Lo que se le pide en un paso, ya calculado. Sin datos no se inventa: manda el RPE o se queda pendiente. */
export type Pedido = { tipo: 'tiempo'; segundos: [number, number]; de?: string } | { tipo: 'rpe'; rpe: [number, number]; falta?: string } | { tipo: 'pendiente'; falta: string } | { tipo: 'texto'; texto: string } | null
export function pedido(p: Pick<Paso, 'meta' | 'metros'> | { meta?: MetaPaso; metros?: number }, vs: Map<string, Valor>, /** metros a los que se refiere el ritmo: 1000, o 100 en el agua */ por = 1000): Pedido {
  const m = p.meta; if (!m) return null
  if (m.tiempo) return { tipo: 'tiempo', segundos: m.tiempo }
  if (m.formula) {
    let falta = ''
    try { const v = calcula(m.formula, (c) => { const q = vs.get(c.toUpperCase())?.valor ?? null; if (q === null) falta = c; return q }); if (v !== null && v > 0) return { tipo: 'tiempo', segundos: [v, v], de: m.formula } } catch { falta = m.formula }
    return m.rpe ? { tipo: 'rpe', rpe: m.rpe, falta } : { tipo: 'pendiente', falta }
  }
  if (m.ritmo && p.metros) return { tipo: 'tiempo', segundos: m.ritmo.map((q) => red((q * p.metros!) / por)) as [number, number] }
  return m.rpe ? { tipo: 'rpe', rpe: m.rpe } : m.texto ? { tipo: 'texto', texto: m.texto } : null
}
