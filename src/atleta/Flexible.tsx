import { IndicaDia } from './IndicaDia.tsx'
import {DespensaPlan} from './DespensaPlan.tsx'
import { useUna } from '../ui/una.ts'
import { useState, type ReactNode } from 'react'
import { nuevoId } from '../datos/almacen.ts'
import { planDeHoy, rutinaVigente, tipoEn } from '../dominio/analisis.ts'
import { corta, DIAS, diaSemana, hoy, num, sumar } from '../dominio/fechas.ts'
import { anterior, aParte, comoNuevo, deAhora, diario, horaYa, objetivo, type Hueco } from '../dominio/nutricion.ts'
import type { Extra } from '../dominio/tipos.ts'
import { motor } from '../escena/motor.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Barra, Cuenta, Dialogo, Fecha, Lamina } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'
import { Apuntar } from './Apuntar.tsx'
import { Completar } from './Completar.tsx'
import { cuantoDe } from './Diario.tsx'

const MAC = [['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const, MAS = [['fib', 'Fibra'], ['az', 'Azúcares'], ['sat', 'Saturadas'], ['sal', 'Sal']] as const
const dicho = (f: string, h: string) => f === sumar(h, -1) ? 'ayer' : `el ${DIAS[diaSemana(f) - 1]!.toLowerCase()} ${corta(f)}`

/** Aro de calorías: se llena con lo comido y, si se pasa, da otra vuelta en rojo */
function Aro({ lleva, meta, children }: { lleva: number; meta: number; children: ReactNode }) {
  const k = meta ? lleva / meta : 0, l = 2 * Math.PI * 88, a = Math.min(1, k), b = Math.min(1, Math.max(0, k - 1))
  return <div className="aro-dia"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" /><circle className="va" cx="100" cy="100" r="88" style={{ strokeDasharray: l, strokeDashoffset: l * (1 - a), opacity: a > 0.004 ? 1 : 0 }} />{b > 0 && <circle className="pasa" cx="100" cy="100" r="88" style={{ strokeDasharray: l, strokeDashoffset: l * (1 - b) }} />}</svg><div>{children}</div></div>
}

/** Diario de comidas para dietas flexibles, híbridas o sin dieta: objetivo, lo que llevas y lo que queda */
export function Flexible({ f, ponF, tira }: { f: string; ponF: (f: string) => void; tira: ReactNode }) {
  const { d, x, soyPreparador } = useSujeto(), { avisar } = useMarco(), h = hoy(), puede = !soyPreparador && f <= h, futuro = !soyPreparador && f > h
  const [abre, ponA] = useState<{ comidaId?: string; edita?: Extra } | null>(null), [menu, ponM] = useState<Hueco | 'dia' | null>(null), [mas, ponMas] = useState(false), [cierra, ponCi] = useState(false)
  const dr = diario(x, f, d.alimentos), o = objetivo(x, f, d.alimentos), quedan = o ? Math.round(o.meta.kcal - dr.v.kcal) : 0, r = rutinaVigente(x, f), en = r && planDeHoy(r, f), notas = x.dieta?.contenido.notas
  const una = useUna(), pon = (es: Omit<Extra, 'id' | 'at'>[], texto: string) => una(async () => { if (!es.length) return; if (await guardarDia(d, x, f, { extras: es.map((e) => ({ ...e, id: nuevoId() })) })) { motor.destello(true); avisar(texto) } })
  const marcar = (c: Hueco) => { void guardarDia(d, x, f, { comida: [c.id, !c.hecha] }); if (!c.hecha) motor.destello(true) }
  const comer = (e: Extra) => { const { previsto: _p, at: _a, ...q } = e; void guardarDia(d, x, f, { extra: q }); motor.destello(true) }
  const ahora = horaYa(), dia = f === h ? 'Hoy' : f === sumar(h, -1) ? 'Ayer' : f === sumar(h, 1) ? 'Mañana' : `${DIAS[diaSemana(f) - 1]!} ${corta(f)}`
  const de = o && { excepcion: o.motivo || 'Objetivo de tu preparador para este día', fecha: o.tipo?.nombre ?? '', semana: o.tipo?.nombre ?? '', entreno: en ? `Entrenas ${en.nombre}` : 'Día de entreno', descanso: 'Día de descanso', base: en ? `Entrenas ${en.nombre}` : 'Objetivo diario', dieta: 'Según tu plan' }[o.de]
  const extra = (e: Extra, prev = false) => <li key={e.id} className={prev ? 'fila-mas previsto' : undefined}><button type="button" className="fila-boton" disabled={!puede && !futuro} onClick={() => ponA({ edita: e, ...(e.comidaId && { comidaId: e.comidaId }) })}><span className="crece">{e.nombre}<br /><span className="suave chica num">{[prev ? 'Previsto' : '', e.marca ?? '', cuantoDe(e, d.alimentos)].filter(Boolean).join(', ') || 'Apuntado a mano'}</span></span><span className="num fijo">{num(e.kcal, 0)}</span></button>{prev && puede && <button type="button" className="mando" aria-label={`Ya me he comido ${e.nombre}`} onClick={() => comer(e)}><Trazo n="bien" /></button>}</li>
  const hueco = (c: Hueco) => { const ant = puede && !c.extras.length && !c.previstos.length && !c.puesta && c.id ? anterior(x, f, c.id) : null, it = c.puesta ? dr.plan?.comidas.find((q) => q.id === c.id)?.items ?? [] : []; return (
    <section key={c.id || 'otras'} className={'apartado' + (c.puesta ? ' puesta' : '')} aria-label={c.nombre}>
      <header className="fila"><div className="crece"><h2>{c.nombre}</h2><p className="suave chica num">{c.puesta ? (c.hecha ? `${num(c.v.kcal, 0)} kcal` : `A las ${c.hora}, de tu plan`) : c.v.kcal > 0 ? `${num(c.v.kcal, 0)} kcal, ${num(c.v.p, 0)} g de proteína` : c.hora && `Sobre las ${c.hora}`}</p></div>
        {puede && !c.puesta && (c.extras.length > 0 || c.previstos.length > 0) && <button type="button" className="boton redondo" aria-label={`Más de ${c.nombre.toLowerCase()}`} onClick={() => ponM(c)}><Puntos /></button>}
        {c.puesta ? puede && <button type="button" className="casilla" role="checkbox" aria-checked={c.hecha} aria-label={`${c.nombre} hecha`} onClick={() => marcar(c)} /> : (puede || futuro) && c.id && <button type="button" className="mando" aria-label={`Añadir a ${c.nombre.toLowerCase()}`} onClick={() => ponA({ comidaId: c.id })}><Trazo n="mas" /></button>}</header>
      {it.length > 0 && <ul className="ingredientes">{it.map((i) => <li key={i.id} className="fila entre"><span>{d.alimentos.get(i.alimentoId)?.nombre}</span><span className="num fijo">{num(i.gramos, 0)} g</span></li>)}</ul>}
      {(c.extras.length > 0 || c.previstos.length > 0) && <ul className="lista">{c.extras.map((e) => extra(e))}{c.previstos.map((e) => extra(e, true))}</ul>}
      {ant && <button type="button" className="repite" onClick={() => void pon(ant.es.map(comoNuevo), `${c.nombre} repetida.`)}><Trazo n="cambio" /><span className="crece"><b>Lo mismo que {dicho(ant.fecha, h)}</b><br /><span className="suave chica recorta">{ant.es.map((e) => e.nombre).join(', ')}</span></span><span className="num fijo">{num(ant.es.reduce((a, e) => a + e.kcal, 0), 0)} kcal</span></button>}
    </section>) }
  const agua = x.ficha.metas?.agua, bebe = (v: number) => void guardarDia(d, x, f, { agua: Math.max(0, Math.round(((dr.agua ?? 0) + v) * 100) / 100) })
  const heroe = <>
    <header className="heroe-cab"><h1>{dia}</h1><p className="suave">{dr.plan?.libre ? soyPreparador ? 'Día libre: elige y apunta' : 'Día libre: come lo que quieras y apúntalo' : de ?? (soyPreparador ? 'Sin objetivo puesto' : futuro ? 'Deja preparado lo que vas a comer' : 'Apunta lo que comas y aquí se va sumando')}</p></header>
    <Aro lleva={dr.v.kcal} meta={o?.meta.kcal ?? 0}>{o ? <><b className="cifron"><Cuenta v={Math.abs(quedan)} /></b><span>{quedan >= 0 ? 'kcal por comer' : 'kcal de más'}</span></> : <><b className="cifron"><Cuenta v={Math.round(dr.v.kcal)} /></b><span>kcal comidas</span></>}</Aro>
    {o && <p className="heroe-pie centro num">Llevas {num(dr.v.kcal, 0)} de {num(o.meta.kcal, 0)}</p>}
    <dl className="macros">{MAC.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num">{num(dr.v[k], 0)}{o && <> <small>/ {num(o.meta[k], 0)} g</small></>}</dd>{o && <Barra pct={o.meta[k] ? (dr.v[k] / o.meta[k]) * 100 : 0} />}</div>)}</dl>
  </>
  return <>
    <Lamina titulo="Dieta" ancho={980} heroe={heroe}>
      <div className="pila ancha">
        <header className="pila">{tira}{puede&&<button type="button" className="boton" onClick={()=>ponA({})}>Buscar alimento</button>}</header>
        {!soyPreparador&&dr.plan&&<DespensaPlan key={f} comidas={dr.plan.comidas.filter(c=>dr.huecos.some(h=>h.id===c.id&&!h.puesta&&!h.extras.length&&h.previstos.length))}/>}
        <div className="apartados">{dr.huecos.map(hueco)}</div>
        {!soyPreparador && f >= h && o && (dr.hay || dr.huecos.some((c) => c.previstos.length)) && quedan >= 100 && <button type="button" className="boton lleno" onClick={() => ponCi(true)}>Completar lo que falta</button>}
        {puede && d.ampliado(x.id) && <section className="apartado" aria-label="Agua"><header className="fila"><div className="crece"><h2>Agua</h2><p className="suave chica num">{num(dr.agua ?? 0, 2)} l{agua ? ` de ${num(agua, 1)}` : ''}</p></div><button type="button" className="mando" aria-label="Quitar un vaso" disabled={!dr.agua} onClick={() => bebe(-0.25)}><Trazo n="menos" /></button><button type="button" className="mando" aria-label="Sumar un vaso de 250 ml" onClick={() => bebe(0.25)}><Trazo n="mas" /></button></header>{agua ? <Barra pct={((dr.agua ?? 0) / agua) * 100} /> : null}</section>}
        <section className="pila junta"><div className="fila entre"><h2>El resto de la etiqueta</h2><button type="button" className="enlace" aria-expanded={mas} onClick={() => ponMas(!mas)}>{mas ? 'Ocultar' : 'Ver'}</button></div>
          {mas && <><dl className="nutri">{MAS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num">{dr.v[k] === undefined ? 'Sin dato' : `${num(dr.v[k]!, 1)} g`}{k === 'fib' && o?.meta.fib ? ` de ${num(o.meta.fib, 0)}` : ''}</dd></div>)}</dl>{dr.cortos.some((k) => MAS.some(([m]) => m === k)) && <p className="suave chica">Son mínimos: no todos los alimentos traen estos datos.</p>}</>}
          {dr.cortos.some((k) => MAC.some(([m]) => m === k)) && <p className="suave chica">Algo de lo apuntado no dice todos sus macros: la suma real es algo mayor.</p>}</section>
        {puede && <button type="button" className="boton lleno" onClick={() => ponM('dia')}>Copiar o preparar días</button>}
        <Grafico que="calorias" />
        <IndicaDia f={f} dia={tipoEn(x, f)} />{notas && <section className="pila junta"><h2>Indicaciones</h2><p>{notas}</p></section>}
      </div>
    </Lamina>
    {(puede || futuro) && <button type="button" className="boton principal flota" onClick={() => { const id = deAhora(dr.huecos, f === h ? ahora : '00:00'); ponA(id ? { comidaId: id } : {}) }}><Trazo n="mas" />Apuntar</button>}
    {abre && <Apuntar f={f} {...abre} cerrar={() => ponA(null)} />}
    {cierra && <Completar f={f} huecos={dr.huecos} sitio={deAhora(dr.huecos, f === h ? ahora : '00:00')} cerrar={() => ponCi(false)} />}
    {menu && menu !== 'dia' && <DeToma c={menu} f={f} cerrar={() => ponM(null)} />}
    {menu === 'dia' && <Copiar f={f} ir={(q) => { ponF(q); scrollTo(0, 0) }} cerrar={() => ponM(null)} />}
  </>
}
const Puntos = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h.01M12 12h.01M18 12h.01" style={{ strokeWidth: 3, strokeLinecap: 'round' }} /></svg>

/** Guardar una comida para repetirla, llevarla a otro día o vaciarla */
function DeToma({ c, f, cerrar }: { c: Hueco; f: string; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), una = useUna(), [nombre, ponN] = useState(''), [otro, ponO] = useState(sumar(f, 1)), h = hoy(), es = [...c.extras, ...c.previstos], partes = es.flatMap((e) => aParte(e, d.alimentos) ?? [])
  return <Dialogo titulo={c.nombre} cerrar={cerrar}>
    <section className="pila junta"><h3>Guardarla para otro día</h3><label className="campo"><span>Nombre</span><input value={nombre} maxLength={80} placeholder="Desayuno de siempre" onChange={(e) => ponN(e.target.value)} /></label>
      {partes.length < es.length && <p className="suave chica">Lo apuntado a mano sin gramos no se puede guardar: entran {partes.length} de {es.length}.</p>}
      <button type="button" className="boton principal lleno" disabled={!nombre.trim() || !partes.length} onClick={() => void d.guardar('despensa', nuevoId(), x.id, { tipo: 'comida', nombre: nombre.trim(), partes, creado: new Date().toISOString() }).then((ok) => { if (ok) { avisar('Guardada. La tienes en «Míos».'); cerrar() } })}>Guardar comida</button></section>
    <section className="pila junta"><h3>Llevarla a otro día</h3><Fecha etiqueta="Día" v={otro} min={sumar(h, -14)} max={sumar(h, 30)} alCambiar={ponO} />
      <button type="button" className="boton lleno" disabled={!otro || otro === f} onClick={() => void una(() => guardarDia(d, x, otro, { extras: es.map((e) => ({ ...comoNuevo(e), id: nuevoId(), ...(otro > h && { previsto: true }) })) }).then((ok) => { if (ok) { avisar(otro > h ? 'Preparada. Ese día solo tendrás que marcarla.' : 'Copiada.'); cerrar() } }))}>Copiar</button></section>
    <button type="button" className="boton lleno peligro" onClick={() => void guardarDia(d, x, f, { extras: es.map(({ at: _, ...e }) => ({ ...e, borrada: true })) }).then((ok) => { if (ok) { avisar(`${c.nombre} vacía.`, { texto: 'Deshacer', hacer: () => void guardarDia(d, x, f, { extras: es.map(({ at: _, ...e }) => e) }) }); cerrar() } })}>Vaciar {c.nombre.toLowerCase()}</button>
  </Dialogo>
}
/** Traer aquí lo de otro día, o dejar este preparado en otro */
function Copiar({ f, ir, cerrar }: { f: string; ir: (f: string) => void; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), h = hoy(), [a, ponA] = useState(sumar(f, 1)), hoyEs = diario(x, f, d.alimentos).huecos.flatMap((c) => [...c.extras, ...c.previstos])
  const otros = x.dias.filter((q) => q.fecha !== f && q.fecha >= sumar(f, -30) && q.fecha <= h).reverse().map((q) => ({ f: q.fecha, es: diario(x, q.fecha, d.alimentos).huecos.flatMap((c) => c.extras) })).filter((q) => q.es.length).slice(0, 7)
  const una = useUna(), copia = (es: Extra[], en: string, texto: string) => una(async () => { if (await guardarDia(d, x, en, { extras: es.map((e) => ({ ...comoNuevo(e), id: nuevoId(), ...(en > h && { previsto: true }) })) })) { avisar(texto); cerrar() } })
  return <Dialogo titulo="Copiar o preparar días" cerrar={cerrar}>
    {otros.length > 0 && <section><h3>Traer aquí lo de otro día</h3><ul className="lista selector">{otros.map((q) => <li key={q.f}><button type="button" className="fila-boton" onClick={() => void copia(q.es, f, 'Día copiado.')}><span className="crece"><b>{DIAS[diaSemana(q.f) - 1]} {corta(q.f)}</b><br /><span className="suave chica recorta">{q.es.map((e) => e.nombre).join(', ')}</span></span><span className="num fijo">{num(q.es.reduce((s, e) => s + e.kcal, 0), 0)} kcal</span></button></li>)}</ul></section>}
    {hoyEs.length > 0 && <section className="pila junta"><h3>Llevar este día a otro</h3><Fecha etiqueta="Día" v={a} min={sumar(h, -14)} max={sumar(h, 30)} alCambiar={ponA} /><button type="button" className="boton principal lleno" disabled={!a || a === f} onClick={() => void copia(hoyEs, a, a > h ? 'Preparado. Ese día solo tendrás que marcarlo.' : 'Copiado.').then(() => ir(a))}>Copiar {hoyEs.length} {hoyEs.length === 1 ? 'cosa' : 'cosas'}</button></section>}
    {!otros.length && !hoyEs.length && <p className="suave">Cuando apuntes algún día, desde aquí podrás copiarlo entero.</p>}
  </Dialogo>
}
