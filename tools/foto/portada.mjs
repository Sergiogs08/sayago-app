/* La foto de la entrada: node tools/foto/portada.mjs vertical.png apaisada.png  →  public/foto/portada/N/ */
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { revela } from './revela.mjs'
const [alta, ancha, sal = `public/foto/portada/${/VER_PORTADA = (\d+)/.exec(readFileSync('src/dominio/fotos-sayago.ts', 'utf8'))[1]}`] = process.argv.slice(2); mkdirSync(sal, { recursive: true })
for (const [forma, f, anchos] of [['alta', alta, [640, 1080]], ['ancha', ancha, [1280, 1920]]]) { if (!f) continue
  const im = await (await revela(f)).png().toBuffer()
  for (const w of anchos) { const q = sharp(im).resize({ width: w, kernel: 'lanczos3' }), a = await q.clone().avif({ quality: 54, effort: 5 }).toFile(`${sal}/${forma}-${w}.avif`), b = await q.clone().webp({ quality: 76 }).toFile(`${sal}/${forma}-${w}.webp`); console.log(forma, w, a.size, b.size) } }
