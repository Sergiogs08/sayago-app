import type { Curso, Leccion, Rol } from '../tipos.ts'
import { ARENA } from './arena.ts'
import { AJUSTES, COMUNICA, REVISIONES, TECNICA } from './comunica.ts'
import { ENTRENO } from './entreno.ts'
import { INICIO, PRIMEROS } from './inicio.ts'
import { HIBRIDO, MULTI } from './hibrido.ts'
import { MAS } from './mas.ts'
import { NUTRICION } from './nutricion.ts'
import { alcance, VERSIONES } from '../punto.ts'
import { ADMIN, CENTRO, CLIENTES, DIETAS, ECONOMIA, ESTUDIO, INTELIGENCIA, PROGRAMA, REVISA } from './preparador.ts'
import { DIARIO, PROGRESO } from './seguimiento.ts'

export const CURSOS: Curso[] = [PRIMEROS, INICIO, ENTRENO, NUTRICION, DIARIO, PROGRESO, HIBRIDO, TECNICA, REVISIONES, COMUNICA, ARENA, AJUSTES, CENTRO, CLIENTES, PROGRAMA, MULTI, DIETAS, REVISA, INTELIGENCIA, ESTUDIO, ECONOMIA, ADMIN].map((c) => ({ ...c, lecciones: [...c.lecciones, ...(MAS[c.id] ?? [])] }))
for (const c of CURSOS) for (const l of c.lecciones) if (VERSIONES[l.id]) l.v = VERSIONES[l.id]!
/** Las que se practican con la sesión abierta también se ofrecen dentro de ella */
for (const c of CURSOS) for (const l of c.lecciones) if (l.previa?.[0]?.hasta === 'boton:Ejercicio siguiente' && !l.sale?.includes('/entreno/sesion')) l.sale = [...(l.sale ?? []), '/entreno/sesion']
const DE = new Map<string, { l: Leccion; c: Curso }>(CURSOS.flatMap((c) => c.lecciones.map((l) => [l.id, { l, c }] as const)))
export const leccion = (id: string) => DE.get(id)?.l
export const cursoDe = (id: string) => DE.get(id)?.c
export const deRol = (r: Rol) => CURSOS.filter((c) => c.rol === r && (!c.para || alcance.multi))
/** La que va después en su curso */
export const siguienteDe = (id: string): Leccion | undefined => { const c = cursoDe(id); return c?.lecciones[c.lecciones.findIndex((l) => l.id === id) + 1] }
/** Solo al desarrollar y en las pruebas: la lista entera, para recorrerla de punta a punta sin copiarla en otro sitio */
if (__DEMO__ && typeof window !== 'undefined') (window as { __academia?: unknown }).__academia = CURSOS.flatMap((c) => c.lecciones.map((l) => ({ id: l.id, curso: c.id, rol: c.rol, pasos: l.pasos.length, ancha: l.ancha })))
