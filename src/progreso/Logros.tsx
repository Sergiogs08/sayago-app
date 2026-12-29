import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'wouter'
import { arena } from '../arena/estado.ts'
import { textoSerie } from '../dominio/analisis.ts'
import { hoy, num } from '../dominio/fechas.ts'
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

export function Anuario({ss,c,base}:Pick<ReturnType<typeof useCarrera>,'ss'|'c'>&{base:string}){
 const anos=[...new Set(ss.map(s=>s.fecha.slice(0,4)))].sort().reverse()
 const [elegido,elegir]=useState(''),ano=anos.includes(elegido)?elegido:anos[0]!
 const [mes,abrir]=useState('')
 const meses=Array.from({length:12},(_,i)=>{
  const clave=ano+'-'+String(i+1).padStart(2,'0')
  const sesiones=ss.filter(s=>s.fecha.startsWith(clave))
  return {clave,sesiones,nombre:new Date(+ano,i,1).toLocaleString('es',{month:'short'})}
 })
 const max=Math.max(1,...meses.map(m=>m.sesiones.length))
 const actual=meses.find(m=>m.clave===mes)
 return <details className="tarjeta"><summary>Mi año en sesiones · {ano}</summary>
  <div className="pila"><label className="campo"><span>Año</span><select value={ano} onChange={e=>{elegir(e.target.value);abrir('')}}>{anos.map(a=><option key={a}>{a}</option>)}</select></label>
   <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:4}}>
   {meses.map(({clave,nombre,sesiones})=><button key={clave} disabled={!sesiones.length} aria-pressed={mes===clave} onClick={()=>abrir(clave)}
    style={{padding:'6px 0',borderRadius:9,outline:mes===clave?'2px solid currentColor':undefined}}>
    {sesiones.length}<span style={{display:'block',margin:'4px auto',width:10,height:Math.round(48*sesiones.length/max),background:'#deac56'}}/>{nombre}
   </button>)}</div>
   {actual?<><b>{actual.nombre} · {actual.sesiones.length} sesiones</b>
    {c.trofeos.filter(t=>t.fecha?.startsWith(mes)).map(t=><p key={t.id}>★ {t.nombre}</p>)}
    {actual.sesiones.map(s=><Link className="fila-boton" href={base+'/progreso/historial?sesion='+encodeURIComponent(s.id)} key={s.id}>{s.traida?'Importada · semana de ':''}{s.fecha} · {s.filas.length} series →</Link>)}</>:<p className="suave chica">Elige un mes para consultar las sesiones y las medallas.</p>}
  </div>
 </details>
}
