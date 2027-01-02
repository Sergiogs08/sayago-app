import { describe,it,expect } from 'vitest'
import { interpretar, destino, sinMejora, reparto } from '../src/dominio/consultasRadar.ts'
import type { DiaRutina } from '../src/dominio/tipos.ts'
describe('Consultas privadas de Radar',()=>{
  const ejemplos:Record<string,string>={
    'Prepárame las revisiones del sábado':'revision','¿Quién lleva dos semanas sin progresar?':'progreso',
    '¿A quién le termina el mesociclo este mes?':'fin','Prepara el siguiente bloque respetando sus preferencias':'bloque',
    '¿Qué clientes necesitan que les escriba hoy?':'hablar','Adapta su rutina de cinco a cuatro días manteniendo sus prioridades':'dias',
    'Enséñame únicamente los casos que requieren una decisión mía':'turno','Vídeos':'tecnica','Primer plan':'alta','Pagos':'pagos','Resumen':'ficha','Borrar todos':'desconocido','':'desconocido'
  }
  for(const [q,t] of Object.entries(ejemplos))it(q||'vacío',()=>expect(interpretar(q)).toBe(t))
  it('toma los días de destino',()=>expect(destino('de cinco a cuatro días')).toBe(4))
  const marca=(dia:number,rm:number,fiable=true)=>({fecha:'2027-01-'+String(dia).padStart(2,'0'),rm,fiable})
  const medir=(...p:ReturnType<typeof marca>[])=>sinMejora(p,'2027-01-01','2027-01-08','2027-01-14')
  it('exige días distintos en ambas semanas',()=>{
    expect(medir(marca(1,100),marca(2,100),marca(7,100))).toBe(null)
    expect(medir(marca(2,100),marca(2,100),marca(9,99))).toBe(null)
    expect(medir(marca(2,100),marca(6,100,false),marca(9,99))).toBe(null)
  })
  it('ignora mejoras, fechas futuras y muestras no fiables',()=>{
    expect(medir(marca(1,100),marca(7,99),marca(8,101))).toBe(null)
    expect(medir(marca(1,100),marca(7,99),marca(8,100),marca(11,111,false),marca(15,104))).toEqual({antes:100,ahora:100})
  })
  const dias:DiaRutina[]=Array.from({length:5},(_,i)=>({id:String(i),nombre:'Sesión',dia:i+1,items:[{id:String(i),ejercicioId:String(i),series:3,repMin:6,repMax:8,rir:2,descanso:90}]}))
  it('conserva los ejercicios y el original',()=>{
    const antes=JSON.stringify(dias), g=reparto(dias,4)!
    expect(g.length).toBe(4)
    expect(g.flat().map(a=>a.id).sort()).toEqual(['0','1','2','3','4'])
    expect(JSON.stringify(dias)).toBe(antes)
  })
  it('no inventa días vacíos ni duplica movimientos',()=>{
    expect(reparto(dias,6)).toBe(null)
    expect(reparto(dias,0)).toBe(null)
    expect(reparto([dias[0],dias[0]],1)).toBe(null)
  })
})
