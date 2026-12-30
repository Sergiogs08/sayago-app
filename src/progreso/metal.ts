/** Metal de cada nivel: cambia cada tres */
export const METAL_NIVEL = (n: number) => Math.min(6, Math.floor((n - 1) / 3))
