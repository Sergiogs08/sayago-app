const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25]
export const BARRA = 20
/** Discos por lado para una barra olímpica de 20 kg. `falta` es lo que no se puede cargar con discos normales. */
export function discos(kg: number, barra = BARRA) {
  let r = Math.max(0, (kg - barra) / 2)
  const lado: number[] = []
  for (const d of DISCOS) while (r >= d - 1e-9) { lado.push(d); r -= d }
  return { lado, falta: Math.round(r * 200) / 100, menor: kg < barra }
}
