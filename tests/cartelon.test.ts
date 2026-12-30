import { expect, test } from 'vitest'
import { parte } from '../src/ui/Cartelon.tsx'
test('el cartel parte los nombres sin perder ni una palabra', () => {
  expect(parte('Torso A')).toEqual({ ls: ['Torso'], letra: 'A' }); expect(parte('Pecho y tríceps').ls).toEqual(['Pecho', 'y tríceps']); expect(parte('Hoy descansas').ls).toEqual(['Hoy', 'descansas']); expect(parte('Pierna B, hecho').ls).toEqual(['Pierna B,', 'hecho'])
  for (const t of ['Tu plan está en camino', 'Empuje pesado con hombro y tríceps', 'Full body', 'Espalda', 'Series de 400 m en pista 2']) { const { ls, letra } = parte(t); expect([...ls, letra].filter(Boolean).join(' ')).toBe(t); expect(ls.length).toBeLessThanOrEqual(3) }
})
