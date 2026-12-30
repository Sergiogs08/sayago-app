import { useEffect, useRef, useState } from 'react'
import { MAX_AUDIO } from '../dominio/validar.ts'
import { grabarVoz } from '../media/comprimir.ts'
import { useMarco } from './contexto.tsx'
import { Reproductor } from './Voz.tsx'

/** Una nota corta que viaja dentro del propio dato. Se pasa a un archivo de la página antes de sonar: la política de seguridad de la web publicada no deja reproducir direcciones «data:». */
export function VozCorta({ audio, clase, nombre = 'Nota de voz' }: { audio: string; clase?: string; nombre?: string }) {
  const [u, pon] = useState<string>(), [datos, ponD] = useState<ArrayBuffer>()
  useEffect(() => { const [c, b] = audio.split(','), bs = Uint8Array.from(atob(b ?? ''), (q) => q.charCodeAt(0)), url = URL.createObjectURL(new Blob([bs], { type: c!.slice(5).split(';')[0]! })); pon(url); ponD(bs.buffer); return () => URL.revokeObjectURL(url) }, [audio])
  return <Reproductor src={u} datos={datos} nombre={nombre} clase={clase} />
}
export function GrabaCorta({ v, alCambiar, tope, rotulo = `Tu voz, hasta ${tope} segundos` }: { v: { audio: string; dur: number } | null; alCambiar: (q: { audio: string; dur: number } | null) => void; tope: number; rotulo?: string }) {
  const { avisar } = useMarco(), g = useRef<Awaited<ReturnType<typeof grabarVoz>> | null>(null), [s, pon] = useState<number | null>(null), reloj = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => { clearInterval(reloj.current); g.current?.tirar() }, [])
  const para = async () => { clearInterval(reloj.current); const q = g.current; g.current = null; pon(null); if (!q) return; const { blob, dur } = await q.parar(), audio = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(blob) }); if (dur < 0.6) return; if (audio.length > MAX_AUDIO) { avisar('La nota ha salido demasiado larga. Prueba con una más corta.'); return } alCambiar({ audio, dur: Math.round(Math.min(60, dur) * 10) / 10 }) }
  const graba = async () => { try { g.current = await grabarVoz(24_000); const ini = Date.now(); pon(0); reloj.current = setInterval(() => { const q = (Date.now() - ini) / 1000; pon(Math.floor(q)); if (q >= tope) void para() }, 200) } catch (e) { avisar((e as Error).message) } }
  return <div className="campo"><span>{rotulo}</span>{v ? <div className="fila"><VozCorta audio={v.audio} clase="crece" /><button type="button" className="enlace" onClick={() => alCambiar(null)}>Borrar</button></div> : s === null ? <button type="button" className="boton" onClick={() => void graba()}>Grabar</button> : <button type="button" className="boton" onClick={() => void para()}>Parar, {s} s</button>}</div>
}
