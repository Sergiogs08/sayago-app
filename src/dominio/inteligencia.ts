import type {Serie} from './tipos.ts'
import {num} from './fechas.ts'
/** Recorrido y ritmo medios de una serie medida con la cámara */
export function tecnica(cam?:Serie['cam']){
 if(!cam||!cam.s.length||cam.s.length!==cam.g.length||cam.s.some(t=>!Number.isFinite(t)||t<=0)||cam.g.some(g=>!Number.isFinite(g)||g<0))return ''
 return Math.round(cam.g.reduce((a,b)=>a+b,0)/cam.g.length)+'° de recorrido medio, '+num(cam.s.reduce((a,b)=>a+b,0)/cam.s.length,1)+' s de subida media'
}
