/* Iconos de SAYAGO: el símbolo de `src/ui/Isotipo.tsx`. Los grandes salen del render en metal (`tools/marca/estudio.py icono`), en `tools/marca/icono-render.png`; en 48 y en la barra de avisos manda el dibujo plano, que es lo que se reconoce.
   Uso, desde la raíz: node tools/icono.mjs */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
const t = readFileSync('src/ui/Isotipo.tsx', 'utf8'), [, A] = t.match(/ISO_A = '([^']+)'/), [, B] = t.match(/ISO_B = '([^']+)'/), N = '#090a0c', H = '#f5f3ee', O = '#ff641f'
const svg = (px, { fondo = N, k = 0.6, a = H, b = O, r = 0 } = {}) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}">${fondo ? `<rect width="100" height="100" rx="${r}" fill="${fondo}"/>` : ''}<g transform="translate(50 50) scale(${k}) translate(-50 -50)"><path d="${A}" fill="${a}"/><path d="${B}" fill="${b}"/></g></svg>`)
const R = 'tools/marca/icono-render.png', redondo = (px) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"><rect width="${px}" height="${px}" rx="${px * 0.22}"/></svg>`), I = 'public/iconos/'
/** `zona`: qué parte del render se usa. En el que recorta Android, el símbolo cabe en el círculo seguro */
const de = async (px, zona, esq) => { const l = Math.round(1024 * zona), q = sharp(R).extract({ left: (1024 - l) >> 1, top: (1024 - l) >> 1, width: l, height: l }).resize(px, px); return esq ? sharp(await q.png().toBuffer()).composite([{ input: redondo(px), blend: 'dest-in' }]) : q }
await (await de(512, 0.86, true)).png().toFile(I + 'icono-512.png'); await (await de(192, 0.86, true)).png().toFile(I + 'icono-192.png'); await (await de(180, 0.86)).flatten({ background: N }).png().toFile(I + 'icono-180.png'); await (await de(512, 1)).flatten({ background: N }).png().toFile(I + 'icono-maskable-512.png'); await (await de(1024, 0.86)).flatten({ background: N }).png().toFile('tools/icono-1024.png')
await sharp(svg(48, { k: 0.74, r: 22 })).png().toFile(I + 'icono-48.png'); await sharp(svg(96, { fondo: '', k: 0.94, a: '#fff', b: '#fff' })).png().toFile(I + 'aviso-96.png')
// el símbolo suelto, para imprenta, material y redes
mkdirSync('public/marca', { recursive: true }); for (const [n, a, b] of [['isotipo', H, O], ['isotipo-oscuro', '#141619', O], ['isotipo-mono-claro', H, H], ['isotipo-mono-oscuro', '#090a0c', '#090a0c']]) writeFileSync(`public/marca/${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${A}" fill="${a}"/><path d="${B}" fill="${b}"/></svg>\n`)
