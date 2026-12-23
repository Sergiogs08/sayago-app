import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { corta, hoy, iso } from '../dominio/fechas.ts'
import { useMarco, useMedia } from './contexto.tsx'
import { Lamina } from './piezas.tsx'

const dia = (s: string) => { const f = iso(new Date(s)); return f === hoy() ? 'Hoy' : corta(f) }
const hora = (s: string) => new Date(s).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

export function Chat({ atletaId, con, volver }: { atletaId: string; con: string; volver?: string }) {
  const d = useDatos(), ms = d.charla(atletaId), [t, pon] = useState(''), fin = useRef<HTMLDivElement>(null), { mundo } = useMarco()
  const sin = d.noLeidos(atletaId)
  useEffect(() => { const f = () => { if (document.visibilityState === 'visible' && sin) void d.marcarLeidos(atletaId) }; f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [sin, atletaId, d])
  useLayoutEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [ms.length])
  useEffect(() => { if (!mundo) return; mundo.quieto = true; return () => { mundo.quieto = false } }, [mundo])
  const enviar = () => { if (!t.trim()) return; void d.enviarMensaje(atletaId, t); pon('') }
  const movil = !useMedia('(min-width: 900px)')
  return (
    <Lamina titulo={`Conversación con ${con}`} alto="alta" pie={
      <form className="redactar" onSubmit={(e) => { e.preventDefault(); enviar() }}>
        <textarea rows={1} aria-label="Mensaje" placeholder="Escribe un mensaje" maxLength={4000} value={t} onChange={(e) => pon(e.target.value)} onKeyDown={(e) => { if (!movil && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
        <button className="boton principal" disabled={!t.trim()}>Enviar</button>
      </form>}>
      <div className="pila">
        <header>{volver && <Link href={volver} className="enlace">Volver</Link>}<h1>{con}</h1></header>
        {!ms.length && <p className="suave">Todavía no hay mensajes. Solo vosotros dos podéis leer esta conversación.</p>}
        <ol className="charla" aria-live="polite">{ms.map((m, i) => { const mio = m.autorId === d.usuario.id, f = dia(m.creado); return (
          <li key={m.id} className={mio ? 'mio' : ''}>{(!i || dia(ms[i - 1]!.creado) !== f) && <p className="mono suave dia">{f}</p>}<div><p>{m.texto}</p><span>{hora(m.creado)}{mio && (m.pendiente ? ', sin enviar' : m.leido ? ', leído' : ', enviado')}</span></div></li>) })}</ol>
        <div ref={fin} />
      </div>
    </Lamina>
  )
}
