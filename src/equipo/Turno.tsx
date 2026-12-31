import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { buscarEjercicios, llano } from '../dominio/buscar.ts'
import { MUSCULOS } from '../dominio/tipos.ts'
import { FotoEj } from '../ui/FotoEj.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { siguiente, useCola } from './colas.ts'
import { useJornada } from './jornada.ts'
import { hoy } from '../dominio/fechas.ts'

/** Desde dónde se resuelve algo: la ficha de alguien, su conversación, el estudio o un pago abierto desde un aviso */
const persona = (ruta: string) => /^\/(?:equipo|mensajes)\/([^/]+)/.exec(ruta)?.[1]
/** Al resolver algo, lo siguiente queda a un toque: se despacha la mañana sin volver al Radar cada vez */
export function Siguiente() {
  const enJornada = !!useJornada(hoy(), useDatos().usuario.id)?.fuera
  const { ps, todo } = useCola(), [ruta] = useLocation(), busca = useSearch(), antes = useRef(new Set(todo.map((p) => p.id))), [ver, ponVer] = useState(false), quien = persona(ruta), dentro = !!quien || (ruta === '/negocio' && /(^|&)de=/.test(busca)), ids = todo.map((p) => p.id).join()
  useEffect(() => { const n = new Set(todo.map((p) => p.id)); if (dentro && [...antes.current].some((q) => !n.has(q))) ponVer(true); antes.current = n }, [ids]) // eslint-disable-line
  // al salir a la lista o entrar en otra pantalla ya ha cumplido
  useEffect(() => { ponVer(false) }, [ruta, busca])
  // la revisión y la decisión llevan su propio «Siguiente» junto al botón: encima lo taparía
  if (enJornada || !ver || !dentro || ruta.includes('/revision/') || ruta.endsWith('/decidir') || ruta === '/equipo/revisar' || ruta === '/equipo/jornada') return null
  const p = siguiente(ps, todo, quien), suyo = p && p.atletaId === quien, n = new Set(todo.map((q) => q.atletaId)).size
  return <div className="siguiente" role="status">{p ? <><Link href={p.ir} className="fila-boton"><span className="crece"><span className="suave chica">{suyo ? 'De la misma persona' : n === 1 ? 'Solo queda una persona' : `Quedan ${n} personas. La siguiente`}</span><br /><b>{p.quien}.</b> {p.que}</span><Trazo n="delante" /></Link></> : <Link href="/equipo" className="fila-boton"><span className="crece"><b>Todo resuelto.</b><br /><span className="suave chica">Nadie está esperando nada de ti.</span></span><Trazo n="delante" /></Link>}</div>
}

const SITIOS: [string, string, string][] = [['', 'Resumen', 'resumen ficha'], ['/rutina', 'Rutina', 'rutina entreno plan'], ['/dieta', 'Dieta', 'dieta comida plan'], ['/progreso', 'Progreso', 'progreso fuerza marcas'], ['/seguimiento', 'Seguimiento', 'seguimiento peso agua medidas'], ['/revision', 'Revisión', 'revision semana'], ['/tecnica', 'Técnica', 'tecnica videos correcciones'], ['/mensajes', 'Mensajes', 'mensajes chat']]
type Hallado = { id: string; ir: string; t: string; s: string; foto?: string }
/** Ir a cualquier sitio escribiendo: «lucia dieta», «prensa». Se abre con Ctrl K o ⌘ K, o con la lupa de arriba en el móvil */
export function Buscador() {
  const d = useDatos(), { ps } = useCola(), [, ir] = useLocation(), [ab, abrir] = useState(false), [q, ponQ] = useState(''), [k, ponK] = useState(0)
  useEffect(() => { const ya = () => { ponQ(''); ponK(0); abrir(true) }, f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('dialog[open]:not([data-sale])')) ya() } }; addEventListener('keydown', f); addEventListener('sayago-buscar', ya); return () => { removeEventListener('keydown', f); removeEventListener('sayago-buscar', ya) } }, [])
  const xs = useMemo<Hallado[]>(() => {
    if (!ab) return []; const w = llano(q).split(/\s+/).filter(Boolean)
    if (!w.length) return ps.slice(0, 6).map((p) => ({ id: p.id, ir: p.ir, t: p.quien, s: p.que }))
    const gente = d.atletas.flatMap((x) => { const n = llano(x.ficha.nombre), nom = w.filter((p) => n.split(/\s+/).some((z) => z.startsWith(p))), resto = w.filter((p) => !nom.includes(p)); if (!nom.length) return []; return SITIOS.filter(([, , c]) => resto.length ? resto.every((p) => c.split(' ').some((z) => z.startsWith(p))) : true).slice(0, resto.length ? 2 : 4).map(([r, t]) => ({ id: x.id + r, ir: `/equipo/${x.id}${r}`, t: x.ficha.nombre, s: t })) })
    const todos = w.length === 1 && w[0]!.length > 2 && 'nutricion comida dieta'.split(' ').some((z) => z.startsWith(w[0]!)) ? [{ id: 'nutricion', ir: '/equipo/nutricion', t: 'Nutrición', s: 'Qué come cada cliente' }] : []
    const ejs = w.join('').length > 2 ? buscarEjercicios(q, [...d.ejercicios.values()]).slice(0, 6).map((e) => ({ id: e.id, ir: `/biblioteca?q=${encodeURIComponent(e.nombre)}`, t: e.nombre, s: MUSCULOS[e.primarios[0]!].nombre, foto: e.id })) : []
    return [...todos, ...gente.slice(0, 8), ...ejs]
  }, [ab, q, d, ps, d.atletas])
  const va = (x?: Hallado) => { if (x) { abrir(false); ir(x.ir) } }, sel = Math.min(k, xs.length - 1)
  return <><button type="button" className="busca-ya" onClick={() => { ponQ(''); ponK(0); abrir(true) }}><Trazo n="buscar" />Buscar<span className="suave chica">Ctrl K</span></button>
    {ab && <Dialogo titulo="Ir a" cerrar={() => abrir(false)}><input className="entrada" type="search" autoFocus aria-label="Atleta, sección o ejercicio" placeholder="Atleta, sección o ejercicio" value={q} onChange={(e) => { ponQ(e.target.value); ponK(0) }} onKeyDown={(e) => { const m = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (m && xs.length) { e.preventDefault(); ponK((sel + m + xs.length) % xs.length) } if (e.key === 'Enter') { e.preventDefault(); va(xs[sel]) } }} />
      {xs.length ? <ul className="lista hallados">{xs.map((x, i) => <li key={x.id}><button type="button" className="fila-boton" aria-current={i === sel || undefined} onPointerMove={() => { if (i !== sel) ponK(i) }} onClick={() => va(x)}>{x.foto && <FotoEj ej={d.ejercicios.get(x.foto)} />}<span className="crece"><b>{x.t}</b><br /><span className="suave chica">{x.s}</span></span></button></li>)}</ul> : <p className="suave">{q.trim() ? `Nada coincide con «${q.trim()}».` : 'Escribe un nombre y, si quieres, adónde vas: «lucía dieta».'}</p>}</Dialogo>}</>
}
