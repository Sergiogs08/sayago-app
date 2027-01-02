import type { DiaRutina } from './tipos.ts'

export const temas = {
  turno: 'Necesitan una decisión', revision: 'Revisiones pendientes', hablar: 'A quién escribir',
  fin: 'Bloques que terminan este mes', progreso: 'Sin mejora en 14 días', bloque: 'Siguiente bloque',
  dias: 'Redistribuir sesiones', tecnica: 'Vídeos y técnica', pagos: 'Pagos y renovaciones',
  alta: 'Primer plan', ficha: 'Resumen individual', desconocido: 'Elige una consulta'
}
export type Tema = keyof typeof temas
export const norm = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const numeros = ['cero','uno','dos','tres','cuatro','cinco','seis','siete']
export function destino(q:string) {
  const v=norm(q).match(/\b([1-7]|uno|dos|tres|cuatro|cinco|seis|siete) dias?\b/)?.[1]
  return v ? Number(v) || numeros.indexOf(v) : 0
}
// Clasificador local por similitud de palabras y trigramas. Solo elige una vista, nunca ejecuta acciones.
const ejemplos: Partial<Record<Tema,string>> = {
  turno:'prioridad hoy urgente decisiones decidir intervenir necesitan atencion pendientes jornada',
  revision:'preparame las revisiones del sabado semanal checkin revisar check ins',
  hablar:'a quien necesito escribirle hoy mensajes contestar responder hablar seguimiento contactar',
  fin:'quien termina bloque mesociclo este mes vencimientos caduca finalizan planes',
  progreso:'quien lleva dos semanas sin progresar estancamiento estancado estancada rendimiento no mejora',
  bloque:'preparar siguiente bloque nuevo mesociclo preferencias planificar renovar rutina',
  dias:'adaptar rutina cambiar dias repartir redistribuir sesiones horarios semana',
  tecnica:'videos corregir tecnica grabaciones correcciones',
  pagos:'pagos cobros cuotas renovaciones pendientes de pago',
  alta:'nuevas altas cuestionario inicial primer plan empezar onboarding',
  ficha:'resumen ficha historial evolucion cliente datos'
}
const rasgos=(s:string)=>new Set(norm(s).split(' ').filter(w=>w.length>3).flatMap(w=>[w,...Array.from({length:w.length-2},(_,i)=>w.slice(i,i+3))]))
const indice=Object.entries(ejemplos).map(([k,v])=>({k:k as Tema,r:rasgos(v)}))
export function interpretar(q:string):Tema {
  const t=norm(q)
  if (destino(t)) return 'dias'
  if (/(siguiente|proximo|nuevo) (bloque|mesociclo)/.test(t)) return 'bloque'
  if (/termin|caduc|vence|acaba|fin de bloque/.test(t) && !/pago|cuota/.test(t)) return 'fin'
  if (/estanc|sin (progres|mejor)|no (mejor|progres)/.test(t)) return 'progreso'
  if (/escrib|hablar|mensaj|contact|respond|contest/.test(t)) return 'hablar'
  if (/revis|sabado|check in/.test(t)) return 'revision'
  if (/pago|cobr|cuota|renovaci/.test(t)) return 'pagos'
  if (/decisi|urgente|priorid|hoy|jornada/.test(t)) return 'turno'
  const f=[...rasgos(t)]
  const ranking=indice.map(({k,r})=>({k,p:f.filter(x=>r.has(x)).length/Math.sqrt(f.length*r.size||1)})).sort((a,b)=>b.p-a.p)
  return ranking[0].p>=.21 && ranking[0].p-ranking[1].p>.045 ? ranking[0].k : 'desconocido'
}

export function sinMejora(puntos:{fecha:string;rm:number;fiable:boolean}[],inicio:string,mitad:string,fin:string) {
  const validos=puntos.filter(p=>p.fiable && p.rm>0 && p.fecha>=inicio && p.fecha<=fin)
  const a=validos.filter(p=>p.fecha<mitad), b=validos.filter(p=>p.fecha>=mitad)
  if (!a.length || !b.length || new Set(validos.map(p=>p.fecha)).size<3) return null
  const antes=Math.max(...a.map(p=>p.rm)), ahora=Math.max(...b.map(p=>p.rm))
  return ahora<=antes ? {antes,ahora} : null
}
// Borrador visual. No cambia la prescripción ni reparte automáticamente las variantes.
export function reparto(dias:DiaRutina[],n:number){
  if (!Number.isInteger(n)||n<1||n>7||n===dias.length||!dias.length||dias.some(d=>d.variantes?.length||!d.items.length)) return null
  const grupos=Array.from({length:n},(_,i)=>[...(dias[i]?.items??[])])
  const carga=(g:DiaRutina['items'])=>g.reduce((a,b)=>a+b.series,0)
  for(const item of dias.slice(n).flatMap(d=>d.items)){
    const opciones=grupos.filter(g=>!g.some(i=>i.ejercicioId===item.ejercicioId))
    if(!opciones.length)return null
    opciones.sort((a,b)=>carga(a)-carga(b))[0].push(item)
  }
  for(const g of grupos.filter(v=>!v.length)){
    const mayor=grupos.filter(v=>v.length>1).sort((a,b)=>carga(b)-carga(a))[0]
    if(!mayor)return null
    g.push(...mayor.splice(Math.ceil(mayor.length/2)))
  }
  return grupos
}
