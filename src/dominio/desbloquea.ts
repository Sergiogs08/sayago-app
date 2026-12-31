import { conPlanDesde, entrenada, pesos, type Expediente } from './analisis.ts'
import { corta, diasEntre, sumar } from './fechas.ts'

/* Con pocos datos no se dibuja una tendencia: se dice qué hay ya y cuánto falta para lo siguiente. Los números son los mismos que piden los análisis. */
export interface Paso { id: string; t: string; /** qué enseñará */ da: string; /** cuántos lleva y cuántos hacen falta */ v: number; n: number; /** qué cuenta: «pesos», «sesiones» */ de: [string, string]; ir: string }
export function pasosAnalisis(x: Expediente, ref: string): Paso[] {
  const hechas = x.sesiones.filter((s) => s.fin && entrenada(s)), por = new Map<string, Set<string>>(); for (const s of hechas) for (const q of Object.values(s.series)) if (!q.borrada && !q.tec) por.set(q.ejercicioId, (por.get(q.ejercicioId) ?? new Set()).add(s.fecha))
  const mas = Math.max(0, ...[...por.values()].map((q) => q.size)), ps = pesos(x.dias), en = (a: number, b: number) => ps.filter((p) => p.fecha > sumar(ref, -b) && p.fecha <= sumar(ref, -a)).length, plan = conPlanDesde(x), fotos = x.medidas.filter((m) => Object.keys(m.fotos ?? {}).length).length, meds = x.medidas.filter((m) => Object.keys(m.v).length).length
  return [
    { id: 'marcas', t: 'Tus marcas', da: 'Tu mejor serie de cada ejercicio, para tener de dónde partir.', v: hechas.length, n: 1, de: ['entreno', 'entrenos'], ir: '/entreno' },
    { id: 'curva', t: 'La curva de un ejercicio', da: 'Cómo cambia de una sesión a la siguiente.', v: mas, n: 2, de: ['sesión del mismo ejercicio', 'sesiones del mismo ejercicio'], ir: '/entreno' },
    { id: 'semana', t: 'Tu cumplimiento', da: 'Cuánto de tu plan haces, semana a semana.', v: plan ? Math.max(0, diasEntre(plan, ref)) : 0, n: 7, de: ['día con plan', 'días con plan'], ir: '/seguimiento/adherencia' },
    { id: 'peso', t: 'Tu tendencia de peso', da: 'La media de la semana y a qué ritmo vas. Un peso suelto no dice nada.', v: Math.min(3, en(0, 7)) + Math.min(3, en(14, 21)), n: 6, de: ['peso de los que hacen falta: tres de esta semana y tres de hace dos', 'pesos de los que hacen falta: tres de esta semana y tres de hace dos'], ir: '/progreso/peso' },
    { id: 'ritmo', t: 'Si tu fuerza sube', da: 'La tendencia de tus ejercicios, no la suerte de un día.', v: mas, n: 6, de: ['sesión del mismo ejercicio en un mes', 'sesiones del mismo ejercicio en un mes'], ir: '/progreso' },
    { id: 'medidas', t: 'Tus medidas, comparadas', da: 'Qué cambia en tu cuerpo aunque la báscula no se mueva.', v: meds, n: 2, de: ['control', 'controles'], ir: '/medidas' },
    { id: 'fotos', t: 'El antes y el después', da: 'Dos fechas, una al lado de la otra. Solo las ves tú y tu preparador.', v: fotos, n: 2, de: ['día con fotos', 'días con fotos'], ir: '/medidas' },
  ]
}
/** Lo ya conseguido, con su fecha. Hechos, no felicitaciones. */
export function yaHay(x: Expediente): string[] {
  const hechas = x.sesiones.filter((s) => s.fin && entrenada(s)), ps = pesos(x.dias), out: string[] = []
  if (hechas[0]) out.push(`${hechas.length === 1 ? 'Un entreno' : `${hechas.length} entrenos`} desde el ${corta(hechas[0].fecha)}`)
  if (ps[0]) out.push(`${ps.length === 1 ? 'Un peso apuntado' : `${ps.length} pesos apuntados`}`); if (x.medidas.length) out.push(x.medidas.length === 1 ? 'Tus medidas de partida' : `${x.medidas.length} controles de medidas`); if (x.revisiones.length) out.push(x.revisiones.length === 1 ? 'Tu primera revisión' : `${x.revisiones.length} revisiones enviadas`)
  return out
}
