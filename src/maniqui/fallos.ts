import type { Demo } from './material.ts'
import type { Base, Mano, Pie, Postura, Reposo, Resuelto } from './esqueleto.ts'
import { entre, euler, gira, mas, menos, type V } from './mates.ts'

/** El fallo más corriente de cada ejercicio, hecho por la figura: la misma postura con la articulación que se equivoca fuera de sitio. Solo están los que se ven; los que dependen de colocar el banco o de elegir la carga siguen siendo texto. */
interface Familia {
  /** `u` va de estirado a contraído y `a` es cuánto se equivoca, ya con la entrada */
  hace: (p: Postura, u: number, a: number, c: Reposo) => Postura
  /** cuánto, de serie */ a: number
  /** dónde se ve */ hueso: string
  /** grados desde los que mejor se ve: 90 es de lado, 0 de frente */ giro: number
  /** lo que hay que hacer en su lugar */ bien: string
  /** otro recorrido: de dónde a dónde llega */ tramo?: [number, number]
  /** cuántas veces más deprisa baja */ prisa?: number
  /** radio de la zona marcada, en decímetros */ r?: number
}
const s = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }, medio = (u: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, u)))
/** Suma al tronco: cadera en decímetros, pelvis, columna y cuello en grados */
const tr = (p: Postura, q: { cad?: V; rot?: V; esp?: V; cuello?: number }): Postura => { const t = p.tronco, v = (a?: V, b?: V): V => mas(a ?? [0, 0, 0], b ?? [0, 0, 0]); return { ...p, tronco: { cadera: v(t.cadera, q.cad), rot: v(t.rot, q.rot), esp: v(t.esp, q.esp), cuello: (t.cuello ?? 0) + (q.cuello ?? 0) } } }
const ho = (p: Postura, sube: number, ade = 0): Postura => ({ ...p, hombro: [(p.hombro?.[0] ?? 0) + sube, (p.hombro?.[1] ?? 0) + ade] })
/** Cambia las manos; `h` es el hombro de esa mano y `l` su lado: 1 el izquierdo */
const ma = (p: Postura, f: (m: Mano, h: V, l: 1 | -1, b: Base) => Mano, solo = false): Postura => ({ ...p, manos: (b) => { const m = p.manos(b); return Array.isArray(m) ? [f(m[0], b.S, 1, b), solo ? m[1] : f(m[1], b.D, -1, b)] : f(m, b.S, 1, b) } })
const pi = (p: Postura, f: (z: Pie, l: 1 | -1) => Pie, solo = false): Postura => ({ ...p, pies: (b) => { const z = typeof p.pies === 'function' ? p.pies(b) : p.pies; return Array.isArray(z) ? [f(z[0], 1), solo ? z[1] : f(z[1], -1)] : f(z, 1) } })
const dobla = (p: Postura, a: number) => ma(p, (m, h, l) => ({ ...m, p: entre(m.p, h, a), polo: mas(m.polo, [0.5 * l, 0, 0]) }))

const F = {
  balanceo: { a: 17, hueso: 'esp1+esp2', giro: 90, bien: 'Glúteo apretado y tronco quieto. Si te mueves, sobra peso.', hace: (p, u, a) => { const x = (0.45 - 1.45 * s(u)) * a; return tr(p, { rot: [x, 0, 0], esp: [x * 0.45, 0, 0], cad: [0, 0, -x * 0.05] }) } },
  atras: { a: 24, hueso: 'esp2', giro: 90, bien: 'Deja el tronco donde está y lleva los codos.', hace: (p, u, a) => tr(p, { rot: [-a * s(u), 0, 0], esp: [-a * 0.35 * s(u), 0, 0] }) },
  levanta: { a: 25, hueso: 'esp1+esp2', giro: 90, bien: 'Bloquea el tronco: solo se mueven los brazos.', hace: (p, u, a) => tr(p, { rot: [-a * s(u), 0, 0], esp: [-a * 0.2 * s(u), 0, 0] }) },
  redonda: { a: 46, hueso: 'esp1+esp2', giro: 90, bien: 'Pecho fuera y espalda larga. Baja solo hasta donde la mantienes.', hace: (p, u, a) => { const x = a * (0.25 + 0.75 * s(1 - u)); return tr(p, { rot: [-x * 0.36, 0, 0], esp: [x, 0, 0], cuello: x * 0.35 }) } },
  arquea: { a: 26, hueso: 'esp1+esp2', giro: 90, bien: 'Costillas abajo y abdomen duro hasta el final.', hace: (p, u, a) => { const x = a * (0.2 + 0.8 * s(u)); return tr(p, { rot: [x * 0.4, 0, 0], esp: [-x * 1.25, 0, 0] }) } },
  arqueaAbajo: { a: 26, hueso: 'esp1+esp2', giro: 90, bien: 'Lumbar pegada y abdomen duro, sobre todo cuando más cuesta.', hace: (p, u, a) => { const x = a * (0.2 + 0.8 * s(1 - u)); return tr(p, { rot: [x * 0.4, 0, 0], esp: [-x * 1.25, 0, 0] }) } },
  encoge: { a: 30, hueso: 'cuello+bra1.L', giro: 20, bien: 'Hombros lejos de las orejas en todo el recorrido.', hace: (p, u, a) => ho(p, a * (0.35 + 0.65 * s(u))) },
  adelanta: { a: 30, hueso: 'bra1.L', giro: 60, bien: 'Escápulas juntas y abajo, sin soltarlas al final.', hace: (p, u, a) => ho(p, a * 0.25, a * (0.3 + 0.7 * s(u))) },
  circulos: { a: 26, hueso: 'cuello+bra1.L', giro: 90, bien: 'Sube recto y baja recto.', hace: (p, u, a) => ho(p, 0, a * Math.sin(2 * Math.PI * u)) },
  valgo: { a: 0.95, hueso: 'pie1.L', giro: 0, bien: 'Rodilla en línea con la punta del pie.', hace: (p, u, a) => pi(p, (z, l) => ({ ...z, polo: mas(z.polo ?? [0.2 * l, 0.15, 1], [-a * l * s(1 - u), 0, 0]) }), true) },
  talones: { a: 26, hueso: 'pie.L', giro: 90, bien: 'Todo el pie en el suelo. Baja solo hasta donde el talón aguante.', hace: (p, u, a, c) => { const g = a * s(1 - u); if (g < 0.4) return p; return pi(p, (z, l) => { const q = l > 0 ? '.L' : '.R', o = menos(c.juntas['dedos' + q]!, c.juntas['pie' + q]!); return z.delante ? z : { ...z, delante: true, punta: (z.punta ?? 0) + g, p: mas(z.p, gira(euler(0, z.giro ?? 8), [o[0], 0, o[2]])) } }) } },
  hundeCadera: { a: 1.5, hueso: 'esp1+esp2', giro: 90, bien: 'Glúteo y abdomen apretados: una línea de la cabeza a los talones.', hace: (p, _, a) => tr(p, { cad: [0, -a, 0], rot: [-a * 9, 0, 0], esp: [-a * 9, 0, 0] }) },
  hundeCaderaBoca: { a: 1.5, hueso: 'pelvis', giro: 90, bien: 'Cadera alta y glúteo apretado de principio a fin.', hace: (p, _, a) => tr(p, { cad: [0, -a, -a * 0.3], rot: [a * 7, 0, 0], esp: [a * 9, 0, 0] }) },
  hundeLado: { a: 1.4, r: 2.4, hueso: 'pelvis', giro: 0, bien: 'Empuja la cadera al techo.', hace: (p, _, a) => tr(p, { cad: [0, -a, 0], rot: [0, 0, -a * 5], esp: [0, a * 12, 0] }) },
  subeCadera: { a: 2.2, hueso: 'pelvis', giro: 90, bien: 'Cadera a la altura de los hombros.', hace: (p, _, a) => tr(p, { cad: [0, a, a * 0.3], rot: [a * 13, 0, 0], esp: [-a * 1, 0, 0] }) },
  caderaAntes: { a: 1, hueso: 'pelvis', giro: 90, bien: 'Cadera y pecho suben a la vez. Empuja el suelo.', hace: (p, u, a) => { const x = a * medio(u ** 0.8); return tr(p, { cad: [0, 1.7 * x, -0.5 * x], rot: [27 * x, 0, 0], cuello: -8 * x }) } },
  despega: { a: 24, hueso: 'pelvis', giro: 90, bien: 'Cadera pegada al asiento. Corta la bajada antes de que se levante.', hace: (p, u, a) => { const x = a * s(1 - u); return tr(p, { cad: [0, x * 0.022, x * 0.03], rot: [-x, 0, 0], esp: [x * 1.3, 0, 0] }) } },
  abre: { a: 1, hueso: 'ant1.L', giro: 160, bien: 'Codos estrechos, mirando siempre al mismo sitio.', hace: (p, _, a) => ma(p, (m, __, l) => ({ ...m, polo: mas(m.polo, [2.6 * a * l, 0.9 * a, 0]) })) },
  codoDelante: { a: 1, hueso: 'ant1.L', giro: 90, bien: 'Codo clavado al costado. Solo se dobla.', hace: (p, u, a) => ma(p, (m, _, l) => ({ ...m, p: mas(m.p, [0, 1.25 * a * s(u), 1.7 * a * s(u)]), polo: mas(m.polo, [0.2 * l, -1.4 * a * s(u), 0.6 * a * s(u)]) })) },
  codoBaja: { a: 1, hueso: 'ant1.L', giro: 60, bien: 'Codos altos y quietos: que solo se mueva el antebrazo.', hace: (p, u, a) => ma(p, (m) => ({ ...m, p: mas(m.p, [0, -1.7 * a * s(u), 0]), polo: mas(m.polo, [0, -1.5 * a, 0]) })) },
  codoSepara: { a: 1, hueso: 'ant1.L', giro: 20, bien: 'Codo pegado al cuerpo. Una toalla en la axila ayuda.', hace: (p, _, a) => ma(p, (m, __, l) => ({ ...m, p: mas(m.p, [0.9 * a * l, 1.0 * a, 0]), polo: mas(m.polo, [2.4 * a * l, 0.4 * a, 0.6 * a]) }), true) },
  dobla: { a: 0.34, hueso: 'ant1.L', giro: 25, bien: 'Codos casi rectos y fijos: el arco lo hace el hombro.', hace: (p, _, a) => dobla(p, a) },
  tira: { a: 0.17, hueso: 'ant1.L', giro: 60, bien: 'Brazos rectos como cuerdas. Tira el cuerpo, no los brazos.', hace: (p, _, a) => dobla(p, a) },
  alPecho: { a: 1, hueso: 'ant1.L', giro: 90, bien: 'Codo hacia la cadera, no hacia el pecho.', hace: (p, u, a) => ma(p, (m, h) => ({ ...m, p: mas(m.p, [0.4 * a * s(u), 0.5 * a * s(u), Math.max(0, h[2] + 0.5 - m.p[2]) * a * s(u)]) }), true) },
  separa: { a: 1.7, hueso: 'mano.L', giro: 90, bien: 'La carga, pegada al pecho.', hace: (p, _, a) => ma(p, (m) => ({ ...m, p: mas(m.p, [0, -0.3 * a, a]) })) },
  desigual: { a: 0.45, hueso: 'mano.R', giro: 15, bien: 'Los dos brazos llegan a la vez. Manda el más flojo.', hace: (p, u, a) => ({ ...p, manos: (b) => { const m = p.manos(b), [x, y] = Array.isArray(m) ? m : [m, { p: [-m.p[0], m.p[1], m.p[2]], eje: [-m.eje[0], m.eje[1], m.eje[2]], polo: [-m.polo[0], m.polo[1], m.polo[2]] } as Mano]; return [x, { ...y, p: entre(y.p, b.D, a * s(u)) }] } }) },
  gira: { a: 40, r: 2.6, hueso: 'esp2+bra1.L', giro: 20, bien: 'Pecho al frente. El tronco no ayuda.', hace: (p, u, a) => tr(p, { esp: [0, 0, a * s(u)], rot: [0, a * 0.3 * s(u), 0] }) },
  giraCadera: { a: 24, hueso: 'pelvis', giro: 150, bien: 'Las dos caderas miran al suelo.', hace: (p, u, a) => tr(p, { rot: [0, 0, a * s(u)], esp: [0, -a * 0.5 * s(u), 0] }) },
  ladea: { a: 17, r: 2.6, hueso: 'esp1+esp2', giro: 0, bien: 'Cuerpo recto. Si se inclina, baja el peso.', hace: (p, u, a) => tr(p, { rot: [0, 0, a * 0.55 * (0.3 + 0.7 * s(u))], esp: [0, a * 0.8 * (0.3 + 0.7 * s(u)), 0] }) },
  vuelca: { a: 17, hueso: 'esp2', giro: 90, bien: 'Pecho alto y mirada al frente.', hace: (p, u, a) => tr(p, { rot: [a * (0.5 + 0.5 * s(u)), 0, 0], esp: [a * 0.7, 0, 0], cuello: a * 0.4 }) },
  vuelcaAbajo: { a: 20, hueso: 'esp2', giro: 90, bien: 'Codos altos y pecho arriba, sobre todo abajo.', hace: (p, u, a) => { const x = a * (0.15 + 0.85 * s(1 - u)); return ma(tr(p, { rot: [x * 0.5, 0, 0], esp: [x, 0, 0] }), (m) => ({ ...m, polo: mas(m.polo, [0, -a * 0.05, 0]) })) } },
  doblaCadera: { a: 34, hueso: 'pelvis', giro: 90, bien: 'Una sola línea de la rodilla al hombro.', hace: (p, u, a) => { const x = a * (0.35 + 0.65 * s(1 - u)); return tr(p, { rot: [x, 0, 0], cad: [0, 0, -x * 0.03] }) } },
  caderaAyuda: { a: 1, hueso: 'pelvis', giro: 90, bien: 'Cadera quieta: enrolla la columna, vértebra a vértebra.', hace: (p, u, a) => tr(p, { rot: [38 * a * s(u), 0, 0], esp: [-48 * a * s(u), 0, 0], cad: [0, 0, -0.8 * a * s(u)] }) },
  columpio: { a: 1, hueso: 'pie.L', giro: 90, bien: 'Para abajo del todo. Sin impulso.', hace: (p, u, a) => { const x = Math.cos(Math.PI * u) * a; return pi(tr(p, { cad: [0, 0.1 * a, -0.9 * x], rot: [9 * x, 0, 0] }), (z) => ({ ...z, p: mas(z.p, [0, 0.3 * a, -2.1 * x]) })) } },
  cuello: { a: 34, hueso: 'cuello', giro: 90, bien: 'Barbilla lejos del pecho. Las manos solo acompañan.', hace: (p, u, a) => tr(p, { cuello: a * (0.4 + 0.6 * s(u)) }) },
  sentadillaDe: { a: 1, hueso: 'pie1.L', giro: 90, bien: 'Cadera atrás y rodillas casi quietas.', hace: (p, u, a) => { const x = a * s(1 - u); return tr(p, { cad: [0, -2.2 * x, 1.0 * x], rot: [-26 * x, 0, 0] }) } },
  // Los que fallan en el recorrido o en la velocidad: la postura es buena, pero no llega o cae
  medioArriba: { a: 1, hueso: 'ant1.L', giro: 60, tramo: [0.45, 1], bien: 'Estira del todo abajo: esa parte también cuenta.', hace: (p) => p },
  medio: { a: 1, hueso: 'pie1.L', giro: 90, tramo: [0.3, 0.72], bien: 'Recorrido entero, aunque sea con menos peso.', hace: (p) => p },
  corto: { a: 1, hueso: 'pie1.L', giro: 90, tramo: [0.5, 1], bien: 'Baja hasta el final. Quita peso si hace falta.', hace: (p) => p },
  largo: { a: 1, hueso: 'bra1.L', giro: 60, tramo: [-0.24, 1], bien: 'Para donde el hombro aún está cómodo.', hace: (p) => p },
  suelta: { a: 1, hueso: 'mano.L', giro: 60, prisa: 3.4, bien: 'Dos segundos para volver. Frena tú, no el tope.', hace: (p) => p },
} satisfies Record<string, Familia>
type Clase = keyof typeof F
/** Punto del cuerpo que falla; con dos huesos, el medio */
export const sitio = (r: Resuelto, f: Familia, otro = false): V => { const [a, b] = f.hueso.split('+').map((h) => r.p[otro ? h.replace(/[LR]$/, (l) => l === 'L' ? 'R' : 'L') : h]!); return b ? entre(a!, b, 0.5) : a! }

const de = (c: Clase, ids: string, mas_: Partial<Familia> = {}): [string, Familia][] => ids.split(' ').map((id) => [id, { ...F[c], ...mas_ }])
export const FALLOS: Record<string, Familia> = Object.fromEntries([
  ...de('balanceo', 'curl-barra curl-martillo curl-mancuernas curl-polea curl-cuerda elevacion-frontal elevacion-frontal-polea face-pull'),
  ...de('atras', 'jalon jalon-neutro jalon-maquina jalon-estrecho remo-polea-ancho'),
  ...de('levanta', 'remo-barra remo-maquina remo-discos remo-t pajaros-manc remo-apoyado-manc remo-pendlay remo-mancuernas remo-landmine'),
  ...de('redonda', 'rumano rumano-mancuernas peso-muerto-parcial peso-muerto-mancuernas'),
  ...de('arquea', 'press-militar curl-femoral-tumbado hip-thrust hip-thrust-maquina hip-thrust-multipower patada-gluteo-polea patada-gluteo-maquina press-hombro-maquina press-militar-sentado press-landmine extension-inversa puente-gluteo patada-cuadrupedia'),
  ...de('arqueaAbajo', 'pullover-maquina pullover-manc trx-pica bicho-muerto hueco elevacion-piernas-tumbado'),
  ...de('encoge', 'remo-polea elevacion-lateral elevacion-lateral-maquina press-declinado-maquina remo-alto cruce-polea-baja elevacion-lateral-sentado elevacion-y remo-bajo-discos fondos-maquina'),
  ...de('adelanta', 'press-banca press-maquina contractora press-plano-manc press-plano-maquina press-convergente-una remo-supino'),
  ...de('circulos', 'encogimientos encogimientos-barra'),
  ...de('valgo', 'trx-pistol prensa-una prensa-horizontal-una sentadilla-sumo-pesa'),
  ...de('talones', 'sentadilla-multipower sentadilla-libre zancadas zancada-lateral'),
  ...de('hundeCadera', 'flexiones plancha flexiones-inclinadas flexiones-declinadas rueda-abdominal'),
  ...de('hundeCaderaBoca', 'trx-remo trx-femoral remo-invertido'),
  ...de('hundeLado', 'plancha-lateral'), ...de('subeCadera', 'trx-escalador curl-femoral-tumbado-una'),
  ...de('caderaAntes', 'sentadilla peso-muerto-sumo'), ...de('despega', 'hack prensa prensa-alta sentadilla-v'),
  ...de('abre', 'extension-polea trx-triceps triceps-cuerda press-frances flexiones-diamante triceps-invertido extension-manc-cabeza press-hombro-manc'),
  ...de('codoDelante', 'curl-inclinado curl-ez curl-bayesiano'), ...de('codoBaja', 'trx-curl curl-polea-alta'), ...de('codoSepara', 'rotacion-externa'),
  ...de('dobla', 'cruce-polea pullover-polea serrato-polea pajaros-polea aperturas-inclinadas cruce-polea-alta lenador'),
  ...de('tira', 'peso-muerto peso-muerto-hexagonal pull-through encogimientos-multipower encogimientos-maquina'),
  ...de('alPecho', 'remo-manc'), ...de('separa', 'sentadilla-goblet'), ...de('desigual', 'press-convergente'),
  ...de('gira', 'trx-remo-una-mano jalon-una triceps-una press-pallof rotacion-interna remo-discos-una remo-gorila'),
  ...de('giraCadera', 'rumano-una perro-pajaro puente-una'),
  ...de('ladea', 'lateral-polea abduccion-polea aduccion-polea paseo-maleta abduccion-pie-maquina jalon-maquina-una press-hombro-discos-una'),
  ...de('vuelca', 'paseo-granjero press-polea curl-femoral-sentado-una'), ...de('vuelcaAbajo', 'sentadilla-frontal sentadilla-landmine'),
  ...de('doblaCadera', 'curl-nordico sissy ghr tibial-pared'), ...de('caderaAyuda', 'crunch-polea'), ...de('columpio', 'elevacion-piernas dominadas-neutras'),
  ...de('cuello', 'crunch-suelo bicicleta'), ...de('sentadillaDe', 'rumano-multipower'),
  ...de('medioArriba', 'dominadas dominadas-supinas extension-cabeza curl-predicador'), ...de('medio', 'gemelo-sentado gemelo-una', { hueso: 'pie.L' }), ...de('corto', 'pendulo curl-femoral-sentado'),
  ...de('largo', 'fondos aperturas-manc aperturas-polea fondos-banco'),
  ...de('arquea', 'hip-thrust hip-thrust-maquina hip-thrust-multipower puente-gluteo', { a: 13 }),
  ...de('encoge', 'remo-polea remo-alto elevacion-lateral-maquina remo-bajo-discos', { giro: 155 }), ...de('dobla', 'pullover-polea', { giro: 150 }), ...de('gira', 'jalon-una triceps-una trx-remo-una-mano remo-discos-una', { giro: 155 }), ...de('valgo', 'trx-pistol prensa-horizontal-una', { giro: 28, a: 0.7 }),
  ...de('arquea', 'press-vikingo extension-cadera-maquina'), ...de('despega', 'prensa-vertical', { bien: 'Zona lumbar pegada. Corta la bajada antes de que la cadera se despegue.' }), ...de('levanta', 'remo-t-apoyado', { bien: 'Pecho pegado al apoyo: solo se mueven los brazos.' }), ...de('levanta', 'remo-foca', { a: 14, bien: 'Pecho pegado al banco. Tiran los codos.' }), ...de('abre', 'triceps-alto-maquina'),
  ...de('suelta', 'fondos-asistidos', { hueso: 'pelvis', bien: 'Frena la bajada: la plataforma ayuda, no rebota.' }), ...de('suelta', 'sissy-banco', { hueso: 'pie1.L', bien: 'Tres segundos para bajar. Frena tú, no el tope.' }),
  ...de('suelta', 'extension-cuad', { hueso: 'pie.L' }), ...de('suelta', 'curl-scott-ez'), ...de('suelta', 'abduccion gemelo-pie gemelo-multipower aduccion-pie-maquina', { hueso: 'pie.L', bien: 'Frena dos segundos y para antes de volver a empujar.' }), ...de('suelta', 'press-declinado-barra press-suelo', { bien: 'Baja en dos segundos y toca suave.' }),
])

/** La demostración con el fallo dentro. `w` va de 0 (bien hecho) a 1; a medio camino, la figura se va descolocando a la vista */
export function conFallo(d: Demo, f: Familia, w: number, c: Reposo): Demo {
  if (w <= 0) return d
  const k2 = (k: number) => { if (!f.tramo) return k; const u = d.baja ? 1 - k : k, x = f.tramo[0] + (f.tramo[1] - f.tramo[0]) * u, y = u + (x - u) * w; return d.baja ? 1 - y : y }
  return { ...d, postura: (k) => { const q = k2(k); return f.hace(d.postura(q), d.baja ? 1 - q : q, f.a * w, c) }, cosas: d.cosas && ((r, k, cambia) => d.cosas!(r, k2(k), cambia)) }
}
