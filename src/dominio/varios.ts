import { enSemana, entrenada, revisionPendiente, type Expediente } from './analisis.ts'
import { finBloque } from './bloque.ts'
import { DIAS, lunes, num, sumar } from './fechas.ts'
import { enPausa } from './pausas.ts'
import { proximoControl, semana } from './seguimiento.ts'

/* Escribir a varios es escribir a cada uno: un mensaje suelto en cada conversación, con su nombre. Nadie ve a quién más se ha escrito. */
export type Quienes = 'todos' | 'sin-entrenar' | 'sin-revision' | 'medidas'
export const QUIENES: Record<Quienes, { t: string; /** punto de partida, para cambiarlo */ texto: string }> = {
  todos: { t: 'Todos', texto: '' },
  'sin-entrenar': { t: 'No han entrenado esta semana', texto: 'Hola, {nombre}. ¿Cómo llevas la semana? Cuéntame si te ha surgido algo y lo organizamos.' },
  'sin-revision': { t: 'Les falta la revisión', texto: 'Hola, {nombre}. Cuando puedas, envíame la revisión de la semana y la miro.' },
  medidas: { t: 'Les tocan las medidas', texto: 'Hola, {nombre}. Te tocan las medidas. Apúntalas en la app cuando tengas un momento.' },
}
export function grupo(xs: Expediente[], q: Quienes, ref: string): Expediente[] {
  const es = (x: Expediente) => q === 'todos' ? true : q === 'sin-entrenar' ? !!x.rutina && !enPausa(x, ref) && !enSemana(x.sesiones, lunes(ref)).some(entrenada) : q === 'sin-revision' ? !enPausa(x, ref) && !!revisionPendiente(x, ref) : (proximoControl(x, ref)?.faltan ?? 1) <= 0
  return xs.filter(es).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))
}
export const para = (texto: string, nombre: string) => texto.replaceAll('{nombre}', nombre.trim().split(/\s+/)[0] ?? '').trim()

/** Datos de cada uno que se pueden poner en un mensaje. Si a alguien le falta, se dice y no se le envía con un hueco. */
export const DATOS = {
  peso: ['Peso medio', (x: Expediente, ref: string) => { const s = semana(x, sumar(lunes(ref), -7)); return s.peso === null ? null : `${num(s.peso)} kg` }],
  entrenos: ['Entrenos de la semana pasada', (x: Expediente, ref: string) => { const s = semana(x, sumar(lunes(ref), -7)); return s.previstos ? `${s.entrenos} de ${s.previstos}` : null }],
  revision: ['Su día de revisión', (x: Expediente) => x.rutina || x.dieta ? DIAS[(x.ficha.diaRevision ?? 7) - 1]!.toLowerCase() : null],
  medidas: ['Próximo control de medidas', (x: Expediente, ref: string) => { const f = proximoControl(x, ref)?.prevista; return f ? larga(f) : null }],
  rutina: ['Fin de la rutina', (x: Expediente) => { const f = x.rutina && (x.rutina.hasta ?? finBloque(x.rutina.contenido)); return f ? larga(f) : null }],
} as const satisfies Record<string, readonly [string, (x: Expediente, ref: string) => string | null]>
export type Dato = keyof typeof DATOS
const larga = (f: string) => `${Number(f.slice(8))} de ${new Date(f + 'T12:00').toLocaleDateString('es-ES', { month: 'long' })}`
/** El mensaje como le llega a esa persona, y qué datos no tiene */
export function rellena(texto: string, x: Expediente, ref: string): { texto: string; faltan: string[] } {
  const faltan: string[] = []; let t = para(texto, x.ficha.nombre)
  for (const k of Object.keys(DATOS) as Dato[]) if (t.includes(`{${k}}`)) { const v = DATOS[k][1](x, ref); if (v === null) faltan.push(DATOS[k][0].toLowerCase()); else t = t.replaceAll(`{${k}}`, v) }
  return { texto: t, faltan }
}
