/** Ventanas independientes. Ausencia de registro no equivale a incumplimiento. */
export function tendencia(xs:{fecha:string;rm:number|null;fiable:boolean}[],corte:string){
  const media=(antes:boolean)=>{
    const dias=new Map<string,number>()
    for(const x of xs)if(x.fiable&&x.rm&&Number.isFinite(x.rm)&&x.rm>0&&(x.fecha<corte)===antes) dias.set(x.fecha,Math.max(dias.get(x.fecha)??0,x.rm))
    const vs=[...dias.values()]
    return {n:vs.length,v:vs.reduce((a,b)=>a+b,0)/vs.length}
  }
  const a=media(true),b=media(false)
  return a.n>=2&&b.n>=2?{antes:a.n,ahora:b.n,pct:100*(b.v/a.v-1)}:null
}
export function escenario(kg:number,pct:number,n:number){
  if(![kg,pct,n].every(Number.isFinite)||kg<=0||Math.abs(pct)>2||!Number.isInteger(n)||n<1||n>8)return null
  return kg*(1+pct/100)**n
}
export function desvio(real:number,meta:number){
  return meta>0&&Number.isFinite(real)&&Math.abs(real-meta)>meta*0.1
}
export function interpretarNota(s:string){
  const t=s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  if(/\b(no|nunca|dolor|molestia\w*|lesion\w*|mareo\w*|salvo|excepto|sin)\b/.test(t))return []
  const cambios:string[]=[]
  const dias=[...t.matchAll(/\b([1-7]|un|dos|tres|cuatro|cinco|seis|siete) dias?\b/g)]
  if(dias.length===1)cambios.push('Disponibilidad propuesta · '+dias[0].at(0))
  const kcal=[...t.matchAll(/\b(subir|bajar|anadir|quitar|aumentar|reducir) (\d{1,4}) (?:kcal|calorias)\b/g)]
  if(kcal.length===1)cambios.push('Energía · '+kcal[0][1]+' '+kcal[0][2]+' kcal')
  const rir=[...t.matchAll(/\brir (?:a )?([0-5])\b/g)]
  if(rir.length===1)cambios.push('Esfuerzo · RIR '+rir[0][1])
  return cambios
}
