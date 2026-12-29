/* Revelado común de la biblioteca visual: el mismo negro, la misma saturación y el mismo calor en las luces para todas.
   node tools/foto/revela.mjs carpeta-de-originales [id...]  →  public/foto/N/{id}-{480,832}.{avif,webp} */
import { readdirSync, readFileSync, mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { pathToFileURL } from 'node:url'
const SAT = 0.7, NEGRO = [11, 13, 16]
export async function revela(ruta) {
  const { data: d, info } = await sharp(ruta).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < d.length; i += 3) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], k = Math.min(1, l / 70), luz = Math.max(0, (l - 120) / 135)
    for (let c = 0; c < 3; c++) { let v = l + (d[i + c] - l) * SAT; v = NEGRO[c] * (1 - k) + v * k + (c === 0 ? 5 : c === 2 ? -6 : 1) * luz; d[i + c] = Math.max(NEGRO[c] - 3, Math.min(255, v)) }
  }
  return sharp(d, { raw: { width: info.width, height: info.height, channels: 3 } })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
const [dir, ...solo] = process.argv.slice(2), N = /VER_TOMA = (\d+)/.exec(readFileSync('src/dominio/fotos-sayago.ts', 'utf8'))[1], sal = `public/foto/${N}`; mkdirSync(sal, { recursive: true })
let bytes = 0
for (const f of readdirSync(dir).filter((q) => q.endsWith('.png') && (!solo.length || solo.includes(q.slice(0, -4))))) {
  const id = f.slice(0, -4), im = await (await revela(`${dir}/${f}`)).png().toBuffer()
  for (const w of [480, 832]) { const q = sharp(im).resize({ width: w }); bytes += (await q.clone().avif({ quality: w === 480 ? 50 : 52, effort: 5 }).toFile(`${sal}/${id}-${w}.avif`)).size; bytes += (await q.clone().webp({ quality: w === 480 ? 72 : 74 }).toFile(`${sal}/${id}-${w}.webp`)).size }
  console.log(id)
}
console.log(Math.round(bytes / 1024) + ' KB')
}
