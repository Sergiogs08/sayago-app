import {useState} from 'react'
import {Link} from 'wouter'
import {useDatos} from '../datos/almacen.ts'
import {useSujeto} from '../ui/contexto.tsx'
import {corta,hoy,lunes,sumar,num,DIAS} from '../dominio/fechas.ts'
import {dietaDe,macrosDia,rutinaVigente} from '../dominio/analisis.ts'
import type {Dieta,Rutina,Meta} from '../dominio/tipos.ts'
import {agenda,mapa} from './planificacion.ts'

function Semana({k,pon}:{k:number;pon:(n:number)=>void}){
 const l=sumar(lunes(hoy()),k*7)
 return <div className="fila entre"><button type="button" className="boton" aria-label="Semana anterior" onClick={()=>pon(k-1)}>←</button><button type="button" className="enlace" title="Volver a esta semana" onClick={()=>pon(0)}>{corta(l)} – {corta(sumar(l,6))}</button><button type="button" className="boton" aria-label="Semana siguiente" onClick={()=>pon(k+1)}>→</button></div>
}
export function Agenda(){
 const d=useDatos(),[k,pon]=useState(0),lista=agenda(d.atletas,hoy(),k)
 return <details className="radar-mas tarjeta"><summary>Agenda semanal · {lista.length}</summary>
 <Semana k={k} pon={pon}/>
 {!lista.length&&<p>Sin revisiones ni cambios previstos.</p>}
 <ul className="lista">{lista.map((e,i)=><li key={e.url+e.titulo+i}><Link className="fila-boton" href={e.url}><span className="crece"><b>{e.nombre}</b><br/>{e.titulo}</span><span>{corta(e.fecha)}</span></Link></li>)}</ul></details>
}
export function BloqueCompleto({r,pon}:{r:Rutina;pon:(k:number)=>void}){
 const filas=mapa(r)
 return <details className="radar-mas tarjeta"><summary>Bloque completo · {filas.length} sem.</summary>
 <p className="suave chica">Pulsa una semana para editarla. El rango de RIR excluye las series al máximo.</p>
 {filas.map(f=><button type="button" className="fila-boton lleno" key={f.k} onClick={()=>pon(f.k)}><span className="crece"><b>Semana {f.k+1}{f.descarga?' · Descarga':''}</b><br/>{f.dias} días · {f.total} series · RIR {f.rango}<meter className="medidor-plan" min={0} max={Math.max(1,...filas.map(v=>v.total))} value={f.total} aria-label="Series"/></span>→</button>)}</details>
}
export function SemanaDieta({c}:{c:Dieta}){
 const {d,x}=useSujeto(),[k,pon]=useState(0)
 const filas=DIAS.map((t,i)=>{
  const f=sumar(lunes(hoy()),7*k+i),dia=dietaDe(c,rutinaVigente(x,f),f)
  if(!dia)return {t,m:null,n:'Sin día'}
  const meta=c.modo && c.modo!=='cerrada'
  const incompleto=dia.comidas.some(q=>q.libre||q.items.some(a=>!d.alimentos.has(a.alimentoId)))
  const m=meta?dia.meta:incompleto||!dia.comidas.some(q=>q.items.length)?null:macrosDia(dia,d.alimentos)
  return {t,m,n:dia.nombre}
 })
 const valores=filas.flatMap(q=>q.m?[q.m]:[])
 const media=(campo:keyof Pick<Meta,'kcal'|'p'|'h'|'g'>)=>num(valores.reduce((s,m)=>s+m[campo],0)/valores.length,0)
 return <details className="radar-mas tarjeta"><summary>Previsión nutricional · 7 días</summary>
 <Semana k={k} pon={pon}/>
 <p className="suave chica">Según la rutina aprobada. En flexible e híbrida se usan los objetivos. P, H y G en gramos.</p>
 {valores.length===7?<p><b>Media diaria · {media('kcal')} kcal</b><br/>P {media('p')} · H {media('h')} · G {media('g')}</p>:<p>Semana incompleta. Revisa los días sin total.</p>}
 <ul className="lista">{filas.map(({t,m,n})=><li key={t} style={{padding:'10px 0'}}><b>{t} · {n}</b><br/>{m?num(m.kcal,0)+' kcal · P '+num(m.p,0)+' · H '+num(m.h,0)+' · G '+num(m.g,0):'Sin total calculable'}</li>)}</ul></details>
}
