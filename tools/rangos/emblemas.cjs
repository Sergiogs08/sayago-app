/* Saca los emblemas fijos (rangos y trofeos) del mismo disco que se ve en las celebraciones.
   Con el servidor de desarrollo en marcha: NODE_PATH=$(npm root -g) node tools/rangos/emblemas.cjs public/rango */
const { chromium } = require('playwright'), { writeFileSync, mkdirSync } = require('fs'), sal = process.argv[2] || 'public/rango', URL_ = process.env.URL_APP || 'http://127.0.0.1:5173'
;(async () => {
  mkdirSync(sal, { recursive: true }); const b = await chromium.launch(), p = await b.newPage(); p.on('console', (m) => console.log(m.text())); await p.goto(URL_ + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500)
  const r = await p.evaluate(async () => {
    const { disco } = await import('/src/progreso/disco.ts'), { RANGOS } = await import('/src/progreso/rangos.ts'); await document.fonts.load('800 extra-expanded 50px "Archivo Variable"')
    const N = 1040, F = 260, lz = document.createElement('canvas'); lz.width = lz.height = N; const d = disco(lz, false), sale = []
    const foto = async (nombre, e, texto) => { d.letras(texto); d.pinta({ giro: -0.42, alza: 0.2, calor: 0, t: 1, ...e }); let c = lz; for (let n = N / 2; n >= F; n /= 2) { if (n === F && !nombre.startsWith('t')) sale.push([nombre + 'g', c.toDataURL('image/webp', 0.84)]); const q = document.createElement('canvas'); q.width = q.height = n; const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n, n); c = q } sale.push([nombre, c.toDataURL('image/webp', 0.86)]) }
    for (let i = 0; i < 7; i++) await foto(String(i), { metal: i, luces: i }, RANGOS[i])
    for (let i = 0; i < 7; i++) await foto('n' + i, { metal: i, luces: 6 }, '')
    for (const [i, m] of [3, 2, 5].entries()) await foto('t' + i, { metal: m, luces: 0, giro: 0, alza: 0 }, ''); return sale
  })
  for (const [n, u] of r) { const q = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${sal}/${n}.webp`, q); console.log(n, q.length) } await b.close()
})()
