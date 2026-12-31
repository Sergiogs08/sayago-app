/* Sin WebGL a propósito: va más rápido y comprueba que la app funciona entera sin la estatua.
   Pulsa uno a uno todos los botones, enlaces y desplegables de cada pantalla, en los dos papeles, y busca errores, pantallas vacías, desbordes y textos rotos.
   Uso: npm run build && node tests/e2e/botones.mjs [ancho] [papel o trozo de ruta] (usa la demostración, no toca ningún servidor) */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const { chromium } = createRequire('/')('playwright'), PUERTO = 5311 + process.pid % 80, U = `http://localhost:${PUERTO}/`, W = +(process.argv[2] ?? 390)
process.on('exit', () => { try { process.kill(-v.pid) } catch { /* ya cerrado */ } })
const v = spawn('npx', ['vite', 'preview', '--port', String(PUERTO), '--strictPort', '--outDir', process.env.COMPILADA ?? 'dist-pruebas', '--bypass-lock'], { detached: true, stdio: 'ignore' })
for (let i = 0; i < 60; i++) { if (await fetch(U).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)) }
const RUTAS = {
  atleta: ['/hoy', '/seguimiento', '/entreno', '/dieta', '/dia', '/medidas', '/medidas/nueva', '/cuerpo', '/progreso', '/progreso/historial', '/revision', '/revision/enviar', '/revision/cambios', '/mensajes', '/ajustes', '/dispositivos', '/tecnica', '/tecnica/sentadilla', '/correccion/a01-co1', '/cine/a01-ci1', '/academia', '/academia/curso/entreno', '/academia/leccion/rir', '/academia/logros', '/academia/dudas', '/academia/bienvenida'],
  preparador: ['/equipo', '/equipo/a13/alta', '/clientes', '/planificar', '/planificar/intervenciones', '/planificar/reglas', '/equipo/revisar', '/equipo/a11/decidir', '/negocio', '/equipo/a01', '/equipo/a10/perfil', '/equipo/a04/revision', '/equipo/a01/rutina', '/equipo/nutricion', '/equipo/a01/dieta', '/equipo/a01/seguimiento', '/equipo/a01/seguimiento/medidas', '/equipo/a01/seguimiento/nueva', '/equipo/a01/progreso', '/equipo/a01/cuerpo', '/equipo/a01/revision', '/equipo/a01/tareas', '/equipo/a01/mensajes', '/equipo/a01/ficha', '/mensajes', '/biblioteca', '/ajustes', '/estudio', '/equipo/a08/tecnica', '/equipo/a08/tecnica/sentadilla', '/equipo/a01/estudio/a01-tm3', '/equipo/a08/cine/a08-ci1', '/academia', '/academia/guias', '/academia/guias/nueva', '/academia/estado', '/academia/leccion/revisar-seguidas'],
  // quien prepara oposiciones y su preparador. Sin Arena: aquí el 3D va apagado y la recorre arena.mjs
  opositor: ['/hoy', '/pruebas', '/pruebas>Carrera 3.000', '/carga', '/carga>Rodaje', '/rendimiento', '/sesion/nueva', '/seguimiento', '/dieta', '/entreno'],
  opositorprep: ['/equipo/h01', '/equipo/h01/calendario', '/equipo/h01/carga', '/equipo/h01/rendimiento', '/equipo/h01/pruebas', '/equipo/h01/pruebas>Carrera 3.000', '/equipo/h01/preparacion', '/equipo/h01/rutina', '/equipo/h01/dieta', '/equipo/h01/ficha'],
}
const MANDOS = 'button:not([disabled]), a[href], select, input:not([type=file]):not([type=hidden]), textarea', TOPE = 45, fallos = new Map(); let pulsados = 0
const apunta = (d, q) => fallos.set(q, fallos.get(q) ?? d)
const recorre = async (nav, rol, r) => {
  const ctx = await nav.newContext({ viewport: { width: W, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage(); await ctx.route((u) => u.hostname !== 'localhost', (q) => q.abort()); let donde = `${rol} ${r}`
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/Service Worker registration blocked|GL Driver/.test(m.text())) apunta(donde, 'consola: ' + m.text().slice(0, 220)) }); p.on('pageerror', (e) => apunta(donde, 'error: ' + e.message.slice(0, 220))); p.on('dialog', (d) => d.dismiss()); p.on('popup', (q) => void q.close().catch(() => {}))
  const mira = async () => { const q = await p.evaluate(() => { const t = document.body.innerText; return { roto: t.match(/.{0,25}(undefined|NaN|\[object|Infinity|\bnull\b).{0,25}/)?.[0], vacio: t.replace(/\s/g, '').length < 60, ancho: document.documentElement.scrollWidth > innerWidth + 1 } }); if (q.roto) apunta(donde, 'texto roto: ' + q.roto); if (q.vacio) apunta(donde, 'pantalla vacía tras ' + donde); if (q.ancho) apunta(donde, 'desborda: ' + donde) }
  const [ruta, abre] = r.split('>'), ve = async () => { await p.goto(U + ruta.slice(1)); if (abre) await p.getByRole('link', { name: abre }).first().click(); await p.locator('.nav, .marcha').first().waitFor({ timeout: 6000 }); await p.waitForFunction(() => document.body.innerText.replace(/\s/g, '').length >= 60, null, { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(120)
    // lo que se carga aparte tarda un momento: hasta que la hoja no tiene mandos y dejan de aparecer, no se cuenta ni se pulsa nada
    for (let antes = -1, k = 0; k < 14; k++) { const c = await p.locator('main').locator(MANDOS).count(); if (c && c === antes) break; antes = c; await p.waitForTimeout(110) } }
  try {
    if (rol.startsWith('opositor')) await ctx.addInitScript(() => localStorage.setItem('sayago-demo-h', '1')); await p.goto(U); await p.getByText('Entrar como ' + (rol === 'opositorprep' ? 'preparador' : rol)).click(); await p.locator('.nav').waitFor(); await ve(); await mira()
    const n = Math.min(TOPE, await p.locator(MANDOS).count())
    for (let i = 0; i < n; i++) {
      const x = p.locator(MANDOS).nth(i); if (!(await x.isVisible().catch(() => false)) || await x.evaluate((e) => !!e.closest('[inert]'))) continue
      const que = await x.evaluate((e) => (e.getAttribute('aria-label') || e.innerText || e.id || e.tagName).trim().slice(0, 40).replace(/\n/g, ' ')); if (/^Salir de la demo/.test(que)) continue
      donde = `${rol} ${r} → ${que}`; pulsados++
      const tipo = await x.evaluate((e) => e.tagName)
      try {
        if (tipo === 'SELECT') { const o = await x.locator('option').count(); await x.selectOption({ index: o - 1 }, { timeout: 1500 }) } else if (tipo === 'INPUT' || tipo === 'TEXTAREA') await x.click({ timeout: 1500 }); else await x.click({ timeout: 1500 })
      } catch (e) { apunta(donde, `no se puede pulsar: ${donde}: ${String(e.message).match(/intercepts|outside|not stable|detached/)?.[0] ?? 'tiempo'}`) }
      await p.waitForTimeout(90); /* una pantalla que se carga aparte dice «Abriendo» un momento: vacía solo es si se queda así */ await p.waitForFunction(() => document.body.innerText.replace(/\s/g, '').length >= 60, null, { timeout: 4000 }).catch(() => {}); await mira(); await ve()
    }
  } catch (e) { apunta(donde, `se corta en ${donde}: ${e.message.slice(0, 160)}`) }
  await ctx.close().catch(() => {})
}
const cola = Object.entries(RUTAS).flatMap(([rol, rs]) => rs.map((r) => [rol, r])).filter((q) => q.join(' ').includes(process.argv[3] ?? '')).filter((_, i) => !process.env.PARTE || i % +process.env.PARTE.split('/')[1] === +process.env.PARTE.split('/')[0]) /* PARTE=0/6: por partes, para no pasarse de tiempo */, T = Date.now()
await Promise.all(Array.from({ length: +(process.env.NAVES ?? 4) }, async () => { for (let q; (q = cola.shift());) { const nav = await chromium.launch({ args: ['--disable-3d-apis'] }); await recorre(nav, ...q); await nav.close().catch(() => {}) } }))
 try { process.kill(-v.pid) } catch { /* ya cerrado */ }
for (const [q, d] of fallos) console.log(`MAL   ${q}   (${d})`)
console.log(`${fallos.size ? 'MAL' : 'bien'}  ${pulsados} mandos pulsados a ${W}px en ${((Date.now() - T) / 1000).toFixed(0)}s`); process.exitCode = fallos.size ? 1 : 0
