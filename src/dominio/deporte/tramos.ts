import { mod, type IdModalidad } from './modalidades.ts'
import { diceTiempo, equivale, escribeTiempo } from './tiempo.ts'
import type { FaseTramo, MetaPaso, Paso, PausaPaso, PautaSesion, SesionDeporte, Tramo } from './tipos.ts'

export const FASES: Record<FaseTramo, string> = { calentamiento: 'Calentamiento', movilidad: 'Movilidad', tecnica: 'Técnica', principal: 'Principal', vuelta: 'Vuelta a la calma' }
export const VACIA: PautaSesion = { tramos: [] }
/** Lo que toca esa semana del bloque (la primera es 1). Una semana sin pauta propia hereda la anterior. */
export function pautaEn(s: SesionDeporte, semana: number | null): PautaSesion {
  if (semana !== null) for (let k = Math.min(semana, s.semanas?.length ?? 0); k >= 1; k--) { const p = s.semanas![k - 1]; if (p) return p }
  return s.pauta
}

/** Un trozo seguido de la sesión, tal como lo va contando el cronómetro */
export interface Intervalo { k: string; tipo: 'trabajo' | 'pausa'; fase: FaseTramo; que: string; /** «3 de 5» dentro de su paso */ n: number; de: number; vuelta: number; vueltas: number; metros?: number; segundos?: number; activa?: boolean; meta?: MetaPaso; estilo?: string; nota?: string }
export function despliega(p: PautaSesion): Intervalo[] {
  const out: Intervalo[] = []
  for (const t of p.tramos) for (let v = 1; v <= t.veces; v++) {
    const pon = (q: Omit<Intervalo, 'fase' | 'vuelta' | 'vueltas' | 'k'>, k: string) => out.push({ ...q, fase: t.fase, vuelta: v, vueltas: t.veces, k: `${t.id}.${v}.${k}` })
    const pausa = (d: PausaPaso | undefined, k: string) => { if (d && (d.segundos || d.metros)) pon({ tipo: 'pausa', que: d.activa ? 'Recuperación en movimiento' : 'Recuperación', n: 1, de: 1, ...(d.metros && { metros: d.metros }), ...(d.segundos && { segundos: d.segundos }), ...(d.activa && { activa: true }) }, k) }
    t.pasos.forEach((s, i) => {
      for (let n = 1; n <= s.veces; n++) {
        pon({ tipo: s.tipo, que: s.que ?? (s.tipo === 'pausa' ? 'Recuperación' : FASES[t.fase]), n, de: s.veces, ...(s.metros && { metros: s.metros }), ...(s.segundos && { segundos: s.segundos }), ...(s.meta && { meta: s.meta }), ...(s.estilo && { estilo: s.estilo }), ...(s.nota && { nota: s.nota }), ...(s.tipo === 'pausa' && { activa: true }) }, `${s.id}.${n}`)
        // entre repeticiones y antes del paso siguiente; después de la última, solo si el tramo vuelve a empezar
        const queda = n < s.veces || i < t.pasos.length - 1
        if (s.tipo === 'trabajo' && queda && t.pasos[i + 1]?.tipo !== 'pausa' || (s.tipo === 'trabajo' && n < s.veces)) pausa(s.pausa, `${s.id}.${n}p`)
      }
    })
    if (v < t.veces) pausa(t.pausa ?? t.pasos.at(-1)?.pausa, `v${v}p`)
  }
  return out
}
/** Metros previstos por parte de la sesión. Lo que va por tiempo no suma metros: se dice aparte. */
export function metrosDe(p: PautaSesion) {
  const xs = despliega(p), r = { total: 0, porFase: {} as Partial<Record<FaseTramo, number>>, /** trozos sin distancia: el total se queda corto */ sinMetros: 0 }
  for (const i of xs) { if (i.metros) { r.total += i.metros; r.porFase[i.fase] = (r.porFase[i.fase] ?? 0) + i.metros } else if (i.tipo === 'trabajo') r.sinMetros++ }
  return r
}
/** Lo que se tarda, si se puede saber: por el tiempo pedido o por el ritmo. Si falta algo, null. */
export function segundosDe(p: PautaSesion, objetivo: (i: Intervalo) => number | null = () => null): number | null {
  let s = 0; for (const i of despliega(p)) { const q = i.segundos ?? (i.metros ? i.meta?.ritmo ? equivale(i.meta.ritmo[1], 1000, i.metros) : i.meta?.tiempo?.[1] ?? objetivo(i) : 0); if (q === null) return null; s += q } return s
}
/** Lo que se le dice que va a durar: lo que puso el preparador o lo que sale de la pauta */
export const minutosPauta = (p: PautaSesion, s?: SesionDeporte): number | null => { const q = p.minutos ?? segundosDe(p); return p.minutos ?? (q ? Math.round(q / 60) : null) ?? s?.pauta.minutos ?? null }

const rango = (r: [number, number], f: (n: number) => string = (n) => String(n).replace('.', ',')) => r[0] === r[1] ? f(r[0]) : `${f(r[0])}–${f(r[1])}`
export const diceRpe = (r: [number, number]) => `RPE ${r[0] === 0 && r[1] > 0 ? `≤${String(r[1]).replace('.', ',')}` : rango(r)}`
export const diceMetros = (m: number) => m >= 5000 ? `${String(m / 1000).replace('.', ',')} km` : `${m.toLocaleString('es-ES', { useGrouping: 'always' } as never)} m`
export const dicePausa = (d: PausaPaso) => [d.segundos && diceTiempo(d.segundos), d.metros && diceMetros(d.metros)].filter(Boolean).join(' o ') + (d.activa ? ' en movimiento' : '')
export function diceMeta(m: MetaPaso | undefined, agua = false): string {
  if (!m) return ''
  return [m.tiempo && `en ${rango(m.tiempo, diceTiempo)}`, m.ritmo && `a ${rango(m.ritmo, (n) => escribeTiempo(n))} ${agua ? 'cada 100 m' : 'por km'}`, m.formula && !m.tiempo && `a ${m.formula}`, m.rpe && `a ${diceRpe(m.rpe)}`, m.pulso && `a ${rango(m.pulso)} pulsaciones`, m.texto].filter(Boolean).join(', ')
}
export function dicePaso(s: Paso, agua = false): string {
  const que = s.metros ? diceMetros(s.metros) : s.segundos ? (s.segundos >= 60 && s.segundos % 60 === 0 ? `${s.segundos / 60} min` : diceTiempo(s.segundos)) : '', base = s.veces > 1 ? `${s.veces} × ${que}` : que
  return [[base, s.que && (base ? `${/^(?:t[eé]cnica|carrera|trote|rodaje|nado|caminata|movilidad|marcha|crol|braza|espalda)/i.test(s.que) ? 'de ' : ''}${s.que[0]!.toLowerCase()}${s.que.slice(1)}` : s.que), s.estilo?.toLowerCase()].filter(Boolean).join(' '), diceMeta(s.meta, agua), s.pausa && s.veces > 1 ? `con ${dicePausa(s.pausa)} de recuperación` : ''].filter(Boolean).join(', ')
}
export function diceTramo(t: Tramo, agua = false): string { const x = t.pasos.map((s) => dicePaso(s, agua)).join(' + '); return t.veces > 1 ? `${t.veces} vueltas de ${t.pasos.length > 1 || t.pasos[0]!.veces > 1 ? `(${x})` : x}${t.pausa ? `, con ${dicePausa(t.pausa)} entre vueltas` : ''}` : x }
/** La sesión en una línea, para listas y para Hoy */
export function resumenPauta(p: PautaSesion, m: IdModalidad): string { const q = p.tramos.filter((t) => t.fase === 'principal'); return (q.length ? q : p.tramos).map((t) => diceTramo(t, mod(m).familia === 'agua')).join('. ') }

/** Adaptar una sesión de agua a otra piscina. Una distancia que no acaba en pared se redondea al largo siguiente y se dice; nada cambia en silencio. */
export function aPiscina(p: PautaSesion, largo: number): { pauta: PautaSesion; cambios: string[] } {
  const cambios: string[] = [], cabe = (m: number) => Math.abs(m / largo - Math.round(m / largo)) < 1e-6
  const pauta = { ...p, tramos: p.tramos.map((t) => ({ ...t, pasos: t.pasos.map((s) => {
    if (!s.metros || cabe(s.metros)) return s
    // 4 × 25 en una de 50: los mismos metros en menos repeticiones, si salen enteras
    const total = s.metros * s.veces, metros = Math.max(1, Math.ceil(s.metros / largo - 1e-6)) * largo, veces = Number.isInteger(total / metros) ? total / metros : Math.max(1, Math.round(total / metros))
    cambios.push(`${s.veces} × ${s.metros} m pasa a ${veces} × ${metros} m${veces * metros === total ? ', los mismos metros' : ` (${veces * metros} en vez de ${total})`}`)
    return { ...s, metros, veces, ...(s.meta && { meta: { ...s.meta, ...(s.meta.tiempo && { tiempo: s.meta.tiempo.map((q) => equivale(q, s.metros!, metros)!) as [number, number] }), ...(s.meta.formula && { formula: `(${s.meta.formula}) × ${String(Math.round((metros / s.metros) * 100) / 100).replace('.', ',')}` }) } }) }
  }) })) }
  return { pauta, cambios }
}
export const largos = (metros: number, piscina: number) => piscina > 0 ? metros / piscina : null
