import type {Sesion,Serie} from './tipos.ts'
export function comparar(ss:Sesion[],inicio:string,fin:string){
 const mapa=new Map<string,Serie[]>()
 for(const s of ss.filter(s=>s.fin&&!s.traida&&s.fecha>=inicio&&s.fecha<=fin).sort((a,b)=>a.inicio-b.inicio)){
  const vistos=new Set<string>()
  for(const a of Object.values(s.series).filter(a=>!a.borrada&&a.reps>0).sort((a,b)=>a.orden-b.orden||a.at-b.at)){
   if(vistos.has(a.ejercicioId))continue
   vistos.add(a.ejercicioId)
   const arr=mapa.get(a.ejercicioId)??[]
   arr.push(a);mapa.set(a.ejercicioId,arr)
  }
 }
 return [...mapa].flatMap(([id,arr])=>{
  const u=arr.at(-1)!
  if(u.rir===null||u.extra||u.kg<=0)return []
  const reps=arr.filter(a=>a.kg===u.kg&&a.rir===u.rir&&!a.extra).slice(-3).map(a=>a.reps)
  return reps.length<2?[]:[{id,kg:u.kg,rir:u.rir,reps,plana:reps.length===3&&reps[0]!>=reps[1]!&&reps[1]!>=reps[2]!}]
 })
}
export function tecnica(cam?:Serie['cam']){
 if(!cam||!cam.s.length||cam.s.length!==cam.g.length||cam.s.some(t=>!Number.isFinite(t)||t<=0)||cam.g.some(g=>!Number.isFinite(g)||g<0))return ''
 return Math.round(cam.g.reduce((a,b)=>a+b,0)/cam.g.length)+'° de recorrido medio · '+(cam.s.reduce((a,b)=>a+b,0)/cam.s.length).toFixed(2)+' s de subida media'
}
export function simular(k:number,p:number,v:number,n:number){
 if(![k,p,v,n].every(Number.isFinite)||v<0||v>200)return ''
 return k*7+' kcal y '+p*7+' pasos de diferencia semanal · '+Math.round(n*v/100)+' series'
}
