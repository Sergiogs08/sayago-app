import { useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { borrarVideo, explicar, subirVideo, urlVideo } from '../datos/servidor.ts'
import { VIDEOS } from '../dominio/videos.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { useMarco } from './contexto.tsx'
import { Trazo } from './iconos.tsx'
import { Confirmar, Dialogo, Segmento } from './piezas.tsx'

export const tieneVideo = (d: ReturnType<typeof useDatos>, id: string) => !!VIDEOS[id] || !!d.videoPropio(id)

/** Botón que abre el vídeo. Hasta entonces no se descarga nada. */
export function BotonVideo({ ej, icono }: { ej: Ejercicio; /** solo el símbolo, sobre la escena */ icono?: boolean }) {
  const d = useDatos(), [abierto, pon] = useState(false), hay = tieneVideo(d, ej.id), prep = d.usuario.rol === 'preparador'
  if (!hay && !prep) return <span className={icono ? 'pastilla' : 'suave chica fijo'}>Sin vídeo</span>
  return <><button type="button" className={'boton ' + (icono ? 'redondo' : 'chico')} aria-label={hay ? `Ver ejecución de ${ej.nombre}` : `Añadir vídeo a ${ej.nombre}`} onClick={() => pon(true)}>{icono ? <Trazo n="ver" /> : hay ? 'Ver' : 'Añadir vídeo'}</button>{abierto && <Video ej={ej} cerrar={() => pon(false)} />}</>
}
function Video({ ej, cerrar }: { ej: Ejercicio; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), propio = d.videoPropio(ej.id), base = VIDEOS[ej.id], prep = d.usuario.rol === 'preparador'
  const [vista, ponV] = useState<'general' | 'detalle'>('general'), [url, ponU] = useState<string | null>(null), [error, ponE] = useState(''), [creditos, ponC] = useState<string | null>(null), [sube, ponS] = useState(false), [quitar, ponQ] = useState(false)
  const peli = useRef<HTMLVideoElement>(null), [sub, ponSub] = useState(''), [pausa, ponPausa] = useState(false), alternar = () => { const q = peli.current; if (q) void (q.paused ? q.play() : q.pause()) }
  const fichero = useRef<HTMLInputElement>(null)
  useEffect(() => { let v = true; ponU(null); ponE(''); if (propio) urlVideo(propio.ruta).then((u) => { if (v) ponU(u) }).catch((e) => { if (v) ponE(explicar(e)) }); return () => { v = false } }, [propio?.ruta]) // eslint-disable-line
  const src = propio ? url : base ? `/videos/${base}${vista === 'detalle' ? '-detalle' : ''}.mp4` : null
  const subir = async (f: File) => {
    if (f.size > 50 * 1024 * 1024) return avisar('El vídeo pesa más de 50 MB. Grábalo más corto o en 1080p.')
    ponS(true)
    try { const ruta = await subirVideo(d.usuario.id, ej.id, f); if (await d.guardar('video', 'video:' + ej.id, null, { ejercicioId: ej.id, ruta, at: new Date().toISOString() })) { if (propio) void borrarVideo(propio.ruta).catch(() => {}); avisar('Vídeo cambiado.') } } catch (e) { avisar(explicar(e)) }
    ponS(false)
  }
  return (
    <Dialogo titulo={ej.nombre} cerrar={cerrar}>
      {!propio && base && <Segmento nombre="Vista" v={vista} op={[['general', 'Vista general'], ['detalle', 'Detalle']]} alCambiar={ponV} />}
      {src ? <><video key={src} ref={peli} onPlay={() => ponPausa(false)} onPause={() => ponPausa(true)} onClick={alternar} className="video" src={src} autoPlay loop muted playsInline onError={() => ponE('No se ha podido cargar el vídeo. Necesitas conexión para verlo.')}>{!propio && base && <track ref={(t) => { if (!t) return; t.track.mode = 'hidden'; t.track.oncuechange = () => { const q = t.track.activeCues?.[0] as VTTCue | undefined; if (q) ponSub(q.text) } }} kind="captions" srcLang="es" label="Español" src={`/videos/${base}.vtt`} />}</video><div className="bajo-video"><p aria-live="off">{propio ? '' : sub}</p><button type="button" className="boton chico" onClick={alternar}>{pausa ? 'Seguir' : 'Pausar'}</button></div></> : <p className="suave">{propio ? 'Cargando el vídeo.' : 'Este ejercicio no tiene vídeo.'}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!propio && base && <p className="suave chica">Lámina de SAYAGO a partir de Écorché (Charleeh), Z‑Anatomy y BodyParts3D. CC BY-SA 4.0. <button type="button" className="en-linea" onClick={() => creditos ? ponC(null) : void fetch('/videos/CREDITOS-LAMINAS.txt').then((r) => r.text()).then(ponC)}>{creditos ? 'Ocultar créditos' : 'Ver créditos'}</button></p>}
      {creditos && <pre className="creditos">{creditos}</pre>}
      {prep && <div className="fila envuelve">
        <input ref={fichero} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void subir(f) }} />
        <button type="button" className="boton chico" disabled={sube || d.modo === 'demo'} onClick={() => fichero.current?.click()}>{sube ? 'Subiendo' : propio || base ? 'Cambiar por un vídeo mío' : 'Grabar o elegir vídeo'}</button>
        {propio && <button type="button" className="boton chico peligro" onClick={() => ponQ(true)}>Quitar mi vídeo</button>}
        {d.modo === 'demo' && <span className="suave chica">Subir vídeos necesita una cuenta real.</span>}
      </div>}
      {quitar && <Confirmar titulo="Quitar tu vídeo" texto={base ? 'Volverá a verse el vídeo de la biblioteca.' : 'El ejercicio se quedará sin vídeo.'} boton="Quitar vídeo" cerrar={() => ponQ(false)} hacer={async () => { await d.borrar('video', 'video:' + ej.id); await borrarVideo(propio!.ruta).catch(() => {}) }} />}
    </Dialogo>
  )
}
