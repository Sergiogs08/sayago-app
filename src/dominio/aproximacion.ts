import { barraDe, formaDe } from './carga.ts'
import { MUSCULOS, type Ejercicio } from './tipos.ts'

export interface Paso { kg: number; reps: number }
/** Cuánto y cuántas antes de la primera serie de verdad: se acerca al peso sin cansar. Cuanto más pesado se trabaja, más escalones y menos repeticiones. */
const PESADO: [number, number][] = [[0.4, 8], [0.6, 5], [0.8, 3]], MUY: [number, number][] = [[0, 10], [0.45, 5], [0.65, 3], [0.85, 2]], MEDIO: [number, number][] = [[0.5, 8], [0.75, 4]]
export function aproxima(ej: Pick<Ejercicio, 'id' | 'equipo' | 'salto'>, kg: number | null, repMin: number): Paso[] {
  const f = formaDe(ej); if (!kg || !f || /asistid/.test(ej.id) /* menos ayuda no es calentar */ || f === 'lastre' || f === 'rusa') return []
  // Solo pesos que se pueden montar: la barra vacía como poco, y saltos de discos cómodos
  const barra = f === 'barra', suelo = barra ? barraDe(kg, ej.id) : ej.salto || 2.5, paso = (barra || f === 'discos') && kg >= 60 ? 5 : barra ? 2.5 : ej.salto || 2.5
  const o: Paso[] = []
  for (const [p, reps] of repMin > 8 ? MEDIO : barra && kg >= 100 ? MUY : PESADO) { const q = Math.max(suelo, suelo * (barra ? 1 : 0) + Math.round((kg * p - (barra ? suelo : 0)) / paso) * paso), r = Math.round(q * 100) / 100; if (r <= kg * 0.9 && r > (o.at(-1)?.kg ?? 0)) o.push({ kg: r, reps }) }
  return o
}
/** Hace falta si hoy todavía no se ha trabajado nada de esa zona */
export function frio(ej: Pick<Ejercicio, 'primarios'>, hechos: Iterable<Pick<Ejercicio, 'primarios'>>): boolean { const z = new Set(ej.primarios.map((m) => MUSCULOS[m].region)); for (const h of hechos) if (h.primarios.some((m) => z.has(MUSCULOS[m].region))) return false; return true }
