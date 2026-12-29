import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { borrarVideo, explicar, subirVideo, urlVideo } from '../datos/servidor.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { tieneDemo, tieneFallo } from '../maniqui/indice.ts'
import { useMarco } from './contexto.tsx'
import { FotoEj, rutaFoto } from './FotoEj.tsx'
import { Trazo } from './iconos.tsx'
import { Confirmar, Dialogo, Segmento } from './piezas.tsx'

const Demo = lazy(() => import('../maniqui/Demo.tsx').then((m) => ({ default: m.Demo })))
const tieneVideo = (d: ReturnType<typeof useDatos>, id: string) => tieneDemo(id) || !!d.videoPropio(id)

/** Kilos de la serie en marcha: la demostración carga exactamente ese peso */
interface Peso { kg?: number | null; usar?: (kg: number) => void }
/** Botón que abre la ejecución. Hasta entonces no se descarga nada. */
export function BotonVideo({ ej, icono, foto, falla, kg, usar }: { ej: Ejercicio; /** abre directamente el error habitual */ falla?: boolean; /** solo el símbolo, sobre la escena */ icono?: boolean; /** la propia foto del ejercicio abre su vídeo */ foto?: boolean } & Peso) {
  const d = useDatos(), [abierto, pon] = useState(false), hay = tieneVideo(d, ej.id), prep = d.usuario.rol === 'preparador'
  if (foto && !hay) return <FotoEj ej={ej} />
  if (falla) return tieneFallo(ej.id) ? <><button type="button" className="boton chico" onClick={() => pon(true)}>Ver el fallo</button>{abierto && <Video ej={ej} falla kg={kg} usar={usar && ((q) => { usar(q); pon(false) })} cerrar={() => pon(false)} />}</> : null
  if (!hay && !prep) return <span className={icono ? 'pastilla' : 'suave chica fijo'}>Sin vídeo</span>
  return <><button type="button" className={foto ? 'ver-foto' : 'boton ' + (icono ? 'redondo' : 'chico')} aria-label={hay ? `Ver ejecución de ${ej.nombre}` : `Añadir vídeo a ${ej.nombre}`} onClick={() => pon(true)}>{foto ? <><FotoEj ej={ej} /><i aria-hidden="true" /></> : icono ? <Trazo n="ver" /> : hay ? 'Ver' : 'Añadir vídeo'}</button>{abierto && <Video ej={ej} kg={kg} usar={usar && ((q) => { usar(q); pon(false) })} cerrar={() => pon(false)} />}</>
}
function Video({ ej, cerrar, kg, usar, falla }: { ej: Ejercicio; cerrar: () => void; falla?: boolean } & Peso) {
  const d = useDatos(), { avisar } = useMarco(), propio = d.videoPropio(ej.id), base = tieneDemo(ej.id), prep = d.usuario.rol === 'preparador'
  const [elegida, ponV] = useState<'suyo' | '3d' | null>(falla ? '3d' : null), vista = elegida ?? (propio ? 'suyo' : '3d') /* si el vídeo del preparador llega con esto abierto, se ve */, [url, ponU] = useState<string | null>(null), [error, ponE] = useState(''), [sube, ponS] = useState(false), [quitar, ponQ] = useState(false), en3d = base && (!propio || vista === '3d')
  const peli = useRef<HTMLVideoElement>(null), [pausa, ponPausa] = useState(false), alternar = () => { const q = peli.current; if (q) void (q.paused ? q.play() : q.pause()) }
  const fichero = useRef<HTMLInputElement>(null)
  useEffect(() => { let v = true; ponU(null); ponE(''); if (propio) urlVideo(propio.ruta).then((u) => { if (v) ponU(u) }).catch((e) => { if (v) ponE(explicar(e)) }); return () => { v = false } }, [propio?.ruta]) // eslint-disable-line
  const subir = async (f: File) => {
    if (f.size > 50 * 1024 * 1024) return avisar('El vídeo pesa más de 50 MB. Grábalo más corto o en 1080p.')
    ponS(true)
    try { const ruta = await subirVideo(d.usuario.id, ej.id, f); if (await d.guardar('video', 'video:' + ej.id, null, { ejercicioId: ej.id, ruta, at: new Date().toISOString() })) { if (propio) void borrarVideo(propio.ruta).catch(() => {}); ponV('suyo'); avisar('Vídeo guardado.') } } catch (e) { avisar(explicar(e)) }
    ponS(false)
  }
  return (
    <Dialogo titulo={ej.nombre} cerrar={cerrar} cine>
      {en3d ? <Suspense fallback={<div className="demo pila junta"><div className="demo-escena" style={{ ['--foto' as string]: `url(${rutaFoto(ej.id)})` }}><p className="demo-carga">Preparando la demostración</p></div></div>}><Demo ej={ej} demo={ej.id} falla={falla} kg={kg} usar={usar} /></Suspense>
        : propio && url ? <><video ref={peli} onPlay={() => ponPausa(false)} onPause={() => ponPausa(true)} onClick={alternar} className="video" src={url} autoPlay loop muted playsInline onError={() => ponE('No se ha podido cargar el vídeo. Necesitas conexión para verlo.')} /><div className="bajo-video"><p /><button type="button" className="boton chico" onClick={alternar}>{pausa ? 'Seguir' : 'Pausar'}</button></div></>
        : <p className="suave">{propio ? 'Cargando el vídeo.' : 'Este ejercicio todavía no tiene demostración.'}</p>}
      {propio && base && <Segmento nombre="Qué ver" v={vista} op={[['suyo', prep ? 'Mi vídeo' : 'Vídeo de tu preparador'], ['3d', 'En 3D']]} alCambiar={ponV} />}
      {error && <p className="error" role="alert">{error}</p>}
      {prep && <div className="fila envuelve">
        <input ref={fichero} type="file" accept="video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void subir(f) }} />
        <button type="button" className="boton chico" disabled={sube || d.modo === 'demo'} onClick={() => fichero.current?.click()}>{sube ? 'Subiendo' : propio ? 'Cambiar mi vídeo' : base ? 'Añadir un vídeo mío' : 'Grabar o elegir vídeo'}</button>
        {propio && <button type="button" className="boton chico peligro" onClick={() => ponQ(true)}>Quitar mi vídeo</button>}
        {d.modo === 'demo' && <span className="suave chica">Subir vídeos necesita una cuenta real.</span>}
      </div>}
      {quitar && <Confirmar titulo="Quitar tu vídeo" texto={base ? 'Seguirá viéndose la demostración en 3D.' : 'El ejercicio se quedará sin vídeo.'} boton="Quitar vídeo" cerrar={() => ponQ(false)} hacer={async () => { await d.borrar('video', 'video:' + ej.id); await borrarVideo(propio!.ruta).catch(() => {}) }} />}
    </Dialogo>
  )
}
