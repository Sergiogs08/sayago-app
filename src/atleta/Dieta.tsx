import { IndicaDia } from './IndicaDia.tsx'
import { agenda, delDia, esMulti } from '../dominio/deporte/agenda.ts'
import { useState } from 'react'
import { Link } from 'wouter'
import { comido, dietaDe, dietaEn, entrenada, extrasDe, itemsDe, macros, macrosDia, planDeHoy, rutinaVigente, tipoEn } from '../dominio/analisis.ts'
import { enCocina } from '../dominio/compra.ts'
import { horaYa, modoDia, tocaComer } from '../dominio/nutricion.ts'
import { corta, DIAS, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import type { Comida, Extra, ItemDieta } from '../dominio/tipos.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { motor } from '../escena/motor.ts'
import { Foto } from '../ui/Foto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Plato } from '../ui/Heroe.tsx'
import { Barra, Lamina } from '../ui/piezas.tsx'
import { Mas, useDetalle } from '../ui/vista.tsx'
import { guardarDia } from './acciones.ts'
import { Alimento } from './Alimento.tsx'
import { Apuntar } from './Apuntar.tsx'
import { Compra } from './Compra.tsx'
import { DespensaPlan } from './DespensaPlan.tsx'
import { Diario } from './Diario.tsx'
import { Flexible } from './Flexible.tsx'

const MAC = [['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const

/** La próxima comida, con sus alimentos y cantidades; debajo, el resto del día. La semana y la compra van en sus pestañas. */
export function Dieta({ que }: { que?: string | undefined }) {
  const { d, x, soyPreparador } = useSujeto(), { avisar } = useMarco(), { sencilla } = useDetalle(), h = hoy(), [f, ponF] = useState(() => { const q = new URLSearchParams(location.search).get('dia'); return q && /^\d{4}-\d\d-\d\d$/.test(q) ? q : h })
  const [elegida, ponE] = useState<{ f: string; i: number } | null>(null), [apunta, ponAp] = useState<{ comidaId?: string; libre?: boolean; edita?: Extra } | null>(null), [ab, abrir] = useState<string | null>(null), [ver, ponVer] = useState<{ c: Comida; i: ItemDieta } | null>(null)
  const r = rutinaVigente(x, f), dt = dietaEn(x, f), dia = dt && dietaDe(dt.contenido, r, f, delDia(x, f)), reg = x.dias.find((q) => q.fecha === f), hechas = reg?.comidas ?? {}, { total: lleva } = comido(x, f, d.alimentos)
  const entreno = r && planDeHoy(r, f), movido = x.sesiones.findLast((s) => s.fecha === f && !s.traida && (!s.fin || entrenada(s))), puede = !soyPreparador && f <= h, l = lunes(f), cuando = f === h ? 'Hoy' : f === sumar(h, -1) ? 'Ayer' : f === sumar(h, 1) ? 'Mañana' : corta(f)
  const hoyHace = esMulti(x) ? agenda(x, f).filter((t) => t.situacion !== 'no-hecha').map((t) => t.nombre).join(' y ') : ''
  const marcar = async (c: Comida) => { if (!puede) return; const si = !hechas[c.id]; if (!(await guardarDia(d, x, f, { comida: [c.id, si] }))) return; if (si) motor.destello(true); avisar(si ? `${c.nombre}, hecha` : `${c.nombre}, sin marcar`, { texto: 'Deshacer', hacer: () => void guardarDia(d, x, f, { comida: [c.id, !si] }) }) }
  const tira = <div className="tira-semana"><button type="button" className="boton redondo" aria-label="Semana anterior" onClick={() => ponF(sumar(f, -7))}><Trazo n="atras" /></button>
    <div role="group" aria-label="Día de la semana">{DIAS.map((t, i) => { const q = sumar(l, i), z = x.dias.find((o) => o.fecha === q), pd = tipoEn(x, q), n = pd?.comidas.filter((c) => z?.comidas[c.id]).length ?? 0
      return <button key={q} type="button" aria-pressed={q === f} aria-label={`${t[0] === 'M' && i === 2 ? 'X' : t[0]} ${Number(q.slice(8))}, ${t} ${corta(q)}`} className={(q === h ? 'hoy' : '') + (pd?.comidas.length && n === pd.comidas.length ? ' completo' : n || extrasDe(z).length ? ' algo' : '')} onClick={() => ponF(q)}><span>{t[0] === 'M' && i === 2 ? 'X' : t[0]}</span>{' '}<b className="num">{Number(q.slice(8))}</b><i /></button> })}</div>
    <button type="button" className="boton redondo" aria-label="Semana siguiente" disabled={l > h} onClick={() => ponF(sumar(f, 7))}><Trazo n="delante" /></button></div>
  if (que === 'compra' && x.dieta) return <Lamina titulo="Compra" ancho={720}><Compra /></Lamina>
  if (que === 'semana' && x.dieta) return <Lamina titulo="Semana de comidas" ancho={980}><div className="pila"><div className="fila entre"><button type="button" className="boton redondo" aria-label="Semana anterior" onClick={() => ponF(sumar(f, -7))}><Trazo n="atras" /></button><h1 className="corto">Del {corta(l)} al {corta(sumar(l, 6))}</h1><button type="button" className="boton redondo" aria-label="Semana siguiente" disabled={l > h} onClick={() => ponF(sumar(f, 7))}><Trazo n="delante" /></button></div>
    <ol className="menu-semana">{DIAS.map((t, i) => { const q = sumar(l, i), pd = tipoEn(x, q), rq = rutinaVigente(x, q), e = rq && planDeHoy(rq, q); return pd && (
      <li key={q}><Link href={`/dieta?dia=${q}`} className="fila-boton"><span className="crece"><b>{t}</b>{q === h && <span className="pastilla">Hoy</span>}<br /><span className="suave chica num">{(esMulti(x) && agenda(x, q).map((t) => t.nombre).join(' y ')) || (e ? e.nombre : 'Descanso')}{pd.libre ? `, día libre${pd.meta ? ` de ${num(pd.meta.kcal, 0)} kcal` : ''}` : `, ${num(macrosDia(pd, d.alimentos).kcal, 0)} kcal`}</span></span><Trazo n="delante" /></Link>
        <ul>{pd.libre ? <li className="suave">Comes lo que elijas y lo apuntas.</li> : pd.comidas.map((c) => <li key={c.id}><Foto c={c} /><b className="chica">{c.nombre}</b><span className="suave chica">{c.libre && !c.items.length ? 'Comida libre' : c.items.slice(0, 3).map((o) => d.alimentos.get(o.alimentoId)?.nombre).join(', ')}</span></li>)}</ul></li>) })}</ol></div></Lamina>
  if (!dia || modoDia(dt?.contenido, dia) !== 'cerrada') return <Flexible f={f} ponF={ponF} tira={tira} />
  const plan = dia.comidas, cs = plan.map((c) => ({ ...c, items: itemsDe(c, reg) })), kc = cs.map((c) => macros(c.items, d.alimentos).kcal), total = macros(cs.flatMap((c) => c.items), d.alimentos), quedan = cs.filter((c) => !hechas[c.id])
  const sig = cs.indexOf((f === h ? tocaComer(quedan, horaYa()) : quedan[0])!), n = Math.min(cs.length - 1, elegida?.f === f ? elegida.i : sig < 0 ? cs.length - 1 : sig), c0 = cs[n], hecha0 = !!c0 && !!hechas[c0.id], atras = f === h && n === sig ? cs.slice(0, n).filter((c) => !hechas[c.id]).length : 0
  const falta = Math.round(total.kcal - lleva.kcal), cuenta = f <= h, resto = cs.filter((c) => c !== c0), textos = (c: Comida) => c.libre && !c.items.length ? 'Comida libre' : c.items.map((i) => d.alimentos.get(i.alimentoId)?.nombre.split(',')[0]).filter((q): q is string => !!q).map((q, i) => i ? q[0]!.toLowerCase() + q.slice(1) : q).join(', ')
  const lista = (c: Comida) => { const de = plan.find((q) => q.id === c.id)!; return <ul className="se-come">{c.items.map((i) => { const a = d.alimentos.get(i.alimentoId), u = enCocina(a, i.gramos), bien = u && !u.cerca, otro = de.items.find((q) => q.id === i.id)?.alimentoId !== i.alimentoId, m = macros([i], d.alimentos); return (
    <li key={i.id}><button type="button" className="fila-boton" aria-label={`${a?.nombre ?? 'Alimento'}, ${bien ? u.t + ', ' : ''}${num(i.gramos, 0)} gramos`} onClick={() => ponVer({ c: de, i })}><span className="crece"><b>{a?.nombre ?? 'Alimento retirado'}</b>{(otro || i.pesado === 'cocinado' || !!i.cambios?.length || u?.cerca || !sencilla) && <span className="suave chica num">{[i.pesado === 'cocinado' ? 'Pesado ya cocinado' : '', otro ? 'Tu cambio de hoy' : '', u?.cerca ? u.justo ? 'Se bate y se pesa' : `Cerca de ${u.t}` : '', !otro && i.cambios?.length ? i.cambios.length === 1 ? 'Tiene un cambio' : `Tiene ${i.cambios.length} cambios` : '', sencilla ? '' : `${num(m.kcal, 0)} kcal, ${num(m.p, 0)} g de proteína`].filter(Boolean).join('. ')}</span>}</span><span className="cuanto num"><b>{bien ? u.t : `${num(i.gramos, 0)} g`}</b>{bien && <small>{num(i.gramos, 0)} g{u.talla === 'L' || !u.talla ? '' : `, talla ${u.talla}`}</small>}</span></button></li>) })}</ul> }
  const otra = (c: Comida) => puede && !hechas[c.id] && <button type="button" className={c.libre ? 'boton principal lleno' : 'enlace'} onClick={() => ponAp({ comidaId: c.id, ...(c.libre && { libre: true }) })}>{c.libre ? 'Apuntar lo que has comido' : 'He comido otra cosa'}</button>
  const dentro = (c: Comida) => { const otro = extrasDe(reg).filter((e) => e.comidaId === c.id); return <>{c.libre && <p><b>Comida libre.</b> <span className="suave">Come lo que te apetezca y apúntalo.</span></p>}{c.items.length > 0 && lista(c)}{c.nota && <p className="nota-comida">{c.nota}</p>}{otro.length > 0 && <p className="suave chica">Apuntado: {otro.map((e) => e.nombre.toLowerCase()).join(', ')}.</p>}</> }
  const dic = <dl className="macros">{MAC.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num">{num(lleva[k], 0)} <small>/ {num(total[k], 0)} g</small></dd><Barra pct={total[k] ? (lleva[k] / total[k]) * 100 : 0} /></div>)}</dl>
  const heroe = <>
    <header className="fila entre dieta-cab"><div className="crece"><p>{cuando}, {hoyHace ? hoyHace : entreno ? entreno.nombre : movido ? 'menú de descanso' : 'sin entreno'}</p>{!entreno && !hoyHace && movido && <p className="suave chica">Entrenas {movido.nombre} fuera de su día. El menú no cambia solo: si dudas, pregunta a tu preparador.</p>}</div>
      <p className="heroe-pie num">{sencilla ? <><b>{cs.length - quedan.length}</b> de {cs.length} comidas</> : !cuenta ? <><b>{num(total.kcal, 0)}</b> kcal</> : <><b>{num(Math.abs(falta), 0)}</b> kcal {falta < 0 ? 'de más' : 'por comer'}</>}</p></header>
    {c0 && <><div className="toca"><Plato comidas={cs} kcal={kc} hechas={hechas} sel={n} elegir={(i) => ponE({ f, i })} /><div><h1>{c0.nombre}</h1><p className="suave num">{[c0.hora, !sencilla && kc[n]! > 0 ? `${num(kc[n]!, 0)} kcal` : ''].filter(Boolean).join(', ')}</p>{!quedan.length ? <p className="suave chica">Todas hechas</p> : atras > 0 ? <p className="suave chica">{atras === 1 ? 'Hay una anterior sin marcar' : `Hay ${atras} anteriores sin marcar`}</p> : null}</div></div>
      {dentro(c0)}
      {puede && !(c0.libre && !hecha0) && <button type="button" className={'boton lleno' + (hecha0 ? '' : ' principal')} data-son="no" aria-pressed={hecha0} onClick={() => { void marcar(c0); ponE(hecha0 ? { f, i: n } : null) }}>{hecha0 ? 'Hecha' : 'Ya la he comido'}</button>}{otra(c0)}</>}
  </>
  return (
    <Lamina titulo="Dieta" ancho={980} heroe={heroe} arriba>
      <div className="pila ancha">
        <IndicaDia f={f} dia={dia} />
        {resto.length > 0 && <section className="pila junta"><h2>El resto del día</h2><ul className="lista resto-dia">{resto.map((c) => { const si = !!hechas[c.id], a = ab === c.id; return (
          <li key={c.id} data-hecho={si || undefined}><div className="fila"><button type="button" className="fila-boton crece" aria-expanded={a} onClick={() => abrir(a ? null : c.id)}><Foto c={c} clase="mini" /><span className="crece"><b>{c.nombre}{c.hora && <span className="suave num">, {c.hora}</span>}</b><span className="suave chica recorta2">{sencilla ? textos(c) : `${num(kc[cs.indexOf(c)]!, 0)} kcal, ${num(macros(c.items, d.alimentos).p, 0)} g de proteína`}</span></span></button><button type="button" className="casilla" role="checkbox" aria-checked={si} aria-label={`${c.nombre} hecha`} disabled={!puede} onClick={() => void marcar(c)} /></div>
            {a && <div className="pila junta abierta">{dentro(c)}{otra(c)}</div>}</li>) })}</ul></section>}
        <section className="pila junta">{tira}{puede && <DespensaPlan key={f} comidas={quedan} />}</section>
        <Mas t="Calorías y macros" q={cuenta ? `Llevas ${num(lleva.kcal, 0)} de ${num(total.kcal, 0)} kcal` : `${num(total.kcal, 0)} kcal`}>{sencilla && cuenta && <p className="linea-datos num"><span><b>{num(Math.abs(falta), 0)}</b> kcal {falta < 0 ? 'por encima del plan' : 'por comer'}</span></p>}{dic}{sencilla && <Grafico que="calorias" />}</Mas>
        <Diario f={f} abrir={() => ponAp({})} editar={(edita) => ponAp({ edita })} />
        {!sencilla && <Grafico que="calorias" />}
        {x.dieta?.contenido.notas && <section className="pila junta"><h2>Indicaciones</h2><p>{x.dieta.contenido.notas}</p></section>}
        <p className="suave chica">Pesos en crudo salvo que se diga otra cosa. Toca un alimento para ver medidas y cambios. Fotos orientativas: mandan los gramos.</p>
      </div>
      {apunta && <Apuntar f={f} {...apunta} cerrar={() => ponAp(null)} />}{ver && <Alimento f={f} c={ver.c} i={ver.i} puede={puede || (!soyPreparador && f > h)} cerrar={() => ponVer(null)} />}
    </Lamina>
  )
}
