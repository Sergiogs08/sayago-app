import { expect, test } from 'vitest'
import { ALIMENTOS, EJERCICIOS } from '../src/dominio/biblioteca.ts'
import { expediente } from '../src/dominio/analisis.ts'
import { datosDemo } from '../src/datos/demo.ts'
import { efecto, lineas } from '../src/dominio/efecto.ts'
import { informe } from '../src/dominio/informe.ts'
import { cuentas, describe as dice, finPrueba, medir, partida, pruebas } from '../src/dominio/laboratorio.ts'
import { aTi, perfil } from '../src/dominio/perfil.ts'
import { videosDe } from '../src/dominio/notas.ts'

const REF = '2026-12-23', D = datosDemo(REF), EJ = new Map(EJERCICIOS.map((e) => [e.id, e])), AL = new Map(ALIMENTOS.map((e) => [e.id, e])), de = (id: string) => expediente(id, D.registros.filter((r) => r.atletaId === id), REF)!

test('el perfil dice siempre de dónde sale cada cosa y qué puede engañar', () => {
  for (const id of ['a01', 'a02', 'a05', 'a06', 'a09', 'a12']) for (const r of perfil(de(id), EJ, AL, REF)) {
    if (r.cobertura === 'sin') { expect(r.falta, r.id).toBeTruthy(); expect(r.dice).toBe('') } else { expect(r.dice, r.id).not.toMatch(/NaN|undefined|Infinity/); expect([r.con, r.ojo, r.periodo].every(Boolean), r.id).toBe(true); expect(r.datos.length).toBeGreaterThan(0) }
    expect(JSON.stringify(r)).not.toMatch(/NaN|undefined|causado por|lesión|diagnóst/i)
  }
})
test('sin datos no inventa nada', () => {
  const x = expediente('z', [{ clase: 'atleta', id: 'z', atletaId: 'z', at: 1, autor: 'p', datos: { nombre: 'Zoe', nivel: 'principiante', fase: 'volumen', objetivo: '', alta: REF, ritmo: [0, 0.3], volumen: {}, pasos: 8000, activo: true } }] as never, REF)!
  expect(perfil(x, EJ, AL, REF).every((r) => r.cobertura === 'sin')).toBe(true); const b = partida(x, EJ, AL, REF); expect(b).toMatchObject({ kcal: null, series: 0, mantiene: null }); expect(cuentas(b, { semanas: 4 })).toEqual([{ t: 'Pasos al día', v: '8.000' }])
})
test('el laboratorio hace cuentas exactas y avisa de lo que se sale', () => {
  const b = { kcal: 2000, p: 160, h: 200, g: 60, pasos: 8000, cardio: null, series: 60, dias: 4, rir: 2, mins: 60, peso: 80, mantiene: { kcal: 2500, mas: 100 }, musculos: { dorsal: 12, biceps: 6 } } as const, v = (o: object, t: string) => cuentas(b, { semanas: 4, ...o }, { dorsal: [10, 14] }).find((q) => q.t === t)
  expect(v({ kcal: -200 }, 'Energía')).toEqual({ t: 'Energía', v: '1.800 kcal al día, 23 por kilo', ojo: true }); expect(v({}, 'Frente a lo que gasta')!.v).toBe('De 400 a 600 kcal de menos al día')
  expect(v({ volumen: 120 }, 'Series por semana')!.v).toBe('72, 18 por sesión en 4 días'); expect(v({ volumen: 150, musculo: 'dorsal' }, 'Series por semana')!.v).toBe('66, 17 por sesión en 4 días'); expect(v({ volumen: 150 }, 'Músculos fuera de su rango')).toMatchObject({ v: '1', ojo: true }); expect(v({ kcal: -1000, p: 100 }, 'Hidratos y grasa')).toMatchObject({ ojo: true }); expect(v({ dias: 3 }, 'Duración de cada sesión')!.v).toBe('Unos 80 minutos')
  expect(dice({ semanas: 4, kcal: -200, pasos: 2000, rir: 1.5 }, () => '')).toBe('−200 kcal al día, +2.000 pasos al día, RIR 1,5'); expect(dice({ semanas: 4 }, () => '')).toBe('Seguir igual')
})
test('una prueba se mide con su propia duración y una rota se ignora', () => {
  const x = de('a10'), [p] = pruebas(x.notas); expect(p!.que).toContain('deltoides'); expect(finPrueba(p!)).toBe('2026-12-21'); const e = medir(x, p!, REF, EJ)!; expect(e.antes.dias).toBe(28); expect(e.despues.hasta <= '2026-12-20').toBe(true); expect(lineas(e).length).toBeGreaterThan(3)
  expect(pruebas([{ id: 'prueba-v1-1', at: '', texto: '{"opcion":{}}' }, { id: 'prueba-v1-2', at: '', texto: 'no' }, { id: 'otra', at: '', texto: '{}' }])).toEqual([])
})
test('antes y después: nada en la primera semana, y con límites dichos', () => {
  const x = de('a07'); expect(efecto(x, '2026-12-20', REF, EJ)).toBeNull(); const e = efecto(x, '2026-12-10', REF, EJ)!; expect(e.limites).toContain('Solo han pasado 13 días.'); expect(e.antes.hasta < e.despues.desde).toBe(true)
})
test('aplazar una señal deja de pedir atención, pero no la esconde', () => {
  const rs = D.registros.filter((r) => r.atletaId === 'a02'), a = informe(de('a02'), EJ, AL, REF), n = [...rs]; expect(a.estado).toBe('alerta')
  for (const clave of ['estancamiento', 'fatiga', 'adherencia', 'peso', 'molestia', 'inf:fin']) n.push({ clase: 'aplazada', id: 'x' + clave, atletaId: 'a02', at: 1, autor: 'p', datos: { clave, hasta: '2026-12-30' } } as never)
  const b = informe(expediente('a02', n, REF)!, EJ, AL, REF); expect(b.estado).not.toBe('alerta'); expect(b.senales.length).toBe(a.senales.length); expect(b.senales.at(-1)!.hasta).toBe('2026-12-30')
})
test('un vídeo contestado antes de llegar sigue pendiente', () => {
  const v = { id: 'v', atletaId: 'a', autorId: 'a', texto: '', creado: '2026-12-20T10:00:00Z', leido: null, adjunto: { tipo: 'video', ruta: 'r' } }, m = { id: 'm', atletaId: 'a', autorId: 'p', texto: 'ok', creado: '2026-12-20T09:00:00Z', leido: null }
  expect(videosDe({ notas: [] }, [m, v] as never, 'p')[0]!.estado).toBe('pendiente'); expect(videosDe({ notas: [{ id: 'video-v1-v', texto: 'otra', at: '' }] }, [v, { ...m, creado: '2026-12-21T09:00:00Z' }] as never, 'p')[0]!.estado).toBe('otra')
})
test('lo que lee el asesorado sobre sí mismo le habla de tú', () => {
  const pares: [string, string][] = [['Avanza más en gemelo (+3,3 % al mes) que en pecho (+2,1 % al mes).', 'Avanzas más en gemelo (+3,3 % al mes) que en pecho (+2,1 % al mes).'], ['Cumple igual toda la semana.', 'Cumples igual toda la semana.'], ['Hace 1,2 repeticiones más cuando duerme 7 h o más.', 'Haces 1,2 repeticiones más cuando duermes 7 h o más.'], ['Falla sobre todo los lunes: hace 3 de 8.', 'Fallas sobre todo los lunes: haces 3 de 8.'], ['En pecho ha avanzado más con menos series.', 'En pecho has avanzado más con menos series.'], ['Si come algo y no lo apunta, su gasto real es mayor.', 'Si comes algo y no lo apuntas, tu gasto real es mayor.'], ['Energía con la que se mantiene', 'Energía con la que te mantienes'], ['Cómo le sienta el volumen', 'Cómo te sienta el volumen']]
  for (const [a, b] of pares) expect(aTi(a)).toBe(b)
})
