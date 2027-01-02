import { Auditoria } from './Auditoria.tsx'
import { balanceBloque, type Suerte } from '../dominio/renovar.ts'
import { OtrasSesiones } from './deporte/OtrasSesiones.tsx'
import { CopiaSemana } from './deporte/CopiaSemana.tsx'
import { VariantesDia } from './deporte/Variantes.tsx'
import { PautaEscrita } from './deporte/PautaEscrita.tsx'
import { MODALIDADES } from '../dominio/deporte/modalidades.ts'
import { delDia, esMulti } from '../dominio/deporte/agenda.ts'
import { pautaEn, resumenPauta } from '../dominio/deporte/tramos.ts'
import {Tabla} from './Tabla.tsx'
import {Energia} from './Energia.tsx'
import {Lote} from './Lote.tsx'
import {SemanaDieta} from './Planificacion.tsx'
import {mapa} from './planificacion.ts'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { descarga, dietaDe, diferencias, macros, macrosDia, nivelVolumen, volumenPrevisto } from '../dominio/analisis.ts'
import { FotoEj } from '../ui/FotoEj.tsx'
import { buscarEjercicios, equivalencia } from '../dominio/buscar.ts'
import { coccion, deMacros, modoDe } from '../dominio/nutricion.ts'
import { corta, DIAS, diaSemana, diasEntre, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { vetos } from '../dominio/completar.ts'
import { enCocina, equivalente, plural } from '../dominio/compra.ts'
import { IDS_MUSCULO, MUSCULOS, type Comida, type DiaRutina, type Dieta, type ItemDieta, type ItemRutina, type Meta, type Modo, type PautaSemana, type Plan, type Rutina, type SemanaBloque, type SeriePauta, type Tecnica, type TipoDia } from '../dominio/tipos.ts'
import { conBloque, conSemanas, desdeLunes, finBloque, itemEn, notaNoCuadra, pautaDe, pautaDescarga, ponerPauta, resumenItem, rutinaSemana, semanaBloque, semanasDe, sinBloque, TECNICAS, textoRir } from '../dominio/bloque.ts'
import { Semanas } from '../ui/Bloque.tsx'
import { GuardarPlantilla } from './Plantillas.tsx'
import { fotoDe, FOTOS, rutaFoto, SIN_FOTO } from '../dominio/fotos.ts'
import { Foto } from '../ui/Foto.tsx'
import { Comido } from './Comido.tsx'
import { Excepciones } from './Excepciones.tsx'
import { ComidaYCuerpo } from './Nutricion.tsx'
import { AjusteDatos } from './AjusteDatos.tsx'
import { MenuActivo } from './Menu.tsx'
import { Pedidos } from '../ui/Pedidos.tsx'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Pliega } from '../ui/vista.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { desliza, useRiel } from '../ui/movimiento.ts'
import { Ajuste, Confirmar, Dialogo, Fecha, Lamina, Numero, Segmento, Selector } from '../ui/piezas.tsx'

type Tipo = Plan['tipo']
const AsiLoVera = lazy(() => import('./deporte/AsiLoVera.tsx').then((m) => ({ default: m.AsiLoVera })))
const TraerPlan = lazy(() => import('./deporte/TraerPlan.tsx').then((m) => ({ default: m.TraerPlan })))
const TraerDieta = lazy(() => import('./TraerDieta.tsx').then((m) => ({ default: m.TraerDieta })))
const TraerRutina = lazy(() => import('./TraerRutina.tsx').then((m) => ({ default: m.TraerRutina })))
const VACIO = { rutina: (): Rutina => ({ nombre: 'Rutina nueva', dias: [{ id: nuevoId(), nombre: 'Día 1', dia: 1, items: [] }] }), dieta: (): Dieta => ({ nombre: 'Dieta nueva', dias: [{ id: nuevoId(), nombre: 'Todos los días', cuando: 'siempre', comidas: [] }] }) }
const cambiar = <T extends { id: string }>(xs: T[], id: string, c: Partial<T>) => xs.map((q) => q.id === id ? { ...q, ...c } : q)
const mover = <T,>(xs: T[], i: number, a: number) => { const n = [...xs]; if (a < 0 || a >= n.length) return xs; n.splice(a, 0, n.splice(i, 1)[0]!); return n }

export function EditorPlan({ tipo }: { tipo: Tipo }) {
  const { x } = useSujeto(), b = x.planes.findLast((p) => p.tipo === tipo && p.estado === 'borrador')
  return b ? <Borrador key={b.id} plan={b} /> : <Vigente tipo={tipo} />
}

/** Qué ha pasado con cada ejercicio en el bloque que acaba. Es lo que justifica cada cambio del borrador, y lo que funciona se queda. */
function DelBloque({ plan }: { plan: { basadoEn: string | null } }) {
  const { d, x } = useSujeto(), act = x.rutina && plan.basadoEn === x.rutina.id ? x.rutina : null, b = useMemo(() => act ? balanceBloque(x, act, d.ejercicios) : null, [act, x, d.ejercicios]); if (!b || b.xs.every((q) => q.pct === null)) return null
  const n = (k: Suerte['que']) => b.xs.filter((q) => q.que === k).length, cambian = b.xs.filter((q) => q.cambia), DICE = { sube: 'Sube', igual: 'Parado', baja: 'Baja', poco: 'Pocos datos', nunca: 'Sin hacer' }
  return <div className="pliegas"><Pliega t="Cómo ha ido el bloque que acaba" abierta={cambian.length > 0 || b.mira.length > 0} q={`Sube en ${n('sube')}, parado en ${n('igual')}, baja en ${n('baja')}${n('poco') ? `, pocos datos en ${n('poco')}` : ''}.`}>
    {b.mira.length > 0 && <ul className="pila junta">{b.mira.map((q) => <li key={q} className="ojo-con">{q}</li>)}</ul>}
    <table className="tabla"><thead><tr><th>Ejercicio</th><th>En el bloque</th><th>Qué propondría</th></tr></thead><tbody>{[...b.xs].sort((p, q) => Number(!!q.cambia) - Number(!!p.cambia)).map((q) => <tr key={q.ejercicioId}><th scope="row">{q.nombre}</th><td className="num">{DICE[q.que]}{q.pct !== null && ` ${q.pct > 0 ? '+' : ''}${num(q.pct, 1)} %`}</td><td>{q.cambia ?? 'Se queda igual'}</td></tr>)}</tbody></table>
    <p className="suave chica">Compara las dos primeras sesiones de cada ejercicio con las dos últimas. Hacen falta cuatro. Si el borrador lo preparó la app, ya lleva estos cambios; ningún ejercicio se sustituye solo.</p></Pliega></div>
}
/** Lo que ve ahora el atleta. Modificarlo crea un borrador: lo aprobado nunca se edita. */
function Vigente({ tipo }: { tipo: Tipo }) {
  const [, ir] = useLocation()
  const { d, x, base } = useSujeto(), act = tipo === 'rutina' ? x.siguiente ?? x.rutina : x.dieta, [copia, ponC] = useState(false), [hoja, ponHoja] = useState(false), [todo, ponTodo] = useState(false), [menu, ponMenu] = useState(false), rut = tipo === 'rutina' && act ? act.contenido as Rutina : null, aqui = rut ? semanaBloque(rut, hoy()) : null, [k, ponK] = useState(aqui?.k ?? 0), n1 = x.ficha.nombre.split(' ')[0]
  const crear = async (contenido: Rutina | Dieta, motivo = '', hasta = tipo === 'rutina' ? finBloque(contenido as Rutina) : undefined) => { const id = nuevoId(); return await d.guardar('plan', id, x.id, { tipo, estado: 'borrador', version: 0, motivo, contenido, basadoEn: act?.id ?? null, creado: new Date().toISOString(), ...(hasta && { hasta }) }) ? id : null }
  const otros = d.atletas.flatMap((q) => { const p = tipo === 'rutina' ? q.rutina : q.dieta; return p && q.id !== x.id ? [{ id: q.id, nombre: p.contenido.nombre, detalle: `${q.ficha.nombre}, ${q.ficha.fase}`, c: p.contenido }] : [] })
  const deNuevo = (c: Rutina | Dieta) => tipo === 'rutina' ? desdeLunes(c as Rutina, hoy()) : c, sig = rut?.bloque && [sumar(finBloque(rut)!, 1), lunes(hoy())].sort().at(-1)!
  const opciones: [string, string, () => void][] = [
    ...(x.inicial?.enviada ? [['Desde su cuestionario', 'La app la prepara con lo que ha respondido y te dice de dónde sale cada cosa.', () => ir(`${base}/alta`)] as [string, string, () => void]] : []),
    ...(tipo === 'rutina' ? [['Proponer de tu biblioteca', 'Un bloque de tus rutas, adaptado a sus días, su material y lo que ha contado.', () => ir(`${base}/proponer`)] as [string, string, () => void]] : []),
    ...x.planes.filter(p=>p.tipo===tipo&&p.estado==='anterior').sort((a,b)=>b.version-a.version).map(p=>['Recuperar versión '+p.version,p.contenido.nombre+'. Abre una copia como borrador para revisar.',()=>void crear(deNuevo(structuredClone(p.contenido)))] as [string,string,()=>void]),
    ...(rut && sig ? [['Preparar el siguiente bloque', `Parte de este y empieza el ${corta(sig)}. Cambias lo que quieras.`, () => void crear(desdeLunes(rut, hoy(), sig))] as [string, string, () => void]] : []),
    tipo === 'rutina' ? ['Traer un bloque de Excel', 'Tu hoja de entrenamiento, con todas sus semanas.', () => ponHoja(true)] as [string, string, () => void] : ['Traer una dieta de Excel', 'Tu plan nutricional, con los siete días.', () => ponHoja(true)],
    ...(tipo === 'rutina' ? [['Traer una planificación completa', 'Gimnasio, carrera, natación, pruebas y menú, desde un archivo JSON, Excel o CSV.', () => ponTodo(true)] as [string, string, () => void]] : []),
    ...d.plantillas.flatMap((p) => p.tipo === tipo ? [[p.nombre, 'Tu plantilla.', () => void crear(deNuevo(p.contenido))] as [string, string, () => void]] : []),
    ...(otros.length ? [[`Copiar la de otro atleta`, 'Y la adaptas a su caso.', () => ponC(true)] as [string, string, () => void]] : []),
    ...(rut ? [['Preparar una descarga', 'La de ahora con un 40 % menos de series y más margen.', () => void crear(descarga(rut), 'Semana de descarga: menos series y más margen para recuperar.')] as [string, string, () => void]] : []),
    ['Empezar en blanco', tipo === 'rutina' ? 'Días y ejercicios a mano, por semanas si quieres.' : 'Días y comidas a mano.', () => void crear(VACIO[tipo]())]]
  return (
    <Lamina titulo={tipo === 'rutina' ? 'Rutina' : 'Dieta'} ancho={1120}>
      <div className="pila ancha">
        <header className="cab-pagina"><div>{act ? <><h1>{act.contenido.nombre}</h1><p className="suave">Versión {act.version}, desde el {corta(act.aprobado!.slice(0, 10))}. {act.motivo}{act.hasta && ` ${diasEntre(hoy(), act.hasta) < 0 ? 'Caducó' : 'Dura hasta'} el ${corta(act.hasta)}.`}</p>{tipo === 'rutina' && x.siguiente && <p><b>Empieza el {corta(x.siguiente.contenido.bloque!.inicio)}.</b> Hasta entonces {n1} sigue con «{x.rutina!.contenido.nombre}», versión {x.rutina!.version}.</p>}<Link href={`${base}/revision/cambios`} className="enlace">Ver todas las versiones</Link></> : <><h1>Sin {tipo} activa</h1><p className="suave">{n1} no ve nada en {tipo === 'rutina' ? 'Entreno' : 'Dieta'} hasta que apruebes una.</p></>}</div><div className="acciones-pagina">
          {act && <button type="button" className="boton principal" onClick={() => void crear(act.contenido, '', act.hasta)}>Modificar la {tipo}</button>}
          <button type="button" className={'boton' + (act ? '' : ' principal')} onClick={() => ponMenu(true)}>{act ? `Empezar otra ${tipo}` : `Crear la ${tipo}`}</button>
        </div></header>
        {rut && <Semanas r={rut} k={k} pon={ponK} hoy={aqui} />}
        {rut && <div className="pliegas en-dos">{rutinaSemana(rut, k).dias.map((q, qi, qs) => <Pliega key={q.id} t={`${q.nombre}${q.dia ? `, ${DIAS[q.dia - 1]!.toLowerCase()}` : ''}`} enAncho abierta={qi === Math.max(0, qs.findIndex((z) => (z.dia ?? 0) >= diaSemana(hoy())))} q={`${q.items.length} ejercicios, ${q.items.reduce((a, z) => a + z.series, 0)} series: ${q.items.slice(0, 3).map((z, i) => { const nn = d.ejercicios.get(z.ejercicioId)?.nombre ?? ''; return i ? nn[0]?.toLowerCase() + nn.slice(1) : nn }).join(', ')}${q.items.length > 3 ? '…' : '.'}`}><ul className="lista">{q.items.map((i) => <li key={i.id} className="fila entre" style={{ padding: '10px 0' }}><FotoEj ej={d.ejercicios.get(i.ejercicioId)} /><span className="crece">{d.ejercicios.get(i.ejercicioId)?.nombre}<br /><span className="suave num chica">{resumenItem(i)}{i.tecnica && <span className="oro">, {TECNICAS[i.tecnica.tipo].nombre.toLowerCase()}</span>}</span></span></li>)}</ul></Pliega>)}</div>}
        {rut && !!rut.otras?.length && <section className="pila junta"><h2>Otras sesiones</h2><ul className="lista">{[...rut.otras].sort((a, b) => (a.dia ?? 9) - (b.dia ?? 9)).map((s) => { const p = pautaEn(s, rut.bloque ? k + 1 : null); return <li key={s.id} style={{ padding: '10px 0' }}><b>{s.nombre}</b>{s.dia && <span className="suave">, {DIAS[s.dia - 1]!.toLowerCase()}{s.hora && ` a las ${s.hora}`}</span>}<br /><span className="suave chica num">{p.libre ? 'Esta semana no toca' : resumenPauta(p, s.modalidad) || (p.minutos ? `${p.minutos} min` : '')}</span></li> })}</ul></section>}
        {act && tipo === 'dieta' && <AjusteDatos dieta={act.contenido as Dieta} crear={(c, m) => void crear(c, m, act.hasta)} />}
        {act && tipo === 'dieta' && <MenuActivo dieta={act.contenido as Dieta} />}
        {act && tipo === 'dieta' && modoDe(act.contenido as Dieta) !== 'cerrada' && <Excepciones />}
        {tipo === 'dieta' ? <><Comido /><ComidaYCuerpo /></> : <Pedidos />}
      </div>
      {copia && <Selector titulo={`Copiar una ${tipo}`} op={otros} elegir={(id) => void crear(deNuevo(otros.find((o) => o.id === id)!.c))} cerrar={() => ponC(false)} />}
      {menu && <Dialogo titulo={`${act ? 'Otra' : 'Crear la'} ${tipo}`} cerrar={() => ponMenu(false)}><p className="suave">Siempre se crea un borrador. {n1} no ve nada hasta que lo apruebes.</p><div className="opciones">{opciones.map(([t, q, hacer]) => <button key={t} type="button" onClick={() => { ponMenu(false); hacer() }}><b>{t}</b><span className="suave chica">{q}</span></button>)}</div></Dialogo>}
      {todo && <Suspense><TraerPlan cerrar={() => ponTodo(false)} /></Suspense>}
      {hoja && <Suspense>{tipo === 'rutina' ? <TraerRutina cerrar={() => ponHoja(false)} crear={crear} /> : <TraerDieta cerrar={() => ponHoja(false)} crear={crear} />}</Suspense>}
    </Lamina>
  )
}

function Borrador({ plan }: { plan: Plan & { id: string } }) {
  const { d, x } = useSujeto(), { avisarEnvio } = useMarco(), [ve, ponVe] = useState(false), [c, fijar] = useState(plan.contenido), [motivo, ponM] = useState(plan.motivo), [hasta, ponH] = useState(plan.hasta ?? ''), [guardado, ponG] = useState(true), [fuera, ponF] = useState(false), [ocupado, ponO] = useState(false), [plantilla, ponPl] = useState(false), [todos, ponT] = useState(false), [sem, ponSem] = useState(() => plan.tipo === 'rutina' ? semanaBloque(plan.contenido as Rutina, hoy())?.k ?? 0 : 0)
  const atras=useRef<{c:typeof c;hasta:string}[]>([]), delante=useRef<typeof atras.current>([])
  const ponC=(nuevo:typeof c)=>{
    atras.current=[...atras.current.slice(-29),{c,hasta}]
    delante.current=[]
    fijar(nuevo)
  }
  const mover=(deshacer:boolean)=>{
    const anterior=(deshacer?atras:delante).current.pop()
    if(!anterior)return
    const destino=deshacer?delante:atras
    destino.current.push({c,hasta})
    fijar(anterior.c);ponH(anterior.hasta)
  }
  // Ctrl+Z en toda la pantalla, menos mientras se escribe: ahí manda el del propio campo
  const teclas = useRef(mover); teclas.current = mover
  useEffect(() => { const f = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement).closest?.('input, textarea, select') || document.querySelector('dialog[open]')) return; e.preventDefault(); teclas.current(!e.shiftKey) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const base = x.planes.find((p) => p.id === plan.basadoEn)?.contenido ?? null, act = plan.tipo === 'rutina' ? x.siguiente ?? x.rutina : x.dieta, n1 = x.ficha.nombre.split(' ')[0], decision = useRef<HTMLElement>(null)
  // Se guarda solo, medio segundo después del último cambio y también al salir de la pantalla
  const vivo = useRef({ c, motivo, hasta, sucio: false, cerrado: false }); vivo.current.c = c; vivo.current.motivo = motivo; vivo.current.hasta = hasta
  const guardar = useCallback((cambios?: string[]) => { vivo.current.sucio = false; const { id: _i, ...p } = plan; return d.guardar('plan', plan.id, x.id, { ...p, contenido: vivo.current.c, motivo: vivo.current.motivo, hasta: vivo.current.hasta || undefined, ...(cambios && { cambios }) }) }, [d, plan.id, x.id]) // eslint-disable-line
  const primera = useRef(true)
  useEffect(() => { if (primera.current) { primera.current = false; return } vivo.current.sucio = true; ponG(false); const h = setTimeout(() => { if (vivo.current.sucio && !vivo.current.cerrado) void guardar().then((ok) => ponG(ok)) }, 500); return () => clearTimeout(h) }, [c, motivo, hasta, guardar])
  useEffect(() => { const f = () => { if (vivo.current.sucio && !vivo.current.cerrado) void guardar() }; addEventListener('pagehide', f); return () => { removeEventListener('pagehide', f); f() } }, [guardar])
  const cs = useMemo(() => [...diferencias(base, c, plan.tipo, d.ejercicios, d.alimentos), ...(base && (act?.hasta ?? '') !== hasta ? [hasta ? `Dura hasta el ${corta(hasta)}` : 'Sin fecha de fin'] : [])], [base, c, plan.tipo, d.ejercicios, d.alimentos, act?.hasta, hasta])
  const aprobar = async () => { ponO(true); vivo.current.cerrado = true; if (await guardar(cs.slice(0, 60).map((q) => q.slice(0, 300))) && await d.aprobar(plan.id)) avisarEnvio(`${plan.tipo === 'rutina' ? 'Rutina' : 'Dieta'} aprobada. ${plan.tipo === 'rutina' && act && (c as Rutina).bloque && (c as Rutina).bloque!.inicio > hoy() ? `${n1} la empieza el ${corta((c as Rutina).bloque!.inicio)}` : `${n1} ya la tiene`}.`); else { vivo.current.cerrado = false; ponO(false) } }
  const lleno = plan.tipo === 'rutina' ? (c as Rutina).dias.some((q) => q.items.length) || !!(c as Rutina).otras?.length : (c as Dieta).dias.some((q) => ((q.libre || modoDe(c as Dieta) !== 'cerrada') && q.meta) || q.comidas.some((m) => m.items.length || m.libre)), falta = !lleno ? 'Añade contenido antes de aprobar' : motivo.trim().length < 8 ? 'Escribe el motivo para aprobar' : base && !cs.length ? 'Todavía no hay cambios' : ''
  const irADecidir = () => { decision.current?.scrollIntoView({ behavior: desliza(), block: 'start' }); decision.current?.querySelector('textarea')?.focus({ preventScroll: true }) }
  return (
    <Lamina titulo={`Borrador de ${plan.tipo}`} ancho={1480} pie={<div className="fila"><span className="crece suave chica" role="status">{guardado ? 'Borrador guardado.' : 'Guardando.'} {cs.length ? `${cs.length} ${cs.length === 1 ? 'cambio' : 'cambios'}` : 'Sin cambios'}</span>{plan.tipo === 'rutina' && <button type="button" className="boton chico" onClick={() => ponVe(true)}>Así lo verá</button>}<button type="button" className="boton chico" onClick={irADecidir}>Revisar y aprobar</button></div>}>
      {ve && <Suspense><AsiLoVera plan={plan} r={c as Rutina} cerrar={() => ponVe(false)} /></Suspense>}
      <div className="dos lado editor">
        <div className="pila ancha">
          <header className="pila"><div className="fila entre cab-borrador"><p className="suave crece">Borrador. {n1} {act ? `sigue viendo la versión ${act.version}` : 'todavía no ve nada'}.</p><div className="fila"><button type="button" className="boton chico" title="Ctrl + Z" disabled={!atras.current.length||ocupado} onClick={()=>mover(true)}>Deshacer</button><button type="button" className="boton chico" title="Ctrl + Mayús + Z" disabled={!delante.current.length||ocupado} onClick={()=>mover(false)}>Rehacer</button></div></div>
            <label className="campo"><span>Nombre</span><input value={c.nombre} maxLength={80} onChange={(e) => ponC({ ...c, nombre: e.target.value })} /></label></header>
          {plan.tipo === 'rutina' && <DelBloque plan={plan} />}
          {plan.tipo === 'dieta' && <SemanaDieta c={c as Dieta} />}
          {plan.tipo === 'rutina' ? <Rutina_ c={c as Rutina} pon={ponC} k={Math.min(sem, semanasDe(c as Rutina) - 1)} ponK={ponSem} ponHasta={ponH} /> : <Dieta_ c={c as Dieta} pon={ponC} />}
          <label className="campo"><span>Indicaciones generales</span><textarea value={c.notas ?? ''} maxLength={2000} onChange={(e) => ponC({ ...c, notas: e.target.value || undefined })} /></label>
        </div>
        <aside className="pila ancha">
          <section className="pila" ref={decision}><h2>{base ? 'Qué cambia' : 'Qué incluye'}</h2>{cs.length ? <><ul className="cambios">{(todos ? cs : cs.slice(0, 6)).map((q) => <li key={q}>{q}</li>)}</ul>{cs.length > 6 && <button type="button" className="enlace" aria-expanded={todos} onClick={() => ponT(!todos)}>{todos ? 'Ver menos' : `Ver los ${cs.length} cambios`}</button>}</> : <p className="suave">Nada todavía.</p>}
            <label className="campo"><span>Motivo. Lo leerá {n1}</span><textarea value={motivo} maxLength={1000} onChange={(e) => ponM(e.target.value)} placeholder="Por qué haces este cambio" /></label>{!motivo.trim() && cs.length > 0 && <button type="button" className="enlace" onClick={() => ponM(`${cs.slice(0, 4).join('. ')}${cs.length > 4 ? `. Y ${cs.length - 4} cambios más` : ''}.`.slice(0, 1000))}>Empezar con lo que cambia</button>}
            <Fecha etiqueta="Dura hasta, si quieres que te avise para renovarla" min={hoy()} v={hasta} alCambiar={(q) => {if(q!==hasta){ponC(c);ponH(q)}}} />
            <Auditoria tipo={plan.tipo} plan={c}/>
            <button type="button" className="boton principal lleno" disabled={!!falta || ocupado} onClick={() => void aprobar()}>{falta || `Aprobar ${plan.tipo}`}</button>
            <button type="button" className="boton lleno" disabled={!lleno} onClick={() => ponPl(true)}>Guardar como plantilla</button>
            <button type="button" className="boton lleno peligro" onClick={() => ponF(true)}>Descartar borrador</button></section>
          {plan.tipo === 'rutina' && <Volumen c={c as Rutina} k={Math.min(sem, semanasDe(c as Rutina) - 1)} pon={ponSem} />}
        </aside>
      </div>
      {plantilla && <GuardarPlantilla tipo={plan.tipo} contenido={c} cerrar={() => ponPl(false)} />}
      {fuera && <Confirmar titulo="Descartar borrador" texto={act ? `${n1} se queda con la versión ${act.version}. Pierdes los cambios de este borrador.` : 'Pierdes este borrador.'} boton="Descartar" cerrar={() => ponF(false)} hacer={() => { vivo.current.cerrado = true; return d.descartar(plan.id) }} />}
    </Lamina>
  )
}

/** Series por grupo frente a su objetivo. En un bloque, semana a semana. */
function Volumen({ c, k, pon }: { c: Rutina; k: number; pon: (k: number) => void }) {
  const { d, x } = useSujeto(), [todas, abrir] = useState(false), n = semanasDe(c), vs = useMemo(() => Array.from({ length: n }, (_, w) => volumenPrevisto(rutinaSemana(c, w), d.ejercicios)), [c, n, d.ejercicios]), v = vs[k]!, ms = IDS_MUSCULO.filter((m) => vs.some((q) => q[m] > 0) || x.ficha.volumen[m])
  if (!ms.length) return null
  const fuera = (q: number, o?: [number, number], baja?: boolean) => { const z = nivelVolumen(q, o); return o && (z === 'alto' || (!baja && (z === 'bajo' || z === 'nada'))) ? 'fuera' : '' }
  const metas = ms.filter((m) => x.ficha.volumen[m]), dentro = metas.filter((m) => !fuera(v[m], x.ficha.volumen[m], c.bloque?.semanas[k]?.descarga)).length
  return <section className="pila junta"><div className="fila entre"><h2 className="crece">Series por semana</h2>{n > 1 && <button type="button" className="enlace" onClick={() => abrir(true)}>Las {n} semanas</button>}</div>
    <p className="suave chica">{n > 1 && `Semana ${k + 1}. `}{metas.length ? `${dentro} de ${metas.length} grupos dentro de su objetivo.` : 'Sin objetivos puestos en su ficha.'}</p>
    <ul className="volumen-ya">{ms.map((m) => { const o = x.ficha.volumen[m], z = fuera(v[m], o, c.bloque?.semanas[k]?.descarga); return <li key={m}><span className="crece">{MUSCULOS[m].nombre}</span><b className={'num ' + z}>{num(v[m])}</b><span className="suave num">{o ? `${o[0]}–${o[1]}` : ''}</span></li> })}</ul>
    {todas && <Dialogo titulo="Series por semana" cerrar={() => abrir(false)}><div className="ancho-libre" tabIndex={0} role="region" aria-label="Series de cada grupo por semana"><table className="volumen"><thead><tr><th>Grupo</th>{vs.map((_, w) => <th key={w}><button type="button" aria-pressed={w === k} aria-label={`Ver la semana ${w + 1}`} onClick={() => pon(w)}>{w + 1}</button></th>)}<th>Objetivo</th></tr></thead>
      <tbody>{ms.map((m) => { const o = x.ficha.volumen[m]; return <tr key={m}><th scope="row">{MUSCULOS[m].nombre}</th>{vs.map((q, w) => <td key={w} className={(w === k ? 'aqui ' : '') + fuera(q[m], o, c.bloque?.semanas[w]?.descarga)}>{q[m] ? num(q[m]) : '–'}</td>)}<td className="suave">{o ? `${o[0]}–${o[1]}` : ''}</td></tr> })}</tbody></table></div></Dialogo>}
  </section>
}

function Dias<T extends { id: string; nombre: string }>({ dias, sel, elegir, anadir, libre, max }: { libre?: () => void; dias: T[]; sel: string; elegir: (id: string) => void; anadir: () => void; max: number }) {
  return <div className="dias" role="group" aria-label="Días">{dias.map((q) => <button key={q.id} type="button" className="boton chico" aria-pressed={q.id === sel} onClick={() => elegir(q.id)}>{q.nombre}</button>)}{dias.length < max && <button type="button" className="boton chico" onClick={anadir}>Añadir día</button>}{libre && dias.length < max && <button type="button" className="boton chico" onClick={libre}>Añadir día libre</button>}</div>
}

/** Duración, objetivo de cada semana y a cuáles afecta lo que se cambie */
function Bloque({ c, pon, k, ponK, sigue, ponSigue, ponHasta, varios }: { varios: ReactNode; c: Rutina; pon: (c: Rutina) => void; k: number; ponK: (k: number) => void; sigue: boolean; ponSigue: (s: boolean) => void; ponHasta: (f: string) => void }) {
  const [abierto, abrir] = useState(false), [fuera, ponF] = useState(false), b = c.bloque, n = b?.semanas.length ?? 6, baja = !!b?.semanas.at(-1)?.descarga
  const riel = useRiel<HTMLDivElement>(`${sigue} ${k} ${n}`)
  const fija = (n2: number, ini: string, d2: boolean) => { pon(conBloque(c, n2, lunes(ini), d2)); ponHasta(sumar(lunes(ini), n2 * 7 - 1)); if (k >= n2) ponK(n2 - 1) }
  const ps = (q: Partial<SemanaBloque>) => pon({ ...c, bloque: { ...b!, semanas: b!.semanas.map((s, i) => i === k ? { ...s, ...q } : s) } })
  if (!b) return <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => { fija(6, hoy(), true); ponK(0); abrir(true) }}>Planificar por semanas</button>{varios}</div>
  return <div className="pila">
    <Semanas r={c} k={k} pon={ponK} hoy={semanaBloque(c, hoy())} rir={mapa(c).map((f) => f.rango)} />
    <div className="pila junta"><span className="suave chica" id="alcance">Lo que cambies en series, repeticiones, RIR y técnicas vale para</span><div className="segmento" role="group" aria-labelledby="alcance" ref={riel}><i className="corre" aria-hidden="true" /><button type="button" aria-pressed={!sigue || k === n - 1} onClick={() => ponSigue(false)}>Solo la semana {k + 1}</button><button type="button" aria-pressed={sigue && k < n - 1} disabled={k === n - 1} onClick={() => ponSigue(true)}>De aquí en adelante</button></div>{sigue && baja && k < n - 1 && <span className="suave chica">La descarga no se toca.</span>}</div>
    <div className="fila envuelve"><button type="button" className="boton chico" aria-expanded={abierto} onClick={() => abrir(!abierto)}>{abierto ? 'Cerrar los ajustes del bloque' : 'Ajustar el bloque'}</button>{varios}</div>
    {abierto && <div className="pila detalle">
      <div className="ajustes"><Ajuste nombre="Semanas" v={n} min={baja ? 2 : 1} max={16} alCambiar={(q) => fija(q, b.inicio, baja)} /></div>
      <Fecha etiqueta="Empieza la semana del" v={b.inicio} alCambiar={(q) => { if (q) fija(n, q, baja) }} />
      <label className="marcar"><input type="checkbox" checked={baja} disabled={n < 2} onChange={(e) => fija(n, b.inicio, e.target.checked)} /><i /><span><b>Acabar con una descarga</b><br /><span className="suave chica">Un 40 % menos de series, dos repeticiones más en reserva y sin técnicas. Luego la retocas.</span></span></label>
      <label className="campo"><span>Objetivo de la semana {k + 1}</span><input value={b.semanas[k]?.nombre ?? ''} maxLength={60} placeholder="Subir repeticiones" onChange={(e) => ps({ nombre: e.target.value || undefined })} /></label>
      <label className="campo"><span>Qué quieres que tenga en cuenta esa semana</span><textarea value={b.semanas[k]?.nota ?? ''} maxLength={300} onChange={(e) => ps({ nota: e.target.value || undefined })} /></label>
      <button type="button" className="enlace" style={{ justifySelf: 'start' }} onClick={() => ponF(true)}>Dejar de ir por semanas</button></div>}
    {fuera && <Confirmar titulo="Dejar de ir por semanas" texto={`La rutina se queda con lo que pone en la semana ${k + 1}, siempre igual. Se pierde lo de las demás.`} boton="Quitar las semanas" cerrar={() => ponF(false)} hacer={() => { pon(sinBloque(c, k)); ponK(0) }} />}
  </div>
}

/** Series, repeticiones, RIR y técnica de un ejercicio en una semana. Todas iguales o una a una. */
function Pauta({ p, pon, bloque }: { p: PautaSemana; pon: (p: PautaSemana) => void; bloque: boolean }) {
  const s = p.series, a = s[0] ?? { repMin: 8, repMax: 12, rir: 2 }, iguales = s.every((q) => JSON.stringify(q) === JSON.stringify(a)), [uno, ponUno] = useState(!iguales || !!a.rirMax || !!a.amrap)
  const riel = useRiel<HTMLDivElement>(`${uno} ${s.length > 0}`)
  const todas = (q: Partial<SeriePauta>) => pon({ ...p, series: s.map((z) => ({ ...z, ...q })) }), una = (i: number, q: Partial<SeriePauta>) => pon({ ...p, series: s.map((z, w) => w === i ? { ...z, ...q } : z) })
  const cuantas = (n: number) => pon({ ...p, series: Array.from({ length: n }, (_, i) => s[i] ?? s.at(-1) ?? a), ...(!n && { tecnica: undefined }) })
  return <>
    <div className="ajustes"><Ajuste nombre="Series" v={s.length} min={bloque ? 0 : 1} max={12} alCambiar={cuantas} />
      {!uno && s.length > 0 && <><Ajuste nombre="RIR" v={a.rir} max={6} alCambiar={(rir) => todas({ rir })} />
        <Ajuste nombre="Reps mínimas" v={a.repMin} min={1} max={60} alCambiar={(repMin) => todas({ repMin, repMax: Math.max(repMin, a.repMax) })} /><Ajuste nombre="Reps máximas" v={a.repMax} min={1} max={60} alCambiar={(repMax) => todas({ repMax, repMin: Math.min(repMax, a.repMin) })} /></>}</div>
    {!s.length && <p className="suave">Esta semana no toca.</p>}
    {s.length > 0 && <div className="segmento" role="group" aria-label="Cómo son las series" ref={riel}><i className="corre" aria-hidden="true" /><button type="button" aria-pressed={!uno} onClick={() => { ponUno(false); todas({ repMin: a.repMin, repMax: a.repMax, rir: a.rir, rirMax: undefined, amrap: undefined }) }}>Todas iguales</button><button type="button" aria-pressed={uno} onClick={() => ponUno(true)}>Serie a serie</button></div>}
    {uno && s.length > 0 && <table className="serie-a-serie"><thead><tr><th>Serie</th><th>Reps</th><th>RIR</th><th><abbr title="Todas las repeticiones posibles">Máx.</abbr></th></tr></thead><tbody>{s.map((q, i) => <tr key={i}><th scope="row">{i + 1}</th>
      <td>{q.amrap ? <span className="suave">Las que salgan</span> : <Rango a={q.repMin} b={q.repMax} min={1} max={60} nombre={`Repeticiones de la serie ${i + 1}`} pon={(repMin, repMax) => una(i, { repMin, repMax })} />}</td>
      <td>{q.amrap ? <span className="suave">–</span> : <Rango a={q.rir} b={q.rirMax ?? q.rir} min={0} max={6} nombre={`RIR de la serie ${i + 1}`} pon={(rir, m) => una(i, { rir, rirMax: m > rir ? m : undefined })} />}</td>
      <td><button type="button" className="casilla" role="checkbox" aria-checked={!!q.amrap} aria-label={`Serie ${i + 1} al máximo`} onClick={() => una(i, q.amrap ? { amrap: undefined, repMin: 8, repMax: 12, rir: 1 } : { amrap: true, repMin: 1, repMax: 60, rir: 0, rirMax: undefined })} /></td></tr>)}</tbody></table>}
    {s.length > 0 && <div className="rejilla"><label className="campo"><span>Técnica en la última serie</span><select value={p.tecnica?.tipo ?? ''} onChange={(e) => pon({ ...p, tecnica: e.target.value ? { tipo: e.target.value as Tecnica } : undefined })}><option value="">Ninguna</option>{Object.entries(TECNICAS).map(([id, t]) => <option key={id} value={id}>{t.nombre}</option>)}</select></label>
      {p.tecnica && <label className="campo"><span>Cómo</span><input value={p.tecnica.detalle ?? ''} maxLength={80} placeholder={TECNICAS[p.tecnica.tipo].detalle} onChange={(e) => pon({ ...p, tecnica: { tipo: p.tecnica!.tipo, ...(e.target.value && { detalle: e.target.value }) } })} /></label>}</div>}
  </>
}
/** «8–12»: se escribe como se dice */
function Rango({ a, b, min, max, nombre, pon }: { a: number; b: number; min: number; max: number; nombre: string; pon: (a: number, b: number) => void }) {
  const ver = a === b ? `${a}` : `${a}–${b}`, [t, ponT] = useState<string | null>(null)
  const lee = (q: string) => { const m = q.match(/^\s*(\d{1,2})(?:\s*[-–a ]\s*(\d{1,2}))?\s*$/); if (!m) return null; const x = +m[1]!, y = +(m[2] ?? m[1]!); return x >= min && y <= max && x <= y ? [x, y] as const : null }
  return <input className="entrada" aria-label={nombre} aria-invalid={t !== null && !lee(t)} autoComplete="off" value={t ?? ver} onFocus={(e) => { ponT(ver); e.target.select() }} onChange={(e) => { ponT(e.target.value); const r = lee(e.target.value); if (r) pon(...r) }} onBlur={() => ponT(null)} />
}

function Rutina_({ c, pon, k, ponK, ponHasta }: { c: Rutina; pon: (c: Rutina) => void; k: number; ponK: (k: number) => void; ponHasta: (f: string) => void }) {
  const { d } = useSujeto(), [sel, ponS] = useState(c.dias[0]?.id ?? ''), dia = c.dias.find((q) => q.id === sel) ?? c.dias[0], [ab, abrir] = useState<string | null>(null), [busca, ponB] = useState<string | null>(null), [sigue, ponSigue] = useState(true), n = semanasDe(c)
  const pd = (q: Partial<DiaRutina>) => pon({ ...c, dias: cambiar(c.dias, dia!.id, q) }), pi = (id: string, q: Partial<ItemRutina>) => pd({ items: cambiar(dia!.items, id, q) })
  const pp = (i: ItemRutina, p: PautaSemana) => pd({ items: dia!.items.map((q) => q.id === i.id ? ponerPauta(c, i, k, sigue, p) : q) })
  const nuevoDia = () => { const id = nuevoId(), usados = c.dias.map((q) => q.dia); pon({ ...c, dias: [...c.dias, { id, nombre: `Día ${c.dias.length + 1}`, dia: [1, 2, 3, 4, 5, 6, 7].find((q) => !usados.includes(q)) ?? null, items: [] }] }); ponS(id) }
  const op = [...d.ejercicios.values()].map((e) => ({ id: e.id, nombre: e.nombre, detalle: `${e.primarios.map((m) => MUSCULOS[m].nombre).join(', ')}. ${e.equipo}` })).sort((a, b) => a.nombre.localeCompare(b.nombre))
  // al cambiar uno, delante los que trabajan lo mismo
  const sale = d.ejercicios.get(dia?.items.find((i) => i.id === busca)?.ejercicioId ?? ''), orden = sale ? op.filter((o) => o.id !== sale.id).map((o) => ({ o, k: equivalencia(sale, d.ejercicios.get(o.id)!) })).sort((a, b) => b.k - a.k).map((q) => q.o) : op
  const elegir = (id: string) => { if (busca === 'nuevo') { const q: ItemRutina = { id: nuevoId(), ejercicioId: id, series: 3, repMin: 8, repMax: 12, rir: 2, descanso: 120 }; pd({ items: [...dia!.items, c.bloque ? conSemanas(q, c.bloque.semanas.map((s) => s.descarga ? pautaDescarga(pautaDe(q)) : pautaDe(q))) : q] }); abrir(q.id) } else pi(busca!, { ejercicioId: id }) }
  // El vídeo se pide toda la rutina o, en un bloque, solo las semanas que se elijan
  const video = (i: ItemRutina) => { const v = itemEn(i, k).video; if (!c.bloque) return pi(i.id, { video: v ? undefined : true }); const base = { ...i, video: undefined }, todas = Array.from({ length: n }, (_, w) => { const p = pautaDe(i, w), va = p.video ?? !!i.video; return { ...p, video: w === k || (sigue && w > k) ? !v : va } }); pd({ items: cambiar(dia!.items, i.id, conSemanas(base, todas.some((p) => p.video) ? todas : todas.map((p) => ({ ...p, video: undefined })))) }) }
  return (
    <section className="pila ancha"><Bloque c={c} pon={pon} k={k} ponK={ponK} sigue={sigue} ponSigue={ponSigue} ponHasta={ponHasta} varios={<Lote key={k+"-"+n} r={c} k={k} pon={pon}/>} /><CopiaSemana r={c} k={k} pon={pon} />
      <div className="pila"><Dias dias={c.dias} sel={dia?.id ?? ''} elegir={(id) => { ponS(id); abrir(null) }} anadir={nuevoDia} max={7} />
      {dia && <>
        <Tabla r={c} dia={dia} k={k} pon={items=>pd({items})} abrir={(id,w)=>{ponSigue(false);ponK(w);abrir(id);requestAnimationFrame(()=>document.getElementById('pauta-activa')?.scrollIntoView({block:'center'}))}}/>
        <div className="rejilla"><label className="campo"><span>Nombre del día</span><input value={dia.nombre} maxLength={60} onChange={(e) => pd({ nombre: e.target.value })} /></label><label className="campo"><span>Cuándo</span><select value={dia.dia ?? ''} onChange={(e) => pd({ dia: e.target.value ? +e.target.value : null })}><option value="">Día libre</option>{DIAS.map((q, i) => <option key={q} value={i + 1}>{q}</option>)}</select></label></div>
        {dia.items.length > 0 && <p className="suave chica">Pulsa la cámara en los ejercicios que quieras que te grabe{c.bloque ? ` ${sigue && k < n - 1 ? `desde la semana ${k + 1}` : `la semana ${k + 1}`}` : ' cada semana'}.</p>}
        <ol className="lista">{dia.items.map((i, z) => { const ej = d.ejercicios.get(i.ejercicioId), a = ab === i.id, q = itemEn(i, k); return (
          <li key={i.id}><div className="fila con-camara"><button type="button" className="fila-boton" aria-expanded={a} onClick={() => abrir(a ? null : i.id)}><FotoEj ej={ej} /><span className="crece"><b>{ej?.nombre ?? 'Ejercicio retirado'}</b><br /><span className="suave num chica">{resumenItem(q)}, descanso {i.descanso} s</span>{q.tecnica && <span className="oro chica"><br />{TECNICAS[q.tecnica.tipo].nombre}</span>}</span><span className="abre-fila"><span>{a ? 'Cerrar' : 'Cambiar'}</span><Trazo n="delante" /></span></button><button type="button" className="camara" aria-pressed={!!q.video} aria-label={`Pedir vídeo de ${ej?.nombre ?? 'este ejercicio'}`} onClick={() => video(i)}><Trazo n="camara" /></button></div>
            {a && <div id="pauta-activa" className="pila detalle"><Pauta key={k} p={pautaDe(i, k)} pon={(p) => pp(i, p)} bloque={!!c.bloque} />
              {c.bloque && <p className="suave chica num">{c.bloque.semanas.map((_, w) => { const h = itemEn(i, w); return `S${w + 1}: ${h.series ? `${h.series} × RIR ${[...new Set(h.pauta.map(textoRir))].join('/')}${h.tecnica ? ` ${TECNICAS[h.tecnica.tipo].corto}` : ''}` : 'nada'}` }).join('. ')}.</p>}
              <div className="ajustes"><Ajuste nombre="Descanso" u="s" v={i.descanso} paso={15} max={600} alCambiar={(descanso) => pi(i.id, { descanso })} /></div><PautaEscrita key={'e' + k} i={q} pon={(p) => pp(i, p)} tecnico={!!i.tecnico} ponTecnico={(v) => pi(i.id, { tecnico: v || undefined })} original={i.textos?.[Math.min(k, i.textos.length - 1)]} />
              <label className="campo"><span>Nota para el atleta</span><input value={i.nota ?? ''} maxLength={400} onChange={(e) => pi(i.id, { nota: e.target.value || undefined })} /></label>{notaNoCuadra(q) && <p className="ojo-con">La nota habla de {notaNoCuadra(q)!.nota} series y {c.bloque ? `la semana ${k + 1}` : 'la pauta'} tiene {notaNoCuadra(q)!.toca}. Se le avisa de que mandan las series de la semana. Mejor deja en la nota solo la técnica.</p>}
              <div className="fila envuelve"><button type="button" className="boton chico" onClick={() => ponB(i.id)}>Cambiar ejercicio</button><button type="button" className="boton chico" aria-label="Subir en el orden" disabled={!z} onClick={() => pd({ items: mover(dia.items, z, z - 1) })}><Trazo n="arriba" /></button><button type="button" className="boton chico" aria-label="Bajar en el orden" disabled={z + 1 === dia.items.length} onClick={() => pd({ items: mover(dia.items, z, z + 1) })}><Trazo n="abajo" /></button><button type="button" className="boton chico peligro" onClick={() => pd({ items: dia.items.filter((q) => q.id !== i.id) })}>Quitar</button></div></div>}</li>) })}</ol>
        <div className="fila envuelve"><button type="button" className="boton" disabled={dia.items.length >= 20} onClick={() => ponB('nuevo')}>Añadir ejercicio</button>{c.dias.length > 1 && <button type="button" className="enlace" onClick={() => { pon({ ...c, dias: c.dias.filter((q) => q.id !== dia.id) }); ponS('') }}>Quitar este día</button>}</div>
        {dia.items.length > 0 && <VariantesDia key={dia.id} dia={dia} pon={(variantes) => pd({ variantes })} />}
      </>}</div>
      <OtrasSesiones r={c} pon={pon} k={k} n={n} sigue={sigue} />
      {busca && <Selector titulo={busca === 'nuevo' ? 'Añadir ejercicio' : 'Cambiar ejercicio'} op={orden} filtra={(q) => buscarEjercicios(q, d.ejercicios.values()).map((e) => e.id)} foto={(id) => <FotoEj ej={d.ejercicios.get(id)} />} elegir={elegir} cerrar={() => ponB(null)} />}
    </section>
  )
}

const CUANDO = [['siempre', 'Todos los días'], ['entreno', 'Días de entreno'], ['descanso', 'Días sin entreno'], ['dias', 'Días concretos']] as const
function Dieta_({ c, pon }: { c: Dieta; pon: (c: Dieta) => void }) {
  const { d, x } = useSujeto(), [sel, ponS] = useState(c.dias[0]?.id ?? ''), dia = c.dias.find((q) => q.id === sel) ?? c.dias[0], [busca, ponB] = useState<string | null>(null), [ab, abrir] = useState<string | null>(null), [fotoPara, ponFoto] = useState<string | null>(null)
  const pd = (q: Partial<TipoDia>) => pon({ ...c, dias: cambiar(c.dias, dia!.id, q) }), pc = (id: string, q: Partial<Comida>) => pd({ comidas: cambiar(dia!.comidas, id, q) })
  const vs = useMemo(() => vetos(x.inicial?.alergias, x.inicial?.noCome), [x.inicial]), m = dia && macrosDia(dia, d.alimentos), kg = x.dias.findLast((q) => q.peso)?.peso
  const modo = modoDe(c), propone = (q: TipoDia): Meta => { const s = macrosDia(q, d.alimentos); if (s.kcal > 0) return { kcal: Math.round(s.kcal / 10) * 10, p: Math.round(s.p), h: Math.round(s.h), g: Math.round(s.g) }; const w = kg ?? 75, v = { p: Math.round((w * 2) / 5) * 5, h: Math.round((w * 3) / 5) * 5, g: Math.round((w * 0.9) / 5) * 5 }; return { ...v, kcal: deMacros(v) } }
  const aModo = (v: Modo) => pon({ ...c, modo: v === 'cerrada' ? undefined : v, dias: c.dias.map((q) => ({ ...q, meta: v === 'cerrada' && !q.libre ? undefined : q.meta ?? (q.libre ? undefined : propone(q)) })) }), suelto = !!dia?.libre && modo !== 'flexible', md: Modo = suelto ? 'flexible' : modo, mt = md !== 'cerrada' ? dia?.meta : undefined, pm = (q: Partial<Meta>) => { const v = { ...mt!, ...q }; pd({ meta: 'kcal' in q || 'fib' in q ? v : { ...v, kcal: deMacros(v) } }) }
  const nuevoDia = () => { const id = nuevoId(); pon({ ...c, dias: [...c.dias, { ...(dia ? structuredClone(dia) : { comidas: [] }), id, nombre: 'Día sin entreno', cuando: 'descanso' }] }); ponS(id) }
  /** Un día sin menú dentro de una dieta con menú. Por defecto, el sábado o el primero que quede suelto. */
  const nuevoLibre = () => { const id = nuevoId(), v = new Set(c.dias.flatMap((q) => q.dias ?? [])), n = [6, 7, 5, 4, 3, 2, 1].find((k) => !v.has(k)) ?? 6; pon({ ...c, dias: [...c.dias.map((q) => q.dias?.includes(n) ? { ...q, dias: q.dias.filter((k) => k !== n) } : q), { id, nombre: 'Día libre', cuando: 'siempre', dias: [n], libre: true, comidas: [] }] }); ponS(id); abrir(null) }
  const suyos = dia?.dias ?? [], quitarA = (n: number, de: TipoDia[]) => de.map((q) => q.dias?.includes(n) ? { ...q, dias: q.dias.filter((v) => v !== n) } : q)
  const alternar = (n: number) => pon({ ...c, dias: suyos.includes(n) ? cambiar(c.dias, dia!.id, { dias: suyos.filter((v) => v !== n) }) : cambiar(quitarA(n, c.dias), dia!.id, { dias: [...suyos, n].sort() }) })
  const libre1 = () => { const v = new Set(c.dias.flatMap((q) => q.dias ?? [])); return DIAS.map((_, i) => i + 1).find((n) => !v.has(n)) }
  const semana = () => { const l = lunes(hoy()), dias = DIAS.map((t, i) => { const de = dietaDe(c, x.rutina?.contenido ?? null, sumar(l, i), delDia(x, sumar(l, i)))!; return { ...structuredClone(de), id: nuevoId(), nombre: t, cuando: 'siempre' as const, dias: [i + 1], comidas: de.comidas.map((q) => ({ ...structuredClone(q), id: nuevoId() })) } }); pon({ ...c, dias }); ponS(dias[0]!.id); abrir(null) }
  const fechasA = (fechas: string[]) => pon({ ...c, dias: c.dias.map((q) => q.id === dia!.id ? { ...q, fechas: fechas.length ? fechas : undefined } : q.fechas ? { ...q, fechas: q.fechas.filter((v) => !fechas.includes(v)) } : q) })
  const op = [...d.alimentos.values()].map((a) => ({ id: a.id, nombre: a.nombre, detalle: `${num(a.kcal, 0)} kcal. P ${num(a.p)}, H ${num(a.h)}, G ${num(a.g)} por 100 g` })).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const elegir = (id: string) => { const [cid, iid, otro] = busca!.split('|') as [string, string, string?], co = dia!.comidas.find((q) => q.id === cid)!; if (otro) { const i = co.items.find((q) => q.id === iid)!, a = d.alimentos.get(i.alimentoId), b = d.alimentos.get(id); if (a && b && id !== i.alimentoId && !i.cambios?.some((q) => q.alimentoId === id)) pc(cid, { items: cambiar(co.items, iid, { cambios: [...(i.cambios ?? []), { alimentoId: id, gramos: equivalente(a, i.gramos, b) }] }) }) } else if (iid === 'nuevo') pc(cid, { items: [...co.items, { id: nuevoId(), alimentoId: id, gramos: d.alimentos.get(id)?.unidad?.gramos ?? 100 }] }); else pc(cid, { items: cambiar(co.items, iid, { alimentoId: id, cambios: undefined }) }) }
  return (
    <section className="pila"><Segmento nombre="Tipo de dieta" v={modo} op={[['cerrada', 'Cerrada'], ['flexible', 'Flexible'], ['hibrida', 'Híbrida']]} alCambiar={aModo} /><p className="suave chica">{modo === 'cerrada' ? 'Come lo que pongas aquí y lo va marcando.' : modo === 'flexible' ? 'Solo objetivos: elige qué come y lo apunta. Las comidas de abajo son los apartados de su diario.' : 'Marca las comidas que le pongas y elige el resto hasta llegar al objetivo.'}</p><Dias dias={c.dias} sel={dia?.id ?? ''} elegir={(id) => { ponS(id); abrir(null) }} anadir={nuevoDia} max={7} {...(modo !== 'flexible' && { libre: nuevoLibre })} />
      {dia && m && <>
        <Energia key={dia.id} c={c} dia={dia} pon={pon}/>
        <div className="rejilla"><label className="campo"><span>Nombre del día</span><input value={dia.nombre} maxLength={60} onChange={(e) => pd({ nombre: e.target.value })} /></label><label className="campo"><span>Cuándo</span><select value={dia.prueba ? 'prueba' : dia.sesiones ? 'doble' : dia.modalidades ? 'modalidad' : dia.dias ? 'dias' : dia.cuando} onChange={(e) => { const v = e.target.value, sin = { prueba: undefined, sesiones: undefined, modalidades: undefined }; if (v === 'prueba') return pd({ ...sin, dias: undefined, cuando: 'siempre', prueba: true }); if (v === 'doble') return pd({ ...sin, dias: undefined, cuando: 'siempre', sesiones: 2 }); if (v === 'modalidad') return pd({ ...sin, dias: undefined, cuando: 'siempre', modalidades: [] }); if (dia.prueba || dia.sesiones || dia.modalidades) return pd({ ...sin, cuando: v === 'dias' ? 'siempre' : v as TipoDia['cuando'], dias: v === 'dias' ? [] : undefined }); if (v === 'dias') { const n = libre1(); pd({ cuando: 'siempre', dias: n ? [n] : [] }) } else pd({ cuando: v as TipoDia['cuando'], dias: undefined }) }}>{CUANDO.map(([k, t]) => <option key={k} value={k}>{t}</option>)}{esMulti(x) && <><option value="modalidad">Según lo que entrene</option><option value="doble">Día de dos sesiones</option><option value="prueba">Día de prueba o control</option></>}</select></label></div>
        {dia.modalidades && <div className="fila envuelve" role="group" aria-label="Cuando entrene">{[...new Set([...(x.ficha.deporte?.disciplinas ?? []), ...(x.rutina?.contenido.otras ?? []).map((s) => s.modalidad), 'musculacion' as const, ...dia.modalidades])].map((m) => <button key={m} type="button" className="boton chico" aria-pressed={dia.modalidades!.includes(m)} onClick={() => pd({ modalidades: dia.modalidades!.includes(m) ? dia.modalidades!.filter((q) => q !== m) : [...dia.modalidades!, m] })}>{MODALIDADES[m].t}</button>)}</div>}
        <label className="campo"><span>Indicación del día</span><input value={dia.nota ?? ''} maxLength={1000} placeholder="Antes y después de entrenar, raciones, sustituciones" onChange={(e) => pd({ nota: e.target.value || undefined })} /></label>{dia.orientativo && <p className="suave chica num">El documento importado decía unas {num(dia.orientativo.kcal, 0)} kcal, {num(dia.orientativo.p, 0)} g de proteína, {num(dia.orientativo.h, 0)} de hidratos y {num(dia.orientativo.g, 0)} de grasa. Orienta: no es lo que ha comido.</p>}
        {dia.dias && <div className="dias-suyos" role="group" aria-label="Días de la semana">{DIAS.map((t, i) => <button key={t} type="button" aria-label={t} aria-pressed={suyos.includes(i + 1)} onClick={() => alternar(i + 1)}>{i === 2 ? 'X' : t[0]}</button>)}</div>}
        {modo !== 'flexible' && <Segmento nombre="Qué come este día" v={suelto ? 'libre' : 'menu'} op={[['menu', 'Con menú'], ['libre', 'Libre, lo apunta']]} alCambiar={(v) => pd(v === 'libre' ? { libre: true } : { libre: undefined, ...(modo === 'cerrada' ? { meta: undefined } : { meta: dia.meta ?? propone(dia) }) })} />}
        {suelto && <><p className="suave chica">Come lo que elija y lo apunta en su diario. {dia.comidas.some((q) => q.items.length) ? 'El menú que tenía se guarda por si vuelves a ponerlo.' : ''}</p><label className="marcar"><input type="checkbox" checked={!!dia.meta} onChange={(e) => pd({ meta: e.target.checked ? propone(c.dias.find((q) => !q.libre) ?? dia) : undefined })} /><i /><span><b>Con objetivo</b><br /><span className="suave chica">Ve cuánto le queda. Sin él, solo lo que lleva.</span></span></label></>}
        {mt && <section className="pila junta" aria-label="Objetivo"><h3>Objetivo del día</h3>
          {([['Proteína', 'p', 5, 600], ['Hidratos', 'h', 5, 1500], ['Grasa', 'g', 5, 500]] as const).map(([t, k, s, x_]) => <div key={k}><Ajuste nombre={t} u="g" v={mt[k]} paso={s} max={x_} alCambiar={(v) => pm({ [k]: v })} />{kg ? <p className="suave chica num">{num(mt[k] / kg, 1)} g por kilo</p> : null}</div>)}
          <Ajuste nombre="Calorías" u="kcal" v={mt.kcal} paso={25} min={500} max={10000} alCambiar={(v) => pm({ kcal: v })} />{Math.abs(deMacros(mt) - mt.kcal) > 20 && <p className="suave chica num">Los macros suman {num(deMacros(mt), 0)} kcal.</p>}
          <Ajuste nombre="Fibra" u="g" v={mt.fib ?? 0} max={150} paso={5} alCambiar={(v) => pm({ fib: v || undefined })} />
          {!suelto && <FechasDe fs={dia.fechas ?? []} pon={fechasA} />}</section>}
        {suelto && <FechasDe fs={dia.fechas ?? []} pon={fechasA} />}
        {md !== 'flexible' && c.dias.length < 7 && dia.comidas.length > 0 && <button type="button" className="boton lleno" onClick={semana}>Separar de lunes a domingo</button>}
        {md === 'hibrida' && <h3>Lo que suman las comidas puestas</h3>}
        {md !== 'flexible' && <dl className="datos tarjeta">{([['Energía', m.kcal, 'kcal'], ['Proteína', m.p, 'g'], ['Hidratos', m.h, 'g'], ['Grasa', m.g, 'g']] as const).map(([t, v, u]) => <div key={t} className="dato"><dt>{t}</dt><dd>{num(v, 0)}<small> {u}</small>{kg && u === 'g' && <span className="por-kilo">{num(v / kg, 1)} g por kilo</span>}</dd></div>)}</dl>}
        <ol className="lista">{dia.comidas.map((co, k) => { const a = ab === co.id, t = macros(co.items, d.alimentos); return (
          <li key={co.id}><button type="button" className="fila-boton" aria-expanded={a} onClick={() => abrir(a ? null : co.id)}><span className="crece"><b>{co.nombre}</b> <span className="suave num">{co.hora}</span><br /><span className="suave num chica">{md === 'flexible' || (md === 'hibrida' && !co.items.length) ? 'La elige y la apunta' : `${num(t.kcal, 0)} kcal, ${num(t.p, 0)} g de proteína`}</span></span><span className="abre-fila"><span>{a ? 'Cerrar' : 'Cambiar'}</span><Trazo n="delante" /></span></button>
            {a && <div className="pila detalle">{md !== 'flexible' && <><Foto c={co} clase="redonda" /><button type="button" className="boton chico" style={{ justifySelf: 'start' }} onClick={() => ponFoto(co.id)}>{fotoDe(co) ? 'Cambiar foto' : 'Poner foto'}</button></>}<div className="rejilla"><label className="campo"><span>Nombre</span><input value={co.nombre} maxLength={60} onChange={(e) => pc(co.id, { nombre: e.target.value })} /></label><label className="campo"><span>Hora</span><input type="time" value={co.hora} onChange={(e) => e.target.value && pc(co.id, { hora: e.target.value })} /></label></div>
              {md !== 'flexible' && <ul className="pila">{co.items.map((i) => { const mal = [i.alimentoId, ...(i.cambios ?? []).map((q) => q.alimentoId)].map((q) => d.alimentos.get(q)?.nombre ?? '').filter((q) => q && vs.no(q)), al = d.alimentos.get(i.alimentoId); const u = enCocina(al, i.gramos), bajo = u?.cerca && u.justo ? Math.max(1, Math.floor(i.gramos / 60)) : 0, pi = (q: Partial<ItemDieta>) => pc(co.id, { items: cambiar(co.items, i.id, q) }); return <li key={i.id} className="pila junta"><div className="fila"><button type="button" className="crece" style={{ minHeight: 48 }} onClick={() => ponB(`${co.id}|${i.id}`)}><b>{al?.nombre ?? 'Alimento retirado'}</b><br /><span className="suave chica num">{num(macros([i], d.alimentos).kcal, 0)} kcal{al?.unidad && `, ${num(i.gramos / al.unidad.gramos, 1)} ${plural(al.unidad.nombre, i.gramos / al.unidad.gramos)}`}</span></button><Numero className="entrada" style={{ width: 82, textAlign: 'center' }} aria-label={`Gramos de ${al?.nombre}`} dec={0} max={3000} v={i.gramos} alCambiar={(n) => pi({ gramos: n ?? 0 })} /><span className="suave">g</span><button type="button" className="enlace" aria-label={`Quitar ${al?.nombre}`} onClick={() => pc(co.id, { items: co.items.filter((q) => q.id !== i.id) })}>Quitar</button></div>
                {al && coccion(al) && <label className="fila chica"><span className="suave">Se pesa</span><select value={i.pesado ?? 'crudo'} onChange={(e) => pi({ pesado: e.target.value === 'cocinado' ? 'cocinado' : undefined })}><option value="crudo">en crudo</option><option value="cocinado">ya cocinado</option></select></label>}
                {bajo > 0 && <p className="chica fila envuelve"><span className="suave">No sale con huevos enteros.</span>{[bajo, bajo + 1].map((n) => <button key={n} type="button" className="enlace" onClick={() => pi({ gramos: n * 60 })}>{n} {n === 1 ? 'huevo' : 'huevos'}, {n * 60} g</button>)}</p>}
                {mal.length > 0 && <p className="aviso-n chica" role="status">Revisa {mal.join(' y ').toLowerCase()}: en su cuestionario puso «{[x.inicial?.alergias, x.inicial?.noCome].filter(Boolean).join('. ')}».</p>}
                {i.cambios?.map((q) => { const b = d.alimentos.get(q.alimentoId), dif = macros([q], d.alimentos).kcal - macros([i], d.alimentos).kcal, va = al && b ? equivalente(al, i.gramos, b) : q.gramos; return <div key={q.alimentoId} className="fila cambio-de"><span className="crece chica">o {d.alimentos.get(q.alimentoId)?.nombre ?? 'Alimento retirado'}<span className="suave num">, {Math.abs(dif) < 5 ? 'mismas kcal' : `${num(Math.abs(dif), 0)} kcal ${dif > 0 ? 'más' : 'menos'}`}</span>{Math.abs(va - q.gramos) > Math.max(5, va * 0.1) && <> <button type="button" className="enlace" onClick={() => pi({ cambios: i.cambios!.map((z) => z === q ? { ...z, gramos: va } : z) })}>Igualar, {va} g</button></>}</span><Numero className="entrada" style={{ width: 82, textAlign: 'center' }} aria-label={`Gramos de ${d.alimentos.get(q.alimentoId)?.nombre}, en vez de ${al?.nombre}`} dec={0} max={3000} v={q.gramos} alCambiar={(n) => pi({ cambios: i.cambios!.map((z) => z === q ? { ...z, gramos: n ?? 0 } : z) })} /><span className="suave">g</span><button type="button" className="enlace" aria-label={`Quitar el cambio por ${d.alimentos.get(q.alimentoId)?.nombre}`} onClick={() => { const z = i.cambios!.filter((o) => o !== q); pi({ cambios: z.length ? z : undefined }) }}>Quitar</button></div> })}
                {al && (i.cambios?.length ?? 0) < 6 && <button type="button" className="enlace chica" style={{ justifySelf: 'start' }} aria-label={`Dejar que cambie ${al.nombre} por otro`} onClick={() => ponB(`${co.id}|${i.id}|cambio`)}>Añadir una alternativa</button>}</li> })}</ul>}
              {md === 'cerrada' && <label className="marcar"><input type="checkbox" checked={!!co.libre} onChange={(e) => pc(co.id, { libre: e.target.checked || undefined })} /><i /><span><b>Comida libre</b><br /><span className="suave chica">Come lo que quiera y lo apunta. Tú lo ves aquí.</span></span></label>}
              <label className="campo"><span>Nota</span><input value={co.nota ?? ''} maxLength={400} onChange={(e) => pc(co.id, { nota: e.target.value || undefined })} /></label>
              <div className="fila envuelve">{md !== 'flexible' && <button type="button" className="boton chico" onClick={() => ponB(`${co.id}|nuevo`)}>Añadir alimento</button>}<button type="button" className="boton chico" aria-label="Subir en el orden" disabled={!k} onClick={() => pd({ comidas: mover(dia.comidas, k, k - 1) })}><Trazo n="arriba" /></button><button type="button" className="boton chico peligro" onClick={() => pd({ comidas: dia.comidas.filter((q) => q.id !== co.id) })}>Quitar comida</button></div></div>}</li>) })}</ol>
        <div className="fila envuelve"><button type="button" className="boton" disabled={dia.comidas.length >= 10} onClick={() => { const id = nuevoId(); pd({ comidas: [...dia.comidas, { id, nombre: `Comida ${dia.comidas.length + 1}`, hora: ['08:00', '11:00', '14:00', '18:00', '21:30'][dia.comidas.length] ?? '22:30', items: [] }] }); abrir(id) }}>Añadir comida</button>{c.dias.length > 1 && <button type="button" className="enlace" onClick={() => { pon({ ...c, dias: c.dias.filter((q) => q.id !== dia.id) }); ponS('') }}>Quitar este día</button>}</div>
      </>}
      {fotoPara && dia && (() => { const co = dia.comidas.find((q) => q.id === fotoPara)!, act = fotoDe(co)?.id, elige = (foto?: string) => { pc(co.id, { foto }); ponFoto(null) }; return <Dialogo titulo="Foto del plato" cerrar={() => ponFoto(null)}><div className="fila envuelve"><button type="button" className="boton chico" onClick={() => elige()}>La que mejor encaje</button><button type="button" className="boton chico" onClick={() => elige(SIN_FOTO)}>Sin foto</button></div><div className="elige-foto">{FOTOS.map((f) => <button key={f.id} type="button" aria-pressed={act === f.id} onClick={() => elige(f.id)}><img className="foto" src={rutaFoto(f)} alt="" loading="lazy" width={1080} height={450} />{f.nombre}</button>)}</div></Dialogo> })()}
      {busca && <Selector titulo={busca.endsWith('|cambio') ? 'Puede cambiarlo por' : 'Elegir alimento'} op={op} elegir={elegir} cerrar={() => ponB(null)} />}
    </section>
  )
}

/** Días sueltos en los que toca este tipo de día: una recarga, un viaje, la víspera de competir */
function FechasDe({ fs, pon }: { fs: string[]; pon: (fs: string[]) => void }) {
  const [f, ponF] = useState('')
  return <div className="pila junta"><h3>También estos días sueltos</h3>{fs.length > 0 && <div className="fila envuelve">{fs.map((q) => <button key={q} type="button" className="boton chico" aria-label={`Quitar el ${corta(q)}`} onClick={() => pon(fs.filter((v) => v !== q))}>{corta(q)}<Trazo n="cerrar" /></button>)}</div>}
    <div className="fila"><div className="crece"><Fecha etiqueta="Fecha" v={f} min={hoy()} max={sumar(hoy(), 365)} alCambiar={ponF} /></div><button type="button" className="boton" disabled={!f || fs.includes(f) || fs.length >= 60} style={{ alignSelf: 'end' }} onClick={() => { pon([...fs, f].sort()); ponF('') }}>Añadir</button></div></div>
}
