import {macros} from '../dominio/analisis.ts'
import {useState} from 'react'
import {useSujeto} from '../ui/contexto.tsx'
import type {Comida} from '../dominio/tipos.ts'
import {combinaciones} from './despensaPlan.ts'
import {Dialogo} from '../ui/piezas.tsx'
import {num} from '../dominio/fechas.ts'
export function DespensaPlan({comidas}:{comidas:Comida[]}){
 const {d}=useSujeto(),[ab,abrir]=useState(false),[ids,elegir]=useState<string[]>([])
 const nombre=(id:string)=>d.alimentos.get(id)?.nombre??'Alimento sin identificar'
 const disponibles=[...new Set(comidas.filter(c=>!c.libre).flatMap(c=>c.items.flatMap(i=>[i,...(i.cambios??[])].map(a=>a.alimentoId))))].filter(id=>d.alimentos.has(id)).sort((a,b)=>nombre(a).localeCompare(nombre(b),'es'))
 if(!disponibles.length)return null
 return <><button type="button" className="boton lleno" onClick={()=>abrir(true)}>¿Qué puedo comer?</button>
 {ab&&<Dialogo titulo="¿Qué tienes en casa?" cerrar={()=>abrir(false)}><div className="pila">
 <p>Selecciona ingredientes para tus comidas pendientes. Solo se ofrecen cambios incluidos en tu plan. Comprueba también las cantidades.</p>
 <div className="sg-links">{disponibles.map(id=><button type="button" key={id} className={'boton chico'+(ids.includes(id)?' principal':'')} aria-pressed={ids.includes(id)} onClick={()=>elegir(ids.includes(id)?ids.filter(i=>i!==id):[...ids,id])}>{nombre(id)}</button>)}</div>
 {!!ids.length&&<><button className="enlace" onClick={()=>elegir([])}>Limpiar selección</button>
 {combinaciones(comidas,ids).map(({c,partes,faltan})=><section className="tarjeta pila junta" key={c.id}><h2>{c.nombre}</h2><b>{faltan?'Ingredientes pendientes · '+faltan:'Tienes todos los ingredientes'}</b>
 {partes.map(({id,opcion,falta,cambio})=><p key={id}>{falta?'Falta · ':cambio?'Alternativa · ':''}{nombre(opcion.alimentoId)} · {num(opcion.gramos,1)} g</p>)}
 {!faltan&&partes.some(p=>p.cambio)&&c.items.every(i=>d.alimentos.has(i.alimentoId))&&(()=>{
 const a=macros(c.items,d.alimentos),b=macros(partes.map(p=>p.opcion),d.alimentos)
 return <p>Con cambios · {num(b.kcal,0)} kcal. Diferencia · {num(b.kcal-a.kcal,1)} kcal · {num(b.p-a.p,1)} g proteína · {num(b.h-a.h,1)} g hidratos · {num(b.g-a.g,1)} g grasa.</p>
 })()}{c.nota&&<p>{c.nota}</p>}</section>)}</>}
 </div></Dialogo>}</>
}
