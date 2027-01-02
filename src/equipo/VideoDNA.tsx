import { useEffect,useRef,useState } from 'react'
import { useArchivo } from '../estudio/Escenario.tsx'
import { useSujeto } from '../ui/contexto.tsx'
import { abrirOjo,mira } from '../camara/ojo.ts'
import { Seguidor,resume,patronDe,NOMBRE_JUNTA,type Repe } from '../dominio/repes.ts'

export default function VideoDNA(){
  const {x,d}=useSujeto(),lista=x.tomas.filter(t=>!t.sinVideo&&t.archivo?.ruta).reverse(),[id,pon]=useState('')
  const t=lista.find(q=>q.id===id)
  return <div className="pila">
    <select className="entrada" value={id} onChange={e=>pon(e.target.value)} aria-label="Vídeo para analizar"><option value="">{lista.length?'Elige una grabación':'Sin grabaciones disponibles'}</option>
    {lista.map(q=><option key={q.id} value={q.id}>{q.fecha} · {d.ejercicios.get(q.ejercicioId)?.nombre??q.ejercicioId}</option>)}</select>
    {t&&<Clip key={t.id} ruta={t.archivo.ruta} id={t.ejercicioId}/>}
  </div>
}
function Clip({ruta,id}:{ruta:string;id:string}){
  const {url,error}=useArchivo(ruta),video=useRef<HTMLVideoElement>(null),turno=useRef(0)
  const [activo,activar]=useState(false),[estado,avisar]=useState(''),[rs,pon]=useState<Repe[]>([])
  useEffect(()=>()=>{turno.current++},[])
  const patron=patronDe(id),r=patron?resume(id,rs):null
  async function analizar(){
    const v=video.current
    if(!v||!patron)return
    const k=++turno.current
    activar(true);pon([]);avisar('Preparando detector local…')
    try{
      const ojo=await abrirOjo(p=>{if(k===turno.current)avisar('Detector · '+Math.round(p*100)+' %')})
      if(k!==turno.current)return
      const c=document.createElement('canvas'),ctx=c.getContext('2d')!,seg=new Seguidor(id),res:Repe[]=[]
      v.currentTime=0;v.muted=true;v.playbackRate=0.5
      await v.play()
      if(k!==turno.current)return
      c.width=Math.round(480*v.videoWidth/Math.max(v.videoWidth,v.videoHeight))
      c.height=Math.round(480*v.videoHeight/Math.max(v.videoWidth,v.videoHeight))
      let ant=-1,frames=0,huecos=0
      avisar('Analizando a media velocidad…')
      while(!v.ended&&!v.paused){
        await new Promise<void>(ok=>requestAnimationFrame(()=>ok()))
        if(k!==turno.current)return
        const t=v.currentTime
        if(v.readyState<2||t-ant<0.065)continue
        if(ant>=0&&t-ant>0.3)huecos++
        ant=t;frames++
        ctx.drawImage(v,0,0,c.width,c.height)
        const vista=mira(ojo,c)
        if(!vista){huecos++;continue}
        const rep=seg.mete(t,vista.w)
        if(rep)res.push(rep)
      }
      if(!v.ended||frames<10||huecos>frames/5){avisar('Vídeo incompleto o demasiadas pérdidas de seguimiento. Revísalo a mano.');return}
      pon(res);avisar(res.length?'Estimación visual. Verifica cada repetición y el ángulo de cámara.':'Sin repeticiones reconocibles.')
    }catch{if(k===turno.current)avisar('No se pudo analizar. Puedes revisar el vídeo manualmente.')}
    finally{if(k===turno.current){v.pause();v.playbackRate=1;activar(false)}}
  }
  if(!url)return <p>{error||'Abriendo grabación…'}</p>
  return <><video style={{width:'100%',maxHeight:'45vh'}} ref={video} controls={!activo} muted playsInline src={url}/>
    {patron?<><p>Recorrido de {NOMBRE_JUNTA[patron[0]]} y tiempo de subida. El detector se descarga la primera vez. El análisis se hace en este dispositivo.</p>
    <button className="boton" type="button" onClick={()=>{if(!activo)void analizar();else{turno.current++;video.current?.pause();if(video.current)video.current.playbackRate=1;activar(false);avisar('Cancelado')}}}>{activo?'Cancelar':'Analizar vídeo'}</button>
    <p role="status">{estado}</p>
    {r&&<p>{r.n} repeticiones · {Math.round(r.g)}° de media · subida inicial {r.primera.toFixed(2)} s y final {r.ultima.toFixed(2)} s</p>}
    {rs.map((q,i)=><button type="button" key={i} className="enlace" onClick={()=>{if(video.current)video.current.currentTime=Math.max(0,q.t-q.baja-q.sube)}}>Ver rep. {i+1} · {Math.round(q.g)}° · subida {q.sube.toFixed(2)} s</button>)}</>:<p>Sin patrón para este ejercicio. Revisa la técnica manualmente.</p>}</>
}
