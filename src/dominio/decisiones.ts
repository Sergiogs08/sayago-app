import {DECISION} from './notas.ts'
type Nota={id:string;texto:string;at:string}
export type Decision={semana:string;fecha:string;accion:string;motivo:string;planes:string;resultado:string;/** qué propuso la app y qué se eligió, para aprender de ello */propuesta?:string;elegida?:string}
export const fechaValida=(f:string)=>/^\d{4}-\d\d-\d\d$/.test(f)&&Number.isFinite(Date.parse(f))&&new Date(f).toISOString().slice(0,10)===f
export function redactar(d:Decision){
  if(!fechaValida(d.semana)||!fechaValida(d.fecha)||!d.motivo.trim()||!d.accion.trim())return ''
  const linea=(s:string)=>s.trim().replace(/\s+/g,' ')
  const texto=['Revisión del '+d.semana,'Reevaluar el '+d.fecha,'Decisión · '+linea(d.accion),
    'Motivo · '+linea(d.motivo),'Planes al decidir · '+linea(d.planes),
    ...(d.propuesta&&d.elegida?['Propuesta · '+linea(d.propuesta)+' → '+linea(d.elegida)]:[]),
    ...(d.resultado.trim()?['Resultado · '+linea(d.resultado)]:[])].join('\n')
  return texto.length<=3000?texto:''
}
export function decisiones(notas:Nota[]){
  return notas.flatMap(n=>{
    if(!n.id.startsWith(DECISION))return []
    const m=/^Revisión del (.+)\nReevaluar el (.+)\nDecisión · (.+)\nMotivo · (.+)\nPlanes al decidir · (.+?)(?:\nPropuesta · (.+) → (.+))?(?:\nResultado · (.+))?$/.exec(n.texto)
    if(!m||!fechaValida(m[1]!)||!fechaValida(m[2]!))return []
    return [{id:n.id,semana:m[1]!,fecha:m[2]!,accion:m[3]!,motivo:m[4]!,planes:m[5]!,resultado:m[8]??'',...(m[6]&&m[7]&&{propuesta:m[6],elegida:m[7]})}]
  }).sort((a,b)=>a.fecha.localeCompare(b.fecha))
}
export const ACCIONES=['Mantener','Ajustar entrenamiento','Ajustar nutrición','Solicitar datos','Revisar técnica'] as const
