/** Iconos propios de SAYAGO: cada sección se dibuja con su escenario. Trazos en una caja de 24. */
export const ICONOS: Record<string, string> = {
  Hoy: 'M2 19h20M5 15.5h14M7.5 12a4.5 4.5 0 0 1 9 0M12 3v2M4.6 6.4 6 7.8M19.4 6.4 18 7.8',
  Entreno: 'M1.5 12h21M6 6v12M9 8.5v7M18 6v12M15 8.5v7',
  Dieta: 'M3 11h18a9 9 0 0 1-18 0ZM8.5 7.5c0-2 2-2 2-4M13.5 7.5c0-2 2-2 2-4',
  Cuerpo: 'M12 6.2a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2ZM5 9.5c2.5-1 4-1.3 7-1.3s4.5.3 7 1.3M9 9v6l-1 7M15 9v6l1 7M9.500 15h5',
  Progreso: 'M1.500 20 8 8l4 7 3-4.500L22.500 20ZM8 8l1.800 5',
  Revisión: 'M5 21.500V3h14v18.500M5 21.500h14M9 21.500V7h10M15.800 14v1.500',
}
export function icono(x: CanvasRenderingContext2D, nombre: string, cx: number, cy: number, t: number, grosor = 1.8) {
  x.save(); x.translate(cx - t / 2, cy - t / 2); x.scale(t / 24, t / 24); x.lineWidth = grosor; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(ICONOS[nombre])); x.restore()
}
