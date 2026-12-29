import { expect, test } from 'vitest'
import { tramo } from './jornada.ts'

test('la sesión prevalece sobre la hora',()=>{
 expect(tramo(22, true, false)).toBe('Mientras entrenas')
 expect(tramo(22, false, true)).toBe('Después de entrenar')
 expect(tramo(22, false, false)).toBe('Antes de acostarte')
 expect(tramo(14, false, false)).toBe('Esta tarde')
 expect(tramo(9, false, false)).toBe('Esta mañana')
})
