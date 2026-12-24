/* Asesoría completa contra un Supabase local (npx supabase start): un preparador y dos clientes ficticios, cada uno en su navegador.
   Uso: node tests/e2e/asesoria.mjs [ancho del preparador] [ancho de Ana]. Vacía la base local antes de empezar. */
import { execSync, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import pg from 'pg'
const { chromium } = createRequire('/')('playwright'), WC = +(process.argv[2] ?? 1440), WA = +(process.argv[3] ?? 390), PUERTO = 5200 + (WC % 100), FOTOS = process.env.FOTOS
const env = Object.fromEntries(execSync('npx supabase status -o env 2>/dev/null').toString().split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replaceAll('"', '')]))
assert.match(env.API_URL, /127\.0\.0\.1|localhost/, 'solo contra la base local')
const bd = new pg.Client({ connectionString: env.DB_URL }); await bd.connect()
await bd.query('delete from auth.users; delete from public.invitaciones')
const codigoCoach = (await bd.query("select privado.invitar_preparador('Sergio Prueba') c")).rows[0].c
const SALIDA = `node_modules/.cache/e2e-${PUERTO}` // compilación de producción contra la base local, nunca en dist
execSync(`npx vite build --outDir ${SALIDA} --emptyOutDir --logLevel error`, { env: { ...process.env, VITE_SUPABASE_URL: env.API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: env.PUBLISHABLE_KEY ?? env.ANON_KEY }, stdio: 'inherit' })
const vite = spawn('npx', ['vite', 'preview', '--outDir', SALIDA, '--port', String(PUERTO), '--strictPort'], { detached: true, stdio: 'ignore' }), U = `http://localhost:${PUERTO}/`
for (let i = 0; i < 60; i++) { if (await fetch(U).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)) }
const nav = await chromium.launch(), errores = [], CLAVE = 'una clave larga'
const persona = async (nombre, w, tema) => {
  const ctx = await nav.newContext({ viewport: { width: w, height: w < 900 ? 780 : 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', hasTouch: w < 900, colorScheme: tema, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true }), p = await ctx.newPage(); p.setDefaultTimeout(12000)
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/\[vite\]|ERR_INTERNET_DISCONNECTED|WebSocket|GL Driver/.test(m.text())) errores.push(`${nombre}: ${m.text().slice(0, 300)}`) }); p.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`))
  return { p, ctx, nombre, foto: async (n) => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${nombre}-${n}-${w}.png` }); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'desbordamiento en ' + n) } }
}
const alta = async ({ p }, codigo, correo) => { await p.goto(`${U}#invitacion=${codigo}`); await p.getByRole('heading', { name: /^Hola/ }).waitFor(); await p.getByLabel('Correo').fill(correo); await p.getByLabel(/^Contraseña/).fill(CLAVE); await p.getByRole('button', { name: 'Crear cuenta' }).click() }
const consentir = async ({ p }) => { await p.getByRole('heading', { name: /permiso/ }).waitFor(); assert.ok(await p.getByRole('button', { name: 'Aceptar y empezar' }).isDisabled()); await p.locator('.marcar').click(); await p.getByRole('button', { name: 'Aceptar y empezar' }).click(); await p.locator('.nav').waitFor() }
const ir = (q, n) => q.p.locator('.nav').getByRole('link', { name: n }).click(), linea = (q, t) => q.p.locator('.pendientes li').filter({ hasText: t }), local = (q) => q.p.evaluate(async () => { const o = []; for (const b of await indexedDB.databases()) { const d = await new Promise((k) => { const r = indexedDB.open(b.name); r.onsuccess = () => k(r.result) }); for (const s of ['registros', 'mensajes']) if (d.objectStoreNames.contains(s)) o.push(...await new Promise((k) => { const r = d.transaction(s).objectStore(s).getAll(); r.onsuccess = () => k(r.result) })); d.close() } return JSON.stringify(o) })
const paso = (t) => console.log(`  ${((Date.now() - T) / 1000).toFixed(0)}s ${t}`), T = Date.now()
let c, a, b
try {
  [c, a, b] = await Promise.all([persona('coach', WC, 'dark'), persona('ana', WA, 'light'), persona('beto', 360, 'dark')])
  // Acceso
  await alta(c, codigoCoach, 'coach@prueba.test'); await c.p.getByText('Tu equipo empieza aquí').waitFor()
  const invitar = async (n) => { await c.p.getByRole('button', { name: 'Invitar cliente' }).click(); await c.p.getByLabel('Nombre').fill(n); await c.p.getByRole('button', { name: 'Crear enlace' }).click(); const k = await c.p.locator('.codigo').innerText(); if (n.startsWith('Ana')) await c.foto('invitacion'); await c.p.getByRole('button', { name: 'Cerrar' }).click(); await c.p.getByText(n).waitFor(); return k }
  await c.p.getByRole('button', { name: 'Invitar cliente' }).click(); await c.p.getByRole('heading', { name: 'Antes de invitar' }).waitFor(); await c.foto('responsable'); await c.p.getByLabel(/^Nombre y apellidos/).fill('Preparador de Prueba'); await c.p.getByLabel('Correo de contacto').fill('contacto@prueba.test'); await c.p.getByRole('button', { name: 'Guardar responsable' }).click(); await c.p.getByRole('heading', { name: 'Invitar cliente' }).waitFor(); await c.p.getByRole('button', { name: 'Cerrar' }).click()
  const kA = await invitar('Ana Ficticia'), kB = await invitar('Beto Ficticio')
  await alta(a, kA, 'ana@prueba.test'); await a.p.getByRole('heading', { name: /permiso/ }).waitFor(); await a.p.getByText('contacto@prueba.test').waitFor(); await a.foto('consentimiento'); await a.p.getByRole('link', { name: 'Política de privacidad' }).click(); await a.p.getByText('Agencia Española').waitFor(); await a.p.waitForTimeout(400); await a.foto('privacidad'); await a.p.getByRole('button', { name: 'Cerrar' }).click()
  await a.p.goto(U + 'entreno'); await a.p.getByRole('heading', { name: /permiso/ }).waitFor() // sin permiso no se entra por ninguna ruta
  await consentir(a); if (FOTOS) await a.p.waitForTimeout(3500); await a.foto('vacio'); await alta(b, kB, 'beto@prueba.test'); await consentir(b)
  await b.p.goto(`${U}#invitacion=${kA}`); paso('acceso, invitaciones de un uso y consentimiento')
  await linea(c, 'Ana Ficticia').first().waitFor(); assert.equal(await linea(c, 'Ana Ficticia').count(), 2) // sin rutina y sin dieta
  assert.equal(await c.p.getByRole('heading', { name: 'Al día' }).count(), 0, 'quien tiene algo pendiente no puede salir como al día')
  // Borrador invisible, aprobación con motivo
  await linea(c, 'Sin rutina').filter({ hasText: 'Ana' }).click(); await c.p.getByRole('button', { name: 'Crear desde cero' }).click(); await c.p.getByLabel('Nombre', { exact: true }).fill('Cuerpo entero'); await c.p.getByLabel('Cuándo').selectOption(String(new Date().getDay() || 7))
  const anadir = async (n) => { await c.p.getByRole('button', { name: 'Añadir ejercicio' }).click(); await c.p.getByRole('searchbox').fill(n); await c.p.locator('.selector button').first().click() }
  await anadir('press banca'); await c.p.getByRole('button', { name: 'Subir series' }).click(); await anadir('sentadilla'); await c.p.getByText('Borrador guardado.').waitFor(); await c.foto('editor')
  assert.ok(await c.p.getByRole('button', { name: 'Escribe el motivo para aprobar' }).isDisabled())
  await ir(c, 'Equipo'); await linea(c, 'Rutina sin aprobar').waitFor(); assert.ok(!(await local(a)).includes('Cuerpo entero'), 'Ana no puede tener el borrador'); await a.p.goto(U + 'entreno'); await a.p.getByText('Sin rutina todavía').waitFor()
  await linea(c, 'Rutina sin aprobar').click(); await c.p.getByLabel('Motivo. Lo leerá Ana').fill('Punto de partida: tres días y técnica.'); await c.p.getByRole('button', { name: 'Aprobar rutina' }).click(); await c.p.getByText('Rutina aprobada. Ana ya la tiene.').waitFor()
  await a.p.getByRole('heading', { name: 'Cuerpo entero' }).waitFor(); assert.ok(!(await local(b)).includes('Cuerpo entero')); paso('borrador oculto, aprobado con motivo y recibido al momento')
  await ir(c, 'Equipo'); await linea(c, 'Sin dieta').filter({ hasText: 'Ana' }).click(); await c.p.getByRole('button', { name: 'Crear desde cero' }).click(); await c.p.getByRole('button', { name: 'Añadir comida' }).click(); await c.p.getByRole('button', { name: 'Añadir alimento' }).click(); await c.p.getByRole('searchbox').fill('arroz'); await c.p.locator('.selector button').first().click()
  await c.p.getByLabel('Motivo. Lo leerá Ana').fill('Base sencilla para empezar.'); await c.p.getByRole('button', { name: 'Aprobar dieta' }).click(); await c.p.getByText('Dieta aprobada. Ana ya la tiene.').waitFor(); await ir(a, 'Dieta'); await a.p.getByRole('checkbox', { name: /Comida 1/ }).click()
  await ir(c, 'Equipo'); await c.p.locator('.pendientes').waitFor(); assert.equal(await linea(c, 'Ana Ficticia').count(), 0, 'lo resuelto desaparece solo')
  // Tareas y objetivos
  await c.p.getByRole('link', { name: /Ana Ficticia/ }).first().click(); const id = c.p.url().split('/equipo/')[1].split('/')[0], pest = (n) => c.p.locator('.pestanas').getByRole('link', { name: n }).click()
  await pest('Tareas'); await c.p.getByRole('button', { name: 'Añadir tarea' }).click(); await c.p.getByLabel('Qué tiene que hacer').fill('Grabar la sentadilla de lado'); await c.p.getByRole('button', { name: 'Enviar tarea' }).click()
  await c.p.getByRole('button', { name: 'Añadir objetivo' }).click(); await c.p.getByLabel('Kilos').fill('60'); await c.p.getByRole('button', { name: 'Guardar objetivo' }).click()
  await ir(a, 'Hoy'); await a.p.getByRole('checkbox', { name: 'Grabar la sentadilla de lado' }).click(); await c.p.getByText('Hecha', { exact: true }).waitFor(); await c.foto('tareas'); await a.foto('hoy'); paso('tarea asignada, cumplida y vista; objetivo')
  // Registro sin conexión
  await a.p.getByRole('button', { name: 'Empezar' }).click(); await a.p.locator('.losa').waitFor(); await a.ctx.setOffline(true)
  await a.p.getByRole('textbox', { name: 'Kilos' }).fill('40'); await a.p.getByRole('textbox', { name: 'Repeticiones' }).fill('8'); await a.p.locator('.cab').click(); await a.p.locator('.guardar').click(); await a.p.locator('.series .hecha').waitFor(); await a.foto('serie')
  await a.p.waitForTimeout(400); assert.ok(!(await local(c)).includes('"kg":40')); await a.ctx.setOffline(false)
  await a.p.getByRole('button', { name: 'Terminar entreno' }).click(); await a.p.getByRole('button', { name: '7', exact: true }).click(); await pest('Progreso'); await c.p.getByRole('button', { name: 'Sesiones' }).click(); await c.p.getByText('esfuerzo 7').waitFor(); await c.p.locator('.fila-boton').filter({ hasText: 'esfuerzo 7' }).click(); await c.p.getByText('40 × 8').waitFor(); paso('serie guardada sin conexión y enviada al volver')
  // Conversación privada en tiempo real
  await ir(c, 'Equipo'); await a.p.getByRole('link', { name: 'Mensajes' }).click(); await a.p.getByRole('textbox', { name: 'Mensaje' }).fill('¿Subo peso la semana que viene?'); await a.p.getByRole('button', { name: 'Enviar' }).click(); await linea(c, 'Mensaje sin leer').waitFor(); await c.foto('pendiente'); await linea(c, 'Mensaje sin leer').click()
  await a.p.getByText(/leído/).waitFor(); await c.p.getByRole('textbox', { name: 'Mensaje' }).fill('Sí, 2,5 kg.'); await c.p.getByRole('button', { name: 'Enviar' }).click(); await a.p.getByText('Sí, 2,5 kg.').waitFor(); await a.foto('chat'); await ir(c, 'Equipo'); await c.p.waitForTimeout(300); assert.equal(await linea(c, 'Mensaje sin leer').count(), 0)
  assert.ok(!(await local(b)).includes('Subo peso')); await b.p.goto(U + 'mensajes'); await b.p.getByText('Todavía no hay mensajes').waitFor(); paso('conversación en tiempo real, leídos y privada')
  // Revisión semanal
  await c.p.goto(`${U}equipo/${id}/ficha`); await c.p.getByLabel('Día de revisión').selectOption(String(new Date().getDay() || 7)); await c.p.getByRole('button', { name: 'Guardar ficha' }).click(); await ir(a, 'Hoy'); await a.p.getByText('Toca enviar la revisión').click()
  for (const g of await a.p.locator('.escala').all()) await g.getByRole('button').nth(2).click(); await a.p.getByLabel(/Molestias/).fill('Rodilla al bajar'); await a.foto('revision')
  // Un dato que llega a mitad no puede borrar lo escrito
  await c.p.goto(`${U}equipo/${id}/mensajes`); await c.p.getByRole('textbox', { name: 'Mensaje' }).fill('Mándame la revisión cuando puedas.'); await c.p.getByRole('button', { name: 'Enviar' }).click(); await a.p.locator('.cabecera-app').getByRole('link', { name: /Mensajes.*1/ }).waitFor(); assert.equal(await a.p.getByLabel(/Molestias/).inputValue(), 'Rodilla al bajar')
  await a.p.getByRole('button', { name: 'Enviar revisión' }).click(); await a.p.getByText('Esperando respuesta').waitFor()
  await ir(c, 'Equipo'); await linea(c, 'Revisión con molestias').waitFor(); assert.match(await c.p.locator('.pendientes li').first().innerText(), /Revisión con molestias/); await linea(c, 'Revisión con molestias').click(); await c.p.getByLabel('Tu respuesta').fill('Baja más despacio y mándame un vídeo.'); await c.p.getByRole('button', { name: 'Responder revisión' }).click(); await a.p.getByText('Baja más despacio').waitFor()
  await ir(c, 'Equipo'); await c.p.getByRole('heading', { name: 'Al día' }).waitFor(); assert.equal(await linea(c, 'Revisión con molestias').count(), 0); paso('revisión enviada, primera por urgencia, respondida y fuera de la lista')
  // Vídeo propio del preparador: privado, y su cliente lo ve
  await c.p.goto(U + 'biblioteca'); await c.p.getByRole('searchbox').fill('press banca'); await c.p.getByRole('button', { name: 'Ver ejecución de Press banca', exact: true }).click(); await c.p.locator('input[type=file]').setInputFiles('public/videos/assisted-pull-up.mp4'); await c.p.getByText('Vídeo cambiado.').waitFor()
  await ir(a, 'Entreno'); await a.p.getByRole('button', { name: 'Ver ejecución de Press banca', exact: true }).click(); await a.p.waitForFunction(() => { const v = document.querySelector('video'); return v?.src.includes('/object/sign/') && v.readyState >= 2 })
  const ruta = (await bd.query("select name from storage.objects where bucket_id = 'videos'")).rows[0].name; assert.equal((await fetch(`${env.API_URL}/storage/v1/object/public/videos/${ruta}`)).ok, false); await a.p.getByRole('button', { name: 'Cerrar' }).click(); paso('vídeo propio subido, privado y visto por su cliente')
  // Un cambio en el plan: diferencias, motivo y fecha de fin
  await c.p.goto(`${U}equipo/${id}/rutina`); await c.p.getByRole('button', { name: 'Modificar la rutina' }).click(); await c.p.locator('.lista .fila-boton').first().click(); await c.p.getByRole('button', { name: 'Bajar series' }).click(); await c.p.getByLabel('Motivo. Lo leerá Ana').fill('Quito una serie para cuidar la rodilla.')
  const pronto = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/'); await c.p.getByLabel(/^Dura hasta/).fill(pronto.replaceAll('/', '')); assert.equal(await c.p.getByLabel(/^Dura hasta/).inputValue(), pronto); await c.foto('cambios'); await c.p.getByRole('button', { name: 'Aprobar rutina' }).click(); await c.p.getByText('Rutina aprobada').waitFor(); await ir(c, 'Equipo'); await linea(c, 'Rutina a punto de caducar').waitFor()
  await a.p.goto(U + 'revision/cambios'); await a.p.getByText('Quito una serie para cuidar la rodilla.').waitFor(); await a.foto('cambios'); await a.p.reload(); await a.p.getByText('Quito una serie').waitFor(); paso('cambio de plan explicado, y aviso de caducidad')
  // Derechos: exportar, retirar permiso, borrar cuenta, recuperar acceso, copia
  await b.p.goto(U + 'ajustes'); const [f] = await Promise.all([b.p.waitForEvent('download'), b.p.getByRole('button', { name: 'Descargar mis datos' }).click()]); assert.match(f.suggestedFilename(), /^sayago-mis-datos/)
  await b.p.getByRole('button', { name: 'Retirar mi permiso' }).click(); await b.p.getByRole('button', { name: 'Retirar permiso', exact: true }).click(); await b.p.getByRole('heading', { name: /permiso/ }).waitFor(); await c.p.getByText('no ha dado su permiso').waitFor(); assert.ok(!(await local(c)).includes('Beto')); await consentir(b)
  await b.p.goto(U + 'ajustes'); await b.p.getByRole('button', { name: 'Borrar mi cuenta y mis datos' }).click(); await b.p.getByLabel(/Escribe BORRAR/).fill('BORRAR'); await b.p.getByRole('button', { name: 'Borrar para siempre' }).click(); await b.p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor(); assert.equal((await bd.query("select 1 from auth.users where email = 'beto@prueba.test'")).rowCount, 0); assert.equal(await local(b), '[]', 'no quedan datos en el dispositivo')
  await c.p.goto(`${U}equipo/${id}/ficha`); await c.p.getByRole('button', { name: 'Ha olvidado la contraseña' }).click(); const kR = await c.p.locator('.codigo').innerText(); await a.p.goto(U + 'ajustes'); await a.p.getByRole('button', { name: 'Cerrar sesión' }).click(); await a.p.getByRole('heading', { name: 'Entra en tu cuenta' }).waitFor(); await a.foto('acceso')
  await a.p.goto(`${U}?x#acceso=${kR}`); await a.p.getByLabel(/^Contraseña/).fill('otra clave larga'); await a.p.getByRole('button', { name: 'Guardar y entrar' }).click(); await a.p.locator('.nav').waitFor(); await ir(a, 'Entreno'); await a.p.getByRole('heading', { name: 'Cuerpo entero' }).waitFor()
  await c.p.goto(U + 'ajustes'); const [g] = await Promise.all([c.p.waitForEvent('download'), c.p.getByRole('button', { name: 'Descargar copia completa' }).click()]); await c.p.locator('input[type=file]').setInputFiles(await g.path()); await c.p.getByLabel(/Escribe RESTAURAR/).fill('RESTAURAR'); await c.p.getByRole('button', { name: 'Restaurar', exact: true }).click(); await c.p.getByText(/Copia restaurada/).waitFor(); await c.foto('ajustes'); paso('exportar, retirar permiso, borrar cuenta, recuperar acceso y copia')
  // Entrar con usuario en vez de correo y cambiar la contraseña
  await bd.query("update auth.users set email = 'ana@sayago.invalid', encrypted_password = extensions.crypt('ana', extensions.gen_salt('bf', 10)) where email = 'ana@prueba.test'")
  await a.p.goto(U + 'ajustes'); await a.p.getByRole('button', { name: 'Cerrar sesión' }).click(); await a.p.getByLabel('Correo o usuario').fill('Ana'); await a.p.getByLabel(/^Contraseña/).fill('ana'); await a.p.getByRole('button', { name: 'Entrar', exact: true }).click(); await a.p.locator('.nav').waitFor(); await a.p.goto(U + 'ajustes')
  await a.p.getByRole('button', { name: 'Cambiar contraseña' }).click(); await a.p.getByLabel(/^Contraseña nueva/).fill('corta'); await a.p.getByLabel('Contraseña actual').fill('ana'); await a.p.getByRole('button', { name: 'Guardar contraseña' }).click(); await a.p.getByText('al menos 10').waitFor(); await a.foto('clave')
  await a.p.getByLabel(/^Contraseña nueva/).fill('una clave nueva larga'); await a.p.getByRole('button', { name: 'Guardar contraseña' }).click(); await a.p.getByText('Contraseña cambiada').waitFor()
  const entra = async (password) => (await fetch(`${env.API_URL}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: env.PUBLISHABLE_KEY ?? env.ANON_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'ana@sayago.invalid', password }) })).ok
  assert.deepEqual([await entra('ana'), await entra('una clave nueva larga')], [false, true]); paso('entrar con usuario y cambiar la contraseña')
  assert.deepEqual(errores, [], 'errores de consola'); console.log(`bien  asesoría: preparador ${WC}, Ana ${WA}, Beto 360`)
} catch (e) { process.exitCode = 1; console.log('MAL   ' + String(e.stack).slice(0, 1200), errores); for (const q of [c, a, b]) await q?.p.screenshot({ path: `${FOTOS ?? '/tmp'}/fallo-${q.nombre}.png` }).catch(() => {}) }
await nav.close(); await bd.end(); try { process.kill(-vite.pid) } catch { /* ya cerrado */ }
process.exit()
