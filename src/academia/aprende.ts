import type { Almacen } from '../datos/almacen.ts'
import { periodoDe, type Expediente } from '../dominio/analisis.ts'
import { hoy } from '../dominio/fechas.ts'
import type { GuiaPropia } from '../dominio/tipos.ts'
import { CURSOS, leccion } from './cursos/indice.ts'
import { termina, useAvance, type Avance } from './progreso.ts'
import type { Leccion, Rol } from './tipos.ts'

const PRE = 'app:'
type Hechas = Avance['hechas']
/** Lo que consta en la ficha: viaja a sus otros dispositivos y su preparador puede verlo. Va con marca propia, para que Arena no lo cuente como conocimiento de entrenamiento. */
export function hechasDe(x: Pick<Expediente, 'vitrina'> | null | undefined): Hechas {
  const h: Hechas = {}
  for (const v of x?.vitrina ?? []) if (v.tipo === 'leccion' && v.leccion.startsWith(PRE)) { const [id, n] = v.leccion.slice(PRE.length).split(':') as [string, string?], w = Number(n ?? 1); if (!h[id] || h[id].v < w) h[id] = { v: w, el: v.fecha, veces: 1 } }
  return h
}
export function junta(a: Hechas, b: Hechas): Hechas { const h = { ...a }; for (const [id, q] of Object.entries(b)) if (!h[id] || h[id].v < q.v) h[id] = q; return h }
/** El avance de quien está usando la app: lo de este dispositivo y lo que ya constaba */
export function useAprendido(d: Almacen): Avance { const a = useAvance(d.usuario.id), x = d.usuario.rol === 'atleta' ? d.expediente(d.usuario.id) : null; return x ? { ...a, hechas: junta(a.hechas, hechasDe(x)) } : a }
/** Se apunta al acabar. `d` es siempre la base de verdad, no la de la práctica: lo único que sale de una práctica es que la lección está hecha. */
export function apunta(d: Almacen, l: Leccion, tarea?: string) {
  const v = l.v ?? 1, x = d.usuario.rol === 'atleta' ? d.expediente(d.usuario.id) : null, propia = !leccion(l.id)
  if (!propia) termina(d.usuario.id, l.id, v, hoy())
  if (!x) return
  if (!propia && (hechasDe(x)[l.id]?.v ?? 0) < v) void d.guardar('vitrina', `${x.id}:vitrina:app:${l.id}`, x.id, { tipo: 'leccion', leccion: PRE + l.id + (v > 1 ? ':' + v : ''), fecha: hoy() })
  for (const t of x.tareas) if (t.activa && t.guia && (t.id === tarea || 'leccion' in t.guia && t.guia.leccion === l.id)) { const periodo = periodoDe(t, hoy()); void d.guardar('cumplida', `${t.id}:${periodo}`, x.id, { tareaId: t.id, periodo, hecha: true, at: new Date().toISOString() }) }
}
export const dePropia = (g: GuiaPropia, id = 'propia'): Leccion => ({ id: 'propia-' + id, t: g.titulo, s: '', desde: g.ruta, v: g.v, pasos: g.pasos.map((p) => ({ t: p.t, ...(p.en && { en: p.en }), ...(p.haz && { haz: p.haz }), ...(p.voz && { voz: p.voz }) })) })

// ——— Logros de aprendizaje: hablan de la app, no de cómo se entrena ———
export interface Logro { id: string; t: string; q: string; /** hecho y total */ van: number; de: number }
export function logros(h: Hechas, rol: Rol): Logro[] {
  const cs = CURSOS.filter((c) => c.rol === rol), sabe = (id: string) => !!h[id], en = (...ids: string[]) => cs.filter((c) => ids.includes(c.id)).flatMap((c) => c.lecciones), todas = cs.flatMap((c) => c.lecciones), total = todas.filter((l) => sabe(l.id)).length
  const de = (id: string, t: string, q: string, ls: Leccion[], tope = ls.length): Logro => ({ id, t, q, van: Math.min(tope, ls.filter((l) => sabe(l.id)).length), de: tope }), n = (id: string, t: string, tope: number): Logro => ({ id, t, q: `${tope} lecciones`, van: Math.min(tope, total), de: tope })
  const explora: Logro = { id: 'explorador', t: 'Explorador', q: 'Una lección de cada curso', van: cs.filter((c) => c.lecciones.some((l) => sabe(l.id))).length, de: cs.length }, maestro: Logro = { id: 'maestro', t: 'Maestro SAYAGO', q: 'Todas las lecciones', van: total, de: todas.length }
  if (rol === 'preparador') return [de('pasos', 'Al mando', 'El centro de operaciones entero', en('centro')), de('clientes', 'De cada uno', 'El curso de clientes entero', en('clientes')), de('bloques', 'Constructor', 'Diez lecciones de programación', en('programacion'), 10), de('mesa', 'Buena mesa', 'El curso de nutrición entero', en('nutricion-coach')), de('ojo', 'Ojo técnico', 'El estudio entero', en('studio')), explora, n('conocedor', 'Conocedor', 40), maestro]
  return [
    de('pasos', 'Primeros pasos', 'El primer curso entero', en('primeros')), de('hierro', 'Aprendiz de hierro', 'Diez lecciones de entrenamiento', en('entreno'), 10), de('control', 'Bajo control', 'El seguimiento diario entero', en('diario')),
    de('precision', 'Precisión', 'Carga, repeticiones, RIR y corregir una serie', en('entreno').filter((l) => ['cargas', 'repeticiones', 'rir', 'corregir-serie'].includes(l.id))), de('mesa', 'Mi alimentación', 'Diez lecciones de nutrición', en('nutricion'), 10), de('ojo', 'Ojo técnico', 'Vídeos y correcciones entero', en('tecnica')),
    de('analista', 'Analista', 'Ocho lecciones de progreso', en('progreso'), 8), de('aldia', 'Al día', 'Las revisiones semanales enteras', en('revisiones')), explora, n('dominio', 'Dominio digital', 40), n('conocedor', 'Conocedor', 80), maestro,
  ]
}

/** Lo que quizá no conoce: de los cursos que menos ha tocado, tres distintas cada día. No insiste ni caduca. */
export function descubre(a: Avance, rol: Rol, dia: string, vuelta = 0, fuera: string[] = []): Leccion[] {
  const cs = CURSOS.filter((c) => c.rol === rol).map((c) => ({ c, van: c.lecciones.filter((l) => a.hechas[l.id]).length / c.lecciones.length })), n = Number(dia.slice(8)) + Number(dia.slice(5, 7)) * 31 + vuelta
  const orden = cs.map((q, i) => ({ ...q, k: (i + n * 3) % cs.length })).sort((p, q) => Math.min(p.van, 0.5) - Math.min(q.van, 0.5) || p.k - q.k)
  return orden.flatMap(({ c }) => { const ls = c.lecciones.filter((l) => !a.hechas[l.id] && !fuera.includes(l.id) && (l.nivel ?? 1) < 3); return ls.length ? [ls[(n * 7) % ls.length]!] : [] }).slice(0, 3)
}
/** Lo último que ha aprendido, de lo más reciente a lo más antiguo */
export const ultimas = (a: Avance, rol: Rol, max = 8) => Object.entries(a.hechas).flatMap(([id, h]) => { const l = leccion(id); return l && CURSOS.some((c) => c.rol === rol && c.lecciones.includes(l)) ? [{ l, el: h.el }] : [] }).sort((p, q) => q.el.localeCompare(p.el)).slice(0, max)
