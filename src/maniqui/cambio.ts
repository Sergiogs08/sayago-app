/** Secuencia por extremo. El cero representa el cierre, nunca un disco. */
export function cambio(antes: number[], despues: number[], cierre: boolean, t: number) {
  const fila = (ds: number[]) => cierre && ds.length ? [...ds, 0] : ds
  const origen = fila(antes), destino = fila(despues)
  let fijos = 0
  while (fijos < origen.length && origen[fijos] === destino[fijos]) fijos++
  const salen = origen.length - fijos, total = salen + destino.length - fijos
  const reloj = Math.max(0, Math.min(1, t)) * total
  const paso = Math.floor(reloj), fase = reloj - paso
  const quita = paso < salen
  const n = quita ? origen.length - paso : fijos + paso - salen + 1
  const piezas = (quita ? origen : destino).slice(0, n)
  // Una pieza en movimiento. El rebote solo ocurre después del contacto.
  const golpe = fase > .8 ? .028 * Math.sin((fase - .8) * 5 * Math.PI) : 0
  const salida = fase * fase * (3 - 2 * fase)
  const entrada = Math.max(0, 1 - fase / .8) ** 1.45
  return { piezas, avance: paso >= total ? 0 : quita ? salida : entrada, rebote: quita ? 0 : golpe,
    impactos: Math.max(0, Math.floor(reloj + .2) - salen) }
}
