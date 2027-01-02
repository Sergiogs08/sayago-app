import { useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { corta } from '../dominio/fechas.ts'
import { FIGURA } from '../escena/partes.ts'
import { FOTOS } from '../dominio/seguimiento.ts'
import type { Foto3 } from '../dominio/tipos.ts'
import { guardarMedida } from '../atleta/acciones.ts'
import { comprimirFoto } from '../media/comprimir.ts'
import { useMarco } from './contexto.tsx'
import { Trazo } from './iconos.tsx'
import { Confirmar, Dialogo, Segmento } from './piezas.tsx'
import { sonar } from './sonido.ts'

export function useFoto(ruta?: string) {
  const d = useDatos(), [url, pon] = useState(''), [error, ponE] = useState('')
  useEffect(() => {
    pon(''); ponE(''); if (!ruta) return
    let v = true, u = ''; d.verFoto(ruta).then((q) => { u = q; if (v) pon(q); else if (q.startsWith('blob:')) URL.revokeObjectURL(q) }).catch((e) => { if (v) ponE(explicar(e)) })
    return () => { v = false; if (u.startsWith('blob:')) URL.revokeObjectURL(u) }
  }, [ruta]) // eslint-disable-line
  return { url, error }
}
const NOMBRE = new Map(FOTOS)

/** Cámara con la foto del control anterior en transparencia: mismo encuadre y misma distancia, para que se puedan comparar */
function Camara({ lado, antes, hecha, cerrar }: { lado: Foto3; antes?: string; hecha: (b: Blob) => void; cerrar: () => void }) {
  const v = useRef<HTMLVideoElement>(null), [cara, ponCara] = useState<'environment' | 'user'>('environment'), [error, ponE] = useState(''), [espera, ponEsp] = useState<'0' | '5' | '10'>('10'), [cuenta, ponC] = useState(0), [guia, ponG] = useState(true), vieja = useFoto(antes)
  useEffect(() => {
    let vivo = true, s: MediaStream | null = null; ponE('')
    void (async () => { try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cara, width: { ideal: 1440 }, height: { ideal: 1920 } } }); if (!vivo) return s.getTracks().forEach((t) => t.stop()); const q = v.current!; q.srcObject = s; await q.play().catch(() => {}) } catch { if (vivo) ponE('No hay permiso para usar la cámara. Dáselo en los ajustes del navegador o elige una foto ya hecha.') } })()
    return () => { vivo = false; s?.getTracks().forEach((t) => t.stop()) }
  }, [cara])
  const tira = () => { const q = v.current!; if (!q.videoWidth) return; const c = document.createElement('canvas'), k = Math.min(q.videoWidth / 3, q.videoHeight / 4), w = k * 3, h = k * 4; c.width = Math.round(w); c.height = Math.round(h); c.getContext('2d')!.drawImage(q, (q.videoWidth - w) / 2, (q.videoHeight - h) / 2, w, h, 0, 0, c.width, c.height); sonar('marca'); c.toBlob((b) => { if (b) hecha(b) }, 'image/jpeg', 0.92) }
  useEffect(() => { if (!cuenta) return; sonar('cuenta'); const h = setTimeout(() => { if (cuenta === 1) { ponC(0); tira() } else ponC(cuenta - 1) }, 1000); return () => clearTimeout(h) }, [cuenta]) // eslint-disable-line
  return <Dialogo titulo={NOMBRE.get(lado)!} cerrar={cerrar}>
    {error ? <p className="error" role="alert">{error}</p> : <>
      <div className="visor"><video ref={v} playsInline muted className={cara === 'user' ? 'espejo' : ''} />{guia && vieja.url && <img src={vieja.url} alt="" className="fantasma" />}<i className="eje" />{cuenta > 0 && <b className="cifron" role="status">{cuenta}</b>}</div>
      <p className="suave chica">{vieja.url ? 'La sombra es tu foto anterior: colócate encima, a la misma distancia.' : 'Cuerpo entero, buena luz y el móvil a la altura del ombligo. Los próximos controles copiarán este encuadre.'}</p>
      <Segmento nombre="Cuenta atrás" v={espera} op={[['0', 'Ya'], ['5', '5 s'], ['10', '10 s']]} alCambiar={ponEsp} />
      <div className="fila"><button type="button" className="boton crece" onClick={() => ponCara(cara === 'user' ? 'environment' : 'user')}>Girar cámara</button>{vieja.url && <button type="button" className="boton crece" aria-pressed={guia} onClick={() => ponG(!guia)}>{guia ? 'Quitar sombra' : 'Ver sombra'}</button>}</div>
      <button type="button" className="boton principal lleno" disabled={cuenta > 0} onClick={() => { if (espera === '0') tira(); else ponC(+espera) }}>{cuenta ? 'Prepárate' : 'Hacer foto'}</button></>}
  </Dialogo>
}
/** Las tres fotos de un control */
export function TresFotos({ x, fecha }: { x: Expediente; fecha: string }) {
  const d = useDatos(), { avisar } = useMarco(), m = x.medidas.find((q) => q.fecha === fecha), previa = x.medidas.filter((q) => q.fecha < fecha), [cam, ponCam] = useState<Foto3 | null>(null), [ocupa, ponO] = useState<Foto3 | null>(null), [quita, ponQ] = useState<Foto3 | null>(null)
  const pon = async (lado: Foto3, f: Blob) => { ponCam(null); ponO(lado); try { const { blob } = await comprimirFoto(f), ruta = await d.guardarFoto(x.id, blob); if (ruta) await guardarMedida(d, x, fecha, { foto: [lado, ruta] }) } catch (e) { avisar(explicar(e)) } ponO(null) }
  return <>
    <ul className="tres-fotos">{FOTOS.map(([k, t]) => <li key={k}><Marco ruta={m?.fotos[k]} pose={POSE[k]} t={t} ocupado={ocupa === k} />{m?.fotos[k] ? <button type="button" className="boton chico" onClick={() => ponQ(k)}>Quitar</button> : <><button type="button" className="boton chico" onClick={() => ponCam(k)}>Cámara</button><label className="boton chico">Elegir<input type="file" accept="image/*" className="oculto" aria-label={`Elegir foto ${t.toLowerCase()}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pon(k, f) }} /></label></>}</li>)}</ul>
    {cam && <Camara lado={cam} antes={previa.findLast((q) => q.fotos[cam])?.fotos[cam]} hecha={(b) => void pon(cam, b)} cerrar={() => ponCam(null)} />}
    {quita && <Confirmar titulo="Quitar la foto" texto="Se borra para los dos y no se puede recuperar." boton="Quitar foto" cerrar={() => ponQ(null)} hacer={() => guardarMedida(d, x, fecha, { foto: [quita, null] })} />}
  </>
}
const POSE: Record<Foto3, string> = { frontal: '00', perfil: '09', espalda: '18' }
function Marco({ ruta, t, pose, ocupado }: { ruta?: string; t: string; pose: string; ocupado?: boolean }) {
  const { url, error } = useFoto(ruta)
  return <figure>{url ? <img src={url} alt={`Foto ${t.toLowerCase()}`} /> : <span className="hueco-foto" style={ruta || ocupado ? undefined : { backgroundImage: `url(${FIGURA}/m${pose}.webp)` }}>{ocupado ? 'Preparando' : error ? 'Sin conexión' : ruta ? 'Cargando' : ''}</span>}<figcaption>{t}</figcaption></figure>
}
/** Dos controles en la misma imagen: se desliza la línea para pasar de uno a otro */
export function Comparador({ x }: { x: Expediente }) {
  const hay = FOTOS.filter(([k]) => x.medidas.filter((m) => m.fotos[k]).length >= 2), [lado, ponL] = useState<Foto3>(hay[0]?.[0] ?? 'frontal'), ms = x.medidas.filter((m) => m.fotos[lado]), [a, ponA] = useState(''), [b, ponB] = useState(''), [p, ponP] = useState(50), caja = useRef<HTMLDivElement>(null)
  const A = ms.find((m) => m.fecha === a) ?? ms[0], B = ms.find((m) => m.fecha === b) ?? ms.at(-1), ua = useFoto(A?.fotos[lado]), ub = useFoto(B?.fotos[lado])
  const [ajuste,ajustar]=useState([0,0,100]),[guia,guiar]=useState(false)
  useEffect(()=>{ajustar([0,0,100]);guiar(false)},[x.id,lado,A?.fecha,B?.fecha])
  if (!hay.length) return null
  const mueve = (cx: number) => { const r = caja.current!.getBoundingClientRect(); ponP(Math.max(0, Math.min(100, ((cx - r.left) / r.width) * 100))) }, lista = ms.map((m) => <option key={m.fecha} value={m.fecha}>{corta(m.fecha)}</option>)
  return <section className="pila"><h2>Antes y ahora</h2>
    {hay.length > 1 && <Segmento nombre="Ángulo" v={lado} op={hay} alCambiar={ponL} />}
    <div className="comparador" ref={caja} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mueve(e.clientX) }} onPointerMove={(e) => { if (e.buttons) mueve(e.clientX) }}>
      {ub.url && <img style={{transform:'translate('+ajuste[0]+'%,'+ajuste[1]+'%) scale('+ajuste[2]/100+')'}} src={ub.url} alt={`Foto del ${corta(B!.fecha)}`} draggable={false} />}{ua.url && <img src={ua.url} alt={`Foto del ${corta(A!.fecha)}`} draggable={false} style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }} />}<i style={{ left: `${p}%` }}><Trazo n="delante" /></i>
      {guia&&<span aria-hidden style={{position:'absolute',inset:0,pointerEvents:'none',background:'linear-gradient(#fff8 1px,transparent 1px),linear-gradient(90deg,#fff8 1px,transparent 1px)',backgroundSize:'25% 25%'}}/>}
      {(ua.error || ub.error) && <p className="error">{ua.error || ub.error}</p>}</div>
    <input type="range" className="linea-tiempo" aria-label="Pasar de una foto a otra" min={0} max={100} value={p} style={{ ['--p' as string]: p / 100 }} onChange={(e) => ponP(+e.target.value)} />
    <details><summary>Alinear la segunda foto</summary><p>Iguala encuadre y escala. Los originales se conservan.</p>
      <label><input type="checkbox" checked={guia} onChange={e=>guiar(e.target.checked)}/> Cuadrícula</label>
      {['Horizontal','Vertical','Escala'].map((t,i)=><label className="campo" key={t}>{t} · {ajuste[i]} %<input type="range" min={i===2?70:-30} max={i===2?150:30} value={ajuste[i]} onChange={e=>ajustar(ajuste.map((n,j)=>i===j?Number(e.target.value):n))}/></label>)}
      <button type="button" className="boton" onClick={()=>{ajustar([0,0,100]);guiar(false)}}>Restablecer</button></details>
    <div className="rejilla"><label className="campo"><span>Antes</span><select value={A?.fecha} onChange={(e) => ponA(e.target.value)}>{lista}</select></label><label className="campo"><span>Después</span><select value={B?.fecha} onChange={(e) => ponB(e.target.value)}>{lista}</select></label></div>
  </section>
}
