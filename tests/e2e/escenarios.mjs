/* Once tipos de asesorado y cuatro tamaños de equipo, en móvil y en ordenador: qué se encuentra cada uno al abrir y si lo habitual le queda a mano.
   Uso: URL_APP=… [FOTOS=carpeta] [ANCHO=390] node tests/e2e/escenarios.mjs [quién…] */
import { assert, enCada, fin, URL_, FOTOS } from './comun.mjs'
import { GENTE, esDe } from './gente.mjs'
import { EQUIPO, siembra } from './equipo30.mjs'
const pide = process.argv.slice(2), va = async (p, r) => { await p.evaluate((q) => { history.pushState({}, '', '/' + q); dispatchEvent(new PopStateEvent('popstate')) }, r); await p.waitForTimeout(FOTOS ? 900 : 350) }
const roto = /undefined|NaN|\[object|Infinity|null\b/
for (const [quien, q] of Object.entries(GENTE)) if (!pide.length || pide.includes(quien)) await enCada(quien, async ({ p, h, foto }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(500); const n = await esDe(p, q); if (q.semanas) assert.ok(n > 1000, 'dos años de registros')
  for (const r of ['hoy', 'entreno', 'dieta', 'progreso', 'arena', 'revision', 'mensajes']) { await va(p, r); const t = await p.locator('main').innerText(); assert.ok(!roto.test(t), `${r}: ${t.match(roto)?.[0]}`); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${r} se desborda`); await foto(`${quien}-${r}`) }
  // qué toca hoy y su botón, sin desplazarse
  await va(p, 'hoy'); const cab = p.locator('main h1').first(), b = await cab.boundingBox(); assert.ok(b.y + b.height < h, 'lo de hoy se lee sin desplazarse')
  const boton = p.locator('main .boton.principal, main .principal').first(); if (await boton.count()) { const c = await boton.boundingBox(); assert.ok(c && c.y + c.height <= h, `el botón de hoy queda debajo: ${c?.y}`) }
}, { tres: false, tamanos: [[390, 844], [1440, 900]].filter(([w]) => !process.env.ANCHO || +process.env.ANCHO === w) })
for (const n of [5, 15, 30, 50]) if (!pide.length || pide.includes(`equipo${n}`)) await enCada(`equipo de ${n}`, async ({ p, foto }) => {
  const eq = Array.from({ length: n }, (_, i) => { const e = EQUIPO[(i * 7) % 30]; return i < 30 ? e : { ...e, id: 'y' + String(i).padStart(2, '0'), n: e.n + ' G.' } })
  await p.goto(URL_); await p.getByText('Entrar como preparador').click(); await p.locator('.nav').waitFor(); await p.waitForTimeout(500); await siembra(p, eq)
  for (const r of ['equipo', 'clientes', 'planificar', 'mensajes', 'negocio']) { await va(p, r); const t = await p.locator('main').innerText(); assert.ok(!roto.test(t), `${r}: ${t.match(roto)?.[0]}`); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${r} se desborda`); await foto(`equipo${n}-${r}`) }
  await va(p, 'clientes'); assert.equal(await p.locator('.clientes li').count(), n, 'están todos')
}, { tres: false, tamanos: [[390, 844], [1440, 900]].filter(([w]) => !process.env.ANCHO || +process.env.ANCHO === w) })
await fin()
