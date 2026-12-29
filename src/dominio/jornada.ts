/** Cómo se llama el momento del día en su pantalla de Hoy */
export function tramo(hora: number, abierta: boolean, hecha: boolean) {
  if (abierta) return 'Mientras entrenas'
  if (hecha) return 'Después de entrenar'
  return hora >= 20 ? 'Antes de acostarte' : hora < 12 ? 'Esta mañana' : 'Esta tarde'
}
