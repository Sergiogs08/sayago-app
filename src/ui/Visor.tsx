import { useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import { mismoEjercicio } from '../dominio/envios.ts'
import { corta, iso } from '../dominio/fechas.ts'
import type { Mensaje } from '../dominio/tipos.ts'
import { useMarco } from './contexto.tsx'
import { Trazo } from './iconos.tsx'
import { Confirmar, Dialogo, Segmento } from './piezas.tsx'

const dia = (m: Mensaje) => corta(iso(new Date(m.creado)))
export function useAdjunto(m: Mensaje | null | undefined) {
  const d = useDatos(), [url, pon] = useState(''), [error, ponE] = useState(''), id = m?.id, listo = !!m?.adjunto && !m.adjunto.borrado
  useEffect(() => {
    if (!listo) return
    let v = true, u = ''; pon(''); ponE('')
    d.verAdjunto(m!).then((q) => { u = q; if (v) pon(q); else if (q.startsWith('blob:')) URL.revokeObjectURL(q) }).catch((e) => { if (v) ponE(explicar(e)) })
    return () => { v = false; if (u.startsWith('blob:')) URL.revokeObjectURL(u) }
  }, [id, listo]) // eslint-disable-line
  return { url, error }
}

/** Vídeo o foto a pantalla grande. En los vídeos: cámara lenta, fotograma a fotograma y comparación con otro día. */
export function Visor({ m, responder, cerrar }: { m: Mensaje; responder?: (texto: string) => void; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), a = m.adjunto!, { url, error } = useAdjunto(m), otros = mismoEjercicio(d.charla(m.atletaId), m).reverse()
  const [vel, ponV] = useState<'1' | '0.5' | '0.25'>('1'), [marcha, ponMar] = useState(false), [con, ponCon] = useState<string>(''), otro = otros.find((o) => o.id === con), par = useAdjunto(otro), [borra, ponB] = useState(false)
  const v1 = useRef<HTMLVideoElement>(null), v2 = useRef<HTMLVideoElement>(null), [t, ponT] = useState(0), [dur, ponDur] = useState(a.dur ?? 0), vs = () => [v1.current, v2.current].filter((q): q is HTMLVideoElement => !!q)
  useEffect(() => { vs().forEach((q) => { q.playbackRate = +vel }) }, [vel, url, par.url])
  const alternar = () => { const q = vs(); if (marcha) q.forEach((o) => o.pause()); else q.forEach((o) => { if (o.ended) o.currentTime = 0; void o.play().catch(() => {}) }) }
  const paso = (s: number) => vs().forEach((q) => { q.pause(); q.currentTime = Math.max(0, Math.min(q.duration || 1e3, q.currentTime + s / 30)) })
  const puede = !m.pendiente && (m.autorId === d.usuario.id || d.usuario.rol === 'preparador')
  const peli = (q: string, r: typeof v1, quien: string, propia: boolean) => <figure>{q ? <video ref={r} src={q} playsInline loop muted={!!otro} preload="auto" onClick={alternar} {...(propia && { autoPlay: true, onPlay: () => ponMar(true), onPause: () => ponMar(false), onTimeUpdate: (e) => ponT(e.currentTarget.currentTime), onDurationChange: (e) => { if (Number.isFinite(e.currentTarget.duration)) ponDur(e.currentTarget.duration) } } as React.VideoHTMLAttributes<HTMLVideoElement>)} /> : <div className="hueco-video" />}{otro && <figcaption>{quien}</figcaption>}</figure>
  return (
    <Dialogo titulo={a.titulo ?? (a.tipo === 'foto' ? 'Foto' : 'Vídeo')} cerrar={cerrar}>
      {(a.detalle || m.texto) && <p>{a.detalle && <span className="suave num">{a.detalle}. </span>}{m.texto}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {a.tipo === 'foto' ? url && <img className="previa" src={url} alt={m.texto || 'Foto del chat'} /> : <>
        <div className={'pantalla' + (otro ? ' doble' : '')}>{peli(url, v1, dia(m), true)}{otro && peli(par.url, v2, dia(otro), false)}</div>
        <input type="range" className="linea-tiempo" aria-label="Momento del vídeo" min={0} max={dur || 1} step={0.01} value={Math.min(t, dur || 1)} style={{ ['--p' as string]: dur ? t / dur : 0 }} onChange={(e) => { const n = +e.target.value; ponT(n); vs().forEach((q) => { q.pause(); q.currentTime = Math.min(n, q.duration || n) }) }} />
        <div className="mandos-video"><button type="button" className="boton redondo" aria-label="Fotograma anterior" onClick={() => paso(-1)}><Trazo n="atras" /></button><button type="button" className="boton redondo grande" aria-label={marcha ? 'Pausar' : 'Reproducir'} onClick={alternar}><Trazo n={marcha ? 'pausa' : 'ver'} /></button><button type="button" className="boton redondo" aria-label="Fotograma siguiente" onClick={() => paso(1)}><Trazo n="delante" /></button></div>
        <Segmento nombre="Velocidad" v={vel} op={[['1', 'Normal'], ['0.5', 'Lenta'], ['0.25', 'Muy lenta']]} alCambiar={ponV} />
        {otros.length > 0 && <label className="campo"><span>Comparar con otro día</span><select value={con} onChange={(e) => ponCon(e.target.value)}><option value="">Sin comparar</option>{otros.map((o) => <option key={o.id} value={o.id}>{dia(o)}{o.adjunto!.detalle ? `, ${o.adjunto!.detalle}` : ''}</option>)}</select></label>}</>}
      {responder && <button type="button" className="boton principal lleno" onClick={() => { responder(a.titulo ? `${a.titulo} (${dia(m)}): ` : ''); cerrar() }}>Responder</button>}
      {puede && <button type="button" className="boton lleno peligro" onClick={() => ponB(true)}>Borrar {a.tipo === 'foto' ? 'la foto' : 'el vídeo'}</button>}
      {borra && <Confirmar titulo={a.tipo === 'foto' ? 'Borrar la foto' : 'Borrar el vídeo'} texto="Desaparece para los dos y no se puede recuperar. El mensaje se queda." boton="Borrar" cerrar={() => ponB(false)} hacer={async () => { try { await d.borrarAdjunto(m); avisar('Borrado.'); cerrar() } catch (e) { avisar(explicar(e)) } }} />}
    </Dialogo>
  )
}
