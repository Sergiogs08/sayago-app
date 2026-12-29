import {useEffect,useRef,useState} from 'react'
import type {Carrera} from './calculo.ts'

export function Pasaporte({c}:{c:Carrera}){
 const [alias,setAlias]=useState(''),[detalle,setDetalle]=useState(false),[error,setError]=useState('')
 const [png,preparar]=useState<{descripcion:string,archivo:File}|null>(null)
 const listo=png?.descripcion===descripcionActual()
 function descripcionActual(){return JSON.stringify([alias,detalle,c.nivel,c.dias,c.trofeos.filter(t=>t.fecha).length,c.mejorRacha,c.xp])}
 const lienzo=useRef<HTMLCanvasElement>(null)
 const nombre=alias.trim()||'Atleta SAYAGO'
 const datos=[[String(c.nivel),'NIVEL'],[String(c.dias),'DÍAS'],[String(c.trofeos.filter(t=>t.fecha).length),'TROFEOS']]
 const pie=detalle?'Mejor racha · '+c.mejorRacha+' sem.   /   '+c.xp+' XP':'S A Y A G O   /   A R E N A'
 const descripcion=[nombre,...datos.map(d=>d.join(' ')),pie].join(' · ')
 useEffect(()=>{
  const g=lienzo.current?.getContext('2d')
  if(!g)return
  const oro=g.createLinearGradient(0,0,1080,1100)
  ;['#b37830','#ffeabb','#bf8838','#fff0bc'].forEach((v,i)=>oro.addColorStop(i/3,v))
  const fondo=g.createRadialGradient(540,480,60,540,480,800)
  fondo.addColorStop(0,'#493724');fondo.addColorStop(1,'#090a0d')
  g.fillStyle=fondo;g.fillRect(0,0,1080,1350)
  g.strokeStyle=oro;g.lineWidth=3;g.strokeRect(35,35,1010,1280)
  g.textAlign='center'
  function texto(s:string,y:number,size:number,color:string|CanvasGradient=oro){
   if(!g)return
   g.font='900 '+size+'px sans-serif';g.fillStyle=color;g.fillText(s,540,y,900)
  }
  texto('S A Y A G O',153,66)
  for(let i=0;i<60;i++){
   const a=i*Math.PI/30
   g.lineWidth=i%5?2:7
   g.beginPath();g.arc(540,486,258,a,a+.074);g.stroke()
  }
  texto('S',596,322);texto('A T L E T A',678,29)
  texto(nombre,875,82,'white')
  datos.forEach(([n,l],i)=>{
   g.save();g.translate((i-1)*300,0);texto(n!,1045,77);texto(l!,1100,31,'white');g.restore()
  })
  texto(pie,1240,37)
  let activo=true
  g.canvas.toBlob(blob=>{
   if(!activo)return
   if(blob)preparar({descripcion:descripcionActual(),archivo:new File([blob],'SAYAGO-Arena.png',{type:'image/png'})})
   else setError('No se pudo generar la imagen.')
  })
  return ()=>{activo=false}
 },[descripcion,alias,detalle,c.mejorRacha,c.xp])
 async function guardar(compartir:boolean){
  if(!png||!listo)return
  setError('')
  try{
   const archivo=png.archivo
   if(compartir){
    if(!navigator.canShare?.({files:[archivo]}))return setError('Descarga el PNG y compártelo desde tus archivos.')
    await navigator.share({files:[archivo]})
   }else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(archivo);a.download=archivo.name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }
  }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError('No se pudo exportar. Vuelve a intentarlo.')}
 }
 return <details className="tarjeta">
  <summary>Mi pasaporte deportivo</summary>
  <div className="pila">
   <p className="suave chica">Solo se exporta la imagen que ves aquí. Tu perfil sigue siendo privado.</p>
   <label className="campo"><span>Alias, si quieres</span><input maxLength={24} autoComplete="off" value={alias} placeholder="Atleta SAYAGO" onChange={e=>setAlias(e.target.value)}/></label>
   <label className="fila"><input type="checkbox" className="casilla" checked={detalle} onChange={e=>setDetalle(e.target.checked)}/><span>Incluir mejor racha y XP</span></label>
   <canvas ref={lienzo} width={1080} height={1350} role="img" aria-label={descripcion} style={{width:'100%',maxWidth:360,height:'auto',margin:'auto',borderRadius:16}}/>
   <button disabled={!listo} className="boton" onClick={()=>guardar(false)}>Descargar PNG</button>
   {typeof navigator.share==='function'&&<button disabled={!listo} className="boton" onClick={()=>guardar(true)}>Compartir imagen</button>}
   <span role="status">{error}</span>
  </div>
 </details>
}
