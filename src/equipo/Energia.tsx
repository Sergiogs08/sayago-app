import {useState} from 'react'
import {useSujeto} from '../ui/contexto.tsx'
import {aplicaAjuste} from '../dominio/copiloto.ts'
import {macrosDia} from '../dominio/analisis.ts'
import type {Dieta,TipoDia} from '../dominio/tipos.ts'
import {num} from '../dominio/fechas.ts'
import {Dialogo} from '../ui/piezas.tsx'
export function Energia({c,dia,pon}:{c:Dieta;dia:TipoDia;pon:(c:Dieta)=>void}){
 const {d}=useSujeto(),[delta,cambiar]=useState(-150),[comida,seleccionar]=useState(''),[abierto,abrir]=useState(false)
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
 const otros=(i.cambios??[]).map((o,n)=>`${d.alimentos.get(o.alimentoId)?.nombre.toLowerCase()} de ${num(antes.cambios![n]!.gramos)} a ${num(o.gramos)} g`)
 return [{t:m.nombre+', '+d.alimentos.get(i.alimentoId)?.nombre+', '+'de '+num(antes.gramos)+' a '+num(i.gramos)+' g',otros:otros.join('; '),invalido:i.gramos>3000||!Number.isFinite(i.gramos)}]
 }))
 return <><button type="button" className="boton chico" style={{justifySelf:'start'}} onClick={()=>abrir(true)}>Subir o bajar kcal de este día</button>{abierto&&<Dialogo titulo={`Kcal de ${dia.nombre}`} cerrar={()=>abrir(false)}><div className="pila">
 {!flexible&&<label className="campo"><span>Dónde</span><select value={foco} onChange={e=>seleccionar(e.target.value)}><option value="">Todas las comidas</option>{dia.comidas.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}</select></label>}
 <label className="campo"><span>Cuánto cambia, en kcal</span><select value={delta} onChange={e=>cambiar(Number(e.target.value))}>{[-250,-200,-150,-100,-50,50,100,150,200,250].map(n=><option key={n} value={n}>{n>0?'Subir '+n:'Bajar '+-n}</option>)}</select></label>
 <p className="suave chica">{flexible?'Se ajusta el objetivo de hidratos. Las comidas y la proteína objetivo se mantienen.':'Estimación sobre los alimentos pautados. Se ajustan las raciones de hidratos. Comprueba los demás macros.'}</p>
 {b&&<ul className="lista">{([['kcal','Energía'],['p','Proteína'],['h','Hidratos'],['g','Grasa']] as const).map(([k,t])=><li className="fila entre" key={k}><b>{t}</b><span className="num"><span className="suave">{num(a[k],0)}, pasa a </span><b>{num(b[k],0)} {k==='kcal'?'kcal':'g'}</b></span></li>)}</ul>}
 {cambios.map((q,j)=><p key={j}>{q.t}{q.otros&&<><br/><span className="suave chica">O bien, {q.otros}</span></>}</p>)}
 {cambios.some(q=>q.invalido)?<p>Alguna cantidad se sale de rango. Cámbiala a mano en su comida.</p>:!flexible&&dia.comidas.some(q=>q.libre)?<p>Este día tiene una comida libre y no se puede repartir solo. Ajusta las raciones a mano.</p>:!b||b.kcal<500||b.kcal>10000||b.h>1500||(b.kcal-a.kcal)*delta<=0?<p>Sin ajuste aplicable dentro de los límites.</p>:<button className="boton principal lleno" type="button" onClick={()=>{pon({...c,dias:c.dias.map(q=>q.id===dia.id?nuevo:q)});abrir(false)}}>Aplicar al borrador, {b.kcal<a.kcal?'baja':'sube'} {num(Math.abs(b.kcal-a.kcal),0)} kcal</button>}
 </div></Dialogo>}</>
}
