import { CAPAS, conDemo, SALA, tieneDemo, VER, VER_FOTO } from '../maniqui/indice.ts'
import { fotoDe, rutaFoto as rutaPlato } from '../dominio/fotos.ts'
import type { Dieta, Rutina } from '../dominio/tipos.ts'
import { FIGURA } from '../escena/partes.ts'
import { rutaFoto } from './FotoEj.tsx'

declare const __CATALOGO__: string
const VIVAS = [`fotos-${VER_FOTO}`, `maniqui-${VER}`, 'figura-hd-12', 'foto-2', 'figura-12'], DE = /^(fotos?|maniqui|figura(-hd)?)-/
/** Guarda lo que falte. Una que falle no deja al resto fuera, y una página en lugar de una imagen no se guarda como si lo fuera. */
const mete = async (nombre: string, us: string[]) => {
  const c = await caches.open(nombre), ya = new Set((await c.keys()).map((r) => { const u = new URL(r.url); return u.pathname + u.search })), faltan = us.filter((u) => !ya.has(u)); let mal = 0
  for (let i = 0; i < faltan.length && navigator.onLine; i += 6) await Promise.all(faltan.slice(i, i + 6).map(async (u) => { try { const r = await fetch(u); if (r.ok && !/text\/html/.test(r.headers.get('content-type') ?? '')) await c.put(u, r); else mal++ } catch { mal++ } }))
  if (mal || !navigator.onLine) cortado = true
}
let cortado = false
/** Antes de salir hacia el gimnasio: guarda las fotos de su rutina y su dieta y el atleta en 3D, para que el entreno se vea igual sin cobertura. De paso tira lo de versiones anteriores */
export function llena(r: Rutina | undefined, dt: Dieta | undefined, tomas?: () => Promise<string[]>, arena?: () => Promise<{ medallas: string[]; marca: string[] }>): () => void {
  if (!('caches' in window) || !navigator.serviceWorker) return () => {}
  let vivo = true, h = 0
  // si la cobertura se fue a medias, al volver sigue por donde iba: lo guardado no se baja otra vez
  let corre = false; const vuelve = () => { if (cortado || corre) sale() }, sale = () => { clearTimeout(h); cortado = false; h = window.setTimeout(() => void (async () => {
    if (!navigator.onLine) { cortado = true; return } corre = true
    await navigator.serviceWorker.ready; if (!vivo) return
    for (const k of await caches.keys()) if (DE.test(k) && !VIVAS.includes(k)) await caches.delete(k)
    const ids = [...new Set((r?.dias ?? []).flatMap((d) => d.items.map((i) => i.ejercicioId)))].filter(tieneDemo)
    await mete(VIVAS[0]!, ids.map(rutaFoto))
    await mete('comidas', [...new Set((dt?.dias ?? []).flatMap((d) => d.comidas.flatMap((c) => { const f = fotoDe(c); return f ? [rutaPlato(f)] : [] })))])
    if (vivo && tomas) await mete('foto-2', await tomas())
    if (vivo && arena) { const q = await arena(); await mete('medallas-1', q.medallas); await mete('marca-1', q.marca) }
    const red = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    if (!vivo || red?.saveData || /2g|3g/.test(red?.effectiveType ?? '')) return
    if (ids.length) await mete(VIVAS[1]!, [SALA, `/maniqui/atleta${VER}.${typeof DecompressionStream === 'undefined' ? 'bin' : 'sgz'}`, ...CAPAS.map((c) => `/maniqui/${c}${VER}.webp`)])
    // el catálogo de productos, para apuntar comida sin cobertura
    if (vivo && dt && (dt.modo ?? 'cerrada') !== 'cerrada') await mete(`alimentos-${__CATALOGO__}`, [`/alimentos/1.txt?v=${__CATALOGO__}`])
    // y las demás fotos, que juntas pesan poco más de un mega: la técnica se consulta en el gimnasio
    if (vivo) await mete(VIVAS[0]!, conDemo().map(rutaFoto))
    // el cuerpo, para girarlo entero sin red; de frente y de espaldas ya está desde el principio
    if (vivo) await mete('figura-12', Array.from({ length: 32 }, (_, k) => String(k).padStart(2, '0')).filter((k) => k !== '02' && k !== '18').flatMap((k) => ['m', 'o', 'x'].map((q) => `${FIGURA}/${q}${k}.webp`)))
  })().catch(() => { cortado = true }).finally(() => { corre = false }), 1500) }
  addEventListener('online', vuelve); sale()
  return () => { vivo = false; clearTimeout(h); removeEventListener('online', vuelve) }
}
