/* Capturas de la app de verdad, con la demostración: las usan la página de instalar y el aviso de instalación de Android.
   Uso, con `npm run build:pruebas` servido: node tools/capturas.mjs http://localhost:5181/ */
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
const { chromium } = createRequire(import.meta.url)('playwright'), U = process.argv[2] ?? 'http://localhost:5181/', b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); mkdirSync('public/capturas', { recursive: true })
await p.addInitScript(() => localStorage.setItem('sayago-sin-instalar', '1')); await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor()
const toma = async (n) => { await p.addStyleTag({ content: '.estado,.cabecera-app .estado{visibility:hidden!important}' }); await p.waitForTimeout(900); await sharp(await p.screenshot()).webp({ quality: 80 }).toFile(`public/capturas/${n}.webp`) }
await toma('hoy'); await p.goto(U + 'dieta'); await p.locator('.nav').waitFor(); await toma('dieta'); await p.goto(U + 'seguimiento'); await p.locator('.pilares').waitFor(); await p.evaluate(() => { document.querySelector('.cuerpo-hoja').scrollTop = 250 }); await toma('progreso')
await p.goto(U + 'hoy'); await p.getByRole('button', { name: /Empezar entreno|Seguir/ }).first().click(); await p.locator('.marcha').waitFor(); await p.getByRole('button', { name: 'Saltar' }).click().catch(() => {}); await p.getByRole('button', { name: 'Guardar con RIR 1' }).click(); await p.waitForTimeout(1500); await p.getByRole('button', { name: /Saltar descanso/ }).click().catch(() => {}); await p.waitForTimeout(5000); await toma('entreno'); await b.close()
