/* Las medidas colgadas del cuerpo: cada cifra se puede tocar, no se pisan entre ellas y al tocarla pasa a ser la protagonista. */
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('medidas', async ({ p }) => {
  await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.getByRole('link', { name: 'Progreso', exact: true }).click(); await p.locator('.vistas').getByRole('link', { name: 'Cuerpo' }).click(); await p.locator('.sub-vistas').getByRole('link', { name: 'Medidas' }).click()
  const b = p.locator('.cinta button'); await b.first().waitFor(); await p.waitForTimeout(3500); assert.equal(await b.count(), 8)
  const cs = await b.locator('b').evaluateAll((x) => x.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom] })); cs.forEach((q, i) => cs.slice(i + 1).forEach((w) => assert.ok(q[2] <= w[0] || w[2] <= q[0] || q[3] <= w[1] + 1 || w[3] <= q[1] + 1, 'dos cifras se pisan')))
  for (let i = 0; i < 8; i++) { await b.nth(i).click(); assert.equal(await b.nth(i).getAttribute('aria-pressed'), 'true'); const [n, v] = [await b.nth(i).locator("span").innerText(), await b.nth(i).locator("b").innerText()], h = await p.locator(".portada-texto h1").innerText(); assert.ok(h.toLowerCase().startsWith(n.toLowerCase()) && h.includes(v), `${n} ${v} frente a ${h}`) }
}, { tamanos: [[360, 640], [390, 844], [1440, 900]] })
await fin()
