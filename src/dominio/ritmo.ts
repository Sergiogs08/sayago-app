/** Los tres puntos de una repetición en el vídeo: empieza, cambia de sentido y termina */
export type Marcas = readonly [number, number, number]
const suave = (x: number) => x * x * (3 - 2 * x)
/** Recorrido de la repetición (0 en la salida, 1 en el cambio de sentido) en el segundo `t` del vídeo. Fuera de lo marcado se repite al mismo ritmo */
export function recorridoEn(t: number, [a, b, c]: Marcas): number {
  const n = c - a, r = a + ((((t - a) % n) + n) % n)
  return r < b ? suave((r - a) / (b - a)) : 1 - suave((r - b) / (c - b))
}
