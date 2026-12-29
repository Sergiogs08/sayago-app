import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const hojas = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? hojas(join(d, e.name)) : e.name.endsWith('.css') ? [join(d, e.name)] : [])
const css = hojas('src').map((f) => [f, readFileSync(f, 'utf8')] as const)

// Los nombres de animación son globales y cada pantalla carga su hoja: con dos iguales, manda la última que se haya abierto
test('ninguna animación se define dos veces', () => {
  const donde = new Map<string, string[]>(); for (const [f, t] of css) for (const m of t.matchAll(/@keyframes\s+([\w-]+)/g)) donde.set(m[1]!, [...(donde.get(m[1]!) ?? []), f])
  expect([...donde].filter(([, fs]) => fs.length > 1)).toEqual([])
})
test('toda animación que se usa existe', () => {
  const hay = new Set(css.flatMap(([, t]) => [...t.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]!))), falta: string[] = []
  for (const [f, t] of css) for (const m of t.matchAll(/animation(?:-name)?:\s*([a-z][\w-]*)/g)) if (!['none', 'inherit', 'linear'].includes(m[1]!) && !hay.has(m[1]!)) falta.push(`${f}: ${m[1]}`)
  expect(falta).toEqual([])
})
