import { useEffect, useState } from 'react'
import { Link, useSearch } from 'wouter'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import { aCentimos, acuerdo, alMes, CADA, cuotas, deudas, idCuota, masMeses, porMeses, renovaciones, resumen, sinApuntar, type Acuerdo, type Cuota, type CuotaDe, type Deuda, type Toca } from '../dominio/cuotas.ts'
import { aFecha, corta, hoy, sumar } from '../dominio/fechas.ts'
import { CUOTA, PLAN_COBRO } from '../dominio/notas.ts'
import { idSituacion, marcha, porHora, SIN_CUOTA, sinTarifa, situacion, TARIFA, type Situacion } from '../dominio/economia.ts'
import { dura, leerTiempos, porCliente } from './tiempos.ts'
import { useMarco } from '../ui/contexto.tsx'
import { Pliega } from '../ui/vista.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo, Fecha, Lamina, Segmento } from '../ui/piezas.tsx'
import { descargarMovimientos } from './movimientos.ts'
import './negocio.css'

const euros = (n: number, dec = n % 100 ? 2 : 0) => (n / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' as never }), mesLargo = (m: string) => aFecha(m + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }), mesCorto = (m: string) => aFecha(m + '-01').toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')
type Abre = { que: 'cuota'; q?: CuotaDe; pago?: boolean } | { que: 'acuerdo'; cliente: string } | { que: 'deuda'; cliente: string; vence: string } | { que: 'varios' } | null
/** Un aviso de pago trae de quién es y cuál: se abre ese, no la lista de todos */
const pedido = (q: string): Abre => { const p = new URLSearchParams(q), de = p.get('de'); return de && p.has('acuerdo') ? { que: 'acuerdo', cliente: de } : de ? { que: 'deuda', cliente: de, vence: p.get('vence') ?? '' } : null }
type Ve = 'mes' | 'vencidas' | 'clientes'

/** Quién paga, cuánto entra y qué falta por cobrar. Se apunta a mano: la app no mueve dinero ni avisa a nadie. */
export function Negocio() {
  const busca = useSearch(), d = useDatos(), { avisar } = useMarco(), ref = hoy(), [mes, ver] = useState(ref.slice(0, 7)), [ve, ponVe] = useState<Ve>('mes'), [abre, abrir] = useState<Abre>(() => pedido(busca)), [ocupado, ocupa] = useState(false), xs = d.atletas
  useEffect(() => { const p = pedido(busca); if (p) abrir(p) }, [busca])
  const qs = cuotas(xs), tot = resumen(qs, mes, ref), tocan = sinApuntar(xs, sumar(ref, -92), sumar(ref, 7)), meses = porMeses(xs, masMeses(mes + '-01', -5), 9, ref), tope = Math.max(1, ...meses.map((m) => m.cobrado + m.pendiente + m.previsto)), renuevan = renovaciones(xs, ref), sinAcuerdo = sinTarifa(xs), marcha_ = marcha(xs, ref), seg = porCliente(leerTiempos(d.usuario.id), mes), hora = porHora(xs, mes, leerTiempos(d.usuario.id).filter((t) => t.d.startsWith(mes)).reduce((a, t) => a + t.s, 0)), previsto = meses.find((m) => m.mes === mes)?.previsto ?? 0
  const lista = ve === 'vencidas' ? qs.filter((q) => !q.anulada && !q.cobro && q.vence < ref) : qs.filter((q) => q.vence.startsWith(mes) || q.cobro.startsWith(mes)), pon = (cliente: string, id: string, q: Cuota) => d.guardar('nota', id, cliente, { texto: JSON.stringify(q), at: new Date().toISOString() })
  const una = (f: () => Promise<unknown>) => { if (ocupado) return; ocupa(true); void f().finally(() => ocupa(false)) }
  const cobrar = (q: CuotaDe) => una(async () => { const { id, cliente, nombre, ...c } = q; if (await pon(cliente, id, { ...c, cobro: ref })) avisar(`Cobrado: ${euros(q.centimos)} de ${nombre}.`, { texto: 'Deshacer', hacer: () => void pon(cliente, id, c) }) })
  const apunta = (t: Toca, cobro = '') => pon(t.cliente, idCuota(t.cliente, t.vence), { centimos: t.centimos, vence: t.vence, cobro, concepto: t.concepto, anulada: false })
  // lo que falta, a la vista; lo cobrado, plegado con su suma
  const abiertasL = lista.filter((q) => !q.cobro && !q.anulada), hechasL = lista.filter((q) => q.cobro || q.anulada), fila = (q: CuotaDe) => { const tarde = !q.cobro && !q.anulada && q.vence < ref; return <li key={q.id} className="neg-fila"><button type="button" className="fila-boton" onClick={() => abrir({ que: 'cuota', q })}><span className="crece"><b>{q.nombre}</b><br /><span className="suave chica">{q.concepto}. {q.anulada ? 'Anulada' : q.cobro ? `Cobrada el ${corta(q.cobro)}` : `${tarde ? 'Venció' : 'Vence'} el ${corta(q.vence)}`}</span></span><b className={'num neg-importe' + (q.anulada ? ' tachado' : tarde ? ' oro' : '')}>{euros(q.centimos)}</b></button>{!q.cobro && !q.anulada && <button type="button" className="boton chico" disabled={ocupado} onClick={() => cobrar(q)}>Cobrada</button>}</li> }
  return <Lamina titulo="Negocio" ancho={1760}><div className="pila ancha">
    <header className="cab-pagina"><h1>Negocio</h1><div className="acciones-pagina"><button type="button" className="boton principal" disabled={!xs.length} onClick={() => abrir({ que: 'cuota', pago: true })}>Registrar un pago</button><button type="button" className="boton" disabled={!xs.length} onClick={() => abrir({ que: 'cuota' })}>Apuntar una cuota</button></div></header>
    {!xs.length ? <p className="suave">Cuando tengas clientes, aquí llevarás sus cuotas y sus renovaciones.</p> : <>
      <div className="neg-mes"><button type="button" className="boton redondo" aria-label="Mes anterior" onClick={() => ver(masMeses(mes + '-01', -1).slice(0, 7))}><Trazo n="atras" /></button><h2>{mesLargo(mes)}</h2><button type="button" className="boton redondo" aria-label="Mes siguiente" onClick={() => ver(masMeses(mes + '-01', 1).slice(0, 7))}><Trazo n="delante" /></button></div>
      <dl className="neg-cifras"><div><dt>Cobrado</dt><dd>{euros(tot.cobrado)}</dd></div><div><dt>Por cobrar este mes</dt><dd>{euros(tot.pendiente + previsto)}</dd></div><div className={tot.vencido ? 'pide' : ''}><dt>Vencido en total</dt><dd>{euros(tot.vencido)}</dd></div><div><dt>Si todos siguen, al mes</dt><dd>{euros(alMes(xs, ref))}</dd></div></dl>
      <figure className="neg-grafico"><ol>{meses.map((m) => <li key={m.mes}><button type="button" aria-pressed={m.mes === mes} aria-label={`${mesLargo(m.mes)}: ${euros(m.cobrado)} cobrados, ${euros(m.pendiente + m.previsto)} por cobrar`} onClick={() => ver(m.mes)}><span className="num">{m.cobrado + m.pendiente + m.previsto ? euros(m.cobrado || m.pendiente + m.previsto, 0) : ''}</span><span className="neg-barra">{m.pendiente + m.previsto > 0 && <i className="falta" style={{ height: `${((m.pendiente + m.previsto) / tope) * 100}%` }} />}{m.cobrado > 0 && <i style={{ height: `${(m.cobrado / tope) * 100}%` }} />}</span><b>{mesCorto(m.mes)}</b></button></li>)}</ol><figcaption className="fila chica"><span className="fijo"><i className="neg-clave" />Cobrado</span><span className="fijo"><i className="neg-clave falta" />Por cobrar o previsto</span></figcaption></figure>
      <div className="rev neg">
        <section className="pila"><Segmento nombre="Qué se ve" v={ve} op={[['mes', 'Este mes'], ['vencidas', 'Vencidas'], ['clientes', 'Clientes']]} alCambiar={ponVe} />
          {ve === 'clientes' ? <ul className="lista">{[...xs].sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es')).map((x) => { const a = acuerdo(x), deuda = resumen(cuotas([x]), '-', ref).vencido; return <li key={x.id}><button type="button" className="fila-boton" onClick={() => abrir({ que: 'acuerdo', cliente: x.id })}><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{a ? `${CADA[a.meses]}, desde el ${corta(a.desde)}${a.hasta ? ` hasta el ${corta(a.hasta)}` : ''}` : 'Sin acuerdo apuntado'}{deuda > 0 && `. Debe ${euros(deuda)}`}</span></span><b className="num neg-importe">{a ? euros(a.centimos) : ''}</b></button></li> })}</ul>
            : lista.length ? <>{abiertasL.length > 0 ? <ul className="lista">{abiertasL.map(fila)}</ul> : <p>Todo cobrado{mes === ref.slice(0, 7) ? ' por ahora' : ''}.</p>}{hechasL.length > 0 && <div className="pliegas"><Pliega t="Cobradas" n={hechasL.length} q={`${euros(hechasL.reduce((a, q) => a + (q.anulada ? 0 : q.centimos), 0))}. La última, ${[...hechasL].sort((a, b) => b.cobro.localeCompare(a.cobro))[0]!.nombre}.`}><ul className="lista">{hechasL.map(fila)}</ul></Pliega></div>}</>
            : <p className="suave">{ve === 'vencidas' ? 'Nadie te debe nada.' : 'Sin cuotas apuntadas este mes.'}</p>}
          {ve !== 'clientes' && lista.length > 0 && <div><button type="button" className="enlace" onClick={() => descargarMovimientos(lista, ref)}>Descargar esta lista en CSV</button><p className="suave chica">Lleva nombres y pagos: guárdala en un sitio privado.</p></div>}
          <div className="pliegas"><Pliega t="Cómo va" enAncho q={`${marcha_.clientes} ${marcha_.clientes === 1 ? 'cliente' : 'clientes'}${marcha_.medio ? `, ${euros(marcha_.medio)} de media` : ''}${marcha_.retencion ? `. Siguen ${marcha_.retencion.siguen} de los ${marcha_.retencion.de} de hace tres meses` : ''}.`}>
            <dl className="neg-cifras neg-va"><div><dt>Al mes, si todos siguen</dt><dd>{euros(marcha_.alMes)}</dd></div><div><dt>Media por cliente que paga</dt><dd>{marcha_.medio ? euros(marcha_.medio) : <small className="suave">Sin datos todavía</small>}</dd></div><div><dt>Siguen tras tres meses</dt><dd>{marcha_.retencion ? `${marcha_.retencion.siguen} de ${marcha_.retencion.de}` : <small className="suave">Hace falta un cliente de más de tres meses</small>}</dd></div><div><dt>Cobrado por hora registrada</dt><dd>{hora === null ? <small className="suave">Hace falta una hora medida</small> : euros(hora)}</dd></div></dl>
            <table className="tabla"><thead><tr><th>Mes</th><th>Altas</th><th>Bajas</th></tr></thead><tbody>{marcha_.meses.map((m) => <tr key={m.mes}><th scope="row">{mesLargo(m.mes)}</th><td className="num">{m.altas}</td><td className="num">{m.bajas}</td></tr>)}</tbody></table>
            {seg.length > 0 && <div className="pila junta"><h3>Tu tiempo en {mesLargo(mes)}</h3><ul className="lista">{seg.slice(0, 6).map((q) => <li key={q.x} className="fila entre" style={{ padding: '8px 0' }}><span>{xs.find((x) => x.id === q.x)?.ficha.nombre ?? 'Ya no está'}</span><span className="num suave">{dura(q.s)}</span></li>)}</ul></div>}
            <p className="suave chica">Las horas son las que mide la app al revisar en este dispositivo, no todas las que trabajas. Las altas salen de la fecha de la ficha; las bajas, de lo que marques tú.</p></Pliega></div>
        </section>
        <aside className="pila ancha">
          {tocan.length > 0 && <section className="pila junta"><h2>Toca apuntar</h2><p className="suave chica">Según lo acordado con cada uno, hasta dentro de una semana.</p><ul className="lista">{tocan.slice(0, 12).map((t) => <li key={t.cliente + t.vence} className="neg-fila"><span className="crece"><b>{t.nombre}</b><br /><span className="suave chica">{euros(t.centimos)}, {corta(t.vence)}</span></span><button type="button" className="boton chico" disabled={ocupado} onClick={() => una(() => apunta(t, ref))}>Cobrada</button></li>)}</ul><button type="button" className="boton" disabled={ocupado} onClick={() => una(async () => { let n = 0; for (const t of tocan) if (await apunta(t)) n++; else break; avisar(n === 1 ? 'Apuntada una cuota por cobrar.' : `Apuntadas ${n} cuotas por cobrar.`) })}>{tocan.length === 1 ? 'Apuntarla como pendiente' : `Apuntar las ${tocan.length} como pendientes`}</button></section>}
          {renuevan.length > 0 && <section className="pila junta"><h2>Renovaciones</h2><ul className="lista">{renuevan.map(({ x, a, vencido }) => <li key={x.id} className="neg-fila"><span className="crece"><b>{x.ficha.nombre}</b><br /><span className="suave chica">{vencido ? 'Terminó' : 'Termina'} el {corta(a.hasta!)}</span></span><Link className="boton chico" href={`/equipo/${x.id}/mensajes`}>Escribirle</Link><button type="button" className="boton chico" onClick={() => abrir({ que: 'acuerdo', cliente: x.id })}>Renovar</button></li>)}</ul></section>}
          {sinAcuerdo.length > 0 && <section className="pila junta"><h2>{sinAcuerdo.length === 1 ? 'Un cliente sin acuerdo' : `${sinAcuerdo.length} clientes sin acuerdo`}</h2><p className="suave chica">Apunta cuánto paga cada uno y cada cuánto, y la previsión saldrá sola. Si alguno no paga, dilo y deja de salir aquí.</p>{sinAcuerdo.length > 1 && <button type="button" className="boton" onClick={() => abrir({ que: 'varios' })}>Poner tarifa a varios</button>}<div className="fila envuelve">{sinAcuerdo.slice(0, 8).map((x) => <button key={x.id} type="button" className="boton chico" onClick={() => abrir({ que: 'acuerdo', cliente: x.id })}>{x.ficha.nombre}</button>)}</div></section>}
          <p className="suave chica">Solo lo ves tú. Aquí no se cobra ni se avisa a nadie. Si un cliente pide una copia de sus datos, sus cuotas van incluidas.</p>
        </aside>
      </div></>}
  </div>
    {abre?.que === 'cuota' && <UnaCuota key={abre.q?.id ?? 'nueva'} q={abre.q} pago={abre.pago} cerrar={() => abrir(null)} />}
    {abre?.que === 'deuda' && xs.some((x) => x.id === abre.cliente) && <UnaDeuda key={abre.cliente + abre.vence} cliente={abre.cliente} vence={abre.vence} cerrar={() => abrir(null)} otra={(q) => abrir(q)} />}
    {abre?.que === 'varios' && <Varios cerrar={() => abrir(null)} />}
    {abre?.que === 'acuerdo' && <UnAcuerdo key={abre.cliente} cliente={abre.cliente} cerrar={() => abrir(null)} />}
  </Lamina>
}
const Quien = ({ v, pon, fijo }: { v: string; pon: (v: string) => void; fijo?: boolean }) => { const d = useDatos(); return <label className="campo"><span>Cliente</span><select required value={v} disabled={fijo} onChange={(e) => pon(e.target.value)}><option value="">Elige un cliente</option>{[...d.atletas].sort((a, b) => a.ficha.nombre.localeCompare(b.ficha.nombre, 'es')).map((x) => <option key={x.id} value={x.id}>{x.ficha.nombre}</option>)}</select></label> }
const aTexto = (c?: number) => c ? (c / 100).toLocaleString('es-ES', { minimumFractionDigits: c % 100 ? 2 : 0, useGrouping: false }) : ''

function UnaCuota({ q, pago, cerrar }: { q?: CuotaDe | undefined; pago?: boolean | undefined; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), [c, ponC] = useState(q?.cliente ?? ''), [concepto, ponT] = useState(q?.concepto ?? 'Asesoría mensual'), [imp, ponI] = useState(aTexto(q?.centimos)), [vence, ponV] = useState(q?.vence ?? ref), [cobro, ponB] = useState(q?.cobro ?? (pago ? ref : '')), [doble, ponD] = useState(''), [ya, ponYa] = useState(false)
  const cent = aCentimos(imp), x = d.atletas.find((z) => z.id === c), abiertas = !q && x ? cuotas([x]).filter((z) => !z.cobro && !z.anulada) : []
  const guardar = async (cambio: Partial<Cuota> = {}) => {
    if (ya || !cent || !c || !concepto.trim()) return; const n: Cuota = { centimos: cent, concepto: concepto.trim(), vence: pago ? cobro || ref : vence, cobro, anulada: q?.anulada ?? false, ...cambio }, firma = c + JSON.stringify(n)
    if (!q && doble !== firma && x && cuotas([x]).some((z) => !z.anulada && z.centimos === cent && (z.vence === n.vence || (!!n.cobro && z.cobro === n.cobro)))) return ponD(firma)
    ponYa(true); if (await d.guardar('nota', q?.id ?? CUOTA + nuevoId(), c, { texto: JSON.stringify(n), at: new Date().toISOString() })) { avisar('Guardado.'); cerrar() } else ponYa(false)
  }
  return <Dialogo titulo={q ? q.nombre : pago ? 'Registrar un pago' : 'Apuntar una cuota'} cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
    <Quien v={c} fijo={!!q} pon={(v) => { ponC(v); const y = d.atletas.find((z) => z.id === v), a = y && acuerdo(y); if (a) { if (!imp) ponI(aTexto(a.centimos)); ponT(a.concepto) } }} />
    {pago && abiertas.length > 0 && <div className="pila junta"><p className="chica">Tiene {abiertas.length === 1 ? 'una cuota pendiente' : `${abiertas.length} cuotas pendientes`}. Si es una de estas, márcala como cobrada:</p>{abiertas.slice(0, 4).map((z) => <button key={z.id} type="button" className="boton" disabled={ya} onClick={() => { ponYa(true); const { id, cliente, nombre: _, ...r } = z; void d.guardar('nota', id, cliente, { texto: JSON.stringify({ ...r, cobro: ref }), at: new Date().toISOString() }).then((ok) => { if (ok) { avisar('Marcada como cobrada.'); cerrar() } else ponYa(false) }) }}>{euros(z.centimos)}, del {corta(z.vence)}</button>)}</div>}
    <label className="campo"><span>Importe en euros</span><input inputMode="decimal" required autoComplete="off" value={imp} aria-invalid={!!imp && !cent} onChange={(e) => ponI(e.target.value)} />{!!imp && !cent && <span className="error">Escribe solo la cantidad, por ejemplo 60 o 59,90.</span>}</label>
    <label className="campo"><span>Concepto</span><input required maxLength={100} value={concepto} onChange={(e) => ponT(e.target.value)} /></label>
    {!pago && <Fecha etiqueta="Vence el" v={vence} alCambiar={ponV} />}
    <Fecha etiqueta={pago ? 'Pagado el' : 'Cobrada el, si ya lo está'} max={ref} v={cobro} alCambiar={ponB} />
    {doble && <p role="alert">Ya hay un movimiento igual en esa fecha. Si es otro distinto, guárdalo otra vez.</p>}
    <button className="boton principal" disabled={ya || !cent || !c || !concepto.trim() || !(pago ? cobro : vence)}>{doble ? 'Guardar de todas formas' : 'Guardar'}</button>
    {q && <button type="button" className="enlace" disabled={ya} onClick={() => void guardar({ anulada: !q.anulada })}>{q.anulada ? 'Recuperar la cuota' : 'Anular: deja de contar, pero no se borra'}</button>}
  </form></Dialogo>
}
/** Un pago que falta, abierto desde su aviso: qué es, desde cuándo, y las cuatro cosas que se hacen con él */
function UnaDeuda({ cliente, vence, cerrar, otra }: { cliente: string; vence: string; cerrar: () => void; otra: (a: Abre) => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), x = d.atletas.find((z) => z.id === cliente)!, qs = deudas(x, ref), [ya, ponYa] = useState(''), [el, ponEl] = useState(ref), ult = cuotas([x]).filter((q) => q.cobro && !q.anulada).sort((a, b) => a.cobro.localeCompare(b.cobro)).at(-1)
  const pon = (q: Deuda, cobro: string) => { const { id, nueva: _, ...c } = q; return d.guardar('nota', id, cliente, { texto: JSON.stringify({ ...c, cobro }), at: new Date().toISOString() }) }
  // lo que no estaba apuntado se deshace borrándolo; lo que sí, dejándolo sin cobrar
  const cobrar = async (q: Deuda) => { if (ya) return; ponYa(q.id); if (await pon(q, el)) { avisar(`Cobrado: ${euros(q.centimos)} de ${x.ficha.nombre}.`, { texto: 'Deshacer', hacer: () => void (q.nueva ? d.borrar('nota', q.id) : pon(q, '')) }); if (qs.length === 1) cerrar() } ponYa('') }
  const una = (q: Deuda) => <li key={q.id} data-pedida={q.vence === vence || undefined}><div className="fila entre"><span className="crece"><b className="num neg-importe">{euros(q.centimos)}</b><br /><span className="suave chica">{q.concepto}. Venció el {corta(q.vence)}{q.nueva ? ', sin apuntar' : ''}</span></span>{!q.nueva && <button type="button" className="enlace chica" onClick={() => otra({ que: 'cuota', q: { id: q.id, centimos: q.centimos, vence: q.vence, cobro: q.cobro, concepto: q.concepto, anulada: q.anulada, cliente, nombre: x.ficha.nombre } })}>Corregir</button>}</div><button type="button" className="boton principal lleno" disabled={!!ya || !el} onClick={() => void cobrar(q)}>{el === ref ? 'Ya lo ha pagado' : `Pagado el ${corta(el)}`}</button></li>
  return <Dialogo titulo={x.ficha.nombre} cerrar={cerrar}><div className="pila neg-deuda">
    {qs.length ? <><ul>{qs.map(una)}</ul><Fecha etiqueta="Día del pago" max={ref} v={el} alCambiar={ponEl} /></> : <p className="grande">No debe nada.</p>}
    <p className="suave chica">{ult ? `Último pago apuntado: ${euros(ult.centimos)} el ${corta(ult.cobro)}.` : 'No hay pagos anteriores apuntados.'}</p>
    <div className="fila envuelve"><Link className="boton chico" href={`/equipo/${cliente}/mensajes`}>Escribirle</Link><button type="button" className="boton chico" onClick={() => otra({ que: 'acuerdo', cliente })}>Ver su acuerdo</button></div>
  </div></Dialogo>
}
/** Si paga o no, y si se ha dado de baja. No borra nada: ni sus datos, ni sus pagos, ni su acceso. */
function SuSituacion({ cliente, s, a, cerrar }: { cliente: string; s: Situacion; a: (Acuerdo & { id: string }) | null; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), [v, pon] = useState<string>(s.baja ? 'baja' : s.sin ?? ''), [el, ponEl] = useState(s.baja?.el ?? ref), [motivo, ponM] = useState(s.baja?.motivo ?? ''), igual = v === (s.baja ? 'baja' : s.sin ?? '') && el === (s.baja?.el ?? ref) && motivo === (s.baja?.motivo ?? '')
  const guarda = async () => {
    const n: Situacion = v === 'baja' ? { baja: { el, ...(motivo.trim() && { motivo: motivo.trim() }) } } : v ? { sin: v as keyof typeof SIN_CUOTA } : {}
    if (!await d.guardar('nota', idSituacion(cliente), cliente, { texto: JSON.stringify(n), at: new Date().toISOString() })) return
    // de baja, lo acordado termina ese día: no se siguen esperando cuotas
    if (v === 'baja' && a && (!a.hasta || a.hasta > el)) { const { id, ...r } = a; await d.guardar('nota', id, cliente, { texto: JSON.stringify({ ...r, hasta: el < r.desde ? r.desde : el }), at: new Date().toISOString() }) }
    avisar(v === 'baja' ? 'Baja apuntada. Sus datos y su acceso siguen igual.' : 'Guardado.'); cerrar()
  }
  return <section className="pila junta"><label className="campo"><span>Situación</span><select value={v} onChange={(e) => pon(e.target.value)}><option value="">Cliente en activo</option>{Object.entries(SIN_CUOTA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}<option value="baja">De baja</option></select></label>
    {v === 'baja' && <><Fecha etiqueta="Se fue el" v={el} max={ref} alCambiar={ponEl} /><label className="campo"><span>Motivo, si lo sabes</span><input maxLength={200} value={motivo} onChange={(e) => ponM(e.target.value)} /></label></>}
    {!igual && <button type="button" className="boton" disabled={v === 'baja' && !el} onClick={() => void guarda()}>Guardar la situación</button>}</section>
}
/** La misma tarifa a varios de una vez. Nadie viene marcado: hay familia, pruebas y cuentas propias que solo él sabe cuáles son. */
function Varios({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), xs = sinTarifa(d.atletas), [imp, ponI] = useState(''), [desde, ponD] = useState(hoy()), [si, ponS] = useState<Set<string>>(new Set()), [ya, ponYa] = useState(false), cent = aCentimos(imp)
  const guarda = async () => { ponYa(true); let n = 0; for (const x of xs.filter((q) => si.has(q.id))) if (await d.guardar('nota', PLAN_COBRO + x.id, x.id, { texto: JSON.stringify({ centimos: cent!, meses: 1, desde, concepto: 'Asesoría mensual' } satisfies Acuerdo), at: new Date().toISOString() })) n++; else break; avisar(`${n} ${n === 1 ? 'tarifa guardada' : 'tarifas guardadas'}. No se ha cobrado ni avisado a nadie.`); cerrar() }
  return <Dialogo titulo="Poner tarifa a varios" cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (!ya && cent && si.size && desde) void guarda() }}><p className="suave">Solo salen quienes no tienen acuerdo. Marca a quién se la pones. Al resto no se le toca nada.</p>
    <label className="campo"><span>Pagan al mes, en euros</span><input inputMode="decimal" required autoComplete="off" value={imp} aria-invalid={!!imp && !cent} onChange={(e) => ponI(e.target.value)} /></label><Fecha etiqueta="Primer pago el" v={desde} alCambiar={ponD} />
    <div className="pila junta">{xs.map((x) => <label key={x.id} className="marcar"><input type="checkbox" checked={si.has(x.id)} onChange={(e) => { const n = new Set(si); if (e.target.checked) n.add(x.id); else n.delete(x.id); ponS(n) }} /><i /><span>{x.ficha.nombre}<span className="suave chica">, desde el {corta(x.ficha.alta)}</span></span></label>)}</div>
    <button className="boton principal" disabled={ya || !cent || !si.size || !desde}>{si.size ? `Guardar ${si.size === 1 ? 'una tarifa' : `${si.size} tarifas`}` : 'Marca a alguien'}</button></form></Dialogo>
}
function UnAcuerdo({ cliente, cerrar }: { cliente: string; cerrar: () => void }) {
  const d = useDatos(), { avisar } = useMarco(), ref = hoy(), x = d.atletas.find((z) => z.id === cliente)!, a = acuerdo(x), s0 = situacion(x), nuevoHace = x.ficha.alta >= sumar(ref, -45), [imp, ponI] = useState(aTexto(a?.centimos ?? (nuevoHace ? TARIFA : undefined))), [meses, ponM] = useState<Acuerdo['meses']>(a?.meses ?? 1), [desde, ponD] = useState(a?.desde ?? ref), [hasta, ponH] = useState(a?.hasta ?? ''), [concepto, ponT] = useState(a?.concepto ?? 'Asesoría mensual'), [ya, ponYa] = useState(false), cent = aCentimos(imp), suyas = cuotas([x]).reverse()
  const mal = !!hasta && hasta < desde
  return <Dialogo titulo={x.ficha.nombre} cerrar={cerrar}><form className="pila" onSubmit={(e) => { e.preventDefault(); if (ya || !cent || mal) return; ponYa(true); const n: Acuerdo = { centimos: cent, meses, desde, concepto: concepto.trim() || 'Asesoría', ...(hasta && { hasta }) }; void d.guardar('nota', a?.id ?? PLAN_COBRO + cliente, cliente, { texto: JSON.stringify(n), at: new Date().toISOString() }).then((ok) => { if (ok) { avisar('Acuerdo guardado.'); cerrar() } else ponYa(false) }) }}>
    <label className="campo"><span>Paga, en euros</span><input inputMode="decimal" required autoComplete="off" value={imp} aria-invalid={!!imp && !cent} onChange={(e) => ponI(e.target.value)} />{!!imp && !cent && <span className="error">Escribe solo la cantidad, por ejemplo 60 o 59,90.</span>}</label>
    <label className="campo"><span>Cada cuánto</span><select value={meses} onChange={(e) => ponM(+e.target.value as Acuerdo['meses'])}>{Object.entries(CADA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    <Fecha etiqueta="Primer pago el" v={desde} alCambiar={ponD} />
    <Fecha etiqueta="Termina el, si tiene final" v={hasta} min={desde || undefined} alCambiar={ponH} />{mal && <p className="error" role="alert">El final no puede ser antes del primer pago.</p>}
    {a?.hasta && <button type="button" className="boton" onClick={() => { const n = Math.max(1, Math.round((Date.parse(a.hasta!) - Date.parse(a.desde)) / 2629800000)); ponH(masMeses(a.hasta!, n)) }}>Alargarlo lo mismo que duró</button>}
    <label className="campo"><span>Concepto</span><input maxLength={100} value={concepto} onChange={(e) => ponT(e.target.value)} /></label>
    <button className="boton principal" disabled={ya || !cent || mal || !desde}>Guardar acuerdo</button>
    {a && <button type="button" className="enlace" disabled={ya} onClick={() => { ponYa(true); void d.borrar('nota', a.id).then(() => { avisar('Acuerdo quitado. Las cuotas apuntadas siguen ahí.'); cerrar() }) }}>Quitar el acuerdo</button>}
    <SuSituacion cliente={cliente} s={s0} a={a} cerrar={cerrar} />
    {suyas.length > 0 && <section><h3>Sus cuotas</h3><ul className="lista">{suyas.slice(0, 12).map((q) => <li key={q.id} className="fila entre" style={{ padding: '9px 0' }}><span>{corta(q.vence)}<br /><span className="suave chica">{q.anulada ? 'Anulada' : q.cobro ? `Cobrada el ${corta(q.cobro)}` : 'Sin cobrar'}</span></span><b className="num">{euros(q.centimos)}</b></li>)}</ul></section>}
  </form></Dialogo>
}
