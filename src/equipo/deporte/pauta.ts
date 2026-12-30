import { pautaDe, ponerPauta, semanasDe } from '../../dominio/bloque.ts'
import type { Rutina } from '../../dominio/tipos.ts'
import { leeTramos, ponPausas } from '../../dominio/deporte/lee.ts'
import { diceTramo, pautaEn } from '../../dominio/deporte/tramos.ts'
import type { FaseTramo, PautaSesion, SesionDeporte } from '../../dominio/deporte/tipos.ts'

/** Cómo se llama cada parte en el texto guardado: las mismas palabras que el contrato de importación */
export const ROTULO: Record<FaseTramo, string> = { calentamiento: 'Calentamiento', movilidad: 'Movilidad', tecnica: 'Técnica', principal: 'Bloque principal', vuelta: 'Vuelta a la calma' }
export const textoDe = (p: PautaSesion, f: FaseTramo, agua: boolean) => p.texto?.[ROTULO[f]] ?? p.tramos.filter((t) => t.fase === f).map((t) => diceTramo(t, agua)).join('; ')
/** Escribir una parte la convierte en intervalos. Lo escrito se guarda al lado, tal cual. */
export function escribe(p: PautaSesion, f: FaseTramo, t: string): { pauta: PautaSesion; dudas: string[] } {
  const orden: FaseTramo[] = ['calentamiento', 'movilidad', 'tecnica', 'principal', 'vuelta'], r = t.trim() ? leeTramos(t, f, `${f.slice(0, 2)}${Date.now().toString(36)}`) : { tramos: [], dudas: [] as string[] }, texto = { ...p.texto }; if (t.trim()) texto[ROTULO[f]] = t.trim().slice(0, 1500); else delete texto[ROTULO[f]]; if (f === 'principal' && r.tramos.some((z) => z.pausa || z.pasos.some((y) => y.pausa))) delete texto.Pausas // la pausa ya va dicha: la de antes no manda
  const { texto: _t, ...q } = p, tramos = [...q.tramos.filter((z) => z.fase !== f), ...(f === 'principal' && texto.Pausas ? ponPausas(r.tramos, texto.Pausas).tramos : r.tramos)].sort((a, b) => orden.indexOf(a.fase) - orden.indexOf(b.fase)); return { pauta: { ...q, tramos, ...(Object.keys(texto).length && { texto }) }, dudas: r.dudas }
}
/** Pone la pauta de la semana `k` (desde 0). Con `sigue`, también en las siguientes; sin ella, la que viene después se queda como estaba. */
export function ponPautaSesion(s: SesionDeporte, n: number, k: number, sigue: boolean, p: PautaSesion): SesionDeporte {
  if (n <= 1) { const { semanas: _s, ...q } = s; return { ...q, pauta: p } }
  const todas = Array.from({ length: n }, (_, w) => w === k || (sigue && w > k) ? p : pautaEn(s, w + 1)), igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return { ...s, pauta: todas[0]!, semanas: todas.map((q, w) => w && igual(q, todas[w - 1]) ? null : q) }
}
/** Deja la semana `k` igual que la `j`, con todo: gimnasio y lo demás. Las otras no cambian. */
export function copiaSemana(r: Rutina, k: number, j: number): Rutina {
  const n = semanasDe(r); return { ...r, dias: r.dias.map((d) => ({ ...d, items: d.items.map((i) => ponerPauta(r, i, k, false, structuredClone(pautaDe(i, j)))) })), ...(r.otras && { otras: r.otras.map((s) => ponPautaSesion(s, n, k, false, structuredClone(pautaEn(s, j + 1)))) }) }
}
