import { descargarMovimientos } from './movimientos.ts'
import {useRef,useState} from 'react'
import {useDatos,nuevoId} from '../datos/almacen.ts'
import {hoy,iso,aFecha} from '../dominio/fechas.ts'
import {Lamina,Dialogo} from '../ui/piezas.tsx'
import {cuotas,prefijo,resumen,type Cuota} from '../dominio/cuotas.ts'
const euros=(n:number)=>(n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
export function Negocio(){
 const d=useDatos(),fecha=hoy(), [mes,ver]=useState(fecha.slice(0,7)),[filtro,filtrar]=useState('mes')
 const [quien,buscar]=useState(''),[duplicado,confirmar]=useState(''),enCurso=useRef(false)
 const qs=cuotas(d.atletas).filter(q=>!quien||q.cliente===quien),total=resumen(qs,mes,fecha)
 const [id,abrir]=useState(''),q=qs.find(v=>v.id===id),[ocupado,bloquear]=useState(false)
 const rapido=id==='pago'
 function iniciar(v:string){confirmar('');abrir(v)}
 const lista=qs.filter(v=>filtro==='mes'?v.vence.startsWith(mes)||v.cobro.startsWith(mes):!v.anulada&&!v.cobro&&(filtro==='todos'||v.vence<fecha))
 function mover(n:number){const f=aFecha(mes+'-01');f.setMonth(f.getMonth()+n);return iso(f).slice(0,7)}
 const meses=Array.from({length:6},(_,i)=>({m:mover(i-5),v:resumen(qs,mover(i-5),fecha).cobrado}))
 return <Lamina titulo="Negocio"><div className="pila ancha">
 <header><h1>Negocio</h1><p className="suave">Control privado de cuotas de clientes con acceso vigente. Los cobros se registran a mano.</p></header>
 <label className="campo"><span>Filtrar por cliente</span><select value={quien} onChange={e=>buscar(e.target.value)}><option value="">Todo el equipo</option>{d.atletas.map(x=><option key={x.id} value={x.id}>{x.ficha.nombre}</option>)}</select></label>
 <div className="fila entre"><button className="boton" aria-label="Mes anterior" onClick={()=>ver(mover(-1))}>←</button><h2>{aFecha(mes+'-01').toLocaleDateString('es-ES',{month:'long',year:'numeric'})}</h2><button className="boton" aria-label="Mes siguiente" onClick={()=>ver(mover(1))}>→</button></div>
 <div className="sg-grid"><div className="tarjeta">Cobrado en el mes<h2>{euros(total.cobrado)}</h2></div><div className="tarjeta">Pendiente del mes<h2>{euros(total.pendiente)}</h2></div></div>
 {total.vencido>0&&<button className="boton lleno" onClick={()=>filtrar('tarde')}>Deuda vencida acumulada · {euros(total.vencido)}</button>}
 <button className="boton principal lleno" disabled={!d.atletas.length} onClick={()=>iniciar('pago')}>Registrar pago</button>
 <button className="boton lleno" disabled={!d.atletas.length} onClick={()=>iniciar('nuevo')}>Registrar cuota</button>
 <details className="radar-mas tarjeta"><summary>Cobros de los últimos seis meses</summary>
 {meses.map(({m,v})=><button type="button" className="fila-boton lleno" key={m} onClick={()=>{ver(m);filtrar('mes')}}><span className="crece"><span className="fila entre"><b>{m}</b>{euros(v)}</span><meter className="medidor-plan" aria-label="Cobrado" value={v} max={Math.max(1,...meses.map(a=>a.v))}/></span></button>)}</details>
 <label className="campo"><span>Movimientos</span><select value={filtro} onChange={e=>filtrar(e.target.value)}><option value="mes">Cobros y vencimientos del mes</option><option value="todos">Todos los pendientes</option><option value="tarde">Vencidos de todos los meses · {euros(total.vencido)}</option></select></label>
 {!!lista.length&&<details className="tarjeta"><summary>Exportar selección · {lista.length}</summary>
 <p className="chica">El archivo incluye nombres y datos de pago. Guárdalo en un dispositivo privado.</p>
 <button type="button" className="boton lleno" onClick={()=>descargarMovimientos(lista,fecha)}>Descargar CSV</button></details>}
 {!lista.length&&<p>Sin movimientos para esta selección.</p>}
 <ul className="lista">{lista.map(v=><li key={v.id}><button className="fila-boton lleno" onClick={()=>iniciar(v.id)}><span className="crece"><b>{v.nombre}</b><br/>{v.concepto}<br/><small>{v.anulada?'Anulada':v.cobro?'Cobrado '+v.cobro:(v.vence<fecha?'Vencida ':'Vence ')+v.vence}</small></span>{euros(v.centimos)}</button></li>)}</ul>
 {id&&(q||id==='nuevo'||rapido)&&<Dialogo titulo={rapido?'Registrar pago':q?'Editar cuota':'Registrar cuota'} cerrar={()=>abrir('')}><form className="pila" onSubmit={async e=>{
 e.preventDefault();if(enCurso.current)return
 const f=new FormData(e.currentTarget),cliente=q?.cliente??String(f.get('cliente'))
 const datos:Cuota={concepto:String(f.get('concepto')).trim(),centimos:Math.round(Number(f.get('importe'))*100),vence:String(f.get(rapido?'cobro':'vence')),cobro:String(f.get('cobro')),anulada:f.has('anulada')}
 if(!datos.concepto||!d.atletas.some(x=>x.id===cliente))return
 const firma=cliente+JSON.stringify(datos)
 if(!q&&duplicado!==firma&&cuotas(d.atletas).some(v=>!v.anulada&&v.cliente===cliente&&v.centimos===datos.centimos&&(v.vence===datos.vence||!!datos.cobro&&v.cobro===datos.cobro||!v.cobro&&!!datos.cobro&&v.vence.slice(0,7)===datos.cobro.slice(0,7)))){confirmar(firma);return}
 enCurso.current=true;bloquear(true)
 try{if(await d.guardar('nota',q?.id??prefijo+nuevoId(),cliente,{texto:JSON.stringify(datos),at:new Date().toISOString()})){ver((datos.cobro||datos.vence).slice(0,7));filtrar('mes');abrir('')}}finally{enCurso.current=false;bloquear(false)}
 }}>
 <label className="campo"><span>Cliente</span><select required name="cliente" defaultValue={q?.cliente??quien} disabled={!!q}><option value="">Selecciona un cliente</option>{d.atletas.map(x=><option key={x.id} value={x.id}>{x.ficha.nombre}</option>)}</select></label>
 <label className="campo"><span>Concepto</span><input name="concepto" required maxLength={100} pattern=".*\S.*" defaultValue={q?.concepto??'Asesoría mensual'}/></label>
 <label className="campo"><span>Importe en euros</span><input name="importe" type="number" step="0.01" min="0.01" max="99999" required defaultValue={q?q.centimos/100:''}/></label>
 {!rapido&&<label className="campo"><span>Vencimiento</span><input type="date" name="vence" required defaultValue={q?.vence??fecha}/></label>}
 <label className="campo"><span>{rapido?'Fecha de pago':'Fecha de cobro · vacío si está pendiente'}</span><input name="cobro" type="date" max={fecha} required={rapido} defaultValue={rapido?fecha:q?.cobro}/></label>
 {q&&<label className="fila"><input name="anulada" type="checkbox" defaultChecked={q.anulada}/>Anulada · excluir de totales</label>}
 {q&&!q.cobro&&!q.anulada&&<button type="button" className="boton" onClick={e=>{const c=e.currentTarget.form?.elements.namedItem('cobro') as HTMLInputElement;c.value=fecha}}>Marcar cobrada hoy</button>}
 {duplicado&&<p role="alert">Ya hay un movimiento similar. Si corresponde a una cuota pendiente, cierra este formulario y marca la cuota como cobrada. Confirma solo si es otro movimiento.</p>}
 <button disabled={ocupado} className="boton principal">{duplicado?'Confirmar otro movimiento':rapido?'Guardar pago':'Guardar cuota'}</button></form></Dialogo>}
 </div></Lamina>
}
