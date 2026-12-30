import { useEffect, useRef, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { preguntar, TEMAS, type Contexto, type Respuesta } from '../dominio/consultas.ts'
import { cuotas } from '../dominio/cuotas.ts'
import { hoy, iso } from '../dominio/fechas.ts'
import { videosDe } from '../dominio/notas.ts'
import { porMirar } from '../dominio/tecnica.ts'
import { cambiaVista, useVista } from './colas.ts'
import { Trazo } from '../ui/iconos.tsx'
import './consulta.css'

export function useConsulta(): (q: string) => Respuesta {
  const d = useDatos(), ref = hoy()
  const c: Contexto = {
    xs: d.atletas, ej: d.ejercicios, al: d.alimentos, ref,
    videos: (id) => [...porMirar(d.expediente(id)!).map(({ t, que, ir }) => ({ titulo: (d.ejercicios.get(t.ejercicioId)?.nombre ?? 'Una serie') + (que === 'validar' ? ' (ha vuelto a grabarlo)' : ''), fecha: t.fecha, ir })), ...videosDe(d.expediente(id)!, d.charla(id), d.usuario.id).filter((v) => v.estado !== 'corregido').map((v) => ({ titulo: v.titulo + (v.estado === 'otra' ? ' (pedida otra serie)' : ''), fecha: iso(new Date(v.m.creado)), ir: `/equipo/${id}/mensajes/${encodeURIComponent(v.m.id)}` }))],
    debe: (id) => cuotas([d.expediente(id)!]).reduce((a, q) => a + (!q.anulada && !q.cobro && q.vence < ref ? q.centimos : 0), 0),
  }
  return (q) => preguntar(q, c)
}
/** Las preguntas de cada día, con cuántas personas salen ahora mismo */
function Vistas({ qs, q, haz, lanza }: { qs: string[]; q: string; haz: (q: string) => Respuesta; lanza: (q: string) => void }) {
  return <ul className="mis-vistas" aria-label="Mis vistas">{qs.map((k) => { const r = haz(k); return <li key={k}><button type="button" aria-pressed={k === q} onClick={() => lanza(k === q ? '' : k)}>{k}<b className="num">{r.ok ? new Set(r.r.filas.map((f) => f.id)).size : ''}</b></button></li> })}</ul>
}
/** Pregunta y respuesta. `q` vive fuera para que volver atrás no la pierda. */
export function Consulta({ q, pon }: { q: string; pon: (q: string) => void }) {
  const haz = useConsulta(), { guardadas } = useVista(), ya = guardadas.includes(q), [t, escribe] = useState(q), [ideas, ver] = useState(false), caja = useRef<HTMLInputElement>(null), form = useRef<HTMLFormElement>(null)
  useEffect(() => escribe(q), [q])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key !== '/' || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input,textarea,select,dialog')) return; e.preventDefault(); caja.current?.focus() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const lanza = (v: string) => { escribe(v); ver(false); pon(v.trim()); caja.current?.blur() }, r = q ? haz(q) : null, sugiere = <ul className="ideas">{TEMAS.map((k) => <li key={k.id}><button type="button" onClick={() => lanza(k.ej)}>{k.ej}</button></li>)}</ul>
  return <section className="consulta" aria-label="Consultar al equipo">
    <form ref={form} role="search" onSubmit={(e) => { e.preventDefault(); lanza(t) }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) ver(false) }}>
      <Trazo n="buscar" /><input ref={caja} type="text" enterKeyHint="search" autoComplete="off" aria-label="Pregunta sobre tu equipo" placeholder="Pregunta por tu equipo" value={t} onFocus={() => ver(true)} onChange={(e) => { escribe(e.target.value); if (!e.target.value) pon('') }} onKeyDown={(e) => { if (e.key === 'Escape') { ver(false); pon(''); escribe(''); caja.current?.blur() } }} />
      {t ? <button type="submit" className="boton chico">Preguntar</button> : <kbd>/</kbd>}
      {ideas && !t && <div className="ideas-caja" /* sin esto, el botón pierde el foco antes de recibir el toque en Safari */ onPointerDown={(e) => e.preventDefault()}><p className="suave chica">Se calcula aquí, con los datos de tu equipo.</p>{sugiere}</div>}
    </form>
    {guardadas.length > 0 && <Vistas qs={guardadas} q={q} haz={haz} lanza={lanza} />}
    {r && (r.ok ? <div className="respuesta" role="region" aria-live="polite" aria-label="Respuesta"><header className="fila entre"><h2>{r.r.titulo}</h2><button type="button" className="enlace" aria-pressed={ya} onClick={() => cambiaVista({ guardadas: ya ? guardadas.filter((k) => k !== q) : [...guardadas, q] })}>{ya ? 'Quitar de mis vistas' : 'Guardar vista'}</button><button type="button" className="enlace" onClick={() => { pon(''); escribe('') }}>Cerrar</button></header>
      {r.r.filas.length ? <ul className="lista">{r.r.filas.map((f) => <li key={f.id}><Link href={f.ir} className="fila-boton"><span className="crece"><b>{f.cliente}</b><span className="dato-consulta">{f.texto}</span>{f.detalle && <span className="suave chica">{f.detalle}</span>}</span><Trazo n="delante" /></Link></li>)}</ul> : <p>{r.r.vacio}</p>}
      <p className="suave chica"><b>Cómo se calcula.</b> {r.r.criterio}{r.r.limite && ` ${r.r.limite}`}{r.r.sin.length > 0 && ` Sin datos suficientes: ${[...new Set(r.r.sin)].join(', ')}.`}</p></div>
      : <div className="respuesta" role="status"><p>{r.texto}</p>{sugiere}</div>)}
  </section>
}
