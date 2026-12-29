import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { arena } from '../arena/estado.ts'
import { textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, num } from '../dominio/fechas.ts'
import { useSujeto } from '../ui/contexto.tsx'
import { Barra } from '../ui/piezas.tsx'
import { carrera } from './calculo.ts'
import { CoachDna } from './Criterio.tsx'
import { EligeBaremo, Emblema } from './Ejercicio.tsx'
import { METAL_NIVEL } from './metal.ts'
import { PATRONES, perfil } from './rangos.ts'
import { useSexo } from './sexo.ts'
import { Temporada } from './Temporada.tsx'
const Taller = lazy(() => import('../arena/ui/Taller.tsx').then((m) => ({ default: m.Taller })))
import './progreso.css'

/** Días, rachas y trofeos de siempre, con el nivel y los puntos de Arena: en toda la app se ve el mismo */
export function useCarrera() { const { d, x } = useSujeto(), ref = hoy(), a = arena(x, d.ejercicios, ref); return { a, ss: a.ss, c: useMemo(() => ({ ...carrera(a.ss, ref, x.pausas), xp: a.xp, nivel: a.nivel, en: a.en }), [a, ref, x.pausas]) } }
export function CabeceraLogros() {
  const { c } = useCarrera()
  return <div className="cabecera-logros"><Emblema i={'n' + METAL_NIVEL(c.nivel)} clase="grande-e" grande /><div><h1>Nivel {c.nivel}</h1><p className="suave">{c.dias ? `${num(c.xp, 0)} puntos` : 'Empieza a contar con el primer entreno'}</p><Barra pct={c.en / 10} /></div></div>
}
/** La Arena de un atleta vista por su preparador: lo que puede reconocerle, su forma de programar y la referencia técnica */
export function Logros() {
  const { d, x, base } = useSujeto(), { ss, c } = useCarrera(), s = useSexo(x), p = useMemo(() => perfil(x, d.ejercicios, s), [x, d.ejercicios, s])
  return <>
    <Suspense fallback={<p className="suave">Abriendo Arena</p>}><Taller /></Suspense>
    <Temporada ss={ss} />
    {ss.length > 0 && <Anuario key={x.id} ss={ss} c={c} base={base} />}
    <CoachDna />
    {ss.length > 0 && <details className="pliega"><summary><h2>Referencia técnica</h2></summary><div className="pila" style={{ paddingTop: 12 }}><p className="suave chica">Su mejor ejercicio de cada patrón frente a un baremo de fuerza publicado. Es para orientar tu programación: el atleta no lo ve y no se compara con nadie.</p>
      {!s ? <EligeBaremo /> : p.por.length ? <ul className="patrones">{p.por.map(({ patron, e, r }) => <li key={patron}><Link href={`${base}/progreso/${e.id}`} className="fila-boton"><Emblema i={r.i} /><span className="crece"><span className="suave chica">{PATRONES[patron]}</span><b>{r.nombre}</b><span className="chica num">{e.nombre}, {textoSerie(r.serie, e)}</span><Barra pct={r.k * 100} /></span></Link></li>)}</ul> : <p className="suave">Todavía no hay ninguna serie en ejercicios con baremo: barra, mancuernas, dominadas o fondos.</p>}</div></details>}
  </>
}

/** El año en doce columnas: tocar un mes abre sus sesiones y sus trofeos */
export function Anuario({ss,c,base}:Pick<ReturnType<typeof useCarrera>,'ss'|'c'>&{base:string}){
 const anos=[...new Set(ss.map(s=>s.fecha.slice(0,4)))].sort().reverse()
 const [elegido,elegir]=useState(''),ano=anos.includes(elegido)?elegido:anos[0]!
 const [mes,abrir]=useState('')
 const meses=Array.from({length:12},(_,i)=>{
  const clave=ano+'-'+String(i+1).padStart(2,'0')
  const sesiones=ss.filter(s=>s.fecha.startsWith(clave))
  return {clave,sesiones,nombre:new Date(+ano,i,1).toLocaleString('es',{month:'long'})}
 })
 const max = Math.max(1, ...meses.map((m) => m.sesiones.length)), actual = meses.find((m) => m.clave === mes), total = meses.reduce((n, m) => n + m.sesiones.length, 0)
  return <section className="pila"><div className="fila entre"><h2>{num(total, 0)} {total === 1 ? 'sesión' : 'sesiones'} en {ano}</h2>{anos.length > 1 && <label className="elige"><span className="oculto">Año</span><select value={ano} onChange={(e) => { elegir(e.target.value); abrir('') }}>{anos.map((a) => <option key={a}>{a}</option>)}</select></label>}</div>
    <div className="meses">{meses.map(({ clave, nombre, sesiones: q }) => <button key={clave} type="button" disabled={!q.length} aria-pressed={mes === clave} aria-label={`${nombre}, ${q.length} ${q.length === 1 ? 'sesión' : 'sesiones'}`} onClick={() => abrir(mes === clave ? '' : clave)}><b className="num">{q.length || ''}</b><i style={{ height: `${Math.round((100 * q.length) / max)}%` }} /><span aria-hidden>{nombre.slice(0, 1).toUpperCase()}</span></button>)}</div>
    {actual ? <div className="pila junta"><h3>{actual.nombre.replace(/^./, (l) => l.toUpperCase())}</h3>{c.trofeos.filter((t) => t.fecha?.startsWith(mes)).map((t) => <p key={t.id} className="suave">Medalla: {t.nombre}</p>)}
      <ul className="lista">{actual.sesiones.map((s) => <li key={s.id}><Link className="fila-boton" href={base + '/progreso/historial?sesion=' + encodeURIComponent(s.id)}><span className="crece">{s.traida ? 'Importada, semana del ' : ''}{corta(s.fecha)}</span><span className="suave num">{s.filas.length} series</span></Link></li>)}</ul></div> : <p className="suave chica">Toca un mes para ver sus sesiones.</p>}
  </section>
}
