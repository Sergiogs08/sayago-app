import {conPruebas,esMulti} from '../dominio/deporte/agenda.ts'
import {planYHecho} from '../dominio/deporte/informe.ts'
import {diceMargen,diceValor,resumen} from '../dominio/deporte/pruebas.ts'
import {useSujeto} from '../ui/contexto.tsx'
import {balance} from '../dominio/balance.ts'
import {sumar,corta,num,hoy} from '../dominio/fechas.ts'
import {useMarco} from '../ui/contexto.tsx'
export function Informe({inicio}:{inicio:string}){
 const {x}=useSujeto(),{avisar}=useMarco()
 const semanas=Array.from({length:4},(_,j)=>balance(x,sumar(inicio,(j-3)*7)))
 const fin=sumar(inicio,6)>hoy()?hoy():sumar(inicio,6)
 const texto=(n:number|null)=>n===null?'—':num(n,2)
 const imprimir=()=>{
  const ventana=window.open('','_blank')
  if(!ventana){avisar('Permite ventanas emergentes para imprimir.');return}
  ventana.opener=null
  const doc=ventana.document
  doc.title='SAYAGO · Seguimiento'
  function linea(tag:string,t:string,padre:HTMLElement=doc.body){
   const el=doc.createElement(tag);el.textContent=t;padre.appendChild(el);return el
  }
  linea('style','body{font:15px system-ui;color:#1b2025;margin:6%;line-height:1.55}h1{border-top:5px solid #ff641f;padding-top:20px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:9px 3px;border-bottom:1px solid #ddd}h2{font-size:18px}p{white-space:pre-wrap}@media print{button{display:none}}',doc.head)
  linea('h1','SAYAGO · '+x.ficha.nombre)
  linea('p',semanas[0]!.lunes+' — '+fin)
  const tabla=linea('table',''),fila=linea('tr','',tabla)
  for(const t of ['Semana','Peso (kg)','Entrenos¹','Series','RIR','Sueño (h)','Dieta²'])linea('th',t,fila)
  for(const s of semanas){
   const tr=linea('tr','',tabla)
   for(const v of [corta(s.lunes),texto(s.peso),s.entrenos||'—',s.completas.length?s.series:'—',texto(s.rir),texto(s.sueno),s.dieta?s.dieta.bien+'/'+s.dieta.total:'—'])linea('td',String(v),tr)
  }
  linea('p','¹ Días con entrenamiento registrado. ² Días cumplidos sobre días registrados. El guion indica ausencia de registros. Peso, RIR y sueño son medias de los datos disponibles.')
  if(esMulti(x)||conPruebas(x)){
   linea('h2','Todas las disciplinas')
   const t2=linea('table',''),f2=linea('tr','',t2);for(const t of ['Semana','Sesiones previstas','Hechas','Carga³','Carrera (km)','Natación (m)'])linea('th',t,f2)
   for(const s of planYHecho(x,fin,4)){const tr=linea('tr','',t2);for(const v of [corta(s.lunes),s.previstas||'—',s.hechas,s.u?num(s.u,0)+(s.parcial?' (faltan datos)':''):'—',s.carrera?num(s.carrera/1000,1):'—',s.agua||'—'])linea('td',String(v),tr)}
   linea('p','³ Minutos por esfuerzo de 0 a 10. Solo suma lo registrado.')
   for(const c of x.convocatorias.filter(c=>!c.archivada)){linea('h2',c.nombre);const t3=linea('table',''),f3=linea('tr','',t3);for(const t of ['Prueba','Mínimo','Mejor marca válida','Diferencia'])linea('th',t,f3)
    for(const p of c.pruebas){const r=resumen(p,c.id,x.marcas),tr=linea('tr','',t3);for(const v of [p.nombre,p.unidad==='apto'?'Apto':diceValor(p.corte,p.unidad),p.unidad==='apto'?r.estado==='apto'?'Apto':'—':diceValor(r.mejor?.valor,p.unidad),r.margen===null?'—':diceMargen(p,r.margen)])linea('td',v,tr)}
    linea('p',(c.bases.contrastada?'Contrastado con las bases el '+corta(c.bases.contrastada.slice(0,10)):'Referencias sin contrastar con las bases vigentes')+'. Superar los mínimos aquí no equivale a aprobar.')}
  }
  if(fin<sumar(inicio,6))linea('p','Última semana en curso.')
  for(const r of x.revisiones.filter(r=>r.semana>=semanas[0]!.lunes&&r.semana<=inicio)){
   const a=x.respuestas.get(r.id)
   if(a){linea('h2','Revisión del '+corta(r.semana));linea('p',a.texto)}
  }
  linea('button','Imprimir o guardar como PDF').onclick=()=>ventana.print()
 }
 return <button type="button" className="boton" style={{ justifySelf: 'start', alignSelf: 'start' }} onClick={imprimir}>Informe de cuatro semanas en PDF</button>
}
