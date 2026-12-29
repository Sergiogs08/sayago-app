import type { Ejercicios, Expediente } from '../dominio/analisis.ts'
import { fuerzaDe, cargaDe, pesos, textoSerie, mediaMovil, series } from '../dominio/analisis.ts'
import { diasEntre, iso, num, sumar } from '../dominio/fechas.ts'
import type { Mensaje, Musculo, Serie } from '../dominio/tipos.ts'
import type { Cerrada } from '../progreso/calculo.ts'
import type { Arena } from './estado.ts'

/** Athlete Story: lo que ha pasado, contado en orden. Sale de los registros; aquí no se guarda ni se inventa nada. */
export type Clase = 'inicio' | 'plan' | 'tecnica' | 'record' | 'objetivo' | 'cuerpo' | 'aniversario' | 'temporada' | 'jefe' | 'preparador' | 'constancia' | 'pausa'
export interface Suceso { id: string; f: string; clase: Clase; titulo: string; texto: string; ir?: string; /** de los que abren capítulo */ grande?: true }
export function historiaDe(x: Expediente, a: Arena, charla: Mensaje[], preparador: string | null): Suceso[] {
  const out: Suceso[] = [], h = a.h, pon = (clase: Clase, id: string, f: string | undefined, titulo: string, texto: string, ir?: string, grande?: true) => { if (f) out.push({ id, f, clase, titulo, texto, ...(ir && { ir }), ...(grande && { grande }) }) }
  const s0 = a.ss[0], prep = preparador ?? 'tu preparador'
  if (x.ficha?.alta && (!s0 || x.ficha.alta < s0.fecha)) pon('inicio', 'alta', x.ficha.alta, 'Empiezas', `Primer día con ${prep}.`)
  if (s0) { const q = x.sesiones.find((z) => z.id === s0.id)!; pon('inicio', 'primero', s0.fecha, 'Primer entreno', `${q.nombre}, con ${s0.filas.length} ${s0.filas.length === 1 ? 'serie' : 'series'}. Todo lo demás se mide desde aquí.`, h.dias?.[0]?.ir, true) }
  const c1 = a.sem.find((q) => q.cumple); if (c1) pon('constancia', 'semana1', c1.f ?? c1.l, 'Primera semana cumplida', `${c1.hechos} de ${c1.pedidos} días del plan.`)
  for (const j of a.jefes) if (j.vencido) pon('jefe', j.id, j.vencido, j.i ? `${j.tipo.nombre} cae` : 'Primer mesociclo', `${j.i ? '' : `Terminas el bloque y vences ${('a ' + j.tipo.nombre).replace(/^a El /, 'al ').replace(/^a La /, 'a la ')}. `}${j.tipo.cae}`, '/arena/boss', j.i ? undefined : true)
  const cor = charla.find((m) => m.autorId !== x.id && m.adjunto?.detalle === 'Corrección' && !m.fallo); if (cor) pon('tecnica', 'correccion', iso(new Date(cor.creado)), 'Primera corrección técnica', `${prep[0]!.toUpperCase() + prep.slice(1)} te corrige ${cor.adjunto!.titulo ? cor.adjunto!.titulo.toLowerCase() : 'un vídeo'}.`, '/mensajes', true)
  const tec = h.tecnica?.[0]; if (tec) pon('tecnica', 'tecnica1', tec.f, 'Primer gesto validado', 'Un movimiento que ya es tuyo.', '/arena/mastery')
  const r1 = h.records?.[0]; if (r1) pon('record', 'record1', r1.f, 'Primer récord', `En ${r1.t!.toLowerCase()}, contra tu propia marca.`, r1.ir, true)
  for (const [i, q] of (h.avance ?? []).entries()) if (i >= 1) pon('record', 'avance' + i, q.f, `+${[5, 10, 20, 35, 50][i]} % sobre tu primer día`, q.t!.split(',')[0]! + '.', undefined, i >= 3 ? true : undefined)
  for (const [i, q] of (h.objetivos ?? []).entries()) pon('objetivo', 'objetivo' + i, q.f, i ? 'Objetivo conseguido' : 'Primer objetivo conseguido', q.t ?? '', q.ir, i ? undefined : true)
  if (x.medidas.length > 1) { const m0 = x.medidas[0]!, m1 = x.medidas.at(-1)!, d = Object.keys(m1.v).flatMap((k) => m0.v[k] !== undefined && m1.v[k]! - m0.v[k]! >= 0.5 ? [[k, m1.v[k]! - m0.v[k]!] as const] : []).filter(([k]) => /brazo|muslo|hombros|pecho|gemelo/.test(k)).sort((p, q) => q[1] - p[1])[0]; pon('cuerpo', 'medidas', m1.fecha, 'Tu cuerpo, medido otra vez', d ? `${NOMBRE(d[0])}: +${num(d[1])} cm desde la primera medida.` : `${x.medidas.length} tomas de medidas para comparar.`, '/seguimiento/medidas') }
  for (const [i, q] of (h.anos ?? []).entries()) pon('aniversario', 'ano' + i, q.f, i ? `${i + 1} años` : 'Un año', q.t!, undefined, true)
  for (const t of a.temporadas) if (t.f) pon('temporada', 't-' + t.t.id, t.f, `Temporada completa: ${t.t.nombre}`, `Te quedas con ${/a /.test(t.t.reliquia.split(' ')[0] + ' ') ? 'la' : 'el'} ${t.t.reliquia.toLowerCase()}.`, '/arena/expeditions/' + t.t.id, true)
  for (const q of x.reconocimientos) if (q.tipo === 'medalla') pon('preparador', q.id, q.fecha, q.titulo, `Medalla de ${q.de}. ${q.motivo}`, '/arena/signature', true)
  for (const n of [50, 100, 200, 300, 500]) { const q = h.dias?.[n - 1]; if (q) pon('constancia', 'dias' + n, q.f, `${n} días entrenados`, q.t ?? '', q.ir) }
  for (const p of x.pausas) if (p.hasta < a.ref) { const v = a.ss.find((s) => s.fecha > p.hasta); if (v) pon('pausa', 'vuelta-' + p.id, v.fecha, 'Vuelves', `Después de ${diasEntre(p.desde, p.hasta) + 1} días de pausa. Nada de lo tuyo se había perdido.`) }
  const d1 = h.descargas?.[0]; if (d1) pon('constancia', 'descarga1', d1.f, 'Primera descarga', 'Bajaste cuando tocaba bajar.')
  return out.sort((p, q) => p.f.localeCompare(q.f) || +(q.id === 'primero') - +(p.id === 'primero'))
}
const NOMBRE = (k: string) => { const [n, l] = k.split('-'); return n![0]!.toUpperCase() + n!.slice(1) + (l === 'd' ? ' derecho' : l === 'i' ? ' izquierdo' : '') }

/** Time Machine: cómo estaba esa persona un día concreto, con lo que se sabía hasta entonces */
export interface Instante { f: string; dias: number; semanas: number; nivel: number; peso: number | null; marcas: { id: string; nombre: string; s: Serie; fecha: string; v: number }[]; musculos: Partial<Record<Musculo, number>>; medidas: Record<string, number> | null; medidasDe: string | null; tecnica: number; plan: string | null }
export function instante(x: Expediente, ej: Ejercicios, a: Arena, ss: Cerrada[], f: string): Instante {
  const antes = ss.filter((s) => s.fecha <= f), m = new Map<string, Instante['marcas'][number]>()
  // la mejor de las seis semanas anteriores: es «cómo estabas entonces», no tu mejor día de siempre
  for (const s of antes) if (s.fecha > sumar(f, -42)) for (const z of s.filas) { const e = ej.get(z.ejercicioId); if (!e) continue; const v = fuerzaDe(z, cargaDe(x, e)), p = m.get(e.id); if (v > 0 && (!p || v > p.v)) m.set(e.id, { id: e.id, nombre: e.nombre, s: z, fecha: s.fecha, v }) }
  const mus: Partial<Record<Musculo, number>> = {}; for (const s of antes) if (s.fecha > sumar(f, -28)) for (const z of s.filas) for (const q of ej.get(z.ejercicioId)?.primarios ?? []) mus[q] = (mus[q] ?? 0) + 1
  const mx = Math.max(1, ...Object.values(mus)), med = x.medidas.findLast((q) => q.fecha <= f), ps = mediaMovil(pesos(x.dias.filter((d) => d.fecha <= f)))
  const p = x.planes.findLast((q) => q.tipo === 'rutina' && !!q.aprobado && q.aprobado.slice(0, 10) <= f && (q.estado === 'activo' || q.estado === 'anterior'))
  return { f, dias: a.h.dias?.filter((q) => q.f <= f).length ?? 0, semanas: a.h.semanas?.filter((q) => q.f <= f).length ?? 0, nivel: a.nivelEn(f), peso: ps.at(-1)?.v ?? null, marcas: [...m.values()], musculos: Object.fromEntries(Object.entries(mus).map(([k, v]) => [k, v / mx])), medidas: med?.v ?? null, medidasDe: med?.fecha ?? null, tecnica: a.h.tecnica?.filter((q) => q.f <= f).length ?? 0, plan: p?.contenido.nombre ?? null }
}
/** Dos momentos frente a frente, solo con ejercicios que se hacían en los dos */
export const entreDos = (p: Instante, q: Instante) => p.marcas.flatMap((m) => { const n = q.marcas.find((z) => z.id === m.id); return n ? [{ id: m.id, nombre: m.nombre, de: m, a: n, pct: (n.v / m.v - 1) * 100 }] : [] }).sort((u, v) => v.pct - u.pct)
export { textoSerie, series }
