import {useState} from 'react'
import {useSujeto} from '../ui/contexto.tsx'
import {aplicaAjuste} from '../dominio/copiloto.ts'
import {macrosDia} from '../dominio/analisis.ts'
import type {Dieta,TipoDia} from '../dominio/tipos.ts'
import {num} from '../dominio/fechas.ts'
export function Energia({c,dia,pon}:{c:Dieta;dia:TipoDia;pon:(c:Dieta)=>void}){
 const {d}=useSujeto(),[delta,cambiar]=useState(-150),[comida,seleccionar]=useState('')
 const flexible=c.modo && c.modo!=='cerrada'
 const mostrar=(q:TipoDia)=>flexible?q.meta:macrosDia(q,d.alimentos)
 const a=mostrar(dia)
 if(!a)return null
 const foco=!flexible&&dia.comidas.some(m=>m.id===comida)?comida:''
 const parcial=aplicaAjuste({...c,dias:[{...dia,comidas:dia.comidas.filter(m=>!foco||m.id===foco)}]},delta,d.alimentos).dieta.dias[0]!
 const nuevo=foco?{...dia,comidas:dia.comidas.map(m=>m.id===foco?parcial.comidas[0]!:m)}:parcial
 const b=mostrar(nuevo)
 const cambios=nuevo.comidas.flatMap((m,j)=>m.items.flatMap((i,k)=>{
 const antes=dia.comidas[j]!.items[k]!
 if(i.gramos===antes.gramos)return []
 return [{t:m.nombre+' · '+d.alimentos.get(i.alimentoId)?.nombre+' · '+num(antes.gramos)+' → '+num(i.gramos)+' g',invalido:i.gramos>3000||!!i.cambios?.length||!Number.isFinite(i.gramos)}]
 }))
 return <details className="radar-mas tarjeta"><summary>Ajustar energía · {dia.nombre}</summary>
 <div className="pila">
 {!flexible&&<label className="campo"><span>Solo modificar</span><select value={foco} onChange={e=>seleccionar(e.target.value)}><option value="">Todas las comidas</option>{dia.comidas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}</select></label>}
 <label className="campo"><span>Cambio solicitado en kcal</span><select value={delta} onChange={e=>cambiar(Number(e.target.value))}>{[-250,-200,-150,-100,-50,50,100,150,200,250].map(n=><option key={n} value={n}>{n>0?'+':''}{n}</option>)}</select></label>
 <p className="suave chica">{flexible?'Se ajusta el objetivo de hidratos. Las comidas y la proteína objetivo se mantienen.':'Estimación sobre los alimentos pautados. Se ajustan las raciones de hidratos. Comprueba los demás macros.'}</p>
 {b&&<ul className="lista">{([['kcal','Energía'],['p','Proteína'],['h','Hidratos'],['g','Grasa']] as const).map(([k,t])=><li className="fila entre" key={k}><b>{t}</b><span>{num(a[k])} → {num(b[k])} {k==='kcal'?'kcal':'g'}</span></li>)}</ul>}
 {cambios.map((q,j)=><p key={j}>{q.t}</p>)}
 {cambios.some(q=>q.invalido)||(!flexible&&dia.comidas.some(q=>q.libre))?<p>Revisa manualmente los intercambios, comidas libres o cantidades fuera de rango.</p>:!b||b.kcal<500||b.kcal>10000||b.h>1500||(b.kcal-a.kcal)*delta<=0?<p>Sin ajuste aplicable dentro de los límites.</p>:<button className="boton lleno" type="button" onClick={()=>pon({...c,dias:c.dias.map(q=>q.id===dia.id?nuevo:q)})}>Aplicar al borrador · {num(b.kcal-a.kcal)} kcal</button>}
 </div></details>
}
