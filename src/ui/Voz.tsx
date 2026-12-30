import { useEffect, useRef, useState } from 'react'
import { Trazo } from './iconos.tsx'
import './voz.css'

const N = 34, VEL = [1, 1.5, 2] as const
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** El dibujo de una voz sale de su propio sonido. Si no se puede leer, no se inventa: quedan marcas iguales. */
async function onda(b: ArrayBuffer): Promise<number[]> {
  const a = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(b), c = a.getChannelData(0), p = Math.max(1, Math.floor(c.length / N)), v = Array.from({ length: N }, (_, i) => { let m = 0; for (let k = i * p; k < (i + 1) * p; k += 24) m = Math.max(m, Math.abs(c[k] ?? 0)); return m }), tope = Math.max(...v, 0.02)
  return v.map((q) => q / tope)
}
/** Reproductor de voz de SAYAGO: un botón, la onda para saltar a cualquier punto y la velocidad. */
export function Reproductor({ src, datos, dur = 0, nombre, clase }: { src: string | undefined; /** el sonido, si ya se tiene a mano */ datos?: ArrayBuffer | undefined; dur?: number | undefined; nombre: string; clase?: string | undefined }) {
  const a = useRef<HTMLAudioElement>(null), [va, ponVa] = useState(false), [t, ponT] = useState(0), [d, ponD] = useState(dur), [v, ponV] = useState(0), [ws, ponW] = useState<number[] | null>(null), pedida = useRef(false), total = d || dur || 1
  useEffect(() => { let vivo = true; if (datos) void onda(datos.slice(0)).then((q) => { if (vivo) ponW(q) }, () => {}); return () => { vivo = false } }, [datos])
  // la de un mensaje se dibuja al escucharlo: no se descarga nada que no se vaya a oír
  const dibuja = () => { if (ws || pedida.current || !src || src.startsWith('blob:')) return; pedida.current = true; void fetch(src).then((r) => r.arrayBuffer()).then(onda).then(ponW, () => {}) }
  useEffect(() => { if (!va) return; let k = 0; const f = () => { if (a.current) ponT(a.current.currentTime); k = requestAnimationFrame(f) }; k = requestAnimationFrame(f); return () => cancelAnimationFrame(k) }, [va])
  const toca = () => { const q = a.current; if (!q) return; if (va) return q.pause(); document.querySelectorAll('audio').forEach((o) => { if (o !== q) o.pause() }); q.playbackRate = VEL[v]!; void q.play().catch(() => {}); dibuja() }
  return <div className={'voz-r' + (clase ? ' ' + clase : '')} role="group" aria-label={nombre}>
    <audio ref={a} preload="metadata" src={src} onPlay={() => ponVa(true)} onPause={() => ponVa(false)} onEnded={() => { ponVa(false); ponT(0) }} onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) ponD(e.currentTarget.duration) }} />
    <button type="button" className="voz-toca" data-son="no" aria-label={va ? 'Pausar' : 'Escuchar'} disabled={!src} onClick={toca}><Trazo n={va ? 'pausa' : 'ver'} /></button>
    <span className="voz-onda"><i aria-hidden="true">{Array.from({ length: N }, (_, i) => <b key={i} className={i / N < t / total ? 'si' : ''} style={{ height: `${ws ? 14 + ws[i]! * 86 : 26}%` }} />)}</i><input type="range" min="0" max={total} step="0.1" value={Math.min(t, total)} aria-label="Punto de la nota" aria-valuetext={`${reloj(t)} de ${reloj(total)}`} disabled={!src} onChange={(e) => { const n = Number(e.target.value); if (a.current) a.current.currentTime = n; ponT(n) }} /></span>
    <span className="voz-t num">{reloj(va || t ? t : total)}</span>
    <button type="button" className="voz-v num" data-son="no" aria-label={`Velocidad, ${String(VEL[v]).replace('.', ',')}`} onClick={() => { const n = (v + 1) % VEL.length; ponV(n); if (a.current) a.current.playbackRate = VEL[n]! }}>{String(VEL[v]).replace('.', ',')}×</button>
  </div>
}
