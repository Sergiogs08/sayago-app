/** Metal de cada nivel: cambia cada tres */
export const METAL_NIVEL = (n: number) => Math.min(6, Math.floor((n - 1) / 3))
/** Bronce, plata y oro */
export const METAL_TROFEO = [3, 2, 5] as const
