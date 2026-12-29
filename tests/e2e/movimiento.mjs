// Cómo se mueve la app: que cada transición ocurra, que no estorbe y que no deje nada atrás. El resto de pruebas va sin transiciones.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://localhost:5173/'
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const abre = async (rol, w = 390, mas = {}) => { const c = await nav.newContext({ viewport: { width: w, height: w < 900 ? 844 : 900 }, hasTouch: w < 900, locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'block', ...mas }), p = await c.newPage(); p.setDefaultTimeout(20000); p.errores = []; p.on('pageerror', (e) => p.errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') p.errores.push(m.text()) }); await c.addInitScript(() => localStorage.setItem('sayago-preferencias', JSON.stringify({ tres: 'no' }))); await p.goto(U); await p.getByText('Entrar como ' + rol).click(); await p.locator('.nav').waitFor(); await quieta(p); return p }
const quieta = (p) => p.waitForFunction(() => !document.querySelector('[data-sale]'), null, { timeout: 5000 })
/** Toca y mira en el fotograma siguiente: lo que sale tiene que seguir en pantalla */
const toca = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('no está ' + s); e.click(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r([...document.querySelectorAll('[data-sale]')].map((q) => q.className || q.tagName))))) }, sel)
const limpia = async (p, que) => { await quieta(p); const r = await p.evaluate(() => ({ hojas: document.querySelectorAll('main').length, ocultas: [...document.querySelectorAll('main, main *, .ver-foto *')].filter((e) => e.style.visibility === 'hidden').length, corridas: [...document.querySelectorAll('main')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1 }).length })); assert.deepEqual(r, { hojas: 1, ocultas: 0, corridas: 0 }, que) }
const pastilla = async (p, donde) => { await p.waitForFunction((s) => { const c = document.querySelector(s + ' > .corre')?.getBoundingClientRect(), a = document.querySelector(`${s} > [aria-current], ${s} > [aria-pressed='true']`)?.getBoundingClientRect(); return c && a && Math.abs(c.x - a.x) < 2 && Math.abs(c.width - a.width) < 2 }, donde, { timeout: 4000 }) }
const casos = {
  async paginas(w) {
    const p = await abre('atleta', w)
    for (const r of ['/dieta', '/seguimiento', '/hoy']) { assert.ok((await toca(p, `.nav a[href='${r}']`)).some((c) => /hoja/.test(c)), 'la hoja anterior no se despide al ir a ' + r); await pastilla(p, '.nav'); await limpia(p, r) }
    // cambiar de idea a medio camino, muy deprisa
    for (const r of ['/dieta', '/entreno', '/seguimiento', '/dieta', '/hoy']) { await p.evaluate((s) => document.querySelector(`.nav a[href='${s}']`).click(), r); await p.waitForTimeout(90) }
    assert.equal(new URL(p.url()).pathname, '/hoy'); await limpia(p, 'tras cinco cambios seguidos'); await p.goBack(); await limpia(p, 'atrás'); assert.equal(new URL(p.url()).pathname, '/dieta'); return p
  },
  async entreno() {
    const p = await abre('atleta'); await p.evaluate(() => { new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.className === 'telon'))) window.hubo = 1 }).observe(document.querySelector('.app'), { childList: true }) }) // dura un segundo: se anota, no se caza
    await p.getByRole('button', { name: /^(Empezar|Seguir)/ }).first().click(); await p.waitForFunction(() => window.hubo); await p.locator('.marcha').waitFor(); await limpia(p, 'el telón se abre y el entreno se ve')
    const uno = await p.locator('.cab h1').innerText(); await p.getByRole('button', { name: /siguiente/i }).first().click(); await limpia(p, 'cambio de ejercicio'); assert.notEqual(await p.locator('.cab h1').innerText(), uno); return p
  },
  async dialogo() {
    const p = await abre('atleta', 390, { viewport: { width: 390, height: 640 } }); await p.evaluate(() => { history.pushState({}, '', '/entreno'); dispatchEvent(new PopStateEvent('popstate')) }); await quieta(p); const f = p.locator('.ver-foto').first(); await f.scrollIntoViewIfNeeded(); await f.click(); await p.locator('dialog.cine').waitFor(); await p.waitForTimeout(650)
    assert.ok((await toca(p, 'dialog .boton.chico')).some((c) => /cine/.test(c)), 'el vídeo no vuelve a su foto'); await limpia(p, 'la foto queda visible')
    // bajar la hoja con el dedo: poco la devuelve, mucho la cierra
    const dedo = async (n) => { await p.waitForFunction(() => !document.querySelector('dialog').getAnimations().length); /* a medio volver, el asa no está donde dice */ const t = await p.context().newCDPSession(p), b = await p.locator('dialog .asa').boundingBox(), x = b.x + b.width / 2, y = b.y + 6, e = (type, d) => t.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + d }] }); await e('touchStart', 0); for (let i = 1; i <= 8; i++) { await e('touchMove', (n * i) / 8); await p.waitForTimeout(40) } const van = await p.locator('dialog').evaluate((d) => d.style.translate); await e('touchEnd', 0); return van }
    await f.click(); await p.locator('dialog.cine').waitFor(); await p.waitForTimeout(700); assert.match(await dedo(60), /px/, 'la hoja no acompaña al dedo'); await p.waitForTimeout(500); assert.equal(await p.locator('dialog:not([data-sale])').count(), 1, 'un gesto corto no debe cerrar')
    await dedo(260); await p.locator('dialog').waitFor({ state: 'detached', timeout: 5000 }).catch(() => assert.fail('un gesto largo debe cerrar')); await limpia(p, 'tras cerrar con el dedo'); return p
  },
  async cliente() {
    const p = await abre('preparador'); await p.evaluate(() => { history.pushState({}, '', '/equipo/a01'); dispatchEvent(new PopStateEvent('popstate')) }); await limpia(p, 'ficha'); for (const r of ['rutina', 'mensajes', 'ficha', 'dieta']) { await p.locator(`.pestanas a[href$='/${r}']`).click(); await pastilla(p, '.pestanas'); await limpia(p, 'pestaña ' + r) } return p
  },
  async buscador() {
    const p = await abre('preparador', 1440); for (const [t, ok] of [['rutina', 0], ['zzzz', 1], ['prensa', 0]]) { await p.keyboard.press('Control+k'); await p.getByPlaceholder('Atleta, sección o ejercicio').fill(t); if (ok) await p.getByText('Nada coincide').waitFor(); await p.keyboard.press('Escape') } await limpia(p, 'buscador'); return p
  },
  async sesion() { const p = await abre('atleta'); await p.evaluate(() => { history.pushState({}, '', '/ajustes'); dispatchEvent(new PopStateEvent('popstate')) }); await quieta(p); await p.getByRole('button', { name: /^(Cerrar sesión|Salir)/ }).first().click(); await p.getByText('Entrar como preparador').waitFor(); await quieta(p); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); await limpia(p, 'volver a entrar'); return p },
  async calmaPropia() { // la de Ajustes, sin que el sistema la pida: también manda en diálogos y avisos, que cuelgan del cuerpo
    const p = await abre('atleta', 390); await p.evaluate(() => { history.pushState({}, '', '/ajustes'); dispatchEvent(new PopStateEvent('popstate')) }); await quieta(p); await p.evaluate(() => { const q = JSON.parse(localStorage.getItem('sayago-preferencias')); localStorage.setItem('sayago-preferencias', JSON.stringify({ ...q, movimiento: 'no' })) }); await p.context().addInitScript(() => localStorage.setItem('sayago-preferencias', JSON.stringify({ tres: 'no', movimiento: 'no' }))); await p.goto(U + 'entreno'); await p.locator('.nav').waitFor()
    assert.ok(await p.evaluate(() => document.documentElement.classList.contains('quieto'))); await p.locator('.ver-foto').first().click(); await p.locator('dialog').waitFor(); assert.equal(await p.locator('dialog').evaluate((d) => d.getAnimations({ subtree: true }).length), 0, 'el diálogo se mueve'); await p.keyboard.press('Escape'); await limpia(p, 'sin movimiento, por ajuste'); return p
  },
  async calma() { const p = await abre('atleta', 390, { reducedMotion: 'reduce' }); for (const r of ['/dieta', '/hoy']) assert.deepEqual(await toca(p, `.nav a[href='${r}']`), [], 'con «menos movimiento» no se mueve nada'); await limpia(p, 'sin movimiento'); return p },
}
let mal = 0; const cola = [['páginas en el móvil', () => casos.paginas(390)], ['páginas en el ordenador', () => casos.paginas(1440)], ['empezar y cambiar de ejercicio', casos.entreno], ['vídeos y hojas', casos.dialogo], ['pestañas de un cliente', casos.cliente], ['buscador, tecleando deprisa', casos.buscador], ['salir y entrar', casos.sesion], ['menos movimiento', casos.calma], ['quietud elegida en Ajustes', casos.calmaPropia]].filter(([n]) => !process.argv[2] || n.includes(process.argv[2]))
await Promise.all([0, 1].map(async () => { for (let q; (q = cola.shift());) try { const p = await q[1](); assert.deepEqual(p.errores, [], 'errores de consola'); await p.context().close(); console.log('bien  ' + q[0]) } catch (e) { mal++; console.log(`MAL   ${q[0]}: ${String(e.message).slice(0, 500)}`) } }))
await nav.close(); if (mal) process.exitCode = 1
