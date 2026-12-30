/** Lo que alguien escribe en un campo de número. Vacío no es cero, y una coma suelta no es nada todavía. */
export type Leido = { e: 'vacio' | 'invalido'; n: null } | { e: 'valor'; n: number }
export function leeNumero(t: string, max = Infinity): Leido {
  const s = t.trim(); if (!s) return { e: 'vacio', n: null }
  if (!/^\d*[.,]?\d*$/.test(s) || !/\d/.test(s)) return { e: 'invalido', n: null }
  const n = Number(s.replace(',', '.')); return Number.isFinite(n) && n <= max ? { e: 'valor', n } : { e: 'invalido', n: null }
}

/** Los botones con los que se dice cuántas repeticiones más se podían hacer. Se empieza por la fila donde cae lo que pide el plan. */
export const FILAS_RIR = { baja: [0, 1, 2, 3], alta: [4, 5, 6, 7] } as const
export const filaRir = (pide: { rir: number }): keyof typeof FILAS_RIR => pide.rir >= 4 ? 'alta' : 'baja'
/** Lo que pide el plan: se enseña encendido */
export const pideRir = (r: number, pide: { rir: number; rirMax?: number | undefined }) => r >= pide.rir && r <= Math.max(pide.rir, pide.rirMax ?? 0)
