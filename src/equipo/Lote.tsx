import {useState} from 'react'
import {useSujeto,useMarco} from '../ui/contexto.tsx'
import {semanasDe} from '../dominio/bloque.ts'
import type {Rutina} from '../dominio/tipos.ts'
import {ajustar} from './lote.ts'
import {Dialogo} from '../ui/piezas.tsx'

export function Lote({r,k,pon}:{r:Rutina;k:number;pon:(r:Rutina)=>void}){
 const {d}=useSujeto(),{avisar}=useMarco()
 const [ids,elegir]=useState<string[]>([]),[fin,hasta]=useState(k),[op,mover]=useState('rir-'),[abierto,abrir]=useState(false)
 const todos=r.dias.flatMap(dia=>dia.items.map(i=>dia.id+'/'+i.id))
 const resultado=ajustar(r,ids,k,fin,op.startsWith('rir')?'rir':'reps',op.endsWith('+')?1:-1)
 if(!todos.length)return null
 return <><button type="button" className="boton chico" style={{justifySelf:'start'}} onClick={()=>abrir(true)}>Editar varios ejercicios a la vez</button>{abierto&&<Dialogo titulo="Editar varios ejercicios" cerrar={()=>abrir(false)}><div className="pila">
 <label className="campo"><span>Desde la semana {k+1} hasta</span><select value={fin} onChange={e=>hasta(Number(e.target.value))}>{Array.from({length:semanasDe(r)-k},(_,i)=><option key={i} value={k+i}>Semana {k+i+1}</option>)}</select></label>
 <label className="campo"><span>Ajuste por serie</span><select value={op} onChange={e=>mover(e.target.value)}><option value="rir-">Bajar 1 RIR</option><option value="rir+">Subir 1 RIR</option><option value="rep+">Añadir 1 repetición</option><option value="rep-">Quitar 1 repetición</option></select></label>
 <button type="button" className="boton" onClick={()=>elegir(ids.length===todos.length?[]:todos)}>{ids.length===todos.length?'Quitar selección':'Seleccionar todos'}</button>
 {r.dias.map(dia=><div key={dia.id}><h3>{dia.nombre}</h3>{dia.items.map(i=>{
 const id=dia.id+'/'+i.id
 return <label className="fila" style={{minHeight:46}} key={id}><input type="checkbox" checked={ids.includes(id)} onChange={e=>elegir(e.target.checked?[...ids,id]:ids.filter(s=>s!==id))}/>{d.ejercicios.get(i.ejercicioId)?.nombre??'Ejercicio'}</label>
 })}</div>)}
 <p className="suave chica">Se respetan descargas, series al máximo y rangos que superarían los límites. Se mantiene la diferencia entre semanas.</p>
 <button className="boton principal" type="button" disabled={!resultado.cambios} onClick={()=>{pon(resultado.rutina);elegir([]);abrir(false);avisar('Ajuste aplicado al borrador. Puedes deshacerlo.')}}>Aplicar a {resultado.cambios} {resultado.cambios===1?'serie':'series'}</button>
 </div></Dialogo>}</>
}
