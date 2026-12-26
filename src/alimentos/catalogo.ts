import { codigoValido, deOFF, formas } from '../dominio/catalogo.ts'
import type { Comestible } from '../dominio/nutricion.ts'

export interface Hallado { hay: Comestible[]; total: number; corregido?: string; /** ya se ha buscado en todos los productos, no solo en los más usados */ entero: boolean }
let w: Worker | null = null, n = 0; const espera = new Map<number, [(v: never) => void, (e: Error) => void]>()
function pide<T>(m: object): Promise<T> {
  if (!w) { w = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<{ n: number; r: never; error?: boolean }>) => { const f = espera.get(e.data.n); espera.delete(e.data.n); if (e.data.error) f?.[1](new Error('sin catálogo')); else f?.[0](e.data.r) }; w.onerror = () => { for (const [, no] of espera.values()) no(new Error('sin catálogo')); espera.clear(); w = null } }
  return new Promise<T>((ok, no) => { espera.set(++n, [ok as never, no]); w!.postMessage({ n, ...m }) })
}
/** Deja el catálogo listo antes de que se escriba la primera letra */
export const prepara = () => { void pide({}).catch(() => {}) }
export const busca = (q: string, desde = 0, todo = false) => pide<Hallado>({ q, desde, todo })

/** Productos que ya se han escaneado en este dispositivo: la segunda vez salen sin conexión */
const VISTOS = 'sayago-productos'
const vistos = (): Record<string, Comestible> => { try { return JSON.parse(localStorage.getItem(VISTOS) ?? '{}') as Record<string, Comestible> } catch { return {} } }
const recuerda = (c: Comestible) => { try { const v = Object.entries({ ...vistos(), [c.codigo!]: c }).slice(-200); localStorage.setItem(VISTOS, JSON.stringify(Object.fromEntries(v))) } catch { /* sin espacio: se volverá a pedir */ } }
export type Lectura = { c: Comestible } | { falta: 'no-existe' | 'incompleto' | 'sin-conexion' | 'mal-leido'; nombre?: string }
/** Primero lo que hay en el móvil; si no, se pregunta a Open Food Facts solo por ese código, sin mandar nada de quien pregunta. */
export async function porCodigo(codigo: string): Promise<Lectura> {
  if (!codigoValido(codigo)) return { falta: 'mal-leido' }
  const v = vistos(); for (const f of formas(codigo)) if (v[f]) return { c: v[f] }
  const l = await pide<Comestible | null>({ codigo }).catch(() => null); if (l) return { c: l }
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=code,product_name,product_name_es,brands,quantity,serving_quantity,nutriments`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
    if (r.status === 404) return { falta: 'no-existe' }; if (!r.ok) return { falta: 'sin-conexion' }
    const o = deOFF(await r.json()); if (!o) return { falta: 'no-existe' }; if ('incompleto' in o) return { falta: 'incompleto', ...(o.nombre && { nombre: o.nombre }) }
    recuerda(o); return { c: o }
  } catch { return { falta: 'sin-conexion' } }
}
