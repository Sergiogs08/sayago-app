import { useMemo } from 'react'
import { useSujeto } from '../ui/contexto.tsx'
import { IDS_MUSCULO,MUSCULOS,type Rutina,type Dieta } from '../dominio/tipos.ts'
import { semanasDe,rutinaSemana } from '../dominio/bloque.ts'
import { volumenPrevisto,macrosDia } from '../dominio/analisis.ts'
import { desvio } from '../dominio/dna.ts'

export function Auditoria({tipo,plan}:{tipo:string;plan:Rutina|Dieta}){
  const {x,d}=useSujeto()
  const avisos=useMemo(()=>{
    const a:string[]=[],f=x.inicial?.enviada?x.inicial:null
    if(tipo==='rutina'){
      const r=plan as Rutina
      if(x.ficha.limitaciones||f?.lesiones||f?.evita)a.push('Contrasta los ejercicios con las limitaciones y preferencias de la ficha.')
      if(f?.dias?.length&&r.dias.length>f.dias.length)a.push('Más sesiones que días disponibles en el cuestionario.')
      for(const dia of r.dias){
        const ids=dia.items.map(i=>i.ejercicioId)
        if(ids.some(id=>!d.ejercicios.has(id)))a.push(dia.nombre+' · ejercicio sin ficha.')
        if(new Set(ids).size<ids.length)a.push(dia.nombre+' · ejercicio repetido, comprueba el motivo.')
      }
      const vs=Array.from({length:semanasDe(r)},(_,k)=>volumenPrevisto(rutinaSemana(r,k),d.ejercicios))
      for(const m of IDS_MUSCULO){
        const rango=x.ficha.volumen[m]
        if(!rango)continue
        const fuera=vs.flatMap((v,k)=>v[m]<rango[0]||v[m]>rango[1]?[k+1]:[])
        if(fuera.length)a.push(MUSCULOS[m].nombre+' · fuera de '+rango.join('–')+' series en semanas '+fuera.join(', ')+'. Comprueba si es intencional.')
      }
    }else{
      const dieta=plan as Dieta
      if(f?.alergias||f?.noCome)a.push('Revisa ingredientes y alternativas frente a alergias y exclusiones. No se verifican automáticamente.')
      for(const dia of dieta.dias){
        if(dia.comidas.some(c=>c.items.some(i=>!d.alimentos.has(i.alimentoId)||!(i.gramos>0))))a.push(dia.nombre+' · revisa alimentos y cantidades.')
        if(dia.libre||dia.comidas.some(c=>c.libre)||dieta.modo==='flexible'||!dia.meta)continue
        const real=macrosDia(dia,d.alimentos)
        for(const m of ['kcal','p','h','g'] as const)if(desvio(real[m],dia.meta[m]))a.push(dia.nombre+' · '+({kcal:'kcal',p:'proteína (g)',h:'hidratos (g)',g:'grasa (g)'})[m]+' '+Math.round(real[m])+' frente a '+dia.meta[m]+' previstos.')
      }
    }
    return a
  },[x,d,plan,tipo])
  if(d.usuario.rol!=='preparador'||(d.modo!=='demo'&&!d.clientes.some(c=>c.id===x.id&&c.consiente)))return null
  return <details className="pila"><summary>Revisión del borrador · {avisos.length} avisos</summary>
    <p className="chica">Control orientativo de {tipo==='rutina'?'disponibilidad, duplicados y volumen base por semana':'cantidades y desvíos de más del 10 % si hay menú cerrado y metas'}. Revisa también variantes y excepciones.</p>
    {avisos.map((a,i)=><p key={i}>{a}</p>)}</details>
}
