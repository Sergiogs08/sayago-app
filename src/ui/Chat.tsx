import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { pedidos } from '../dominio/envios.ts'
import { corta, hoy, iso } from '../dominio/fechas.ts'
import type { Mensaje } from '../dominio/tipos.ts'
import { grabarVoz } from '../media/comprimir.ts'
import { useMarco, useMedia } from './contexto.tsx'
import { Enviar, reloj, useElegir, type Marca } from './Enviar.tsx'
import { Trazo } from './iconos.tsx'
import { Lamina } from './piezas.tsx'
import { useAdjunto, Visor } from './Visor.tsx'
import { Reproductor } from './Voz.tsx'

const Esperan = lazy(() => import('../estudio/Esperan.tsx').then((m) => ({ default: m.Esperan })))
const Rapidas = lazy(() => import('../equipo/Plantillas.tsx').then((m) => ({ default: m.Rapidas })))
const dia = (s: string) => { const f = iso(new Date(s)); return f === hoy() ? 'Hoy' : corta(f) }
const hora = (s: string) => new Date(s).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

export function Voz({ m }: { m: Mensaje }) { const { url, error } = useAdjunto(m); return error ? <span className="suave">{error}</span> : <Reproductor src={url || undefined} dur={m.adjunto!.dur} nombre={`Nota de voz de ${reloj(m.adjunto!.dur ?? 0)}`} /> }
function Archivo({ m, abrir }: { m: Mensaje; abrir: () => void }) {
  const a = m.adjunto!, d = useDatos(), k = d.subidas.get(m.id), nombre = a.tipo === 'foto' ? 'Foto' : 'Vídeo'
  if (a.borrado) return <p className="borrado">{a.tipo === 'audio' ? 'Nota de voz borrada' : `${nombre} borrad${a.tipo === 'foto' ? 'a' : 'o'}`}</p>
  if (a.tipo === 'audio') return <Voz m={m} />
  return <button type="button" className="archivo" style={{ aspectRatio: `${a.ancho ?? 3} / ${a.alto ?? 4}` }} aria-label={`Ver ${nombre.toLowerCase()}${a.titulo ? ` de ${a.titulo}` : ''}`} onClick={abrir}>
    {a.mini && <img src={a.mini} alt="" />}{a.tipo === 'video' && k === undefined && <i><Trazo n="ver" /></i>}{k !== undefined && <span className="subida" style={{ ['--k' as string]: k }}>{Math.round(k * 100)} %</span>}{a.dur ? <span className="dur">{reloj(a.dur)}</span> : null}</button>
}

// Lo que se deja a medio escribir en una conversación sigue ahí al volver a ella
const aMedias = new Map<string, string>()

export function Chat({ atletaId, con, volver, dentro, junto, videoInicial }: { /** al lado del nombre */ junto?: ReactNode; videoInicial?:string; atletaId: string; con: string; volver?: string; /** el nombre ya está arriba */ dentro?: boolean }) {
  const d = useDatos(), { avisar } = useMarco(), ms = d.charla(atletaId), clave = d.usuario.id + atletaId, [t, escribir] = useState(() => aMedias.get(clave) ?? ''), pon = (q: string) => { if (q) aMedias.set(clave, q); else aMedias.delete(clave); escribir(q); void d.borradorRevision('chat:' + atletaId, q || null).catch(() => {}) }, fin = useRef<HTMLDivElement>(null), caja = useRef<HTMLTextAreaElement>(null)
  const sin = d.noLeidos(atletaId), [ve, ponVe] = useState<Mensaje | null>(()=>ms.find(m=>m.id===videoInicial&&m.adjunto?.tipo==='video'&&!m.adjunto.borrado)??null), [rap, ponRap] = useState(false), [f, ponF] = useState<File | null>(null), { abrir, entrada } = useElegir(ponF)
  const voz = useRef<Awaited<ReturnType<typeof grabarVoz>> | null>(null), [seg, ponSeg] = useState<number | null>(null)
  useEffect(() => { const f = () => { if (document.visibilityState === 'visible' && sin) void d.marcarLeidos(atletaId) }; f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [sin, atletaId, d])
  useLayoutEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [ms.length])
  useEffect(() => { if (seg === null) return; const h = setTimeout(() => { if (seg >= 180) void parar(true); else ponSeg(seg + 1) }, 1000); return () => clearTimeout(h) }) // eslint-disable-line
  useEffect(() => () => voz.current?.tirar(), [])
  useEffect(() => { let v = true; if (!aMedias.has(clave)) void d.borradorRevision('chat:' + atletaId).then((q) => { if (v && q) escribir((a) => a || q) }).catch(() => {}); return () => { v = false } }, [clave]) // eslint-disable-line -- tras cerrarse la app, lo que se quedó a medias
  const enviar = () => { if (!t.trim()) return; void d.enviarMensaje(atletaId, t); pon('') }
  const hablar = async () => { try { voz.current = await grabarVoz(); ponSeg(0) } catch (e) { avisar((e as Error).message) } }
  const parar = async (manda: boolean) => { const v = voz.current; voz.current = null; ponSeg(null); if (!v) return; if (!manda) return v.tirar(); const { blob, dur } = await v.parar(); if (dur < 1) return avisar('Demasiado corta. Pulsa, habla y envía.'); await d.enviarAdjunto(atletaId, '', blob, { tipo: 'audio', dur: Math.round(dur) }) }
  const movil = !useMedia('(min-width: 900px)'), x = d.expediente(atletaId), yo = d.usuario.id
  const audios=ms.filter(m=>m.autorId!==yo&&m.adjunto?.tipo==='audio'&&!m.adjunto.borrado).reverse()
  const opciones: Marca[] = x ? pedidos(x, ms, hoy()).filter((p) => !p.enviado).concat(pedidos(x, ms, hoy()).filter((p) => p.enviado)).map((p) => ({ ejercicioId: p.item.ejercicioId, itemId: p.item.id, titulo: d.ejercicios.get(p.item.ejercicioId)?.nombre ?? '' })) : []
  return (
    <Lamina titulo={`Conversación con ${con}`} pie={
      <form className="redactar" onSubmit={(e) => { e.preventDefault(); enviar() }}>
        {entrada}
        {seg !== null ? <><button type="button" className="boton redondo" aria-label="Descartar la nota de voz" onClick={() => void parar(false)}><Trazo n="cerrar" /></button><p className="grabando" role="timer"><i />{reloj(seg)}</p><button type="button" className="boton principal" onClick={() => void parar(true)}>Enviar</button></> : <>
          <button type="button" className="boton redondo" aria-label="Vídeo o foto" onClick={abrir}><Trazo n="camara" /></button>
          {yo !== atletaId && <button type="button" className="boton redondo" aria-label="Respuestas guardadas" onClick={() => ponRap(true)}><Trazo n="rapida" /></button>}
          <textarea ref={caja} rows={1} aria-label="Mensaje" placeholder="Escribe aquí" maxLength={4000} value={t} onChange={(e) => pon(e.target.value)} onKeyDown={(e) => { if (!movil && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
          {t.trim() ? <button className="boton principal">Enviar</button> : <button type="button" className="boton redondo" aria-label="Grabar nota de voz" onClick={() => void hablar()}><Trazo n="micro" /></button>}</>}
      </form>}>
      <div className="pila">
        <header>{volver && <Link href={volver} className="enlace">Volver</Link>}{junto ? <div className="fila entre"><h2>{con}</h2>{junto}</div> : <h1 className={dentro ? 'oculto' : ''}>{con}</h1>}</header>
        {d.modo === 'servidor' && <Suspense fallback={null}><Esperan atletaId={atletaId} base={yo === atletaId ? '' : `/equipo/${atletaId}`} /></Suspense>}
        {!!audios.length&&<details className="tarjeta">
          <summary>Notas de voz de {con} ({audios.length})</summary>
          <div className="pila">{audios.map(m=><button type="button" className="boton" key={m.id} onClick={()=>{
            const audio=document.getElementById('voz-'+m.id)?.querySelector<HTMLElement>('.voz-toca')
            if(!audio)return avisar('El audio no está disponible.')
            audio.scrollIntoView({block:'center'});audio.focus()
          }}>{dia(m.creado)}, {new Date(m.creado).toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})}, Ir al audio</button>)}</div>
        </details>}
        {!ms.length && <p className="suave">Todavía no hay mensajes. Solo vosotros dos podéis leer esta conversación. Los vídeos, fotos y audios se borran solos a los 60 días.</p>}
        <ol className="charla" aria-live="polite">{ms.map((m, i) => { const mio = m.autorId === yo, f = dia(m.creado), a = m.adjunto; return (
          <li id={a?.tipo==='audio'?'voz-'+m.id:undefined} key={m.id} className={(mio ? 'mio' : '') + (a && a.tipo !== 'audio' && !a.borrado ? ' con-archivo' : '')}>{(!i || dia(ms[i - 1]!.creado) !== f) && <p className="suave dia">{f}</p>}<div>
            {a && <Archivo m={m} abrir={() => ponVe(m)} />}{a?.titulo && <p className="titulo-envio"><b>{a.titulo}</b>{a.detalle && <small>{a.detalle}</small>}</p>}{m.texto && <p>{m.texto}</p>}
            {m.fallo && <p className="fallo">{m.fallo} <button type="button" className="en-linea" onClick={() => void d.reintentar(m.id)}>Reintentar</button> <button type="button" className="en-linea" onClick={() => void d.quitarSinEnviar(m.id)}>Quitar</button></p>}
            <span>{hora(m.creado)}{mio && (m.fallo ? ', no enviado' : m.pendiente ? d.subidas.has(m.id) ? ', subiendo' : ', sin enviar' : m.leido ? ', leído' : ', enviado')}</span></div></li>) })}</ol>
        <div ref={fin} />
      </div>
      {ve && <Visor m={ms.find((q) => q.id === ve.id) ?? ve} cerrar={() => ponVe(null)} {...(ve.autorId !== yo && { responder: (q: string) => { pon(q); setTimeout(() => { caja.current?.focus(); caja.current?.setSelectionRange(q.length, q.length) }, 60) } })} />}
      {rap && <Suspense><Rapidas nombre={con.split(' ')[0]!} escrito={t} cerrar={() => ponRap(false)} usar={(q) => { pon(t.trim() && !q.includes(t.trim()) ? `${t.trimEnd()} ${q}` : q); ponRap(false); setTimeout(() => caja.current?.focus(), 60) }} /></Suspense>}
      {f && <Enviar f={f} atletaId={atletaId} opciones={yo === atletaId ? opciones : undefined} cerrar={() => ponF(null)} />}
    </Lamina>
  )
}
