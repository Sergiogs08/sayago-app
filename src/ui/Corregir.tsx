import { useEffect, useRef, useState, type PointerEvent as Puntero } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { explicar } from '../datos/servidor.ts'
import type { Mensaje } from '../dominio/tipos.ts'
import { comprimirFoto } from '../media/comprimir.ts'
import { useMarco } from './contexto.tsx'
import { Trazo } from './iconos.tsx'
import { Segmento } from './piezas.tsx'

type P = [number, number]
type Linea = { recta: boolean; p: P[] }
/** El fotograma parado, para dibujar encima con el dedo y mandárselo al atleta */
export function Corregir({ base, m, enviado, cerrar }: { base: HTMLCanvasElement; m: Mensaje; enviado: () => void; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), r = useRef<HTMLCanvasElement>(null), [ls, pon] = useState<Linea[]>([]), [modo, ponM] = useState<'libre' | 'recta'>('libre'), [texto, ponT] = useState(''), [sale, ponS] = useState(false), viva = useRef<Linea | null>(null)
  const pinta = () => {
    const c = r.current; if (!c) return; const x = c.getContext('2d')!, g = Math.max(4, c.width * 0.0085); x.drawImage(base, 0, 0); x.lineCap = x.lineJoin = 'round'
    for (const l of [...ls, ...(viva.current ? [viva.current] : [])]) {
      const q = l.p.map(([a, b]): P => [a * c.width, b * c.height]), f = q[0]!, z = q.at(-1)!, traza = () => { x.beginPath(); x.moveTo(...f); if (l.recta) x.lineTo(...z); else { for (let i = 1; i < q.length - 1; i++) x.quadraticCurveTo(...q[i]!, (q[i]![0] + q[i + 1]![0]) / 2, (q[i]![1] + q[i + 1]![1]) / 2); x.lineTo(...z) } x.stroke() }
      // borde oscuro debajo: se lee igual sobre una pared blanca que sobre una camiseta negra
      x.strokeStyle = 'rgb(10 12 14 / 0.7)'; x.lineWidth = g * 1.9; traza(); x.strokeStyle = '#ffb23e'; x.lineWidth = g; traza()
    }
  }
  useEffect(pinta) // eslint-disable-line
  const sitio = (e: Puntero): P => { const q = r.current!.getBoundingClientRect(); return [(e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height] }
  const acaba = () => { const l = viva.current; viva.current = null; if (l && l.p.length > 1) pon([...ls, l]); else pinta() }
  const mandar = async () => {
    ponS(true)
    try {
      const b = await new Promise<Blob>((si, no) => r.current!.toBlob((q) => q ? si(q) : no(new Error('No se ha podido preparar la imagen.')), 'image/jpeg', 0.92)), { blob, ...med } = await comprimirFoto(b), a = m.adjunto!
      if (await d.enviarAdjunto(m.atletaId, texto, blob, { tipo: 'foto', ...med, ...(a.titulo && { titulo: a.titulo }), detalle: 'Corrección', ...(a.ejercicioId && { ejercicioId: a.ejercicioId }) })) { avisar(navigator.onLine ? 'Corrección en camino. Verás en el chat cuándo llega.' : 'Sin conexión. Saldrá sola en cuanto vuelva.'); enviado() } else ponS(false)
    } catch (e) { avisar(explicar(e)); ponS(false) }
  }
  return <div className="pila corregir">
    <canvas ref={r} width={base.width} height={base.height} aria-label="Fotograma. Dibuja encima con el dedo." onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); viva.current = { recta: modo === 'recta', p: [sitio(e)] } }} onPointerMove={(e) => { if (viva.current) { viva.current.p.push(sitio(e)); pinta() } }} onPointerUp={acaba} onPointerCancel={acaba} />
    <div className="fila"><div className="crece"><Segmento nombre="Trazo" v={modo} op={[['libre', 'A mano'], ['recta', 'Recta']]} alCambiar={ponM} /></div><button type="button" className="boton" disabled={!ls.length} onClick={() => pon(ls.slice(0, -1))}>Deshacer</button></div>
    <label className="campo"><span>Qué tiene que corregir</span><textarea rows={2} maxLength={1000} value={texto} onChange={(e) => ponT(e.target.value)} placeholder="La barra se va hacia la cara: bájala al pecho." /></label>
    <button type="button" className="boton principal lleno" disabled={sale || (!ls.length && !texto.trim())} onClick={() => void mandar()}><Trazo n="arriba" />Enviar corrección</button>
    <button type="button" className="boton lleno" onClick={cerrar}>Volver al vídeo</button>
  </div>
}
