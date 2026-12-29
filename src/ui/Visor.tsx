import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import { mismoEjercicio } from '../dominio/envios.ts'
import { patronDe, type Repe } from '../dominio/repes.ts'
import { corta, iso, num } from '../dominio/fechas.ts'
import { recorridoEn, type Marcas } from '../dominio/ritmo.ts'
import type { Mensaje } from '../dominio/tipos.ts'
import { tieneDemo } from '../maniqui/indice.ts'
import { useMarco } from './contexto.tsx'
import { Corregir } from './Corregir.tsx'
import { Trazo } from './iconos.tsx'
import { Confirmar, Dialogo, Segmento } from './piezas.tsx'

const Modelo = lazy(() => import('../maniqui/Modelo.tsx')), Camara = lazy(() => import('../camara/Camara.tsx'))
const PASOS = ['Marca donde empieza la repetición', 'Marca el cambio de sentido', 'Marca donde termina'] as const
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

/** Vídeo o foto a pantalla grande. En los vídeos: cámara lenta, fotograma a fotograma, comparación con otro día o con la técnica en 3D, y corrección dibujada. */
export function Visor({ m, responder, cerrar }: { m: Mensaje; responder?: (texto: string) => void; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), [, ir] = useLocation(), a = m.adjunto!, { url, error } = useAdjunto(m), otros = mismoEjercicio(d.charla(m.atletaId), m).reverse()
  const [vel, ponV] = useState<'1' | '0.5' | '0.25'>('1'), [marcha, ponMar] = useState(false), [con, ponCon] = useState<string>(''), otro = otros.find((o) => o.id === con), par = useAdjunto(otro), [borra, ponB] = useState(false)
  const v1 = useRef<HTMLVideoElement>(null), v2 = useRef<HTMLVideoElement>(null), [t, ponT] = useState(0), [dur, ponDur] = useState(a.dur ?? 0), vs = () => [v1.current, v2.current].filter((q): q is HTMLVideoElement => !!q)
  const ej = a.ejercicioId && a.tipo === 'video' && tieneDemo(a.ejercicioId) ? d.ejercicios.get(a.ejercicioId) : undefined, tec = con === 'tecnica' && !!ej, punto = useRef<{ t: number; k: number | null }>({ t: 0, k: null }), [marcas, ponMarcas] = useState<number[]>([]), [base, ponBase] = useState<HTMLCanvasElement | null>(null), pant = useRef<HTMLDivElement>(null)
  const listas = marcas.length === 3 ? marcas as unknown as Marcas : null, kg = +(a.detalle?.match(/([\d.,]+)(?:\s*kg(?: de ayuda)?)?\s*×/)?.[1]?.replace(/\./g, '').replace(',', '.') ?? 0) || null
  // la técnica va donde va el vídeo: fotograma a fotograma, y con las tres marcas, repetición con repetición
  useEffect(() => { if (!tec) return; let h = 0; const f = () => { h = requestAnimationFrame(f); if (v1.current) { const t = v1.current.currentTime; punto.current = { t, k: listas && recorridoEn(t, listas) } } }; f(); return () => cancelAnimationFrame(h) }, [tec, marcas]) // eslint-disable-line
  const marcar = () => { const q = v1.current; if (!q) return; if (marcas.length === 3) return ponMarcas([]); const n = q.currentTime; if (marcas.length && n <= marcas.at(-1)! + 0.05) return avisar('Avanza el vídeo hasta el siguiente punto y márcalo.'); ponMarcas([...marcas, n]) }
  const parar = () => {
    const q = v1.current; if (!q?.videoWidth) return; vs().forEach((o) => o.pause())
    const k = Math.min(1, 1280 / Math.max(q.videoWidth, q.videoHeight)), w = Math.round(q.videoWidth * k), h = Math.round(q.videoHeight * k), l = tec ? pant.current?.querySelector<HTMLCanvasElement>('.modelo canvas') : null, w2 = l ? Math.round(h * Math.max(0.55, Math.min(1.1, l.width / l.height))) : 0, c = document.createElement('canvas'), x = c.getContext('2d')!
    c.width = w + (w2 && w2 + 4); c.height = h; x.fillStyle = '#0e1114'; x.fillRect(0, 0, c.width, h); x.drawImage(q, 0, 0, w, h)
    if (l) { const g = x.createRadialGradient(w + 4 + w2 / 2, h * 0.34, 0, w + 4 + w2 / 2, h * 0.34, h * 0.75); g.addColorStop(0, '#363a3f'); g.addColorStop(0.55, '#1d2024'); g.addColorStop(1, '#1c1f23'); x.fillStyle = g; x.fillRect(w + 4, 0, w2, h); const e = Math.max(w2 / l.width, h / l.height), sw = w2 / e, sh = h / e; x.drawImage(l, (l.width - sw) / 2, (l.height - sh) / 2, sw, sh, w + 4, 0, w2, h) }
    ponBase(c)
  }
  useEffect(() => { vs().forEach((q) => { q.playbackRate = +vel }) }, [vel, url, par.url])
  const alternar = () => { const q = vs(); if (marcha) q.forEach((o) => o.pause()); else q.forEach((o) => { if (o.ended) o.currentTime = 0; void o.play().catch(() => {}) }) }
  const paso = (s: number) => vs().forEach((q) => { q.pause(); q.currentTime = Math.max(0, Math.min(q.duration || 1e3, q.currentTime + s / 30)) })
  const puede = !m.pendiente && (m.autorId === d.usuario.id || d.usuario.rol === 'preparador')
  const peli = (q: string, r: typeof v1, quien: string, propia: boolean) => <figure>{q ? <video ref={r} src={q} {...(!q.startsWith('blob:') && { crossOrigin: 'anonymous' as const })} playsInline loop muted={!!otro} preload="auto" onClick={alternar} {...(propia && { autoPlay: true, onPlay: () => ponMar(true), onPause: () => ponMar(false), onTimeUpdate: (e) => ponT(e.currentTarget.currentTime), onDurationChange: (e) => { if (Number.isFinite(e.currentTarget.duration)) ponDur(e.currentTarget.duration) } } as React.VideoHTMLAttributes<HTMLVideoElement>)} /> : <div className="hueco-video" />}{(otro || tec) && <figcaption>{quien}</figcaption>}</figure>
  const medible = a.tipo === 'video' && a.ejercicioId && patronDe(a.ejercicioId) ? d.ejercicios.get(a.ejercicioId) : undefined, [mide, ponMide] = useState(false)
  if (mide && medible && url) return <Suspense fallback={null}><Camara ej={medible} src={url} boton={() => 'Responder con la medida'} usar={responder && ((rs: Repe[]) => { void import('../camara/Camara.tsx').then((q) => { responder(q.enTexto(medible.id, rs)); cerrar() }) })} cerrar={() => ponMide(false)} /></Suspense>
  if (base) return <Dialogo titulo="Corregir" cerrar={() => ponBase(null)}><Corregir base={base} m={m} cerrar={() => ponBase(null)} enviado={cerrar} /></Dialogo>
  return (
    <Dialogo titulo={a.titulo ?? (a.tipo === 'foto' ? 'Foto' : 'Vídeo')} cerrar={cerrar}>
      {(a.detalle || m.texto) && <p>{a.detalle && <span className="suave num">{a.detalle}. </span>}{m.texto}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {a.tipo === 'foto' ? url && <img className="previa" src={url} alt={m.texto || 'Foto del chat'} /> : <>
        {(otros.length > 0 || ej) && <Segmento nombre="Comparar" v={tec ? 'tecnica' : otro ? 'dia' : ''} op={[['', 'Solo'], ...(ej ? [['tecnica', 'Con la técnica']] as const : []), ...(otros.length ? [['dia', 'Con otro día']] as const : [])] as const} alCambiar={(q) => ponCon(q === 'dia' ? otros[0]!.id : q)} />}
        {otro && otros.length > 1 && <label className="campo"><span className="oculto">Qué día</span><select value={con} onChange={(e) => ponCon(e.target.value)}>{otros.map((o) => <option key={o.id} value={o.id}>{dia(o)}{o.adjunto!.detalle ? `, ${o.adjunto!.detalle}` : ''}</option>)}</select></label>}
        <div ref={pant} className={'pantalla' + (tec ? ' frente-a-frente' + ((a.ancho ?? 3) > (a.alto ?? 4) ? ' tumbado' : '') : otro ? ' doble' : '')}>{peli(url, v1, dia(m), true)}{otro && peli(par.url, v2, dia(otro), false)}{tec && <Suspense fallback={<div className="hueco-video" />}><Modelo ej={ej!} kg={kg} punto={punto} /></Suspense>}</div>
        <input type="range" className="linea-tiempo" aria-label="Momento del vídeo" min={0} max={dur || 1} step={0.01} value={Math.min(t, dur || 1)} style={{ ['--p' as string]: dur ? t / dur : 0 }} onChange={(e) => { const n = +e.target.value; ponT(n); vs().forEach((q) => { q.pause(); q.currentTime = Math.min(n, q.duration || n) }) }} />
        <div className="mandos-video"><button type="button" className="boton redondo" aria-label="Fotograma anterior" onClick={() => paso(-1)}><Trazo n="atras" /></button><button type="button" className="boton redondo grande" aria-label={marcha ? 'Pausar' : 'Reproducir'} onClick={alternar}><Trazo n={marcha ? 'pausa' : 'ver'} /></button><button type="button" className="boton redondo" aria-label="Fotograma siguiente" onClick={() => paso(1)}><Trazo n="delante" /></button></div>
        {tec && <div className="sincro"><button type="button" className={'boton lleno' + (listas ? '' : ' principal')} onClick={marcar}>{listas ? 'Volver a marcar' : PASOS[marcas.length]}</button><p className="suave chica">{listas ? <>Van a la vez. Primera mitad en <b className="num">{num(listas[1] - listas[0], 1)} s</b> y segunda en <b className="num">{num(listas[2] - listas[1], 1)} s</b>.</> : 'Para el vídeo en cada punto y márcalo: la técnica irá al ritmo del atleta. Arrástrala para ponerla en su ángulo.'}</p></div>}
        <Segmento nombre="Velocidad" v={vel} op={[['1', 'Normal'], ['0.5', 'Lenta'], ['0.25', 'Muy lenta']]} alCambiar={ponV} />
        </>}
      {medible && url && !m.pendiente && <button type="button" className="boton lleno" onClick={() => ponMide(true)}><Trazo n="ojo" />Contar y medir las repeticiones</button>}
      {responder && a.tipo === 'video' && url && a.ejercicioId && d.usuario.rol === 'preparador' && d.tecnica(m.atletaId) && <button type="button" className="boton lleno" onClick={async () => { try { const id = await d.tomaDelChat(m, a.ejercicioId!); if (id) { cerrar(); ir(`/equipo/${m.atletaId}/estudio/${id}`) } } catch (e) { avisar(explicar(e)) } }}><Trazo n="claqueta" />Corregir en el estudio</button>}
      {responder && a.tipo === 'video' && url && <button type="button" className="boton lleno" onClick={parar}>Dibujar una corrección</button>}
      {responder && <button type="button" className="boton principal lleno" onClick={() => { responder(a.titulo ? `${a.titulo} (${dia(m)}): ` : ''); cerrar() }}>Responder</button>}
      {puede && <button type="button" className="boton lleno peligro" onClick={() => ponB(true)}>Borrar {a.tipo === 'foto' ? 'la foto' : 'el vídeo'}</button>}
      {borra && <Confirmar titulo={a.tipo === 'foto' ? 'Borrar la foto' : 'Borrar el vídeo'} texto="Desaparece para los dos y no se puede recuperar. El mensaje se queda." boton="Borrar" cerrar={() => ponB(false)} hacer={async () => { try { await d.borrarAdjunto(m); avisar('Borrado.'); cerrar() } catch (e) { avisar(explicar(e)) } }} />}
    </Dialogo>
  )
}
