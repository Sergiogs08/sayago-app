import {useMemo,useState} from 'react'
import {textoSerie,type Expediente} from '../dominio/analisis.ts'
import type {Ejercicio,Serie} from '../dominio/tipos.ts'
import {corta,hoy} from '../dominio/fechas.ts'
import {useSujeto} from '../ui/contexto.tsx'
import {cerradas,carrera,historial} from './motor.ts'
import {referencia,resultado} from './criterios.ts'

type Sesion=Expediente['sesiones'][number]
export function EnSesion({sesion,ej,kg,hechas}:{sesion:Sesion;ej:Ejercicio;kg:number|null;hechas:Serie[]}){
  const {x}=useSujeto()
  const [personal,cambiar]=useState(false)
  const ss=useMemo(()=>cerradas(x.sesiones.filter(s=>s.id!==sesion.id &&
    (s.fecha<sesion.fecha || (s.fecha===sesion.fecha && s.inicio<sesion.inicio))),sesion.fecha),[x.sesiones,sesion.id,sesion.fecha,sesion.inicio])
  const carga=kg??0
  const ref=kg===null && ej.equipo!=="peso corporal" ? undefined : referencia(ss,ej.id,carga,personal)
  const ultima=hechas.findLast(q=>q.ejercicioId===ej.id && q.kg===carga && !q.borrada)
  return <details className="sg-en-vivo">
    <summary>Ghost · {ref ? textoSerie(ref.serie,ej) : 'Buscar referencia'}</summary>
    <div className="pila junta">
      <select aria-label="Comparar durante el entreno" value={Number(personal)} onChange={ev=>cambiar(ev.target.value==='1')}>
        <option value="0">Última sesión</option>
        <option value="1">Mejor serie histórica</option>
      </select>
      {ref ? <><p>{corta(ref.fecha)} · {textoSerie(ref.serie,ej)} · RIR {ref.serie.rir??'sin registrar'}</p>
        {ultima && <p role="status">Última a esa carga · {textoSerie(ultima,ej)} · {resultado(ref.serie,ultima).titulo}</p>}
      </> : <p>Sin una serie a esta carga en la referencia elegida.</p>}
      <p className="suave">Respeta la pauta de hoy, especialmente durante una descarga.</p>
    </div>
  </details>
}

export function balance(x:Expediente,s:Sesion,fecha=hoy()){
  if(s.fin || s.fecha>fecha) return null
  const previas=x.sesiones.filter(f=>f.id!==s.id)
  const antes=cerradas(previas,fecha), despues=cerradas([...previas,{...s,fin:1}],fecha)
  if(antes.length===despues.length) return null
  const a=carrera(antes,fecha,x.pausas),b=carrera(despues,fecha,x.pausas)
  const trofeos=b.hitos.filter(([,v,m],i)=>v>=m && a.hitos[i][1]<m).map(([nombre])=>nombre)
  return {xp:b.xp-a.xp, nivel:b.nivel>a.nivel?b.nivel:null,trofeos,racha:b.racha}
}

export function AlCerrar({sesion}:{sesion:Sesion}){
  const {x,d}=useSujeto()
  const b=balance(x,sesion)
  if(!b) return null
  const ss=cerradas(x.sesiones.filter(f=>f.id!==sesion.id).concat({...sesion,fin:1}),hoy())
  const actual=ss.find(f=>f.id===sesion.id)
  if(!actual) return null
  const mejoras=[...new Set(actual.filas.map(q=>q.ejercicioId))].flatMap(id=>{
    const e=d.ejercicios.get(id)
    if(!e) return []
    const filas=historial(ss,e,x).filas
    const f=filas.find(q=>q.id===sesion.id)
    return f?.marca ? [e.nombre+' · '+textoSerie(f.premiada,e)] : []
  })
  return <section className="sg-cierre">
    <h2>Al guardar · +{b.xp} XP</h2>
    <p>{b.racha} sem. de racha{b.nivel?' · Nivel '+b.nivel:''}</p>
    {b.trofeos.map(t=><b className="oro" key={t}>Trofeo · {t}</b>)}
    {mejoras.map(t=><p key={t}>Récord · {t}</p>)}
  </section>
}
