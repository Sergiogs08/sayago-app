import type { IdModalidad } from './deporte/modalidades.ts'
import type { Modulo } from './deporte/tipos.ts'
import { diaSemana, diasEntre, lunes } from './fechas.ts'
import type { Atleta } from './tipos.ts'

/** Cuánto se enseña de entrada. Nunca cambia datos ni pautas: lo que no se ve de golpe sigue a un toque. */
export type Detalle = 'sencilla' | 'completa'
export type Registro = 'peso' | 'sueno' | 'agua' | 'pasos' | 'estado'
export type Pilar = 'fisico' | 'rendimiento' | 'adherencia' | 'recuperacion'
export type Perfil = 'principiante' | 'intermedio' | 'avanzado' | 'culturismo' | 'grasa' | 'recomposicion' | 'rendimiento' | 'oposicion' | 'hipertrofia' | 'fuerza' | 'hibrido' | 'running' | 'natacion' | 'general' | 'personalizado'
export const REGISTROS: Record<Registro, string> = { peso: 'Peso', sueno: 'Sueño', agua: 'Agua', pasos: 'Pasos', estado: 'Cómo estás' }
/** Qué va primero para cada tipo de persona. Es todo lo que cambia de un perfil a otro: las pantallas son las mismas. */
const SIEMPRE: Modulo[] = ['gimnasio', 'nutricion', 'medidas', 'arena'], DEPORTE: Modulo[] = ['gimnasio', 'deporte', 'carga', 'nutricion', 'medidas', 'arena'], SUENO: Registro[] = ['sueno', 'estado', 'agua', 'pasos', 'peso'], RINDE: Pilar[] = ['rendimiento', 'recuperacion', 'adherencia', 'fisico']
export const PERFILES: Record<Perfil, { t: string; detalle: Detalle; registros: Registro[]; pilares: Pilar[]; /** qué partes de la app usa; sin decirlo, las de siempre */ modulos?: Modulo[]; disciplinas?: IdModalidad[] }> = {
  principiante: { t: 'Iniciación', detalle: 'sencilla', registros: ['peso', 'sueno', 'agua', 'pasos'], pilares: ['adherencia', 'rendimiento', 'fisico', 'recuperacion'] },
  intermedio: { t: 'Intermedio', detalle: 'sencilla', registros: ['peso', 'sueno', 'agua', 'pasos'], pilares: ['rendimiento', 'fisico', 'adherencia', 'recuperacion'] },
  avanzado: { t: 'Avanzado', detalle: 'completa', registros: ['peso', 'sueno', 'agua', 'pasos', 'estado'], pilares: ['rendimiento', 'fisico', 'recuperacion', 'adherencia'] },
  culturismo: { t: 'Culturismo', detalle: 'completa', registros: ['peso', 'sueno', 'pasos', 'agua', 'estado'], pilares: ['fisico', 'rendimiento', 'recuperacion', 'adherencia'] },
  grasa: { t: 'Perder grasa', detalle: 'sencilla', registros: ['peso', 'pasos', 'agua', 'sueno'], pilares: ['fisico', 'adherencia', 'rendimiento', 'recuperacion'] },
  recomposicion: { t: 'Recomposición', detalle: 'sencilla', registros: ['peso', 'sueno', 'pasos', 'agua'], pilares: ['fisico', 'rendimiento', 'adherencia', 'recuperacion'] },
  hipertrofia: { t: 'Hipertrofia', detalle: 'completa', registros: ['peso', 'sueno', 'agua', 'pasos'], pilares: ['rendimiento', 'fisico', 'adherencia', 'recuperacion'] },
  fuerza: { t: 'Fuerza', detalle: 'completa', registros: ['sueno', 'peso', 'estado', 'agua', 'pasos'], pilares: ['rendimiento', 'recuperacion', 'adherencia', 'fisico'] },
  hibrido: { t: 'Entrenamiento híbrido', detalle: 'completa', registros: SUENO, pilares: RINDE, modulos: DEPORTE, disciplinas: ['musculacion', 'carrera'] },
  running: { t: 'Running', detalle: 'completa', registros: SUENO, pilares: RINDE, modulos: DEPORTE, disciplinas: ['carrera', 'intervalos', 'fuerza'] },
  natacion: { t: 'Natación', detalle: 'completa', registros: SUENO, pilares: RINDE, modulos: DEPORTE, disciplinas: ['natacion', 'fuerza'] },
  general: { t: 'Preparación física general', detalle: 'sencilla', registros: SUENO, pilares: RINDE, modulos: DEPORTE, disciplinas: ['musculacion', 'circuito', 'carrera'] },
  personalizado: { t: 'Personalizado', detalle: 'completa', registros: ['peso', 'sueno', 'agua', 'pasos', 'estado'], pilares: ['rendimiento', 'fisico', 'adherencia', 'recuperacion'] },
  rendimiento: { t: 'Rendimiento deportivo', detalle: 'completa', registros: ['sueno', 'estado', 'agua', 'peso', 'pasos'], pilares: ['rendimiento', 'recuperacion', 'adherencia', 'fisico'] },
  oposicion: { t: 'Oposiciones', detalle: 'completa', registros: SUENO, pilares: RINDE, modulos: [...DEPORTE, 'pruebas'], disciplinas: ['musculacion', 'carrera', 'pista', 'natacion', 'pruebas'] },
}
export const IDS_PERFIL = Object.keys(PERFILES) as Perfil[], IDS_REGISTRO = Object.keys(REGISTROS) as Registro[]
/** Sin tocar nada, sale de la ficha */
export function perfilDe(a: Omit<Atleta, 'vista'> & { vista?: Atleta['vista'] | undefined }): Perfil {
  if (a.vista?.perfil) return a.vista.perfil
  if (a.nivel === 'competición' || a.fase === 'preparación') return 'culturismo'
  if (a.nivel === 'principiante' || a.fase === 'aprendizaje') return 'principiante'
  return a.nivel === 'avanzado' ? 'avanzado' : a.fase === 'definición' ? 'grasa' : 'intermedio'
}
export const MODULOS: Record<Modulo, [string, string]> = { gimnasio: ['Gimnasio', 'Rutina, series y récords'], deporte: ['Otros deportes', 'Carrera, natación, circuitos y varias sesiones al día'], pruebas: ['Pruebas y baremos', 'Convocatorias, marcas y cuenta atrás'], carga: ['Carga', 'Minutos por esfuerzo de todo junto'], nutricion: ['Nutrición', 'Dieta, menú y diario de comidas'], medidas: ['Medidas y fotos', 'Controles del cuerpo'], arena: ['Arena', 'Sus logros, solo contra sí misma'] }
/** Qué partes de la app tiene. Lo que se elige en su ficha manda; si no, su perfil cuando se ha puesto a mano; y si no, la app de siempre. */
export const modulosDe = (a: Atleta | undefined): Modulo[] => a?.deporte?.modulos ?? (a?.vista?.perfil ? PERFILES[a.vista.perfil].modulos : undefined) ?? SIEMPRE
export const conModulo = (a: Atleta | undefined, m: Modulo) => modulosDe(a).includes(m)
/** Por qué semana va el seguimiento, que puede empezar y durar distinto que el bloque. null si no hay fechas; fuera de ellas, `dentro` es falso. */
export function semanaSeguimiento(a: Atleta, f: string): { n: number; de: number; dentro: boolean } | null { const s = a.deporte?.seguimiento; if (!s) return null; const n = Math.floor(diasEntre(lunes(s.inicio), f) / 7) + 1; return { n, de: s.semanas, dentro: f >= s.inicio && n <= s.semanas } }
/** Lo que elige cada uno en su móvil manda sobre lo que le recomienda su preparador, y eso, sobre su perfil */
export const detalleDe = (a: Atleta, suya?: Detalle): Detalle => suya ?? a.vista?.detalle ?? PERFILES[perfilDe(a)].detalle
/** Los que se enseñan y en qué orden. Por la mañana, sin orden propio, delante va lo que se mide al levantarse. */
export function registrosDe(a: Atleta, suyos: Registro[] | undefined, hora: number, ampliado: boolean, /** hoy; sin él no se mira cada cuánto toca cada uno */ f?: string): Registro[] {
  const base = suyos ?? PERFILES[perfilDe(a)].registros, cama: Registro[] = ['peso', 'sueno'], ord = suyos ? base : hora < 12 ? [...base.filter((r) => cama.includes(r)), ...base.filter((r) => !cama.includes(r))] : [...base.filter((r) => !cama.includes(r)), ...base.filter((r) => cama.includes(r))]
  const cada = a.deporte?.registros, toca = (r: Registro) => { if (!cada || !f) return true; const q = r === 'estado' ? ['energia', 'hambre', 'estres', 'digestion', 'calidad'].map((k) => cada[k]).filter(Boolean) : [cada[r]].filter(Boolean); return !q.length || q.includes('diario') || (q.includes('semanal') && diaSemana(f) === (a.diaRevision ?? 7)) }
  return ord.filter((r) => (ampliado || r === 'peso' || r === 'pasos') && toca(r))
}
