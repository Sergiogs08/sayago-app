/* Contraste AA medido sobre los píxeles reales, tamaño de toque (la casilla mide 34 px y responde en 46) y errores de consola, en todas las pantallas, los dos papeles y los dos temas.
   Uso: node tests/e2e/contraste.mjs (con `npm run dev` abierto en modo demostración) */
import { createRequire } from 'node:module'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://localhost:5173/'
const RUTAS = {
  atleta: ['/', '/entreno', '/dieta', '/dia', '/medidas', '/medidas/nueva', '/cuerpo', '/progreso', '/revision', '/revision/cambios', '/mensajes', '/ajustes', '/dispositivos', '/tecnica', '/tecnica/sentadilla', '/correccion/a01-co1', '/cine/a01-ci1'],
  academia: ['/academia', '/academia/curso/entreno', '/academia/leccion/rir', '/academia/logros', '/academia/dudas', '/academia/bienvenida'],
  academiaprep: ['/academia', '/academia/guias', '/academia/guias/nueva', '/academia/estado', '/academia/leccion/revisar-seguidas'],
  preparador: ['/', '/equipo/a01', '/equipo/a01/rutina', '/equipo/a01/dieta', '/equipo/nutricion', '/equipo/a01/seguimiento', '/equipo/a01/seguimiento/medidas', '/equipo/a01/progreso', '/equipo/a01/cuerpo', '/equipo/a01/revision', '/equipo/a01/tareas', '/equipo/a01/mensajes', '/equipo/a01/ficha', '/mensajes', '/biblioteca', '/ajustes', '/estudio', '/equipo/a08/tecnica', '/equipo/a08/tecnica/sentadilla', '/equipo/a01/estudio/a01-tm3', '/equipo/a08/cine/a08-ci1'],
  arena: ['', '/legacy', '/forge', '/expeditions', '/boss', '/contracts', '/mastery', '/hall', '/signature', '/ghost', '/time', '/evolution', '/collections', '/story'].map((q) => '/arena' + q),
  taller: ['/equipo/a01/progreso/logros'],
  // quien prepara oposiciones y su preparador. «>» abre lo que lleva ese nombre
  opositor: ['/hoy', '/pruebas', '/pruebas>Carrera 3.000', '/carga', '/carga>Rodaje', '/rendimiento', '/sesion/nueva', '/seguimiento', '/dieta', '/arena', '/entreno'],
  opositorprep: ['/equipo/h01', '/equipo/h01/calendario', '/equipo/h01/carga', '/equipo/h01/rendimiento', '/equipo/h01/pruebas', '/equipo/h01/pruebas>Carrera 3.000', '/equipo/h01/preparacion', '/equipo/h01/rutina', '/equipo/h01/dieta', '/equipo/h01/ficha'],
}, ENTRA = { academia: 'atleta', academiaprep: 'preparador', arena: 'atleta', taller: 'preparador', opositorprep: 'preparador' }, GRUPOS = process.env.GRUPO ? [process.env.GRUPO] : Object.keys(RUTAS)
const nav = await chromium.launch()
const mira = async (rol, tema, w) => {
  const ctx = await nav.newContext({ viewport: { width: w, height: 844 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce' }), p = await ctx.newPage(), malos = new Map(), err = []
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) err.push(m.text().slice(0, 200)) }); p.on('pageerror', (e) => err.push(e.message))
  await ctx.addInitScript((t) => localStorage.setItem('sayago-preferencias', JSON.stringify({ tema: t })), tema); if (rol.startsWith('opositor')) await ctx.addInitScript(() => localStorage.setItem('sayago-demo-h', '1'))
  await p.goto(U); await p.getByText('Entrar como ' + (ENTRA[rol] ?? rol)).click(); await p.locator('.nav').waitFor(); let n = 0, min = 99
  for (const r of RUTAS[rol]) {
    const [ruta, abre] = r.split('>'); await p.evaluate((x) => { history.pushState(null, '', x); dispatchEvent(new PopStateEvent('popstate')) }, ruta); await p.waitForTimeout(350); if (abre) { await p.getByRole('link', { name: abre }).first().click(); await p.waitForTimeout(500) } if (await p.locator('.medir').count()) await p.locator('.medir[data-listo]').waitFor(); if (await p.locator('.escenario').count()) await p.locator('.escenario:not([data-e="abre"])').waitFor()
    for (let k = 0; k < 6; k++) {
      const sigue = await p.evaluate((k) => { const c = document.querySelector('.cuerpo-hoja, .marcha'); if (!c) return k === 0; const y = k * (c.clientHeight - 80); if (k && y > c.scrollHeight - c.clientHeight + c.clientHeight - 80) return false; c.scrollTo(0, y); return true }, k); if (!sigue) break
      await p.waitForTimeout(60)
      const ts = await p.evaluate(() => [...document.querySelectorAll('body *')].flatMap((e) => {
        const caja = e.getBoundingClientRect(), s = getComputedStyle(e), out = []
        if (!caja.width || e.closest('[aria-hidden=true]') || s.visibility === 'hidden' || e.closest('[disabled],[aria-disabled=true],svg')) return []
        if (e.matches('button,a,input,select') && Math.min(caja.width, caja.height) < 40 && !e.matches('.casilla,.enlace,.en-linea,input[type=checkbox],input[type=file],p a') && caja.top > 0 && caja.bottom < innerHeight) out.push({ toque: `${Math.round(caja.width)}×${Math.round(caja.height)}`, t: (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 30) })
        const nodo = [...e.childNodes].find((q) => q.nodeType === 3 && q.textContent.trim()); if (!nodo) return out
        const g = document.createRange(); g.selectNodeContents(nodo); const b = g.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y), borde = document.querySelector('.vistas, .cabecera-app') && Math.max(...[...document.querySelectorAll('.app > .vistas, .cabecera-app')].map((q) => q.getBoundingClientRect().bottom))
        // lo que asoma cortado por la cabecera se mira en el tramo en que se ve entero
        if (borde && e.closest('.cuerpo-hoja') && b.top < borde && b.bottom > borde - 2) return out
        if (innerWidth < 900 && e.closest('.hoja') && document.querySelector('.nav') && b.bottom > innerHeight - 102) return out // se funde bajo la barra: se mide al desplazar
        if (e.closest('.hoja') && document.querySelector('.app[data-baja]') && b.top < document.querySelector('.cabecera-app').getBoundingClientRect().bottom + 22) return out // ni en el fundido de la cabecera
        const marco = e.closest('.cuerpo-hoja'); if (marco && b.top < marco.getBoundingClientRect().top) return out // medio escondido bajo las pestañas al desplazar
        if (b.width < 2 || b.x < 0 || b.y < 0 || b.right > innerWidth || b.bottom > innerHeight || !top || !(e.contains(top) || top.contains(e) && top === e)) return out
        const tira = e.closest('.vistas, .pestanas'), pest = tira && e.closest('a'); if (pest && (tira.scrollLeft > 1 && b.left < tira.getBoundingClientRect().left + 30 || tira.scrollLeft + tira.clientWidth < tira.scrollWidth - 1 && b.right > tira.getBoundingClientRect().right - 30)) return out // una pestaña a medio salir de la tira se funde con el borde: se lee entera al deslizar
        const px = parseFloat(s.fontSize), der = s.overflowX === 'hidden' ? Math.min(b.right, caja.right) : b.right /* lo que recortan los puntos suspensivos no se ve */; out.push({ t: nodo.textContent.trim().slice(0, 34), x: b.x, y: b.y, w: der - b.x, h: (s.overflowX === 'hidden' ? Math.min(b.bottom, caja.bottom) : b.bottom) - b.y, c: s.color, gr: s.backgroundClip === 'text' ? s.backgroundImage.match(/rgb\([^)]*\)/g) : null, pide: px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5, cl: e.className || e.tagName }); return out
      }))
      const estilo = await p.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; text-decoration-color: transparent !important; transition: none !important; caret-color: transparent !important } ::placeholder { color: transparent !important } .cifron { background: none !important }' })
      const img = (await p.screenshot()).toString('base64'); await estilo.evaluate((e) => e.remove())
      const rs = await p.evaluate(async ({ img, ts }) => {
        const i = new Image(); i.src = 'data:image/png;base64,' + img; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0)
        const L = (a) => { const f = a.map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] }
        return ts.filter((t) => t.c).flatMap((t) => t.gr ? t.gr.map((c) => ({ ...t, c })) : [t]).map((t) => { const m = t.c.match(/[\d.]+/g).map(Number), al = m[3] ?? 1, d = g.getImageData(t.x, t.y, Math.max(1, t.w), Math.max(1, t.h)).data, v = []; for (let k = 0; k < d.length; k += 4) { const f = [d[k], d[k + 1], d[k + 2]], a = L(m.slice(0, 3).map((q, j) => q * al + f[j] * (1 - al))), b = L(f); v.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05)) } v.sort((a, b) => a - b); return { ...t, r: v[Math.floor(v.length * .03)] } })
      }, { img, ts })
      for (const t of ts.filter((t) => t.toque)) malos.set(`${r} toque «${t.t}» ${t.toque}`, 1)
      for (const t of rs) { n++; min = Math.min(min, t.r / t.pide * 4.5); if (t.r < t.pide) malos.set(`${r} «${t.t}» ${t.r.toFixed(2)} < ${t.pide} (${t.cl})`, 1) }
    }
  }
  if (malos.size || err.length) process.exitCode = 1
  console.log(`${malos.size || err.length ? 'MAL ' : 'bien'} ${rol} ${tema} ${w}: ${n} textos, mínimo ${min.toFixed(2)}, errores ${err.length}`, ...[...malos.keys()].slice(0, 25).map((m) => '\n   ' + m), ...err.slice(0, 3)); await ctx.close()
}
// Con animaciones: el texto nunca baja de opacidad al entrar en una pantalla
{ const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor()
  const min = await p.evaluate(async () => { let m = 1; for (const r of ['/revision/cambios', '/dieta', '/progreso']) { history.pushState(null, '', r); const t = performance.now(); while (performance.now() - t < 450) { await new Promise(requestAnimationFrame); let o = 1; for (let e = document.querySelector('.hoja:not([data-sale]) h1:not(.oculto)'); e; e = e.parentElement) o *= +getComputedStyle(e).opacity; m = Math.min(m, o) } } return m })
  if (min < 1) process.exitCode = 1; console.log(`${min < 1 ? 'MAL ' : 'bien'} opacidad mínima del texto durante la entrada: ${min}`); await ctx.close() }
await Promise.all(GRUPOS.map(async (rol) => { for (const w of (process.env.ANCHOS ?? '390,1440').split(',').map(Number)) for (const tema of ['claro', 'oscuro']) await mira(rol, tema, w) }))
await nav.close()
