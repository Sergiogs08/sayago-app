/** Busca cuánto hay que alargar cada ejercicio para que el codo llegue al ángulo pedido en su extremo, y escribe la tabla de `src/maniqui/alcance.ts`.
    Uso: node --experimental-transform-types tools/maniqui/alcance.mts [escribe] */
import { readFileSync, writeFileSync } from 'node:fs'
import { ALCANCE } from '../../src/maniqui/alcance.ts'
import { DEMOS } from '../../src/maniqui/ejercicios.ts'
import { resolver } from '../../src/maniqui/esqueleto.ts'
import { VER } from '../../src/maniqui/indice.ts'
import { leerCuerpo } from '../../src/maniqui/motor.ts'
const b = readFileSync(new URL(`../../public/maniqui/atleta${VER}.bin`, import.meta.url)), c = leerCuerpo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)
type Modo = 'h' | 'x' | 'c' | 'k' | 'z'
/** ejercicios, cómo se alargan y qué ángulo de codo piden al empezar y al acabar (null: como estaba). 163 es el brazo estirado sin forzar la articulación */
const PIDE: [ids: string, modo: Modo, a: number | null, z: number | null, lado?: 'R' | 'pierna'][] = [
  // empujes: bloquean al final del empuje
  ['press-banca press-banca-pausa press-multipower press-inclinado-manc press-inclinado-multipower press-inclinado-barra press-declinado-barra press-cerrado press-cerrado-multipower press-plano-manc press-suelo press-frances extension-tumbado-manc', 'h', 163, null],
  ['press-militar press-hombro-manc press-arnold press-militar-multipower press-militar-sentado press-vikingo press-landmine press-polea press-pallof', 'h', null, 163],
  ['press-maquina press-inclinado-maquina press-declinado-maquina press-convergente press-convergente-una press-hombro-maquina press-hombro-discos press-hombro-discos-una press-plano-maquina fondos-maquina', 'k', null, 160],
  // tirones: salen con el brazo estirado
  ['jalon jalon-neutro jalon-supino jalon-una jalon-estrecho', 'h', 163, null], ['remo-barra remo-manc remo-polea remo-polea-una remo-polea-ancho remo-apoyado-manc remo-supino remo-multipower remo-mancuernas remo-landmine remo-gorila remo-foca', 'h', 160, null],
  ['jalon-maquina jalon-maquina-una jalon-frontal-discos remo-maquina remo-discos remo-discos-una remo-alto remo-bajo-discos remo-t-apoyado', 'k', 158, null],
  ['dominadas dominadas-asistidas dominadas-supinas dominadas-neutras', 'c', 163, null], ['colgado elevacion-piernas', 'c', 163, 163], ['face-pull', 'h', 155, null], ['remo-menton', 'h', 158, null], ['trx-remo trx-remo-una-mano trx-curl', 'h', 160, null], ['trx-triceps', 'h', 158, null],
  // tríceps y bíceps
  ['extension-polea triceps-cuerda triceps-una triceps-invertido triceps-cruzado extension-cabeza extension-manc-cabeza patada-triceps', 'h', null, 163],
  ['curl-barra curl-mancuernas curl-martillo curl-inclinado curl-bayesiano curl-polea curl-cuerda curl-ez curl-concentrado curl-arana curl-scott-ez curl-scott-manc curl-inverso curl-polea-alta', 'h', 158, null],
  // la carga cuelga de los brazos
  ['peso-muerto-parcial peso-muerto-mancuernas rumano rumano-mancuernas rumano-multipower rumano-una peso-muerto-hexagonal encogimientos encogimientos-barra encogimientos-multipower paseo-granjero paseo-maleta zancadas zancada-inversa zancada-lateral bulgara subida-cajon gemelo-una sentadilla-sumo-pesa swing pull-through', 'h', 163, 163], ['inclinacion-lateral', 'h', 163, 163, 'R'],
  ['peso-muerto peso-muerto-sumo', 'h', 163, 163], ['remo-pendlay', 'h', 160, null], ['subida-lateral', 'h', 146, null],
  // brazo casi recto: el codo queda suelto
  ['elevacion-frontal elevacion-frontal-polea elevacion-y pullover-polea serrato-polea rueda-abdominal', 'h', 155, 155], ['elevacion-lateral lateral-polea pajaros-manc pajaros-apoyado pajaros-polea', 'x', 152, 152], ['elevacion-lateral-sentado', 'x', 152, null], ['aperturas-manc aperturas-inclinadas aperturas-polea cruce-polea cruce-polea-alta cruce-polea-baja', 'x', 148, 148],
  // en plancha las piernas van rectas todo el rato: el cuerpo gira sobre la puntera
  ['plancha flexiones flexiones-diamante flexiones-declinadas', 'z', 166, 166, 'pierna'],
  ['lenador', 'h', null, 158], ['bicho-muerto', 'h', 150, 150], ['hueco', 'h', 160, 160], ['sentadilla-libre', 'h', 155, 155],
]
const ang = (id: string, k: number, l: string) => { const p = resolver(c, DEMOS[id]!.postura(k)).p, [q, h, t] = l === 'pierna' ? ['pie1.L', 'mus1.L', 'pie.L'] : ['ant1.' + l, 'bra1.' + l, 'mano.' + l], o = p[q!]!, u = p[h!]!.map((v, i) => v - o[i]!), w = p[t!]!.map((v, i) => v - o[i]!); return Math.acos(u.reduce((s, v, i) => s + v * w[i]!, 0) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI }
for (const id in ALCANCE) delete ALCANCE[id]
const r2 = (v: number) => Math.round(v * 100) / 100
for (const [ids, modo, a, z, l = 'L'] of PIDE) for (const id of ids.split(' ')) {
  if (!DEMOS[id]) { console.log('no existe', id); continue }
  const v: [number, number] = modo === 'k' ? [0, 1] : [0, 0], pon = () => { ALCANCE[id] = { ...ALCANCE[id], ...(modo === 'x' ? { h: v, x: true } : { [modo]: v }) } }; pon()
  const antes = [0, 1].map((k) => ang(id, k, l))
  for (const [e, meta] of [[0, a], [1, z]] as const) { if (meta === null) continue
    // se avanza a pasos cortos hasta cruzar el ángulo: el primero que lo cumple, no uno del otro lado
    const s = modo === 'k' ? (e ? 1 : -1) : modo === 'c' ? -1 : 1, v0 = v[e]; let f = ang(id, e, l), mejor = f, dm = 0
    if (f >= meta) { for (let d = 0.02; d < 0.8 && f > meta; d += 0.02) { v[e] = v0 - s * d; f = ang(id, e, l) } }
    else for (let d = 0.02; d <= 2.4; d += 0.02) { v[e] = v0 + s * d; f = ang(id, e, l); if (f > mejor) { mejor = f; dm = d } if (f >= meta) break; if (f < mejor - 6) break }
    if (f < meta - 1) v[e] = v0 + s * dm; v[e] = r2(v[e]); console.log(id.padEnd(28), modo, e, Math.round(antes[e]!), '→', Math.round(ang(id, e, l)), v[e], f < meta - 1 ? '  NO LLEGA' : '')
  }
}
// con los discos en el suelo la barra no baja: sube el cuerpo lo que se alargan los brazos
for (const id of ['peso-muerto', 'peso-muerto-sumo', 'remo-pendlay']) { const a = ALCANCE[id]!, h = a.h!; ALCANCE[id] = {}; const y = (): number => resolver(c, DEMOS[id]!.postura(0)).manos[0].p[1], y0 = y(); a.c = [0, 0]; ALCANCE[id] = a
  for (let i = 0; i < 40; i++) { a.c[0] = r2(a.c[0] + (y0 - y()) * 0.7); const g = ang(id, 0, 'L'), meta = id === 'remo-pendlay' ? 160 : 163; h[0] = r2(h[0] + (meta - g) * 0.006) } if (id === 'remo-pendlay') a.c[1] = a.c[0] /* el tronco no cabecea al tirar */; console.log(id, 'suelo', a, Math.round(ang(id, 0, 'L')), r2(y() - y0)) }
if (process.argv[2] === 'escribe') { const f = new URL('../../src/maniqui/alcance.ts', import.meta.url), t = readFileSync(f, 'utf8'), filas = Object.entries(ALCANCE).sort(([p], [q]) => p.localeCompare(q)).map(([id, q]) => `  '${id}': { ${[q.h && `h: [${q.h.join(', ')}]`, q.x && 'x: true', q.c && `c: [${q.c.join(', ')}]`, q.z && `z: [${q.z.join(', ')}]`, q.k && `k: [${q.k.join(', ')}]`].filter(Boolean).join(', ')} },`); writeFileSync(f, t.replace(/(ALCANCE: Record<string, Alcance> = \{)[^]*?\}\nconst lejos/, `$1\n${filas.join('\n')}\n}\nconst lejos`)) }
