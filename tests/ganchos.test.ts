import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

/* Un gancho de React detrás de un «return» solo revienta cuando la condición cambia: por ejemplo, al aceptar el permiso la primera vez. TypeScript no lo ve */
const mira = (ruta: string) => { const r = spawnSync('npx', ['oxlint', '-A', 'all', '--react-plugin', '-D', 'react/rules-of-hooks', ruta], { encoding: 'utf8' }); return { mal: r.status !== 0, sale: r.stdout + r.stderr } }
test('ningún gancho de React depende de una condición', () => {
  const d = mkdtempSync(join(tmpdir(), 'ganchos-'))
  try { writeFileSync(join(d, 'a.tsx'), "import { useState } from 'react'\nexport function A({ a }: { a: number }) { if (a) return null; const [q] = useState(0); return <p>{q}</p> }\n"); const m = mira(d); expect(m.sale).toContain('rules-of-hooks'); expect(m.mal).toBe(true) } finally { rmSync(d, { recursive: true }) }
  const s = mira('src'); expect(s.mal, s.sale).toBe(false)
}, 60000)
