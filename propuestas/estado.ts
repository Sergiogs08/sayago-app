/** Datos de ejemplo de las maquetas */
export const estado = { ejercicio: 'Press banca', musculo: 'Pectoral', serie: 2, total: 4, kg: 72.5, reps: 8, rir: 2, antes: { kg: 72.5, reps: 8, rir: 2 }, hechas: [{ kg: 72.5, reps: 9, rir: 2 }], mejor: { kg: 72.5, reps: 9 } }
export type Campo = 'kg' | 'reps' | 'rir'
export const SALTO = { kg: 2.5, reps: 1, rir: 1 }
export const mover = (c: Campo, s: number) => { estado[c] = Math.max(0, estado[c] + s * SALTO[c]) }
export const n = (x: number) => x.toLocaleString('es-ES', { maximumFractionDigits: 2 })
