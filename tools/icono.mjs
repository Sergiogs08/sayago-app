/* Icono de SAYAGO: la S cruzada por una mancuerna. Genera todos los tamaños en public/iconos y el original de 1024 px para las tiendas.
   Uso, desde la raíz: node tools/icono.mjs (Playwright instalado de forma global) */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire('/')('playwright'), O = '#f3a336', H = '#f4f1ea', N = '#0e1114'
const fuente = readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64')
const mancuerna = (attrs) => { const c = 256, w = 416, h = 138, b = h * .27, d1 = w * .098, d2 = w * .07, x = c - w / 2, r = h * .09, R = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
  return `<g ${attrs}>${R(x, c - b / 2, w, b, b * .3)}${R(x + d2 * .55, c - h * .34, d2 + d1 * .6, h * .68, r)}${R(x + d2 + d1 * .35, c - h / 2, d1, h, r)}${R(x + w - d2 * 1.55 - d1 * .6, c - h * .34, d2 + d1 * .6, h * .68, r)}${R(x + w - d2 - d1 * 1.35, c - h / 2, d1, h, r)}</g>` }
const S = (y, mas = '') => `<text x="256" y="${y}" text-anchor="middle" font-family="M" font-size="500" font-weight="760" style="font-stretch:66%" ${mas}>S</text>`
const DIBUJO = `${S(434, `fill="${H}"`)}${mancuerna(`fill="${N}" stroke="${N}" stroke-width="26" stroke-linejoin="round"`)}${mancuerna(`fill="${O}"`)}`
const nav = await chromium.launch(), p = await nav.newPage()
/* `escala` 1 cabe en el círculo seguro de Android (80 %). `radio`: esquinas propias solo donde el sistema no recorta. */
for (const [ruta, px, escala, radio] of [['public/iconos/icono-512.png', 512, 1.12, .22], ['public/iconos/icono-192.png', 192, 1.12, .22], ['public/iconos/icono-48.png', 48, 1.2, .22], ['public/iconos/icono-180.png', 180, 1.12, 0], ['public/iconos/icono-maskable-512.png', 512, 1, 0], ['tools/icono-1024.png', 1024, 1.12, 0]]) {
  await p.setViewportSize({ width: px, height: px })
  await p.setContent(`<style>@font-face{font-family:M;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${fuente})}*{margin:0}html,body{background:transparent}svg{display:block;border-radius:${radio * px}px}</style><svg viewBox="0 0 512 512" width="${px}" height="${px}"><rect width="512" height="512" fill="${N}"/><g transform="translate(256 256) scale(${escala}) translate(-256 -256)">${DIBUJO}</g></svg>`)
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: ruta, omitBackground: true })
}
// S blanca para la barra de avisos de Android
await p.setViewportSize({ width: 96, height: 96 }); await p.setContent(`<style>@font-face{font-family:M;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${fuente})}*{margin:0}html,body{background:transparent}svg{display:block}</style><svg viewBox="40 40 432 432" width="96" height="96">${S(434, 'fill="#fff"')}</svg>`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: 'public/iconos/aviso-96.png', omitBackground: true })
await nav.close()
