import { useId, useState } from 'react'
import { mod, type Campo, type IdModalidad } from '../../dominio/deporte/modalidades.ts'
import { pedido, type Pedido, type Valor } from '../../dominio/deporte/referencias.ts'
import { diceTiempo, escribeTiempo, leeTiempo, ritmo } from '../../dominio/deporte/tiempo.ts'
import { dicePaso, dicePausa, diceRpe, FASES } from '../../dominio/deporte/tramos.ts'
import type { MetaPaso, PautaSesion } from '../../dominio/deporte/tipos.ts'
import { num } from '../../dominio/fechas.ts'
import { Numero } from '../../ui/piezas.tsx'
import './deporte.css'

/** Metros sobre los que se dice el ritmo: por kilómetro, o cada 100 en el agua */
export const base = (m: IdModalidad) => mod(m).ritmo ?? 1000
const dos = (r: [number, number]) => r[0] === r[1] ? diceTiempo(r[0]) : `${diceTiempo(r[0])} a ${diceTiempo(r[1])}`
export const dicePedido = (p: Pedido): string => !p ? '' : p.tipo === 'tiempo' ? dos(p.segundos) : p.tipo === 'rpe' ? diceRpe(p.rpe) : p.tipo === 'texto' ? p.texto : `Falta ${p.falta}`
export const metaDe = (q: { meta?: MetaPaso; metros?: number }, vs: Map<string, Valor>, m: IdModalidad) => pedido(q, vs, base(m))

/** La sesión escrita por partes, con los objetivos ya calculados. Si falta una referencia lo dice: no se inventa un tiempo. */
export function Tramos({ pauta, modalidad, vs }: { pauta: PautaSesion; modalidad: IdModalidad; vs: Map<string, Valor> }) {
  const agua = mod(modalidad).familia === 'agua', fases = [...new Set(pauta.tramos.map((t) => t.fase))]
  return <div className="tramos">{fases.map((f) => <section key={f} data-fase={f}><h3>{FASES[f]}</h3>{pauta.tramos.filter((t) => t.fase === f).map((t) => <div key={t.id} className="parte-ses" data-veces={t.veces > 1 || undefined}>
    {t.veces > 1 && <p className="vueltas"><b className="num">{t.veces}</b> vueltas{t.pausa && <span className="suave">, {dicePausa(t.pausa)} entre ellas</span>}</p>}
    <ol>{t.pasos.map((s) => { const p = s.meta?.formula ? metaDe(s, vs, modalidad) : null, { formula: _f, rpe, ...otra } = s.meta ?? {}; return <li key={s.id} data-tipo={s.tipo}><span>{dicePaso({ ...s, ...(s.meta && { meta: p?.tipo === 'tiempo' ? otra : { ...otra, ...(rpe && { rpe }) } }) }, agua)}</span>
      {p?.tipo === 'tiempo' && <span className="meta-paso"><b className="num">{dicePedido(p)}</b><small>{s.meta!.formula}</small></span>}{p && p.tipo !== 'tiempo' && <span className="meta-paso falta"><small>{s.meta!.formula}. Falta {'falta' in p ? p.falta : ''}: hazlo {rpe ? `a ${diceRpe(rpe)}` : 'por sensaciones'}</small></span>}{s.nota && <small className="suave">{s.nota}</small>}</li> })}</ol>{t.nota && <p className="suave chica">{t.nota}</p>}</div>)}</section>)}</div>
}

/** Un tiempo escrito como salga: 1:45, 1.45, 105, 2 min 10. Se dice cómo se ha entendido. */
export function Tiempo({ etiqueta, v, alCambiar, ayuda, oculta, vivo }: { /** dentro de un formulario con su botón: se entrega según se escribe. Si no, al salir del campo */ vivo?: boolean; etiqueta: string; v: number | null; alCambiar: (n: number | null) => void; ayuda?: string; oculta?: boolean }) {
  const id = useId(), [t, pon] = useState(v === null ? '' : escribeTiempo(v)), [foco, ponF] = useState(false), l = t.trim() ? leeTiempo(t) : null, mal = !!t.trim() && l === null, ve = foco ? t : v === null ? (mal ? t : '') : escribeTiempo(v)
  return <div className="campo tiempo"><label htmlFor={id} className={oculta ? 'oculto' : undefined}>{etiqueta}</label><input id={id} className="num" inputMode="text" autoComplete="off" placeholder="min:s" value={ve} aria-invalid={mal || undefined} aria-describedby={mal || ayuda ? id + 'a' : undefined} onFocus={(e) => { ponF(true); pon(v === null ? '' : escribeTiempo(v)); const q = e.currentTarget; if (v !== null) setTimeout(() => q.select(), 0) }} onChange={(e) => { pon(e.target.value); if (vivo) { const q = e.target.value.trim(); alCambiar(q ? leeTiempo(q) : null) } }} onBlur={() => { ponF(false); if (!mal && l !== v) alCambiar(l) }} />{mal ? <p className="error" id={id + 'a'} role="alert">Escríbelo así: 1:45 o 12:30.</p> : ayuda && !oculta && <small className="suave" id={id + 'a'}>{ayuda}</small>}</div>
}
/** En el iPhone, tocar un botón no siempre saca el dedo del campo: se suelta a mano y se espera a que se guarde */
export const suelta = async () => { (document.activeElement as HTMLElement | null)?.blur?.(); await new Promise((ok) => setTimeout(ok, 40)) }
/** De 0 a 10. Tocar otra vez el mismo lo quita. */
export function Escala10({ etiqueta, v, alCambiar, ayuda, desde = 0 }: { etiqueta: string; v: number | null; alCambiar: (n: number | null) => void; ayuda?: string; desde?: number }) {
  return <div className="escala10" role="group" aria-label={etiqueta}><p><b>{etiqueta}</b>{ayuda && <small className="suave">{ayuda}</small>}</p><div>{Array.from({ length: 11 - desde }, (_, i) => i + desde).map((n) => <button key={n} type="button" data-son="rueda" className="num" aria-pressed={v === n} onClick={() => alCambiar(v === n ? null : n)}>{n}</button>)}</div></div>
}
/** Cualquier dato del registro, según su tipo. Uno nuevo en `modalidades.ts` sale aquí solo. */
export function CampoDato({ c, v, alCambiar, vivo }: { vivo?: boolean; c: Campo; v: number | string | boolean | undefined; alCambiar: (v: number | string | boolean | null) => void }) {
  const id = useId(), [t, pon] = useState(typeof v === 'string' ? v : ''), [num_, ponNum] = useState(typeof v === 'number' ? v : null), sirve = (n: number | null) => n !== null && c.min !== undefined && n < c.min ? null : n, escribe = (q: string) => { pon(q); if (vivo) alCambiar(q.trim() || null) }
  if (c.tipo === 'tiempo') return <Tiempo etiqueta={c.t} v={typeof v === 'number' ? v : null} alCambiar={alCambiar} {...(vivo && { vivo })} {...(c.ayuda && { ayuda: c.ayuda })} />
  if (c.tipo === 'escala') return <Escala10 etiqueta={c.t} v={typeof v === 'number' ? v : null} alCambiar={alCambiar} {...(c.ayuda && { ayuda: c.ayuda })} />
  if (c.tipo === 'si') return <label className="campo-si"><input type="checkbox" checked={v === true} onChange={(e) => alCambiar(e.target.checked)} /><span>{c.t}</span></label>
  if (c.tipo === 'opcion') return <div className="campo"><label htmlFor={id}>{c.t}</label><select id={id} value={typeof v === 'string' ? v : ''} onChange={(e) => alCambiar(e.target.value || null)}><option value="">Sin decir</option>{c.op!.map((o) => <option key={o}>{o}</option>)}</select></div>
  if (c.tipo === 'texto') return <div className="campo ancho"><label htmlFor={id}>{c.t}</label>{(c.max ?? 0) > 120 ? <textarea id={id} rows={2} maxLength={c.max} value={t} onChange={(e) => escribe(e.target.value)} onBlur={() => t.trim() !== (v ?? '') && alCambiar(t.trim() || null)} /> : <input id={id} maxLength={c.max} value={t} onChange={(e) => escribe(e.target.value)} onBlur={() => t.trim() !== (v ?? '') && alCambiar(t.trim() || null)} />}</div>
  // guardar con cada tecla escribiría 4, 42 y 420 antes de 4200: se entrega al salir del campo
  return <div className="campo" onBlur={() => { if (sirve(num_) !== (typeof v === 'number' ? v : null)) alCambiar(sirve(num_)) }}><label htmlFor={id}>{c.t}{c.u && `, ${c.u}`}</label><Numero id={id} v={num_} dec={c.dec ?? 0} max={c.max ?? 99999} alCambiar={(n) => { ponNum(n); if (vivo) alCambiar(sirve(n)) }} />{c.ayuda && <small className="suave">{c.ayuda}</small>}</div>
}
export const diceRitmo = (metros: number, segundos: number, m: IdModalidad) => { const b = base(m), r = ritmo(segundos, metros, b); return r ? `${escribeTiempo(r)} ${b === 1000 ? 'por km' : `cada ${b} m`}` : '' }
export const diceKm = (m: number) => m >= 1000 ? `${num(m / 1000, 2)} km` : `${num(m, 0)} m`
