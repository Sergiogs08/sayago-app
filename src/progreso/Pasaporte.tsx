import { isoEn } from '../ui/Cartel.tsx'
import {useEffect,useRef,useState} from 'react'
import {Dialogo} from '../ui/piezas.tsx'
import type {Carrera} from './calculo.ts'

export function Pasaporte({c,cerrar}:{c:Carrera;cerrar:()=>void}){
 const [alias,setAlias]=useState(''),[detalle,setDetalle]=useState(false),[error,setError]=useState('')
 const [png,preparar]=useState<{descripcion:string,archivo:File}|null>(null)
 const listo=png?.descripcion===descripcionActual()
 function descripcionActual(){return JSON.stringify([alias,detalle,c.nivel,c.dias,c.trofeos.filter(t=>t.fecha).length,c.mejorRacha,c.xp])}
 const lienzo=useRef<HTMLCanvasElement>(null)
 const nombre=alias.trim()||'Atleta SAYAGO'
 const datos=[[String(c.nivel),'Nivel'],[String(c.dias),'Días entrenados'],[String(c.trofeos.filter(t=>t.fecha).length),'Trofeos']]
 const descripcion=[nombre,...datos.map(d=>d.join(' ')),...(detalle?[c.mejorRacha+' semanas seguidas, '+c.xp+' puntos']:[])].join(', ')
 useEffect(()=>{
  const g=lienzo.current?.getContext('2d')
  if(!g)return
  // la misma cara que los carteles de entreno: grafito, hueso y un solo golpe de naranja
  const letra=(peso:number,px:number,estrecha=true)=>{g.font=`${peso} ${px}px "Archivo Variable", sans-serif`;(g as {fontStretch?:string}).fontStretch=estrecha?'condensed':'normal'}
  let activo=true
  const pinta=()=>{
  if(!activo)return
  const fondo=g.createRadialGradient(760,420,0,760,420,1000);fondo.addColorStop(0,'#2b323a');fondo.addColorStop(1,'#090a0c')
  g.fillStyle=fondo;g.fillRect(0,0,1080,1350);g.textAlign='left';g.textBaseline='alphabetic'
  g.fillStyle='#f5f3ee';letra(800,44,false);isoEn(g,80,86,54);g.fillText('SAYAGO',152,130)
  g.fillStyle='#ff641f';letra(700,560);g.fillText(String(c.nivel),66,700,940)
  g.fillStyle='#a9afb6';letra(600,40,false);g.fillText('Nivel',80,250)
  g.fillStyle='#f5f3ee';letra(700,104);g.fillText(nombre,80,880,920)
  g.fillStyle='#3a4149';g.fillRect(80,940,920,3)
  datos.slice(1).concat(detalle?[[String(c.mejorRacha),'Semanas seguidas'],[String(c.xp),'Puntos']]:[]).forEach(([n,l],i)=>{const x=80+(i%2)*470,y=1070+Math.floor(i/2)*150;g.fillStyle='#f5f3ee';letra(700,96);g.fillText(n!,x,y);const w=g.measureText(n!).width;g.fillStyle='#a9afb6';letra(500,32,false);g.fillText(l!,x+w+18,y)})
  g.canvas.toBlob(blob=>{
   if(!activo)return
   if(blob)preparar({descripcion:descripcionActual(),archivo:new File([blob],'SAYAGO-Arena.png',{type:'image/png'})})
   else setError('No se pudo generar la imagen.')
  })
  }
  // sin esperar a la letra, el lienzo sale con otra
  void document.fonts.load('700 100px "Archivo Variable"').then(pinta,pinta)
  return ()=>{activo=false}
 },[descripcion,alias,detalle,c.mejorRacha,c.xp])
 async function guardar(compartir:boolean){
  if(!png||!listo)return
  setError('')
  try{
   const archivo=png.archivo
   if(compartir){
    if(!navigator.canShare?.({files:[archivo]}))return setError('Descarga la imagen y compártela desde tus archivos.')
    await navigator.share({files:[archivo]})
   }else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(archivo);a.download=archivo.name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }
  }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError('No se pudo exportar. Vuelve a intentarlo.')}
 }
 return <Dialogo titulo="Tu pasaporte deportivo" cerrar={cerrar}><div className="pila">
   <p className="suave chica">Solo se exporta la imagen que ves aquí. Tu perfil sigue siendo privado.</p>
   <label className="campo"><span>Nombre en la imagen</span><input maxLength={24} autoComplete="off" value={alias} placeholder="Atleta SAYAGO" onChange={e=>setAlias(e.target.value)}/></label>
   <label className="marcar" style={{alignItems:'center'}}><input type="checkbox" checked={detalle} onChange={e=>setDetalle(e.target.checked)}/><i/><span>Incluir racha y puntos</span></label>
   <canvas ref={lienzo} width={1080} height={1350} role="img" aria-label={descripcion} style={{width:'100%',maxWidth:360,height:'auto',margin:'auto',borderRadius:16}}/>
   <button disabled={!listo} className="boton principal" onClick={()=>guardar(false)}>Descargar imagen</button>
   {typeof navigator.share==='function'&&<button disabled={!listo} className="boton" onClick={()=>guardar(true)}>Compartir imagen</button>}
   <span role="status">{error}</span>
  </div></Dialogo>
}
