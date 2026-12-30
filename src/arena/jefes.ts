import type { Expediente } from '../dominio/analisis.ts'
import { sumar } from '../dominio/fechas.ts'
import type { Semana } from './nucleo.ts'

/* Personal Boss: uno por mesociclo. No es otro atleta ni pide un entreno de más: su armadura son las semanas del bloque, y cada semana cumplida rompe una placa.
   Si una se queda entera, no se pierde: la siguiente buena semana, aunque sea del bloque siguiente, la rompe también. Las semanas de pausa se caen solas. */
export type Cuerpo = 'lastre' | 'cantera' | 'oxido' | 'pendulo' | 'escarcha' | 'yunque' | 'ceniza' | 'espejo'
export interface Tipo { id: Cuerpo; nombre: string; es: string; dice: string; cae: string; reliquia: string; color: string }
export const JEFES: Tipo[] = [
  { id: 'lastre', nombre: 'El Lastre', es: 'La inercia de quedarse quieto', dice: 'Bloques encadenados que pesan más cuanto menos te mueves.', cae: 'Ya no tira de ti. Empezar era lo más difícil.', reliquia: 'Eslabón partido', color: '#ff7a2a' },
  { id: 'cantera', nombre: 'La Cantera', es: 'La prisa por ver resultados', dice: 'Roca viva. No cede al golpe fuerte, cede al golpe repetido.', cae: 'La has partido a base de volver cada semana.', reliquia: 'Corazón de basalto', color: '#ffb046' },
  { id: 'oxido', nombre: 'Óxido', es: 'La dejadez de los detalles', dice: 'Engranajes que se agarrotan cuando dejas de apuntar y de cuidar la técnica.', cae: 'Vuelve a girar. Lo que se cuida, dura.', reliquia: 'Rueda maestra', color: '#ff5a1e' },
  { id: 'pendulo', nombre: 'El Péndulo', es: 'Los altibajos', dice: 'Va del todo al nada. Solo se detiene con un ritmo constante.', cae: 'Se ha parado en el centro. Ese es tu ritmo.', reliquia: 'Plomada quieta', color: '#ffd27a' },
  { id: 'escarcha', nombre: 'Escarcha', es: 'El estancamiento', dice: 'Lo congela todo cuando los números dejan de subir.', cae: 'Seguiste cuando no se notaba. Por eso se ha roto.', reliquia: 'Lágrima de hielo', color: '#8fd0ff' },
  { id: 'yunque', nombre: 'El Yunque', es: 'El exceso', dice: 'Aguanta cualquier golpe de más. Solo lo vence quien sabe parar.', cae: 'Descansaste cuando tocaba. Eso también es fuerza.', reliquia: 'Martillo en reposo', color: '#ff9a3c' },
  { id: 'ceniza', nombre: 'Ceniza', es: 'El cansancio que apaga las ganas', dice: 'Parece vencida y vuelve a arder al final de cada bloque.', cae: 'Queda la brasa buena: la que calienta y no quema.', reliquia: 'Brasa eterna', color: '#ff4a2a' },
  { id: 'espejo', nombre: 'El Espejo', es: 'Quien eras al empezar', dice: 'Se mueve como tú te movías. Lo conoces mejor que nadie.', cae: 'No era un enemigo. Era tu punto de partida.', reliquia: 'Primer reflejo', color: '#f5f3ee' },
]
export interface Placa { l: string; /** cuándo se rompió, si lo hizo */ f: string | null; /** la rompió otra semana posterior */ recuperada: boolean; neutra: boolean; estado: 'rota' | 'entera' | 'neutra' | 'ahora' | 'futura'; /** cuánto llevas de esta semana, de 0 a 1 */ v: number; descarga: boolean }
export interface Jefe { id: string; i: number; tipo: Tipo; inicio: string; fin: string; placas: Placa[]; rotas: number; de: number; /** 0 coraza, 1 grietas, 2 núcleo a la vista, 3 vencido */ fase: 0 | 1 | 2 | 3; vencido: string | null; actual: boolean; /** objetivos que ha autorizado su preparador en este bloque: abren el núcleo, nunca bloquean la victoria */ objetivos: { titulo: string; logrado: boolean }[]; nucleo: boolean }
export const FASES = ['Coraza cerrada', 'Coraza agrietada', 'Núcleo a la vista', 'Superado'] as const

export function jefes(x: Pick<Expediente, 'objetivos'>, sem: Semana[], ref: string): Jefe[] {
  // Con bloque, el mesociclo es el del plan. Sin él, cada cuatro semanas con plan
  const grupos: { inicio: string; n: number; s: Semana[]; bloque: boolean }[] = []
  for (const q of sem) {
    if (!q.plan) continue
    const g = grupos.at(-1)
    if (q.bloque) { if (g?.bloque && g.inicio === q.bloque) g.s.push(q); else grupos.push({ inicio: q.bloque, n: q.n, s: [q], bloque: true }) }
    else if (g && !g.bloque && g.s.length < 4) g.s.push(q); else if (!q.neutra || q.enCurso) grupos.push({ inicio: q.l, n: 4, s: [q], bloque: false })
  }
  const vivos = grupos.map((g, i) => { const corta = !g.bloque && i < grupos.length - 1 && g.s.length < 4; return { ...g, n: corta ? g.s.length : g.n } }).filter((g, i) => g.n > 1 || i === grupos.length - 1)
  const out = vivos.map((g, i): Jefe => {
    const fin = sumar(g.inicio, g.n * 7 - 1), actual = fin >= ref
    const placas = Array.from({ length: g.n }, (_, k): Placa => { const l = sumar(g.inicio, k * 7), q = g.s.find((z) => z.l === l); return !q ? { l, f: null, recuperada: false, neutra: l < ref, estado: l < ref ? 'neutra' : 'futura', v: 0, descarga: false } : { l, f: q.cumple ? q.f ?? q.l : null, recuperada: false, neutra: q.neutra && !q.enCurso, estado: q.cumple ? 'rota' : q.neutra ? 'neutra' : q.enCurso ? 'ahora' : 'entera', v: Math.min(1, q.tasa / 0.66), descarga: q.descarga } })
    const obs = x.objetivos.filter((o) => o.tipo !== 'peso' && o.estado !== 'cerrado').filter((o) => o.estado === 'logrado' ? (o.logrado ?? o.para ?? o.creado) >= g.inicio && (o.logrado ?? o.para ?? o.creado) <= fin : actual && (!o.para || o.para >= g.inicio))
    return { id: `jefe-${i + 1}`, i, tipo: JEFES[i % JEFES.length]!, inicio: g.inicio, fin, placas, rotas: 0, de: 0, fase: 0, vencido: null, actual, objetivos: obs.map((o) => ({ titulo: o.titulo, logrado: o.estado === 'logrado' })), nucleo: obs.some((o) => o.estado === 'logrado') }
  })
  // Una buena semana posterior rompe además la placa pendiente más antigua
  for (const q of sem) if (q.cumple) for (const j of out) { if (j.fin >= q.l) break; const p = j.placas.find((z) => z.estado === 'entera'); if (p) { p.estado = 'rota'; p.f = q.f ?? q.l; p.recuperada = true; break } }
  return out.filter((j) => j.actual || j.placas.some((p) => p.estado !== 'neutra')).map((j) => {
    const cuentan = j.placas.filter((p) => p.estado !== 'neutra'), rotas = cuentan.filter((p) => p.estado === 'rota').length, de = cuentan.length, ya = de > 0 && rotas === de
    return { ...j, rotas, de, fase: ya ? 3 : rotas * 3 >= de * 2 ? 2 : rotas * 3 >= de ? 1 : 0, vencido: ya ? cuentan.map((p) => p.f!).sort().at(-1)! : null }
  })
}
