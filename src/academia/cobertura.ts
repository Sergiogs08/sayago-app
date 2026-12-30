import { CAMINOS } from './caminos.ts'
import { CURSOS, cursoDe, leccion } from './cursos/indice.ts'
import { DUDAS } from './dudas.ts'
import { NOVEDADES } from './novedades.ts'
import { PANTALLAS, type Pantalla } from './pantallas.ts'
import type { Leccion, Paso } from './tipos.ts'

const sin = (r: string) => r.split(/[?#]/)[0]!
/** Lecciones que se ofrecen al pedir ayuda en una pantalla */
export const leccionesDe = (p: Pantalla): Leccion[] => CURSOS.filter((c) => c.rol === p.rol).flatMap((c) => c.lecciones).filter((l) => [...(l.sale ?? []), l.desde].some((r) => p.r.test(sin(r))))
export const cobertura = () => PANTALLAS.map((p) => ({ p, ls: leccionesDe(p) }))
/** Lo que está mal escrito y se puede saber sin abrir la app. Vacío quiere decir bien. */
export function fallos(): string[] {
  const f: string[] = [], ids = new Set<string>(), SITIO = /^(boton|enlace|campo|seccion|toca|css):.+|^titulo:|^#.+/
  for (const c of CURSOS) for (const l of c.lecciones) {
    const di = (t: string) => f.push(`${c.id}/${l.id}: ${t}`)
    if (ids.has(l.id)) di('identificador repetido'); ids.add(l.id)
    if (!l.t || !l.s) di('sin título o sin resumen'); if (!l.desde.startsWith('/')) di('no dice en qué pantalla empieza'); if (!l.pasos.length) di('sin pasos')
    const mira = (p: Paso, n: string) => { for (const s of [p.en, p.hasta].flat()) if (s && !SITIO.test(s)) di(`${n}: no se entiende «${s}»`); if (p.haz && !p.en) di(`${n}: pide hacer algo sin decir dónde`); if (p.pregunta && !p.pregunta.op[p.pregunta.bien]) di(`${n}: la respuesta buena no existe`) }
    l.previa?.forEach((p, i) => mira(p, `preparación ${i + 1}`)); l.pasos.forEach((p, i) => { if (!p.t) di(`paso ${i + 1}: sin texto`); mira(p, `paso ${i + 1}`) })
    if (!PANTALLAS.some((p) => p.rol === c.rol && p.r.test(sin(l.desde)))) di(`empieza en ${l.desde}, que no tiene recorrido de pantalla`)
  }
  const titulos = new Map<string, string>(); for (const c of CURSOS) for (const l of c.lecciones) { const k = c.rol + l.t.toLowerCase(); if (titulos.has(k)) f.push(`${l.id} y ${titulos.get(k)}: mismo título`); titulos.set(k, l.id) }
  for (const [de, rol, id] of [...DUDAS.map((q) => ['pregunta frecuente', q.rol, q.leccion] as const), ...NOVEDADES.map((n) => ['novedad', n.rol, n.leccion] as const), ...CAMINOS.flatMap((c) => c.ls.map((l) => ['recorrido inicial', 'atleta', l] as const))]) if (!leccion(id) || cursoDe(id)!.rol !== rol) f.push(`${de}: la lección ${id} no existe`)
  for (const { p, ls } of cobertura()) if (!ls.length) f.push(`pantalla ${p.id}: ninguna lección la explica`)
  return f
}
