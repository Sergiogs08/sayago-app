import { num } from '../../dominio/fechas.ts'
import { disco, type Disco, type Estado, type Traje } from '../../progreso/disco.ts'
import type { Forma, Medalla, Metal } from '../forja.ts'
import { GLIFOS } from './glifos.ts'

/* Cada medalla se forja en la tarjeta gráfica: silueta, relieve, grabado y dorso con la fecha. Las miniaturas se hacen una vez, de una en una, y se guardan en memoria. */
export interface Pieza { clave: string; /** «familia/cifra»: su foto y su geometría en `public/medallas` */ foto?: string; forma: Forma; metal: Metal; glifo: string; /** número o palabra corta bajo el dibujo */ cifra: string; /** nombre, grabado abajo */ pie: string; /** líneas del dorso */ dorso: string[]; /** trazo de la firma, en 300 × 120 */ firma?: string }
/** Cambia al rehacer las medallas: los móviles guardan las anteriores */
export const VER_MEDALLA = 1
const FORMA: Record<Forma, Traje['forma']> = { disco: 1, hexagono: 2, engranaje: 3, escudo: 4, estrella: 5, octogono: 6 }
export const METAL: Record<Metal, number> = { hierro: 1, bronce: 3.7, plata: 2, oro: 5, fuego: 0.35 }
const N = 1024
function lienzo() { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; return { c, g } }
const letra = (px: number, w = 800, ancho = 'semi-expanded') => `${w} ${ancho} ${px}px "Archivo Variable", sans-serif`
const cabe = (g: CanvasRenderingContext2D, t: string, y: number, px: number, w: number, color: string) => { g.font = letra(px); const m = g.measureText(t).width; if (m > w) px = (px * w) / m; g.font = letra(px); g.fillStyle = color; g.fillText(t, N / 2, y) }
/** Verde con borde suave: así el relieve coge luz como si estuviera acuñado */
const relieve = (g: CanvasRenderingContext2D, pinta: () => void) => { g.save(); g.filter = 'blur(5px)'; pinta(); g.restore() }
/** En pequeño no caben las letras: dibujo y número más grandes, y sin nombre */
function cara(p: Pieza, chica = false) {
  const { c, g } = lienzo(), sube = p.forma === 'escudo' ? -28 : 0, conCifra = !!p.cifra, y = N / 2 + (conCifra ? -118 : chica ? 0 : -34) + sube, e = conCifra ? (chica ? 15.6 : 13.6) : chica ? 22 : 17
  relieve(g, () => { g.strokeStyle = '#0f0'; g.lineWidth = chica ? 2.5 : 2.1; g.translate(N / 2 - 12 * e, y - 12 * e); g.scale(e, e); g.stroke(new Path2D(GLIFOS[p.glifo] ?? GLIFOS.aro!)) })
  if (conCifra) relieve(g, () => cabe(g, p.cifra, N / 2 + (chica ? 152 : 112) + sube, chica ? 250 : 178, p.forma === 'escudo' ? 440 : 480, '#0f0'))
  if (chica) return c
  const w = p.forma === 'escudo' ? 330 : p.forma === 'estrella' ? 420 : 500; cabe(g, p.pie.toUpperCase(), N / 2 + (conCifra ? 236 : 226) + sube * 1.6, 44, w, '#f00')
  return c
}
function dorso(p: Pieza) {
  // al girar se lee del derecho: el sombreador ya voltea el dorso
  const { c, g } = lienzo(); cabe(g, 'SAYAGO', p.firma ? 250 : 300, 64, 420, '#f00')
  const ls = p.dorso.slice(0, 4), y0 = p.firma ? 370 : N / 2 - (ls.length - 1) * 34; ls.forEach((t, i) => cabe(g, t, y0 + i * 72, i ? 46 : 58, 560, '#f00'))
  if (p.firma) { g.save(); g.strokeStyle = '#f00'; g.lineWidth = 3.4; g.translate(N / 2 - 240, 600); g.scale(1.6, 1.6); g.stroke(new Path2D(p.firma)); g.restore() }
  return c
}
export const traje = (p: Pieza, chica = false): Traje => ({ forma: FORMA[p.forma], cara: cara(p, chica), dorso: dorso(p), ascua: p.metal === 'fuego' })
const fecha = (f: string) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(f + 'T12:00'))
export const piezaDe = (m: Medalla): Pieza => ({ clave: m.id + (m.ya?.f ?? ''), foto: `${m.familia.id}/${m.meta}`, forma: m.familia.forma, metal: m.metal, glifo: m.familia.glifo, cifra: m.grabado, pie: m.familia.nombre, dorso: [m.nombre, ...(m.ya?.f ? [fecha(m.ya.f)] : []), ...(m.ya?.t ? [m.ya.t.replace(/^Semana del (\d{4})-(\d\d)-(\d\d)$/, (_, a, b, c) => `Semana del ${+c}/${+b}/${a}`)] : [])] })
export const piezaFirma = (r: { id: string; titulo: string; forma: Forma | 'escudo'; metal: Metal; fecha: string; de: string; firma?: string }): Pieza => ({ clave: 'firma:' + r.id, ...(['escudo', 'disco', 'hexagono', 'estrella'].includes(r.forma) && r.metal !== 'hierro' && { foto: `${r.firma ? 'lisa' : 'firma'}-${r.forma}/${r.metal}` }), forma: r.forma, metal: r.metal, glifo: 'firma', cifra: '', pie: r.titulo, dorso: [fecha(r.fecha), r.de], ...(r.firma && { firma: r.firma }) })
export { num }

const hechas = new Map<string, string>(); let D: Disco | null | undefined, lz: HTMLCanvasElement, cola: { p: Pieza; ok: (u: string | null) => void }[] = [], ocupada = false
const listas = () => Promise.all([letra(100), letra(44)].map((f) => document.fonts.load(f))).catch(() => {})
export const yaHecha = (clave: string) => hechas.get(clave)
/** Miniatura de una medalla. Null si el móvil no puede con WebGL2: entonces se dibuja plana. */
export function miniatura(p: Pieza): Promise<string | null> {
  const h = hechas.get(p.clave); if (h) return Promise.resolve(h)
  return new Promise((ok) => { cola.push({ p, ok }); if (!ocupada) void trabaja() })
}
const reposo: Estado = { giro: -0.3, alza: 0.12, calor: 0, luces: 0, metal: 1, t: 1 }
async function trabaja() {
  ocupada = true; await listas()
  while (cola.length) {
    const { p, ok } = cola.shift()!, h = hechas.get(p.clave); if (h) { ok(h); continue }
    if (D === undefined) { lz = document.createElement('canvas'); lz.width = lz.height = 264; D = disco(lz, false) }
    if (!D) { ok(null); continue }
    D.viste(traje(p, true)); D.pinta({ ...reposo, metal: METAL[p.metal] })
    const b = await new Promise<Blob | null>((si) => lz.toBlob(si, 'image/webp', 0.92)), u = b && URL.createObjectURL(b); if (u) hechas.set(p.clave, u); ok(u)
    await new Promise((si) => 'requestIdleCallback' in window ? requestIdleCallback(si, { timeout: 60 }) : setTimeout(si, 8)) // nunca dos seguidas: la pantalla sigue respondiendo
  }
  // el contexto se suelta al terminar: los móviles dan pocos y la estatua necesita el suyo
  D?.suelta(); D = undefined; ocupada = false
}
