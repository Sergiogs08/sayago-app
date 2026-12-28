import {useState} from 'react'
import {balance} from '../dominio/balance.ts'
import {corta,num,sumar} from '../dominio/fechas.ts'
import {useSujeto} from '../ui/contexto.tsx'

const metricas=[['peso','Peso medio','kg'],['series','Series',''],['rir','RIR medio',''],['sueno','Sueño','h'],['pasos','Pasos',''],['agua','Agua','L'],['cardio','Cardio','kcal'],['estres','Estrés','/10'],['hambre','Hambre','/10'],['energia','Energía','/10'],['objetivos','Objetivos cumplidos','%']] as const
export function Tendencia({inicio}:{inicio:string}){
 const {x}=useSujeto(),[m,cambiar]=useState(0),[sel,ver]=useState(7),[n,periodo]=useState(8)
 const [clave,t,u]=metricas[m]!
 const datos=Array.from({length:n},(_,i)=>{
 const f=sumar(inicio,(i-n+1)*7),s=balance(x,f)
 return {f,v:clave==='series'&&!s.completas.length?null:s[clave]}
 })
 const vs=datos.flatMap(q=>q.v===null?[]:[q.v])
 const min=clave==='peso'&&vs.length?Math.floor(Math.min(...vs))-1:0,max=Math.max(min+1,...vs)
 const formato=(v:number|null)=>v===null?'Sin registro':num(v,clave==='peso'?2:1)+' '+u
 const actual=datos[sel]!
 return <details className="radar-mas"><summary>Evolución · {n} semanas</summary>
 <label className="campo"><span>Periodo</span><select aria-label="Periodo" value={n} onChange={e=>{periodo(+e.target.value);ver(+e.target.value-1)}}>{[4,8,12,24].map(q=><option key={q} value={q}>{q} semanas</option>)}</select></label>
 <label className="campo"><span>Indicador</span><select value={m} onChange={e=>cambiar(Number(e.target.value))}>{metricas.map((q,i)=><option value={i} key={q[0]}>{q[1]}</option>)}</select></label>
 <p aria-live="polite"><b>{corta(actual.f)} · {formato(actual.v)}</b></p>
 <div className="curva8" style={{gridTemplateColumns:"repeat("+n+",minmax(32px,1fr))",overflowX:"auto",padding:2}}>{datos.map(({v,f},i)=><button type="button" key={f} aria-label={'Semana '+(i+1)+' · '+corta(f)+' · '+t+' '+formato(v)} aria-pressed={i===sel} onClick={()=>ver(i)}><span style={{height:v===null?0:Math.max(3,110*(v-min)/(max-min))}}/>{v===null?'–':i+1}</button>)}</div>
 <div className="fila entre suave chica"><span>{corta(datos[0]!.f)}</span><span>{corta(inicio)}</span></div>
 <p className="suave chica">Pulsa cada barra para ver el dato. Escala desde {min} {u}. El guion indica que faltan registros.</p>
 </details>
}
