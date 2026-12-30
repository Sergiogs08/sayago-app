import type { Atleta } from './tipos.ts'

/** Cuánto se enseña de entrada. Nunca cambia datos ni pautas: lo que no se ve de golpe sigue a un toque. */
export type Detalle = 'sencilla' | 'completa'
export type Registro = 'peso' | 'sueno' | 'agua' | 'pasos' | 'estado'
export type Pilar = 'fisico' | 'rendimiento' | 'adherencia' | 'recuperacion'
export type Perfil = 'principiante' | 'intermedio' | 'avanzado' | 'culturismo' | 'grasa' | 'recomposicion' | 'rendimiento' | 'oposicion'
export const REGISTROS: Record<Registro, string> = { peso: 'Peso', sueno: 'Sueño', agua: 'Agua', pasos: 'Pasos', estado: 'Cómo estás' }
/** Qué va primero para cada tipo de persona. Es todo lo que cambia de un perfil a otro: las pantallas son las mismas. */
export const PERFILES: Record<Perfil, { t: string; detalle: Detalle; registros: Registro[]; pilares: Pilar[] }> = {
  principiante: { t: 'Principiante', detalle: 'sencilla', registros: ['peso', 'sueno', 'agua', 'pasos'], pilares: ['adherencia', 'rendimiento', 'fisico', 'recuperacion'] },
  intermedio: { t: 'Intermedio', detalle: 'sencilla', registros: ['peso', 'sueno', 'agua', 'pasos'], pilares: ['rendimiento', 'fisico', 'adherencia', 'recuperacion'] },
  avanzado: { t: 'Avanzado', detalle: 'completa', registros: ['peso', 'sueno', 'agua', 'pasos', 'estado'], pilares: ['rendimiento', 'fisico', 'recuperacion', 'adherencia'] },
  culturismo: { t: 'Culturismo', detalle: 'completa', registros: ['peso', 'sueno', 'pasos', 'agua', 'estado'], pilares: ['fisico', 'rendimiento', 'recuperacion', 'adherencia'] },
  grasa: { t: 'Perder grasa', detalle: 'sencilla', registros: ['peso', 'pasos', 'agua', 'sueno'], pilares: ['fisico', 'adherencia', 'rendimiento', 'recuperacion'] },
  recomposicion: { t: 'Recomposición', detalle: 'sencilla', registros: ['peso', 'sueno', 'pasos', 'agua'], pilares: ['fisico', 'rendimiento', 'adherencia', 'recuperacion'] },
  rendimiento: { t: 'Rendimiento deportivo', detalle: 'completa', registros: ['sueno', 'estado', 'agua', 'peso', 'pasos'], pilares: ['rendimiento', 'recuperacion', 'adherencia', 'fisico'] },
  oposicion: { t: 'Oposición o preparación híbrida', detalle: 'completa', registros: ['sueno', 'estado', 'agua', 'pasos', 'peso'], pilares: ['rendimiento', 'recuperacion', 'adherencia', 'fisico'] },
}
export const IDS_PERFIL = Object.keys(PERFILES) as Perfil[], IDS_REGISTRO = Object.keys(REGISTROS) as Registro[]
/** Sin tocar nada, sale de la ficha */
export function perfilDe(a: Omit<Atleta, 'vista'> & { vista?: Atleta['vista'] | undefined }): Perfil {
  if (a.vista?.perfil) return a.vista.perfil
  if (a.nivel === 'competición' || a.fase === 'preparación') return 'culturismo'
  if (a.nivel === 'principiante' || a.fase === 'aprendizaje') return 'principiante'
  return a.nivel === 'avanzado' ? 'avanzado' : a.fase === 'definición' ? 'grasa' : 'intermedio'
}
/** Lo que elige cada uno en su móvil manda sobre lo que le recomienda su preparador, y eso, sobre su perfil */
export const detalleDe = (a: Atleta, suya?: Detalle): Detalle => suya ?? a.vista?.detalle ?? PERFILES[perfilDe(a)].detalle
/** Los que se enseñan y en qué orden. Por la mañana, sin orden propio, delante va lo que se mide al levantarse. */
export function registrosDe(a: Atleta, suyos: Registro[] | undefined, hora: number, ampliado: boolean): Registro[] {
  const base = suyos ?? PERFILES[perfilDe(a)].registros, cama: Registro[] = ['peso', 'sueno'], ord = suyos ? base : hora < 12 ? [...base.filter((r) => cama.includes(r)), ...base.filter((r) => !cama.includes(r))] : [...base.filter((r) => !cama.includes(r)), ...base.filter((r) => cama.includes(r))]
  return ord.filter((r) => ampliado || r === 'peso' || r === 'pasos')
}
