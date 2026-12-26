import { useEffect, useRef, useState } from 'react'
import { porCodigo, type Lectura } from '../alimentos/catalogo.ts'
import { lee, preparaLector } from '../alimentos/lector.ts'
import { codigoValido, formas } from '../dominio/catalogo.ts'
import type { Comestible } from '../dominio/nutricion.ts'
import { Dialogo } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'

const FALTA = { 'no-existe': 'Ese producto no está en Open Food Facts. Créalo una vez con su etiqueta y la próxima lo tendrás.', incompleto: 'El producto existe, pero nadie ha escrito sus calorías. Cópialas de la etiqueta.', 'sin-conexion': 'No está en el móvil y no hay conexión para preguntarlo. Créalo con su etiqueta o vuelve a probar.', 'mal-leido': 'Ese número no es un código de barras completo. Repásalo.' } as const

/** Lee el código de un envase con la cámara, con una foto o a mano. La imagen no sale del móvil y la cámara se apaga en cuanto lo tiene. */
export function Escaner({ propios, hallado, crear, cerrar }: { propios: Comestible[]; hallado: (c: Comestible) => void; crear: (codigo: string, nombre?: string) => void; cerrar: () => void }) {
  const v = useRef<HTMLVideoElement>(null), pista = useRef<MediaStreamTrack | null>(null), [cam, ponCam] = useState<'abre' | 'mira' | 'no' | 'apagada'>('abre'), [error, ponE] = useState(''), [vuelta, otra] = useState(0), [luz, ponLuz] = useState<boolean | null>(null)
  const [mano, ponMano] = useState(''), [falta, ponF] = useState<{ codigo: string; r: Exclude<Lectura, { c: Comestible }> } | null>(null), [busca, ponB] = useState(''), vivo = useRef(true)
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  const resuelve = async (codigo: string) => {
    ponB(codigo); ponF(null); const fs = formas(codigo), p = propios.find((c) => c.codigo && fs.includes(c.codigo)), r: Lectura = p ? { c: p } : await porCodigo(codigo); if (!vivo.current) return // cerrado mientras se preguntaba
    ponB(''); if ('c' in r) hallado(r.c); else ponF({ codigo, r })
  }
  useEffect(() => {
    let si = true, s: MediaStream | null = null, h = 0, antes = '', n = 0; const q = v.current, lienzo = document.createElement('canvas'), apaga = () => { clearTimeout(h); s?.getTracks().forEach((t) => t.stop()); s = null; pista.current = null; if (q) q.srcObject = null }
    // En segundo plano la cámara se suelta; al volver se enciende otra vez
    const tapada = () => { if (document.hidden) { if (s) { apaga(); ponCam('apagada') } } else if (si && !s) otra((k) => k + 1) }; document.addEventListener('visibilitychange', tapada)
    const mira = async () => {
      if (!si || !s || !q) return
      if (q.videoWidth) { const k = Math.min(1, 1280 / Math.max(q.videoWidth, q.videoHeight)); lienzo.width = Math.round(q.videoWidth * k); lienzo.height = Math.round(q.videoHeight * k); const c = lienzo.getContext('2d', { willReadFrequently: true })!; c.drawImage(q, 0, 0, lienzo.width, lienzo.height)
        const t = await lee(c.getImageData(0, 0, lienzo.width, lienzo.height), ++n % 3 === 0).catch(() => null); if (!si) return
        // dos lecturas iguales seguidas: un reflejo puede dar un número que cuadra por casualidad
        if (t && t === antes) { apaga(); ponCam('apagada'); sonar('marca'); navigator.vibrate?.(40); return void resuelve(t) } if (t) antes = t }
      h = window.setTimeout(() => void mira(), 90)
    }
    if (busca || falta) return () => { si = false; document.removeEventListener('visibilitychange', tapada) }
    ponCam('abre'); ponE(''); ponLuz(null)
    void (async () => {
      const motor = preparaLector()
      try { if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' }); s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }) } catch (e) { motor.catch(() => {}); if (si) { ponCam('no'); ponE((e as Error).name === 'NotFoundError' ? 'Este dispositivo no tiene cámara.' : 'SAYAGO no tiene permiso para usar la cámara. Puedes dárselo en los ajustes del navegador.') } return }
      if (!si || !q) return apaga()
      const t = s.getVideoTracks()[0]!; pista.current = t; const cap = (t.getCapabilities?.() ?? {}) as { torch?: boolean; focusMode?: string[] }; if (cap.focusMode?.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {}); if (cap.torch) ponLuz(false)
      q.srcObject = s; await q.play().catch(() => {}); try { await motor } catch { if (si) { apaga(); ponCam('no'); ponE('No se ha podido descargar el lector. Hace falta conexión la primera vez.') } return }
      if (si) { ponCam('mira'); void mira() }
    })()
    return () => { si = false; document.removeEventListener('visibilitychange', tapada); apaga() }
  }, [vuelta]) // eslint-disable-line
  const linterna = () => { const x = !luz; pista.current?.applyConstraints({ advanced: [{ torch: x } as MediaTrackConstraintSet] }).then(() => ponLuz(x), () => ponLuz(null)) }
  const deFoto = async (f: File | undefined) => { if (!f) return; ponE(''); try { await preparaLector(); const t = await lee(f, true); if (t) { pista.current?.stop(); void resuelve(t) } else ponE('En esa foto no se lee ningún código. Acércate y que se vea entero.') } catch { ponE('No se ha podido abrir esa foto.') } }
  const codigo = mano.replace(/\D/g, '')
  if (falta) return <Dialogo titulo="No lo tenemos" cerrar={cerrar}>
    <p>{FALTA[falta.r.falta]}</p><p className="suave num">{falta.r.nombre && `${falta.r.nombre}. `}Código {falta.codigo}</p>
    <button type="button" className="boton principal lleno" onClick={() => crear(falta.codigo, falta.r.nombre)}>Crearlo con su etiqueta</button>
    {falta.r.falta === 'sin-conexion' && <button type="button" className="boton lleno" onClick={() => void resuelve(falta.codigo)}>Volver a probar</button>}
    <button type="button" className="boton lleno" onClick={() => { ponF(null); otra(vuelta + 1) }}>Escanear otro</button>
  </Dialogo>
  return <Dialogo titulo="Escanear un producto" cerrar={cerrar}>
    {cam !== 'no' && <div className="visor lector"><video ref={v} playsInline muted aria-label="Lo que ve la cámara" /><i className="marco-ean" data-cam={busca ? 'ya' : cam} />{luz !== null && cam === 'mira' && <button type="button" className="boton chico" aria-pressed={luz} onClick={linterna}>{luz ? 'Apagar luz' : 'Luz'}</button>}</div>}
    <p className="suave" role="status">{busca ? `Buscando el ${busca}…` : cam === 'mira' ? 'Centra las barras. Se lee solo.' : cam === 'abre' ? 'Encendiendo la cámara…' : cam === 'apagada' ? 'Cámara apagada.' : ''}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <form className="fila" onSubmit={(e) => { e.preventDefault(); if (codigoValido(codigo)) { pista.current?.stop(); void resuelve(codigo) } else ponE(FALTA['mal-leido']) }}><label className="campo crece"><span>O escribe el número</span><input inputMode="numeric" autoComplete="off" maxLength={18} value={mano} onChange={(e) => ponMano(e.target.value)} /></label><button className="boton" style={{ alignSelf: 'end' }} disabled={codigo.length < 8 || !!busca}>Buscar</button></form>
    <label className="boton lleno">Elegir una foto del código<input type="file" accept="image/*" className="oculto" onChange={(e) => { void deFoto(e.target.files?.[0]); e.target.value = '' }} /></label>
    <p className="suave chica">La imagen no sale del móvil. Si el producto no está guardado aquí, se pregunta a Open Food Facts solo por su número.</p>
  </Dialogo>
}
