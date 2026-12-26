import type { Ejercicio } from './tipos.ts'

/** Cómo se carga de verdad cada peso: qué discos van en cada lado, en qué placa va el pasador o qué mancuerna se coge */
export const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25] as const
export type Forma = 'barra' | 'mancuernas' | 'placas' | 'discos' | 'lastre' | 'rusa' | null
/** Máquinas que se cargan con discos en vez de con pasador */
export const DE_DISCOS = new Set(['hack', 'prensa', 'prensa-una', 'gemelo-prensa', 'pendulo', 'sentadilla-cinturon', 'hip-thrust-maquina', 'gemelo-sentado', 'tibial-maquina', 'press-inclinado-maquina', 'press-declinado-maquina', 'press-convergente', 'remo-discos', 'remo-t', 'jalon-maquina', 'hack-inversa', 'prensa-alta', 'prensa-estrecha', 'press-hombro-discos', 'press-plano-maquina', 'remo-bajo-discos', 'jalon-frontal-discos', 'sentadilla-v', 'encogimientos-maquina', 'remo-discos-una', 'press-convergente-una', 'jalon-maquina-una', 'press-hombro-discos-una', 'prensa-vertical', 'press-vikingo', 'remo-t-apoyado'])
/** Los discos van todos en la misma punta */
export const EN_LA_PUNTA = new Set(['remo-t', 'remo-t-apoyado', 'press-landmine', 'remo-landmine', 'sentadilla-landmine'])
/** Una palanca por brazo y trabaja una: se anota lo que lleva la que se mueve */
const UN_LADO = new Set(['remo-discos-una', 'press-convergente-una', 'jalon-maquina-una', 'press-hombro-discos-una'])
/** Barra corta o barra Z, de 10 kg */
export const BARRA_CORTA = new Set(['curl-barra', 'curl-ez', 'press-frances', 'curl-inverso', 'curl-scott-ez', 'remo-menton'])
/** Se hace con una sola mancuerna */
const UNA_SOLA = new Set(['remo-manc', 'sentadilla-goblet', 'curl-concentrado', 'pullover-manc', 'curl-scott-manc', 'extension-manc-cabeza', 'patada-triceps', 'gemelo-una', 'giro-ruso', 'inclinacion-lateral', 'paseo-maleta'])
/** Con cinturón de lastre */
const CON_CINTURON = new Set(['dominadas', 'dominadas-supinas', 'dominadas-neutras', 'fondos'])
/** Dos columnas, una por mano */
const DOS_POLEAS = new Set(['cruce-polea', 'cruce-polea-baja', 'pajaros-polea', 'cruce-polea-alta', 'aperturas-polea', 'press-polea', 'curl-polea-alta', 'triceps-cruzado'])
export const formaDe = (e: Pick<Ejercicio, 'id' | 'equipo'>): Forma => EN_LA_PUNTA.has(e.id) ? 'discos' : e.equipo === 'barra' ? 'barra' : e.equipo === 'mancuernas' ? 'mancuernas' : e.equipo === 'polea' ? 'placas' : e.equipo === 'multipower' ? 'discos' : e.equipo === 'máquina' ? DE_DISCOS.has(e.id) ? 'discos' : 'placas' : CON_CINTURON.has(e.id) ? 'lastre' : e.equipo === 'pesa rusa' ? 'rusa' : null
/** Discos de un lado, del más grande al más pequeño, y lo que no se puede poner */
export function porLado(kg: number): { discos: number[]; falta: number } { let r = Math.max(0, kg); const discos: number[] = []; for (const d of DISCOS) while (r >= d - 1e-6 && discos.length < 9) { discos.push(d); r -= d } return { discos, falta: Math.round(r * 100) / 100 } }
/** La barra olímpica pesa 20 kg; por debajo se usa la de 10 */
export const barraDe = (kg: number, id = '') => (kg >= 20 && !BARRA_CORTA.has(id) ? 20 : 10)
export const montaje = (kg: number, barra: number) => porLado(Math.max(0, kg - barra) / 2)
/** Pila de 16 placas: el salto entre placas es el menor con el que cabe la carga */
export const PLACAS = 16
export function pasador(kg: number): { salto: number; placa: number } { const salto = [2.5, 5, 7.5, 10, 15, 20].find((s) => s * PLACAS >= kg) ?? 20; return { salto, placa: Math.max(1, Math.min(PLACAS, Math.round(kg / salto))) } }
const n = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
const lista = (d: number[]) => { const c = new Map<number, number>(); d.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1)); return [...c].map(([k, v]) => (v > 1 ? `${v} × ${n(k)}` : n(k))).join(' + ') }
/** La misma carga, dicha con palabras */
export function explica(e: Pick<Ejercicio, 'id' | 'equipo'>, kg: number): string {
  const f = formaDe(e), falta = (x: number) => (x > 0.01 ? `. Faltan ${n(x)} kg que no salen con discos` : '')
  if (f === 'barra') { const b = barraDe(kg, e.id), m = montaje(kg, b); return (m.discos.length ? `Barra de ${b} kg y ${lista(m.discos)} por lado` : kg < b ? `Menos que la barra de ${b} kg` : `Solo la barra de ${b} kg`) + falta(m.falta * 2) }
  if (f === 'discos') { if (EN_LA_PUNTA.has(e.id)) { const m = porLado(kg); return (m.discos.length ? `Discos de ${lista(m.discos)}` : 'Sin discos') + falta(m.falta) } if (UN_LADO.has(e.id)) { const m = porLado(kg); return (m.discos.length ? `${lista(m.discos)} en el lado que trabaja, sin contar la máquina` : 'Sin discos') + falta(m.falta) } const m = porLado(kg / 2); return (m.discos.length ? `${lista(m.discos)} por lado, sin contar la máquina` : 'Sin discos') + falta(m.falta * 2) }
  if (f === 'mancuernas') return UNA_SOLA.has(e.id) ? `Una mancuerna de ${n(kg)} kg` : `Una mancuerna de ${n(kg)} kg en cada mano`
  if (f === 'rusa') return `Una pesa rusa de ${n(kg)} kg`
  if (f === 'placas') return `Pasador en ${n(kg)} kg${DOS_POLEAS.has(e.id) ? ' en cada polea' : ''}`
  if (f === 'lastre') return kg > 0 ? `Tu peso y ${n(kg)} kg colgados del cinturón` : 'Tu propio peso, sin lastre'
  return ''
}
/** Carga con la que se enseña un ejercicio cuando nadie ha puesto la suya */
export const DE_MUESTRA: Record<Exclude<Forma, null>, number> = { barra: 60, mancuernas: 14, placas: 40, discos: 80, lastre: 0, rusa: 16 }
export const deMuestra = (e: Pick<Ejercicio, 'id' | 'equipo'>): number => { const f = formaDe(e); return !f ? 0 : UN_LADO.has(e.id) || EN_LA_PUNTA.has(e.id) ? DE_MUESTRA[f] / 2 : DE_MUESTRA[f] }
