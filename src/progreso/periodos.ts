import { aFecha, corta, iso, lunes, num, sumar } from '../dominio/fechas.ts'

export type Periodo = 'semana' | 'mes' | 'ano'
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const may = (s: string) => s[0]!.toUpperCase() + s.slice(1)
export function tramoDe(p: Periodo, atras: number, ref: string): { desde: string; hasta: string; nombre: string; corto: string } {
  if (p === 'semana') { const a = sumar(lunes(ref), -7 * atras), b = sumar(a, 6); return { desde: a, hasta: b > ref ? ref : b, nombre: atras ? `Semana del ${corta(a)}` : 'Esta semana', corto: atras ? 'esa semana' : 'esta semana' } }
  const d = aFecha(ref); if (p === 'ano') { const y = d.getFullYear() - atras, b = `${y}-12-31`; return { desde: `${y}-01-01`, hasta: b > ref ? ref : b, nombre: String(y), corto: `en ${y}` } }
  const a = new Date(d.getFullYear(), d.getMonth() - atras, 1, 12), b = iso(new Date(a.getFullYear(), a.getMonth() + 1, 0, 12)), n = MESES[a.getMonth()]!; return { desde: iso(a), hasta: b > ref ? ref : b, nombre: may(n), corto: `en ${n}` }
}
/** Pesos redondos y aproximados: sirven para hacerse una idea */
export function comoQue(kg: number): string | null {
  const c: [number, string, string][] = [[120000, 'una ballena azul', 'ballenas azules'], [12000, 'un autobús', 'autobuses'], [6000, 'un elefante', 'elefantes'], [1400, 'un coche', 'coches'], [450, 'un caballo', 'caballos']]
  for (const [p, a, b] of c) { const n = Math.round(kg / p); if (n >= 2 || (p === 450 && n >= 1) || (p === 120000 && kg / p > 0.95)) return n === 1 ? `Más o menos lo que pesa ${a}` : `Más o menos lo que pesan ${num(n, 0)} ${b}` } return null
}
