/* Cada foto de la biblioteca, puesta detrás del texto de Hoy, Entreno, Progreso, Arena y la revisión: se mide sobre los píxeles que el texto se lee (4,5; 3 en titulares).
   Uso: URL_APP=... node tests/e2e/fotos.mjs [id...] */
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { FOTOS, rutaToma } from '../../src/dominio/fotos-sayago.ts'
const { chromium } = createRequire('/')('playwright'), sharp = createRequire(import.meta.url)('sharp'), U = process.env.URL_APP ?? 'http://127.0.0.1:5180/', solo = process.argv.slice(2)
const xs = FOTOS.filter((f) => (!solo.length || solo.includes(f.id)) && existsSync('public' + rutaToma(f.id, 480, 'webp'))), b = await chromium.launch(), mal = []; let n = 0, peor = [99, '']
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }, luz = (r, g, z) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(z)
for (const w of [390, 1440]) {
  const p = await (await b.newContext({ viewport: { width: w, height: w < 900 ? 844 : 900 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', reducedMotion: 'reduce', serviceWorkers: 'block' })).newPage()
  await p.goto(U); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor()
  for (const r of ['hoy', 'entreno', 'seguimiento', 'revision']) { // Arena ya no lleva foto de la biblioteca: su vitrina la mide `contraste`
    await p.evaluate((q) => { history.pushState({}, '', '/' + q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.locator('.toma-foto:not(.toma-mini) img').first().waitFor({ state: 'attached' }); await p.waitForTimeout(400)
    // lo escrito encima de la foto, con su color y su tamaño; luego se borra el texto y queda el fondo
    const ts = await p.evaluate(() => { const f = document.querySelector('.toma-foto:not(.toma-mini)').getBoundingClientRect(), r = []; const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (it.nextNode()) { const t = it.currentNode, e = t.parentElement; if (!t.textContent.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.closest('.oculto, .principal, .nav')) continue; const g = document.createRange(); g.selectNodeContents(t); const c = getComputedStyle(e), q0 = g.getBoundingClientRect(), ca = c.display === 'inline' ? q0 : e.getBoundingClientRect(), q = new DOMRect(q0.left, Math.max(q0.top, ca.top), q0.width, Math.max(1, Math.min(q0.bottom, ca.bottom) - Math.max(q0.top, ca.top))); /* con la línea apretada, la caja del texto es más alta que la letra */ if (q.width < 2 || q.right < f.left || q.left > f.right || q.bottom < f.top || q.top > f.bottom || q.bottom > innerHeight - 70 || q.top < 0) continue; const m = document.elementsFromPoint(q.left + q.width / 2, q.top + q.height / 2).some((z) => z !== e && z.closest('.boton, .insignia') && !z.contains(document.body)); if (m) continue; r.push({ t: t.textContent.trim().slice(0, 30), x: q.left, y: q.top, w: q.width, h: q.height, c: c.color, g: parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.6 && +c.fontWeight >= 700) }) } return r })
    await p.addStyleTag({ content: 'body.sin * { color: transparent !important; } body.sin :is(.tj-insignias, .insignia, .trazo) { visibility: hidden !important; }' }); await p.evaluate(() => document.body.classList.add('sin'))
    const tema = { revision: ['hecho', 'calma'] }[r]
    for (const f of tema ? xs.filter((q) => q.temas.some((z) => tema.includes(z))) : xs) { // Arena solo enseña el gimnasio y su material; la revisión, el final del entreno
      await p.evaluate(async ({ s, y }) => { const i = document.querySelector('.toma-foto:not(.toma-mini) img'), o = i.parentElement; o.querySelectorAll('source').forEach((q) => q.remove()); i.removeAttribute('srcset'); i.src = s; i.style.objectPosition = `50% ${y}%`; o.dataset.lista = '1'; await i.decode() }, { s: rutaToma(f.id, w < 900 ? 480 : 832, 'webp'), y: f.y ?? 40 })
      const { data, info } = await sharp(await p.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true })
      for (const q of ts) { const L = []; for (let y = Math.max(0, q.y | 0); y < Math.min(info.height, q.y + q.h); y += 2) for (let x = Math.max(0, q.x | 0); x < Math.min(info.width, q.x + q.w); x += 2) { const i = (y * info.width + x) * 3; L.push(luz(data[i], data[i + 1], data[i + 2])) } if (!L.length) continue; L.sort((a, z) => a - z); const m = q.c.match(/[\d.]+/g).map(Number), T = luz(m[0], m[1], m[2]), F = L[Math.floor(L.length * 0.95)], k = (Math.max(T, F) + 0.05) / (Math.min(T, F) + 0.05), pide = q.g ? 3 : 4.5; n++; if (k < peor[0]) peor = [k, `${f.id} /${r} «${q.t}» ${w}`]; if (k < pide) mal.push(`${f.id} /${r} ${w} «${q.t}» ${k.toFixed(2)}`) }
    }
    await p.evaluate(() => document.body.classList.remove('sin'))
  }
}
await b.close(); console.log(mal.length ? mal.join('\n') + `\n${mal.length} fallos` : `bien  ${xs.length} fotos, ${n} textos, mínimo ${peor[0].toFixed(2)} (${peor[1]})`); if (mal.length) process.exitCode = 1
