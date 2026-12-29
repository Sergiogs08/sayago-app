import { useEffect, useRef, useState } from 'react'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { hoy } from '../dominio/fechas.ts'
import { ANGULOS } from '../dominio/tecnica.ts'
import type { Adjunto, Angulo, Toma } from '../dominio/tipos.ts'
import { comprimirFoto, comprimirVideo, MAX_SEG, type Medio } from '../media/comprimir.ts'
import { useMarco } from './contexto.tsx'
import { Trazo } from './iconos.tsx'
import { Dialogo, Segmento } from './piezas.tsx'

/** Qué ejercicio de la rutina se manda */
export type Marca = Pick<Adjunto, 'ejercicioId' | 'itemId' | 'titulo' | 'detalle'> & { /** la serie de la que es, para su expediente técnico */ serie?: Toma['serie']; sesionId?: string; /** corrección a la que responde */ de?: string }
export const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Selector del móvil: cámara o galería */
export function useElegir(alElegir: (f: File) => void, acepta = 'video/*,image/*') {
  const r = useRef<HTMLInputElement>(null)
  return { abrir: () => r.current?.click(), entrada: <input ref={r} type="file" accept={acepta} hidden data-envio onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) alElegir(f) }} /> }
}

/** Botón que graba o elige el vídeo de un ejercicio y lo manda a su expediente técnico; con un permiso antiguo, por el chat */
export function MandarVideo({ atletaId, marca, children, clase = 'boton chico', etiqueta }: { atletaId: string; marca: Marca; children: React.ReactNode; clase?: string; etiqueta?: string }) {
  const [f, pon] = useState<File | null>(null), { abrir, entrada } = useElegir(pon, 'video/*')
  return <>{entrada}<button type="button" className={clase} aria-label={etiqueta} onClick={abrir}>{children}</button>{f && <Enviar f={f} atletaId={atletaId} marca={marca} cerrar={() => pon(null)} />}</>
}

/** Vista previa, recorte, comentario y envío */
export function Enviar({ f, atletaId, marca: de, opciones, cerrar }: { f: File; atletaId: string; marca?: Marca; opciones?: Marca[]; cerrar: () => void }) {
  const d = useDatos(), { avisar, pref } = useMarco(), foto = f.type.startsWith('image/'), [url, ponU] = useState(''), v = useRef<HTMLVideoElement>(null), corta = useRef<AbortController | null>(null)
  const [dur, ponD] = useState(0), [a, ponA] = useState(0), [b, ponB] = useState(0), [texto, ponT] = useState(''), [marca, ponM] = useState<Marca | undefined>(de), [k, ponK] = useState<number | null>(null), [error, ponE] = useState(''), esToma = !foto && !!de?.ejercicioId && d.tecnica(atletaId), [ang, ponAng] = useState<Angulo>(() => (localStorage.getItem('sayago-angulo') as Angulo) || 'lado')
  useEffect(() => { const u = URL.createObjectURL(f); ponU(u); return () => { URL.revokeObjectURL(u); corta.current?.abort() } }, [f])
  const lista = (e: HTMLVideoElement) => { if (Number.isFinite(e.duration)) { if (!dur) { ponD(e.duration); ponB(Math.min(e.duration, MAX_SEG)) } } else e.currentTime = 1e7 }
  const largo = b - a, mover = (q: 'a' | 'b', n: number) => { if (q === 'a') { ponA(Math.min(n, b - 1)); if (b - n > MAX_SEG) ponB(n + MAX_SEG) } else { ponB(Math.max(n, a + 1)); if (n - a > MAX_SEG) ponA(n - MAX_SEG) } if (v.current) { v.current.pause(); v.current.currentTime = n } }
  const mandar = async () => {
    ponE(''); ponK(0); v.current?.pause(); corta.current = new AbortController()
    try {
      const m: Medio = foto ? await comprimirFoto(f) : await comprimirVideo(f, a, b || dur, ponK, corta.current.signal, pref.calidad)
      const { blob, ...med } = m
      if (esToma) {
        const ruta = await d.guardarArchivo(atletaId, blob); if (!ruta) return ponK(null)
        const seg = med.dur && { dur: Math.round(med.dur * 100) / 100 }, { serie, sesionId, itemId, ejercicioId, de: responde } = de!, t: Toma = { ejercicioId: ejercicioId!, archivo: { ruta, ...seg, ancho: med.ancho, alto: med.alto, bytes: blob.size }, ...(med.mini && { mini: med.mini }), angulo: ang, fecha: hoy(), creada: new Date().toISOString(), ...(serie && { serie }), ...(sesionId && { sesionId }), ...(itemId && { itemId }), ...(texto.trim() && { nota: texto.trim().slice(0, 500) }), ...(responde && { de: responde }) }
        try { localStorage.setItem('sayago-angulo', ang) } catch { /* sin sitio: se elige otra vez */ }
        if (await d.publicar('toma', nuevoId(), atletaId, t, [ruta])) { avisar(d.modo === 'demo' ? 'Guardado en la demostración.' : navigator.onLine ? 'Enviando. Lo tienes en tu técnica.' : 'Sin conexión. Saldrá solo en cuanto vuelva.'); cerrar() } else ponK(null)
        return
      }
      if (await d.enviarAdjunto(atletaId, texto, blob, { tipo: foto ? 'foto' : 'video', ...med, ...(med.dur && { dur: Math.round(med.dur * 10) / 10 }), ...(marca && { ejercicioId: marca.ejercicioId, itemId: marca.itemId, titulo: marca.titulo, detalle: marca.detalle }) })) { avisar(d.modo === 'demo' ? 'Guardado en la demostración.' : navigator.onLine ? 'Enviando. Lo tienes en el chat.' : 'Sin conexión. Saldrá solo en cuanto vuelva.'); cerrar() } else ponK(null)
    } catch (e) { ponK(null); if ((e as Error).name !== 'AbortError') ponE((e as Error).message || 'No se ha podido preparar el archivo.') }
  }
  return (
    <Dialogo titulo={marca?.titulo ? `${foto ? 'Foto' : 'Vídeo'} de ${marca.titulo}` : foto ? 'Enviar foto' : 'Enviar vídeo'} cerrar={cerrar}>
      {foto ? url && <img className="previa" src={url} alt="Foto que vas a enviar" /> : url && <video ref={v} className="previa" src={url} playsInline controls={k === null} muted preload="auto" onLoadedMetadata={(e) => lista(e.currentTarget)} onDurationChange={(e) => lista(e.currentTarget)} onTimeUpdate={(e) => { if (!e.currentTarget.paused && e.currentTarget.currentTime > b) e.currentTarget.currentTime = a }} onError={() => ponE('Este vídeo no se puede ver aquí. Prueba con otro.')} />}
      {!foto && dur > 1.5 && k === null && <div className="recorte"><div className="fila entre"><b>Deja solo la serie</b><span className="suave num">{reloj(largo)}</span></div>
        <label><span className="oculto">Inicio</span><input type="range" min={0} max={dur} step={0.1} value={a} onChange={(e) => mover('a', +e.target.value)} style={{ ['--p' as string]: a / dur }} /></label><label><span className="oculto">Final</span><input type="range" min={0} max={dur} step={0.1} value={b} onChange={(e) => mover('b', +e.target.value)} style={{ ['--p' as string]: b / dur }} /></label></div>}
      {!de && opciones && opciones.length > 0 && !foto && <label className="campo"><span>Qué ejercicio es</span><select value={marca?.itemId ?? ''} onChange={(e) => ponM(opciones.find((o) => o.itemId === e.target.value))}><option value="">Ninguno en concreto</option>{opciones.map((o) => <option key={o.itemId} value={o.itemId}>{o.titulo}</option>)}</select></label>}
      {esToma && k === null && <div className="pila junta"><b>Desde dónde está grabado</b><Segmento nombre="Desde dónde" v={ang} op={ANGULOS.map(([q, t]) => [q, t.replace(/^(De|Por|En) /, '').replace(/^./, (c) => c.toUpperCase())] as const)} alCambiar={ponAng} /></div>}
      <label className="campo"><span>Comentario, si quieres</span><input value={texto} maxLength={1000} onChange={(e) => ponT(e.target.value)} placeholder={foto ? '' : '¿Bajo lo suficiente?'} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {k !== null ? <div className="pila junta" role="status"><p><b>Preparando {foto ? 'la foto' : 'el vídeo'}</b>{!foto && <span className="suave num"> {Math.round(k * 100)} %. No cierres la app.</span>}</p><span className="barra"><i style={{ width: '100%', transform: `scaleX(${foto ? 0.6 : k})` }} /></span></div>
        : <button type="button" className="boton principal lleno" disabled={!foto && !dur} onClick={() => void mandar()}><Trazo n="arriba" />Enviar</button>}
    </Dialogo>
  )
}
