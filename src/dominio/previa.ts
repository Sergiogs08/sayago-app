import type { Alimentos, Ejercicios, Expediente } from './analisis.ts'
import { hoy, sumar } from './fechas.ts'
import { informe, type Informe, type Propuesta, type Senal } from './informe.ts'
import { molestia } from './molestia.ts'
import type { Revision } from './tipos.ts'

/* La revisión, clasificada antes de abrirla. No decide: ordena el trabajo y enseña en qué se apoya. Solo lo ve el preparador. */

export type Veredicto = 'atencion' | 'ajuste' | 'observar' | 'insuficiente' | 'favorable'
/** De lo que más atención pide a lo que menos: así se revisan */
export const VEREDICTOS: readonly Veredicto[] = ['atencion', 'ajuste', 'observar', 'insuficiente', 'favorable']
export const DICE: Record<Veredicto, string> = { atencion: 'Atención prioritaria', ajuste: 'Posible ajuste', observar: 'Mantener y observar', insuficiente: 'Información insuficiente', favorable: 'Evolución favorable' }
export type Confianza = 'alta' | 'media' | 'baja'
export interface Previa {
  v: Veredicto
  /** cuánto se puede fiar uno de la lectura, según lo que ha registrado */ confianza: Confianza
  /** lo que falta para fiarse más */ falta: string[]
  /** señales que sostienen el veredicto; cada una lleva a su dato */ pruebas: Senal[]
  propuestas: Propuesta[]
  /** hay algo que un texto hecho con datos no contesta */ pregunta: boolean
  molestia: string
  f: Informe
}
/** Cambian algo de lo que hace la persona. El resto de propuestas son avisos de calendario o de registro. */
const AJUSTA = new Set(['recuperar', 'encajar', 'estanca', 'kcal']), SALUD = new Set(['molestia', 'fatiga'])

export function confianza(f: Pick<Informe, 'cobertura'>, x: Pick<Expediente, 'ficha' | 'rutina' | 'dieta'>): { nivel: Confianza; falta: string[] } {
  const c = f.cobertura, s = x.ficha.servicio ?? 'completo', q: [boolean, string][] = []
  if (s !== 'entreno') { q.push([c.peso >= 8, `peso ${c.peso} de 14 días`]); if (x.dieta) q.push([c.dieta >= 8, `comidas ${c.dieta} de 14 días`]) }
  if (s !== 'dieta' && x.rutina) q.push([c.sesiones >= 3, c.sesiones === 1 ? 'una sesión en 14 días' : `${c.sesiones} sesiones en 14 días`], [(c.rir ?? 0) >= 70, `RIR en el ${c.rir ?? 0} % de las series`])
  const n = q.filter(([ok]) => ok).length / (q.length || 1)
  return { nivel: q.length && n >= 0.75 ? 'alta' : n >= 0.5 ? 'media' : 'baja', falta: q.filter(([ok]) => !ok).map(([, t]) => t) }
}
export function previa(x: Expediente, r: Revision, ej: Ejercicios, al: Alimentos, ref = hoy()): Previa {
  const f = informe(x, ej, al, [sumar(r.semana, 13), ref].sort()[0]! /* recién enviada se lee con los datos de hoy, los mismos con los que se decide */), { nivel, falta } = confianza(f, x), mol = molestia(r.molestias), vivas = f.senales.filter((s) => !s.hasta), alerta = vivas.filter((s) => s.tono === 'alerta'), mira = vivas.filter((s) => s.tono === 'mira')
  const v: Veredicto = mol || alerta.some((s) => SALUD.has(s.id)) || alerta.length > 1 ? 'atencion'
    : f.estado === 'sin-datos' ? 'insuficiente'
      : alerta.length || f.propuestas.some((p) => AJUSTA.has(p.id)) ? 'ajuste'
        // sin registros no se puede decir que va bien ni que no
        : nivel === 'baja' ? 'insuficiente' : mira.length || f.propuestas.some((p) => p.area !== 'mantener' && p.area !== 'datos') ? 'observar' : 'favorable'
  const pide = v === 'favorable' ? vivas.filter((s) => s.tono === 'bien') : v === 'insuficiente' ? [...vivas.filter((s) => s.tono === 'falta'), ...alerta, ...mira] : [...alerta, ...mira]
  return { v, confianza: nivel, falta, pruebas: (pide.length ? pide : vivas).slice(0, 4), propuestas: f.propuestas, pregunta: /[?¿]/.test(r.comentario), molestia: mol, f }
}
/** Todo lo que está por responder, agrupado por lo que pide y, dentro, en el orden de la cola */
export function ordena<T extends { p: Previa }>(xs: T[]): T[] { return VEREDICTOS.flatMap((v) => xs.filter((q) => q.p.v === v)) }
