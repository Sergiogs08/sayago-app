/* Iconos de SAYAGO: el símbolo de `src/ui/identidad.ts`, en la web, en Android, en iOS y en la pantalla de apertura.
   Los grandes salen del render en metal (`tools/marca/estudio.py icono`), en `tools/marca/icono-render.png`; en pequeño manda el dibujo plano, que es lo que se reconoce.
   Uso, desde la raíz: node tools/icono.mjs   (con MARCA = 'encaje' usa los renders guardados en tools/marca/encaje) */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs'
import sharp from 'sharp'
import { ANCHO_PALABRA, ISO, LETRAS, MARCA, PALABRA } from '../src/ui/identidad.ts'
const N = '#090a0c', H = '#f5f3ee', O = '#ff641f', T = '#141619', [W, L] = ISO.caja, viejo = MARCA === 'encaje', R = viejo ? 'tools/marca/encaje/icono-render.png' : 'tools/marca/icono-render.png', I = 'public/iconos/', M = 'public/marca/'
const dib = (a, b) => `<path d="${ISO.a}" fill="${a}"/><path d="${ISO.b}" fill="${b}"/>`
/** cuadrado con el símbolo centrado; `k` es la parte del ancho que ocupa su lado mayor */
const svg = (px, { fondo = N, k = 0.6, a = H, b = O, r = 0 } = {}) => { const e = (100 * k) / Math.max(W, L); return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}">${fondo ? `<rect width="100" height="100" rx="${r}" fill="${fondo}"/>` : ''}<g transform="translate(${50 - (W * e) / 2} ${50 - (L * e) / 2}) scale(${e})">${dib(a, b)}</g></svg>`) }
const redondo = (px, r = 0.22) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"><rect width="${px}" height="${px}" rx="${px * r}"/></svg>`)
/** `zona`: qué parte del render se usa. En el que recorta Android, el símbolo cabe en el círculo seguro */
const de = async (px, zona, esq) => { const l = Math.round(1024 * zona), q = sharp(R).extract({ left: (1024 - l) >> 1, top: (1024 - l) >> 1, width: l, height: l }).resize(px, px); return esq ? sharp(await q.png().toBuffer()).composite([{ input: redondo(px, esq), blend: 'dest-in' }]) : q }
await (await de(512, 0.86, 0.22)).png().toFile(I + 'icono-512.png'); await (await de(192, 0.86, 0.22)).png().toFile(I + 'icono-192.png'); await (await de(180, 0.86)).flatten({ background: N }).png().toFile(I + 'icono-180.png'); await (await de(512, 1)).flatten({ background: N }).png().toFile(I + 'icono-maskable-512.png'); await (await de(1024, 0.86)).flatten({ background: N }).png().toFile('tools/icono-1024.png')
await sharp(svg(48, { k: 0.8, r: 22 })).png().toFile(I + 'icono-48.png'); await sharp(svg(96, { fondo: '', k: 0.96, a: '#fff', b: '#fff' })).png().toFile(I + 'aviso-96.png')
writeFileSync(I + 'icono.svg', svg(48, { k: 0.8, r: 22 }).toString().replace(/ width="48" height="48"/, '') + '\n')
// el símbolo suelto, la palabra y las dos composiciones, para imprenta, ropa, fachada y redes
mkdirSync(M, { recursive: true }); const pal = (c) => PALABRA.map(([l, x]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${LETRAS[l]}" fill="${c}"/>`).join(''), hoja = (w, h, x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${x}</svg>\n`
for (const [n, a, b] of [['', H, O], ['-oscuro', T, O], ['-mono-claro', H, H], ['-mono-oscuro', N, N]]) {
  writeFileSync(`${M}isotipo${n}.svg`, hoja(W, L, dib(a, b))); if (viejo) continue
  writeFileSync(`${M}palabra${n}.svg`, hoja(ANCHO_PALABRA, 100, pal(a)))
  writeFileSync(`${M}horizontal${n}.svg`, hoja(Math.round(W * 1.5 + 46 + ANCHO_PALABRA), 150, `<g transform="scale(1.5)">${dib(a, b)}</g><g transform="translate(${W * 1.5 + 46} 25)">${pal(a)}</g>`))
  writeFileSync(`${M}vertical${n}.svg`, hoja(ANCHO_PALABRA, 390, `<g transform="translate(${ANCHO_PALABRA / 2 - W * 1.2} 0) scale(2.4)">${dib(a, b)}</g><g transform="translate(0 290)">${pal(a)}</g>`))
}
if (viejo) for (const f of readdirSync('tools/marca/encaje/marca')) if (!f.endsWith('.svg')) copyFileSync('tools/marca/encaje/marca/' + f, M + f)
// la apertura, en la propia página: sale antes que la app
const pag = readFileSync('index.html', 'utf8'), nueva = pag.replace(/<div class="abre"[\s\S]*?<\/div>/, `<div class="abre" aria-hidden="true"><svg viewBox="0 0 ${W} ${L}"><path fill="currentColor" d="${ISO.a}"/><path d="${ISO.b}"/></svg></div>`); // iPhone y iPad no dibujan la apertura con el manifiesto: piden una imagen exacta por pantalla. Medidas en puntos y su densidad
const PANT = [[375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [420, 912, 3], [440, 956, 3], [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2], [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2]]
mkdirSync('public/apertura', { recursive: true }); const enlaces = []
for (const [w, h, d] of PANT) for (const tumbada of w > 700 ? [false, true] : [false]) { const [x, y] = tumbada ? [h * d, w * d] : [w * d, h * d], l = 104 * d, f = `apertura/${x}x${y}.png`, logo = await sharp(svg(l, { fondo: '', k: 1 })).png().toBuffer(); await sharp({ create: { width: x, height: y, channels: 3, background: N } }).composite([{ input: logo }]).png({ palette: true, colours: 24, compressionLevel: 9 }).toFile('public/' + f)
  enlaces.push(`    <link rel="apple-touch-startup-image" media="screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: ${tumbada ? 'landscape' : 'portrait'})" href="/${f}" />`) }
// lo que enseña WhatsApp al pegar el enlace: la marca, nunca a quién va
await sharp({ create: { width: 1200, height: 630, channels: 3, background: N } }).composite([{ input: await sharp(Buffer.from(hoja(Math.round(W * 1.5 + 46 + ANCHO_PALABRA), 150, `<g transform="scale(1.5)">${dib(H, O)}</g><g transform="translate(${W * 1.5 + 46} 25)">${pal(H)}</g>`)), { density: 100 }).resize({ width: 820 }).png().toBuffer() }]).png({ palette: true, colours: 64 }).toFile(I + 'compartir.png')
writeFileSync('index.html', nueva.replace(/    <!-- apertura -->[\s\S]*?<!-- fin apertura -->/, `    <!-- apertura -->\n${enlaces.join('\n')}\n    <!-- fin apertura -->`))
// Android: el icono que se recorta, el de siempre y el de un solo color que tiñe el sistema
const A = 'android/app/src/main/res/', D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
if (existsSync(A)) { for (const [d, e] of Object.entries(D)) { const c = `${A}mipmap-${d}/`; await sharp(svg(108 * e, { fondo: '', k: 0.44 })).png().toFile(c + 'ic_launcher_foreground.png'); await sharp(svg(108 * e, { fondo: '', k: 0.44, a: '#fff', b: '#fff' })).png().toFile(c + 'ic_launcher_mono.png'); await (await de(48 * e, 0.86, 0.22)).png().toFile(c + 'ic_launcher.png'); await (await de(48 * e, 0.94, 0.5)).png().toFile(c + 'ic_launcher_round.png') }
  for (const d of readdirSync(A).filter((q) => q.startsWith('drawable'))) { const f = `${A}${d}/splash.png`; if (!existsSync(f)) continue; const { width: w, height: h } = await sharp(f).metadata(), l = Math.round(Math.min(w, h) * 0.34); writeFileSync(f, await sharp({ create: { width: w, height: h, channels: 3, background: N } }).composite([{ input: await sharp(svg(l, { fondo: '', k: 1 })).png().toBuffer() }]).png().toBuffer()) } }
const X = 'ios/App/App/Assets.xcassets/'; if (existsSync(X)) { await (await de(1024, 0.86)).flatten({ background: N }).removeAlpha().png().toFile(X + 'AppIcon.appiconset/AppIcon-512@2x.png'); const s = await sharp({ create: { width: 2732, height: 2732, channels: 3, background: N } }).composite([{ input: await sharp(svg(520, { fondo: '', k: 1 })).png().toBuffer() }]).png().toBuffer(); for (const q of ['', '-1', '-2']) writeFileSync(`${X}Splash.imageset/splash-2732x2732${q}.png`, s) }
console.log('identidad:', MARCA)
