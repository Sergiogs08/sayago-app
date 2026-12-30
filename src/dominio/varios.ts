import { enSemana, revisionPendiente, type Expediente } from './analisis.ts'
import { lunes } from './fechas.ts'
import { enPausa } from './pausas.ts'
import { proximoControl } from './seguimiento.ts'

/* Escribir a varios es escribir a cada uno: un mensaje suelto en cada conversación, con su nombre. Nadie ve a quién más se ha escrito. */
export type Quienes = 'todos' | 'sin-entrenar' | 'sin-revision' | 'medidas'
export const QUIENES: Record<Quienes, { t: string; /** punto de partida, para cambiarlo */ texto: string }> = {
  todos: { t: 'Todos', texto: '' },
  'sin-entrenar': { t: 'No han entrenado esta semana', texto: 'Hola, {nombre}. ¿Cómo llevas la semana? Cuéntame si te ha surgido algo y lo organizamos.' },
  'sin-revision': { t: 'Les falta la revisión', texto: 'Hola, {nombre}. Cuando puedas, envíame la revisión de la semana y la miro.' },
  medidas: { t: 'Les tocan las medidas', texto: 'Hola, {nombre}. Te tocan las medidas. Apúntalas en la app cuando tengas un momento.' },
}
export function grupo(xs: Expediente[], q: Quienes, ref: string): Expediente[] {
  const es = (x: Expediente) => q === 'todos' ? true : q === 'sin-entrenar' ? !!x.rutina && !enPausa(x, ref) && !enSemana(x.sesiones, lunes(ref)).some((s) => s.fin) : q === 'sin-revision' ? !enPausa(x, ref) && !!revisionPendiente(x, ref) : (proximoControl(x, ref)?.faltan ?? 1) <= 0
  return xs.filter(es).sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es'))
}
export const para = (texto: string, nombre: string) => texto.replaceAll('{nombre}', nombre.trim().split(/\s+/)[0] ?? '').trim()
