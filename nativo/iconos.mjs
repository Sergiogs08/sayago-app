/* Icono y pantalla de arranque de las dos apps a partir del isotipo. Uso: node nativo/iconos.mjs */
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
const F = '#08090b', svg = readFileSync(new URL('../public/marca/isotipo.svg', import.meta.url)), raiz = new URL('..', import.meta.url).pathname
const pon = async (ruta, w, h, lado, fondo = F) => { const m = await sharp(svg, { density: 1200 }).resize(lado, lado, { fit: 'inside' }).png().toBuffer(); let q = sharp({ create: { width: w, height: h, channels: 4, background: fondo } }).composite([{ input: m, gravity: 'centre' }]); if (fondo === F) q = q.removeAlpha(); await q.png({ compressionLevel: 9, palette: fondo === F && w > 500 }).toFile(raiz + ruta) }
const A = 'android/app/src/main/res/', I = 'ios/App/App/Assets.xcassets/', T = { transparente: { r: 0, g: 0, b: 0, alpha: 0 } }
await sharp(await sharp({ create: { width: 1024, height: 1024, channels: 3, background: F } }).composite([{ input: await sharp(svg, { density: 1200 }).resize(600, 600, { fit: 'inside' }).png().toBuffer(), gravity: 'centre' }]).png().toBuffer()).removeAlpha().png().toFile(raiz + I + 'AppIcon.appiconset/AppIcon-512@2x.png')
for (const n of ['', '-1', '-2']) await pon(I + `Splash.imageset/splash-2732x2732${n}.png`, 2732, 2732, 420)
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await pon(`${A}mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, Math.round(28 * k)); await pon(`${A}mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, Math.round(26 * k)); await pon(`${A}mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, Math.round(50 * k), T.transparente)
}
for (const [d, w, h] of [['port-mdpi', 320, 480], ['port-hdpi', 480, 800], ['port-xhdpi', 720, 1280], ['port-xxhdpi', 960, 1600], ['port-xxxhdpi', 1280, 1920]]) { await pon(`${A}drawable-${d}/splash.png`, w, h, Math.round(w * 0.28)); await pon(`${A}drawable-${d.replace('port', 'land')}/splash.png`, h, w, Math.round(w * 0.28)) }
await pon(A + 'drawable/splash.png', 480, 320, 100)
