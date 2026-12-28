import type {Serie,SeriePauta} from '../dominio/tipos.ts'
type Dato=Pick<Serie,'kg'|'reps'|'rir'|'ejercicioId'>
export function lecturaSerie(actual:Dato,objetivo:SeriePauta,previa:Dato|undefined,fin:boolean,descarga:boolean){
 if(fin)return 'Series programadas completas. Puedes pasar al siguiente ejercicio o terminar la sesión.'
 if(descarga)return 'Semana de descarga. Mantén el margen de esfuerzo pautado.'
 if(objetivo.amrap)return 'Serie al máximo según la pauta. Respeta el descanso antes de continuar.'
 if(actual.rir===null)return 'Sin RIR registrado. Si lo recuerdas puedes añadirlo editando la serie.'
 if(actual.rir<objetivo.rir)return 'Te quedó menos margen del previsto. Respeta el descanso y prioriza el RIR pautado en la siguiente serie.'
 if(actual.reps<objetivo.repMin)return 'Has quedado por debajo del rango. Si se repite, coméntalo con tu preparador.'
 if(actual.reps>objetivo.repMax)return 'Superaste el rango previsto. Sigue las repeticiones indicadas para la siguiente serie.'
 if(actual.rir>(objetivo.rirMax??objetivo.rir))return 'Te quedó más margen del previsto. Comprueba la pauta de la siguiente serie.'
 if(previa&&actual.ejercicioId===previa.ejercicioId&&actual.kg===previa.kg&&actual.rir===previa.rir&&actual.reps>previa.reps){
  const n=actual.reps-previa.reps
  return 'Misma carga y RIR que en esa serie de la última sesión. '+n+(n===1?' repetición más.':' repeticiones más.')
 }
 return 'Rango y RIR cumplidos. Mantén la técnica y respeta el descanso.'
}
