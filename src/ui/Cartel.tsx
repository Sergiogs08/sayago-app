import { useEffect, useState } from 'react'
import { VISTA } from '../escena/motor.ts'
import { FIGURA, IDS_PARTE, PARTES } from '../escena/partes.ts'
import type { Oro } from '../escena/Escena.tsx'
import { larga, num } from '../dominio/fechas.ts'
import { IDS_MUSCULO } from '../dominio/tipos.ts'
import { useMarco } from './contexto.tsx'
import { ISO, LETRAS, MARCA, PALABRA } from './identidad.ts'
import { Dialogo } from './piezas.tsx'

export interface Entrenado { nombre: string; fecha: string; series: number; kilos: number; marcas: { nombre: string; serie: string }[]; oro: Oro }
export const W = 1080, H = 1920, letra = (peso: number, px: number, ancho = 'extra-condensed') => `${peso} ${ancho} ${px}px "Archivo Variable", sans-serif`
const trae = async (u: string, datos = false) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob(), datos ? { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } : undefined) }
const pixeles = (b: ImageBitmap) => { const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height) }
/** La estatua con lo que se ha entrenado encendido, en grande */
export async function figura(oro: Oro, espalda?: boolean) {
  const ms = IDS_MUSCULO.filter((m) => (oro[m] ?? 0) > 0.3), v = (espalda ?? ms.reduce((a, m) => a + (Math.abs(VISTA[m][0] - 180) < 75 ? 1 : -1), 0) > 0) ? '18' : '02'
  // sin conexión y sin haberla visto antes, vale la pequeña, que viene instalada con la app
  const tres = (d: string) => Promise.all([trae(`${FIGURA}${d}/m${v}.webp`), trae(`${FIGURA}${d}/o${v}.webp`), trae(`${FIGURA}${d}/x${v}.webp`, true)])
  const [m, o, x] = (await tres('/hd').catch(() => tres(''))).map(pixeles) as [ImageData, ImageData, ImageData], t = [0, ...IDS_PARTE.map((q) => oro[PARTES[q].de] ?? 0)]
  for (let i = 0; i < m.data.length; i += 4) { const q = t[Math.round(x.data[i]! / 4)] ?? 0, e = (q > 0.05 ? Math.min(1, 0.45 + q * 0.6) : 0) * (x.data[i + 1]! > 200 ? 1 : 0); const au = Math.min(1, Math.max(0, (Math.max(o.data[i]!, o.data[i + 1]!) - 8) / 28)) * e; if (au) for (let k = 0; k < 3; k++) m.data[i + k] = m.data[i + k]! * (1 - au) + o.data[i + k]! * au }
  const c = new OffscreenCanvas(m.width, m.height); c.getContext('2d')!.putImageData(m, 0, 0); return c
}
/** El símbolo, en cualquier lienzo: `t` es el alto y devuelve lo que ocupa de ancho */
export const isoEn = (g: CanvasRenderingContext2D, x: number, y: number, t: number) => { const [w, h] = ISO.caja; g.save(); g.translate(x, y); g.scale(t / h, t / h); g.fillStyle = '#f5f3ee'; g.fill(new Path2D(ISO.a)); g.fillStyle = '#ff641f'; g.fill(new Path2D(ISO.b)); g.restore(); return (t * w) / h }
/** Símbolo y nombre en una línea; `y` es el borde de arriba del símbolo */
export const firmaEn = (g: CanvasRenderingContext2D, x: number, y: number, t: number) => { const w = isoEn(g, x, y, t), al = t * 0.62; if (MARCA === 'encaje') { g.fillText('SAYAGO', x + t * 1.36, y + t * 0.82); return } g.save(); g.fillStyle = '#f5f3ee'; g.translate(x + w + t * 0.34, y + (t - al) / 2); g.scale(al / 100, al / 100); let en = 0; for (const [l, q] of PALABRA) { g.translate(q - en, 0); en = q; g.fill(new Path2D(LETRAS[l]), 'evenodd') } g.restore() }
/** El entreno en una imagen vertical, del tamaño de una historia. Se dibuja en el móvil: no sale de él hasta que la persona la comparte */
export async function dibuja(e: Entrenado): Promise<Blob> {
  const [f] = await Promise.all([figura(e.oro), document.fonts.load(letra(700, 100)), document.fonts.load(letra(800, 60, 'expanded'))]), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!
  g.fillStyle = '#090a0c'; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W * 0.56, 620, 0, W * 0.56, 620, 980); l.addColorStop(0, '#2b323a'); l.addColorStop(0.55, '#14181d'); l.addColorStop(1, 'rgba(9,10,12,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H)
  const alto = 2060, ancho = (f.width / f.height) * alto; g.imageSmoothingQuality = 'high'; g.drawImage(f, W * 0.55 - ancho / 2, 70, ancho, alto)
  const s = g.createLinearGradient(0, 860, 0, 1500); s.addColorStop(0, 'rgba(9,10,12,0)'); s.addColorStop(0.62, 'rgba(9,10,12,0.9)'); s.addColorStop(1, '#090a0c'); g.fillStyle = s; g.fillRect(0, 860, W, H)
  const M = 80, cae = (3 - Math.min(3, e.marcas.length)) * 50 /* sin marcas que listar, todo baja y no queda un hueco */; g.textBaseline = 'alphabetic'; g.fillStyle = '#f5f3ee'; g.font = letra(800, 46, 'expanded'); firmaEn(g, M, 84, 56)
  // el nombre del día ocupa el ancho que haya
  let px = 260; g.font = letra(700, px); const w = g.measureText(e.nombre).width; if (w > W - 2 * M) px = Math.max(110, Math.floor((px * (W - 2 * M)) / w)); g.font = letra(700, px); g.fillText(e.nombre, M - 4, 1310 + cae)
  g.fillStyle = '#a9afb6'; g.font = letra(500, 38, 'normal'); g.fillText(larga(e.fecha), M, 1376 + cae)
  const cif: [string, string, boolean][] = [[num(e.series, 0), e.series === 1 ? 'serie' : 'series', false], [num(e.kilos, 0), 'kilos movidos', false], ...(e.marcas.length ? [[String(e.marcas.length), e.marcas.length === 1 ? 'marca nueva' : 'marcas nuevas', true] as [string, string, boolean]] : [])]
  let x = M; for (const [n, t, fuego] of cif) { g.fillStyle = fuego ? '#ff641f' : '#f5f3ee'; g.font = letra(700, 150); g.fillText(n, x, 1570 + cae); const a = g.measureText(n).width; g.fillStyle = '#a9afb6'; g.font = letra(500, 34, 'normal'); g.fillText(t, x + 2, 1618 + cae); x += Math.max(a, g.measureText(t).width) + 64 }
  g.font = letra(600, 38, 'normal'); e.marcas.slice(0, 3).forEach((m, i) => { const y = 1706 + cae + i * 58, v = m.serie, av = g.measureText(v).width; g.fillStyle = '#f5f3ee'; let n = m.nombre; while (g.measureText(n).width > W - 2 * M - av - 40) n = n.slice(0, -2).trimEnd() + '…'; g.fillText(n, M, y); g.fillStyle = '#ff641f'; g.fillText(v, W - M - av, y) })
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('Sin imagen')), 'image/jpeg', 0.92))
}
export function Cartel({ e, cerrar }: { e: Entrenado; cerrar: () => void }) {
  const { avisar } = useMarco(), [b, pon] = useState<{ f: File; u: string } | null>(null), [mal, ponMal] = useState(false)
  useEffect(() => { let u = '', vivo = true; dibuja(e).then((q) => { if (!vivo) return; const f = new File([q], `sayago-${e.fecha}.jpg`, { type: 'image/jpeg' }); u = URL.createObjectURL(f); pon({ f, u }) }).catch(() => { if (vivo) ponMal(true) }); return () => { vivo = false; if (u) URL.revokeObjectURL(u) } }, []) // eslint-disable-line
  const puede = !!b && !!navigator.canShare?.({ files: [b.f] })
  return <Dialogo titulo="Tu entreno en una imagen" cerrar={cerrar}>
    {mal ? <p className="error" role="alert">No se ha podido dibujar la imagen. Cierra y vuelve a intentarlo.</p> : b ? <img className="cartel" src={b.u} alt={`${e.nombre}: ${e.series} series y ${num(e.kilos, 0)} kilos movidos`} /> : <div className="cartel espera" role="status"><span className="oculto">Dibujando</span></div>}
    {b && puede && <button type="button" className="boton principal lleno" onClick={() => void navigator.share({ files: [b.f] }).then(cerrar).catch(() => {})}>Compartir</button>}
    {b && <a className={'boton lleno' + (puede ? '' : ' principal')} href={b.u} download={b.f.name} onClick={() => avisar('Imagen guardada.')}>Guardar imagen</a>}
    <p className="suave chica">Solo lleva lo que ves aquí: ni tu nombre, ni tu peso, ni tus medidas.</p>
  </Dialogo>
}
