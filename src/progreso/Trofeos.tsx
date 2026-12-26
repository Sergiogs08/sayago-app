import { useId, useState } from 'react'
import { sonar } from '../ui/sonido.ts'
import type { carrera } from './motor.ts'

const simbolos = [
  'M21 21h22v9a11 11 0 0 1-22 0zM21 24h-6q0 11 8 11m20-11h6q0 11-8 11M32 41v6m-7 0h14',
  'M33 16q1 10-6 14l-2-7q-14 17 7 25 22-6 7-24l-1 6zM32 47q-8-4 0-12 8 8 0 12',
  'M16 32h32M20 24v16m5-19v22m14-22v22m5-19v16',
  'M17 25l9 7 6-14 6 14 9-7-4 17H21zM23 47h18'
]
export function Insignia({tipo, activa, grado}: {tipo:number; activa:boolean; grado:number}) {
  const id = useId()
  const color = activa ? ['#d59673','#b4cbe0','#ffb253'][grado] : 'var(--media)'
  return <svg className="sg-medalla" viewBox="0 0 64 64" aria-hidden="true" style={{color}}>
    <defs><linearGradient id={id} x2=".8" y2="1">
      <stop stopColor="currentColor"/><stop offset=".37" stopColor="#fff"/><stop offset=".58" stopColor="currentColor"/>
      <stop offset="1" stopColor="#573922"/>
    </linearGradient></defs>
    <path d="M32 2 58 16v30L32 62 6 46V16Z" fill={activa ? 'url(#'+id+')' : 'var(--linea)'}/>
    <path d="M32 6 54 18v26L32 57 10 44V18Z" fill={activa?'#202125':'var(--hoja)'}/>
    <path d={simbolos[tipo]} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
  </svg>
}

export function Vitrina({hitos}: Pick<ReturnType<typeof carrera>,'hitos'>) {
  const [indice, elegir] = useState(0)
  const [nombre,v,m] = hitos[indice]
  const unidad = indice < 3 || indice >= 9 ? 'días de entrenamiento' : indice < 6 ? 'semanas seguidas' : 'kg en press banca'
  return <>
    <p className="sg-rotulo">{hitos.filter(([,a,b]) => a>=b).length} de {hitos.length} trofeos</p>
    <div className="sg-vitrina">{hitos.map(([t,a,b], i) =>
      <button key={t} type="button" aria-pressed={i===indice} aria-label={t+(a>=b?', conseguido':', pendiente')} onClick={() => { elegir(i); sonar('rueda') }}>
        <Insignia activa={a>=b} tipo={Math.floor(i/3)} grado={i%3}/>{t}
      </button>)}</div>
    <div className="sg-ficha" aria-live="polite">
      <b>{nombre} · {['Bronce','Plata','Oro'][indice%3]}</b>
      <p>{v>=m ? 'Conseguido' : 'En progreso'} · {Math.min(v,m)}/{m} {unidad}</p>
      <progress aria-label={nombre} value={Math.min(v,m)} max={m}/>
    </div>
  </>
}

/** PNG vertical sin identificadores, nombre del atleta ni notas. */
export function descargar(texto: string, record=false) {
  const c=document.createElement('canvas')
  c.width=1080; c.height=1920
  const p=c.getContext('2d')
  if (!p) throw Error()
  const color=p.createLinearGradient(0,0,1080,1920)
  color.addColorStop(0,'#262932'); color.addColorStop(1,'#090a0d')
  p.fillStyle=color; p.fillRect(0,0,1080,1920)
  const acento='#ff9f4b'
  const linea=(t:string,y:number,k:number,col:string) => {
    p.fillStyle=col; p.font='900 '+k+'px Archivo, sans-serif'; p.fillText(t,86,y,906)
  }
  const [periodo,...datos]=texto.split('\n')
  linea('SAYAGO',224,106,acento)
  linea(periodo.split(' · ')[1],318,46,'#e1e3e5')
  datos.forEach((dato,i)=>{
    const y=520+380*i
    p.fillStyle='#484a50'; p.fillRect(86,y,900,2)
    if (record) {
      linea(dato,y+210,i===0?142:82,i===0?acento:'#fff')
    } else {
      linea(dato.split(' ')[0],y+217,200,'#fff')
      linea(dato.split(' ')[1].toUpperCase(),y+298,48,acento)
    }
  })
  linea(record?'ENTRENAMIENTO    /    RÉCORD':'ENTRENAMIENTO    /    RESUMEN',1770,36,'#b3b6be')
  const a=document.createElement('a')
  a.href=c.toDataURL('image/png'); a.download=(record?'SAYAGO-Record-':'SAYAGO-')+periodo.slice(-10)+'.png'; a.click()
}
