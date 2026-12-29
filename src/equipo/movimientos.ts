type Movimiento={nombre:string;concepto:string;centimos:number;vence:string;cobro:string;anulada:boolean}
function celda(s:string){
  const texto=s.replace(/[\r\n\t]/g,' ')
  return '"'+(/^\s*[=+@-]/.test(texto)?"'":"")+texto.replaceAll('"','""')+'"'
}
export function csvMovimientos(lista:Movimiento[],fecha:string){
  return '\uFEFF'+[['Cliente','Concepto','Importe EUR','Vencimiento','Cobro','Estado'],
    ...lista.map(v=>[v.nombre,v.concepto,(v.centimos/100).toFixed(2).replace('.',','),v.vence,v.cobro,
      v.anulada?'Anulada':v.cobro?'Cobrada':v.vence<fecha?'Vencida':'Pendiente'])
  ].map(fila=>fila.map(celda).join(';')).join('\r\n')
}
export function descargarMovimientos(lista:Movimiento[],fecha:string){
  const url=URL.createObjectURL(new Blob([csvMovimientos(lista,fecha)],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download='SAYAGO-movimientos-'+fecha+'.csv'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
