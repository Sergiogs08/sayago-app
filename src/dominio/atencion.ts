import { adherencia, evolucion, cargaDe, type Ejercicios, type Expediente } from './analisis.ts'
import { diasEntre, iso, sumar } from './fechas.ts'
import { enPausa } from './pausas.ts'
import type { Mensaje } from './tipos.ts'

/* A quién le vendría bien que le hables tú. Dice qué ha pasado, no qué va a hacer esa persona: nadie sale marcado como «se va a ir». */
export interface Atencion { que: string; motivos: string[]; texto: string; desde: string }
/** Días sin escribirle ni contestarle, y cuánto tiene que caer su asistencia para que se note */
const CALLADO = 14, CAE = 25 // si nunca os habéis escrito por aquí no se dice nada: quizá habláis por otro sitio
export function atencion(x: Expediente, charla: Mensaje[], yo: string, ref: string, ej?: Ejercicios): Atencion | null {
  if (enPausa(x, ref) || !(x.rutina?.contenido || x.dieta) || diasEntre(x.ficha.alta, ref) < CALLADO) return null
  const n1 = x.ficha.nombre.split(' ')[0]!, habla = [...charla.filter((m) => m.autorId === yo).map((m) => m.creado), ...[...x.respuestas.values()].map((r) => (r as { enviada?: string; at?: string }).enviada ?? (r as { at?: string }).at ?? '')].filter(Boolean), ult = [...habla, ...x.planes.filter((p) => p.aprobado).map((p) => p.aprobado!)].map((t) => iso(new Date(t))).sort().at(-1) ?? x.ficha.alta, dias = diasEntre(ult, ref)
  const a = x.rutina?.contenido ? adherencia(x, ref, 14) : null, b = x.rutina?.contenido ? adherencia(x, sumar(ref, -14), 42) : null, cae = a && b && a.previstas >= 3 && b.previstas >= 6 && b.pct - a.pct >= CAE && a.pct < 80
  const motivos = [...(cae ? [`Ha pasado del ${b.pct} % al ${a.pct} % de sus entrenos en dos semanas.`] : []), ...(habla.length && dias >= CALLADO ? [`Hace ${dias} días que no le escribes, ni le contestas, ni le cambias nada.`] : [])]
  if (!motivos.length) return null
  // lo que mejor le va, para que el mensaje hable de su entreno y no de cualquiera
  const ss = x.sesiones.filter((s) => s.fin && s.fecha > sumar(ref, -42)), mejor = ej && x.rutina?.contenido ? x.rutina.contenido.dias.flatMap((d) => d.items).flatMap((i) => { const v = evolucion(ss, i.ejercicioId, cargaDe(x, ej.get(i.ejercicioId))).map((q) => q.rm).filter(Boolean); return v.length >= 3 ? [{ n: ej.get(i.ejercicioId)?.nombre ?? '', p: v.at(-1)! / v[0]! - 1 }] : [] }).sort((p, q) => q.p - p.p)[0] : undefined
  const bien = mejor && mejor.p > 0.03 ? ` En ${mejor.n[0]!.toLowerCase() + mejor.n.slice(1)} vas a más.` : ''
  const texto = cae ? `Hola, ${n1}. He visto que estas dos semanas has podido entrenar menos que antes. ¿Ha cambiado algo en tu día a día? Si te viene mejor, cuadramos otros días o acortamos las sesiones.` : `Hola, ${n1}. Más allá de los números, ¿cómo te estás encontrando con el plan?${bien} Si cambiarías algo, este es buen momento para decírmelo.`
  return { que: cae ? 'Viene menos que antes' : `${dias} días sin hablar contigo`, motivos, texto, desde: ult }
}
