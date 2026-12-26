import { lunes, sumar } from '../dominio/fechas.ts'
import type { Ejercicio, Serie, Pausa } from '../dominio/tipos.ts'
import type { cerradas, historial } from './motor.ts'

type Sesiones = ReturnType<typeof cerradas>
type Filas = ReturnType<typeof historial>['filas']

// La unidad es la semana local. Una pausa de siete días conserva la racha sin regalar actividad.
export function continuidad(semanas: Set<string>, fecha: string, pausas: readonly Pick<Pausa,'desde'|'hasta'>[]) {
  const inicio = [...semanas].sort()[0]
  let racha = 0, mejor = 0
  const actual = lunes(fecha)
  if (inicio) for(let f=inicio; f<=actual; f=sumar(f,7)) {
    if (semanas.has(f)) {
      mejor = Math.max(mejor,++racha)
    } else if (f !== actual && !Array.from({length:7},(_,i)=>sumar(f,i))
      .every(d=>pausas.some(p=>p.desde<=d && p.hasta>=d))) racha=0
  }
  return {racha,mejor}
}

export function referencia(ss: Sesiones, id:string, kg:number, personal:boolean) {
  let mejor: {serie:Serie; fecha:string} | undefined
  for(let i=ss.length-1;i>=0;i--){
    const sesion=ss[i]
    let presente=false
    for(const serie of sesion.filas){
      if(serie.ejercicioId!==id) continue
      presente=true
      if(serie.kg!==kg) continue
      if(!mejor || serie.reps>mejor.serie.reps ||
        (serie.reps===mejor.serie.reps && (serie.rir??-1)>(mejor.serie.rir??-1))) mejor={serie,fecha:sesion.fecha}
    }
    if(!personal && presente) break
  }
  return mejor
}

export function resultado(a:Serie,b:Serie) {
  const delta=b.reps-a.reps
  const rir=a.rir!==null && b.rir!==null ? b.rir-a.rir : null
  const mixto=rir!==null && delta*rir<0
  const supera=!mixto && (delta>0 || (delta===0 && rir!==null && rir>0))
  const titulo=mixto?'Esfuerzo distinto':supera?'Superado':delta<0?'Menos repeticiones':
    rir===null?'Mismas repeticiones':rir<0?'Mayor esfuerzo':'Empate'
  return {delta,rir,supera,titulo}
}

export function lecturas(filas:Filas,n:number,caida:number,limite:number) {
  const muestra=filas.slice(-n)
  if(muestra.length<n) return ['Faltan '+(n-muestra.length)+' sesiones para completar la ventana.']
  const salida:string[]=[]
  const base=muestra[0].mejor, otras=muestra.slice(1).map(f=>f.mejor)
  const iguales=otras.every(q=>q.kg===base.kg)
  if(!iguales) salida.push('Las cargas cambian. Usa Ghost para comparar pesos iguales.')
  else {
    if(otras.every(q=>q.reps<=base.reps-caida)) salida.push('Caída sostenida de repeticiones. Revisa descanso, técnica y cambios en la pauta.')
    if(otras.every(q=>q.reps===base.reps)){
      if(base.rir!==null && otras.every(q=>q.rir!==null && q.rir>base.rir!)) salida.push('Mismas repeticiones con más reserva. Valora progresar si encaja en el bloque.')
      else salida.push('Repeticiones estables. Comprueba el RIR y el objetivo del bloque.')
    }
  }
  if(muestra.every(f=>f.mejor.rir!==null && f.mejor.rir<=limite))
    salida.push('Todas las series de referencia están en RIR '+limite+' o menos. Contrasta el esfuerzo con lo pautado.')
  if(muestra.some(f=>f.mejor.rir===null)) salida.push('Faltan registros de RIR. No se ha estimado el esfuerzo.')
  return salida.length?salida:['Sin alertas según estos límites.']
}

export function distribucion(ss:Sesiones, ejercicios:Map<string,Ejercicio>, m:Ejercicio['primarios'][number], fecha:string) {
  const hoy=lunes(fecha)
  return Array.from({length:6},(_,i)=>{
    const inicio=sumar(hoy,(i-5)*7), fin=sumar(inicio,6)
    let principal=0,secundaria=0
    const dias=new Set<string>()
    for(const s of ss) if(s.fecha>=inicio && s.fecha<=fin) for(const q of s.filas){
      const e=ejercicios.get(q.ejercicioId)
      if(e?.primarios.includes(m)){principal++;dias.add(s.fecha)}
      else if(e?.secundarios.includes(m)) secundaria++
    }
    return {inicio,principal,secundaria,dias:dias.size}
  })
}
