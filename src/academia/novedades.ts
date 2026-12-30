import type { Rol } from './tipos.ts'
import { leeAvance, type Avance } from './progreso.ts'
import { leccion } from './cursos/indice.ts'

/** Al publicar algo nuevo se añade aquí una línea con la lección que lo enseña. Quien ya conoce la app aprende solo esto. */
export interface Novedad { id: string; rol: Rol; f: string; t: string; q: string; leccion: string }
export const NOVEDADES: Novedad[] = [
  { id: 'hoy-26', rol: 'atleta', f: '2026-12-30', t: 'Hoy, reordenado', q: 'Primero lo que te espera, después lo que se anota y tu semana.', leccion: 'hoy-lectura' },
  { id: 'comparar-26', rol: 'atleta', f: '2026-12-30', t: 'Compara dos etapas', q: 'Enfrenta dos periodos de la misma duración.', leccion: 'comparar-periodos' },
  { id: 'cambios-26', rol: 'atleta', f: '2026-12-30', t: 'Qué ha cambiado y por qué', q: 'Cada versión de tu plan, con el motivo.', leccion: 'cambios-plan' },
  { id: 'seguidas-26', rol: 'preparador', f: '2026-12-30', t: 'Revisar seguidas', q: 'Una revisión detrás de otra, con su análisis y un borrador.', leccion: 'revisar-seguidas' },
  { id: 'renovar-26', rol: 'preparador', f: '2026-12-30', t: 'Borradores de los planes que se acaban', q: 'Se preparan de una vez y se aprueban uno a uno.', leccion: 'renovar-planes' },
  { id: 'varios-26', rol: 'preparador', f: '2026-12-30', t: 'Escribir a varios', q: 'El mismo texto, a cada persona por separado.', leccion: 'escribir-varios' },
]
/** Fecha de la última novedad sin ver, para el punto del «?» */
export const ultima = (id: string, rol: Rol): string | undefined => novedades(leeAvance(id), rol).map((n) => n.f).sort().at(-1)
/** Las que faltan por ver: ni aprendidas ni apartadas. También las lecciones que han cambiado desde que se hicieron. */
export function novedades(a: Avance, rol: Rol): Novedad[] {
  if (a.callar) return []
  const nuevas = NOVEDADES.filter((n) => n.rol === rol && !a.vistas?.includes(n.id) && leccion(n.leccion) && (a.hechas[n.leccion]?.v ?? 0) < (leccion(n.leccion)!.v ?? 1))
  const cambian = Object.entries(a.hechas).flatMap(([id, h]) => { const l = leccion(id), k = `v-${id}-${l?.v ?? 1}`; return l && h.v < (l.v ?? 1) && !a.vistas?.includes(k) && !nuevas.some((n) => n.leccion === id) ? [{ id: k, rol, f: h.el, t: `Ha cambiado: ${l.t.toLowerCase()}`, q: 'Ya no funciona igual que cuando lo aprendiste.', leccion: id }] : [] })
  return [...nuevas, ...cambian]
}
