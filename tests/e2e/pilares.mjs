// Progreso: cuatro frases, la semana en curso no parece una caída, y todo lo de antes sigue a un toque. Uso: node tests/e2e/pilares.mjs
import { assert, enCada, fin, URL_ } from './comun.mjs'
await enCada('pilares', async ({ p, w, foto }) => {
  await p.clock.install({ time: new Date('2026-12-28T09:00:00') }); await p.goto(URL_); await p.getByText('Entrar como atleta').click(); await p.locator('.nav').waitFor(); const link = (name, o = {}) => p.getByRole('link', { name, ...o })
  await p.locator('.nav').getByRole('link', { name: 'Progreso' }).click(); await p.getByText('Hoy es el primer día de la semana.').waitFor(); assert.equal(await p.locator('.pilar').count(), 4); await foto('pilares')
  if (w < 900) assert.ok(await p.evaluate(() => { const v = document.querySelector('.vistas'); return v.scrollWidth <= v.clientWidth + 1 }), 'pestañas cortadas')
  // Lunes por la mañana: la cifra es la de la semana acabada, y la de hoy se lee como en curso
  await link(/^Adherencia/).click(); await p.getByRole('heading', { name: 'Adherencia', level: 1 }).waitFor(); const c = p.locator('.curva-mini').filter({ hasText: 'Entrenos' }); assert.notEqual((await c.locator('b').innerText()).trim(), '0'); await c.getByText('Semana del 21 dic').waitFor(); assert.match(await c.locator('title').textContent(), /28 dic: 0 \(en curso/)
  const s = await c.locator('svg').boundingBox(); await p.mouse.move(s.x + s.width - 3, s.y + s.height / 2); await c.getByText(/28 dic, en curso/).waitFor(); await p.mouse.move(5, 5); await foto('adherencia')
  await p.getByRole('link', { name: 'Tu progreso' }).click(); await link(/^Recuperación/).click(); await p.getByRole('heading', { name: 'Recuperación', level: 1 }).waitFor(); await p.getByText('orientan, no diagnostican').waitFor()
  // El análisis completo conserva todo lo que había en la portada
  await p.getByRole('link', { name: 'Tu progreso' }).click(); await link('Ver análisis completo').click(); for (const t of ['Evolución física', 'Rendimiento', 'Adherencia', 'Recuperación', 'Cómo respondes']) await p.getByRole('heading', { name: t, exact: true }).waitFor(); assert.ok(await p.locator('.curva-mini').count() >= 12); await foto('analisis'); await link('Comparar dos periodos').click(); await p.getByRole('heading', { name: 'Comparar periodos' }).waitFor()
  for (const [a, b, h] of [['Cuerpo', 'Medidas', /Cintura/], ['Cuerpo', 'Peso', /Peso corporal/], ['Fuerza', 'Músculos', /Volumen de la semana/]]) { await p.locator('.vistas').getByRole('link', { name: a }).click(); await p.locator('.sub-vistas').getByRole('link', { name: b }).click(); await p.getByRole('heading', { name: h, level: 1 }).waitFor(); assert.equal(await p.locator('.vistas [aria-current]').innerText(), a) }
})
await fin()
