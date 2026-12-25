import { describe, expect, it } from 'vitest'
import { EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { DE_DISCOS, explica, formaDe, montaje, pasador, PLACAS, porLado } from '../src/dominio/carga.ts'

const ej = (id: string) => EJERCICIOS.find((e) => e.id === id)!
describe('la carga que se enseña es la que pone el atleta', () => {
  it('reparte los discos de mayor a menor y suma lo que debe', () => {
    expect(montaje(87.5, 20)).toEqual({ discos: [25, 5, 2.5, 1.25], falta: 0 })
    for (let kg = 20; kg <= 260; kg += 2.5) expect(montaje(kg, 20).discos.reduce((a, b) => a + b, 0) * 2 + 20).toBeCloseTo(kg)
  })
  it('avisa de lo que no sale con discos', () => { expect(porLado(1)).toEqual({ discos: [], falta: 1 }); expect(explica(ej('press-banca'), 61)).toBe('Barra de 20 kg y 20 por lado. Faltan 1 kg que no salen con discos') })
  it('el pasador cae en una placa que existe y lo más cerca posible', () => { for (let kg = 1; kg <= 200; kg++) { const { salto, placa } = pasador(kg); expect(placa).toBeGreaterThanOrEqual(1); expect(placa).toBeLessThanOrEqual(PLACAS); if (kg >= 3) expect(Math.abs(salto * placa - kg)).toBeLessThanOrEqual(salto / 2) } })
  it('lo dice según el material', () => {
    expect(explica(ej('press-banca'), 100)).toBe('Barra de 20 kg y 25 + 15 por lado')
    expect(explica(ej('curl-ez'), 30)).toBe('Barra de 10 kg y 10 por lado')
    expect(explica(ej('press-banca'), 20)).toBe('Solo la barra de 20 kg')
    expect(explica(ej('prensa'), 200)).toBe('4 × 25 por lado, sin contar la máquina')
    expect(explica(ej('remo-t'), 45)).toBe('Discos de 25 + 20')
    expect(explica(ej('press-inclinado-manc'), 22)).toBe('Una mancuerna de 22 kg en cada mano')
    expect(explica(ej('remo-manc'), 30)).toBe('Una mancuerna de 30 kg')
    expect(explica(ej('jalon'), 55)).toBe('Pasador en 55 kg')
    expect(explica(ej('dominadas'), 0)).toBe('Tu propio peso, sin lastre')
    expect(explica(ej('plancha'), 0)).toBe('')
  })
  it('las máquinas de discos existen y todo lo demás sabe cómo se carga', () => { for (const id of DE_DISCOS) expect(ej(id)?.equipo, id).toBe('máquina'); for (const e of EJERCICIOS) if (!['peso corporal', 'suspensión', 'pesa rusa'].includes(e.equipo)) expect(formaDe(e), e.id).not.toBeNull() })
})
