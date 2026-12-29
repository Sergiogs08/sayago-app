/* iPhone y Android: zonas del notch y de la barra inferior, desbordes, zoom al escribir e instrucciones de instalación.
   Simula tamaño, identificación y zonas seguras en Chromium. NO es Safari: lo propio de iOS hay que confirmarlo en un iPhone.
   Uso: node tests/e2e/moviles.mjs (con `npm run dev` abierto) */
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium, devices } = createRequire('/')('playwright'), U = process.env.URL_APP ?? 'http://localhost:5173/', FOTOS = process.env.FOTOS
const EQUIPOS = [['iphone-15', devices['iPhone 15'], 393, 852, 59, 34], ['iphone-se', devices['iPhone SE (3rd gen)'], 375, 667, 20, 0], ['pixel-7', devices['Pixel 7'], 412, 892, 24, 24], ['android-360', devices['Galaxy S9+'], 360, 740, 24, 0]]
const RUTAS = { atleta: ['/', '/entreno', 'MARCHA', '/dieta', '/cuerpo', '/dia', '/medidas', '/medidas/nueva', '/progreso', '/revision', '/mensajes', '/ajustes', '/tecnica', '/tecnica/sentadilla', '/correccion/a01-co1', '/cine/a01-ci1'], preparador: ['/', '/equipo/a01', '/equipo/a01/rutina', '/equipo/a01/seguimiento', '/equipo/a01/mensajes', '/biblioteca', '/ajustes', '/estudio', '/equipo/a08/tecnica', '/equipo/a08/tecnica/sentadilla', '/equipo/a01/estudio/a01-tm3', '/equipo/a08/cine/a08-ci1'] }
const nav = await chromium.launch()
await Promise.all(EQUIPOS.map(async ([n, dev, w, h, arriba, abajo]) => {
  const ios = n.startsWith('iphone'), err = [], { defaultBrowserType: _, ...d } = dev
  try {
    for (const rol of ['atleta', 'preparador']) {
      const ctx = await nav.newContext({ ...d, viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', colorScheme: ios ? 'light' : 'dark' }), p = await ctx.newPage(); p.setDefaultTimeout(18000) /* cuatro a la vez dibujando 3D sin tarjeta gráfica */
      p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) err.push(m.text().slice(0, 200)) }); p.on('pageerror', (e) => err.push(e.message))
      if (ios) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: sessionStorage.getItem('fuera') !== '1' }))
      if (ios) await ctx.addInitScript(() => localStorage.setItem('sayago-preferencias', JSON.stringify({ tema: 'claro', v: 2 }))) // en claro la hora del iPhone, que es blanca, necesita su franja oscura
      const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: arriba, topMax: arriba, bottom: abajo, bottomMax: abajo } })
      await p.goto(U); await p.getByText('Entrar como ' + rol).click(); await p.locator('.nav').waitFor()
      for (const r of RUTAS[rol]) {
        if (r === 'MARCHA') { await p.evaluate(() => history.pushState(null, '', '/')); await p.locator('.boton.principal').first().click(); await p.locator('.losa').waitFor() } else await p.evaluate((x) => history.pushState(null, '', x), r)
        await p.waitForTimeout(280)
        const m = await p.evaluate(() => { const c = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom } }; return {
          ancho: document.documentElement.scrollWidth - innerWidth, alto: innerHeight, cab: c('.cabecera-app .marca') ?? c('.sobre-escena'), nav: c('.nav a'), guardar: c('.guarda-rir'), barra: c('.nav')?.top ?? innerHeight, franja: getComputedStyle(document.body, '::before').height,
          fuera: [...document.querySelectorAll('.app *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1 && !e.closest('.dias,.pestanas,.vistas,.cli-cab,.semana,.regla,svg,.ancho-libre,.tira-dias,.zonas,.centro-filtros,[aria-hidden=true]') }).map((e) => e.className).slice(0, 3), zoom: [...document.querySelectorAll('input:not([type=checkbox]):not([type=file]):not([aria-hidden]),select,textarea')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length, iconos: [...document.querySelectorAll('svg[viewBox="0 0 24 24"]')].filter((e) => e.getBoundingClientRect().width > 50).map((e) => e.parentElement.textContent.slice(0, 30)) } })
        const donde = `${n} ${rol} ${r}`; assert.ok(m.ancho <= 0 && !m.fuera.length, `${donde}: se sale ${m.fuera}`); assert.ok(m.cab.top >= arriba - 0.5, `${donde}: cabecera bajo el notch (${m.cab.top})`); assert.ok(!m.nav || m.nav.bottom <= m.alto - Math.max(abajo - 6, 0), `${donde}: navegación bajo la barra (${m.nav?.bottom}/${m.alto})`)
        assert.deepEqual(m.iconos, [], `${donde}: un icono sin su tamaño`)
        assert.equal(m.zoom, 0, `${donde}: un campo de menos de 16 px hace zoom en iOS`); if (m.guardar) assert.ok(m.guardar.bottom <= m.barra - Math.max(abajo - 6, 0), `${donde}: Guardar serie tapado`)
        if (ios) assert.equal(m.franja, arriba + 'px', `${donde}: sin franja tras la hora`)
        if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}-${rol}-${r.replaceAll('/', '_') || 'inicio'}.png` })
      }
      if (ios) { await p.evaluate(() => sessionStorage.setItem('fuera', '1')); await p.reload(); await p.locator('.nav').waitFor() }
      await p.evaluate(() => history.pushState(null, '', '/ajustes'))
      if (rol === 'atleta') await p.getByRole('button', { name: 'Ayuda', exact: true }).click()
      if (!ios && rol === 'atleta') { // Android ofrece su propio instalador: se simula el aviso del navegador
        await p.getByRole('button', { name: 'Cómo instalarla' }).waitFor(); await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.pedido = 1 }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e) }); await p.getByRole('button', { name: 'Instalar SAYAGO' }).click(); assert.equal(await p.evaluate(() => window.pedido), 1)
      }
      await p.getByRole('button', { name: 'Cómo instalarla' }).click(); await p.getByText(ios ? 'Compartir, el cuadrado' : 'Instalar aplicación').waitFor(); if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}-instalar.png` })
      const pie = await p.locator('dialog .dialogo').evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom)); assert.ok(pie >= abajo); await ctx.close()
    }
    assert.deepEqual(err, []); console.log(`bien  ${n} ${w}×${h}, notch ${arriba}, barra ${abajo}`)
  } catch (e) { process.exitCode = 1; console.log(`MAL   ${n}: ${String(e.message).slice(0, 500)}`, err.slice(0, 3)) }
}))
await nav.close()
