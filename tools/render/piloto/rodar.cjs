// Con Vite local activo. Exportación fotograma a fotograma del motor real.
const { chromium } = require('playwright')
const fs = require('node:fs')
const [dir,id='sentadilla',modo='carga',angulo='38'] = process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const br=await chromium.launch()
 try{
  const p=await br.newPage()
  const u='http://127.0.0.1:5173/piloto-local'
  await p.route(u,r=>r.fulfill({contentType:'text/html',body:'<html></html>'}))
  await p.goto(u)
  await p.evaluate(async ({id,modo,angulo})=>{
   const [E,M,X,B,C,R,T,V]=await Promise.all(['maniqui/escena','maniqui/motor','maniqui/ejercicios','dominio/biblioteca','dominio/carga','maniqui/rodaje','maniqui/taller','maniqui/vida'].map(q=>import('/src/'+q+'.ts')))
   const ej=B.EJERCICIOS.find(e=>e.id===id),d=X.DEMOS[id],c=await M.cargarCuerpo(),l=document.createElement('canvas'),out=document.createElement('canvas')
   const detalle=modo==='detalle', w=detalle?560:512,h=detalle?560:384
   l.width=out.width=w;l.height=h;out.height=h+(detalle?0:68)
   const motor=new M.Escultura(l,c),ctx=out.getContext('2d')
   motor.ponSala(await M.cargarSala())
   const o=E.oroLados(E.oroDe(ej),d),base={...E.encuadre(c,d,142.5),lente:R.OBJETIVO},vista=E.enmarca(base,+angulo*Math.PI/180,.09,w/h),barra=new V.Barra()
   const pesos=[60,100,142.5,40]
   window.pintar=(i)=>{
    const carga=modo==='carga',j=carga?Math.floor(i/36):0,t=carga?0:i/20,kg=carga?pesos[j]:id==='jalon'?60:100
    const a=E.plantea(c,d,V.momento(t,d.baja,id).k,false,kg,carga?Math.min(1,(i%36)/23.6):1,V.aire(t,d.baja),pesos[Math.max(0,j-1)]??kg)
    let enc={...vista,radio:vista.radio*(carga?1.32:1.04),sala:1,bruma:.48,gesto:V.cara(t),comba:barra.paso(a.r.manos[0].p[1],1/20,kg)}
    if(detalle){
     const centro=[0,7,0];enc={...enc,centro,radio:2.55,giro:Math.PI/2+.12,alza:.03}
     a.piezas=[M.piezaMalla(T.discoHierro(25),centro)]
     a.r=E.plantea(c,d,0).r
     enc.centro=[30,7,0];a.piezas[0].c=enc.centro
    }
    motor.pintar(a.r,a.piezas,o,.62+.35*V.momento(t,d.baja,id).k,enc,E.contrae(c,a.r,o))
    ctx.drawImage(l,0,0)
    if(!detalle){
     ctx.fillStyle='#101317';ctx.fillRect(0,h,w,68)
     ctx.fillStyle='#ff9935';ctx.font='bold 17px sans-serif';ctx.fillText(ej.nombre+'   /   '+String(kg).replace('.',',')+' kg',16,h+25)
     ctx.fillStyle='white';ctx.font='15px sans-serif';ctx.fillText(C.explica(ej,kg),16,h+50,w-32)
    }
    return out.toDataURL('image/jpeg',.94).split(',')[1]
   }
  },{id,modo,angulo})
  const n=modo==='detalle'?1:modo==='carga'?144:modo==='muestra'?4:282
  for(let i=0;i<n;i++){
   const data=await p.evaluate(k=>window.pintar(k),modo==='muestra'?[0,23,48,68][i]:i)
   fs.writeFileSync(dir+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
  }
 }finally{await br.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
