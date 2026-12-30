/** Accesos rápidos de Hoy: atajos a sitios que ya existen. Los elige cada uno en Ajustes; de entrada no hay ninguno. */
export const ACCESOS = {
  dia: ['Todo mi día', '/dia'], compra: ['Lista de la compra', '/dieta/compra'], medidas: ['Medidas', '/medidas'], cuerpo: ['Mapa muscular', '/cuerpo'], fuerza: ['Fuerza', '/progreso/fuerza'], historial: ['Sesiones hechas', '/progreso/historial'], tecnica: ['Técnica', '/tecnica'], vitrina: ['Mis medallas', '/arena/vitrina'], academia: ['Academy', '/academia'],
} as const
export type Acceso = keyof typeof ACCESOS
export const MAX_ACCESOS = 4
export const accesosDe = (xs: readonly string[] | undefined): Acceso[] => [...new Set(xs ?? [])].filter((q): q is Acceso => q in ACCESOS).slice(0, MAX_ACCESOS)
