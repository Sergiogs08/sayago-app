/* Lo que pasa cuando el servidor falla de verdad, contra un Supabase local y con una persona ficticia:
   error 503, petición que no contesta, respuesta que no es la suya, acceso que no se puede renovar un momento, acceso retirado y dos móviles a la vez.
   En todos los casos lo anotado sigue en el móvil y acaba en la base.
   Uso: node tests/e2e/fallos.mjs. Crea su persona y la borra al terminar. */
import { execSync, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import pg from 'pg'
const { chromium } = createRequire('/')('playwright'), PUERTO = 5423, U = `http://localhost:${PUERTO}/`, CLAVE = 'una clave larga', quien = 'fallos-' + randomUUID().slice(0, 8), correo = (n) => `${quien}-${n}@fallos.test`
const env = Object.fromEntries(execSync('npx supabase status -o env 2>/dev/null').toString().split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replaceAll('"', '')]))
assert.match(env.API_URL, /127\.0\.0\.1|localhost/, 'solo contra la base local')
const bd = new pg.Client({ connectionString: env.DB_URL }), q = async (s, a = []) => (await bd.query(s, a)).rows; await bd.connect()
const alta = async (n, prep) => { const c = `${quien}-${n}`; await q(`insert into public.invitaciones (preparador_id,nombre,codigo_hash,caduca) values ($1,$2,privado.huella($3),now()+interval '1 day')`, [prep, 'Persona Ficticia', c]); await q('select public.crear_cuenta($1,$2,$3)', [c, correo(n), CLAVE]); return (await q('select id from auth.users where email=$1', [correo(n)]))[0].id }
const prep = await alta('prep', null); await q("insert into public.responsables (preparador_id,nombre,correo) values ($1,'Prueba','p@fallos.test')", [prep]); const yo = await alta('cliente', prep)
const SALIDA = 'node_modules/.cache/e2e-fallos'
execSync(`npx vite build --outDir ${SALIDA} --emptyOutDir --logLevel error --bypass-lock`, { env: { ...process.env, VITE_SUPABASE_URL: env.API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: env.PUBLISHABLE_KEY ?? env.ANON_KEY }, stdio: 'inherit' })
const vite = spawn('npx', ['vite', 'preview', '--outDir', SALIDA, '--port', String(PUERTO), '--strictPort', '--bypass-lock'], { detached: true, stdio: 'ignore' }); for (let i = 0; i < 60; i++) { if (await fetch(U).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)) }
const nav = await chromium.launch(), rotos = [], T = Date.now(), paso = (t) => console.log(`  ${((Date.now() - T) / 1000).toFixed(0)}s ${t}`)
const movil = async () => { const c = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => rotos.push(e.message)); return p }
const entrar = async (p, n = 'cliente') => { await p.getByLabel(/Usuario|Correo/).first().fill(correo(n)); await p.getByLabel(/^Contraseña/).first().fill(CLAVE); await p.getByRole('button', { name: 'Entrar', exact: true }).click() }
const agua = async () => (await q(`select round((datos->>'agua')::numeric*1000)::int a from public.registros where atleta_id=$1 and clase='dia' order by at desc limit 1`, [yo]))[0]?.a ?? 0
const vaso = (p) => p.getByRole('button', { name: '+ 250 ml' }).click(), litros = (p, n) => p.locator('.agua-cifra', { hasText: new RegExp(`^${n}$`) }).waitFor()
const llega = async (n, m, ms = 15000) => { const f = Date.now() + ms; while (await agua() !== n) { assert.ok(Date.now() < f, `${m}: en la base hay ${await agua()}, no ${n}`); await new Promise((r) => setTimeout(r, 200)) } }
const despierta = (p) => p.evaluate(() => dispatchEvent(new Event('online'))), RPC = '**/rest/v1/rpc/sincronizar', caducado = (p) => p.getByText('Tu acceso ha caducado', { exact: false })
let p, p2, p3
try {
  p = await movil(); await p.goto(U); await entrar(p); await p.locator('.marcar').click(); await p.getByRole('button', { name: 'Aceptar y empezar' }).click(); await p.locator('.nav').waitFor(); await p.goto(U + 'dia'); await vaso(p); await llega(250, 'normal')
  await p.route(RPC, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"upstream unavailable"}' })); await vaso(p); await p.waitForTimeout(700); assert.equal(await agua(), 250); assert.equal(await caducado(p).count(), 0)
  await p.unroute(RPC); await despierta(p); await llega(500, 'tras un 503'); paso('error 503: se guarda aquí y sube al volver')
  await p.route(RPC, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html>Inicia sesión en la wifi del gimnasio</html>' })); await vaso(p); await p.waitForTimeout(700); assert.equal(await agua(), 500)
  await p.unroute(RPC); await despierta(p); await llega(750, 'tras la página de una wifi'); paso('una wifi que contesta con su propia página: nada se pierde')
  let colgadas = 0; await p.route(RPC, (r) => { if (!colgadas++) return; return r.continue() }); await vaso(p); await p.waitForTimeout(700); assert.equal(colgadas, 1); await vaso(p); await llega(1250, 'tras una petición que no contesta', 40000); await p.unroute(RPC); paso('una petición que no contesta no bloquea las siguientes')
  // El permiso de una hora se acaba y el servicio de acceso falla un momento: no es una sesión caducada
  const vence = (o) => p.evaluate((o) => { const k = 'sayago-sesion', s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; if (o) s.refresh_token = o; localStorage.setItem(k, JSON.stringify(s)) }, o), TOK = '**/auth/v1/token**'
  await p.route(TOK, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); await vence(); await p.reload(); await p.getByRole('button', { name: '+ 250 ml' }).waitFor(); await vaso(p); await p.waitForTimeout(33000)
  assert.equal(await caducado(p).count(), 0, 'un fallo pasajero no es un acceso caducado'); await p.unroute(TOK); await p.reload(); await llega(1500, 'tras no poder renovar el acceso'); paso('acceso sin renovar un momento: no echa a nadie')
  // Retirado de verdad
  await q('delete from auth.sessions where user_id=$1', [yo]); await vence('no-vale'); await p.reload(); await p.waitForTimeout(2500)
  if (await p.locator('.nav').count()) { await vaso(p); await caducado(p).waitFor(); await p.getByRole('button', { name: 'Entrar', exact: true }).click() }
  await entrar(p); await p.locator('.nav').waitFor(); await p.goto(U + 'dia'); await litros(p, '1,75'); await llega(1750, 'al volver a entrar'); paso('acceso retirado: lo dice, y al entrar sube lo que quedaba')
  // Dos móviles: el segundo se ha quedado atrás y anota otra cosa del mismo día. Se une campo a campo, no pisa lo del primero.
  p2 = await movil(); await p2.goto(U); await entrar(p2); await p2.locator('.nav').waitFor(); await p2.goto(U + 'dia'); await litros(p2, '1,75')
  await vaso(p); await llega(2000, 'primer móvil'); const e = p2.getByRole('slider', { name: 'Energía' }); await e.focus(); await e.press('ArrowRight'); await litros(p2, '2')
  assert.equal(await agua(), 2000, 'el segundo móvil no pisa el agua del primero'); assert.ok((await q(`select datos->'energia' v from public.registros where atleta_id=$1 and clase='dia'`, [yo]))[0].v > 0); paso('dos móviles el mismo día: se une lo de los dos')
  // El preparador: «enviada» solo cuando el servidor lo confirma
  p3 = await movil(); await p3.goto(U); await entrar(p3, 'prep'); await p3.locator('.nav').waitFor(); await p3.goto(U + `equipo/${yo}/tareas`)
  const tarea = async (t) => { await p3.getByRole('button', { name: 'Añadir tarea' }).click(); const dl = p3.getByRole('dialog'); await dl.getByRole('textbox').first().fill(t); await dl.locator('.boton.principal').click() }, aviso = (t) => p3.locator('.aviso-flota', { hasText: t }).waitFor()
  await tarea('Con señal'); await aviso('Tarea enviada.'); await p3.route(RPC, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); await tarea('Sin señal'); await aviso('Guardado en este dispositivo')
  const hay = async () => (await q(`select count(*)::int n from public.registros where atleta_id=$1 and clase='tarea'`, [yo]))[0].n; assert.equal(await hay(), 1); await p3.unroute(RPC); await despierta(p3); for (let i = 0; i < 40 && await hay() < 2; i++) await p3.waitForTimeout(250); assert.equal(await hay(), 2); paso('no se dice «enviada» hasta que el servidor lo confirma')
  assert.deepEqual(rotos, []); console.log('bien  fallos')
} catch (e) { process.exitCode = 1; console.log('MAL   ' + String(e.stack).slice(0, 900), rotos); await p?.screenshot({ path: '/tmp/fallos.png' }).catch(() => {}) }
await nav.close(); await q('delete from auth.users where email like $1', [quien + '%']); await q('delete from public.invitaciones where codigo_hash is not null and preparador_id=$1', [prep]).catch(() => {}); await bd.end(); try { process.kill(-vite.pid) } catch { /* ya cerrado */ }
process.exit()
