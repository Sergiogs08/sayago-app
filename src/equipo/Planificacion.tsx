import { agenda, delDia, esMulti } from '../dominio/deporte/agenda.ts'
import {useState} from 'react'
import {useSujeto} from '../ui/contexto.tsx'
import {Trazo} from '../ui/iconos.tsx'
import {corta,hoy,lunes,sumar,num,DIAS} from '../dominio/fechas.ts'
import {dietaDe,macrosDia,rutinaVigente} from '../dominio/analisis.ts'
import type {Dieta,Meta} from '../dominio/tipos.ts'

/** Lo que comerá cada día de una semana concreta, con la rutina que tenga entonces */
export function SemanaDieta({c}:{c:Dieta}){
 const {d,x}=useSujeto(),[k,pon]=useState(0),multi=esMulti(x),l=sumar(lunes(hoy()),7*k)
 const filas=DIAS.map((t,i)=>{
  const f=sumar(lunes(hoy()),7*k+i),dia=dietaDe(c,rutinaVigente(x,f),f,delDia(x,f))
  const hace=multi?agenda(x,f).map(q=>q.nombre).join(' y '):''
  if(!dia)return {t,m:null,n:'Sin día',hace}
  const meta=c.modo && c.modo!=='cerrada'
  const incompleto=dia.comidas.some(q=>q.libre||q.items.some(a=>!d.alimentos.has(a.alimentoId)))
  const m=meta?dia.meta:incompleto||!dia.comidas.some(q=>q.items.length)?null:macrosDia(dia,d.alimentos)
  return {t,m,n:dia.nombre,hace}
 })
 const valores=filas.flatMap(q=>q.m?[q.m]:[])
 const media=(campo:keyof Pick<Meta,'kcal'|'p'|'h'|'g'>)=>num(valores.reduce((s,m)=>s+m[campo],0)/valores.length,0)
 const max=Math.max(1,...valores.map(m=>m.kcal))
 return <section className="pila junta"><div className="fila entre"><div className="crece"><h3>{k===0?'Esta semana':`Del ${corta(l)} al ${corta(sumar(l,6))}`}</h3><p className="suave chica num">{valores.length===7?`Media de ${media('kcal')} kcal: ${media('p')} g de proteína, ${media('h')} de hidratos y ${media('g')} de grasa.`:'Hay días sin total que calcular: revisa las comidas vacías o libres.'}</p></div>
   <div className="fila">{k!==0&&<button type="button" className="enlace" onClick={()=>pon(0)}>Volver a hoy</button>}<button type="button" className="mando" aria-label="Semana anterior" onClick={()=>pon(k-1)}><Trazo n="atras"/></button><button type="button" className="mando" aria-label="Semana siguiente" onClick={()=>pon(k+1)}><Trazo n="delante"/></button></div></div>
  <ul className="dieta-semana">{filas.map(({t,m,n,hace})=><li key={t} title={n}><b className="num">{m?num(m.kcal,0):'?'}</b><i style={{height:m?Math.round(100*m.kcal/max)+'%':0}}/><span>{t.slice(0,3)}</span><span className="recorta">{m?num(m.p,0)+' g P':'Sin total'}</span>{multi&&<><small className="recorta2 suave">{hace||'Descanso'}</small><small className="recorta">{n}</small></>}</li>)}</ul></section>
}
