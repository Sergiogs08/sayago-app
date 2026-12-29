import { CAPAS, conDemo, SALA, tieneDemo, VER, VER_FOTO } from '../maniqui/indice.ts'
import { fotoDe, rutaFoto as rutaPlato } from '../dominio/fotos.ts'
import type { Dieta, Rutina } from '../dominio/tipos.ts'
import { rutaFoto } from './FotoEj.tsx'

declare const __CATALOGO__: string
const VIVAS = [`fotos-${VER_FOTO}`, `maniqui-${VER}`, 'figura-hd-12'], DE = /^(fotos|maniqui|figura-hd)-/
const mete = async (nombre: string, us: string[]) => { const c = await caches.open(nombre); const ya = new Set((await c.keys()).map((r) => new URL(r.url).pathname)), faltan = us.filter((u) => !ya.has(u)); for (let i = 0; i < faltan.length; i += 6) await Promise.all(faltan.slice(i, i + 6).map((u) => c.add(u))) }
/** Antes de salir hacia el gimnasio: guarda las fotos de su rutina y su dieta y el atleta en 3D, para que el entreno se vea igual sin cobertura. De paso tira lo de versiones anteriores */
export function llena(r: Rutina | undefined, dt: Dieta | undefined, tomas?: () => Promise<string[]>): () => void {
  if (!('caches' in window) || !navigator.serviceWorker) return () => {}
  let vivo = true
  const h = setTimeout(() => void (async () => {
    await navigator.serviceWorker.ready; if (!vivo) return
    for (const k of await caches.keys()) if (DE.test(k) && !VIVAS.includes(k)) await caches.delete(k)
    const ids = [...new Set((r?.dias ?? []).flatMap((d) => d.items.map((i) => i.ejercicioId)))].filter(tieneDemo)
    await mete(VIVAS[0]!, ids.map(rutaFoto))
    await mete('comidas', [...new Set((dt?.dias ?? []).flatMap((d) => d.comidas.flatMap((c) => { const f = fotoDe(c); return f ? [rutaPlato(f)] : [] })))])
    if (vivo && tomas) await mete('foto-1', await tomas())
    const red = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    if (!vivo || red?.saveData || /2g|3g/.test(red?.effectiveType ?? '')) return
    if (ids.length) await mete(VIVAS[1]!, [SALA, `/maniqui/atleta${VER}.${typeof DecompressionStream === 'undefined' ? 'bin' : 'sgz'}`, ...CAPAS.map((c) => `/maniqui/${c}${VER}.webp`)])
    // el catálogo de productos, para apuntar comida sin cobertura
    if (vivo && dt && (dt.modo ?? 'cerrada') !== 'cerrada') await mete(`alimentos-${__CATALOGO__}`, [`/alimentos/1.txt?v=${__CATALOGO__}`])
    // y las demás fotos, que juntas pesan poco más de un mega: la técnica se consulta en el gimnasio
    if (vivo) await mete(VIVAS[0]!, conDemo().map(rutaFoto))
  })().catch(() => { /* sin red: otra vez será */ }), 1500)
  return () => { vivo = false; clearTimeout(h) }
}
