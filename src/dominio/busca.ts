import { llano } from './buscar.ts'
import type { Grupo, Inicial, Musculo } from './tipos.ts'

/* Qué busca y qué quiere mejorar. Aparte del generador de planes: el cuestionario del atleta solo necesita esto. */
export type Busca = NonNullable<Inicial['busca']>
export const BUSCA: Record<Busca, string> = { perder: 'Perder grasa', ganar: 'Ganar músculo', mantener: 'Mantenerme y estar en forma', fuerza: 'Ganar fuerza', oposicion: 'Preparar una oposición' }
export const GRUPOS_M: Record<Grupo, { t: string; m: Musculo[] }> = { pecho: { t: 'Pecho', m: ['pecho_superior', 'pecho_medio'] }, espalda: { t: 'Espalda', m: ['dorsal', 'trapecio_medio'] }, hombro: { t: 'Hombro', m: ['deltoides_lateral', 'deltoides_anterior', 'deltoides_posterior'] }, brazo: { t: 'Brazo', m: ['biceps', 'triceps', 'braquial'] }, pierna: { t: 'Pierna', m: ['cuadriceps', 'isquios', 'gemelos'] }, gluteo: { t: 'Glúteo', m: ['gluteo_mayor', 'gluteo_medio'] } }
/** Si no lo ha elegido, se lee de sus palabras; y si tampoco, se pregunta */
export function buscaDe(i: Inicial): Busca | null {
  if (i.busca) return i.busca
  const t = llano(i.meta ?? '')
  return /oposicion|bombero|policia|guardia civil|militar|ejercito/.test(t) ? 'oposicion' : /perder|adelgaz|bajar (de )?peso|grasa|definir|definicion|secar|quitarme/.test(t) ? 'perder' : /fuerza|levantar mas|powerlift/.test(t) ? 'fuerza' : /ganar|volumen|masa|musculo|crecer|hipertrofia|mejorar (la |el )?(espalda|pecho|hombro|brazo|pierna|gluteo)/.test(t) ? 'ganar' : /manten|en forma|salud|sentirme/.test(t) ? 'mantener' : null
}
