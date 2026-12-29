import { cuando, van, type Hito, type Hitos, type Req } from './nucleo.ts'
import { LECCIONES } from './lecciones.ts'

/** Siete ramas. Todas crecen solas con lo que la persona registra, menos la técnica: esa la valida su preparador, gesto a gesto. */
export type Rama = 'tecnica' | 'autonomia' | 'recuperacion' | 'constancia' | 'nutricion' | 'esfuerzo' | 'saber'
export interface Nodo { id: string; rama: Rama; nombre: string; dice: string; q: Req; /** la concede el preparador */ mano?: true }
export const RAMAS: Record<Rama, { nombre: string; dice: string }> = {
  tecnica: { nombre: 'Técnica', dice: 'La valida tu preparador cuando ve que el gesto es tuyo.' },
  esfuerzo: { nombre: 'Control del esfuerzo', dice: 'Saber cuánto te queda y quedarte en lo que pide cada serie.' },
  constancia: { nombre: 'Constancia', dice: 'Semanas en las que cumples tu plan, sea de dos días o de cinco.' },
  autonomia: { nombre: 'Autonomía', dice: 'Llevar tu registro y contar cómo vas sin que nadie lo pida.' },
  recuperacion: { nombre: 'Recuperación', dice: 'Dormir, descargar y parar a tiempo.' },
  nutricion: { nombre: 'Nutrición', dice: 'Registrar lo que comes. Nunca cuenta comer menos ni pesar menos.' },
  saber: { nombre: 'Conocimientos', dice: 'Lecciones de un minuto para entender lo que haces.' },
}
export const TECNICAS: [string, string, string][] = [
  ['tec:sentadilla', 'Sentadilla', 'Profundidad estable, rodillas que siguen al pie y espalda firme.'], ['tec:bisagra', 'Bisagra de cadera', 'Peso muerto y rumano: la cadera va atrás y la espalda no cambia.'], ['tec:empuje', 'Empuje de pecho', 'Escápulas fijas, codo bajo control y recorrido completo.'],
  ['tec:empuje-alto', 'Empuje de hombro', 'Costillas abajo y barra sobre la cabeza sin arquear.'], ['tec:traccion', 'Tracción', 'Remo y jalón que empiezan en la espalda, no en el brazo.'], ['tec:abdomen', 'Tronco firme', 'Respirar y mantener la presión cuando la carga aprieta.'], ['tec:tempo', 'Bajada controlada', 'La fase de bajada dura lo mismo en la primera y en la última.'],
]
const n = (rama: Rama, k: string, xs: [number, string, string][]): Nodo[] => xs.map(([v, nombre, dice]) => ({ id: `${rama}-${v}`, rama, nombre, dice, q: { k, n: v } }))
export const NODOS: Nodo[] = [
  ...TECNICAS.map(([id, nombre, dice]): Nodo => ({ id, rama: 'tecnica', nombre, dice, q: { k: id, n: 1 }, mano: true })),
  ...n('esfuerzo', 'rir', [[1, 'Primera lectura', 'Una sesión con el RIR de todas las series'], [10, 'Oído fino', 'Diez sesiones con todo el RIR'], [40, 'Instrumento propio', 'Cuarenta sesiones con todo el RIR']]), ...n('esfuerzo', 'fino', [[5, 'En la diana', 'Cinco sesiones dentro del RIR que pide el plan'], [30, 'Pulso de cirujano', 'Treinta sesiones dentro del RIR que pide el plan']]),
  ...n('constancia', 'semanas', [[2, 'Arranque', 'Dos semanas cumplidas'], [8, 'Costumbre', 'Ocho semanas cumplidas'], [24, 'Oficio', 'Veinticuatro semanas cumplidas'], [52, 'Un año de semanas', 'Cincuenta y dos semanas cumplidas'], [104, 'Forma de vida', 'Ciento cuatro semanas cumplidas']]),
  ...n('autonomia', 'revisiones', [[1, 'Primera revisión', 'Una revisión enviada'], [8, 'Voz propia', 'Ocho revisiones enviadas'], [26, 'Medio año contado', 'Veintiséis revisiones enviadas']]), ...n('autonomia', 'completas', [[25, 'Registro completo', 'Veinticinco sesiones con todas sus series'], [100, 'Archivo personal', 'Cien sesiones con todas sus series']]),
  ...n('recuperacion', 'noches', [[7, 'Una semana de noches', 'Siete noches apuntadas'], [30, 'Conoces tu sueño', 'Treinta noches apuntadas']]), ...n('recuperacion', 'descanso', [[20, 'Dormir lo que toca', 'Veinte noches en tu objetivo'], [90, 'Descanso de fondo', 'Noventa noches en tu objetivo']]), ...n('recuperacion', 'descargas', [[1, 'Saber parar', 'Una semana de descarga respetada']]),
  ...n('nutricion', 'comidas', [[7, 'Primer registro', 'Siete días con comidas apuntadas'], [30, 'Un mes a la vista', 'Treinta días con comidas apuntadas'], [90, 'Trimestre', 'Noventa días con comidas apuntadas'], [180, 'Medio año', 'Ciento ochenta días con comidas apuntadas'], [365, 'Un año en la mesa', 'Trescientos sesenta y cinco días con comidas apuntadas']]),
  ...n('saber', 'lecciones', [[1, 'Curiosidad', 'Una lección'], [4, 'Base', 'Cuatro lecciones'], [8, 'Criterio', 'Ocho lecciones'], [12, 'Mirada técnica', 'Doce lecciones'], [LECCIONES.length, 'Escuela completa', 'Todas las lecciones']]),
]
export interface EstadoNodo { n: Nodo; ya: Hito | null; v: number }
export const maestria = (h: Hitos): EstadoNodo[] => NODOS.map((q) => ({ n: q, ya: cuando(h, q.q), v: van(h, q.q) }))
