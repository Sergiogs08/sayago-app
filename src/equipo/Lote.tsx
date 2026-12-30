import {useState} from 'react'
import {useSujeto,useMarco} from '../ui/contexto.tsx'
import {semanasDe} from '../dominio/bloque.ts'
import type {Rutina} from '../dominio/tipos.ts'
import {ajustar} from './lote.ts'
import {Dialogo} from '../ui/piezas.tsx'
import './lote.css'

export function Lote({r,k,pon}:{r:Rutina;k:number;pon:(r:Rutina)=>void}){
 const {d}=useSujeto(),{avisar}=useMarco()
 const [ids,elegir]=useState<string[]>([]),[fin,hasta]=useState(k),[op,mover]=useState('rir-'),[abierto,abrir]=useState(false)
 const de=(dia:Rutina['dias'][number])=>dia.items.map(i=>dia.id+'/'+i.id),todos=r.dias.flatMap(de)
 const resultado=ajustar(r,ids,k,fin,op.startsWith('rir')?'rir':'reps',op.endsWith('+')?1:-1),n=resultado.cambios
 if(!todos.length)return null
 const quita=(xs:string[])=>elegir(ids.filter(s=>!xs.includes(s))),suma=(xs:string[])=>elegir([...new Set([...ids,...xs])])
 return <><button type="button" className="boton chico" style={{justifySelf:'start'}} onClick={()=>abrir(true)}>Editar varios ejercicios a la vez</button>{abierto&&<Dialogo titulo="Editar varios ejercicios" cerrar={()=>abrir(false)}><div className="pila lote">
 <div className="lote-que"><label className="campo"><span>Ajuste por serie</span><select value={op} onChange={e=>mover(e.target.value)}><option value="rir-">Bajar 1 RIR</option><option value="rir+">Subir 1 RIR</option><option value="rep+">Añadir 1 repetición</option><option value="rep-">Quitar 1 repetición</option></select></label>
 <label className="campo"><span>Desde la semana {k+1} hasta</span><select value={fin} onChange={e=>hasta(Number(e.target.value))}>{Array.from({length:semanasDe(r)-k},(_,i)=><option key={i} value={k+i}>Semana {k+i+1}</option>)}</select></label></div>
 <button type="button" className="boton chico" style={{justifySelf:'start'}} onClick={()=>elegir(ids.length===todos.length?[]:todos)}>{ids.length===todos.length?'Quitar todos':'Elegir todos'}</button>
 {r.dias.filter(dia=>dia.items.length).map(dia=>{const xs=de(dia),todo=xs.every(s=>ids.includes(s));return <section key={dia.id} role="group" aria-label={dia.nombre}><header className="fila entre"><h3>{dia.nombre}</h3><button type="button" className="enlace" onClick={()=>todo?quita(xs):suma(xs)}>{todo?'Quitar el día':'Todo el día'}</button></header>{dia.items.map(i=>{
 const id=dia.id+'/'+i.id
 return <label className="marcar" key={id}><input type="checkbox" checked={ids.includes(id)} onChange={e=>e.target.checked?suma([id]):quita([id])}/><i/><span>{d.ejercicios.get(i.ejercicioId)?.nombre??'Ejercicio'}</span></label>
 })}</section>})}
 <p className="suave chica">No se tocan las descargas, las series al máximo ni lo que se saldría de los límites. Se mantiene la diferencia entre semanas.</p>
 <footer className="lote-pie"><button className="boton principal lleno" type="button" disabled={!n} onClick={()=>{pon(resultado.rutina);elegir([]);abrir(false);avisar('Ajuste aplicado al borrador. Puedes deshacerlo.')}}>{n?`Aplicar a ${n} ${n===1?'serie':'series'}`:ids.length?'Con este ajuste no cambia nada':'Elige ejercicios'}</button></footer>
 </div></Dialogo>}</>
}
