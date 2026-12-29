import { describe, expect, it } from 'vitest'
import { molestia } from '../src/dominio/molestia'

describe('molestias', () => {
  it('decir que no hay nada no es una molestia', () => {
    for (const t of ['', '  ', '-', 'no', 'No.', 'Ninguna', 'ninguna.', 'Nada', 'NADA!', 'Sin molestias', 'sin dolor', 'Ninguna, todo bien', 'No tengo', 'no he tenido ninguna molestia esta semana', 'Todo bien, gracias', 'Ninguna molestia', 'ningún dolor', 'n/a', 'Nada que destacar', undefined, null]) expect(molestia(t), String(t)).toBe('')
  })
  it('ante la duda se enseña entera', () => {
    for (const t of ['Me molesta el hombro', 'No puedo levantar el brazo', 'No, pero la rodilla cruje', 'Ninguna salvo el codo', 'El hombro ya no me duele', 'nada grave, un pinchazo', 'lumbar']) expect(molestia(` ${t} `)).toBe(t)
  })
})
