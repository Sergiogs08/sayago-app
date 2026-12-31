/* El rótulo luminoso de la sala donde se hacen las demostraciones: borra el que hay y pone el nombre con sus letras.
   Uso: node tools/marca/sala.mjs   (public/maniqui/gimnasio1.webp → gimnasio2.webp) */
import sharp from 'sharp'
import { ANCHO_PALABRA, LETRAS, PALABRA } from '../../src/ui/identidad.ts'
const A = 'public/maniqui/gimnasio1.webp', X0 = 1290, Y0 = 256, W = 330, H = 82
const { data, info } = await sharp(A).removeAlpha().raw().toBuffer({ resolveWithObject: true }), px = (x, y, c) => data[(y * info.width + x) * 3 + c]
// la pared, sin letras: el tono de la misma fila a la derecha del rótulo, donde está lisa
const fila = (y, c) => { let q = 0; for (let x = 1630; x < 1672; x++) q += px(x, y, c); return q / 42 }
const pared = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = y / (H - 1), i = (y * W + x) * 4, b = Math.min(1, x / 14, (W - 1 - x) / 14, y / 6 + 0.3, (H - 1 - y) / 4 + 0.2); for (let c = 0; c < 3; c++) pared[i + c] = Math.round(fila(Y0 + y, c)); pared[i + 3] = Math.round(255 * b) }
const w = 262, h = (w * 100) / ANCHO_PALABRA, k = w / ANCHO_PALABRA, letras = (c) => `<g transform="translate(${(W - w) / 2} ${(H - h) / 2}) rotate(-1.2 ${w / 2} ${h / 2}) scale(${k})" fill="${c}">${PALABRA.map(([l, x]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${LETRAS[l]}"/>`).join('')}</g>`, svg = (c) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${letras(c)}</svg>`)
const capa = async (c, s, o = 1) => { const q = sharp(svg(c)).ensureAlpha(); const b = await (s ? q.blur(s) : q).png().toBuffer(); return { input: o === 1 ? b : await sharp(b).composite([{ input: Buffer.from([0, 0, 0, Math.round(255 * o)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: 'dest-in' }]).png().toBuffer(), left: X0, top: Y0 } }
await sharp(A).composite([{ input: pared, raw: { width: W, height: H, channels: 4 }, left: X0, top: Y0 }, { ...(await capa('#ff7a1e', 11)), blend: 'screen' }, { ...(await capa('#ff9a2e', 5)), blend: 'screen' }, await capa('#ffb02e', 2.1), await capa('#ffe9a8', 1.5, 0.85)]).webp({ quality: 84, effort: 6 }).toFile('public/maniqui/gimnasio2.webp')
