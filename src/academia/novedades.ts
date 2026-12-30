import type { Rol } from './tipos.ts'
import type { Avance } from './progreso.ts'
import { leccion } from './cursos/indice.ts'
import { alcance, NOVEDADES, type Novedad } from './punto.ts'

/** Las que faltan por ver: ni aprendidas ni apartadas. También las lecciones que han cambiado desde que se hicieron. */
export function novedades(a: Avance, rol: Rol): Novedad[] {
  if (a.callar) return []
  const nuevas = NOVEDADES.filter((n) => n.rol === rol && (!n.para || alcance.multi) && !a.vistas?.includes(n.id) && leccion(n.leccion) && (a.hechas[n.leccion]?.v ?? 0) < (leccion(n.leccion)!.v ?? 1))
  const cambian = Object.entries(a.hechas).flatMap(([id, h]) => { const l = leccion(id), k = `v-${id}-${l?.v ?? 1}`; return l && h.v < (l.v ?? 1) && !a.vistas?.includes(k) && !nuevas.some((n) => n.leccion === id) ? [{ id: k, rol, f: h.el, t: `Ha cambiado: ${l.t.toLowerCase()}`, q: 'Ya no funciona igual que cuando lo aprendiste.', leccion: id }] : [] })
  return [...nuevas, ...cambian]
}
