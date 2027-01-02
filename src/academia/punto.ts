import type { Rol } from './tipos.ts'
import { leeAvance } from './progreso.ts'

/** Al publicar algo nuevo se añade aquí una línea con la lección que lo enseña. Quien ya conoce la app aprende solo esto. */
/** Lo que usa quien está dentro. A quien solo va al gimnasio no se le ofrecen lecciones ni novedades de lo que no tiene. */
export const alcance = { multi: true }
export interface Novedad { id: string; rol: Rol; para?: 'multi'; f: string; t: string; q: string; leccion: string }
export const NOVEDADES: Novedad[] = [
  { id: 'nivel-27', rol: 'preparador', f: '2027-01-01', t: 'El nivel y el sexo, a la vista', q: 'Elígelos al proponer una rutina. Te avisa si el cuestionario indica más nivel.', leccion: 'proponer-rutina' },
  { id: 'varias-27', rol: 'atleta', para: 'multi', f: '2027-01-01', t: 'Todas tus disciplinas, juntas', q: 'Varias sesiones al día, cronómetro, tus pruebas y tu carga.', leccion: 'varias-sesiones' },
  { id: 'hibrido-27', rol: 'preparador', f: '2027-01-01', t: 'Preparación híbrida y oposiciones', q: 'Carrera, agua, convocatorias, baremos y carga, para quien lo necesite.', leccion: 'configurar-hibrido' },
  { id: 'importar-27', rol: 'preparador', f: '2027-01-01', t: 'Trae una planificación entera', q: 'Entrenos, pruebas y menú desde un solo archivo.', leccion: 'importar-plan' },
  { id: 'color-26', rol: 'atleta', f: '2026-12-31', t: 'Pon SAYAGO a tu gusto', q: 'Cinco colores de acento y hasta cuatro accesos rápidos en Hoy.', leccion: 'color-acento' },
  { id: 'pulso-26', rol: 'preparador', f: '2026-12-31', t: 'Tu equipo de un vistazo', q: 'El Radar enseña cuánto cumple cada persona y quién te necesita ya.', leccion: 'radar' },
  { id: 'hoy-26', rol: 'atleta', f: '2026-12-30', t: 'Hoy, reordenado', q: 'Primero lo que te espera, después lo que se anota y tu semana.', leccion: 'hoy-lectura' },
  { id: 'comparar-26', rol: 'atleta', f: '2026-12-30', t: 'Compara dos etapas', q: 'Enfrenta dos periodos de la misma duración.', leccion: 'comparar-periodos' },
  { id: 'cambios-26', rol: 'atleta', f: '2026-12-30', t: 'Qué ha cambiado y por qué', q: 'Cada versión de tu plan, con el motivo.', leccion: 'cambios-plan' },
  { id: 'movil-27', rol: 'preparador', f: '2026-12-31', t: 'Datos del móvil', q: 'Pasos, sueño y pulso de quien lo comparta, comparados con lo suyo.', leccion: 'datos-del-movil' },
  { id: 'decidir-27', rol: 'preparador', f: '2026-12-31', t: 'Decidir de una vez', q: 'El cambio, el mensaje y el seguimiento con una sola aprobación.', leccion: 'decidir-una-vez' },
  { id: 'reglas-27', rol: 'preparador', f: '2026-12-31', t: 'Tus reglas', q: 'Lo que fijas cuenta en cada propuesta, y los avisos quedan escritos.', leccion: 'tus-reglas' },
  { id: 'jornada-26', rol: 'preparador', f: '2026-12-31', t: 'Empezar jornada', q: 'Una cosa detrás de otra, con lo que hace falta para resolverla.', leccion: 'jornada' },
  { id: 'seguidas-26', rol: 'preparador', f: '2026-12-30', t: 'Revisar seguidas', q: 'Una revisión detrás de otra, con su análisis y un borrador.', leccion: 'revisar-seguidas' },
  { id: 'renovar-26', rol: 'preparador', f: '2026-12-30', t: 'Borradores de los planes que se acaban', q: 'Se preparan de una vez y se aprueban uno a uno.', leccion: 'renovar-planes' },
  { id: 'varios-26', rol: 'preparador', f: '2026-12-30', t: 'Escribir a varios', q: 'El mismo texto, a cada persona por separado.', leccion: 'escribir-varios' },
]
/** Versión de cada lección que ha cambiado lo que enseña. Quien la hizo antes la vuelve a ver como novedad: `'rir': 2` */
export const VERSIONES: Record<string, number> = { terminar: 2, descarga: 2, sueno: 2, peso: 2, 'resumen-progreso': 3, rir: 2, 'nota-voz': 2, 'movimiento-sonido': 2, radar: 4, situacion: 2, atajos: 2, 'proponer-rutina': 2, 'alta-enlace': 2 }
/** Fecha de la última novedad sin ver, para el punto del «?». Se mira en cada arranque: por eso esto va aparte del catálogo de lecciones, que pesa. */
export function ultima(id: string, rol: Rol): string | undefined {
  const a = leeAvance(id); if (a.callar) return undefined
  return [...NOVEDADES.filter((n) => n.rol === rol && (!n.para || alcance.multi) && !a.vistas?.includes(n.id) && (a.hechas[n.leccion]?.v ?? 0) < (VERSIONES[n.leccion] ?? 1)).map((n) => n.f), ...Object.entries(a.hechas).filter(([k, h]) => h.v < (VERSIONES[k] ?? 1) && !a.vistas?.includes(`v-${k}-${VERSIONES[k] ?? 1}`)).map(([, h]) => h.el)].sort().at(-1)
}
