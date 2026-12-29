/** Cuánta definición aguanta este móvil mientras algo en 3D se mueve. Se aprende con el reloj, se guarda y la próxima vez se arranca ya fluido: antes baja la definición que el ritmo. Lo que está quieto se pinta siempre entero. */
const MUESTRA = 6, BIEN = 18, MAL = 21.5
export const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
export class Soltura {
  v: number; private ms: number[] = []; private tope: number; private antes = 0; private previa = 0; private sin = 0; private finos = 0; private suelta = false
  constructor(private clave: string, private min: number, private max: number, inicial: number) { let g = NaN; try { g = Number(localStorage.getItem('sayago-soltura-' + clave) ?? NaN) } catch { /* sin almacén */ } this.v = g >= min && g <= max ? g : inicial; this.tope = max }
  /** Al empezar a moverse: lo que ha pasado parado no cuenta */
  arranca() { this.ms = [] }
  /** Milisegundos desde el fotograma anterior */
  cuadro(ms: number) {
    if (this.suelta || ms > 600) return; this.ms.push(ms); if (this.ms.length < MUESTRA) return
    // el peor de cada tanda no cuenta: suele ser una imagen que llega, no el dibujo
    const m = this.ms.sort((a, b) => a - b).slice(0, -1).reduce((a, x) => a + x, 0) / (MUESTRA - 1); this.ms = []
    if (m > MAL) {
      this.finos = 0
      // si con menos puntos va igual, el límite no es el dibujo (ahorro de batería a 30 por segundo): se devuelve la definición y no se toca más
      if (this.antes && m > this.antes * 0.93) { if (++this.sin > 2) { this.v = this.previa; this.suelta = true; return } } else { this.sin = 0; this.previa = this.v }
      if (this.v <= this.min) return; this.antes = m; this.tope = Math.max(this.min, this.v * 0.94); this.pon(this.v * Math.max(0.6, Math.min(0.92, Math.sqrt(17 / m))))
    } else { this.antes = 0; this.sin = 0; if (m < BIEN && ++this.finos > 8 && this.v < this.tope) { this.finos = 0; this.pon(Math.min(this.tope, this.v * 1.1)) } }
  }
  private pon(v: number) { this.v = Math.max(this.min, Math.min(this.max, v)); try { localStorage.setItem('sayago-soltura-' + this.clave, this.v.toFixed(2)) } catch { /* sin almacén */ } }
}
/** De los puntos que pediría la pantalla, qué parte se pinta en un ejercicio en marcha */
export const SOLTURA = new Soltura('ejercicio', 0.4, 1, TACTIL ? 0.75 : 1)
/** Puntos por píxel de la figura mientras gira o viaja */
export const SOLTURA_FIGURA = new Soltura('figura', 0.75, 2, TACTIL ? 1.4 : 2)
