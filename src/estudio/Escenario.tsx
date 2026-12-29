import { useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import { Mesa } from './mesa.ts'

/** Un archivo del estudio, entero y listo para recorrer. `k`, cuánto lleva descargado. */
export function useArchivo(ruta?: string | null) {
  const d = useDatos(), [q, pon] = useState<{ url: string; error: string; k: number }>({ url: '', error: '', k: 0 }), [otra, vuelve] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    pon({ url: '', error: '', k: 0 }); if (!ruta) return
    let v = true, u = '', visto = 0
    d.traerArchivo(ruta, (k) => { if (v && k - visto > 0.03) { visto = k; pon({ url: '', error: '', k }) } }).then((b) => { if (v) { u = URL.createObjectURL(b); pon({ url: u, error: '', k: 1 }) } })
      .catch((e) => { if (v) pon({ url: '', k: 0, error: /not.?found|object/i.test((e as Error).message ?? '') ? 'Todavía se está subiendo desde el otro móvil, o ya se ha borrado.' : explicar(e) }) })
    return () => { v = false; if (u) URL.revokeObjectURL(u) }
  }, [ruta, otra]) // eslint-disable-line
  return { ...q, reintentar: vuelve }
}
export type Carga = ReturnType<typeof useArchivo>

/** Pantalla de la mesa: los dos vídeos, el lienzo de los trazos y lo que se ponga encima */
export function Escenario({ a, b, mesa, etiqueta, children, ...p }: { a: Carga; b?: Carga | null; mesa: (m: Mesa | null) => void; etiqueta: string; children?: ReactNode } & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>) {
  const caja = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), va = useRef<HTMLVideoElement>(null), vb = useRef<HTMLVideoElement>(null)
  useLayoutEffect(() => { const m = new Mesa(caja.current!, lienzo.current!, va.current!, vb.current!); mesa(m); return () => { mesa(null); m.destruir() } }, []) // eslint-disable-line
  // Un formato que este aparato no conoce no da error al descargar: solo al abrirlo
  const [roto, ponRoto] = useState(''), malo = !!a.url && roto === a.url, malo2 = !!b?.url && roto === b.url
  const falta = a.error || malo || (!a.url && 'carga'), video = { muted: true, playsInline: true, preload: 'auto', disableRemotePlayback: true, 'aria-hidden': true } as const
  return <div className="escenario" ref={caja} {...p}>
    <video ref={va} src={a.url || undefined} onError={() => { if (a.url) ponRoto(a.url) }} {...video} /><video ref={vb} src={b?.url || undefined} onError={() => { if (b?.url) ponRoto(b.url) }} {...video} />
    <canvas ref={lienzo} role="img" aria-label={etiqueta} />
    {falta && <div className="espera-video" role="status">{malo ? <p>Este aparato no puede abrir el vídeo. Prueba con otro navegador o con el móvil.</p> : a.error ? <><p>{a.error}</p><button type="button" className="boton chico" onClick={a.reintentar}>Volver a probar</button></> : <><span className="barra"><i style={{ width: '100%', transform: `scaleX(${Math.max(0.04, a.k)})` }} /></span><p className="suave chica">Trayendo el vídeo</p></>}</div>}
    {(b?.error || malo2) && <p className="nota-video" role="alert">Segundo vídeo: {b?.error || 'este aparato no puede abrirlo.'}</p>}
    {children}
  </div>
}
/** La mesa y un repintado cada vez que cambia algo suyo */
export function useMesa() { const r = useRef<Mesa | null>(null), [, pinta] = useReducer((n: number) => n + 1, 0), [hay, ponHay] = useState(false); return { m: r, hay, pinta, pon: (m: Mesa | null) => { r.current = m; if (m) m.alCambiar = pinta; ponHay(!!m) } } }
export const tiempo = (s: number, dec = false) => { const m = Math.floor(s / 60), q = s - m * 60; return `${m}:${dec ? q.toFixed(2).padStart(5, '0').replace('.', ',') : String(Math.floor(q)).padStart(2, '0')}` }
