import { gira } from '../src/maniqui/mates.ts'
import { describe, expect, it } from 'vitest'
import { barraDe, montaje } from '../src/dominio/carga.ts'
import { cambio } from '../src/maniqui/cambio.ts'
import { barra, conCarga, cuerno } from '../src/maniqui/material.ts'

const fila = (kg: number) => montaje(kg, barraDe(kg)).discos
describe('montaje visible', () => {
  for (const [kg, discos] of [[60,[20]], [100,[25,15]], [142.5,[25,25,10,1.25]], [40,[10]], [15,[2.5]], [20,[]]] as const) {
    it('coincide con la barra de ' + kg, () => {
      expect(fila(kg)).toEqual(discos)
      const piezas = conCarga(kg, () => barra([0,0,0]))
      for (const lado of [-1,1]) {
        const ds = piezas.filter(p=>p.c[0]*lado>0 && p.g?.clave.startsWith('disco'))
        for (const p of ds) expect(gira(p.q,[0,1,0])[1]).toBeCloseTo(1)
        expect(ds.map(p=>p.g?.clave)).toEqual(discos.map(d=>'disco'+d))
      }
    })
  }
  it('mantiene el primer 25, retira cierre y 15 y monta el resto en orden', () => {
    const estados = Array.from({length:7},(_,i)=>cambio(fila(100),fila(142.5),true,i/6).piezas)
    expect(estados[0]).toEqual([25,15,0])
    expect(estados.at(-1)).toEqual([25,25,10,1.25,0])
    expect(estados.every(ds=>ds[0]===25)).toBe(true)
    expect(cambio(fila(142.5),fila(40),true,.18).piezas).toEqual([25,25,10,1.25])
  })
  it('el cuerno de la prensa usa el reparto por lado sin barra',()=>{
    const ds=conCarga(100,()=>cuerno([0,0,0],[1,0,0])).slice(1)
    expect(ds.map(p=>p.g?.clave)).toEqual(['disco25','disco25'])
  })
})

import { CICLO, momento } from '../src/maniqui/vida.ts'
import { torre } from '../src/maniqui/material.ts'
describe('continuidad del piloto', () => {
  for (const id of ['sentadilla', 'prensa', 'jalon']) it(id + ' cierra sin saltos', () => {
    const fase = (t: number) => momento(t, id !== 'jalon', id).k
    for (let i=0;i<470;i++) {
      const t=i/100
      expect(fase(t)).toBeCloseTo(fase(t+CICLO), 7)
      expect(Math.abs(fase(t) - fase(t+.01))).toBeLessThan(.025)
    }
  })
  it('el pasador sale, cambia de nivel y vuelve con las placas', () => {
    const pin = (t:number) => conCarga(60,()=>torre(0,0),t,50).find(p=>p.g?.clave==='pinPila')!
    expect(pin(0).c[2]).toBe(pin(1).c[2])
    expect(pin(.5).c[2]).toBeGreaterThan(pin(0).c[2])
    expect(pin(0).c[1]).toBeGreaterThan(pin(1).c[1])
    expect(pin(1).sube).toBe(2.6)
  })
})
