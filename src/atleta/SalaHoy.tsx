import { createPortal } from 'react-dom'
import './salaHoy.css'

/** El decorado queda detrás del lienzo. No recibe gestos ni participa en el render del atleta. */
export function SalaHoy(){
 const sala=document.querySelector('.sala')
 if(!sala)return null
 return createPortal(<div className="sala-hoy" aria-hidden="true">
 <div className="anillo-sg"/><div className="muro-sg">SAYAGO</div>
 <div className="suelo-sg"/><div className="luces-sg"/>
 {[-1,1].map(l=><div key={l} className="lateral-sg" style={{transform:'scaleX('+l+')'}}>
 {[0,1,2].map(z=><div key={z} className="rack-sg" style={{transform:'translateZ('+(-z*125)+'px)',opacity:1-z*.24}}>
 <span>SAYAGO</span>{[1,2,3].map(i=><i key={i} style={{top:(25+i*16)+'%'}}/>)}</div>)}
 </div>)}
 </div>,sala)
}
