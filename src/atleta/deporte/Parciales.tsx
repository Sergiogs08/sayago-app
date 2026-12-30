import { useState } from 'react'
import type { IdModalidad } from '../../dominio/deporte/modalidades.ts'
import { pedido, type Valor } from '../../dominio/deporte/referencias.ts'
import { media, mediana, regularidad } from '../../dominio/deporte/tiempo.ts'
import { despliega, diceMetros } from '../../dominio/deporte/tramos.ts'
import type { Parcial, PautaSesion } from '../../dominio/deporte/tipos.ts'
import { escribeTiempo } from '../../dominio/deporte/tiempo.ts'
import { num } from '../../dominio/fechas.ts'
import { Trazo } from '../../ui/iconos.tsx'
import { Dialogo, Numero } from '../../ui/piezas.tsx'
import { base, dicePedido, diceRitmo, Tiempo } from './comun.tsx'

type P = Omit<Parcial, 'at'>
/** Los tiempos de cada repetición. Salen ya puestas las previstas: solo hay que escribir lo que marcó el reloj. */
export function Parciales({ pauta, modalidad, vs, hechos, previos, pon }: { pauta: PautaSesion | undefined; modalidad: IdModalidad; vs: Map<string, Valor>; hechos: Parcial[]; /** los de la última vez */ previos: Parcial[]; pon: (ps: P[]) => void }) {
  const prev = pauta ? despliega({ tramos: pauta.tramos.filter((t) => t.fase === 'principal') }).filter((i) => i.tipo === 'trabajo' && (i.metros || i.segundos)) : [], [edita, ponE] = useState<P | null>(null)
  const libres = [...hechos], filas = prev.map((i, n) => { const k = libres.findIndex((h) => h.k === i.k); return { i, n, h: k >= 0 ? libres.splice(k, 1)[0] : undefined } }), cuenta = hechos.filter((h) => !h.malo && h.segundos), porM = [...new Set(cuenta.map((h) => h.metros).filter((m): m is number => !!m))].map((m) => ({ m, xs: cuenta.filter((h) => h.metros === m).map((h) => h.segundos!) })).filter((g) => g.xs.length > 1)
  const nuevo = (): P => ({ id: `m${Date.now().toString(36)}`, orden: Math.max(-1, ...hechos.map((h) => h.orden)) + 1, ...(hechos.at(-1)?.metros && { metros: hechos.at(-1)!.metros }) })
  const toca = (h: P, c: Partial<P>) => pon([{ ...h, ...c }])
  const fila = (clave: string, t: string, h: P | undefined, crea: () => P, obj: string, antes?: number, metros?: number, /** el tramo va por tiempo: lo que se apunta es hasta dónde llegó */ dura?: number) => <li key={clave} data-malo={h?.malo || undefined}><span className="crece"><b className="num">{t}</b><small className="suave num">{[h?.segundos && metros ? diceRitmo(metros, h.segundos, modalidad) : obj && `Objetivo, ${obj}`, antes !== undefined && `antes ${escribeTiempo(antes)}`, h?.malo && 'no cuenta'].filter(Boolean).join('. ')}</small></span>
    {dura ? <Metros key={`${h?.id}${h?.metros}`} t={`Metros en ${t}`} v={h?.metros ?? null} pon={(n) => { const { metros: _m, ...z } = h ?? crea(); if (n) pon([{ ...z, segundos: z.segundos ?? dura, metros: n }]); else if (h) pon([{ ...z, borrada: true }]) }} /> : <Tiempo key={`${h?.id}${h?.segundos}`} oculta etiqueta={`Tiempo de ${t}`} v={h?.segundos ?? null} alCambiar={(s) => { const { segundos: _s, ...z } = h ?? crea(); if (s === null) { if (h) pon([{ ...z, borrada: true }]) } else pon([{ ...z, segundos: s }]) }} />}<button type="button" className="boton redondo chico" aria-label={`Más datos de ${t}`} onClick={() => ponE(h ?? crea())}><Trazo n="mas" /></button></li>
  return <section className="pila junta parciales"><div className="fila entre"><h2>Tiempos</h2><button type="button" className="enlace" onClick={() => ponE(nuevo())}>Añadir tramo</button></div>
    {filas.length + libres.length > 0 ? <ol>{filas.map(({ i, n, h }) => { const p = pedido(i, vs, base(modalidad)); return fila(i.k, `${n + 1}. ${i.metros ? diceMetros(i.metros) : `${num((i.segundos ?? 0) / 60)} min`}`, h, () => ({ id: `p:${i.k}`, k: i.k, orden: n, ...(i.metros && { metros: i.metros }), ...(!i.metros && i.segundos && { segundos: i.segundos }) }), p?.tipo === 'tiempo' ? dicePedido(p) : '', i.metros ? previos.find((q) => q.k === i.k)?.segundos ?? undefined : undefined, i.metros ?? h?.metros, i.metros ? undefined : i.segundos) })}{libres.map((h, n) => fila(h.id, `${filas.length + n + 1}. ${h.metros ? diceMetros(h.metros) : 'Tramo'}`, h, () => h, '', undefined, h.metros))}</ol> : <p className="suave">Si has hecho series o has mirado parciales, añádelos aquí.</p>}
    {porM.map(({ m, xs }) => { const r = regularidad(xs); return <p key={m} className="linea-datos num"><span><b>{escribeTiempo(mediana(xs)!)}</b> mediana en {diceMetros(m)}</span><span><b>{escribeTiempo(media(xs)!)}</b> media</span>{r !== null && <span><b>{num(r.cv, 1)} %</b> de variación</span>}</p> })}
    {edita && <Mas p={edita} cerrar={() => ponE(null)} guarda={(q) => { toca(q, {}); ponE(null) }} borra={hechos.some((h) => h.id === edita.id) ? () => { toca(edita, { borrada: true }); ponE(null) } : undefined} agua={modalidad === 'natacion'} />}
  </section>
}
function Metros({ t, v, pon }: { t: string; v: number | null; pon: (n: number | null) => void }) { const [n, ponN] = useState(v); return <div className="campo" onBlur={() => n !== v && pon(n)}><Numero aria-label={t} placeholder="metros" v={n} dec={0} max={100000} alCambiar={ponN} /></div> }
function Mas({ p, cerrar, guarda, borra, agua }: { p: P; cerrar: () => void; guarda: (p: P) => void; borra: (() => void) | undefined; agua: boolean }) {
  const [q, pon] = useState(p), n = (k: 'metros' | 'segundos' | 'pausa' | 'rpe' | 'brazadas') => (v: number | null) => pon((a) => { const z = { ...a }; if (v === null) delete z[k]; else z[k] = v; return z })
  return <Dialogo titulo={p.metros ? diceMetros(p.metros) : 'Tramo'} cerrar={cerrar}><div className="pila"><div className="campos2"><div className="campo"><label htmlFor="p-m">Distancia, m</label><Numero id="p-m" v={q.metros ?? null} dec={0} max={100000} alCambiar={n('metros')} /></div><Tiempo vivo etiqueta="Tiempo" v={q.segundos ?? null} alCambiar={n('segundos')} /><Tiempo vivo etiqueta="Descanso después" v={q.pausa ?? null} alCambiar={n('pausa')} /><div className="campo"><label htmlFor="p-r">RPE, de 0 a 10</label><Numero id="p-r" v={q.rpe ?? null} dec={1} max={10} alCambiar={n('rpe')} /></div>{agua && <div className="campo"><label htmlFor="p-b">Brazadas</label><Numero id="p-b" v={q.brazadas ?? null} dec={0} max={400} alCambiar={n('brazadas')} /></div>}</div>
    <label className="campo-si"><input type="checkbox" checked={!!q.malo} onChange={(e) => pon(({ malo: _m, ...z }) => ({ ...z, ...(e.target.checked && { malo: true }) }))} /><span>No cuenta: me paré, medí mal o me molestaron<br /><small className="suave">Se queda apuntado, pero no entra en las medias ni en las referencias.</small></span></label>
    <button type="button" className="boton principal lleno" disabled={!q.segundos && !q.metros} onClick={() => guarda(q)}>Guardar</button>{borra && <button type="button" className="boton lleno peligro" onClick={borra}>Borrar este tiempo</button>}</div></Dialogo>
}
