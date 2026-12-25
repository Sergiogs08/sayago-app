/** Letra que llena un ancho: primero crece el cuerpo; si llega al tope y aún sobra sitio, se ensancha con el eje variable de Archivo. Nunca se deforma. Devuelve el cuerpo */
export function ajusta(s: HTMLElement, ancho: number, tope: number): number {
  const mide = (st: number, f: number) => { s.style.fontStretch = st + '%'; s.style.fontSize = f + 'px'; return s.offsetWidth }
  let st = 62, f = (ancho / (mide(62, 100) || 1)) * 100
  if (f > tope) { f = tope; let lo = 62, hi = 125; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (mide(m, f) > ancho) hi = m; else lo = m } st = lo }
  mide(st, f); return f
}
