/* Pruebas contra un Supabase local de verdad (npx supabase start). No usa simulaciones:
   entra con cuentas distintas y ataca la API directamente, como haría alguien con la clave pública. */
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import pg from 'pg'
import { MAX_AUDIO, validar } from '../src/dominio/validar.ts'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

const estado = Object.fromEntries(execSync('npx supabase status -o env 2>/dev/null').toString().split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replaceAll('"', '')]))
const URL_ = estado.API_URL!, CLAVE = estado.PUBLISHABLE_KEY ?? estado.ANON_KEY!
const bd = new pg.Client({ connectionString: estado.DB_URL })
const nuevo = () => createClient(URL_, CLAVE, { auth: { persistSession: false, autoRefreshToken: false } })
const HASH = 'a'.repeat(64), CONTRASENA = 'una clave larga'

type Cuenta = { c: SupabaseClient; id: string; correo: string }
async function alta(codigo: string, correo: string): Promise<Cuenta> {
  const c = nuevo()
  const { data, error } = await c.auth.signUp({ email: correo, password: CONTRASENA, options: { data: { codigo } } })
  if (error) throw error
  return { c, id: data.user!.id, correo }
}
const rpc = async (c: SupabaseClient, f: string, a: Record<string, unknown> = {}) => { const { data, error } = await c.rpc(f, a); if (error) throw new Error(error.message); return data }
const sinc = (x: Cuenta, ops: unknown[] = [], desde = 0) => rpc(x.c, 'sincronizar', { desde, operaciones: ops.map((o) => ({ opId: randomUUID(), at: Date.now(), ...(o as object) })) })
const plan = (atletaId: string, id: string, extra = {}) => ({ tipo: 'guardar', clase: 'plan', id, atletaId, datos: { tipo: 'rutina', estado: 'borrador', version: 0, motivo: 'Subimos volumen de espalda', contenido: { nombre: 'R', dias: [{ id: 'd', items: [{ id: 'i' }] }] }, ...extra } })
const ver = (r: { cambios: { id: string; borrado?: boolean; datos: Record<string, unknown> }[] }, id: string) => r.cambios.find((x) => x.id === id)
const espera = async (f: () => boolean, ms = 8000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await new Promise((r) => setTimeout(r, 50)); return f() }

let coach: Cuenta, otro: Cuenta, ana: Cuenta, beto: Cuenta, codigoAna: string

beforeAll(async () => {
  await bd.connect()
  await bd.query("delete from auth.users where id in (select a.id from public.perfiles a join auth.users p on p.id = a.preparador_id where p.email like '%.test')")
  await bd.query("delete from auth.users where email like '%.test'; delete from public.invitaciones")
  const c1 = (await bd.query("select privado.invitar_preparador('Preparador Prueba') c")).rows[0].c
  coach = await alta(c1, 'coach@prueba.test')
  const c2 = 'OTRO-PREP-ARAD-OR23-4567'
  await bd.query("insert into public.invitaciones (nombre, codigo_hash, caduca) values ('Otro', privado.huella($1), now() + interval '1 day')", [c2])
  otro = await alta(c2, 'otro@prueba.test')
  await expect(rpc(coach.c, 'crear_invitacion', { nombre: 'Sin responsable' })).rejects.toThrow(/responsable/)
  await rpc(coach.c, 'fijar_responsable', { nombre: 'Preparador Prueba', correo: 'contacto@prueba.test' }); await rpc(otro.c, 'fijar_responsable', { nombre: 'Otro Preparador', correo: 'otro@prueba.test' })
  codigoAna = await rpc(coach.c, 'crear_invitacion', { nombre: 'Ana Ficticia', ficha: { fase: 'volumen' } })
  ana = await alta(codigoAna, 'ana@prueba.test')
  beto = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Beto Ficticio' }), 'beto@prueba.test')
}, 60000)
afterAll(async () => { for (const x of [coach, otro, ana, beto]) await x?.c.removeAllChannels(); await bd.end() })

describe('acceso', () => {
  test('sin invitación, con una inventada o ya usada no se crea cuenta', async () => {
    for (const codigo of ['', 'AAAA-BBBB-CCCC-DDDD-EEEE', codigoAna]) await expect(alta(codigo, 'intruso@prueba.test')).rejects.toThrow()
    expect((await bd.query("select 1 from auth.users where email='intruso@prueba.test'")).rowCount).toBe(0)
  })
  test('alta directa: exige invitación, vale una vez, admite usuario y no deja elegir rol', async () => {
    const c = nuevo(), crear = (codigo: string, correo: string, clave = CONTRASENA) => rpc(c, 'crear_cuenta', { codigo, correo, clave }) as Promise<string>
    await expect(crear('AAAA-BBBB-CCCC-DDDD-EEEE', 'nadie')).rejects.toThrow(/INVITACION/)
    const codigo = await rpc(coach.c, 'crear_invitacion', { nombre: 'Dani Ficticio', ficha: { rol: 'preparador' } })
    await expect(crear(codigo, 'dani', 'corta')).rejects.toThrow(/10 caracteres/)
    await expect(crear(codigo, 'da ni')).rejects.toThrow(/usuario/)
    await expect(crear(codigo, 'ana@prueba.test')).rejects.toThrow(/ya tiene una cuenta/)
    expect(await crear(codigo, ' Dani ')).toBe('dani@sayago.invalid')
    await expect(crear(codigo, 'dani2')).rejects.toThrow(/INVITACION/)
    const { data, error } = await c.auth.signInWithPassword({ email: 'dani@sayago.invalid', password: CONTRASENA }); expect(error).toBeNull()
    expect((await bd.query('select rol, preparador_id from public.perfiles where id=$1', [data.user!.id])).rows[0]).toEqual({ rol: 'atleta', preparador_id: coach.id })
    await rpc(c, 'eliminar_cliente', { atleta: data.user!.id })
  })
  test('no se puede elegir el rol al registrarse', async () => {
    const codigo = await rpc(coach.c, 'crear_invitacion', { nombre: 'Listo', ficha: { rol: 'preparador' } }), c = nuevo()
    const { data } = await c.auth.signUp({ email: 'listo@prueba.test', password: CONTRASENA, options: { data: { codigo, rol: 'preparador', preparador_id: null } } })
    expect((await bd.query('select rol, preparador_id from public.perfiles where id=$1', [data.user!.id])).rows[0]).toEqual({ rol: 'atleta', preparador_id: coach.id })
    await rpc(c, 'eliminar_cliente', { atleta: data.user!.id })
  })
  test('el cliente queda vinculado a su preparador y solo ve a este', async () => {
    const { data } = await ana.c.from('perfiles').select('id')
    expect(data!.map((x) => x.id).sort()).toEqual([ana.id, coach.id].sort())
    expect((await otro.c.from('perfiles').select('id')).data).toEqual([{ id: otro.id }])
  })
  test('un cliente no puede invitar ni crear códigos de acceso', async () => {
    await expect(rpc(ana.c, 'crear_invitacion', { nombre: 'X' })).rejects.toThrow()
    await expect(rpc(ana.c, 'crear_recuperacion', { atleta: beto.id })).rejects.toThrow()
    await expect(rpc(otro.c, 'crear_recuperacion', { atleta: ana.id })).rejects.toThrow()
  })
  test('sin sesión no se lee nada', async () => {
    for (const t of ['perfiles', 'registros', 'mensajes', 'invitaciones', 'consentimientos', 'auditoria', 'pulsos']) expect((await nuevo().from(t).select('*')).data ?? []).toEqual([])
    await expect(rpc(nuevo(), 'sincronizar', { desde: 0, operaciones: [] })).rejects.toThrow()
  })
  test('la huella de las invitaciones no se puede leer', async () => { expect((await coach.c.from('invitaciones').select('codigo_hash')).error).toBeTruthy() })
})

describe('consentimiento', () => {
  test('el responsable solo lo cambia el preparador, y cada cliente ve el suyo', async () => {
    await expect(rpc(ana.c, 'fijar_responsable', { nombre: 'Ana Intrusa', correo: 'ana@prueba.test' })).rejects.toThrow()
    await expect(rpc(coach.c, 'fijar_responsable', { nombre: 'Preparador', correo: 'no-es-correo' })).rejects.toThrow(/correo/)
    await expect(rpc(nuevo(), 'ver_responsable')).rejects.toThrow()
    expect((await ana.c.from('responsables').select('*')).data ?? []).toEqual([])
    expect((await rpc(ana.c, 'ver_responsable')).correo).toBe('contacto@prueba.test'); expect((await rpc(otro.c, 'ver_responsable')).nombre).toBe('Otro Preparador')
  })
  test('sin consentimiento no se guardan ni se ven datos; al darlo aparece la ficha', async () => {
    const r = await sinc(coach, [plan(ana.id, 'p0')])
    expect(r.rechazadas[0].motivo).toMatch(/consentimiento/)
    expect(r.cambios).toEqual([])
    for (const x of [ana, beto]) await rpc(x.c, 'aceptar_consentimiento', { version: '1', texto_sha256: HASH })
    const f = ver(await sinc(ana), ana.id)
    expect(f!.datos).toMatchObject({ nombre: 'Ana Ficticia', fase: 'volumen' })
  })
  test('cobros, decisiones, pruebas y estado de los vídeos: solo los lee el preparador', async () => {
    const ids = ['cobro-v1-', 'cuota-v1-', 'decision-v1-', 'prueba-v1-', 'video-v1-'].map((p) => p + ana.id + (p.startsWith('cuota') ? '-2026-12-31' : ''))
    const nota = (id: string, atletaId = ana.id) => ({ tipo: 'guardar', clase: 'nota', id, atletaId, datos: { texto: '{"centimos":6000}', at: new Date().toISOString() } })
    const r = await sinc(coach, ids.map((id) => nota(id))); for (const id of ids) expect(ver(r, id), id).toBeTruthy()
    for (const quien of [ana, beto, otro]) { const q = await sinc(quien); for (const id of ids) expect(ver(q, id), id).toBeUndefined(); expect(JSON.stringify((await quien.c.from('registros').select('*').in('id', ids)).data ?? [])).toBe('[]') }
    // ni escribirlas ni borrarlas, aunque se conozca el identificador
    for (const quien of [ana, beto, otro]) { const q = await sinc(quien, [nota(ids[1]!), { tipo: 'borrar', clase: 'nota', id: ids[1], atletaId: ana.id }]).catch(() => null); expect(q === null || JSON.stringify(q).includes('error') || JSON.stringify(q).includes('rechaz')).toBe(true) }
    expect((await bd.query('select count(*)::int n from public.registros where id = any($1) and not borrado and datos->>\'texto\' = $2', [ids, '{"centimos":6000}'])).rows[0].n).toBe(5)
    // el mismo cobro desde dos dispositivos es uno
    await sinc(coach, [nota(ids[1]!)]); expect((await bd.query('select count(*)::int n from public.registros where id = $1', [ids[1]])).rows[0].n).toBe(1)
  })
  test('retirarlo corta el acceso del preparador, y volver a darlo lo repone aunque ya estuviera al día', async () => {
    const antes = await sinc(coach)
    await rpc(beto.c, 'retirar_consentimiento')
    expect((await coach.c.from('registros').select('id').eq('atleta_id', beto.id)).data).toEqual([])
    expect((await sinc(coach)).atletas.find((a: { id: string }) => a.id === beto.id).consiente).toBe(false)
    await expect(rpc(coach.c, 'exportar_cliente', { atleta: beto.id })).rejects.toThrow()
    await rpc(beto.c, 'aceptar_consentimiento', { version: '1', texto_sha256: HASH })
    expect(ver(await sinc(coach, [], antes.seq), beto.id)).toBeTruthy()
  })
})

describe('permisos por fila', () => {
  beforeAll(async () => {
    const r = await sinc(coach, [plan(ana.id, 'borrador-ana'), plan(ana.id, 'activo-ana'), { tipo: 'aprobar', id: 'activo-ana', atletaId: ana.id }, { tipo: 'guardar', clase: 'nota', id: 'nota-ana', atletaId: ana.id, datos: { texto: 'privada' } }, plan(beto.id, 'activo-beto'), { tipo: 'aprobar', id: 'activo-beto', atletaId: beto.id }])
    expect(r.rechazadas).toEqual([])
  })
  test('el cliente ve su plan aprobado, nunca borradores ni notas internas', async () => {
    const r = await sinc(ana), ids = r.cambios.map((x: { id: string }) => x.id)
    expect(ids).toContain('activo-ana'); expect(ids).not.toContain('borrador-ana'); expect(ids).not.toContain('nota-ana'); expect(ids).not.toContain('activo-beto')
    const directo = (await ana.c.from('registros').select('id')).data!.map((x) => x.id)
    expect(directo.sort()).toEqual(ids.sort())
  })
  test('un cliente no lee datos de otro aunque los pida por su identificador', async () => {
    expect((await ana.c.from('registros').select('*').eq('atleta_id', beto.id)).data).toEqual([])
    expect((await ana.c.from('perfiles').select('*').eq('id', beto.id)).data).toEqual([])
    expect((await ana.c.from('consentimientos').select('*').eq('perfil_id', beto.id)).data).toEqual([])
    for (const f of ['exportar_cliente', 'eliminar_cliente']) await expect(rpc(ana.c, f, { atleta: beto.id })).rejects.toThrow()
  })
  test('nadie escribe directamente en las tablas', async () => {
    for (const x of [ana, coach]) for (const t of ['registros', 'perfiles', 'mensajes', 'consentimientos', 'invitaciones', 'auditoria', 'pulsos']) {
      const col = t === 'registros' ? 'espacio' : t === 'mensajes' ? 'atleta_id' : t === 'perfiles' || t === 'invitaciones' || t === 'auditoria' ? 'id' : 'perfil_id'
      expect((await x.c.from(t).insert({ [col]: beto.id } as never)).error, t).toBeTruthy()
      expect((await x.c.from(t).update({ [col]: beto.id } as never).not(col, 'is', null)).error, t).toBeTruthy()
      expect((await x.c.from(t).delete().not(col, 'is', null)).error, t).toBeTruthy()
    }
  })
  test('el cliente no puede escribir en nombre de otro, ni crear, aprobar o cambiar planes', async () => {
    const r = await sinc(ana, [
      { tipo: 'guardar', clase: 'sesion', id: 's-x', atletaId: beto.id, datos: { inicio: 1, series: {} } },
      plan(ana.id, 'mio'), { tipo: 'aprobar', id: 'borrador-ana', atletaId: ana.id }, { tipo: 'descartar', id: 'borrador-ana', atletaId: ana.id },
      { tipo: 'guardar', clase: 'atleta', id: ana.id, atletaId: ana.id, datos: { nombre: 'Hackeada' } },
      { tipo: 'guardar', clase: 'tarea', id: 't-x', atletaId: ana.id, datos: {} }, { tipo: 'borrar', id: 'activo-ana', atletaId: ana.id },
      { tipo: 'guardar', clase: 'ejercicio', id: 'e-x', datos: {} }, { tipo: 'guardar', clase: 'sesion', id: 'activo-ana', atletaId: ana.id, datos: {} },
    ])
    expect(r.rechazadas).toHaveLength(9)
  })
  test('otro preparador no ve ni toca a mis clientes', async () => {
    expect((await sinc(otro, [plan(ana.id, 'intruso'), { tipo: 'aprobar', id: 'borrador-ana', atletaId: ana.id }])).rechazadas).toHaveLength(2)
    expect((await otro.c.from('registros').select('*')).data).toEqual([])
    await expect(rpc(otro.c, 'exportar_cliente', { atleta: ana.id })).rejects.toThrow()
    await expect(rpc(otro.c, 'eliminar_cliente', { atleta: ana.id })).rejects.toThrow()
  })
  test('las funciones internas no se pueden llamar desde fuera', async () => { for (const f of ['aplicar', 'yo', 'invitar_preparador', 'al_registrarse']) expect((await ana.c.schema('privado').rpc(f)).error).toBeTruthy() })
})

describe('asignaciones y planes', () => {
  test('aprobar archiva el anterior, numera la versión y exige motivo y contenido', async () => {
    const r = await sinc(coach, [plan(ana.id, 'v2'), { tipo: 'aprobar', id: 'v2', atletaId: ana.id }, plan(ana.id, 'mudo', { motivo: 'x' }), { tipo: 'aprobar', id: 'mudo', atletaId: ana.id }, plan(ana.id, 'vacio', { contenido: { dias: [] } }), { tipo: 'aprobar', id: 'vacio', atletaId: ana.id }, plan(ana.id, 'v2')])
    expect(r.rechazadas.map((x: { motivo: string }) => x.motivo)).toEqual([expect.stringMatching(/motivo/), expect.stringMatching(/vacío/), expect.stringMatching(/aprobado no se modifica/)])
    const a = await sinc(ana)
    expect(ver(a, 'v2')!.datos).toMatchObject({ estado: 'activo', version: 2 }); expect(ver(a, 'activo-ana')!.datos.estado).toBe('anterior')
  })
  test('una dieta y una rutina pueden estar activas a la vez', async () => {
    const r = await sinc(coach, [plan(ana.id, 'dieta', { tipo: 'dieta', contenido: { dias: [{ comidas: [{ items: [{ id: 'arroz' }] }] }] } }), { tipo: 'aprobar', id: 'dieta', atletaId: ana.id }])
    expect(r.rechazadas).toEqual([]); expect(ver(await sinc(ana), 'v2')!.datos.estado).toBe('activo')
  })
  test('una dieta flexible se aprueba solo con objetivo, sin comidas', async () => {
    const dt = (id: string, dias: object[]) => plan(ana.id, id, { tipo: 'dieta', contenido: { modo: 'flexible', dias } }), ap = (id: string) => ({ tipo: 'aprobar', id, atletaId: ana.id })
    const r = await sinc(coach, [dt('flex0', [{ comidas: [], meta: { kcal: 0 } }]), ap('flex0'), dt('flex', [{ comidas: [], meta: { kcal: 2400, p: 160, h: 280, g: 70 } }]), ap('flex')])
    expect(r.rechazadas).toHaveLength(1); const a = await sinc(ana); expect(ver(a, 'flex')!.datos.estado).toBe('activo'); expect(ver(a, 'dieta')!.datos.estado).toBe('anterior')
  })
  test('el preparador asigna tarea y objetivo; el cliente marca la tarea y el preparador lo ve', async () => {
    const t = await sinc(coach, [{ tipo: 'guardar', clase: 'tarea', id: 't1', atletaId: ana.id, datos: { texto: 'Sube fotos' } }, { tipo: 'guardar', clase: 'objetivo', id: 'o1', atletaId: ana.id, datos: { texto: '80 kg en banca' } }])
    const a = await sinc(ana, [{ tipo: 'guardar', clase: 'cumplida', id: 'c:t1', atletaId: ana.id, datos: { tareaId: 't1', hecha: true } }])
    expect(ver(a, 't1')).toBeTruthy(); expect(ver(a, 'o1')).toBeTruthy(); expect(ver(await sinc(beto), 't1')).toBeFalsy()
    expect(ver(await sinc(coach, [], t.seq), 'c:t1')!.datos.hecha).toBe(true)
  })
  test('ni el preparador puede marcar por el cliente', async () => { expect((await sinc(coach, [{ tipo: 'guardar', clase: 'cumplida', id: 'c:t2', atletaId: ana.id, datos: {} }])).rechazadas).toHaveLength(1) })
})

describe('registro de entreno', () => {
  const s = (series: object, m = {}, extra = {}) => ({ tipo: 'guardar', clase: 'sesion', id: 'ses1', atletaId: ana.id, datos: { inicio: 1000, series, m, ...extra } })
  test('dos móviles sin conexión no se pisan las series, y repetir el envío no duplica', async () => {
    const a = s({ 'i:0': { kg: 80, reps: 8, at: 10 } }), b = s({ 'i:1': { kg: 82, reps: 7, at: 11 }, 'i:0': { kg: 70, reps: 1, at: 5 } }, { fin: 20 }, { fin: 9000 })
    await sinc(ana, [a]); await sinc(ana, [b]); await sinc(ana, [a, b])
    const d = ver(await sinc(coach), 'ses1')!.datos as { series: Record<string, { kg: number }>; fin: number }
    expect(d.series['i:0']!.kg).toBe(80); expect(d.series['i:1']!.kg).toBe(82); expect(Object.keys(d.series)).toHaveLength(2); expect(d.fin).toBe(9000)
  })
  test('peso y comidas del día se unen por campo', async () => {
    const d = (datos: object) => ({ tipo: 'guardar', clase: 'dia', id: 'dia1', atletaId: ana.id, datos })
    await sinc(ana, [d({ peso: 80, comidas: {}, m: { peso: 5 } }), d({ comidas: { c1: 1 }, m: { 'c:c1': 6 } }), d({ peso: 70, comidas: { c1: 0 }, m: { peso: 1, 'c:c1': 2 } })])
    expect(ver(await sinc(coach), 'dia1')!.datos).toMatchObject({ peso: 80, comidas: { c1: 1 } })
  })
  test('lo apuntado fuera del plan se une uno a uno y gana la última edición', async () => {
    const e = (id: string, kcal: number, at: number, borrada?: boolean) => ({ [id]: { id, nombre: 'Algo', kcal, p: 0, h: 0, g: 0, at, ...(borrada && { borrada }) } }), d = (extras: object) => ({ tipo: 'guardar', clase: 'dia', id: 'dia2', atletaId: ana.id, datos: { comidas: {}, m: {}, extras } })
    await sinc(ana, [d(e('a', 300, 10))]); await sinc(ana, [d(e('b', 90, 11))]); await sinc(ana, [d({ ...e('a', 1, 5), ...e('b', 90, 12, true) })])
    const x = (ver(await sinc(coach), 'dia2')!.datos as { extras: Record<string, { kcal: number; borrada?: boolean }> }).extras
    expect(x['a']!.kcal).toBe(300); expect(x['b']!.borrada).toBe(true)
    expect(ver(await sinc(beto), 'dia2')).toBeUndefined()
  })
  test('nutrición flexible: la despensa es del atleta, la excepción solo del preparador y lo imposible no entra', async () => {
    const des = (id: string, atletaId = ana.id, datos: object = { tipo: 'alimento', nombre: 'Pan de casa', kcal: 250, p: 8, h: 50, g: 1 }) => ({ tipo: 'guardar', clase: 'despensa', id, atletaId, datos }), exc = (id: string) => ({ tipo: 'guardar', clase: 'excepcion', id, atletaId: ana.id, datos: { fecha: '2026-12-31', meta: { kcal: 3000, p: 150, h: 400, g: 80 }, motivo: 'Fiesta', creada: '2026-12-26T10:00:00.000Z' } })
    const r = await sinc(ana, [des('pan'), des('raro', ana.id, { tipo: 'otro' }), exc('exc-ana')]); expect(r.rechazadas.map((x: { motivo: string }) => x.motivo)).toEqual([expect.stringMatching(/no válidos/), expect.stringMatching(/Solo el preparador/)])
    expect(ver(await sinc(coach, [exc('exc')]), 'pan')).toBeTruthy(); expect(ver(await sinc(ana), 'exc')!.datos).toMatchObject({ motivo: 'Fiesta' })
    expect((await sinc(beto, [des('intruso')])).rechazadas).toHaveLength(1); const b = await sinc(beto); expect(ver(b, 'pan')).toBeUndefined(); expect(ver(b, 'exc')).toBeUndefined()
    expect((await sinc(ana, [{ tipo: 'borrar', id: 'exc', atletaId: ana.id }])).rechazadas).toHaveLength(1); expect((await sinc(ana, [{ tipo: 'borrar', id: 'pan', atletaId: ana.id }])).rechazadas).toEqual([])
    // una receta y un alimento escaneado con su etiqueta entera; el mismo envío repetido no los duplica
    const nuevo = [des('receta1', ana.id, { tipo: 'receta', nombre: 'Arroz con pollo', partes: [{ nombre: 'Arroz blanco', gramos: 200, alimentoId: 'arroz', kcal: 352, p: 7, h: 78, g: 0.7 }], raciones: 4, peso: 800, version: 2, creado: '2026-12-26T10:00:00.000Z' }), des('bote1', ana.id, { tipo: 'alimento', nombre: 'Pan del horno', codigo: '2000000000008', kcal: 250, p: 9, h: 49, g: 1.5, fib: 3, az: 2, sat: 0.4, sal: 1.1, sin: ['g'], creado: '2026-12-26T10:00:00.000Z' })]
    expect((await sinc(ana, nuevo)).rechazadas).toEqual([]); expect((await sinc(ana, nuevo)).rechazadas).toEqual([]); const c = await sinc(coach); expect(c.cambios.filter((q: { id: string }) => q.id === 'receta1' || q.id === 'bote1')).toHaveLength(2); expect(ver(c, 'bote1')!.datos).toMatchObject({ codigo: '2000000000008', sal: 1.1, sin: ['g'] })
    const dia = (datos: object) => ({ tipo: 'guardar', clase: 'dia', id: 'dia3', atletaId: ana.id, datos: { comidas: {}, m: {}, ...datos } }), ex = (kcal: unknown) => ({ extras: { z: { id: 'z', nombre: 'Z', kcal, p: 0, h: 0, g: 0, at: 1 } } })
    expect((await sinc(ana, [dia(ex(-50)), dia(ex(99999)), dia(ex('mucho'))])).rechazadas).toHaveLength(3)
    const v = { kcal: 500, p: 30, h: 60, g: 12 }; await sinc(ana, [dia({ comidas: { c1: true }, valores: { c1: v }, m: { 'c:c1': 10 } }), dia({ comidas: { c1: true }, valores: { c1: { ...v, kcal: 1 } }, m: { 'c:c1': 5 } })]); expect(ver(await sinc(coach), 'dia3')!.datos.valores).toEqual({ c1: v })
    await sinc(ana, [dia({ comidas: { c1: false }, m: { 'c:c1': 20 } })]); expect(ver(await sinc(coach), 'dia3')!.datos.valores).toEqual({})
  })
  test('lo rechazado trae lo que hay de verdad, y nunca algo que no se pueda ver', async () => {
    const r = await sinc(ana, [{ tipo: 'guardar', clase: 'atleta', id: ana.id, atletaId: ana.id, datos: { nombre: 'Otra' } }, plan(ana.id, 'borrador-ana'), { tipo: 'guardar', clase: 'dia', id: beto.id, atletaId: beto.id, datos: {} }, { tipo: 'guardar', clase: 'nota', id: 'x', atletaId: 'no-es-un-id', datos: {} }])
    expect(r.rechazadas).toHaveLength(4); expect(r.rechazadas[0].hay).toMatchObject({ id: ana.id, clase: 'atleta', datos: { nombre: 'Ana Ficticia' } }); expect(r.rechazadas.slice(1).map((q: { hay: unknown }) => q.hay)).toEqual([null, null, null])
  })
  test('lo que se descarga es exactamente lo que dejan ver los permisos de la tabla', async () => {
    for (const q of [coach, otro, ana, beto]) { const { data } = await q.c.from('registros').select('id').limit(1000); expect((await sinc(q)).cambios.map((c: { id: string }) => c.id).sort()).toEqual(data!.map((c) => c.id).sort()) }
  })
  test('solo se devuelve lo nuevo', async () => { const r = await sinc(ana); expect((await sinc(ana, [], r.seq)).cambios).toEqual([]) })
})

describe('seguimiento', () => {
  const dia = (x: Cuenta, f: string, datos: object) => ({ tipo: 'guardar', clase: 'dia', id: `${x.id}:${f}`, atletaId: x.id, datos: { fecha: f, comidas: {}, ...datos } }), med = (x: Cuenta, datos: object) => ({ tipo: 'guardar', clase: 'medida', id: `${x.id}:med:2026-12-01`, atletaId: x.id, datos: { fecha: '2026-12-01', v: {}, fotos: {}, m: {}, ...datos } })
  const foto = new Blob(['foto'], { type: 'image/jpeg' }), sube = (q: Cuenta, r: string, b = foto, t = 'image/jpeg') => q.c.storage.from('fotos').upload(r, b, { contentType: t }), firma = (q: Cuenta, r: string) => q.c.storage.from('fotos').createSignedUrl(r, 60)
  test('con el permiso anterior sigue el diario de siempre, pero nada de lo nuevo', async () => {
    expect((await sinc(ana, [dia(ana, '2026-12-01', { peso: 80, m: { peso: 5 } })])).rechazadas).toEqual([])
    const r = await sinc(ana, [dia(ana, '2026-12-01', { agua: 2, m: { agua: 5 } }), med(ana, { v: { cintura: 80 }, m: { 'v:cintura': 5 } })]); expect(r.rechazadas.map((q: { motivo: string }) => q.motivo).join()).toMatch(/permiso ampliado.*permiso ampliado/)
    expect((await sinc(coach, [dia(ana, '2026-12-02', { peso: 80, m: { peso: 5 } })])).rechazadas).toHaveLength(1); expect((await sube(ana, `${ana.id}/${randomUUID()}.jpg`)).error).toBeTruthy()
    expect((await sinc(coach)).atletas.find((q: { id: string }) => q.id === ana.id).permiso).toBe(1)
  })
  test('al aceptarlo se guarda todo, y las medidas se unen una a una', async () => {
    for (const q of [ana, beto]) await rpc(q.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH })
    expect((await sinc(ana, [dia(ana, '2026-12-01', { agua: 2.5, molestia: false, m: { agua: 50, molestia: 50 } }), med(ana, { v: { cintura: 80, pecho: 100 }, m: { 'v:cintura': 50, 'v:pecho': 50 } })])).rechazadas).toEqual([])
    expect((await sinc(coach, [med(ana, { v: { cintura: 70, cadera: 95 }, m: { 'v:cintura': 40, 'v:cadera': 60, 'v:pecho': 60 } })])).rechazadas).toEqual([])
    const r = await sinc(ana); expect(ver(r, `${ana.id}:2026-12-01`)!.datos).toMatchObject({ peso: 80, agua: 2.5, molestia: false }); expect(ver(r, `${ana.id}:med:2026-12-01`)!.datos.v).toEqual({ cintura: 80, cadera: 95 })
  })
  test('lo que trae el preparador rellena huecos: ni pisa lo del atleta ni marca comidas', async () => {
    const t = Date.now(); await sinc(ana, [dia(ana, '2026-12-03', { peso: 79, m: { peso: t - 1000 } })])
    expect((await sinc(coach, [dia(ana, '2026-12-03', { peso: 60, sueno: 8, comidas: { c1: true }, m: { peso: t, sueno: t, 'c:c1': t } })])).rechazadas).toEqual([])
    const d = ver(await sinc(ana), `${ana.id}:2026-12-03`)!.datos; expect(d).toMatchObject({ peso: 79, sueno: 8 }); expect(d.comidas).toEqual({})
    await sinc(ana, [dia(ana, '2026-12-03', { sueno: 6, m: { sueno: t - 5000 } })]); expect(ver(await sinc(ana), `${ana.id}:2026-12-03`)!.datos.sueno).toBe(6)
  })
  test('nadie más lee, escribe ni borra diario, medidas o fotos', async () => {
    const r = `${ana.id}/${randomUUID()}.jpg`, id = `${ana.id}:med:2026-12-01`; expect((await sube(ana, r)).error).toBeNull(); expect((await fetch((await firma(coach, r)).data!.signedUrl)).status).toBe(200)
    for (const q of [beto, otro]) {
      expect((await sinc(q, [dia(ana, '2026-12-01', { peso: 1, m: { peso: 9e12 } }), med(ana, { v: { cintura: 1 }, m: { 'v:cintura': 9e12 } }), { tipo: 'borrar', id, atletaId: ana.id }])).rechazadas).toHaveLength(3)
      expect((await q.c.from('registros').select('id').eq('atleta_id', ana.id)).data).toEqual([]); expect((await firma(q, r)).error).toBeTruthy(); expect((await sube(q, `${ana.id}/${randomUUID()}.jpg`)).error).toBeTruthy(); await q.c.storage.from('fotos').remove([r])
    }
    expect((await nuevo().storage.from('fotos').createSignedUrl(r, 60)).error).toBeTruthy(); expect((await firma(ana, r)).error).toBeNull()
    expect((await sube(ana, `${ana.id}/x.html`, new Blob(['<b>']), 'text/html')).error).toBeTruthy()
    expect((await ana.c.storage.from('fotos').remove([r])).data).toHaveLength(1); expect((await firma(coach, r)).error).toBeTruthy()
  })
  test('el atleta puede borrar un control suyo; otros datos, no', async () => { const r = await sinc(ana, [{ tipo: 'borrar', id: `${ana.id}:med:2026-12-01`, atletaId: ana.id }, { tipo: 'borrar', id: 'nota-ana', atletaId: ana.id }]); expect(r.rechazadas).toHaveLength(1) })
})

describe('vídeos del chat', () => {
  const adj = (at: string, id: string, o = {}) => ({ tipo: 'video', ruta: `${at}/${id}.mp4`, titulo: 'Sentadilla', dur: 8, ...o }), f = new Blob(['vídeo'], { type: 'video/mp4' }), sube = (x: Cuenta, r: string) => x.c.storage.from('envios').upload(r, f, { contentType: 'video/mp4' }), firma = (x: Cuenta, r: string) => x.c.storage.from('envios').createSignedUrl(r, 60)
  test('solo lo ven el atleta y su preparador; nadie más puede ver, subir ni borrar', async () => {
    const id = randomUUID(), r = `${ana.id}/${id}.mp4`
    expect((await sube(ana, r)).error).toBeNull(); await rpc(ana.c, 'enviar_mensaje', { id, atleta: ana.id, texto: '', adjunto: adj(ana.id, id) })
    const { data } = await coach.c.from('mensajes').select('*').eq('id', id); expect(data![0].adjunto.titulo).toBe('Sentadilla')
    expect((await fetch((await firma(coach, r)).data!.signedUrl)).status).toBe(200)
    for (const x of [beto, otro]) { expect((await firma(x, r)).error).toBeTruthy(); expect((await sube(x, `${ana.id}/${randomUUID()}.mp4`)).error).toBeTruthy(); await x.c.storage.from('envios').remove([r]); expect((await x.c.from('mensajes').select('*').eq('id', id)).data).toEqual([]) }
    expect((await firma(ana, r)).error).toBeNull()
    await expect(rpc(beto.c, 'enviar_mensaje', { id: randomUUID(), atleta: beto.id, texto: 'x', adjunto: adj(ana.id, id) })).rejects.toThrow()
    await rpc(beto.c, 'borrar_adjunto', { mensaje: id }); expect((await coach.c.from('mensajes').select('adjunto').eq('id', id)).data![0]!.adjunto.borrado).toBeUndefined()
    await rpc(coach.c, 'borrar_adjunto', { mensaje: id }); expect((await coach.c.storage.from('envios').remove([r])).data).toHaveLength(1)
    expect((await ana.c.from('mensajes').select('adjunto').eq('id', id)).data![0]!.adjunto.borrado).toBe(true); expect((await firma(ana, r)).error).toBeTruthy()
  })
  test('no se acepta un mensaje cuyo archivo no existe ni otro tipo de archivo', async () => {
    const id = randomUUID(); await expect(rpc(ana.c, 'enviar_mensaje', { id, atleta: ana.id, texto: '', adjunto: adj(ana.id, id) })).rejects.toThrow('no es válido')
    await expect(rpc(ana.c, 'enviar_mensaje', { id, atleta: ana.id, texto: ' ' })).rejects.toThrow()
    expect((await ana.c.storage.from('envios').upload(`${ana.id}/${id}.exe`, new Blob(['x']), { contentType: 'application/octet-stream' })).error).toBeTruthy()
    await bd.query('delete from public.mensajes')
  })
})

describe('chat', () => {
  test('llega en tiempo real solo a los dos de la conversación, con aviso de leído', async () => {
    const recibe = { ana: [] as string[], beto: [] as string[], coach: [] as string[], otro: [] as string[] }, listos: string[] = []
    for (const [n, x] of Object.entries({ ana, beto, coach, otro }) as [keyof typeof recibe, Cuenta][]) {
      await x.c.realtime.setAuth((await x.c.auth.getSession()).data.session!.access_token)
      x.c.channel('m').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, (e) => recibe[n].push(e.new.texto)).on('system', {}, (e) => { if (e.extension === 'postgres_changes' && e.status === 'ok') listos.push(n) }).subscribe()
    }
    expect(await espera(() => listos.length === 4, 25000)).toBe(true)
    const id = randomUUID()
    await rpc(ana.c, 'enviar_mensaje', { id, atleta: ana.id, texto: 'Hola' }); await rpc(ana.c, 'enviar_mensaje', { id, atleta: ana.id, texto: 'Hola' })
    await rpc(coach.c, 'enviar_mensaje', { id: randomUUID(), atleta: ana.id, texto: 'Buenas' })
    expect(await espera(() => recibe.ana.length >= 2 && recibe.coach.length >= 2)).toBe(true)
    await new Promise((r) => setTimeout(r, 500))
    expect(recibe).toEqual({ ana: ['Hola', 'Buenas'], coach: ['Hola', 'Buenas'], beto: [], otro: [] })
    await rpc(ana.c, 'marcar_leidos', { atleta: ana.id })
    const { data } = await coach.c.from('mensajes').select('texto,leido').order('creado')
    expect(data!.map((x) => [x.texto, !!x.leido])).toEqual([['Hola', false], ['Buenas', true]])
  }, 40000)
  test('nadie más lee ni escribe en ella', async () => {
    for (const x of [beto, otro]) { expect((await x.c.from('mensajes').select('*')).data).toEqual([]); await expect(rpc(x.c, 'enviar_mensaje', { id: randomUUID(), atleta: ana.id, texto: 'x' })).rejects.toThrow() }
  })
})

describe('vídeos propios', () => {
  test('el preparador sube, su cliente lo ve y nadie más; el cliente no puede subir ni borrar', async () => {
    const f = new Blob(['falso'], { type: 'video/mp4' }), ruta = `${coach.id}/press-banca/${randomUUID()}.mp4`
    expect((await coach.c.storage.from('videos').upload(ruta, f, { contentType: 'video/mp4' })).error).toBeNull()
    expect((await sinc(coach, [{ tipo: 'guardar', clase: 'video', id: 'video:press-banca', atletaId: null, datos: { ejercicioId: 'press-banca', ruta, at: new Date().toISOString() } }])).rechazadas).toEqual([])
    expect(ver(await sinc(ana), 'video:press-banca')!.datos.ruta).toBe(ruta); expect(ver(await sinc(otro), 'video:press-banca')).toBeFalsy()
    const firma = await ana.c.storage.from('videos').createSignedUrl(ruta, 60); expect((await fetch(firma.data!.signedUrl)).status).toBe(200)
    expect((await otro.c.storage.from('videos').createSignedUrl(ruta, 60)).error).toBeTruthy(); expect((await nuevo().storage.from('videos').createSignedUrl(ruta, 60)).error).toBeTruthy()
    for (const r of [`${coach.id}/x/a.mp4`, `${ana.id}/x/a.mp4`]) expect((await ana.c.storage.from('videos').upload(r, f, { contentType: 'video/mp4' })).error).toBeTruthy()
    expect((await coach.c.storage.from('videos').upload(`${coach.id}/x/a.exe`, new Blob(['x']), { contentType: 'application/octet-stream' })).error).toBeTruthy()
    await ana.c.storage.from('videos').remove([ruta]); expect((await coach.c.storage.from('videos').createSignedUrl(ruta, 60)).error).toBeNull()
    expect((await coach.c.storage.from('videos').remove([ruta])).data).toHaveLength(1)
  })
})

describe('cuestionario, plantillas y entrenos traídos', () => {
  const ini = (x: Cuenta, datos: object) => ({ tipo: 'guardar', clase: 'inicial', id: `${x.id}:inicial`, atletaId: x.id, datos }), pl = (id: string) => ({ tipo: 'guardar', clase: 'plantilla', id, atletaId: null, datos: { tipo: 'mensaje', nombre: 'Ánimo', creada: '2026-12-24', texto: 'Muy bien' } })
  const ses = (x: Cuenta, id: string, extra = {}) => ({ tipo: 'guardar', clase: 'sesion', id, atletaId: x.id, datos: { planId: 'p', diaId: 'd', nombre: 'A', fecha: '2026-11-30', inicio: 1, fin: 2, previstas: 1, series: { s: { id: 's', ejercicioId: 'press-banca', itemId: 'i', orden: 0, kg: 80, reps: 6, rir: null, at: 1 } }, m: {}, ...extra } })
  const motivo = async (q: Cuenta, op: object) => (await sinc(q, [op])).rechazadas[0]?.motivo ?? ''
  test('el cuestionario lo escribe el cliente, lo lee su preparador y nadie más', async () => {
    expect(await motivo(ana, ini(ana, { meta: 'Ganar fuerza' }))).toBe(''); expect(ver(await sinc(coach), `${ana.id}:inicial`)!.datos).toMatchObject({ meta: 'Ganar fuerza' })
    expect(await motivo(coach, ini(ana, { meta: 'Otra' }))).toMatch(/propio atleta/)
    for (const q of [beto, otro]) { expect(await motivo(q, ini(ana, { meta: 'x' }))).toMatch(/permiso/i); expect(ver(await sinc(q), `${ana.id}:inicial`)).toBeUndefined(); expect((await q.c.from('registros').select('id').eq('clase', 'inicial').eq('atleta_id', ana.id)).data).toEqual([]) }
  })
  test('las plantillas solo las ve y las toca su preparador', async () => {
    expect(await motivo(coach, pl('pl1'))).toBe(''); expect(ver(await sinc(coach), 'pl1')).toBeTruthy()
    for (const q of [ana, beto, otro]) { expect(ver(await sinc(q), 'pl1')).toBeUndefined(); expect((await q.c.from('registros').select('id').eq('id', 'pl1')).data).toEqual([]) }
    expect(await motivo(ana, pl('pl2'))).toMatch(/preparador/); expect(await motivo(coach, { tipo: 'borrar', clase: 'plantilla', id: 'pl1', atletaId: null })).toBe('')
  })
  test('el preparador trae entrenos marcados, sin tocar los del cliente', async () => {
    expect(await motivo(coach, ses(ana, 'tr1'))).toMatch(/propio atleta/); expect(await motivo(coach, ses(ana, 'tr1', { traida: true }))).toBe(''); expect(ver(await sinc(ana), 'tr1')!.datos.traida).toBe(true)
    expect(await motivo(ana, ses(ana, 'suya', { traida: true }))).toBe(''); expect(ver(await sinc(ana), 'suya')!.datos.traida).toBeUndefined()
    expect(await motivo(coach, ses(ana, 'suya', { traida: true }))).toMatch(/propio atleta/); expect(await motivo(otro, ses(ana, 'tr2', { traida: true }))).toMatch(/permiso/i)
  })
})

describe('copias, exportación y borrado', () => {
  test('la copia repone lo perdido sin pisar lo más reciente, y un cliente no puede hacerla', async () => {
    await expect(rpc(ana.c, 'copia_completa')).rejects.toThrow()
    const copia = await rpc(coach.c, 'copia_completa')
    await bd.query("delete from public.registros where id in ('ses1','v2'); delete from public.mensajes")
    await sinc(coach, [{ tipo: 'guardar', clase: 'tarea', id: 't1', atletaId: ana.id, at: Date.now() + 5, datos: { texto: 'Más nueva' } }])
    await expect(rpc(ana.c, 'restaurar_copia', { copia })).rejects.toThrow()
    await rpc(otro.c, 'restaurar_copia', { copia })
    expect(ver(await sinc(ana), 'ses1')).toBeFalsy()
    expect(await rpc(coach.c, 'restaurar_copia', { copia })).toBeGreaterThanOrEqual(4)
    const r = await sinc(ana)
    expect(ver(r, 'ses1')!.datos).toMatchObject({ fin: 9000 }); expect(ver(r, 'v2')!.datos.estado).toBe('activo'); expect(ver(r, 't1')!.datos.texto).toBe('Más nueva')
    expect((await ana.c.from('mensajes').select('id')).data).toHaveLength(2)
  })
  test('el cliente exporta lo suyo, sin borradores', async () => {
    const e = await rpc(ana.c, 'exportar_cliente', { atleta: ana.id }), ids = e.registros.map((x: { id: string }) => x.id)
    expect(ids).toContain('ses1'); expect(ids).toContain('nota-ana'); expect(ids).not.toContain('borrador-ana')
  })
  test('el código de acceso nuevo cambia la contraseña una sola vez y cierra las sesiones', async () => {
    const codigo = await rpc(coach.c, 'crear_recuperacion', { atleta: beto.id }), c = nuevo()
    expect(await rpc(c, 'usar_recuperacion', { codigo, clave: 'otra clave larga' })).toBe(beto.correo)
    await expect(rpc(c, 'usar_recuperacion', { codigo, clave: 'otra clave larga' })).rejects.toThrow()
    expect((await c.auth.signInWithPassword({ email: beto.correo, password: CONTRASENA })).error).toBeTruthy()
    expect((await c.auth.signInWithPassword({ email: beto.correo, password: 'otra clave larga' })).error).toBeNull()
    expect((await beto.c.auth.refreshSession()).error).toBeTruthy()
  })
  test('borrar un cliente no deja ni rastro de sus datos', async () => {
    await rpc(coach.c, 'eliminar_cliente', { atleta: ana.id })
    for (const [t, col] of [['public.perfiles', 'id'], ['auth.users', 'id'], ['public.registros', 'espacio'], ['public.mensajes', 'atleta_id'], ['public.consentimientos', 'perfil_id'], ['public.invitaciones', 'usada_por']]) expect((await bd.query(`select 1 from ${t} where ${col}=$1`, [ana.id])).rowCount, t).toBe(0)
    expect((await bd.query("select 1 from public.auditoria where detalle like '%Ana%'")).rowCount).toBe(0)
    expect((await sinc(coach)).atletas).toHaveLength(1)
  })
})

test('con la contraseña provisional no se ve ni se guarda nada, ni lo propio ni lo de sus clientes; al poner una propia se abre todo', async () => {
  const x = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Noelia Ficticia' }), 'noelia@prueba.test'); await rpc(x.c, 'aceptar_consentimiento', { version: '7', texto_sha256: HASH }); await sinc(coach, [{ tipo: 'guardar', clase: 'nota', id: 'n-prov', atletaId: x.id, datos: { texto: 'x', at: new Date().toISOString() } }])
  const ruta = `${x.id}/${randomUUID()}.jpg`; expect((await x.c.storage.from('fotos').upload(ruta, new Blob([new Uint8Array(9)], { type: 'image/jpeg' }), { contentType: 'image/jpeg' })).error).toBeNull(); const marca = (id: string) => bd.query('insert into privado.claves_provisionales values ($1) on conflict do nothing', [id])
  await marca(x.id); expect(await rpc(x.c, 'clave_provisional')).toBe(true); await expect(sinc(x)).rejects.toThrow('CLAVE_PROVISIONAL'); await expect(rpc(x.c, 'exportar_cliente', { atleta: x.id })).rejects.toThrow('CLAVE_PROVISIONAL'); await expect(rpc(x.c, 'eliminar_cliente', { atleta: x.id })).rejects.toThrow('CLAVE_PROVISIONAL'); await expect(rpc(x.c, 'enviar_mensaje', { id: randomUUID(), atleta: x.id, texto: 'hola' })).rejects.toThrow()
  for (const t of ['registros', 'mensajes']) expect((await x.c.from(t).select('*')).data).toEqual([]); expect((await x.c.storage.from('fotos').download(ruta)).error).toBeTruthy(); expect((await x.c.from('perfiles').select('id')).data).toEqual([{ id: x.id }])
  await marca(coach.id); try { await expect(sinc(coach)).rejects.toThrow('CLAVE_PROVISIONAL'); await expect(rpc(coach.c, 'copia_completa')).rejects.toThrow(); await expect(rpc(coach.c, 'crear_invitacion', { nombre: 'Otra' })).rejects.toThrow(); expect((await coach.c.from('registros').select('id')).data).toEqual([]); expect((await coach.c.from('perfiles').select('id')).data).toEqual([{ id: coach.id }]); expect((await coach.c.from('auditoria').select('id')).data).toEqual([]) } finally { await bd.query('delete from privado.claves_provisionales where perfil_id=$1', [coach.id]) }
  expect((await x.c.auth.updateUser({ password: 'noelia' })).error).toBeTruthy(); expect(await rpc(x.c, 'clave_provisional')).toBe(true); expect((await x.c.auth.updateUser({ password: 'una clave de verdad' })).error).toBeNull(); expect(await rpc(x.c, 'clave_provisional')).toBe(false); await sinc(x); expect((await x.c.storage.from('fotos').download(ruta)).error).toBeNull(); expect((await sinc(coach)).cambios.length).toBeGreaterThan(0)
  await expect(rpc(nuevo(), 'clave_provisional')).rejects.toThrow(/permission denied/)
})
describe('avisos en el móvil', () => {
  const movil = (n: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) }), cola = async () => (await bd.query('delete from privado.cola_avisos returning perfil_id, datos')).rows as { perfil_id: string; datos: { titulo: string; texto: string; ir: string } }[]
  let eva: Cuenta, fran: Cuenta
  beforeAll(async () => {
    eva = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Eva Ficticia' }), 'eva@prueba.test'); fran = await alta(await rpc(otro.c, 'crear_invitacion', { nombre: 'Fran Ficticio' }), 'fran@prueba.test')
    for (const x of [eva, fran]) await rpc(x.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); await cola()
  }, 30000)
  afterAll(async () => { await rpc(eva.c, 'eliminar_cliente', { atleta: eva.id }); await rpc(fran.c, 'eliminar_cliente', { atleta: fran.id }) })
  test('sin activarlos no se guarda nada; activados, llega a quien toca y sin el contenido', async () => {
    await rpc(coach.c, 'enviar_mensaje', { id: randomUUID(), atleta: eva.id, texto: 'Secreto uno' }); expect(await cola()).toEqual([])
    await rpc(eva.c, 'activar_avisos', movil('eva')); await rpc(coach.c, 'activar_avisos', movil('coach')); await rpc(fran.c, 'activar_avisos', movil('fran'))
    await rpc(coach.c, 'enviar_mensaje', { id: randomUUID(), atleta: eva.id, texto: 'Secreto dos' }); let q = await cola(); expect(q).toMatchObject([{ perfil_id: eva.id, datos: { ir: '/mensajes', texto: 'Te ha escrito.' } }]); expect(JSON.stringify(q)).not.toContain('Secreto')
    await rpc(eva.c, 'enviar_mensaje', { id: randomUUID(), atleta: eva.id, texto: 'Hola' }); q = await cola(); expect(q).toMatchObject([{ perfil_id: coach.id, datos: { titulo: 'Eva', ir: `/equipo/${eva.id}/mensajes` } }])
  })
  test('una rutina avisa al aprobarse, no en borrador ni si viene de una copia vieja', async () => {
    await sinc(coach, [plan(eva.id, 'av1')]); expect(await cola()).toEqual([])
    await sinc(coach, [{ tipo: 'aprobar', id: 'av1', atletaId: eva.id }]); expect(await cola()).toMatchObject([{ perfil_id: eva.id, datos: { titulo: 'Rutina nueva', ir: '/entreno' } }])
    await sinc(coach, [plan(eva.id, 'av2')]); await sinc(coach, [{ tipo: 'aprobar', id: 'av2', atletaId: eva.id, at: Date.now() - 3 * 864e5 }]); expect(await cola()).toEqual([])
  })
  test('nadie lee la cola, las claves ni los móviles; solo la función', async () => {
    for (const c of [eva.c, coach.c, nuevo()]) for (const f of ['avisos_tomar', 'avisos_claves', 'avisos_caducados']) await expect(rpc(c, f, f === 'avisos_caducados' ? { endpoints: [] } : {})).rejects.toThrow(/permission/)
    await expect(rpc(nuevo(), 'activar_avisos', movil('anonimo'))).rejects.toThrow(/permission/); await expect(rpc(eva.c, 'activar_avisos', { ...movil('x'), endpoint: 'http://malo.test' })).rejects.toThrow()
    const s = createClient(URL_, estado.SECRET_KEY ?? estado.SERVICE_ROLE_KEY!, { auth: { persistSession: false } }); await rpc(coach.c, 'enviar_mensaje', { id: randomUUID(), atleta: eva.id, texto: 'x' })
    expect(await rpc(s, 'avisos_tomar')).toMatchObject([{ endpoint: movil('eva').endpoint }]); expect(await rpc(s, 'avisos_tomar')).toEqual([])
  })
  test('un cliente no puede dar de baja el móvil de otro, y cambiar la contraseña los da de baja', async () => {
    const hay = async (x: Cuenta) => (await bd.query('select 1 from privado.moviles where perfil_id=$1', [x.id])).rowCount
    await rpc(fran.c, 'quitar_avisos', { endpoint: movil('eva').endpoint }); expect(await hay(eva)).toBe(1); await eva.c.auth.updateUser({ password: 'clave nueva y larga' }); expect(await hay(eva)).toBe(0); await rpc(fran.c, 'quitar_avisos', { endpoint: movil('fran').endpoint }); expect(await hay(fran)).toBe(0)
  })
  test('recordatorio del día: uno, a su hora, solo si falta algo, y sin decir qué', async () => {
    const lia = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Lía Ficticia' }), 'lia@prueba.test'), F = '2026-07-10', a = (h: string, d = F) => `${d}T${h}:00+02:00`, corre = async (t: string) => { await bd.query('select privado.recordar($1)', [t]); return (await cola()).filter((q) => q.perfil_id === lia.id) }
    await cola(); expect(await corre(a('21:40'))).toEqual([]) // sin permiso ni móvil
    await rpc(lia.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); expect(await corre(a('21:40'))).toEqual([]); await rpc(lia.c, 'activar_avisos', movil('lia')); expect(await rpc(lia.c, 'recordatorio')).toEqual({ activo: true, hora: '21:30' })
    expect(await corre(a('21:20'))).toEqual([]); const [q] = await corre(a('21:30')); expect(q!.datos).toMatchObject({ titulo: 'Cierra tu día', texto: 'Te queda una cosa por apuntar. Es un minuto.', ir: '/hoy' }); expect(await corre(a('21:40'))).toEqual([]) // uno al día
    const D = '2026-07-11', id = `${lia.id}:${D}`, dia = (datos: object) => ({ tipo: 'guardar', clase: 'dia', id, atletaId: lia.id, datos: { fecha: D, comidas: {}, ...datos, m: Object.fromEntries(Object.keys(datos).map((k) => [k, 1])) } })
    expect((await sinc(coach, [{ tipo: 'guardar', clase: 'tarea', id: 'lia-t', atletaId: lia.id, datos: { titulo: 'Caminar', repetir: 'diaria', creada: F, activa: true } }])).rechazadas).toEqual([]); await cola()
    expect((await sinc(lia, [dia({ agua: 2 })])).rechazadas).toEqual([]); await rpc(lia.c, 'fijar_recordatorio', { activo: true, hora: '22:00', zona: 'Atlantic/Canary' }); expect(await corre(a('22:30', D))).toEqual([]) // en Canarias son las 21:30
    expect((await corre(a('23:00', D)))[0]!.datos.texto).toBe('Te quedan 2 cosas por apuntar. Es un minuto.')
    await bd.query('update privado.recordatorios set ultimo = null where perfil_id = $1', [lia.id]); expect((await sinc(lia, [{ ...dia({ agua: 2, sueno: 8, energia: 7 }), at: Date.now() + 1 }, { tipo: 'guardar', clase: 'cumplida', id: `lia-t:${D}`, atletaId: lia.id, datos: { tareaId: 'lia-t', periodo: D, hecha: true, at: new Date().toISOString() } }])).rechazadas).toEqual([]); expect(await corre(a('23:10', D))).toEqual([]) // todo hecho
    await rpc(lia.c, 'fijar_recordatorio', { activo: false, hora: '22:00', zona: 'Europe/Madrid' }); expect(await corre(a('23:00', '2026-07-12'))).toEqual([]); await rpc(lia.c, 'fijar_recordatorio', { activo: true, hora: '22:00', zona: 'Europe/Madrid' }); await rpc(lia.c, 'retirar_consentimiento'); expect(await corre(a('23:00', '2026-07-12'))).toEqual([])
    for (const m of [{ hora: '03:00' }, { hora: 'x' }, { zona: 'Marte/Base' }]) await expect(rpc(lia.c, 'fijar_recordatorio', { activo: true, hora: '22:00', zona: 'Europe/Madrid', ...m })).rejects.toThrow()
    await expect(rpc(nuevo(), 'recordatorio')).rejects.toThrow(/permission/); expect((await bd.query("select 1 from cron.job where jobname = 'recordatorio-del-dia'")).rowCount).toBe(1)
  })
  test('Arena: las medallas las da solo su preparador, el escaparate es de cada persona y nadie más ve nada', async () => {
    const leo = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Leo Ficticio' }), 'arena1@prueba.test'), eva = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Eva Ficticia' }), 'arena2@prueba.test'); for (const q of [leo, eva]) await rpc(q.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH })
    const med = (id: string, o = {}) => ({ tipo: 'guardar', clase: 'reconocimiento', id, atletaId: leo.id, datos: { tipo: 'medalla', titulo: 'Constancia', motivo: 'Diez semanas', fecha: '2026-12-20', de: 'P', forma: 'escudo', metal: 'oro', firma: 'M1 2L3 4', audio: 'data:audio/mp4;base64,AAAA', ...o } }), vit = (id: string, o = {}) => ({ tipo: 'guardar', clase: 'vitrina', id, atletaId: leo.id, datos: { tipo: 'estilo', titulo: 'obra', ...o } })
    expect((await sinc(coach, [med('ar1')])).rechazadas).toEqual([]); expect(ver(await sinc(leo), 'ar1')!.datos).toMatchObject({ titulo: 'Constancia', firma: 'M1 2L3 4' })
    // ni la propia persona, ni otro cliente del mismo preparador, ni otro preparador pueden darla; y los dos últimos no la ven
    for (const q of [leo, eva, otro]) expect((await sinc(q, [med('ar2')])).rechazadas, q.correo).toHaveLength(1); for (const q of [eva, otro]) { expect(ver(await sinc(q), 'ar1')).toBeUndefined(); expect((await sinc(q, [{ tipo: 'borrar', clase: 'reconocimiento', id: 'ar1', atletaId: leo.id }])).rechazadas).toHaveLength(1) }
    expect((await sinc(leo, [{ tipo: 'borrar', clase: 'reconocimiento', id: 'ar1', atletaId: leo.id }])).rechazadas).toHaveLength(1); const { data } = await eva.c.from('registros').select('id').eq('clase', 'reconocimiento'); expect(data ?? []).toEqual([])
    for (const mal of [{ audio: 'https://otro.sitio/a.mp3' }, { firma: '<script>' }, { tipo: 'otra' }, { fecha: 'ayer' }, { motivo: 'x'.repeat(460000) }]) expect((await sinc(coach, [med('ar3', mal)])).rechazadas, Object.keys(mal)[0]).toHaveLength(1)
    // el escaparate y las lecciones son del atleta: su preparador los ve, pero no los toca
    expect((await sinc(leo, [vit('av1'), vit('av2', { tipo: 'leccion', leccion: 'rir', fecha: '2026-12-20' })])).rechazadas).toEqual([]); expect(ver(await sinc(coach), 'av1')).toBeDefined(); expect(ver(await sinc(eva), 'av1')).toBeUndefined(); for (const q of [coach, eva, otro]) expect((await sinc(q, [vit('av1', { titulo: 'legado' })])).rechazadas, q.correo).toHaveLength(1); expect((await sinc(leo, [{ tipo: 'borrar', clase: 'vitrina', id: 'av1', atletaId: leo.id }])).rechazadas).toHaveLength(1)
    expect((await sinc(coach, [{ tipo: 'borrar', clase: 'reconocimiento', id: 'ar1', atletaId: leo.id }])).rechazadas).toEqual([]); expect(ver(await sinc(leo), 'ar1')).toMatchObject({ borrado: true })
    // un aviso y solo uno, a quien la recibe, sea cual sea el disparador que haya puesto otra migración
    await rpc(leo.c, 'activar_avisos', movil('leo')); await rpc(eva.c, 'activar_avisos', movil('eva')); await cola(); expect((await sinc(coach, [med('ar4')])).rechazadas).toEqual([]); const av = await cola(); expect(av.map((q) => q.perfil_id)).toEqual([leo.id]); await sinc(coach, [med('ar4', { titulo: 'Corregida' })]); expect(await cola()).toHaveLength(0)
  }, 30000)
  test('Academy: la guía es del preparador, la recibe solo quien toca y la voz más larga cabe', async () => {
    const [iris, noe] = await Promise.all(['Iris', 'Noe'].map(async (n) => { const q = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: `${n} Ficticia` }), `aca-${n.toLowerCase()}@prueba.test`); await rpc(q.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); return q })) as [Cuenta, Cuenta]
    const voz = 'data:audio/webm;codecs=opus;base64,' + randomUUID().replaceAll('-', '').repeat(6000).slice(0, MAX_AUDIO - 60), propia = { titulo: 'Así apunto el agua', ruta: '/hoy', v: 1, pasos: [{ t: 'Toca aquí', en: 'boton:Beber', haz: 'pulsa', voz }] }
    const plantilla = { tipo: 'guardar', clase: 'plantilla', id: 'gu1', atletaId: null, datos: { tipo: 'guia', nombre: 'Agua', creada: '2026-12-30', guia: propia } }, tarea = { tipo: 'guardar', clase: 'tarea', id: 'gt1', atletaId: iris.id, datos: { titulo: 'Aprende: Agua', repetir: 'una', creada: '2026-12-30', activa: true, guia: { propia } } }
    for (const o of [plantilla, tarea]) validar(o.clase as 'tarea', o.datos)
    expect((await sinc(coach, [plantilla, tarea])).rechazadas).toEqual([]); expect(ver(await sinc(iris), 'gt1')!.datos).toMatchObject({ guia: { propia: { titulo: 'Así apunto el agua' } } }); expect(ver(await sinc(iris), 'gu1'), 'la plantilla no sale de su mesa').toBeUndefined(); for (const q of [noe, otro]) for (const id of ['gu1', 'gt1']) expect(ver(await sinc(q), id)).toBeUndefined()
    // la completa quien la recibió, y lo aprendido lo ve su preparador pero no lo escribe
    const hecha = { tipo: 'guardar', clase: 'cumplida', id: 'gt1:una', atletaId: iris.id, datos: { tareaId: 'gt1', periodo: 'una', hecha: true, at: new Date().toISOString() } }, sabe = (id: string) => ({ tipo: 'guardar', clase: 'vitrina', id, atletaId: iris.id, datos: { tipo: 'leccion', leccion: 'app:rir', fecha: '2026-12-30' } })
    expect((await sinc(iris, [hecha, sabe('sa1')])).rechazadas).toEqual([]); const c = await sinc(coach); expect(ver(c, 'gt1:una')).toBeDefined(); expect(ver(c, 'sa1')).toBeDefined(); for (const q of [coach, noe, otro]) expect((await sinc(q, [sabe('sa2')])).rechazadas).toHaveLength(1)
    for (const q of [iris, noe]) expect((await sinc(q, [{ ...tarea, id: 'gt2' }])).rechazadas).toHaveLength(1)
  }, 30000)
  test('pausas: las apuntan los dos, nadie más las ve, callan el recordatorio y avisan sin decir el motivo', async () => {
    const noa = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Paz Ficticia' }), 'pausa@prueba.test'), F = '2026-08-10', p = (id: string, o = {}) => ({ tipo: 'guardar', clase: 'pausa', id, atletaId: noa.id, datos: { desde: '2026-08-08', hasta: '2026-08-20', motivo: 'lesion', nota: 'Rodilla secreta', creada: new Date().toISOString(), ...o } })
    expect((await sinc(noa, [p('np0')])).rechazadas).toHaveLength(1) // sin permiso
    await rpc(noa.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); await rpc(noa.c, 'activar_avisos', movil('noa')); await rpc(coach.c, 'activar_avisos', movil('coach')); await cola()
    const corre = async (d: string) => { await bd.query('select privado.recordar($1)', [`${d}T21:40:00+02:00`]); return (await cola()).filter((q) => q.perfil_id === noa.id).length }
    expect((await sinc(noa, [p('np1')])).rechazadas).toEqual([]); const q = (await cola()).filter((y) => y.perfil_id === coach.id); expect(q).toHaveLength(1); expect(JSON.stringify(q)).not.toMatch(/secreta|lesi/i)
    expect(await corre(F)).toBe(0); expect(await corre('2026-08-21')).toBe(1)
    const vecina = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Vecina Ficticia' }), 'vecina@prueba.test'); await rpc(vecina.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); await cola()
    for (const x of [vecina, otro]) { expect(ver(await sinc(x), 'np1')).toBeUndefined(); expect((await sinc(x, [p('np2')])).rechazadas).toHaveLength(1); expect((await sinc(x, [{ tipo: 'borrar', clase: 'pausa', id: 'np1', atletaId: noa.id }])).rechazadas).toHaveLength(1) }
    for (const m of [{ hasta: '2026-08-01' }, { hasta: '2027-08-01' }, { desde: 'x' }, { hasta: null }]) expect((await sinc(noa, [p('np3', m)])).rechazadas).toHaveLength(1)
    expect((await sinc(coach, [p('np4', { desde: '2026-09-01', hasta: '2026-09-07', motivo: 'vacaciones' })])).rechazadas).toEqual([]); expect(ver(await sinc(noa), 'np4')!.datos.motivo).toBe('vacaciones')
    expect((await sinc(noa, [{ tipo: 'borrar', clase: 'pausa', id: 'np4', atletaId: noa.id }])).rechazadas).toEqual([]); expect(await corre('2026-09-02')).toBe(1); await rpc(coach.c, 'quitar_avisos', { endpoint: movil('coach').endpoint })
  })
  test('copia de la noche: guarda lo de cada uno, recupera lo cambiado y lo borrado, y nadie más la toca', async () => {
    const eva = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Copia Ficticia' }), 'copia@prueba.test'), n = async () => (await bd.query('select dia::text, datos from privado.copias where espacio = $1 order by dia', [eva.id])).rows as { dia: string; datos: { registros: unknown[] } }[]
    const copia = (d: string) => bd.query('select privado.copiar($1)', [d]), agua = (k: number, at = Date.now()) => ({ tipo: 'guardar', clase: 'dia', id: `${eva.id}:2026-07-11`, atletaId: eva.id, at, datos: { fecha: '2026-07-11', comidas: {}, agua: k, m: { agua: at } } })
    await rpc(eva.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH }); expect((await sinc(eva, [agua(2), { tipo: 'guardar', clase: 'pausa', id: 'cp1', atletaId: eva.id, datos: { desde: '2026-08-08', hasta: '2026-08-20', motivo: 'vacaciones' } }])).rechazadas).toEqual([])
    await copia('2026-01-01'); await copia('2026-01-02'); expect(await n()).toHaveLength(1) // si no cambia nada, no se repite
    expect((await sinc(eva, [agua(7, Date.now() + 5), { tipo: 'borrar', clase: 'pausa', id: 'cp1', atletaId: eva.id }])).rechazadas).toEqual([]); { const z = await sinc(eva); expect(ver(z, 'cp1')).toMatchObject({ borrado: true }); expect(ver(z, `${eva.id}:2026-07-11`)!.datos.agua).toBe(7) }
    const { rows: [r] } = await bd.query('select privado.recuperar($1, $2) n', [eva.id, '2026-01-01']) as unknown as { rows: { n: number }[] }; expect(r!.n).toBe(2)
    const tras = await sinc(eva); expect(ver(tras, `${eva.id}:2026-07-11`)!.datos.agua).toBe(2); expect(ver(tras, 'cp1')!.datos.motivo).toBe('vacaciones'); await expect(bd.query('select privado.recuperar($1, $2)', [eva.id, '2020-01-01'])).rejects.toThrow(/No hay copia/)
    for (let i = 3; i < 12; i++) { expect((await sinc(eva, [agua(i, Date.now() + i * 10)])).rechazadas).toEqual([]); await copia(`2026-01-${String(i).padStart(2, '0')}`) } const q = await n(); expect(q).toHaveLength(7); expect(q[0]!.dia).toBe('2026-01-05')
    for (const c of [eva.c, coach.c, nuevo()]) { expect((await c.schema('privado' as never).from('copias' as never).select('*')).error).toBeTruthy(); expect((await c.schema('privado' as never).rpc('recuperar' as never, { _espacio: eva.id, _dia: '2026-01-05' } as never)).error).toBeTruthy() }
    await bd.query('delete from auth.users where id = $1', [eva.id]); expect(await n()).toHaveLength(0); await bd.query("delete from privado.copias where dia < '2026-02-01'")
  })
  test('fallos de la app: se cuentan sin decir de quién y hacen falta cuenta y medida', async () => {
    const f = (c: Cuenta['c'], texto: string) => rpc(c, 'anotar_fallo', { version: 'prueba', texto, pantalla: '/hoy' }), hay = async () => (await bd.query("select * from privado.fallos where version = 'prueba' order by texto")).rows as Record<string, unknown>[]
    await f(coach.c, 'uno'); await f(coach.c, 'uno'); await f(coach.c, 'x'.repeat(5000)); const q = await hay(); expect(q.map((x) => x.veces)).toEqual([2, 1]); expect((q[1]!.texto as string).length).toBe(900); expect(JSON.stringify(q)).not.toContain(coach.id)
    await expect(f(nuevo(), 'dos')).rejects.toThrow(); expect((await coach.c.schema('privado' as never).from('fallos' as never).select('*')).error).toBeTruthy(); await bd.query("delete from privado.fallos where version = 'prueba'")
  })
})

describe('Coaching Studio', () => {
  let lola: Cuenta, pepe: Cuenta; const mp4 = new Blob([new Uint8Array(2000)], { type: 'video/mp4' }), ruta = (q: Cuenta, e = 'mp4') => `${q.id}/${randomUUID()}.${e}`, B = 'tecnica', ya = () => new Date().toISOString()
  const sube = (q: Cuenta, r: string, b: Blob = mp4) => q.c.storage.from(B).upload(r, b, { contentType: b.type }), baja = (q: { c: SupabaseClient }, r: string) => q.c.storage.from(B).download(r), g = (clase: string, id: string, a: Cuenta, datos: object) => ({ tipo: 'guardar', clase, id, atletaId: a.id, datos })
  const toma = (id: string, a: Cuenta, r: string, o = {}) => g('toma', id, a, { ejercicioId: 'sentadilla', archivo: { ruta: r, dur: 5 }, fecha: '2026-12-20', creada: ya(), ...o }), corr = (id: string, a: Cuenta, tomaId: string, o = {}) => g('correccion', id, a, { ejercicioId: 'sentadilla', tomaId, titulo: 'Más abajo', texto: '', errores: [], figuras: [], apuntes: [], estado: 'enviada', creada: ya(), enviada: ya(), lista: ya(), ...o })
  const cola = async () => (await bd.query('delete from privado.cola_avisos returning perfil_id, datos')).rows as { perfil_id: string; datos: { titulo: string; texto: string; ir: string } }[], movil = (n: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) })
  beforeAll(async () => {
    lola = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Lola Ficticia' }), 'lola@prueba.test'); pepe = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Pepe Ficticio' }), 'pepe@prueba.test')
    for (const q of [lola, pepe]) await rpc(q.c, 'aceptar_consentimiento', { version: '5', texto_sha256: HASH })
  }, 30000)
  afterAll(async () => { for (const q of [lola, pepe]) await rpc(q.c, 'eliminar_cliente', { atleta: q.id }) })
  test('con el permiso de antes no se guarda ningún vídeo de técnica; con el nuevo, sí', async () => {
    const r = ruta(lola); expect((await sube(lola, r)).error).toBeTruthy(); expect((await sinc(lola, [toma('lo-t1', lola, r)])).rechazadas[0].motivo).toMatch(/permiso/)
    for (const q of [lola, pepe]) await rpc(q.c, 'aceptar_consentimiento', { version: '6', texto_sha256: HASH }); expect((await sube(lola, r)).error).toBeNull(); expect((await sinc(lola, [toma('lo-t1', lola, r)])).rechazadas).toEqual([])
  })
  test('cada vídeo lo abren su atleta y su preparador; ni otro cliente ni otro preparador ni nadie sin cuenta', async () => {
    const r = ruta(lola); expect((await sube(lola, r)).error).toBeNull(); for (const q of [lola, coach]) expect((await baja(q, r)).error).toBeNull()
    for (const q of [pepe, otro, { c: nuevo() }]) { expect((await baja(q, r)).error).toBeTruthy(); expect((await q.c.storage.from(B).createSignedUrl(r, 60)).error).toBeTruthy(); expect((await q.c.storage.from(B).list(lola.id)).data ?? []).toEqual([]); await q.c.storage.from(B).remove([r]) }
    expect((await sube(pepe, ruta(lola))).error).toBeTruthy(); expect((await sube(otro, ruta(lola))).error).toBeTruthy(); expect((await baja(lola, r)).error).toBeNull()
    expect((await sinc(pepe, [toma('x1', lola, r), corr('x2', lola, 'lo-t1')])).rechazadas).toHaveLength(2); expect((await sinc(pepe)).cambios.some((c: { clase: string }) => c.clase === 'toma')).toBe(false)
  })
  test('el original no se reescribe: ni el archivo ni la ficha que lo señala', async () => {
    const r = ruta(lola), otra = ruta(lola); await sube(lola, r); await sube(lola, otra)
    for (const q of [lola, coach]) { expect((await q.c.storage.from(B).upload(r, new Blob(['otro'], { type: 'video/mp4' }), { upsert: true })).error).toBeTruthy(); expect((await q.c.storage.from(B).update(r, new Blob(['otro'], { type: 'video/mp4' }))).error).toBeTruthy(); expect((await q.c.storage.from(B).move(r, ruta(lola))).error).toBeTruthy() }
    expect((await baja(coach, r)).data!.size).toBe(2000); await sinc(lola, [toma('lo-t2', lola, r)]); expect((await sinc(lola, [toma('lo-t2', lola, otra)])).rechazadas[0].motivo).toMatch(/original/)
    expect((await sube(lola, ruta(lola), new Blob(['<b>'], { type: 'text/html' }))).error).toBeTruthy()
  })
  test('el atleta no corrige ni se da por bueno; lo del preparador no lo acusa él', async () => {
    const e = { ejercicioId: 'sentadilla', tomaId: 'lo-t1', veredicto: 'conseguida', notas: {}, texto: '', at: ya() }
    expect((await sinc(lola, [corr('lo-x', lola, 'lo-t1'), g('evaluacion', 'lo-e', lola, e), g('eco', 'lo-k', lola, { ejercicioId: 'sentadilla', texto: 'a', cuando: 'antes', activa: true, creada: ya() }), g('pasaporte', 'lo-p', lola, { ejercicioId: 'sentadilla', criterios: [] })])).rechazadas).toHaveLength(4)
    expect((await sinc(coach, [g('acuse', 'ac-lo', lola, { sobre: 'lo-c1', tipo: 'correccion', primera: ya(), ultima: ya(), veces: 1 })])).rechazadas).toHaveLength(1)
  })
  test('un borrador no le llega, ni lo que aún está subiendo; al estar listo, sí', async () => {
    await sinc(coach, [corr('lo-c1', lola, 'lo-t1', { estado: 'borrador', enviada: undefined, lista: undefined })]); expect(ver(await sinc(lola), 'lo-c1')).toBeUndefined(); expect(JSON.stringify(await rpc(lola.c, 'exportar_cliente', { atleta: lola.id }))).not.toContain('lo-c1')
    await sinc(coach, [{ ...corr('lo-c1', lola, 'lo-t1', { lista: undefined }), at: Date.now() + 1 }]); expect(ver(await sinc(lola), 'lo-c1')).toBeUndefined(); await sinc(coach, [{ ...corr('lo-c1', lola, 'lo-t1'), at: Date.now() + 2 }]); expect(ver(await sinc(lola), 'lo-c1')!.datos).toMatchObject({ titulo: 'Más abajo' }); expect(ver(await sinc(pepe), 'lo-c1')).toBeUndefined()
  })
  test('avisos: uno en cada paso, a quien toca, y sin decir qué se corrige', async () => {
    await rpc(lola.c, 'activar_avisos', movil('lola')); await rpc(coach.c, 'activar_avisos', movil('coach2')); await cola(); const r = ruta(lola); await sube(lola, r)
    expect((await sinc(lola, [toma('lo-t3', lola, r)])).rechazadas).toEqual([]); expect(await cola()).toEqual([]); const lista = { lista: ya() }
    await sinc(lola, [{ ...toma('lo-t3', lola, r, lista), at: Date.now() + 1 }]); expect(await cola()).toMatchObject([{ perfil_id: coach.id, datos: { titulo: 'Lola', ir: `/equipo/${lola.id}/tecnica` } }]); await sinc(lola, [{ ...toma('lo-t3', lola, r, { ...lista, nota: 'x' }), at: Date.now() + 2 }]); expect(await cola()).toEqual([])
    await sinc(coach, [corr('lo-c2', lola, 'lo-t3', { titulo: 'Secreto técnico' })]); let q = await cola(); expect(q).toMatchObject([{ perfil_id: lola.id, datos: { ir: '/correccion/lo-c2' } }]); expect(JSON.stringify(q)).not.toContain('Secreto')
    await sinc(lola, [g('acuse', 'ac-lo-c2', lola, { sobre: 'lo-c2', tipo: 'correccion', primera: ya(), ultima: ya(), veces: 1, respuesta: 'duda', texto: 'Privado', at: ya() })]); q = await cola(); expect(q).toMatchObject([{ perfil_id: coach.id }]); expect(JSON.stringify(q)).not.toContain('Privado')
    await sinc(lola, [toma('lo-t4', lola, r, { ...lista, de: 'lo-c2' })]); expect((await cola())[0]!.datos.texto).toMatch(/vuelto a grabar/); await sinc(coach, [g('evaluacion', 'lo-e2', lola, { ejercicioId: 'sentadilla', tomaId: 'lo-t4', correccionId: 'lo-c2', veredicto: 'conseguida', notas: {}, texto: '', at: ya() })]); expect(await cola()).toMatchObject([{ perfil_id: lola.id, datos: { titulo: 'Corrección conseguida' } }])
  })
  test('recordatorio proactivo: insiste cada tres días como mucho, y calla si está de pausa o ya lo ha hecho', async () => {
    const corre = async (d: number) => { await bd.query('select privado.recordar_tecnica($1)', [new Date(Date.now() + d * 864e5)]); return (await cola()).filter((q) => q.perfil_id === lola.id) }; await cola()
    await sinc(coach, [corr('lo-c3', lola, 'lo-t3', { ejercicioId: 'press-banca' })]); await cola(); expect(await corre(1)).toEqual([]); const [q] = await corre(3); expect(q!.datos).toMatchObject({ ir: '/tecnica' }); expect(await corre(4)).toEqual([]); expect(await corre(6.5)).toHaveLength(1)
    const f = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10); await sinc(lola, [g('pausa', 'lo-pa', lola, { desde: f(9), hasta: f(12), motivo: 'viaje', nota: '', creada: ya() })]); await cola(); expect(await corre(10)).toEqual([]); await sinc(lola, [{ tipo: 'borrar', id: 'lo-pa', atletaId: lola.id }])
    for (const c of [lola.c, coach.c]) await expect(rpc(c, 'recordar_tecnica')).rejects.toThrow()
  })
  test('subida por partes: si se corta a la mitad, sigue desde donde iba y el archivo llega idéntico', async () => {
    const T = 6 * 1024 * 1024, todo = Buffer.alloc(T + 500000, 7), r = ruta(lola), { data: { session } } = await lola.c.auth.getSession(), cab = { authorization: `Bearer ${session!.access_token}`, apikey: CLAVE, 'tus-resumable': '1.0.0' }, b64 = (s: string) => Buffer.from(s).toString('base64'); todo.writeUInt32LE(123456, T - 2)
    const abre = (n: string, a = cab) => fetch(`${URL_}/storage/v1/upload/resumable`, { method: 'POST', headers: { ...a, 'upload-length': String(todo.length), 'x-upsert': 'false', 'upload-metadata': `bucketName ${b64(B)},objectName ${b64(n)},contentType ${b64('video/mp4')}` } }), manda = (u: string, a: number, z: number) => fetch(u, { method: 'PATCH', headers: { ...cab, 'upload-offset': String(a), 'content-type': 'application/offset+octet-stream' }, body: todo.subarray(a, z) })
    const u = new URL((await abre(r)).headers.get('location')!, URL_).href; expect((await manda(u, 0, T)).status).toBe(204); expect((await baja(lola, r)).error).toBeTruthy() // a medias no existe todavía
    const van = Number((await fetch(u, { method: 'HEAD', headers: cab })).headers.get('upload-offset')); expect(van).toBe(T); expect((await manda(u, van, todo.length)).status).toBe(204)
    expect(Buffer.from(await (await baja(coach, r)).data!.arrayBuffer()).equals(todo)).toBe(true); expect((await abre(ruta(pepe))).ok).toBe(false) // en la carpeta de otro, no
  }, 30000)
  test('ver una serie juntos: a su sala entran ella y su preparador; nadie más, ni sin el permiso nuevo', async () => {
    const entra = async (c: SupabaseClient, tema: string) => { const { data } = await c.auth.getSession(); await c.realtime.setAuth(data.session?.access_token ?? null); const k = c.channel(tema, { config: { private: true } }), oido: unknown[] = []; k.on('broadcast', { event: 'e' }, (m) => oido.push(m.payload)); const e = await new Promise<string>((ok) => { const h = setTimeout(() => ok('TARDE'), 6000); k.subscribe((q) => { if (q !== 'CLOSED') { clearTimeout(h); ok(q) } }) }); return { k, e, oido } }
    const sala = 'directo:' + lola.id, l = await entra(lola.c, sala), k = await entra(coach.c, sala); expect([l.e, k.e]).toEqual(['SUBSCRIBED', 'SUBSCRIBED'])
    for (const q of [pepe, otro]) { const x = await entra(q.c, sala); expect(x.e).toBe('CHANNEL_ERROR'); await q.c.removeChannel(x.k) }
    const x = await entra(nuevo(), sala); expect(x.e).toBe('CHANNEL_ERROR'); const ajena = await entra(coach.c, 'directo:' + ana.id); expect(ajena.e).toBe('CHANNEL_ERROR'); await coach.c.removeChannel(ajena.k) // Ana sigue con el permiso de antes
    await k.k.send({ type: 'broadcast', event: 'e', payload: { pos: 2.5 } }); expect(await espera(() => l.oido.length > 0)).toBe(true); expect(l.oido[0]).toMatchObject({ pos: 2.5 })
    await lola.c.removeChannel(l.k); await coach.c.removeChannel(k.k)
  }, 40000)
  test('lo que ocupa cada uno solo lo sabe su preparador', async () => { const u = await rpc(coach.c, 'uso_estudio'); expect(u[lola.id]).toBeGreaterThan(6e6); expect((await rpc(otro.c, 'uso_estudio'))[lola.id]).toBeUndefined(); await expect(rpc(lola.c, 'uso_estudio')).rejects.toThrow() })
  test('al retirar el permiso el preparador deja de verlo todo, y el atleta puede borrar lo suyo', async () => {
    const r = ruta(lola); await sube(lola, r); await sinc(lola, [toma('lo-t9', lola, r)]); await rpc(lola.c, 'retirar_consentimiento'); expect((await baja(coach, r)).error).toBeTruthy(); expect((await sinc(coach)).cambios.some((c: { id: string }) => c.id.startsWith('lo-'))).toBe(false)
    expect((await lola.c.storage.from(B).remove([r])).data).toHaveLength(1); await rpc(lola.c, 'aceptar_consentimiento', { version: '6', texto_sha256: HASH }); expect((await sinc(lola, [{ tipo: 'borrar', id: 'lo-t9', atletaId: lola.id }])).rechazadas).toEqual([])
  })
})

describe('preparación con más de un deporte', () => {
  const ahora = () => new Date().toISOString(), op = (tipo: string, clase: string, id: string, atletaId: string, datos?: unknown, at = Date.now()) => ({ tipo, clase, id, atletaId, ...(datos !== undefined && { datos }), at })
  const act = (x: Record<string, unknown> = {}) => ({ planId: null, sesionId: null, modalidad: 'carrera', nombre: 'Rodaje', fecha: '2027-01-05', inicio: null, fin: null, v: {}, parciales: {}, m: {}, ...x })
  const conv = (nombre: string) => ({ nombre, bases: { version: 'v1' }, creada: ahora(), pruebas: [{ id: 'cuerda', nombre: 'Cuerda', tipo: 'cuerda', unidad: 's', sentido: 'menos', corte: 12 }] }), marca = (conv: string, x: Record<string, unknown> = {}) => ({ convocatoriaId: conv, pruebaId: 'cuerda', clase: 'ensayo', fecha: '2027-01-05', valor: 11.5, valida: true, datos: {}, creada: ahora(), ...x })
  type R = { rechazadas: { motivo: string }[]; cambios: { id: string; borrado?: boolean; datos: Record<string, any> }[] }
  const s = (c: Cuenta, ops: unknown[] = []) => sinc(c, ops) as Promise<R>
  let clara: Cuenta, dario: Cuenta, K: string
  beforeAll(async () => { K = randomUUID().slice(0, 8); clara = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Clara Ficticia' }), `clara${K}@prueba.test`); dario = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Dario Ficticio' }), `dario${K}@prueba.test`); for (const c of [clara, dario]) await rpc(c.c, 'aceptar_consentimiento', { version: '6', texto_sha256: HASH }) }, 30000)
  afterAll(async () => { for (const c of [clara, dario]) if (c) await rpc(c.c, 'eliminar_cliente', { atleta: c.id }).catch(() => {}) })
  test('lo que define el preparador no lo toca el atleta, y lo del atleta no pasa a otro', async () => {
    const C = `${K}-sepa`, r = await s(coach, [op('guardar', 'convocatoria', C, clara.id, conv('Una')), op('guardar', 'referencia', `${K}-p`, clara.id, { clave: 'P', nombre: 'Vuelta', unidad: 's', fuente: { tipo: 'manual' }, valor: 100, creada: ahora() })]); expect(r.rechazadas).toEqual([])
    for (const clase of ['convocatoria', 'referencia', 'temporada', 'ajuste', 'autorizacion']) expect((await s(clara, [op('guardar', clase, `${K}-x-${clase}`, clara.id, { que: 'Buceo', estado: 'si', creada: ahora() })])).rechazadas.length, clase).toBe(1)
    expect((await s(clara, [op('guardar', 'actividad', `${K}-a1`, clara.id, act({ v: { minutos: 30, rpe: 3 }, m: { 'v:minutos': 1, 'v:rpe': 1 } })), op('guardar', 'marca', `${K}-m1`, clara.id, marca(C))])).rechazadas).toEqual([])
    const suyo = await s(clara), ajeno = await s(dario), otroP = await s(otro); expect(ver(suyo, C)).toBeTruthy(); for (const id of [C, `${K}-p`, `${K}-a1`, `${K}-m1`]) { expect(ver(ajeno, id), id).toBeUndefined(); expect(ver(otroP, id), id).toBeUndefined() }
    expect((await dario.c.from('registros').select('id').eq('atleta_id', clara.id)).data ?? []).toEqual([])
    for (const x of [op('guardar', 'actividad', `${K}-a1`, clara.id, act({ fin: 5 })), op('guardar', 'marca', `${K}-m9`, clara.id, marca(C)), op('borrar', 'marca', `${K}-m1`, clara.id)]) expect((await s(dario, [x])).rechazadas.length).toBe(1)
    expect((await s(otro, [op('guardar', 'convocatoria', C, clara.id, conv('Robada'))])).rechazadas.length).toBe(1); expect(ver(await s(clara), C)!.datos.nombre).toBe('Una')
  })
  test('el atleta no se valida a sí mismo, y no pisa lo que decidió su preparador', async () => {
    const C = `${K}-sepa`, id = `${K}-m2`; await s(clara, [op('guardar', 'marca', id, clara.id, marca(C, { visto: { at: ahora(), valida: true } }))]); expect(ver(await s(coach), id)!.datos.visto).toBeUndefined()
    await s(coach, [op('guardar', 'marca', id, clara.id, marca(C, { visto: { at: ahora(), valida: false, nota: 'Salida nula' } }))]); await s(clara, [op('guardar', 'marca', id, clara.id, marca(C, { nota: 'Con viento' }))]); expect(ver(await s(clara), id)!.datos).toMatchObject({ nota: 'Con viento', visto: { valida: false } })
    // si cambia el resultado, vuelve a quedar por revisar
    await s(clara, [op('guardar', 'marca', id, clara.id, marca(C, { valor: 11.2 }))]); expect(ver(await s(clara), id)!.datos.visto).toBeUndefined()
  })
  test('dos móviles sobre la misma sesión: se unen, no se duplican, y lo tardío no pisa lo nuevo', async () => {
    const id = `${K}-a2`, t = Date.now() - 60000, p = (q: string, seg: number, at: number) => ({ [q]: { id: q, orden: +q.slice(1), metros: 400, segundos: seg, at } })
    await s(clara, [op('guardar', 'actividad', id, clara.id, act({ v: { rpe: 6 }, m: { 'v:rpe': t + 10 }, parciales: p('p1', 98, t + 10) }), t + 10)])
    await s(clara, [op('guardar', 'actividad', id, clara.id, act({ v: { minutos: 50 }, m: { 'v:minutos': t + 20 }, parciales: { ...p('p2', 102, t + 20), ...p('p1', 150, t + 1) } }), t + 20)])
    // el móvil que estuvo sin red manda después lo que apuntó antes
    await s(clara, [op('guardar', 'actividad', id, clara.id, act({ v: { rpe: 9 }, m: { 'v:rpe': t + 5 } }), t + 5)])
    const xs = (await s(clara)).cambios.filter((c) => c.id === id); expect(xs).toHaveLength(1); expect(xs[0]!.datos.v).toEqual({ rpe: 6, minutos: 50 }); expect(Object.keys(xs[0]!.datos.parciales).sort()).toEqual(['p1', 'p2']); expect(xs[0]!.datos.parciales.p1.segundos).toBe(98)
  })
  test('un plan solo con carrera se puede aprobar; uno vacío, no', async () => {
    const con = `${K}-r1`, sin = `${K}-r2`, contenido = { nombre: 'Solo carrera', dias: [], otras: [{ id: 's', nombre: 'Rodaje', modalidad: 'carrera', dia: 2, pauta: { tramos: [] } }] }
    expect((await s(coach, [plan(clara.id, con, { contenido }), plan(clara.id, sin, { contenido: { nombre: 'Nada', dias: [] } })])).rechazadas).toEqual([])
    expect((await s(coach, [{ tipo: 'aprobar', clase: 'plan', id: sin, atletaId: clara.id }])).rechazadas.length).toBe(1); expect((await s(coach, [{ tipo: 'aprobar', clase: 'plan', id: con, atletaId: clara.id }])).rechazadas).toEqual([]); expect(ver(await s(clara), con)!.datos.estado).toBe('activo')
  })
  test('al exportar a un cliente sale todo lo suyo, también lo nuevo', async () => { const e = JSON.stringify(await rpc(coach.c, 'exportar_cliente', { atleta: clara.id })); for (const q of [`${K}-sepa`, `${K}-a2`, `${K}-m2`, `${K}-p`]) expect(e, q).toContain(q) })
})

describe('decidir de una vez', () => {
  let ana: Cuenta, beto: Cuenta, otro: Cuenta
  beforeAll(async () => { const K = randomUUID().slice(0, 8), cod = 'OTRO-PREP-' + K.slice(0, 4).toUpperCase() + '-ZZ23-4567'
    ana = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Ana Ficticia' }), `anad${K}@prueba.test`); beto = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Beto Ficticio' }), `betod${K}@prueba.test`)
    await bd.query("insert into public.invitaciones (nombre, codigo_hash, caduca) values ('Otro', privado.huella($1), now() + interval '1 day')", [cod]); otro = await alta(cod, `otrod${K}@prueba.test`); for (const c of [ana, beto]) await rpc(c.c, 'aceptar_consentimiento', { version: '6', texto_sha256: HASH }) }, 30000)
  afterAll(async () => { for (const c of [ana, beto]) if (c) await rpc(c.c, 'eliminar_cliente', { atleta: c.id }).catch(() => {}); if (otro) await bd.query('delete from auth.users where id=$1', [otro.id]) })
  const lote = (atletaId: string, ops: Record<string, unknown>[], si: unknown[] = [], visto = 0, opId = randomUUID()) => ({ opId, tipo: 'lote', id: opId, atletaId, at: Date.now(), ops: ops.map((o) => ({ opId: randomUUID(), at: Date.now(), atletaId, ...o })), si, visto })
  const seq = async (x: Cuenta) => { let d = 0; for (;;) { const r = await sinc(x, [], d); d = r.seq; if (!r.mas) return d } }
  const de = async (id: string, atletaId: string) => (await bd.query('select datos, at, borrado from public.registros where espacio=$1 and id=$2', [atletaId, id])).rows[0]
  const activo = async (atletaId: string) => (await bd.query("select id, at from public.registros where atleta_id=$1 and clase='plan' and datos->>'tipo'='rutina' and datos->>'estado'='activo'", [atletaId])).rows

  test('publica plan, respuesta, nota, mensaje y leídos a la vez; repetido no hace nada', async () => {
    await rpc(ana.c, 'enviar_mensaje', { id: randomUUID(), atleta: ana.id, texto: '¿Puedo cambiar el press?' })
    const id = randomUUID(), m = randomUUID(), antes = await activo(ana.id), l = lote(ana.id, [plan(ana.id, id), { tipo: 'aprobar', id }, { tipo: 'guardar', clase: 'nota', id: 'decision-v1-' + id, datos: { texto: 'Decisión', at: new Date().toISOString() } }, { tipo: 'mensaje', id: m, texto: 'Te lo cambio.' }, { tipo: 'leidos', hasta: new Date(Date.now() + 1000).toISOString() }], antes.map((r) => ({ id: r.id, at: Number(r.at) })), await seq(coach))
    expect((await sinc(coach, [l])).rechazadas).toEqual([]); expect((await activo(ana.id)).map((r) => r.id)).toEqual([id]); expect((await bd.query("select count(*)::int n from public.mensajes where atleta_id=$1 and autor_id=$1 and leido is null", [ana.id])).rows[0].n).toBe(0)
    const v = (await de(id, ana.id)).datos.version, r2 = await sinc(coach, [l, l]); expect(r2.rechazadas).toEqual([]); expect((await de(id, ana.id)).datos.version).toBe(v); expect((await bd.query('select count(*)::int n from public.mensajes where id=$1', [m])).rows[0].n).toBe(1)
  })
  test('si una parte no vale no entra ninguna, y se dice qué hay de cada cosa', async () => {
    const id = randomUUID(), m = randomUUID(), hay = await activo(ana.id), r = await sinc(coach, [lote(ana.id, [plan(ana.id, id), { tipo: 'mensaje', id: m, texto: 'No debería salir' }, { tipo: 'aprobar', id: 'no-existe' }], [], await seq(coach))])
    expect(r.rechazadas[0].motivo).toMatch(/ya no existe/); expect(r.rechazadas[0].hay).toEqual([{ id, hay: null }, { id, hay: null }, { id: 'no-existe', hay: null }].slice(1)); expect(await de(id, ana.id)).toBeUndefined(); expect((await bd.query('select 1 from public.mensajes where id=$1', [m])).rowCount).toBe(0); expect((await activo(ana.id)).map((q) => q.id)).toEqual(hay.map((q) => q.id))
  })
  test('si el plan ha cambiado, si ya se contestó o si ella envía algo mientras, no se publica', async () => {
    const [p] = await activo(ana.id), nota = (id = randomUUID()) => ({ tipo: 'guardar', clase: 'nota', id, datos: { texto: 'x', at: new Date().toISOString() } }), s = await seq(coach)
    expect((await sinc(coach, [lote(ana.id, [nota()], [{ id: p!.id, at: Number(p!.at) - 1 }], s)])).rechazadas[0].motivo).toMatch(/cambiado sus datos/)
    expect((await sinc(coach, [lote(ana.id, [nota()], [{ id: p!.id, at: null }], s)])).rechazadas[0].motivo).toMatch(/otro dispositivo/)
    await sinc(ana, [{ tipo: 'guardar', clase: 'revision', id: 'rev-lote', atletaId: ana.id, datos: { semana: '2026-12-21', enviada: new Date().toISOString(), energia: 3, sueno: 3, hambre: 3, estres: 3, agujetas: 3, dieta: 3, molestias: 'el hombro', comentario: '' } }])
    expect((await sinc(coach, [lote(ana.id, [nota()], [], s)])).rechazadas[0].motivo).toMatch(/algo nuevo/); expect((await sinc(coach, [lote(ana.id, [nota()], [], await seq(coach))])).rechazadas).toEqual([])
  })
  test('ni otro preparador, ni el cliente, ni una decisión que toque a dos personas', async () => {
    const n = (atletaId: string) => ({ tipo: 'guardar', clase: 'nota', id: randomUUID(), atletaId, datos: { texto: 'x', at: new Date().toISOString() } })
    for (const [quien, l] of [[otro, lote(ana.id, [n(ana.id)])], [ana, lote(ana.id, [n(ana.id)])], [coach, lote(ana.id, [n(beto.id)], [], 1e12)]] as const) expect((await sinc(quien, [l])).rechazadas, quien.correo).toHaveLength(1)
  })
  test('las reglas y los avisos son del preparador: nadie más los ve ni los escribe', async () => {
    const id = randomUUID(), g = (clase: string, datos: unknown, i = randomUUID()) => ({ tipo: 'guardar', clase, id: i, atletaId: null, datos }); expect((await sinc(coach, [g('regla', { que: 'suelo', n: 1500, activa: true, creada: new Date().toISOString() }, id)])).rechazadas.map((q: { motivo: string }) => q.motivo)).toEqual([])
    expect(ver(await sinc(coach), id)).toBeTruthy(); for (const q of [ana, otro]) { expect(ver(await sinc(q), id)).toBeUndefined(); expect((await q.c.from('registros').select('id').eq('id', id)).data).toEqual([]) } expect((await sinc(ana, [g('regla', { que: 'suelo', activa: true })])).rechazadas).toHaveLength(1); expect((await sinc(coach, [{ tipo: 'borrar', id, atletaId: null }])).rechazadas).toEqual([])
  })
  test('un aviso automático sale solo si se ha encendido y autorizado, en su horario, una vez y nunca en una pausa', async () => {
    const hoy = '2027-02-10', a = (h: string) => `${hoy}T${h}:00+01:00`, sale = async (t: string) => (await bd.query('select privado.enviar_flujos($1) n', [t])).rows[0].n, cuantos = async () => (await bd.query("select count(*)::int n from public.mensajes where texto like 'AUTO %' and atleta_id=$1", [ana.id])).rows[0].n
    const f = (extra: object) => ({ tipo: 'guardar', clase: 'flujo', id: 'flujo-registros', atletaId: null, at: Date.now(), datos: { que: 'registros', activo: true, solo: true, dias: 3, desde: '10:00', hasta: '20:00', texto: 'AUTO {nombre}, ¿todo bien?', ...extra } })
    await bd.query("update public.registros set datos = datos || '{\"aprobado\":\"2027-01-05T10:00:00.000Z\"}' where atleta_id = $1 and clase = 'plan' and datos ? 'aprobado'", [ana.id]); await bd.query("insert into public.registros (espacio,id,clase,atleta_id,datos,at,autor) values ($1,'dia-auto','dia',$1,'{\"fecha\":\"2027-02-05\",\"comidas\":{},\"m\":{}}',1,$1)", [ana.id])
    await sinc(coach, [f({})]); expect(await sale(a('12:00'))).toBe(0) // sin su autorización, no
    await sinc(coach, [f({ autorizado: new Date().toISOString() })]); expect(await sale(a('08:00'))).toBe(0)
    await bd.query("insert into public.registros (espacio,id,clase,atleta_id,datos,at,autor) values ($1,'pausa-auto','pausa',$1,'{\"desde\":\"2027-02-09\",\"hasta\":\"2027-02-11\",\"motivo\":\"vacaciones\"}',1,$1)", [ana.id]); await sale(a('12:00')); expect(await cuantos()).toBe(0)
    await bd.query("update public.registros set borrado = true where id = 'pausa-auto'"); await sale(a('12:00')); expect(await cuantos()).toBe(1); await sale(a('12:30')); await sale('2027-02-11T12:00:00+01:00'); expect(await cuantos()).toBe(1)
    expect((await bd.query("select texto from public.mensajes where texto like 'AUTO %' and atleta_id=$1", [ana.id])).rows[0].texto).toBe('AUTO Ana, ¿todo bien?')
    await sinc(coach, [f({ que: 'cobro', autorizado: new Date().toISOString() })]); await bd.query('delete from privado.flujos_enviados'); expect(await sale('2027-02-12T12:00:00+01:00')).toBe(0) // el dinero nunca sale solo
  })
})

describe('Apple Salud y Health Connect', () => {
  let ana: Cuenta, beto: Cuenta, otro: Cuenta; const dia = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), T0 = Date.now()
  const consiente = (x: Cuenta, metricas: string[], compartir = true) => rpc(x.c, 'salud_consentir', { metricas, compartir, version: '1', texto_sha256: HASH })
  const conexion = (x: Cuenta, id: string, extra = {}) => ({ tipo: 'guardar', clase: 'conexion', id, atletaId: x.id, datos: { de: 'apple', aparato: 'iPhone', metricas: ['pasos'], estado: 'activa', alta: new Date().toISOString(), ...extra } })
  const resumen = (x: Cuenta, n: number, v: Record<string, unknown>, con: string, extra = {}) => ({ tipo: 'guardar', clase: 'salud', id: `${x.id}:salud:${dia(n)}`, atletaId: x.id, datos: { fecha: dia(n), de: 'apple', conexion: con, v, completo: true, zona: 'Europe/Madrid', leido: new Date().toISOString(), ...extra } })
  const de = async (x: Cuenta, n: number) => (await bd.query('select datos, borrado, at from public.registros where espacio=$1 and id=$2', [x.id, `${x.id}:salud:${dia(n)}`])).rows[0]
  beforeAll(async () => { const K = randomUUID().slice(0, 8), cod = 'OTRO-SALU-' + K.slice(0, 4).toUpperCase() + '-ZZ23-4567'
    ana = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Ana Salud' }), `anas${K}@prueba.test`); beto = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Beto Salud' }), `betos${K}@prueba.test`)
    await bd.query("insert into public.invitaciones (nombre, codigo_hash, caduca) values ('Otro', privado.huella($1), now() + interval '1 day')", [cod]); otro = await alta(cod, `otros${K}@prueba.test`); for (const c of [ana, beto]) await rpc(c.c, 'aceptar_consentimiento', { version: '7', texto_sha256: HASH }) }, 30000)
  afterAll(async () => { for (const c of [ana, beto]) if (c) await rpc(c.c, 'eliminar_cliente', { atleta: c.id }).catch(() => {}); if (otro) await bd.query('delete from auth.users where id=$1', [otro.id]) })

  test('sin su permiso propio no entra nada, aunque tenga el general', async () => {
    const r = await sinc(ana, [conexion(ana, 'mov-0'), resumen(ana, 1, { pasos: 8000 }, 'mov-0')]); expect(r.rechazadas.map((q: { motivo: string }) => q.motivo)).toEqual(Array(2).fill('Falta aceptar el permiso de Salud y dispositivos'))
    await expect(consiente(ana, [])).rejects.toThrow(/al menos un dato/); await expect(consiente(ana, ['inventada'])).rejects.toThrow(); await expect(consiente(coach, ['pasos'])).rejects.toThrow(/permiso/i)
  })
  test('solo lo aceptado, con valores posibles y desde el móvil conectado', async () => {
    await consiente(ana, ['pasos', 'sueno']); expect((await sinc(ana, [conexion(ana, 'mov-1'), resumen(ana, 1, { pasos: 9000, sueno: 7.5 }, 'mov-1')])).rechazadas).toEqual([])
    const mal = async (o: object) => (await sinc(ana, [o])).rechazadas[0]?.motivo
    expect(await mal(resumen(ana, 2, { pasos: 9000, peso: 70 }, 'mov-1'))).toMatch(/no has aceptado/); expect(await mal(resumen(ana, 2, { pasos: 0 }, 'mov-1'))).toMatch(/imposible/); expect(await mal(resumen(ana, 2, { pasos: '9000' }, 'mov-1'))).toMatch(/no válidos/); expect(await mal(resumen(ana, 2, { ubicacion: 1 }, 'mov-1'))).toMatch(/no válidos/)
    expect(await mal(resumen(ana, 2, { pasos: 9000 }, 'mov-x'))).toMatch(/ya no es el conectado/); expect(await mal(resumen(ana, 2, { pasos: 9000 }, 'mov-1', { entrenos: [] }))).toMatch(/no has aceptado/); expect(await mal({ ...resumen(ana, 2, { pasos: 9000 }, 'mov-1'), id: ana.id + ':salud:otro' })).toMatch(/no válidos/); expect(await mal(resumen(ana, 900, { pasos: 9000 }, 'mov-1'))).toMatch(/no válidos/)
  })
  test('nadie más lo escribe ni lo lee: ni su preparador escribe, ni otra persona, ni otro preparador, ni sin cuenta', async () => {
    for (const x of [coach, beto, otro]) expect((await sinc(x, [resumen(ana, 3, { pasos: 1 }, 'mov-1')])).rechazadas).toHaveLength(1)
    expect((await sinc(coach, [{ tipo: 'borrar', clase: 'salud', id: `${ana.id}:salud:${dia(1)}`, atletaId: ana.id }])).rechazadas).toHaveLength(1)
    const lee = async (c: SupabaseClient) => (await c.from('registros').select('id').eq('atleta_id', ana.id).in('clase', ['salud', 'conexion'])).data ?? []
    expect(await lee(ana.c)).toHaveLength(2); expect(await lee(coach.c)).toHaveLength(2); expect(await lee(beto.c)).toEqual([]); expect(await lee(otro.c)).toEqual([]); expect(await lee(nuevo())).toEqual([])
    for (const x of [beto, otro]) expect(JSON.stringify(await sinc(x))).not.toContain(ana.id + ':salud'); expect((await coach.c.from('salud_consentimientos').select('*')).data).toEqual([]); expect((await ana.c.from('salud_consentimientos').select('metricas')).data).toHaveLength(1); expect((await ana.c.from('salud_consentimientos').insert({ perfil_id: ana.id })).error).toBeTruthy()
  })
  test('al dejar de compartir, desaparece también de los dispositivos de su preparador', async () => {
    const id = `${ana.id}:salud:${dia(1)}`, a = await sinc(coach); expect(ver(a, id)!.datos.v).toEqual({ pasos: 9000, sueno: 7.5 }); let s = a.seq; expect(a.atletas.find((q: { id: string }) => q.id === ana.id).salud.compartir).toBe(true)
    await consiente(ana, ['pasos', 'sueno'], false); const b = await sinc(coach, [], s); s = b.seq; expect(ver(b, id)).toMatchObject({ borrado: true, datos: {} }); expect(b.atletas.find((q: { id: string }) => q.id === ana.id).salud).toBeNull()
    expect(ver(await sinc(ana), id)!.borrado).toBe(false); expect((await coach.c.from('registros').select('id').eq('clase', 'salud')).data).toEqual([]); expect(JSON.stringify(await rpc(coach.c, 'exportar_cliente', { atleta: ana.id }))).not.toContain(id); expect(JSON.stringify(await rpc(ana.c, 'exportar_cliente', { atleta: ana.id }))).toContain(id)
    await consiente(ana, ['pasos', 'sueno']); expect(ver(await sinc(coach, [], s), id)).toMatchObject({ borrado: false, datos: { v: { pasos: 9000 } } })
  })
  test('si cambia de preparador, el nuevo no hereda el permiso', async () => {
    const quien = async () => (await bd.query('select privado.comparte_salud($1) c', [ana.id])).rows[0].c; expect(await quien()).toBe(true)
    await bd.query('update public.perfiles set preparador_id=$1 where id=$2', [otro.id, ana.id]); expect(await quien()).toBe(false); expect(JSON.stringify(await sinc(otro))).not.toContain('"pasos"'); await bd.query('update public.perfiles set preparador_id=$1 where id=$2', [coach.id, ana.id]); expect(await quien()).toBe(true)
  })
  test('quitar un dato borra lo recogido de ese dato y queda constancia de lo aceptado antes', async () => {
    await consiente(ana, ['pasos']); expect((await de(ana, 1)).datos.v).toEqual({ pasos: 9000 }); expect((await bd.query('select metricas, retirado is not null r from public.salud_consentimientos where perfil_id=$1 order by id', [ana.id])).rows.at(-2)).toEqual({ metricas: ['pasos', 'sueno'], r: true })
  })
  test('la llave del móvil solo sirve para mandar resúmenes de esa persona, une sin borrar y repetir no cambia nada', async () => {
    const llave = randomUUID() + randomUUID(), h = (await bd.query("select encode(sha256(convert_to($1,'utf8')),'hex') h", [llave])).rows[0].h, anon = nuevo(); await rpc(ana.c, 'salud_llave', { conexion: 'mov-1', huella: h })
    expect((await bd.query('select huella from privado.salud_llaves where perfil_id=$1', [ana.id])).rows).toEqual([{ huella: h }])
    const d = [{ fecha: dia(1), v: { pasos: 9100 }, completo: true, zona: 'Europe/Madrid' }, { fecha: dia(0), v: { pasos: 3000 }, completo: false, zona: 'Europe/Madrid' }]
    expect(await rpc(anon, 'salud_subir', { llave, dias: d })).toBe(2); expect((await de(ana, 1)).datos).toMatchObject({ v: { pasos: 9100 }, conexion: 'mov-1', de: 'apple' }); expect(await rpc(anon, 'salud_subir', { llave, dias: d })).toBe(0)
    expect(await rpc(anon, 'salud_subir', { llave, dias: [{ fecha: dia(1), v: { peso: 70 }, completo: true }, { fecha: dia(3), v: { pasos: 0, ubicacion: 3 }, completo: true, entrenos: [{ tipo: 'correr' }] }] })).toBe(0); expect((await de(ana, 1)).datos.v).toEqual({ pasos: 9100 }); expect(await de(ana, 3)).toBeUndefined(); await expect(rpc(anon, 'salud_subir', { llave: 'otra', dias: [] })).rejects.toThrow(/permiso/i); await expect(rpc(anon, 'salud_subir', { llave: null, dias: [] })).rejects.toThrow(/permiso/i)
    await expect(rpc(beto.c, 'salud_llave', { conexion: 'mov-1', huella: h })).rejects.toThrow(/permiso/i); await expect(rpc(anon, 'salud_consentir', { metricas: ['pasos'], compartir: true, version: '1', texto_sha256: HASH })).rejects.toThrow()
    // una lectura vieja que llega tarde desde la app no pisa la nueva
    await sinc(ana, [{ ...resumen(ana, 1, { pasos: 5 }, 'mov-1'), at: T0 - 864e5 }]); expect((await de(ana, 1)).datos.v.pasos).toBe(9100)
    // otro móvil: el anterior queda sustituido y su llave deja de valer
    expect((await sinc(ana, [conexion(ana, 'mov-2', { de: 'android', aparato: 'Pixel' })])).rechazadas).toEqual([]); expect((await bd.query("select id, datos->>'estado' e from public.registros where espacio=$1 and clase='conexion' order by id", [ana.id])).rows).toEqual([{ id: 'mov-1', e: 'sustituida' }, { id: 'mov-2', e: 'activa' }])
    await expect(rpc(anon, 'salud_subir', { llave, dias: d })).rejects.toThrow(/permiso/i); expect((await sinc(ana, [resumen(ana, 1, { pasos: 1000 }, 'mov-1')])).rechazadas[0].motivo).toMatch(/ya no es/); expect((await sinc(ana, [conexion(ana, 'mov-1')])).rechazadas[0].motivo).toMatch(/ya no es/)
  })
  test('las copias no lo llevan, y borrar no deja contenido en ninguna parte', async () => {
    expect(JSON.stringify((await rpc(coach.c, 'copia_completa')).registros)).not.toContain(':salud:'); await bd.query('select privado.copiar()'); expect((await bd.query("select datos::text t from privado.copias where espacio=$1", [ana.id])).rows.map((r) => r.t).join()).not.toContain(':salud:')
    const s = (await sinc(coach)).seq; await rpc(ana.c, 'salud_retirar', { borrar: true }); expect((await bd.query("select count(*)::int n from public.registros where espacio=$1 and clase in ('salud','conexion') and (not borrado or datos <> '{}')", [ana.id])).rows[0].n).toBe(0)
    expect((await sinc(coach, [], s)).cambios.filter((q: { clase: string }) => q.clase === 'salud').every((q: { borrado: boolean; datos: object }) => q.borrado && !Object.keys(q.datos).length)).toBe(true); expect((await sinc(ana, [resumen(ana, 1, { pasos: 9000 }, 'mov-2')])).rechazadas[0].motivo).toMatch(/Falta aceptar/)
  })
  test('desconectar sin borrar conserva lo recogido, y con el permiso general retirado la llave no sirve', async () => {
    await consiente(beto, ['pasos']); await sinc(beto, [conexion(beto, 'm'), resumen(beto, 1, { pasos: 7000 }, 'm')]); const llave = randomUUID(); await rpc(beto.c, 'salud_llave', { conexion: 'm', huella: (await bd.query("select encode(sha256(convert_to($1,'utf8')),'hex') h", [llave])).rows[0].h })
    await rpc(beto.c, 'retirar_consentimiento'); await expect(rpc(nuevo(), 'salud_subir', { llave, dias: [] })).rejects.toThrow(/permiso/i); await rpc(beto.c, 'aceptar_consentimiento', { version: '7', texto_sha256: HASH })
    await rpc(beto.c, 'salud_retirar', { borrar: false }); expect((await de(beto, 1)).datos.v).toEqual({ pasos: 7000 }); expect((await bd.query("select datos->>'estado' e from public.registros where espacio=$1 and id='m'", [beto.id])).rows[0].e).toBe('quitada'); expect(ver(await sinc(coach), `${beto.id}:salud:${dia(1)}`)!.datos.v).toEqual({ pasos: 7000 }); expect((await sinc(beto, [resumen(beto, 2, { pasos: 7000 }, 'm')])).rechazadas[0].motivo).toMatch(/ya no es el conectado/)
  })
  test('a los 13 meses se borra solo', async () => {
    await consiente(beto, ['pasos']); await sinc(beto, [conexion(beto, 'm2'), resumen(beto, 399, { pasos: 7000 }, 'm2'), resumen(beto, 300, { pasos: 7000 }, 'm2')]); await bd.query('select privado.salud_caduca()'); expect((await de(beto, 399))).toMatchObject({ borrado: true, datos: {} }); expect((await de(beto, 300)).borrado).toBe(false)
  })
})

describe('biblioteca privada de rutinas', () => {
  const fila = (ref: string, nombre: string, huella: string) => ({ ficha: { ref, nombre, estado: 'valida' }, contenido: { sesiones: [], secreto: 'S-' + nombre }, huella, traza: { sha256: 'x' } }), carga = async (a: string, fs: unknown[]) => (await bd.query('select privado.cargar_biblioteca($1,$2) r', [a, JSON.stringify(fs)])).rows[0].r
  test('se carga sin duplicar y lo que cambia entra como versión nueva', async () => {
    expect(await carga(coach.id, [fila('T-001', 'Uno', 'h1'), fila('T-002', 'Dos', 'h2')])).toEqual({ nuevas: 2, cambiadas: 0, iguales: 0 }); expect(await carga(coach.id, [fila('T-001', 'Uno', 'h1'), fila('T-002', 'Dos b', 'h3')])).toEqual({ nuevas: 0, cambiadas: 1, iguales: 1 })
    const ix = await rpc(coach.c, 'biblioteca_indice') as { ref: string; v: number; nombre: string }[]; expect(ix.map((f) => [f.ref, f.v, f.nombre])).toEqual([['T-001', 1, 'Uno'], ['T-002', 2, 'Dos b']]); expect(JSON.stringify(ix)).not.toContain('secreto')
    expect(await rpc(coach.c, 'biblioteca_ver', { referencia: 'T-002' })).toMatchObject({ v: 2, contenido: { secreto: 'S-Dos b' } }); await expect(carga(randomUUID(), [fila('T-001', 'x', 'y')])).rejects.toThrow(/no es un preparador/)
  })
  test('ni un cliente, ni otro preparador, ni nadie sin entrar la ve; y no viaja al sincronizar', async () => {
    const ana = await alta(await rpc(coach.c, 'crear_invitacion', { nombre: 'Lectora' }) as string, 'lectora@prueba.test')
    for (const f of ['biblioteca_indice', 'biblioteca_ver'] as const) { const a = f === 'biblioteca_ver' ? { referencia: 'T-001' } : {}; await expect(rpc(ana.c, f, a)).rejects.toThrow(/permiso/i); await expect(rpc(nuevo(), f, a)).rejects.toThrow() }
    expect(await rpc(otro.c, 'biblioteca_indice')).toEqual([]); expect(await rpc(otro.c, 'biblioteca_ver', { referencia: 'T-001' })).toBeNull()
    for (const q of [ana, coach]) expect(JSON.stringify(await sinc(q))).not.toContain('S-Uno'); for (const q of [ana.c, coach.c]) { await expect(rpc(q, 'cargar_biblioteca', { duenyo: coach.id, filas: [] })).rejects.toThrow(); expect((await q.from('biblioteca' as never).select('*')).error).toBeTruthy() }
  })
})

describe('app privada: invitaciones y uso', () => {
  const mira = (codigo: string, corto = false, c = nuevo()) => rpc(c, 'mirar_invitacion', { codigo, con_corto: corto }) as Promise<{ estado: string; nombre?: string; corto?: string; caduca?: string }>
  const invita = (nombre: string) => rpc(coach.c, 'nueva_invitacion', { nombre, ficha: {} }) as Promise<{ id: string; codigo: string }>
  const crea = (codigo: string, correo: string, clave = CONTRASENA) => rpc(nuevo(), 'crear_cuenta', { codigo, correo, clave }) as Promise<string>
  const borra = async (correo: string) => { await bd.query('delete from auth.users where email = $1', [correo]) }
  const fila = async (id: string) => (await bd.query('select * from public.invitaciones where id = $1', [id])).rows[0]
  let ana: Cuenta, beto: Cuenta; beforeAll(async () => { ana = await alta((await invita('Ada Ficticia')).codigo, 'ada@prueba.test'); beto = await alta((await invita('Blas Ficticio')).codigo, 'blas@prueba.test') })
  const limpia = () => bd.query('delete from privado.intentos')

  test('abrir el enlace lo deja apuntado, y el código corto sirve para dar de alta una sola vez', async () => {
    await limpia(); const i = await invita('Eva Ficticia'); expect((await fila(i.id)).abierta).toBeNull()
    const a = await mira(i.codigo, true); expect(a).toMatchObject({ estado: 'vale', nombre: 'Eva Ficticia', preparador: 'Preparador Prueba' }); expect(a.corto).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
    expect((await fila(i.id)).abierta).not.toBeNull()
    expect((await mira(a.corto!.toLowerCase().replace('-', ' '))).estado).toBe('vale')
    // dos a la vez con el largo y el corto: entra uno
    const r = await Promise.allSettled([crea(a.corto!, 'eva1'), crea(i.codigo, 'eva2')]); expect(r.filter((q) => q.status === 'fulfilled')).toHaveLength(1)
    expect((await mira(a.corto!)).estado).toBe('usada'); expect((await mira(i.codigo)).estado).toBe('usada')
    await expect(crea(a.corto!, 'eva3')).rejects.toThrow(/INVITACION/)
    expect((await bd.query("select raw_user_meta_data m from auth.users where email like 'eva%@sayago.invalid'")).rows).toEqual([{ m: {} }])
    await borra('eva1@sayago.invalid'); await borra('eva2@sayago.invalid')
  })
  test('pedir otro código corto anula el anterior, y uno caducado no vale', async () => {
    await limpia(); const i = await invita('Fer Ficticio'), a = (await mira(i.codigo, true)).corto!, b = (await mira(i.codigo, true)).corto!; expect(a).not.toBe(b); expect((await mira(a)).estado).toBe('no')
    await bd.query("update privado.activaciones set caduca = now() - interval '1 minute' where invitacion_id = $1", [i.id]); expect((await mira(b)).estado).toBe('no'); await expect(crea(b, 'fer')).rejects.toThrow(/INVITACION/)
  })
  test('renovar cambia el enlace y deja sin valor el de antes y su código corto', async () => {
    await limpia(); const i = await invita('Gala Ficticia'), corto = (await mira(i.codigo, true)).corto!; await bd.query("update public.invitaciones set caduca = now() - interval '1 day' where id = $1", [i.id]); expect((await mira(i.codigo)).estado).toBe('caducada')
    await expect(rpc(otro.c, 'renovar_invitacion', { invitacion: i.id })).rejects.toThrow(/renovar/); await expect(rpc(ana.c, 'renovar_invitacion', { invitacion: i.id })).rejects.toThrow()
    const n = await rpc(coach.c, 'renovar_invitacion', { invitacion: i.id }) as { codigo: string }; expect((await mira(i.codigo)).estado).toBe('no'); expect((await mira(corto)).estado).toBe('no'); expect((await mira(n.codigo)).estado).toBe('vale')
    await rpc(coach.c, 'anular_invitacion', { invitacion: i.id }); expect((await mira(n.codigo)).estado).toBe('no')
  })
  test('«enviada» solo la marca su preparador', async () => {
    const i = await invita('Hugo Ficticio'); await rpc(otro.c, 'marcar_invitacion', { invitacion: i.id, si: true }); expect((await fila(i.id)).enviada).toBeNull()
    await rpc(coach.c, 'marcar_invitacion', { invitacion: i.id, si: true }); expect((await fila(i.id)).enviada).not.toBeNull()
    expect((await otro.c.from('invitaciones').select('id').eq('id', i.id)).data).toEqual([])
  })
  test('probar códigos a ciegas se frena, y no se guarda la dirección de nadie', async () => {
    await limpia(); let ultimo = ''; for (let k = 0; k < 31; k++) ultimo = (await mira('ZZZZ-ZZZZ')).estado; expect(ultimo).toBe('espera')
    const q = (await bd.query('select quien from privado.intentos')).rows; expect(q).toHaveLength(1); expect(q[0].quien).toHaveLength(32); await limpia()
  })
  test('la contraseña no puede ser el usuario', async () => { const i = await invita('Iris Ficticia'); await expect(crea(i.codigo, 'irisficticia', 'IrisFicticia')).rejects.toThrow(/no puede ser tu usuario/) })
  test('sin sesión, solo se puede mirar una invitación y darse de alta con ella', async () => {
    for (const [f, a] of [['nueva_invitacion', { nombre: 'X' }], ['renovar_invitacion', { invitacion: randomUUID() }], ['marcar_invitacion', { invitacion: randomUUID(), si: true }], ['latido', { datos: {} }], ['uso_clientes', {}], ['mi_uso', {}], ['olvidar_aparato', { aparato: randomUUID() }]] as const) await expect(rpc(nuevo(), f, a), f).rejects.toThrow()
    await expect(rpc(ana.c, 'nueva_invitacion', { nombre: 'X' })).rejects.toThrow(/preparador/)
  })
  test('el uso: cada cual apunta el suyo, su preparador lo ve y nadie más', async () => {
    const dispositivo = randomUUID(), datos = { dispositivo, modo: 'instalada', sistema: 'ios', version: 'abc1234', avisos: 'no', pendientes: 2, sinc: true }
    expect(await rpc(ana.c, 'latido', { datos })).toEqual({ contrato: 1 }); await rpc(ana.c, 'latido', { datos: { ...datos, pendientes: 0, sinc: false, tutorial: true, version: 'def5678' } })
    const v = (await rpc(coach.c, 'uso_clientes') as { id: string; tutorial: string | null; aparatos: { dispositivo: string; version: string; pendientes: number; sinc: string | null }[]; invitacion: { usada: string } | null }[]), a = v.find((q) => q.id === ana.id)!, b = v.find((q) => q.id === beto.id)!
    expect(a.aparatos).toHaveLength(1); expect(a.aparatos[0]).toMatchObject({ dispositivo, version: 'def5678', pendientes: 0 }); expect(a.aparatos[0]!.sinc).not.toBeNull(); expect(a.tutorial).not.toBeNull(); expect(a.invitacion?.usada).toBeTruthy()
    expect(b.aparatos).toEqual([]); expect(b.tutorial).toBeNull() // no se sabe: no es lo mismo que «no»
    expect(await rpc(otro.c, 'uso_clientes')).toEqual([]); await expect(rpc(ana.c, 'uso_clientes')).rejects.toThrow()
    expect((await rpc(ana.c, 'mi_uso') as { id: string }).id).toBe(ana.id); await rpc(beto.c, 'olvidar_aparato', { aparato: dispositivo }); expect((await rpc(ana.c, 'mi_uso') as { aparatos: unknown[] }).aparatos).toHaveLength(1)
    await rpc(ana.c, 'olvidar_aparato', { aparato: dispositivo }); expect((await rpc(ana.c, 'mi_uso') as { aparatos: unknown[] }).aparatos).toHaveLength(0)
  })
  test('diez aparatos como mucho, y datos fuera de lugar no entran', async () => {
    for (let k = 0; k < 12; k++) await rpc(beto.c, 'latido', { datos: { dispositivo: randomUUID(), modo: 'navegador', sistema: 'android', version: 'x' } }); expect((await rpc(beto.c, 'mi_uso') as { aparatos: unknown[] }).aparatos).toHaveLength(10)
    await expect(rpc(beto.c, 'latido', { datos: { dispositivo: randomUUID(), modo: 'otro', sistema: 'ios', version: 'x' } })).rejects.toThrow()
  })
})
