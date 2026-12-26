import fs from 'node:fs'; import { DEMOS } from '../../../src/maniqui/ejercicios.ts'; import { resolver } from '../../../src/maniqui/esqueleto.ts'
const b = fs.readFileSync(new URL('./base/atleta15.bin', import.meta.url)), n = b.readUInt32LE(0), C = JSON.parse(b.subarray(4, 4 + n).toString()), H = Object.keys(C.juntas), o: any = { huesos: C.huesos, ids: [], q: [], p: [] }
for (const id of Object.keys(DEMOS)) for (const k of [0, .25, .5, .75, 1]) { const r = resolver(C, (DEMOS as any)[id].postura(k)); o.ids.push(id + ':' + k); o.q.push(C.huesos.map((h: string) => r.q[h].map((x: number) => +x.toFixed(5)))); o.p.push(C.huesos.map((h: string) => r.p[h].map((x: number) => +x.toFixed(4)))) }
fs.writeFileSync(process.argv[2], JSON.stringify(o)); console.log(o.ids.length)
