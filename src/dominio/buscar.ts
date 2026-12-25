import { MUSCULOS, type Ejercicio } from './tipos.ts'

/** Sin tildes ni mayúsculas */
export const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Cómo se llama cada cosa en el gimnasio. Si el nombre, el material o el identificador casan, también se encuentra por estas palabras. */
const JERGA: [RegExp, string][] = [
  [/\bpress banca|^press plano/, 'bench press pecho plano'], [/press militar/, 'overhead press ohp hombro'], [/peso muerto/, 'deadlift dl'], [/peso muerto rumano/, 'rdl romanian'], [/sentadilla/, 'squat'], [/sentadilla frontal/, 'front squat'], [/con mancuerna al pecho/, 'goblet copa'], [/bulgara/, 'split squat bulgarian sentadilla'],
  [/zancada/, 'lunge estocada desplante'], [/subida/, 'step up escalon cajon'], [/hip thrust/, 'empuje de cadera puente gluteo'], [/puente de gluteo/, 'glute bridge'], [/curl femoral/, 'leg curl isquios isquiotibiales'], [/curl nordico/, 'nordic'], [/extension de cuadriceps/, 'leg extension'], [/^prensa/, 'leg press'], [/hack/, 'hack squat'], [/pendulo/, 'pendulum'], [/sentadilla en v\b/, 'v-squat'], [/cinturon/, 'belt squat'],
  [/dominadas/, 'pull up pull-up pullup'], [/agarre supino/, 'chin up inverso'], [/jalon/, 'lat pulldown pull down'], [/^remo/, 'row'], [/remo en polea baja/, 'gironda seated row'], [/remo en t\b/, 't-bar t bar'], [/remo al menton/, 'upright row'], [/face pull/, 'tiron a la cara'], [/encogimientos/, 'shrug trapecio'],
  [/pec deck/, 'contractora mariposa butterfly fly'], [/aperturas|cruce/, 'fly flyes crossover'], [/pajaros/, 'reverse fly deltoides posterior vuelos'], [/elevacion lateral/, 'lateral raise vuelos laterales'], [/elevacion frontal/, 'front raise'], [/flexiones/, 'push up push-up lagartijas'], [/^fondos/, 'dips'],
  [/press frances/, 'skull crusher rompecraneos'], [/patada de triceps/, 'kickback'], [/extension de triceps/, 'pushdown pressdown'], [/overhead|sobre la cabeza/, 'tras nuca katana'], [/curl (?!femoral|nordico|de muneca)/, 'biceps curl'], [/predicador|scott/, 'preacher scott predicador banco scott'], [/arana/, 'spider'], [/martillo/, 'hammer curl'], [/barra z/, 'ez'],
  [/gemelo/, 'calf raise pantorrilla'], [/burro/, 'donkey'], [/^abductores|^abduccion/, 'abduccion abductor hip abduction'], [/^aductores|^aduccion/, 'aduccion aductor hip adduction'], [/patada de gluteo/, 'glute kickback'], [/hiperextension/, 'back extension lumbar banco romano 45'], [/buenos dias/, 'good morning'], [/crunch/, 'abdominales encogimiento abs'], [/plancha/, 'plank'], [/lenador/, 'woodchopper'], [/giro ruso/, 'russian twist'], [/rueda/, 'ab wheel rollout'], [/granjero|maleta/, 'farmer carry'], [/bicho muerto/, 'dead bug'], [/perro pajaro/, 'bird dog'], [/hueco/, 'hollow'],
  [/balanceo/, 'swing kettlebell'], [/pesa rusa/, 'kettlebell kb'], [/barra en la esquina/, 'landmine punta t'], [/barra hexagonal/, 'trap bar'], [/desde soportes/, 'rack pull parcial'], [/multipower/, 'smith sm mp'], [/polea/, 'cable'], [/mancuerna/, 'dumbbell db'], [/a una (mano|pierna)/, 'unilateral'], [/en maquina de discos|convergente/, 'hammer palanca plate loaded'], [/en pared|isometrica/, 'wall sit'], [/colgado de la barra/, 'dead hang'], [/superman/, 'hiperextension suelo'],
]
const texto = new WeakMap<Ejercicio, { n: string; t: string }>()
function de(e: Ejercicio) {
  let x = texto.get(e); if (x) return x
  const n = llano(e.nombre), m = [...e.primarios, ...e.secundarios.slice(0, 1)].map((q) => `${MUSCULOS[q].nombre} ${MUSCULOS[q].region}`).join(' ')
  x = { n, t: `${n} ${e.equipo === 'máquina' ? 'maquina' : llano(e.equipo)} ${llano(m)} ${JERGA.filter(([r]) => r.test(n)).map(([, p]) => p).join(' ')}` }; texto.set(e, x); return x
}
const VACIAS = new Set(['de', 'con', 'en', 'a', 'al', 'el', 'la', 'del', 'para', 'por', 'y'])
/** Todas las palabras tienen que empezar alguna palabra del ejercicio. Primero lo que casa con el nombre, y antes lo corto. Sin texto, los devuelve tal cual. */
export function buscarEjercicios<E extends Ejercicio>(q: string, es: Iterable<E>): E[] {
  const ps = llano(q).split(/[^a-z0-9ñ-]+/).filter(Boolean), k = ps.filter((p) => !VACIAS.has(p)), w = k.length ? k : ps; if (!w.length) return [...es]
  const u = ps.join(' '), casa = (t: string, p: string) => { const r = p.length > 4 ? p.replace(/(?<=[aeiou])s$|(?<=[^aeiou])es$/, '') : p; for (let i = t.indexOf(r); i >= 0; i = t.indexOf(r, i + 1)) if (!i || !/[a-z0-9]/.test(t[i - 1]!)) return true; return false }
  const s: { e: E; k: number }[] = []
  for (const e of es) { const { n, t } = de(e); if (!w.every((p) => casa(t, p))) continue; const en = w.filter((p) => casa(n, p)).length; s.push({ e, k: (n === u ? -900 : n.startsWith(u) ? -400 : 0) - en * 200 + n.length }) }
  return s.sort((a, b) => a.k - b.k || a.e.nombre.localeCompare(b.e.nombre)).map((x) => x.e)
}
/** Cuánto se parece `b` a `a` como sustituto: manda el músculo principal, luego los demás y, a igualdad, el mismo tipo de movimiento por su nombre */
export function equivalencia(a: Ejercicio, b: Ejercicio): number {
  const p = b.primarios.filter((m) => a.primarios.includes(m)).length, s = b.secundarios.filter((m) => a.secundarios.includes(m)).length, primero = a.primarios[0] === b.primarios[0]
  return (primero ? 100 : 0) + (p * 60) / Math.max(a.primarios.length, b.primarios.length) + (s * 12) / Math.max(1, a.secundarios.length, b.secundarios.length) + (p && de(a).n.split(' ')[0] === de(b).n.split(' ')[0] ? 25 : 0)
}
