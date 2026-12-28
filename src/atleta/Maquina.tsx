import {useEffect,useState} from 'react'
import {useSujeto,useMarco} from '../ui/contexto.tsx'
import {Dialogo} from '../ui/piezas.tsx'
import {series,textoSerie} from '../dominio/analisis.ts'
import {corta} from '../dominio/fechas.ts'
import type {Ejercicio} from '../dominio/tipos.ts'
type Config={lugar:string;asiento:string;agarre:string;nota:string;foto?:Blob}
const vacio:Config={lugar:'',asiento:'',agarre:'',nota:''}
async function recortar(f:File){
 const img=await createImageBitmap(f),c=document.createElement('canvas'),esc=Math.min(1,1080/Math.max(img.width,img.height))
 try{
  c.width=Math.max(1,Math.round(img.width*esc));c.height=Math.max(1,Math.round(img.height*esc))
  const g=c.getContext('2d');if(!g)throw Error()
  g.drawImage(img,0,0,c.width,c.height)
  return await new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/jpeg',.82))
 }finally{img.close()}
}
export function Maquina({ej,sesion}:{ej:Ejercicio;sesion:string}){
 const {d,x}=useSujeto(),{avisar}=useMarco()
 const [guardado,fijar]=useState<Config>(),[v,editar]=useState(vacio),[modal,abrir]=useState(''),[url,ver]=useState(''),[ocupado,bloquear]=useState(false),[error,fallo]=useState('')
 useEffect(()=>{let vivo=true;void d.maquina(ej.id).then(q=>{if(vivo)fijar(q??vacio)}).catch(()=>{if(vivo)fallo('No se pudo leer la configuración.')});return()=>{vivo=false}},[ej.id,d])
 useEffect(()=>{const u=v.foto&&modal==='maquina'?URL.createObjectURL(v.foto):'';ver(u);return()=>{if(u)URL.revokeObjectURL(u)}},[v.foto,modal])
 const anteriores=x.sesiones.filter(s=>s.id!==sesion&&s.fin&&series(s).some(a=>a.ejercicioId===ej.id)).reverse()
 async function guardar(q:Config|null){
  bloquear(true)
  try{await d.maquina(ej.id,q);fijar(q??vacio);abrir('');avisar(q?'Configuración guardada en este dispositivo.':'Configuración eliminada.')}
  catch{fallo('No se pudo guardar. Comprueba el espacio disponible.')}finally{bloquear(false)}
 }
 return <section className="pila junta">
 <div className="fila"><button className="boton crece" disabled={!guardado} onClick={()=>{editar(guardado??vacio);fallo('');abrir('maquina')}}>Mi máquina</button><button className="boton crece" onClick={()=>abrir('historial')}>Historial · {anteriores.length}</button></div>
 {guardado&&<p className="suave chica" style={{overflowWrap:'anywhere'}}>{[guardado.lugar,guardado.asiento,guardado.agarre,guardado.nota].filter(Boolean).join(' · ')}</p>}
 {!modal&&error&&<p role="alert">{error}</p>}
 {modal==='maquina'&&<Dialogo titulo={ej.nombre} cerrar={()=>abrir('')}><div className="pila sg-maquina">
 <p className="suave chica">Solo en este dispositivo y para tu cuenta. Se perderá si borras los datos de la app.</p>
 {([['lugar','Gimnasio y máquina'],['asiento','Asiento y respaldo'],['agarre','Agarre y posición'],['nota','Recordatorio personal']] as const).map(([k,t])=><label key={k} className="campo"><span>{t}</span><input value={v[k]} maxLength={140} onChange={e=>editar({...v,[k]:e.target.value})}/></label>)}
 {url&&<><img src={url} alt="Configuración de la máquina" style={{maxHeight:230,maxWidth:'100%'}}/><button className="enlace" onClick={()=>editar({...v,foto:undefined})}>Quitar foto</button></>}
 <label className="campo"><span>Foto de la máquina sin personas</span><input type="file" accept="image/*" disabled={ocupado} onChange={async e=>{const f=e.target.files?.[0];if(!f)return;bloquear(true);fallo('');try{const foto=await recortar(f);editar(a=>({...a,foto}))}catch{fallo('No se pudo abrir la foto. Prueba con JPEG.')}finally{bloquear(false)}}}/></label>
 {error&&<p role="alert">{error}</p>}
 <button className="boton principal" disabled={ocupado} onClick={()=>void guardar(v)}>Guardar configuración</button>
 {guardado!==vacio&&<button className="enlace" disabled={ocupado} onClick={()=>abrir('borrar')}>Eliminar configuración</button>}
 </div></Dialogo>}
 {modal==='borrar'&&<Dialogo titulo="¿Eliminar los ajustes y la foto?" cerrar={()=>abrir('maquina')}><button className="boton peligro" disabled={ocupado} onClick={()=>void guardar(null)}>Eliminar de este dispositivo</button></Dialogo>}
 {modal==='historial'&&<Dialogo titulo={ej.nombre} cerrar={()=>abrir('')}><div className="pila sg-maquina">
 {!anteriores.length&&<p>Tu primera sesión terminada aparecerá aquí.</p>}
 {anteriores.map(s=><section className="tarjeta" key={s.id}><h2>{corta(s.fecha)} · {s.fecha.slice(0,4)}</h2>{series(s).filter(a=>a.ejercicioId===ej.id).map(a=><p key={a.id}>{textoSerie(a,ej)} · RIR {a.rir??'—'}</p>)}</section>)}
 </div></Dialogo>}
 </section>
}
