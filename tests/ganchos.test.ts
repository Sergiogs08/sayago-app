import { readdirSync, readFileSync } from 'node:fs'
import { Linter } from 'eslint'
import ganchos from 'eslint-plugin-react-hooks'
import { transform } from 'esbuild'
import { expect, test } from 'vitest'

/* Un gancho de React detrás de un «return» solo revienta cuando la condición cambia: por ejemplo, al aceptar el permiso la primera vez. TypeScript no lo ve */
test('ningún gancho de React depende de una condición', async () => {
  const l = new Linter(), mira = async (codigo: string, loader: 'ts' | 'tsx') => l.verify((await transform(codigo, { loader, jsx: 'preserve', target: 'esnext' })).code, [{ languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }, linterOptions: { reportUnusedDisableDirectives: 'off' }, plugins: { 'react-hooks': ganchos as never }, rules: { 'react-hooks/rules-of-hooks': 'error' } }]).map((m) => m.message)
  expect(await mira('function A({ a }: { a: number }) { if (a) return null; useState(0); return <p /> }', 'tsx')).toHaveLength(1)
  const fs = readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)); expect(fs.length).toBeGreaterThan(40); const mal: string[] = []
  for (const f of fs) for (const m of await mira(readFileSync('src/' + f, 'utf8'), f.endsWith('x') ? 'tsx' : 'ts')) mal.push(`${f}: ${m}`)
  expect(mal).toEqual([])
}, 60000)
