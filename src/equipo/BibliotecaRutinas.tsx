import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { contenidoDe, useBiblioteca } from '../datos/rutasPrivadas.ts'
import { llano } from '../dominio/buscar.ts'
import { resumenItem } from '../dominio/bloque.ts'
import { desplegar, diasPara, NIVELES, paso, type Contenido, type FichaBib } from '../dominio/rutas.ts'
import type { Equipo } from '../dominio/tipos.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Selector } from '../ui/piezas.tsx'
import './proponer.css'

const ESTADO: Record<FichaBib['estado'], string> = { valida: 'Lista para usar', revisar: 'Por repasar: la hoja original no lo dice todo', duplicado: 'Repetida', incidencia: 'Sin contenido' }
/** Tus bloques, por rutas. Solo los ves tú: cada cliente recibe su copia cuando la apruebas. */
export function BibliotecaRutinas() {
  const b = useBiblioteca(), d = useDatos(), [, ir] = useLocation(), [q, ponQ] = useState(''), [ruta, ponRuta] = useState(''), [fase, ponFase] = useState(''), [dias, ponDias] = useState(''), [eq, ponEq] = useState(''), [ve, ponVe] = useState('valida'), [ab, abrir] = useState<string | null>(null), [da, ponDa] = useState<FichaBib | null>(null)
  const rutas = useMemo(() => [...new Map(b.ix.map((f) => [f.ruta, f.familia]))], [b.ix]), fases = useMemo(() => [...new Set(b.ix.map((f) => f.fase))].sort(), [b.ix])
  const xs = b.ix.filter((f) => (ve === 'todas' || f.estado === ve) && (!ruta || f.ruta === ruta) && (!fase || f.fase === fase) && (!dias || f.dias.includes(+dias)) && (!eq || !f.equipo.includes(eq as Equipo)) && llano(q).split(/\s+/).every((w) => llano(`${f.nombre} ${f.familia} ${f.fase} ${f.variante ?? ''} ${f.ref} ${NIVELES[f.nivel]}`).includes(w)))
  if (b.estado === 'cargando') return <p className="suave" role="status">Leyendo tu biblioteca</p>
  if (b.estado === 'sin-red') return <div className="pila"><p>No se ha podido leer. Tu biblioteca vive en el servidor y necesita conexión.</p><button type="button" className="boton" onClick={b.otra}>Volver a intentarlo</button></div>
  if (!b.ix.length) return <p className="suave">Todavía no hay bloques en tu biblioteca. Las rutinas que guardes como plantilla están al crear una rutina.</p>
  const cuantas = (e: string) => b.ix.filter((f) => f.estado === e).length
  return <>
    <input className="entrada" type="search" aria-label="Buscar bloques" placeholder="Nombre, ruta, fase o variante" value={q} onChange={(e) => ponQ(e.target.value)} />
    <div className="rutas-filtros"><Elige t="Ruta" v={ruta} pon={ponRuta} todo="Todas" op={rutas} /><Elige t="Objetivo" v={fase} pon={ponFase} op={fases.map((f) => [f, f])} /><Elige t="Días por semana" v={dias} pon={ponDias} op={['2', '3', '4', '5', '6'].map((n) => [n, n])} /><Elige t="Sin necesitar" v={eq} pon={ponEq} op={['barra', 'polea', 'máquina', 'multipower'].map((n) => [n, n])} todo="Nada en especial" />
      <label className="campo"><span>Estado</span><select value={ve} onChange={(e) => ponVe(e.target.value)}><option value="valida">Listas ({cuantas('valida')})</option><option value="revisar">Por repasar ({cuantas('revisar')})</option><option value="duplicado">Repetidas ({cuantas('duplicado')})</option><option value="incidencia">Sin contenido ({cuantas('incidencia')})</option><option value="todas">Todas ({b.ix.length})</option></select></label></div>
    <p className="suave chica num" role="status">{xs.length} {xs.length === 1 ? 'bloque' : 'bloques'}</p>
    {rutas.filter(([r]) => xs.some((f) => f.ruta === r)).map(([r, t]) => { const fs = xs.filter((f) => f.ruta === r).sort((a, z) => (a.paso ?? 99) - (z.paso ?? 99) || a.ref.localeCompare(z.ref)); return <section key={r} className="pila junta"><h2 className="fila entre"><span>{t}</span><span className="suave num">{fs.length}</span></h2><ul className="rutas-lista">{fs.map((f) => <li key={f.ref} data-ref={f.ref}><button type="button" className="fila-boton" aria-expanded={ab === f.ref} onClick={() => abrir(ab === f.ref ? null : f.ref)}><span className="rutas-paso num">{f.paso === null ? '+' : f.hasta ? `${f.paso}–${f.hasta}` : Math.floor(f.paso)}</span><span className="crece"><b>{f.nombre}</b><br /><span className="suave chica">{f.sesiones ? `${f.fase}. ${f.dias.length > 1 ? `${[...f.dias].sort().join(' o ')} días` : `${f.dias[0]} días`}, ${f.minutos} min` : ESTADO[f.estado]}{f.variante && `. ${f.variante[0]!.toUpperCase()}${f.variante.slice(1)}`}</span></span><Trazo n="delante" /></button>{ab === f.ref && <Detalle f={f} modo={b.modo} asigna={() => ponDa(f)} />}</li>)}</ul></section> })}
    {da && <Selector titulo="Asignar a" op={d.atletas.filter((x) => x.ficha.activo).map((x) => ({ id: x.id, nombre: x.ficha.nombre, detalle: `${x.ficha.nivel}, ${x.ficha.fase}` }))} elegir={(id) => ir(`/equipo/${id}/proponer?ref=${da.ref}`)} cerrar={() => ponDa(null)} />}
  </>
}
function Elige({ t, v, pon, op, todo = 'Todos' }: { t: string; v: string; pon: (v: string) => void; op: string[][]; todo?: string }) { return <label className="campo"><span>{t}</span><select value={v} onChange={(e) => pon(e.target.value)}><option value="">{todo}</option>{op.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label> }
function Detalle({ f, modo, asigna }: { f: FichaBib; modo: string; asigna: () => void }) {
  const d = useDatos(), [c, pon] = useState<Contenido | null | 'mal'>(), sirve = f.estado === 'valida' || f.estado === 'revisar'; useEffect(() => { let vivo = true; if (f.sesiones) contenidoDe(f.ref, modo).then((q) => { if (vivo) pon(q) }, () => { if (vivo) pon('mal') }); return () => { vivo = false } }, [f, modo])
  const r = c && c !== 'mal' ? desplegar(c, diasPara(Math.min(7, c.sesiones.length)), '2027-01-04', f.nombre) : null
  return <div className="pila detalle"><p className="suave">{f.paso !== null && `${paso(f)[0]!.toUpperCase()}${paso(f).slice(1)} de ${f.familia}. `}Nivel {NIVELES[f.nivel].toLowerCase()}. {ESTADO[f.estado]}{f.igual && ` de ${f.igual}`}. {f.apariciones > 0 && `Cada sesión sale ${f.apariciones} veces. `}{f.avisos.esfuerzo > 0 && `En ${f.avisos.esfuerzo} ejercicios la hoja no dice el esfuerzo. `}{f.avisos.dudas > 0 && `${f.avisos.dudas} llevan algo interpretado. `}{f.motivo}</p>
    {sirve && <div className="fila"><button type="button" className="boton principal" onClick={asigna}>Asignar a cliente</button></div>}
    {c === 'mal' ? <p>No se ha podido abrir. Comprueba la conexión.</p> : f.sesiones > 0 && !r ? <p className="suave" role="status">Abriendo</p> : r && <div className="propuesta-dias">{r.dias.map((q) => <section key={q.id}><h4>{q.nombre}</h4><ul>{q.items.map((i) => <li key={i.id}><span className="crece"><b>{d.ejercicios.get(i.ejercicioId)?.nombre ?? 'A elegir según su punto débil'}</b><br /><span className="suave chica num">{resumenItem(i)}{i.textos?.[0] && <><br />En la hoja: {i.textos[0]}</>}</span></span></li>)}</ul></section>)}</div>}</div>
}
