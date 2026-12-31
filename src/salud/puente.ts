import type { PluginSalud } from 'sayago-salud'

/** La app instalada desde la tienda, no la web. Capacitor lo deja dicho antes de que cargue nada. */
export const nativa = () => !!(globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
/** `null` en la web: allí no hay de dónde leer. En la compilación de pruebas se puede poner un móvil de mentira para probar los recorridos; en la publicada, no. */
export async function puente(): Promise<PluginSalud | null> {
  if (__DEMO__) { const p = (globalThis as { __movilPrueba?: PluginSalud }).__movilPrueba; if (p) return p }
  if (!nativa()) return null
  const { Salud: S } = await import('sayago-salud')
  // envuelto a propósito: el objeto de Capacitor responde a cualquier nombre, también a `then`, y una promesa que lo devolviera no acabaría nunca
  return { estado: () => S.estado(), permisos: (o) => S.permisos(o), pedir: (o) => S.pedir(o), leer: (o) => S.leer(o), fondo: (o) => S.fondo(o), apagar: () => S.apagar(), abrirAjustes: () => S.abrirAjustes() }
}
